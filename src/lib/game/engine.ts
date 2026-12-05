import { ISSUES, SCENARIOS } from "./data";
import type {
  CoalitionState, ElectionResult, EventEffect, GameState, Issue, NewGameConfig, NewsItem, Party, PendingEvent, Tone,
} from "./types";

export type Rng = () => number;
const defaultRng: Rng = () => Math.random();

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rand = (rng: Rng, a: number, b: number) => a + rng() * (b - a);
const pick = <T,>(rng: Rng, list: T[]): T => list[Math.floor(rng() * list.length)] ?? list[0]!;
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s)) as GameState;

export const START_MONEY = { facil: 900_000, normal: 650_000, dificil: 450_000 } as const;
const PLAYER_STRENGTH = { facil: 0.85, normal: 0.6, dificil: 0.42 } as const;
const RIVAL_POWER = { facil: 0.7, normal: 1, dificil: 1.35 } as const;

export function player(s: GameState): Party {
  return s.parties.find((p) => p.isPlayer)!;
}
export function partyById(s: GameState, id: string): Party | undefined {
  return s.parties.find((p) => p.id === id);
}
export function totalSeats(s: GameState): number {
  return s.regions.reduce((a, r) => a + r.seats, 0);
}
export function majority(s: GameState): number {
  return Math.floor(totalSeats(s) / 2) + 1;
}
export function weekLabel(s: GameState): string {
  return `S${s.week}`;
}

function addNews(s: GameState, title: string, body: string, tone: Tone) {
  s.counter += 1;
  const label = s.phase === "gobierno" || s.phase === "oposicion"
    ? `Mes ${(s.government?.month ?? 0) + 1}`
    : s.phase === "campana" ? `Semana ${s.week}` : "Elecciones";
  const item: NewsItem = { id: `n${s.counter}`, label, title, body, tone };
  s.news = [item, ...s.news].slice(0, 40);
}

// ---------- apoyo ----------
export function regionShares(s: GameState, rid: string): Record<string, number> {
  let total = 0;
  for (const p of s.parties) total += s.support[p.id]?.[rid] ?? 0;
  const out: Record<string, number> = {};
  for (const p of s.parties) out[p.id] = total > 0 ? (s.support[p.id]?.[rid] ?? 0) / total : 0;
  return out;
}

export function nationalShares(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  let voters = 0;
  for (const r of s.regions) {
    voters += r.voters;
    const sh = regionShares(s, r.id);
    for (const p of s.parties) out[p.id] = (out[p.id] ?? 0) + (sh[p.id] ?? 0) * r.voters;
  }
  for (const k of Object.keys(out)) out[k] = (out[k] ?? 0) / voters;
  return out;
}

export function regionLeader(s: GameState, rid: string): { id: string; share: number; margin: number } {
  const sh = Object.entries(regionShares(s, rid)).sort((a, b) => b[1] - a[1]);
  const first = sh[0] ?? ["", 0];
  const second = sh[1] ?? ["", 0];
  return { id: first[0], share: first[1], margin: first[1] - second[1] };
}

function boostRegion(s: GameState, pid: string, rid: string, pct: number) {
  const row = s.support[pid];
  if (!row) return;
  row[rid] = Math.max(0.5, (row[rid] ?? 1) * (1 + pct));
}
function boostAll(s: GameState, pid: string, pct: number) {
  for (const r of s.regions) boostRegion(s, pid, r.id, pct);
}

/** D'Hondt con umbral mínimo regional. */
export function dhondt(votes: Record<string, number>, seats: number, threshold = 0.03): Record<string, number> {
  const total = Object.values(votes).reduce((a, b) => a + b, 0);
  const eligible = Object.entries(votes).filter(([, v]) => total > 0 && v / total >= threshold);
  const out: Record<string, number> = {};
  for (const [id] of Object.entries(votes)) out[id] = 0;
  for (let i = 0; i < seats; i++) {
    let best = "";
    let bestQ = -1;
    for (const [id, v] of eligible) {
      const q = v / ((out[id] ?? 0) + 1);
      if (q > bestQ) { bestQ = q; best = id; }
    }
    if (!best) break;
    out[best] = (out[best] ?? 0) + 1;
  }
  return out;
}

export function projectSeats(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of s.regions) {
    const sh = regionShares(s, r.id);
    const seats = dhondt(sh, r.seats);
    for (const [id, n] of Object.entries(seats)) out[id] = (out[id] ?? 0) + n;
  }
  return out;
}

function recordPoll(s: GameState, rng: Rng) {
  const nat = nationalShares(s);
  const values: Record<string, number> = {};
  for (const [id, v] of Object.entries(nat)) values[id] = Math.max(0.3, Math.round((v * 100 + rand(rng, -1.2, 1.2)) * 10) / 10);
  s.polls = [...s.polls, { label: weekLabel(s), values }].slice(-16);
}

