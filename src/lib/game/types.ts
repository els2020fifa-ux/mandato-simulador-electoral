export type Issue = "economia" | "sanidad" | "educacion" | "seguridad" | "vivienda" | "clima";
export type Policies = Record<Issue, number>;
export type Difficulty = "facil" | "normal" | "dificil";
export type ScenarioId = "espana" | "valdoria";
export type Phase = "campana" | "resultados" | "coalicion" | "investidura" | "gobierno" | "oposicion";
export type Tone = "pos" | "neg" | "neu";
export type Concession = "ninguna" | "ministerios" | "programa";
export type PactSupport = "coalicion" | "investidura" | "abstencion";
export type CampaignKind = "ordinaria" | "anticipada" | "crisis" | "prolongada" | "personalizada";
export type Channel = "tv" | "radio" | "prensa" | "digital" | "exterior";
export type Sector = "agrario" | "sanitario" | "educativo" | "seguridad" | "juvenil" | "ecologista";
export type RallySize = "pequeno" | "mediano" | "grande";
export type MediaTone = "propositivo" | "ataque" | "defensivo";
export type DebateApproach = "propuesta" | "ataque" | "replica";

/** Decisiones concretas que acompañan a una acción de campaña. */
export interface ActionChoice {
  size?: RallySize;
  channel?: Channel;
  tone?: MediaTone;
  sector?: Sector;
  focus?: "debate" | "equipo";
  region?: string;
}

export interface WeeklyGoal {
  id: string;
  kind: "region" | "nacional" | "caja";
  text: string;
  target?: string;
  /** Valor de partida (cuota o dinero) contra el que se mide. */
  base: number;
  goal: number;
  reward: "energia" | "popularidad";
  done?: boolean;
}

export interface DebateBlock { approach: DebateApproach; score: number; text: string }
export interface DebateState {
  id: string;
  title: string;
  rivalId: string;
  blocks: DebateBlock[];
  total: number;
}

export interface RivalMove { partyId: string; kind: "mitin" | "ataque" | "feudo" | "publicidad"; regionId?: string; text: string }

export interface Leader {
  name: string;
  carisma: number;
  debate: number;
  gestion: number;
}

export interface Party {
  id: string;
  name: string;
  abbr: string;
  color: string;
  ideology: number;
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
  voters: number;
  lean: number;
  priority: Issue;
  x: number;
  y: number;
  w: number;
  h: number;
  population?: number;
  census?: number;
  overseasCensus?: number;
  legacyId?: string;
  fixedSeats?: boolean;
}

export interface ElectionRules {
  kind: "congreso_espana" | "generico";
  totalSeats: number;
  threshold: number;
  initialSeatsPerProvince: number;
  populationSeats: number;
  overseasMode: "circunscripcion" | "integrado_generico";
}

export interface NewsItem {
  id: string;
  label: string;
  title: string;
  body: string;
  tone: Tone;
}

export interface EventEffect {
  national?: number;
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
  /** Efectos de legislatura (confianza de socios, déficit, marcas persistentes). */
  leg?: LegEffect;
}

export interface LegEffect {
  trust?: { partyId: string; delta: number };
  relation?: { partyId: string; delta: number };
  deficit?: number;
  flag?: string;
  replaceMinister?: string;
  dissolve?: boolean;
  partnerLeaves?: string;
}

export interface PendingEvent {
  id: string;
  title: string;
  body: string;
  options: EventOption[];
}

export interface RegionElectionResult {
  votes: Record<string, number>;
  seats: Record<string, number>;
  pct: Record<string, number>;
  census: number;
  ballots: number;
  validVotes: number;
  blankVotes: number;
  invalidVotes: number;
  overseasVotes: number;
  turnout: number;
  winner: string;
  previousSeats: Record<string, number> | null;
}

export interface ElectionSnapshot {
  label: string;
  votes: Record<string, number>;
  seats: Record<string, number>;
  pct: Record<string, number>;
  turnout: number;
}

export interface ElectionResult {
  label: string;
  turnout: number;
  regions: Record<string, RegionElectionResult>;
  votes: Record<string, number>;
  seats: Record<string, number>;
  pct: Record<string, number>;
  census: number;
  ballots: number;
  validVotes: number;
  blankVotes: number;
  invalidVotes: number;
  overseasVotes: number;
  previous: ElectionSnapshot | null;
}

export interface PactAgreement {
  partyId: string;
  support: PactSupport;
  concession: Concession;
  text: string;
  round: number;
}

export interface CounterOffer {
  partyId: string;
  support: PactSupport;
  concession: Concession;
  text: string;
}

export interface InvestitureVote {
  candidateId: string;
  ballot: number;
  round: number;
  yes: number;
  no: number;
  abstain: number;
  required: "absoluta" | "simple";
  passed: boolean;
}

export interface Government {
  leaderParty: string;
  partners: string[];
  supportParties: string[];
  month: number;
  approval: number;
  stability: number;
  economy: number;
  actedThisMonth: boolean;
  president: string;
  legislature: number;
  program: string[];
  agreements: PactAgreement[];
  investiture: InvestitureVote | null;
  ministries: Record<string, number>;
  /** Estado parlamentario y de gabinete; se crea al iniciar la legislatura (v4). */
  leg?: LegState;
}

