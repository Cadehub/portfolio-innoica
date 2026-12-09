export type SceneId = 'intro' | 'craft' | 'stack' | 'projects' | 'achievements' | 'contact';

export type StackCategory =
  | 'DEVELOPMENT'
  | 'AUTOMATION & AI'
  | 'MARKETING & ADVERTISING'
  | 'CREATIVE & CONTENT';

export interface StackTechnology {
  id: string;
  name: string;
  category: StackCategory;
  description: string;
  logo_url: string;
  project_slugs: string[];
  display_order: number;
  status: 'draft' | 'published' | 'archived';
}

export interface MediaItem {
  id: number;
  filename: string;
  original_name: string;
  mime_type: string;
  kind: 'image' | 'video';
  size: number;
  category: string;
  url: string;
  created_at?: string;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  category: string;
  short_description: string;
  skills: string[];
  url: string;
  embeddable: boolean;
  blocked_reason: string;
  featured: boolean;
  published: boolean;
  display_order: number;
  media_ids: number[];
  media: MediaItem[];
}

export interface ExternalLink {
  label: string;
  url: string;
}

export interface AchievementItem {
  id: number;
  title: string;
  description: string;
  sector: 'Développement web' | 'Automatisation' | 'Publicité Facebook' | 'Création de contenu' | string;
  category: string;
  media_ids: number[];
  media: MediaItem[];
  external_links: ExternalLink[];
  verified_results: string;
  date_label: string;
  status: 'published' | 'draft';
  display_order: number;
}

export interface DomainItem {
  id: string;
  number: string;
  title: string;
  summary: string;
  highlights: string[];
}

export interface SiteSettings {
  profile: {
    fullName: string;
    brandName: string;
    eyebrow: string;
    tagline: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    closingHeadline: string;
    closingCtaLabel: string;
    whatsappNumber: string;
    whatsappUrl: string;
    email: string;
    location: string;
  };
  domains: DomainItem[];
  socials: { label: string; url: string }[];
  scenes: {
    scene01Title: string;
    scene02Title: string;
    scene03Title: string;
    scene04Title: string;
    scene05Title: string;
  };
}

export interface AnalyticsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  visits7d: number;
  visits30d: number;
  whatsappClicks: number;
  dailyTraffic: { day: string; visits: number; unique_visitors: number }[];
  topSources: { source: string; visits: number }[];
  topProjects: { project: string; views: number }[];
  sceneViews: { scene: string; views: number }[];
}

export interface PortfolioBootstrap {
  settings: SiteSettings;
  projects: Project[];
  achievements: AchievementItem[];
  stack: StackTechnology[];
}