// ---------- creación ----------
export function createGame(cfg: NewGameConfig, rng: Rng = defaultRng): GameState {
  const sc = SCENARIOS[cfg.scenario];
  const me: Party = { ...cfg.party, id: "jugador", isPlayer: true, ai: "equilibrada", homeRegions: [] };
  const parties: Party[] = [me, ...sc.rivals.map((p) => ({ ...p, isPlayer: false }))];
  const support: Record<string, Record<string, number>> = {};
  for (const p of parties) {
    support[p.id] = {};
    for (const reg of sc.regions) {
      const dist = Math.abs(p.ideology - reg.lean);
      let score = 100 * Math.exp(-dist / 5);
      if (p.homeRegions.length) score *= p.homeRegions.includes(reg.id) ? 2.2 : 0.06;
      if (p.isPlayer) score *= PLAYER_STRENGTH[cfg.difficulty];
      score *= rand(rng, 0.85, 1.15);
      support[p.id]![reg.id] = score;
    }
  }
  const s: GameState = {
    version: 1,
    scenario: cfg.scenario,
    countryName: sc.country,
    difficulty: cfg.difficulty,
    electionDate: cfg.electionDate,
    week: 1,
    totalWeeks: cfg.totalWeeks,
    money: START_MONEY[cfg.difficulty],
    energy: 100,
    maxEnergy: 100,
    popularity: 45 + me.leader.carisma * 2,
    parties,
    regions: sc.regions.map((x) => ({ ...x })),
    support,
    polls: [],
    news: [],
    pendingEvent: null,
    phase: "campana",
    results: null,
    history: [],
    coalition: { partners: [], attempts: {}, rejected: [] },
    government: null,
    legislature: 1,
    weekly: {},
    tutorialSeen: false,
    counter: 0,
  };
  recordPoll(s, rng);
  addNews(s, `${me.name} entra en la carrera`, `${me.leader.name} presenta la candidatura de ${me.abbr} con un programa ${ISSUES.length} ejes. Las primeras encuestas la sitúan como outsider.`, "neu");
  return s;
}

// ---------- acciones de campaña ----------
export type ActionId = "mitin" | "visita" | "publicidad" | "debate" | "propuesta" | "redes" | "alianza" | "recaudar";
export interface ActionDef {
  id: ActionId;
  name: string;
  cost: number;
  energy: number;
  target?: "region" | "issue" | "party";
  desc: string;
  limit?: number; // usos por semana
}

export const ACTIONS: ActionDef[] = [
  { id: "mitin", name: "Mitin", cost: 40_000, energy: 25, target: "region", desc: "Gran acto en una región. Efecto fuerte allí, mayor con carisma alto. Rinde menos si repites región la misma semana." },
  { id: "visita", name: "Visita regional", cost: 12_000, energy: 15, target: "region", desc: "Recorrido barato por una región. Efecto pequeño pero sube tu popularidad." },
  { id: "publicidad", name: "Publicidad", cost: 150_000, energy: 10, desc: "Campaña en televisión y exteriores: sube el apoyo en todo el país." },
  { id: "debate", name: "Debate", cost: 20_000, energy: 35, limit: 1, desc: "Debate televisado. Arriesgado: tu atributo de debate decide si ganas o pierdes apoyo. 1 por semana." },
  { id: "propuesta", name: "Propuesta", cost: 30_000, energy: 20, target: "issue", desc: "Presenta una medida estrella. Funciona mejor donde ese tema es prioritario y tu postura encaja." },
  { id: "redes", name: "Redes sociales", cost: 8_000, energy: 10, limit: 3, desc: "Barato pero impredecible: puede hacerse viral o generar polémica." },
  { id: "alianza", name: "Alianza", cost: 50_000, energy: 20, target: "party", limit: 1, desc: "Propón un acuerdo preelectoral a un rival. Si acepta, absorbes parte de su voto y será más fácil pactar después." },
  { id: "recaudar", name: "Recaudar fondos", cost: 0, energy: 20, limit: 2, desc: "Cena con donantes. Ingresas dinero según tu gestión, con un pequeño coste de imagen." },
];

export function canDo(s: GameState, a: ActionDef): string | null {
  if (s.phase !== "campana") return "La campaña ha terminado";
  if (s.pendingEvent) return "Resuelve el evento pendiente";
  if (s.money < a.cost) return "Fondos insuficientes";
  if (s.energy < a.energy) return "Energía insuficiente";
  if (a.limit && (s.weekly[a.id] ?? 0) >= a.limit) return "Límite semanal alcanzado";
  return null;
}

export function pactAffinity(a: Party, b: Party): number {
  return clamp(1 - Math.abs(a.ideology - b.ideology) / 14, 0, 1);
}

export interface ActionOutcome { state: GameState; title: string; detail: string; tone: Tone }

