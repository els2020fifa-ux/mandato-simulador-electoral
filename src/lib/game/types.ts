export type Issue = "economia" | "sanidad" | "educacion" | "seguridad" | "vivienda" | "clima";
export type Policies = Record<Issue, number>; // -2 (izquierda) .. 2 (derecha)
export type Difficulty = "facil" | "normal" | "dificil";
export type ScenarioId = "espana" | "valdoria";
export type Phase = "campana" | "resultados" | "coalicion" | "gobierno" | "oposicion";
export type Tone = "pos" | "neg" | "neu";

export interface Leader {
  name: string;
  carisma: number; // 1-10
  debate: number;
  gestion: number;
}

export interface Party {
  id: string;
  name: string;
  abbr: string;
  color: string;
  ideology: number; // -10 .. 10
  policies: Policies;
  leader: Leader;
  isPlayer: boolean;
  ai: "agresiva" | "equilibrada" | "regional";
  homeRegions: string[];
  allied?: boolean;
}

export interface Region {
  id: string;
  name: string;
  seats: number;
  voters: number; // millones
  lean: number; // -10 .. 10
  priority: Issue;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NewsItem {
  id: string;
  label: string;
  title: string;
  body: string;
  tone: Tone;
}

export interface EventEffect {
  national?: number; // cambio relativo del apoyo del jugador en todas las regiones
  money?: number;
  energy?: number;
  popularity?: number;
  approval?: number;
  stability?: number;
  economy?: number;
}

export interface EventOption {
  label: string;
  hint: string;
  effect: EventEffect;
  risk?: { chance: number; effect: EventEffect; text: string };
}

export interface PendingEvent {
  id: string;
  title: string;
  body: string;
  options: EventOption[];
}

export interface ElectionResult {
  label: string;
  turnout: number;
  regions: Record<string, { votes: Record<string, number>; seats: Record<string, number> }>;
  votes: Record<string, number>;
  seats: Record<string, number>;
  pct: Record<string, number>;
}

export interface Government {
  leaderParty: string;
  partners: string[];
  month: number;
  approval: number;
  stability: number;
  economy: number;
  actedThisMonth: boolean;
}

export interface CoalitionState {
  partners: string[];
  attempts: Record<string, number>;
  rejected: string[];
}

export interface PollPoint {
  label: string;
  values: Record<string, number>;
}

export interface GameState {
  version: 1;
  scenario: ScenarioId;
  countryName: string;
  difficulty: Difficulty;
  electionDate: string;
  week: number;
  totalWeeks: number;
  money: number;
  energy: number;
  maxEnergy: number;
  popularity: number;
  parties: Party[];
  regions: Region[];
  support: Record<string, Record<string, number>>;
  polls: PollPoint[];
  news: NewsItem[];
  pendingEvent: PendingEvent | null;
  phase: Phase;
  results: ElectionResult | null;
  history: { label: string; seats: number; pct: number }[];
  coalition: CoalitionState;
  government: Government | null;
  legislature: number;
  weekly: Record<string, number>;
  tutorialSeen: boolean;
  counter: number;
}

export interface NewGameConfig {
  scenario: ScenarioId;
  difficulty: Difficulty;
  electionDate: string;
  totalWeeks: number;
  party: Omit<Party, "id" | "isPlayer" | "ai" | "homeRegions">;
}