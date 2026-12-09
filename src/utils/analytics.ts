import { supabase } from '../lib/supabase';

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
  const utm = params.get('utm_source') || params.get('source');
  if (utm) return utm.trim().slice(0, 80);
  if (document.referrer) {
    try {
      return new URL(document.referrer).hostname.replace(/^www\./, '') || 'Referral';
    } catch {
      return 'Referral';
    }
  }
  return 'Direct';
}

export type AnalyticsEventType =
  | 'session_start'
  | 'scene_view'
  | 'project_view'
  | 'project_external_click'
  | 'whatsapp_click'
  | 'article_view'
  | 'achievement_unlocked';

export async function trackEvent(eventType: AnalyticsEventType, target = ''): Promise<void> {
  if (window.location.pathname.startsWith('/admin')) return;
  if (/bot|crawl|spider|slurp|headless|lighthouse/i.test(navigator.userAgent)) return;

  try {
    // Do not count logged-in admin visits
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) return;

    const sessionId = getSessionId();
    const visitorId = getVisitorId();
    const source = getTrafficSource();

    // Ensure session exists & record event via secure RPC
    await supabase.rpc('track_portfolio_event', {
      p_session_id: sessionId,
      p_visitor_id: visitorId,
      p_event_type: eventType,
      p_target: String(target || '').slice(0, 120),
      p_source: source,
      p_referrer: (document.referrer || '').slice(0, 255),
      p_device_type: getDeviceType()
    });
  } catch {
    // Never disrupt UX on analytics error
  }
}

export async function trackContactEvent(needDomain: string, projectBrief = ''): Promise<void> {
  if (window.location.pathname.startsWith('/admin')) return;
  try {
    await supabase.from('contact_events').insert({
      session_id: getSessionId(),
      visitor_id: getVisitorId(),
      need_domain: needDomain,
      project_brief: projectBrief,
      channel: 'whatsapp'
    });
  } catch {
    // ignore
  }
}