export function performAction(s0: GameState, id: ActionId, target: string | undefined, rng: Rng = defaultRng): ActionOutcome {
  const def = ACTIONS.find((a) => a.id === id)!;
  const blocked = canDo(s0, def);
  if (blocked) return { state: s0, title: "No disponible", detail: blocked, tone: "neg" };
  const s = clone(s0);
  const me = player(s);
  s.money -= def.cost;
  s.energy -= def.energy;
  s.weekly[id] = (s.weekly[id] ?? 0) + 1;
  const charisma = 0.7 + me.leader.carisma * 0.06;
  const pop = 0.8 + s.popularity / 250;
  let title = def.name;
  let detail = "";
  let tone: Tone = "pos";

  switch (id) {
    case "mitin": {
      const rid = target ?? s.regions[0]!.id;
      const key = `mitin:${rid}`;
      const rep = s.weekly[key] ?? 0;
      s.weekly[key] = rep + 1;
      const pct = rand(rng, 0.06, 0.1) * charisma * pop / (1 + rep);
      boostRegion(s, me.id, rid, pct);
      const name = s.regions.find((r) => r.id === rid)?.name ?? "";
      title = `Mitin en ${name}`;
      detail = `+${(pct * 100).toFixed(1)}% de apoyo relativo en ${name}${rep ? " (efecto reducido por repetición)" : ""}.`;
      break;
    }
    case "visita": {
      const rid = target ?? s.regions[0]!.id;
      const pct = rand(rng, 0.025, 0.045) * pop;
      boostRegion(s, me.id, rid, pct);
      s.popularity = clamp(s.popularity + 1, 0, 100);
      const name = s.regions.find((r) => r.id === rid)?.name ?? "";
      title = `Visita a ${name}`;
      detail = `+${(pct * 100).toFixed(1)}% en ${name} y +1 de popularidad.`;
      break;
    }
    case "publicidad": {
      const pct = rand(rng, 0.03, 0.05) * pop;
      boostAll(s, me.id, pct);
      detail = `Tu mensaje llega a todo el país: +${(pct * 100).toFixed(1)}% de apoyo relativo.`;
      break;
    }
    case "debate": {
      const chance = clamp(0.3 + me.leader.debate * 0.055 + (s.popularity - 50) / 300, 0.1, 0.9);
      if (rng() < chance) {
        const pct = rand(rng, 0.05, 0.08);
        boostAll(s, me.id, pct);
        s.popularity = clamp(s.popularity + 5, 0, 100);
        title = "¡Ganas el debate!";
        detail = `Los analistas te dan como vencedor: +${(pct * 100).toFixed(1)}% nacional y +5 popularidad.`;
        addNews(s, `${me.leader.name} se impone en el debate`, "Las encuestas flash dan ventaja clara a la candidata de " + me.abbr + ".", "pos");
      } else {
        boostAll(s, me.id, -0.035);
        s.popularity = clamp(s.popularity - 4, 0, 100);
        title = "Debate perdido";
        detail = "Un lapsus en el cara a cara te cuesta un -3.5% nacional y -4 de popularidad.";
        tone = "neg";
        addNews(s, `Tropiezo de ${me.abbr} en el debate`, "Los rivales aprovechan un error para dominar la conversación.", "neg");
      }
      break;
    }
    case "propuesta": {
      const issue = (target ?? "economia") as Issue;
      const key = `prop:${issue}`;
      const rep = s.weekly[key] ?? 0;
      s.weekly[key] = rep + 1;
      const stance = me.policies[issue] * 5; // -10..10
      let gain = 0;
      for (const r of s.regions) {
        const fit = clamp(1 - Math.abs(stance - r.lean) / 14, 0, 1);
        const pct = (r.priority === issue ? 0.07 : 0.015) * fit * charisma / (1 + rep);
        boostRegion(s, me.id, r.id, pct);
        gain += pct * r.voters;
      }
      const label = ISSUES.find((i) => i.id === issue)?.label ?? issue;
      title = `Propuesta de ${label}`;
      detail = `Impacto medio ${((gain / s.regions.reduce((a, r) => a + r.voters, 0)) * 100).toFixed(1)}%, mayor en regiones donde ${label.toLowerCase()} es prioridad.`;
      break;
    }
    case "redes": {
      if (rng() < 0.7) {
        const pct = rand(rng, 0.01, 0.04);
        boostAll(s, me.id, pct);
        s.popularity = clamp(s.popularity + 2, 0, 100);
        title = "¡Vídeo viral!";
        detail = `Tu publicación arrasa: +${(pct * 100).toFixed(1)}% nacional.`;
      } else {
        boostAll(s, me.id, -0.02);
        s.popularity = clamp(s.popularity - 3, 0, 100);
        title = "Polémica en redes";
        detail = "Un mensaje mal recibido te cuesta -2% nacional y -3 de popularidad.";
        tone = "neg";
      }
      break;
    }
    case "alianza": {
      const other = s.parties.find((p) => p.id === target && !p.isPlayer);
      if (!other || other.allied) return { state: s0, title: "No disponible", detail: "Elige un partido sin acuerdo previo.", tone: "neg" };
      const chance = clamp(0.15 + pactAffinity(me, other) * 0.55 + (s.popularity - 50) / 200, 0.05, 0.85);
      if (rng() < chance) {
        other.allied = true;
        for (const r of s.regions) {
          const moved = (s.support[other.id]?.[r.id] ?? 0) * 0.12;
          s.support[other.id]![r.id] = (s.support[other.id]?.[r.id] ?? 0) - moved;
          s.support[me.id]![r.id] = (s.support[me.id]?.[r.id] ?? 0) + moved;
        }
        title = `Acuerdo con ${other.abbr}`;
        detail = `${other.name} se suma a tu proyecto: parte de su electorado te apoya y será un socio preferente.`;
        addNews(s, `${me.abbr} y ${other.abbr} sellan una alianza`, "El acuerdo reordena el tablero a pocas semanas de las urnas.", "pos");
      } else {
        s.popularity = clamp(s.popularity - 2, 0, 100);
        title = `${other.abbr} rechaza la alianza`;
        detail = `Probabilidad era ${(chance * 100).toFixed(0)}%. -2 de popularidad.`;
        tone = "neg";
      }
      break;
    }
    case "recaudar": {
      const amount = Math.round(rand(rng, 50_000, 90_000) * (0.6 + me.leader.gestion * 0.08) / 1000) * 1000;
      s.money += amount;
      s.popularity = clamp(s.popularity - 1, 0, 100);
      detail = `Recaudas ${fmtMoney(amount)}. -1 popularidad por la imagen de elitismo.`;
      break;
    }
  }
  return { state: s, title, detail, tone };
}