export type Area = Issue | "empleo";
export type Vote = "si" | "no" | "abstencion";
export type BillStage = "toma" | "enmiendas" | "aprobada" | "rechazada";
export type MeasureType = "inversion" | "reforma" | "recorte";

export interface Minister {
  id: string;
  name: string;
  area: Area;
  partyId: string;
  competence: number;
  loyalty: number;
  /** Desgaste acumulado por el control parlamentario. */
  pressure: number;
}

export interface PartyVote { partyId: string; seats: number; vote: Vote; rebels: number }
export interface VoteRecord { stage: "toma" | "final" | "pnl" | "censura" | "confianza"; month: number; yes: number; no: number; abstain: number; passed: boolean; byParty: PartyVote[] }

export interface Bill {
  id: string;
  title: string;
  area: Area;
  /** Orientación de -2 (progresista) a 2 (conservadora). */
  stance: number;
  sponsor: string;
  kind: "ley" | "presupuestos";
  stage: BillStage;
  amendments: string[];
  presented: number;
  lastMonth: number;
  votes: VoteRecord[];
}

export interface Commitment { id: string; partyId: string; area: Area; text: string; due: number; done: boolean; broken: boolean }
export interface Scheduled { month: number; text: string; effect: EventEffect }
export interface MonthReport { month: number; lines: { label: string; before: number; after: number }[]; problems: string[]; events: string[] }

export interface LegState {
  agenda: number;
  ministers: Minister[];
  bills: Bill[];
  trust: Record<string, number>;
  relations: Record<string, number>;
  discipline: Record<string, number>;
  defectors: Record<string, number>;
  commitments: Commitment[];
  budget: { year: number; status: "sin_presentar" | "en_tramite" | "aprobado" | "prorrogado"; failures: number };
  deficit: number;
  flags: Record<string, number>;
  scheduled: Scheduled[];
  pendingVote: string | null;
  report: MonthReport | null;
  lastVote: VoteRecord | null;
  censureMonth: number;
  cooldown: Record<string, number>;
  lawsPassed: number;
  met: string[];
}

export interface Chronicle { legislature: number; president: string; partyId: string; partners: string[]; months: number; laws: number; end: string }

export interface CoalitionState {
  partners: string[];
  attempts: Record<string, number>;
  rejected: string[];
  agreements: PactAgreement[];
  counterOffer: CounterOffer | null;
  round: number;
  ballot: number;
  lastVote: InvestitureVote | null;
  message: string;
  /** Candidaturas rivales que ya se sometieron a investidura en esta legislatura. */
  candidates: string[];
  repeated: number;
}

/** Encuesta simulada de la partida. Los campos opcionales faltan en sondeos de guardados antiguos. */
export interface PollPoint {
  label: string;
  /** Estimación de voto en % sobre voto válido a candidaturas; suma 100. */
  values: Record<string, number>;
  /** Siempre es una simulación del juego, nunca un dato real. */
  simulated?: true;
  seed?: number;
  week?: number;
  /** Fin del trabajo de campo (AAAA-MM-DD), derivado de la fecha electoral de la partida. */
  date?: string;
  pollster?: string;
  method?: string;
  sample?: number;
  /** Entrevistas con voto decidido, base del margen de error. */
  effectiveSample?: number;
  /** ± puntos con un 95 % de confianza. */
  margin?: number;
  /** Participación estimada en % de la muestra. */
  turnout?: number;
  /** Indecisos en % de la muestra. */
  undecided?: number;
  /** Intención directa en % de la muestra; con indecisos y abstención suma 100. */
  intention?: Record<string, number>;
  /** Escaños proyectados con el reparto territorial del motor electoral. */
  seats?: Record<string, number>;
  /** Variación de la estimación respecto al sondeo anterior, en puntos. */
  delta?: Record<string, number>;
}

export interface GameState {
  version: 1 | 2 | 3 | 4;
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
  previousResults: ElectionResult | null;
  history: { label: string; seats: number; pct: number }[];
  coalition: CoalitionState;
  government: Government | null;
  legislature: number;
  weekly: Record<string, number>;
  tutorialSeen: boolean;
  counter: number;
  campaignKind: CampaignKind;
  goals: WeeklyGoal[];
  debate: DebateState | null;
  /** Uso acumulado de cada canal publicitario; decae cada semana. */
  saturation: Record<string, number>;
  prep: { debate: number; team: number };
  rivalMoves: RivalMove[];
  chronicle: Chronicle[];
}

export interface NewGameConfig {
  scenario: ScenarioId;
  difficulty: Difficulty;
  electionDate: string;
  totalWeeks: number;
  campaignKind?: CampaignKind;
  party: Omit<Party, "id" | "isPlayer" | "ai" | "homeRegions">;
  /** Si se indica, el jugador dirige esa candidatura existente en lugar de crear una. */
  existingPartyId?: string;
}