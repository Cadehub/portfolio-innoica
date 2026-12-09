const VISITOR_KEY = 'ethan_vid_v1';
const SESSION_KEY = 'ethan_sid_v1';
const SESSION_TS_KEY = 'ethan_sid_ts_v1';
const SESSION_TTL = 30 * 60 * 1000;

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getVisitorId(): string {
  try {
    let vid = localStorage.getItem(VISITOR_KEY);
    if (!vid) {
      vid = generateId();
      localStorage.setItem(VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return 'anon';
  }
}

function getSessionId(): string {
  try {
    const now = Date.now();
    const existing = sessionStorage.getItem(SESSION_KEY);
    const lastTs = Number(sessionStorage.getItem(SESSION_TS_KEY) || '0');
    if (existing && now - lastTs < SESSION_TTL) {
      sessionStorage.setItem(SESSION_TS_KEY, String(now));
      return existing;
    }
    const sid = generateId();
    sessionStorage.setItem(SESSION_KEY, sid);
    sessionStorage.setItem(SESSION_TS_KEY, String(now));
    return sid;
  } catch {
    return 'session';
  }
}

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1100) return 'tablet';
  return 'desktop';
}

function getTrafficSource(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('utm_source') || params.get('source') || '';
}

export type AnalyticsEventType =
  | 'session_start'
  | 'scene_view'
  | 'project_view'
  | 'whatsapp_click'
  | 'achievement_view';

export function trackEvent(eventType: AnalyticsEventType, target = ''): void {
  if (window.location.pathname.startsWith('/admin')) return;

  const payload = JSON.stringify({
    sessionId: getSessionId(),
    visitorId: getVisitorId(),
    eventType,
    target,
    source: getTrafficSource(),
    referrer: document.referrer || '',
    deviceType: getDeviceType()
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/track', blob);
      return;
    }
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  } catch {
    // Ignore analytics transport errors
  }
}