// ---------- eventos ----------
const CAMPAIGN_EVENTS: Omit<PendingEvent, "id">[] = [
  { title: "Escándalo de un concejal", body: "Un concejal de tu partido aparece en una investigación por contratos irregulares.",
    options: [
      { label: "Expulsarlo de inmediato", hint: "Pequeña caída, imagen firme", effect: { national: -0.01, popularity: 3 } },
      { label: "Defender su presunción de inocencia", hint: "Arriesgado", effect: {}, risk: { chance: 0.55, effect: { national: -0.06, popularity: -6 }, text: "Aparecen nuevas pruebas y el escándalo crece." } },
    ] },
  { title: "Donación de un gran empresario", body: "Un empresario ofrece 200.000 € para tu campaña, pero tiene fama polémica.",
    options: [
      { label: "Aceptar la donación", hint: "+200.000 €, riesgo de imagen", effect: { money: 200_000 }, risk: { chance: 0.4, effect: { national: -0.04, popularity: -4 }, text: "La prensa destapa la donación." } },
      { label: "Rechazarla públicamente", hint: "+ popularidad", effect: { popularity: 4, national: 0.01 } },
    ] },
  { title: "Huelga del transporte", body: "Una huelga paraliza las grandes ciudades. Los medios piden tu posición.",
    options: [
      { label: "Apoyar a los trabajadores", hint: "Gusta a la izquierda", effect: { national: 0.015 } },
      { label: "Pedir servicios mínimos", hint: "Gusta al centro y la derecha", effect: { national: 0.01, popularity: 1 } },
      { label: "No pronunciarse", hint: "Sin efecto", effect: {} },
    ] },
  { title: "Entrevista en horario estelar", body: "Te invitan al programa más visto, pero eso supone un día sin agenda.",
    options: [
      { label: "Acudir", hint: "-20 energía, buen escaparate", effect: { energy: -20, national: 0.03, popularity: 3 } },
      { label: "Declinar", hint: "Sin efecto", effect: {} },
    ] },
  { title: "Ola de calor histórica", body: "Temperaturas récord reabren el debate climático.",
    options: [
      { label: "Presentar plan climático", hint: "Coste 30.000 €", effect: { money: -30_000, national: 0.025 } },
      { label: "Centrarse en la economía", hint: "Neutral", effect: { national: 0.005 } },
    ] },
  { title: "Fallo en un acto", body: "El sonido falla en pleno mitin y se vuelve meme.",
    options: [
      { label: "Reírte de ti misma en redes", hint: "Puede salir bien", effect: {}, risk: { chance: 0.35, effect: { popularity: -3 }, text: "No a todos les hizo gracia." } },
      { label: "Ignorarlo", hint: "Pequeña caída", effect: { popularity: -2 } },
    ] },
  { title: "Encuesta filtrada", body: "Un sondeo interno te da como sorpresa de la campaña.",
    options: [
      { label: "Difundirla", hint: "Efecto arrastre", effect: { national: 0.02 }, risk: { chance: 0.3, effect: { national: -0.02 }, text: "Te acusan de manipular encuestas." } },
      { label: "Prudencia", hint: "+ energía al equipo", effect: { energy: 15 } },
    ] },
];

const GOV_EVENTS: Omit<PendingEvent, "id">[] = [
  { title: "Crisis energética", body: "El precio de la luz se dispara.",
    options: [
      { label: "Topar precios", hint: "+aprobación, -economía", effect: { approval: 5, economy: -4 } },
      { label: "Dejar actuar al mercado", hint: "-aprobación, +economía", effect: { approval: -5, economy: 3 } },
    ] },
  { title: "Socio descontento", body: "Un socio amenaza con romper si no se atiende su agenda.",
    options: [
      { label: "Negociar concesiones", hint: "+estabilidad, -aprobación", effect: { stability: 10, approval: -2 } },
      { label: "Mantener el rumbo", hint: "-estabilidad", effect: { stability: -12, approval: 1 } },
    ] },
  { title: "Datos de empleo", body: "El paro baja más de lo previsto.",
    options: [
      { label: "Rueda de prensa triunfal", hint: "+aprobación", effect: { approval: 4 } },
      { label: "Prudencia institucional", hint: "+estabilidad", effect: { stability: 4, approval: 1 } },
    ] },
  { title: "Inundaciones", body: "Temporales graves en el litoral.",
    options: [
      { label: "Ayudas urgentes", hint: "-economía, +aprobación", effect: { economy: -3, approval: 6 } },
      { label: "Ayudas ordinarias", hint: "Riesgo de críticas", effect: {}, risk: { chance: 0.6, effect: { approval: -7 }, text: "Las víctimas critican la lentitud." } },
    ] },
  { title: "Caso de corrupción", body: "Un alto cargo es investigado.",
    options: [
      { label: "Cese inmediato", hint: "Coste moderado", effect: { approval: -2, stability: 2 } },
      { label: "Esperar a la justicia", hint: "Arriesgado", effect: {}, risk: { chance: 0.5, effect: { approval: -9, stability: -10 }, text: "El caso salpica al gobierno." } },
    ] },
];

