import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db, initDatabase, getAllSettings } from './db.js';
import {
  verifyPassword,
  createSessionToken,
  isAdminRequest,
  requireAdmin,
  setAdminCookie,
  clearAdminCookie
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');

if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Fallback if already loaded
  }
}

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const uploadsDir = path.resolve(__dirname, 'data', 'uploads');
const distDir = path.resolve(rootDir, 'dist');

app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

const BOT_UA_REGEX = /bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests|axios|node-fetch/i;

function sanitizeSource(rawSource, referrer) {
  if (rawSource && typeof rawSource === 'string' && rawSource.trim()) {
    return rawSource.trim().slice(0, 80);
  }
  if (referrer && typeof referrer === 'string' && referrer.trim()) {
    try {
      const host = new URL(referrer).hostname.replace(/^www\./, '');
      return host || 'Referral';
    } catch {
      return 'Referral';
    }
  }
  return 'Direct';
}

function hydrateMediaList(mediaIdsJson) {
  let ids = [];
  try {
    ids = JSON.parse(mediaIdsJson || '[]');
  } catch {
    ids = [];
  }
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  return db
    .prepare(`SELECT id, filename, original_name, mime_type, kind, size, category, url FROM media WHERE id IN (${placeholders})`)
    .all(...ids);
}

function formatProject(row) {
  let skills = [];
  let mediaIds = [];
  try {
    skills = JSON.parse(row.skills || '[]');
  } catch {
    skills = [];
  }
  try {
    mediaIds = JSON.parse(row.media_ids || '[]');
  } catch {
    mediaIds = [];
  }
  return {
    ...row,
    skills,
    media_ids: mediaIds,
    media: hydrateMediaList(row.media_ids),
    embeddable: Boolean(row.embeddable),
    featured: Boolean(row.featured),
    published: Boolean(row.published)
  };
}

function formatAchievement(row) {
  let mediaIds = [];
  let externalLinks = [];
  try {
    mediaIds = JSON.parse(row.media_ids || '[]');
  } catch {
    mediaIds = [];
  }
  try {
    externalLinks = JSON.parse(row.external_links || '[]');
  } catch {
    externalLinks = [];
  }
  return {
    ...row,
    media_ids: mediaIds,
    media: hydrateMediaList(row.media_ids),
    external_links: externalLinks
  };
}

// ==========================================
// PUBLIC API
// ==========================================

app.get('/api/public/bootstrap', (req, res) => {
  const settings = getAllSettings();
  const projectRows = db
    .prepare('SELECT * FROM projects WHERE published = 1 ORDER BY featured DESC, display_order ASC, id ASC')
    .all();
  const achievementRows = db
    .prepare("SELECT * FROM achievements WHERE status = 'published' ORDER BY display_order ASC, id DESC")
    .all();

  res.json({
    settings,
    projects: projectRows.map(formatProject),
    achievements: achievementRows.map(formatAchievement)
  });
});

app.post('/api/analytics/track', (req, res) => {
  const ua = req.headers['user-agent'] || '';
  if (BOT_UA_REGEX.test(ua) || isAdminRequest(req)) {
    return res.status(204).end();
  }

  const { sessionId, visitorId, eventType, target = '', source = '', referrer = '', deviceType = 'desktop' } = req.body || {};
  if (!sessionId || !visitorId || !eventType) {
    return res.status(400).json({ error: 'Paramètres analytiques incomplets.' });
  }

  const allowedTypes = new Set(['session_start', 'scene_view', 'project_view', 'whatsapp_click', 'achievement_view']);
  if (!allowedTypes.has(eventType)) {
    return res.status(400).json({ error: 'Type d’événement invalide.' });
  }

  const cleanSource = sanitizeSource(source, referrer);
  const cleanDevice = ['mobile', 'tablet', 'desktop'].includes(deviceType) ? deviceType : 'desktop';

  const existingSession = db.prepare('SELECT session_id FROM analytics_sessions WHERE session_id = ?').get(sessionId);
  if (!existingSession) {
    db.prepare(
      'INSERT INTO analytics_sessions (session_id, visitor_id, source, referrer, device_type) VALUES (?, ?, ?, ?, ?)'
    ).run(String(sessionId).slice(0, 64), String(visitorId).slice(0, 64), cleanSource, String(referrer || '').slice(0, 255), cleanDevice);
  } else {
    db.prepare("UPDATE analytics_sessions SET last_seen_at = datetime('now') WHERE session_id = ?").run(sessionId);
  }

  if (eventType !== 'session_start') {
    db.prepare(
      'INSERT INTO analytics_events (session_id, visitor_id, event_type, target, source) VALUES (?, ?, ?, ?, ?)'
    ).run(String(sessionId).slice(0, 64), String(visitorId).slice(0, 64), eventType, String(target || '').slice(0, 120), cleanSource);
  }

  res.status(204).end();
});

// ==========================================
// AUTHENTICATION API
// ==========================================

