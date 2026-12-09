import type { SceneId } from '../types';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tag: string;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first_contact',
    title: 'Premier Regard',
    description: 'Entrer dans le studio cinématique de Biteck De Bong Ethan Cade.',
    tag: 'Scène 01'
  },
  {
    id: 'craft_explorer',
    title: 'Curieux des Savoir-Faire',
    description: 'Explorer les 4 domaines d’expertise (Web, Automatisation, Ads, Contenu).',
    tag: 'Scène 02'
  },
  {
    id: 'live_inspector',
    title: 'Inspecteur Live',
    description: 'Tester une prévisualisation interactive ou basculer Desktop / Mobile.',
    tag: 'Scène 03'
  },
  {
    id: 'easter_egg',
    title: 'Œil de Lynx',
    description: 'Découvrir un détail caché dans l’architecture spatiale du portfolio.',
    tag: 'Secret'
  },
  {
    id: 'full_explorer',
    title: 'Explorateur Complet',
    description: 'Parcourir les 5 scènes de l’expérience et débloquer l’accès prioritaire.',
    tag: 'Final Unlock'
  }
];

export interface ExplorationState {
  visitedScenes: SceneId[];
  exploredDomains: string[];
  inspectedProjects: string[];
  easterEggs: string[];
  unlockedAchievements: string[];
  finalUnlocked: boolean;
}

const STORAGE_KEY = 'ethan_exploration_state_v1';

const DEFAULT_STATE: ExplorationState = {
  visitedScenes: ['intro'],
  exploredDomains: ['web-dev'],
  inspectedProjects: [],
  easterEggs: [],
  unlockedAchievements: ['first_contact'],
  finalUnlocked: false
};

export function loadExplorationState(): ExplorationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ExplorationState>;
    return {
      visitedScenes: Array.isArray(parsed.visitedScenes) ? parsed.visitedScenes : ['intro'],
      exploredDomains: Array.isArray(parsed.exploredDomains) ? parsed.exploredDomains : ['web-dev'],
      inspectedProjects: Array.isArray(parsed.inspectedProjects) ? parsed.inspectedProjects : [],
      easterEggs: Array.isArray(parsed.easterEggs) ? parsed.easterEggs : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : ['first_contact'],
      finalUnlocked: Boolean(parsed.finalUnlocked)
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveExplorationState(state: ExplorationState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