function rollEvent(s: GameState, rng: Rng, pool: Omit<PendingEvent, "id">[]) {
  const ev = pick(rng, pool);
  s.counter += 1;
  s.pendingEvent = { ...ev, id: `e${s.counter}` };
}

function applyEffect(s: GameState, e: EventEffect) {
  const me = player(s);
  if (e.national) boostAll(s, me.id, e.national);
  if (e.money) s.money = Math.max(0, s.money + e.money);
  if (e.energy) s.energy = clamp(s.energy + e.energy, 0, s.maxEnergy);
  if (e.popularity) s.popularity = clamp(s.popularity + e.popularity, 0, 100);
  if (s.government) {
    const g = s.government;
    const mine = g.leaderParty === me.id;
    // en la oposición, la aprobación representa la del gobierno rival
    if (e.approval) g.approval = clamp(g.approval + (mine ? e.approval : -e.approval / 2), 0, 100);
    if (e.stability) g.stability = clamp(g.stability + e.stability, 0, 100);
    if (e.economy) g.economy = clamp(g.economy + e.economy, 0, 100);
  }
}

export function resolveEvent(s0: GameState, idx: number, rng: Rng = defaultRng): { state: GameState; text: string; tone: Tone } {
  const ev = s0.pendingEvent;
  const opt = ev?.options[idx];
  if (!ev || !opt) return { state: s0, text: "", tone: "neu" };
  const s = clone(s0);
  applyEffect(s, opt.effect);
  let text = `Decisión: ${opt.label}.`;
  let tone: Tone = "neu";
  if (opt.risk) {
    if (rng() < opt.risk.chance) {
      applyEffect(s, opt.risk.effect);
      text = opt.risk.text;
      tone = "neg";
    } else {
      text = "La jugada sale bien.";
      tone = "pos";
    }
  }
  addNews(s, ev.title, `${opt.label}. ${text}`, tone);
  s.pendingEvent = null;
  return { state: s, text, tone };
}

// ---------- fin de semana ----------
function rivalTurn(s: GameState, rng: Rng) {
  const power = RIVAL_POWER[s.difficulty];
  const me = player(s);
  for (const p of s.parties) {
    if (p.isPlayer) continue;
    const roll = rng();
    if (p.ai === "regional") {
      for (const rid of p.homeRegions) boostRegion(s, p.id, rid, rand(rng, 0.01, 0.04) * power);
      if (roll < 0.25) addNews(s, `${p.abbr} refuerza su feudo`, `${p.leader.name} multiplica actos en sus territorios.`, "neu");
    } else if (p.ai === "agresiva" && roll < 0.35) {
      boostAll(s, me.id, -rand(rng, 0.01, 0.025) * power);
      boostAll(s, p.id, 0.01 * power);
      addNews(s, `${p.abbr} carga contra ${me.abbr}`, `${p.leader.name} lanza una campaña negativa contra tu candidatura.`, "neg");
    } else {
      // campaña en la región más disputada
      let best = s.regions[0]!.id;
      let bestScore = -1;
      for (const r of s.regions) {
        const sh = regionShares(s, r.id)[p.id] ?? 0;
        const sc = r.seats * (1 - Math.abs(0.3 - sh));
        if (sc > bestScore) { bestScore = sc; best = r.id; }
      }
      boostRegion(s, p.id, best, rand(rng, 0.04, 0.08) * power);
      boostAll(s, p.id, rand(rng, 0, 0.015) * power);
      if (roll < 0.3) {
        const name = s.regions.find((r) => r.id === best)?.name ?? "";
        addNews(s, `${p.abbr} se vuelca en ${name}`, `${p.leader.name} celebra un multitudinario mitin en ${name}.`, "neu");
      }
    }
  }
  for (const p of s.parties) for (const r of s.regions) boostRegion(s, p.id, r.id, rand(rng, -0.015, 0.015));
}