app.get('/api/auth/session', (req, res) => {
  res.json({ authenticated: isAdminRequest(req) });
});

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body || {};
  if (!password || !verifyPassword(password)) {
    return res.status(401).json({ error: 'Mot de passe administrateur incorrect.' });
  }
  const token = createSessionToken();
  setAdminCookie(res, token);
  res.json({ authenticated: true });
});

app.post('/api/auth/logout', (_req, res) => {
  clearAdminCookie(res);
  res.json({ authenticated: false });
});

// ==========================================
// ADMIN ANALYTICS API
// ==========================================

app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
  const totalVisits = db.prepare('SELECT COUNT(*) AS count FROM analytics_sessions').get().count;
  const uniqueVisitors = db.prepare('SELECT COUNT(DISTINCT visitor_id) AS count FROM analytics_sessions').get().count;
  const visits7d = db
    .prepare("SELECT COUNT(*) AS count FROM analytics_sessions WHERE started_at >= datetime('now', '-7 days')")
    .get().count;
  const visits30d = db
    .prepare("SELECT COUNT(*) AS count FROM analytics_sessions WHERE started_at >= datetime('now', '-30 days')")
    .get().count;
  const whatsappClicks = db
    .prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE event_type = 'whatsapp_click'")
    .get().count;

  const dailyTraffic = db
    .prepare(`
      SELECT date(started_at) AS day,
             COUNT(*) AS visits,
             COUNT(DISTINCT visitor_id) AS unique_visitors
      FROM analytics_sessions
      WHERE started_at >= datetime('now', '-14 days')
      GROUP BY date(started_at)
      ORDER BY day ASC
    `)
    .all();

  const topSources = db
    .prepare(`
      SELECT source, COUNT(*) AS visits
      FROM analytics_sessions
      GROUP BY source
      ORDER BY visits DESC
      LIMIT 8
    `)
    .all();

  const topProjects = db
    .prepare(`
      SELECT target AS project, COUNT(*) AS views
      FROM analytics_events
      WHERE event_type = 'project_view' AND target != ''
      GROUP BY target
      ORDER BY views DESC
      LIMIT 8
    `)
    .all();

  const sceneViews = db
    .prepare(`
      SELECT target AS scene, COUNT(*) AS views
      FROM analytics_events
      WHERE event_type = 'scene_view' AND target != ''
      GROUP BY target
      ORDER BY views DESC
    `)
    .all();

  res.json({
    totalVisits,
    uniqueVisitors,
    visits7d,
    visits30d,
    whatsappClicks,
    dailyTraffic,
    topSources,
    topProjects,
    sceneViews
  });
});

// ==========================================
// ADMIN PROJECTS API
// ==========================================

app.get('/api/admin/projects', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY display_order ASC, id ASC').all();
  res.json(rows.map(formatProject));
});

app.post('/api/admin/projects', requireAdmin, (req, res) => {
  const {
    title,
    category,
    short_description,
    skills = [],
    url,
    embeddable = true,
    blocked_reason = '',
    featured = false,
    published = true,
    display_order = 0,
    media_ids = []
  } = req.body || {};

  if (!title || !category || !short_description || !url) {
    return res.status(400).json({ error: 'Titre, catégorie, description et URL sont obligatoires.' });
  }

  const baseSlug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = `${baseSlug || 'project'}-${crypto.randomBytes(2).toString('hex')}`;

  if (featured) {
    db.prepare('UPDATE projects SET featured = 0').run();
  }

  const info = db
    .prepare(`
      INSERT INTO projects (slug, title, category, short_description, skills, url, embeddable, blocked_reason, featured, published, display_order, media_ids)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      slug,
      title.trim(),
      category.trim(),
      short_description.trim(),
      JSON.stringify(Array.isArray(skills) ? skills : []),
      url.trim(),
      embeddable ? 1 : 0,
      String(blocked_reason || ''),
      featured ? 1 : 0,
      published ? 1 : 0,
      Number(display_order) || 0,
      JSON.stringify(Array.isArray(media_ids) ? media_ids : [])
    );

  const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(formatProject(created));
});

app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Projet introuvable.' });

  const {
    title = existing.title,
    category = existing.category,
    short_description = existing.short_description,
    skills,
    url = existing.url,
    embeddable,
    blocked_reason,
    featured,
    published,
    display_order,
    media_ids
  } = req.body || {};

  if (featured === true) {
    db.prepare('UPDATE projects SET featured = 0 WHERE id != ?').run(id);
  }

  db.prepare(`
    UPDATE projects SET
      title = ?,
      category = ?,
      short_description = ?,
      skills = ?,
      url = ?,
      embeddable = ?,
      blocked_reason = ?,
      featured = ?,
      published = ?,
      display_order = ?,
      media_ids = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    String(title).trim(),
    String(category).trim(),
    String(short_description).trim(),
    skills !== undefined ? JSON.stringify(Array.isArray(skills) ? skills : []) : existing.skills,
    String(url).trim(),
    embeddable !== undefined ? (embeddable ? 1 : 0) : existing.embeddable,
    blocked_reason !== undefined ? String(blocked_reason) : existing.blocked_reason,
    featured !== undefined ? (featured ? 1 : 0) : existing.featured,
    published !== undefined ? (published ? 1 : 0) : existing.published,
    display_order !== undefined ? Number(display_order) : existing.display_order,
    media_ids !== undefined ? JSON.stringify(Array.isArray(media_ids) ? media_ids : []) : existing.media_ids,
    id
  );

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json(formatProject(updated));
});

