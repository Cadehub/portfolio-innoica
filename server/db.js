import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, 'data');
const uploadsDir = path.resolve(dataDir, 'uploads');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const dbPath = path.join(dataDir, 'portfolio.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      short_description TEXT NOT NULL,
      skills TEXT NOT NULL DEFAULT '[]',
      url TEXT NOT NULL,
      embeddable INTEGER NOT NULL DEFAULT 1,
      blocked_reason TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0,
      media_ids TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      sector TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      media_ids TEXT NOT NULL DEFAULT '[]',
      external_links TEXT NOT NULL DEFAULT '[]',
      verified_results TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      kind TEXT NOT NULL,
      size INTEGER NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics_sessions (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Direct',
      referrer TEXT NOT NULL DEFAULT '',
      device_type TEXT NOT NULL DEFAULT 'desktop',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'Direct',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started ON analytics_sessions(started_at);
  `);

  seedInitialData();
}

function seedInitialData() {
  const projectCount = db.prepare('SELECT COUNT(*) AS count FROM projects').get().count;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        slug, title, category, short_description, skills, url, embeddable, blocked_reason, featured, published, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProject.run(
      'innoica',
      'INNOICA',
      'Plateforme SaaS & IA WhatsApp',
      'Innoica Agent Studio : créez un site vitrine ou une boutique en ligne synchronisée en FCFA avec des agents IA WhatsApp autonomes 24/7 capables d’écouter les vocaux, analyser les photos et prendre les commandes sans QR code, avec contrôle humain en direct.',
      JSON.stringify(['SaaS Architecture', 'Agents IA WhatsApp', 'E-commerce FCFA', 'Pairing Code', 'Automatisation']),
      'https://innoica.cbservices.services',
      1,
      '',
      1,
      1,
      1
    );

    insertProject.run(
      'cb-services',
      'C&B SERVICES',
      'E-commerce & Commande WhatsApp',
      'Boutique en ligne officielle au Cameroun spécialisée dans la vente de babouches artisanales en cuir véritable, chaussures de sport, maroquinerie, sacs à dos et électronique, avec paiement en FCFA, commande WhatsApp instantanée et livraison à Douala, Yaoundé et partout au Cameroun.',
      JSON.stringify(['E-commerce', 'Catalogue FCFA', 'Conversion WhatsApp', 'UX Mobile']),
      'https://cbservices.services',
      1,
      '',
      0,
      1,
      2
    );

    insertProject.run(
      'vendeo',
      'VENDEO',
      'SaaS E-commerce Afrique',
      'Plateforme SaaS conçue pour permettre aux commerçants au Cameroun et en Afrique francophone de créer leur boutique en ligne, vendre sur mobile et gérer leurs commandes et clients simplement.',
      JSON.stringify(['SaaS Multi-boutiques', 'Mobile Commerce', 'Gestion Commandes', 'Gestion Clients']),
      'https://vendeo.shop',
      0,
      'Ce site applique la politique de sécurité X-Frame-Options: SAMEORIGIN qui interdit l’intégration dans une fenêtre externe.',
      0,
      1,
      3
    );
  }

  const settingsCount = db.prepare('SELECT COUNT(*) AS count FROM site_settings').get().count;
  if (settingsCount === 0) {
    const defaultSettings = {
      profile: {
        fullName: 'BITECK DE BONG ETHAN CADE',
        brandName: 'INNOICA',
        eyebrow: 'INNOICA • STUDIO DIGITAL',
        tagline: 'Je transforme les idées en expériences digitales qui attirent, convertissent et font avancer les activités.',
        primaryCtaLabel: 'Explorer mes réalisations',
        secondaryCtaLabel: 'Discuter sur WhatsApp',
        closingHeadline: 'Vous avez un projet en tête ? Construisons quelque chose qui fait la différence.',
        closingCtaLabel: 'Parlons de votre projet',
        whatsappNumber: '+237 695 92 36 04',
        whatsappUrl: 'https://wa.me/237695923604?text=Bonjour%20Ethan%2C%20j%27ai%20d%C3%A9couvert%20votre%20portfolio%20et%20je%20souhaite%20discuter%20d%27un%20projet.',
        email: '',
        location: 'Cameroun'
      },
      domains: [
        {
          id: 'web-dev',
          number: '01',
          title: 'Développement web',
          summary: 'Création de sites web, plateformes SaaS, applications web, boutiques en ligne et solutions numériques adaptées aux besoins des entreprises.',
          highlights: ['Sites vitrines & institutionnels', 'Plateformes SaaS sur mesure', 'Boutiques en ligne & paiement local', 'Applications web rapides']
        },
        {
          id: 'automation',
          number: '02',
          title: 'Automatisation et systèmes intelligents',
          summary: 'Automatisation de processus, intégrations entre outils, optimisation des tâches répétitives et conception de systèmes qui simplifient les opérations des entreprises.',
          highlights: ['Agents IA WhatsApp autonomes', 'Connexions API & workflows', 'Synchronisation catalogue & commandes', 'Réduction des tâches manuelles']
        },
        {
          id: 'facebook-ads',
          number: '03',
          title: 'Facebook Ads & acquisition',
          summary: 'Conception, mise en place et gestion de campagnes publicitaires Facebook/Meta, stratégies d’acquisition, ciblage et création de campagnes orientées vers les résultats commerciaux.',
          highlights: ['Stratégies d’acquisition Meta', 'Ciblage d’audience qualifiée', 'Optimisation coût par prospect', 'Funnels orientés WhatsApp & vente']
        },
        {
          id: 'content-creation',
          number: '04',
          title: 'Création de contenu',
          summary: 'Création de contenus numériques, visuels, vidéos et supports de communication destinés à développer la visibilité d’une activité et à attirer des clients.',
          highlights: ['Visuels publicitaires & marque', 'Vidéos courtes & démonstrations', 'Supports de communication', 'Contenus orientés conversion']
        }
      ],
      socials: [
        { label: 'WhatsApp', url: 'https://wa.me/237695923604?text=Bonjour%20Ethan%2C%20j%27ai%20d%C3%A9couvert%20votre%20portfolio%20et%20je%20souhaite%20discuter%20d%27un%20projet.' },
        { label: 'INNOICA', url: 'https://innoica.cbservices.services' },
        { label: 'C&B Services', url: 'https://cbservices.services' },
        { label: 'Vendeo', url: 'https://vendeo.shop' }
      ],
      scenes: {
        scene01Title: 'The Introduction',
        scene02Title: 'What I Do',
        scene03Title: 'Selected Projects',
        scene04Title: 'Experience & Achievements',
        scene05Title: "Let's Work Together"
      }
    };

    const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(defaultSettings)) {
      insertSetting.run(key, JSON.stringify(value));
    }
  }
}

export function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const result = {};
  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      result[row.key] = row.value;
    }
  }
  return result;
}