export function endWeek(s0: GameState, rng: Rng = defaultRng): GameState {
  if (s0.phase !== "campana" || s0.pendingEvent) return s0;
  const s = clone(s0);
  rivalTurn(s, rng);
  const me = player(s);
  const share = nationalShares(s)[me.id] ?? 0;
  const donations = Math.round((25_000 + share * 600_000) / 1000) * 1000;
  s.money += donations;
  s.energy = s.maxEnergy;
  s.weekly = {};
  s.popularity = clamp(s.popularity + (50 - s.popularity) * 0.05, 0, 100);
  s.week += 1;
  if (s.week > s.totalWeeks) {
    return runElection(s, rng);
  }
  recordPoll(s, rng);
  if (rng() < 0.5) rollEvent(s, rng, CAMPAIGN_EVENTS);
  return s;
}

// ---------- elecciones ----------
export function runElection(s0: GameState, rng: Rng = defaultRng): GameState {
  const s = clone(s0);
  const turnout = clamp(0.66 + rand(rng, -0.06, 0.06), 0.5, 0.85);
  const res: ElectionResult = { label: `Elecciones ${s.legislature === 1 ? "generales" : `legislatura ${s.legislature}`}`, turnout, regions: {}, votes: {}, seats: {}, pct: {} };
  for (const r of s.regions) {
    const sh = regionShares(s, r.id);
    const votes: Record<string, number> = {};
    for (const p of s.parties) votes[p.id] = Math.round(r.voters * 1e6 * turnout * (sh[p.id] ?? 0) * rand(rng, 0.94, 1.06));
    const seats = dhondt(votes, r.seats);
    res.regions[r.id] = { votes, seats };
    for (const p of s.parties) {
      res.votes[p.id] = (res.votes[p.id] ?? 0) + (votes[p.id] ?? 0);
      res.seats[p.id] = (res.seats[p.id] ?? 0) + (seats[p.id] ?? 0);
    }
  }
  const total = Object.values(res.votes).reduce((a, b) => a + b, 0);
  for (const p of s.parties) res.pct[p.id] = ((res.votes[p.id] ?? 0) / total) * 100;
  s.results = res;
  s.phase = "resultados";
  s.pendingEvent = null;
  const me = player(s);
  s.history = [...s.history, { label: res.label, seats: res.seats[me.id] ?? 0, pct: res.pct[me.id] ?? 0 }];
  s.coalition = { partners: [], attempts: {}, rejected: [] };
  addNews(s, "Noche electoral", `${me.abbr} obtiene ${res.seats[me.id] ?? 0} escaños (${(res.pct[me.id] ?? 0).toFixed(1)}%). Participación del ${(turnout * 100).toFixed(1)}%.`, "neu");
  return s;
}

export function seatsOf(s: GameState, ids: string[]): number {
  return ids.reduce((a, id) => a + (s.results?.seats[id] ?? 0), 0);
}

export type Concession = "ninguna" | "ministerios" | "programa";
export function pactChance(s: GameState, pid: string, c: Concession): number {
  const me = player(s);
  const other = partyById(s, pid);
  if (!other || !s.results) return 0;
  const mySeats = s.results.seats[me.id] ?? 0;
  const theirs = s.results.seats[pid] ?? 0;
  let ch = 0.1 + pactAffinity(me, other) * 0.6;
  if (other.allied) ch += 0.2;
  if (c === "ministerios") ch += 0.2;
  if (c === "programa") ch += 0.15;
  if (theirs > mySeats) ch -= 0.3;
  ch -= (s.coalition.attempts[pid] ?? 0) * 0.1;
  return clamp(ch, 0.03, 0.95);
}

export function proposePact(s0: GameState, pid: string, c: Concession, rng: Rng = defaultRng): { state: GameState; ok: boolean; text: string } {
  const other = partyById(s0, pid);
  if (!other || s0.phase !== "coalicion" || s0.coalition.partners.includes(pid) || s0.coalition.rejected.includes(pid)) {
    return { state: s0, ok: false, text: "Negociación no disponible" };
  }
  const s = clone(s0);
  const ch = pactChance(s0, pid, c);
  const co: CoalitionState = s.coalition;
  co.attempts[pid] = (co.attempts[pid] ?? 0) + 1;
  if (rng() < ch) {
    co.partners.push(pid);
    if (c === "ministerios") s.popularity = clamp(s.popularity - 2, 0, 100);
    if (c === "programa") {
      const me = player(s);
      me.ideology = clamp(me.ideology + Math.sign(other.ideology - me.ideology), -10, 10);
    }
    return { state: s, ok: true, text: `${other.name} se une a tu coalición.` };
  }
  if ((co.attempts[pid] ?? 0) >= 2) co.rejected.push(pid);
  return { state: s, ok: false, text: `${other.name} rechaza la oferta${co.rejected.includes(pid) ? " y rompe las negociaciones" : ""}.` };
}

export function leaveResults(s0: GameState): GameState {
  const s = clone(s0);
  const me = player(s);
  if ((s.results?.seats[me.id] ?? 0) >= majority(s)) return formGovernment(s);
  s.phase = "coalicion";
  return s;
}

export function formGovernment(s0: GameState): GameState {
  const s = clone(s0);
  const me = player(s);
  const partners = s.coalition.partners;
  if (seatsOf(s, [me.id, ...partners]) < majority(s)) return s0;
  s.government = { leaderParty: me.id, partners, month: 0, approval: 52 + s.popularity / 10, stability: clamp(85 - partners.length * 12, 20, 95), economy: 50, actedThisMonth: false };
  s.phase = "gobierno";
  addNews(s, `${me.leader.name}, investida presidenta`, partners.length ? `Gobierno de coalición con ${partners.map((id) => partyById(s, id)?.abbr).join(", ")}.` : "Gobierno en solitario con mayoría absoluta.", "pos");
  return s;
}