app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Projet introuvable.' });
  res.status(204).end();
});

// ==========================================
// ADMIN ACHIEVEMENTS API
// ==========================================

app.get('/api/admin/achievements', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM achievements ORDER BY display_order ASC, id DESC').all();
  res.json(rows.map(formatAchievement));
});

app.post('/api/admin/achievements', requireAdmin, (req, res) => {
  const {
    title,
    description,
    sector,
    category = '',
    media_ids = [],
    external_links = [],
    verified_results = '',
    date_label = '',
    status = 'published',
    display_order = 0
  } = req.body || {};

  if (!title || !description || !sector) {
    return res.status(400).json({ error: 'Titre, description et secteur sont obligatoires.' });
  }

  const info = db
    .prepare(`
      INSERT INTO achievements (title, description, sector, category, media_ids, external_links, verified_results, date_label, status, display_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      title.trim(),
      description.trim(),
      sector.trim(),
      String(category || '').trim(),
      JSON.stringify(Array.isArray(media_ids) ? media_ids : []),
      JSON.stringify(Array.isArray(external_links) ? external_links : []),
      String(verified_results || '').trim(),
      String(date_label || '').trim(),
      status === 'draft' ? 'draft' : 'published',
      Number(display_order) || 0
    );

  const created = db.prepare('SELECT * FROM achievements WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(formatAchievement(created));
});

app.put('/api/admin/achievements/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Réalisation introuvable.' });

  const {
    title = existing.title,
    description = existing.description,
    sector = existing.sector,
    category = existing.category,
    media_ids,
    external_links,
    verified_results = existing.verified_results,
    date_label = existing.date_label,
    status = existing.status,
    display_order = existing.display_order
  } = req.body || {};

  db.prepare(`
    UPDATE achievements SET
      title = ?,
      description = ?,
      sector = ?,
      category = ?,
      media_ids = ?,
      external_links = ?,
      verified_results = ?,
      date_label = ?,
      status = ?,
      display_order = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    String(title).trim(),
    String(description).trim(),
    String(sector).trim(),
    String(category || '').trim(),
    media_ids !== undefined ? JSON.stringify(Array.isArray(media_ids) ? media_ids : []) : existing.media_ids,
    external_links !== undefined ? JSON.stringify(Array.isArray(external_links) ? external_links : []) : existing.external_links,
    String(verified_results || '').trim(),
    String(date_label || '').trim(),
    status === 'draft' ? 'draft' : 'published',
    Number(display_order) || 0,
    id
  );

  const updated = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
  res.json(formatAchievement(updated));
});

app.delete('/api/admin/achievements/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM achievements WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Réalisation introuvable.' });
  res.status(204).end();
});

// ==========================================
// ADMIN MEDIA LIBRARY API
// ==========================================

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Seules les images et vidéos sont acceptées.'));
    }
  }
});

app.get('/api/admin/media', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM media ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/admin/media', requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu.' });
    const category = String(req.body?.category || 'general').trim() || 'general';
    const isImage = req.file.mimetype.startsWith('image/');
    const idToken = crypto.randomBytes(6).toString('hex');

    let finalFilename;
    let finalMime = req.file.mimetype;
    let finalSize = req.file.size;

    if (isImage && !req.file.mimetype.includes('svg') && !req.file.mimetype.includes('gif')) {
      finalFilename = `${Date.now()}-${idToken}.webp`;
      const outPath = path.join(uploadsDir, finalFilename);
      const processed = await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1920, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(outPath);
      finalMime = 'image/webp';
      finalSize = processed.size;
    } else {
      const ext = path.extname(req.file.originalname) || (isImage ? '.png' : '.mp4');
      finalFilename = `${Date.now()}-${idToken}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, finalFilename), req.file.buffer);
    }

    const url = `/uploads/${finalFilename}`;
    const info = db
      .prepare('INSERT INTO media (filename, original_name, mime_type, kind, size, category, url) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(finalFilename, req.file.originalname, finalMime, isImage ? 'image' : 'video', finalSize, category, url);

    const created = db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Erreur lors du traitement du média.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Média introuvable.' });

  const filePath = path.join(uploadsDir, existing.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM media WHERE id = ?').run(id);
  res.status(204).end();
});

// ==========================================
// ADMIN SITE SETTINGS API
// ==========================================

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json(getAllSettings());
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const payload = req.body || {};
  const upsert = db.prepare(`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const [key, value] of Object.entries(payload)) {
    upsert.run(key, JSON.stringify(value));
  }

  res.json(getAllSettings());
});

// ==========================================
// STATIC FRONTEND SERVING
// ==========================================

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Portfolio server running at http://localhost:${PORT}`);
});