/** El mayor partido rival intenta formar gobierno con los rivales más afines. */
export function goOpposition(s0: GameState): GameState {
  const s = clone(s0);
  const me = player(s);
  const res = s.results;
  if (!res) return s0;
  const rivals = s.parties.filter((p) => !p.isPlayer).sort((a, b) => (res.seats[b.id] ?? 0) - (res.seats[a.id] ?? 0));
  const leader = rivals[0]!;
  const partners: string[] = [];
  let seats = res.seats[leader.id] ?? 0;
  const others = rivals.slice(1).sort((a, b) => pactAffinity(leader, b) - pactAffinity(leader, a));
  for (const p of others) {
    if (seats >= majority(s)) break;
    partners.push(p.id);
    seats += res.seats[p.id] ?? 0;
  }
  s.government = { leaderParty: leader.id, partners, month: 0, approval: 50, stability: clamp(seats >= majority(s) ? 75 - partners.length * 10 : 35, 15, 90), economy: 50, actedThisMonth: false };
  s.phase = "oposicion";
  addNews(s, `${leader.leader.name} forma gobierno`, `${leader.abbr} gobernará${partners.length ? ` con ${partners.map((id) => partyById(s, id)?.abbr).join(", ")}` : ""}. ${me.abbr} lidera la oposición.`, "neu");
  return s;
}

// ---------- legislatura ----------
export const LEGISLATURE_MONTHS = 24;
export type GovActionId = "ley" | "inversion" | "austeridad" | "prensa" | "dialogo" | "control" | "alternativa" | "censura";
export interface GovActionDef { id: GovActionId; name: string; desc: string; target?: "issue"; who: "gobierno" | "oposicion" }
export const GOV_ACTIONS: GovActionDef[] = [
  { id: "ley", name: "Aprobar ley", desc: "Impulsa una ley en un tema. Sube la aprobación si encaja con el país, pero tensiona a socios lejanos.", target: "issue", who: "gobierno" },
  { id: "inversion", name: "Plan de inversión", desc: "+Aprobación y +economía a corto plazo, con riesgo de déficit.", who: "gobierno" },
  { id: "austeridad", name: "Ajuste fiscal", desc: "+Economía a medio plazo, -aprobación.", who: "gobierno" },
  { id: "prensa", name: "Rueda de prensa", desc: "Comunica tus logros. Depende del carisma.", who: "gobierno" },
  { id: "dialogo", name: "Reunión con socios", desc: "+Estabilidad del gobierno.", who: "gobierno" },
  { id: "control", name: "Control al gobierno", desc: "Desgasta al gobierno y sube tu popularidad.", who: "oposicion" },
  { id: "alternativa", name: "Propuesta alternativa", desc: "Presenta un plan propio: +apoyo para las próximas elecciones.", who: "oposicion" },
  { id: "censura", name: "Moción de censura", desc: "Si el gobierno está débil (estabilidad < 35), puedes forzar elecciones anticipadas.", who: "oposicion" },
];

export function govAction(s0: GameState, id: GovActionId, target: string | undefined, rng: Rng = defaultRng): ActionOutcome {
  const g0 = s0.government;
  if (!g0 || g0.actedThisMonth || s0.pendingEvent) return { state: s0, title: "No disponible", detail: g0?.actedThisMonth ? "Ya actuaste este mes" : "Resuelve el evento pendiente", tone: "neg" };
  const s = clone(s0);
  const g = s.government!;
  const me = player(s);
  g.actedThisMonth = true;
  let title = GOV_ACTIONS.find((a) => a.id === id)?.name ?? "";
  let detail = "";
  let tone: Tone = "pos";
  switch (id) {
    case "ley": {
      const issue = (target ?? "economia") as Issue;
      const stance = me.policies[issue] * 5;
      const avgLean = s.regions.reduce((a, r) => a + r.lean * r.voters, 0) / s.regions.reduce((a, r) => a + r.voters, 0);
      const fit = clamp(1 - Math.abs(stance - avgLean) / 12, 0, 1);
      const ap = Math.round(-2 + fit * 9 + rand(rng, -1, 1));
      const tension = g.partners.reduce((a, pid) => a + (1 - pactAffinity(me, partyById(s, pid) ?? me)) * 10, 0);
      g.approval = clamp(g.approval + ap, 0, 100);
      g.stability = clamp(g.stability - Math.round(tension), 0, 100);
      title = `Ley de ${ISSUES.find((i) => i.id === issue)?.label ?? issue}`;
      detail = `Aprobación ${ap >= 0 ? "+" : ""}${ap}, estabilidad -${Math.round(tension)}.`;
      tone = ap >= 0 ? "pos" : "neg";
      addNews(s, `El Congreso aprueba la ${title.toLowerCase()}`, detail, tone);
      break;
    }
    case "inversion":
      g.approval = clamp(g.approval + 4, 0, 100);
      g.economy = clamp(g.economy + 3, 0, 100);
      if (rng() < 0.35) { g.economy = clamp(g.economy - 6, 0, 100); detail = "Aprobación +4, pero Bruselas advierte del déficit: economía -3 neta."; tone = "neg"; }
      else detail = "Aprobación +4, economía +3.";
      break;
    case "austeridad":
      g.economy = clamp(g.economy + 6, 0, 100);
      g.approval = clamp(g.approval - 5, 0, 100);
      detail = "Economía +6, aprobación -5.";
      break;
    case "prensa": {
      const v = Math.round(rand(rng, 0, 2) + me.leader.carisma * 0.35);
      g.approval = clamp(g.approval + v, 0, 100);
      s.popularity = clamp(s.popularity + 1, 0, 100);
      detail = `Aprobación +${v}.`;
      break;
    }
    case "dialogo":
      g.stability = clamp(g.stability + 9, 0, 100);
      g.approval = clamp(g.approval - 1, 0, 100);
      detail = "Estabilidad +9, aprobación -1.";
      break;
    case "control": {
      const v = Math.round(rand(rng, 2, 5));
      g.approval = clamp(g.approval - v, 0, 100);
      s.popularity = clamp(s.popularity + 3, 0, 100);
      detail = `Aprobación del gobierno -${v}, tu popularidad +3.`;
      break;
    }
    case "alternativa":
      boostAll(s, me.id, 0.03);
      s.popularity = clamp(s.popularity + 2, 0, 100);
      detail = "+3% de apoyo relativo para las próximas elecciones.";
      break;
    case "censura":
      if (g.stability < 35) {
        addNews(s, "Prospera la moción de censura", "Se convocan elecciones anticipadas.", "pos");
        return { state: startNewCampaign(s), title: "¡Moción aprobada!", detail: "Elecciones anticipadas: vuelve la campaña.", tone: "pos" };
      }
      s.popularity = clamp(s.popularity - 4, 0, 100);
      detail = "La moción fracasa. Tu popularidad -4.";
      tone = "neg";
      break;
  }
  return { state: s, title, detail, tone };
}

export function endMonth(s0: GameState, rng: Rng = defaultRng): GameState {
  if (!s0.government || s0.pendingEvent) return s0;
  const s = clone(s0);
  const g = s.government!;
  const mine = s.phase === "gobierno";
  if (!mine) {
    // IA del gobierno rival
    const r = rng();
    if (r < 0.4) g.approval = clamp(g.approval + rand(rng, 1, 4), 0, 100);
    else if (r < 0.6) g.stability = clamp(g.stability + 5, 0, 100);
    else g.economy = clamp(g.economy + rand(rng, -2, 3), 0, 100);
  }
  g.economy = clamp(g.economy + rand(rng, -3, 3), 0, 100);
  g.approval = clamp(g.approval + (g.economy - 50) * 0.06 - 0.8 + rand(rng, -1.5, 1.5), 0, 100);
  g.stability = clamp(g.stability - (g.partners.length ? 2 : 0.5), 0, 100);
  g.month += 1;
  g.actedThisMonth = false;
  s.counter += 1;
  if (g.stability <= 0) {
    addNews(s, "Cae el gobierno", "La ruptura de la coalición fuerza elecciones anticipadas.", "neg");
    return startNewCampaign(s);
  }
  if (g.month >= LEGISLATURE_MONTHS) {
    addNews(s, "Fin de legislatura", "Se convocan elecciones generales.", "neu");
    return startNewCampaign(s);
  }
  if (rng() < 0.4) rollEvent(s, rng, GOV_EVENTS);
  return s;
}

export function startNewCampaign(s0: GameState, rng: Rng = defaultRng): GameState {
  const s = clone(s0);
  const me = player(s);
  const g = s.government;
  if (g) {
    const factor = g.leaderParty === me.id ? 0.7 + g.approval / 100 * 0.6 : 0.85 + (100 - g.approval) / 100 * 0.35;
    for (const r of s.regions) s.support[me.id]![r.id] = (s.support[me.id]?.[r.id] ?? 1) * factor;
    if (g.leaderParty !== me.id) {
      const gf = 0.7 + g.approval / 100 * 0.6;
      for (const r of s.regions) s.support[g.leaderParty]![r.id] = (s.support[g.leaderParty]?.[r.id] ?? 1) * gf;
    }
  }
  for (const p of s.parties) delete p.allied;
  s.legislature += 1;
  s.phase = "campana";
  s.week = 1;
  s.totalWeeks = 6;
  s.money = START_MONEY[s.difficulty];
  s.energy = s.maxEnergy;
  s.weekly = {};
  s.government = null;
  s.results = null;
  s.pendingEvent = null;
  s.polls = [];
  s.coalition = { partners: [], attempts: {}, rejected: [] };
  recordPoll(s, rng);
  addNews(s, "Arranca una nueva campaña", `Legislatura ${s.legislature}: ${s.totalWeeks} semanas hasta las urnas.`, "neu");
  return s;
}

export function fmtMoney(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} M€`;
  return `${Math.round(n / 1000)} k€`;
}