import { CAMPAIGN_KINDS, CHANNELS, ELECTION_RULES, ISSUES, SCENARIOS, SECTORS } from "./data";
import { POLL_HISTORY, takePoll } from "./polls";
import type {
  ActionChoice, CampaignKind, DebateApproach, DebateState, RivalMove, WeeklyGoal,
  CoalitionState, Concession, ElectionResult, ElectionSnapshot, EventEffect, GameState,
  InvestitureVote, Issue, NewGameConfig, NewsItem, PactAgreement, PactSupport, Party,
  PendingEvent, Tone,
} from "./types";

export type Rng = () => number;
const defaultRng: Rng = () => Math.random();

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const rand = (rng: Rng, a: number, b: number) => a + rng() * (b - a);
export const pick = <T,>(rng: Rng, list: T[]): T => list[Math.floor(rng() * list.length)] ?? list[0]!;
export const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s)) as GameState;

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

export function addNews(s: GameState, title: string, body: string, tone: Tone) {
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
export function boostAll(s: GameState, pid: string, pct: number) {
  for (const r of s.regions) boostRegion(s, pid, r.id, pct);
}

/** D'Hondt con umbral sobre votos válidos de la circunscripción. */
export function dhondt(
  votes: Record<string, number>, seats: number, threshold = 0.03, validVotes?: number,
): Record<string, number> {
  const partyVotes = Object.values(votes).reduce((a, b) => a + b, 0);
  const denominator = validVotes ?? partyVotes;
  const eligible = Object.entries(votes).filter(([, v]) => denominator > 0 && v / denominator >= threshold);
  const out: Record<string, number> = {};
  for (const [id] of Object.entries(votes)) out[id] = 0;
  for (let i = 0; i < seats; i++) {
    let best = "";
    let bestQ = -1;
    for (const [id, v] of eligible) {
      const q = v / ((out[id] ?? 0) + 1);
      // Empate de cocientes: más votos totales y después id alfabético (regla determinista del juego en lugar de sorteo).
      const bv = votes[best] ?? -1;
      if (q > bestQ || (q === bestQ && (v > bv || (v === bv && id < best)))) { bestQ = q; best = id; }
    }
    if (!best) break;
    out[best] = (out[best] ?? 0) + 1;
  }
  return out;
}

/** Proyección con el reparto territorial real. `scale` desplaza a cada partido en todas las circunscripciones (p. ej. una estimación demoscópica). */
export function projectSeats(s: GameState, scale?: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of s.regions) {
    let sh = regionShares(s, r.id);
    if (scale) {
      const scaled: Record<string, number> = {};
      let total = 0;
      for (const [id, v] of Object.entries(sh)) { scaled[id] = Math.max(0, v * (scale[id] ?? 1)); total += scaled[id]!; }
      if (total > 0) { for (const id of Object.keys(scaled)) scaled[id] = scaled[id]! / total; sh = scaled; }
    }
    const seats = dhondt(sh, r.seats);
    for (const [id, n] of Object.entries(seats)) out[id] = (out[id] ?? 0) + n;
  }
  return out;
}

function recordPoll(s: GameState, rng: Rng) {
  s.polls = [...s.polls, takePoll(s, rng)].slice(-POLL_HISTORY);
}

// ---------- creación ----------
export function emptyCoalition(message = ""): CoalitionState {
  return {
    partners: [], attempts: {}, rejected: [], agreements: [], counterOffer: null,
    round: 1, ballot: 1, lastVote: null, message, candidates: [], repeated: 0,
  };
}

export function createGame(cfg: NewGameConfig, rng: Rng = defaultRng): GameState {
  const sc = SCENARIOS[cfg.scenario];
  const existing = cfg.existingPartyId ? sc.rivals.find((p) => p.id === cfg.existingPartyId) : undefined;
  const me: Party = existing
    ? { ...existing, isPlayer: true, homeRegions: [...existing.homeRegions] }
    : { ...cfg.party, id: "jugador", isPlayer: true, ai: "equilibrada", homeRegions: [] };
  const parties: Party[] = existing
    ? [me, ...sc.rivals.filter((p) => p.id !== existing.id).map((p) => ({ ...p, isPlayer: false }))]
    : [me, ...sc.rivals.map((p) => ({ ...p, isPlayer: false }))];
  const support: Record<string, Record<string, number>> = {};
  for (const p of parties) {
    support[p.id] = {};
    for (const reg of sc.regions) {
      const dist = Math.abs(p.ideology - reg.lean);
      let score = 100 * Math.exp(-dist / 5);
      if (p.homeRegions.length) score *= p.homeRegions.includes(reg.id) ? 2.2 : 0.06;
      if (p.isPlayer && !existing) score *= PLAYER_STRENGTH[cfg.difficulty];
      else if (p.isPlayer) score *= PLAYER_STRENGTH[cfg.difficulty] + 0.35;
      score *= rand(rng, 0.85, 1.15);
      support[p.id]![reg.id] = score;
    }
  }
  const s: GameState = {
    version: 4,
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
    previousResults: null,
    history: [],
    coalition: emptyCoalition(),
    government: null,
    legislature: 1,
    weekly: {},
    tutorialSeen: false,
    counter: 0,
    campaignKind: cfg.campaignKind ?? "personalizada",
    goals: [],
    debate: null,
    saturation: {},
    prep: { debate: 0, team: 0 },
    rivalMoves: [], chronicle: [],
  };
  recordPoll(s, rng);
  s.goals = makeGoals(s, rng);
  addNews(s, existing ? `${me.leader.name} encabeza ${me.abbr}` : `${me.name} entra en la carrera`, existing ? `Asumes la dirección de campaña de ${me.name}. Debates previstos en las semanas ${debateWeeks(s).join(" y ")}.` : `${me.leader.name} presenta la candidatura de ${me.abbr} con un programa de ${ISSUES.length} ejes. Debates previstos en las semanas ${debateWeeks(s).join(" y ")}.`, "neu");
  return s;
}

// ---------- acciones de campaña ----------
export type ActionId = "mitin" | "visita" | "publicidad" | "entrevista" | "propuesta" | "sectorial" | "redes" | "alianza" | "preparar" | "recaudar";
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
  { id: "entrevista", name: "Entrevista o rueda de prensa", cost: 10_000, energy: 15, target: "issue", limit: 2, desc: "Elige tema y tono. Tu atributo de debate y el encaje del tema con cada territorio deciden el efecto; atacar es arriesgado." },
  { id: "propuesta", name: "Propuesta", cost: 30_000, energy: 20, target: "issue", desc: "Presenta una medida estrella. Funciona mejor donde ese tema es prioritario y tu postura encaja." },
  { id: "sectorial", name: "Acto sectorial", cost: 25_000, energy: 15, limit: 2, desc: "Reunión con un colectivo. Mueve el voto donde su tema es prioridad y según tu postura." },
  { id: "redes", name: "Redes sociales", cost: 8_000, energy: 10, limit: 3, desc: "Barato pero impredecible: puede hacerse viral o generar polémica." },
  { id: "alianza", name: "Alianza", cost: 50_000, energy: 20, target: "party", limit: 1, desc: "Propón un acuerdo preelectoral a un rival. Si acepta, absorbes parte de su voto y será más fácil pactar después." },
  { id: "preparar", name: "Preparación", cost: 35_000, energy: 20, limit: 1, desc: "Invierte en ensayar el próximo debate o en ampliar el equipo de campaña (más energía cada semana)." },
  { id: "recaudar", name: "Recaudar fondos", cost: 0, energy: 20, limit: 2, desc: "Cena con donantes. Ingresas dinero según tu gestión, con un pequeño coste de imagen." },
];

export const RALLY: Record<NonNullable<ActionChoice["size"]>, { label: string; cost: number; energy: number; mult: number }> = {
  pequeno: { label: "Acto pequeño", cost: 15_000, energy: 15, mult: 0.5 },
  mediano: { label: "Mitin mediano", cost: 40_000, energy: 25, mult: 1 },
  grande: { label: "Gran acto", cost: 90_000, energy: 35, mult: 1.8 },
};

/** Coste real de una acción según las decisiones tomadas. */
export function actionCost(a: ActionDef, c: ActionChoice = {}): { cost: number; energy: number } {
  if (a.id === "mitin") { const r = RALLY[c.size ?? "mediano"]; return { cost: r.cost, energy: r.energy }; }
  if (a.id === "publicidad") { const ch = CHANNELS[c.channel ?? "tv"]; return { cost: ch.cost, energy: ch.energy }; }
  if (a.id === "entrevista" && c.tone === "ataque") return { cost: a.cost, energy: a.energy + 5 };
  return { cost: a.cost, energy: a.energy };
}

export function canDo(s: GameState, a: ActionDef, c: ActionChoice = {}): string | null {
  if (s.phase !== "campana") return "La campaña ha terminado";
  if (s.pendingEvent) return "Resuelve el evento pendiente";
  if (s.debate) return "Termina el debate en curso";
  if (a.id === "preparar" && c.focus === "equipo" && (s.prep?.team ?? 0) >= 3) return "Equipo al máximo";
  if (a.id === "preparar" && c.focus !== "equipo" && (s.prep?.debate ?? 0) >= 3) return "Debate ya ensayado al máximo";
  const { cost, energy } = actionCost(a, c);
  if (s.money < cost) return "Fondos insuficientes";
  if (s.energy < energy) return "Energía insuficiente";
  if (a.limit && (s.weekly[a.id] ?? 0) >= a.limit) return "Límite semanal alcanzado";
  return null;
}

export function pactAffinity(a: Party, b: Party): number {
  return clamp(1 - Math.abs(a.ideology - b.ideology) / 14, 0, 1);
}

export interface ActionOutcome { state: GameState; title: string; detail: string; tone: Tone }

export function performAction(s0: GameState, id: ActionId, target: string | undefined, choice: ActionChoice = {}, rng: Rng = defaultRng): ActionOutcome {
  const def = ACTIONS.find((a) => a.id === id);
  if (!def) return { state: s0, title: "No disponible", detail: "Acción desconocida", tone: "neg" };
  const blocked = canDo(s0, def, choice);
  if (blocked) return { state: s0, title: "No disponible", detail: blocked, tone: "neg" };
  const s = clone(s0);
  const me = player(s);
  const price = actionCost(def, choice);
  s.money -= price.cost;
  s.energy -= price.energy;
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
      const size = RALLY[choice.size ?? "mediano"];
      const name = s.regions.find((r) => r.id === rid)?.name ?? "";
      const local = regionShares(s, rid)[me.id] ?? 0;
      // un gran acto donde apenas tienes base corre el riesgo de pincharse
      const flop = choice.size === "grande" ? clamp((0.15 - local) * 3, 0, 0.45) : 0;
      if (rng() < flop) {
        boostRegion(s, me.id, rid, -0.02);
        s.popularity = clamp(s.popularity - 2, 0, 100);
        title = `Pinchazo en ${name}`;
        detail = `Media entrada en el pabellón: -2% en ${name} y -2 de popularidad. Riesgo era ${Math.round(flop * 100)} %.`;
        tone = "neg";
        addNews(s, `Gradas vacías en el acto de ${me.abbr} en ${name}`, "Las imágenes del pabellón medio vacío circulan toda la jornada.", "neg");
        break;
      }
      const pct = rand(rng, 0.06, 0.1) * size.mult * charisma * pop / (1 + rep);
      boostRegion(s, me.id, rid, pct);
      if (choice.size === "grande") s.popularity = clamp(s.popularity + 2, 0, 100);
      title = `${size.label} en ${name}`;
      detail = `+${(pct * 100).toFixed(1)}% de apoyo relativo en ${name}${rep ? " (efecto reducido por repetición)" : ""}${choice.size === "grande" ? " y +2 popularidad" : ""}.`;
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
      const chKey = choice.channel ?? "tv";
      const ch = CHANNELS[chKey];
      const sat = s.saturation[chKey] ?? 0;
      s.saturation[chKey] = sat + 1;
      const eff = 1 / (1 + sat * 0.5);
      title = `Publicidad: ${ch.label}`;
      if (chKey === "exterior") {
        const rid = choice.region ?? target ?? s.regions[0]!.id;
        const pct = rand(rng, 0.035, 0.055) * pop * eff;
        boostRegion(s, me.id, rid, pct);
        const name = s.regions.find((r) => r.id === rid)?.name ?? "";
        detail = `+${(pct * 100).toFixed(1)}% en ${name}${sat ? ` (saturación: ${Math.round(eff * 100)} % de eficacia)` : ""}.`;
        break;
      }
      const spread = chKey === "digital" ? rand(rng, 0.3, 1.7) : 1;
      const pct = rand(rng, 0.03, 0.05) * pop * ch.reach * eff * spread;
      boostAll(s, me.id, pct);
      if (ch.pop) s.popularity = clamp(s.popularity + ch.pop, 0, 100);
      detail = `+${(pct * 100).toFixed(1)}% de apoyo nacional${ch.pop ? ` y +${ch.pop} popularidad` : ""}${sat ? `. Canal saturado: ${Math.round(eff * 100)} % de eficacia` : ""}.`;
      break;
    }
    case "entrevista": {
      const issue = (target ?? "economia") as Issue;
      const label = ISSUES.find((i) => i.id === issue)?.label ?? issue;
      const tn = choice.tone ?? "propositivo";
      const skill = clamp(0.35 + me.leader.debate * 0.05 + (s.popularity - 50) / 300, 0.15, 0.9);
      const stance = me.policies[issue] * 5;
      let fitSum = 0;
      for (const r of s.regions) fitSum += clamp(1 - Math.abs(stance - r.lean) / 14, 0, 1) * (r.priority === issue ? 1.5 : 0.6) * r.voters;
      const fit = fitSum / s.regions.reduce((a, r) => a + r.voters, 0);
      title = `Entrevista sobre ${label.toLowerCase()}`;
      if (tn === "defensivo") {
        s.popularity = clamp(s.popularity + 1, 0, 100);
        boostAll(s, me.id, 0.006 * fit);
        detail = "Tono prudente: sin errores, +1 popularidad y efecto pequeño.";
      } else if (tn === "propositivo") {
        if (rng() < skill + 0.1) { const pct = 0.022 * fit * charisma; boostAll(s, me.id, pct); detail = `Propuesta bien explicada: +${(pct * 100).toFixed(1)}% nacional.`; }
        else { detail = "La entrevista pasa sin pena ni gloria."; tone = "neu"; }
      } else {
        const rival = [...s.parties].filter((p) => !p.isPlayer).sort((a, b) => (nationalShares(s)[b.id] ?? 0) - (nationalShares(s)[a.id] ?? 0))[0];
        if (rival && rng() < skill - 0.05) {
          boostAll(s, rival.id, -0.025); boostAll(s, me.id, 0.015 * fit);
          detail = `Tu ataque a ${rival.abbr} sobre ${label.toLowerCase()} marca la agenda: ${rival.abbr} -2,5%, tú +${(1.5 * fit).toFixed(1)}%.`;
          addNews(s, `${me.leader.name} acorrala a ${rival.leader.name}`, `La entrevista sobre ${label.toLowerCase()} domina la conversación.`, "pos");
        } else {
          boostAll(s, me.id, -0.02); s.popularity = clamp(s.popularity - 3, 0, 100);
          detail = "El ataque suena agresivo y la audiencia lo castiga: -2% nacional y -3 popularidad.";
          tone = "neg";
        }
      }
      break;
    }
    case "sectorial": {
      const sec = SECTORS[choice.sector ?? "agrario"];
      const stance = me.policies[sec.issue] * 5;
      let gain = 0;
      for (const r of s.regions) {
        if (r.priority !== sec.issue) continue;
        const fit = clamp(1 - Math.abs(stance - r.lean) / 14, 0, 1);
        const pct = 0.05 * fit * charisma;
        boostRegion(s, me.id, r.id, pct);
        gain += 1;
      }
      boostAll(s, me.id, 0.004);
      title = `Acto con ${sec.label.toLowerCase()}`;
      detail = gain ? `Refuerzas tu voto en ${gain} circunscripciones donde este tema es prioritario.` : "Pocas circunscripciones priorizan este tema: efecto nacional pequeño.";
      if (!gain) tone = "neu";
      break;
    }
    case "preparar": {
      if (choice.focus === "equipo") {
        s.prep.team += 1;
        title = "Equipo de campaña ampliado";
        detail = `Nivel ${s.prep.team}/3: +10 de energía disponible cada semana a partir de la próxima.`;
      } else {
        s.prep.debate += 1;
        title = "Ensayo de debate";
        detail = `Nivel ${s.prep.debate}/3: +${s.prep.debate * 6} puntos de probabilidad en cada bloque del próximo debate.`;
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
  if (ev.id.startsWith("debate")) {
    const top = s.parties.filter((p) => !p.isPlayer).sort((a, b) => (nationalShares(s)[b.id] ?? 0) - (nationalShares(s)[a.id] ?? 0))[0];
    if (top) boostAll(s, top.id, tone === "neg" ? 0.03 : 0.008);
    recordPoll(s, rng);
    if (s.polls.length > 1) {
      const last = s.polls[s.polls.length - 1];
      if (last) last.label = `${weekLabel(s)} debate`;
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
  const moves: RivalMove[] = [];
  const nat = nationalShares(s);
  const leaderId = Object.entries(nat).sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const p of s.parties) {
    if (p.isPlayer) continue;
    const roll = rng();
    if (p.ai === "regional") {
      for (const rid of p.homeRegions) boostRegion(s, p.id, rid, rand(rng, 0.01, 0.04) * power);
      moves.push({ partyId: p.id, kind: "feudo", text: `${p.abbr} concentra la campaña en sus territorios.` });
      if (roll < 0.25) addNews(s, `${p.abbr} refuerza su feudo`, `${p.leader.name} multiplica actos en sus territorios.`, "neu");
    } else if (p.ai === "agresiva" && roll < 0.35) {
      boostAll(s, me.id, -rand(rng, 0.01, 0.025) * power);
      boostAll(s, p.id, 0.01 * power);
      moves.push({ partyId: p.id, kind: "ataque", text: `${p.abbr} lanza anuncios negativos contra ${me.abbr}.` });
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
      const bestName = s.regions.find((r) => r.id === best)?.name ?? "";
      moves.push(p.id === leaderId || roll > 0.7
        ? { partyId: p.id, kind: "publicidad", regionId: best, text: `${p.abbr} invierte en publicidad y un mitin en ${bestName}.` }
        : { partyId: p.id, kind: "mitin", regionId: best, text: `${p.abbr} se vuelca en ${bestName}, la plaza que más le rinde.` });
      if (roll < 0.3) {
        const name = s.regions.find((r) => r.id === best)?.name ?? "";
        addNews(s, `${p.abbr} se vuelca en ${name}`, `${p.leader.name} celebra un multitudinario mitin en ${name}.`, "neu");
      }
    }
  }
  for (const p of s.parties) for (const r of s.regions) boostRegion(s, p.id, r.id, rand(rng, -0.015, 0.015));
  s.rivalMoves = moves;
}

// ---------- objetivos semanales ----------
export function makeGoals(s: GameState, rng: Rng = defaultRng): WeeklyGoal[] {
  const me = player(s);
  const out: WeeklyGoal[] = [];
  const big = [...s.regions].sort((a, b) => b.seats - a.seats).slice(0, 12);
  const reg = pick(rng, big);
  const regShare = regionShares(s, reg.id)[me.id] ?? 0;
  const nat = nationalShares(s)[me.id] ?? 0;
  const pool: WeeklyGoal[] = [
    { id: "region", kind: "region", target: reg.id, base: regShare, goal: regShare + 0.005, reward: "energia", text: `Sube medio punto en ${reg.name}` },
    { id: "nacional", kind: "nacional", base: nat, goal: nat + 0.003, reward: "popularidad", text: "Gana 0,3 puntos en la estimación nacional" },
    { id: "caja", kind: "caja", base: s.money, goal: Math.round(s.money * 0.5 / 1000) * 1000, reward: "energia", text: `Termina la semana con al menos ${fmtMoney(Math.round(s.money * 0.5 / 1000) * 1000)}` },
  ];
  while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
  return out;
}

export function goalProgress(s: GameState, g: WeeklyGoal): boolean {
  const me = player(s);
  if (g.kind === "caja") return s.money >= g.goal;
  if (g.kind === "region") return (regionShares(s, g.target ?? "")[me.id] ?? 0) >= g.goal;
  return (nationalShares(s)[me.id] ?? 0) >= g.goal;
}

export function endWeek(s0: GameState, rng: Rng = defaultRng): GameState {
  if (s0.phase !== "campana" || s0.pendingEvent || s0.debate) return s0;
  const s = clone(s0);
  rivalTurn(s, rng);
  const me = player(s);
  let bonusEnergy = 0;
  const met = (s.goals ?? []).filter((g) => goalProgress(s, g));
  for (const g of met) {
    if (g.reward === "energia") bonusEnergy += 15;
    else s.popularity = clamp(s.popularity + 2, 0, 100);
  }
  if (s.goals?.length) addNews(s, `Objetivos: ${met.length} de ${s.goals.length}`, met.length ? `Cumples: ${met.map((g) => g.text.toLowerCase()).join("; ")}.` : "El equipo no logra los objetivos marcados para la semana.", met.length ? "pos" : "neg");
  for (const k of Object.keys(s.saturation ?? {})) s.saturation[k] = Math.max(0, (s.saturation[k] ?? 0) - 1);
  const share = nationalShares(s)[me.id] ?? 0;
  const donations = Math.round((25_000 + share * 600_000) / 1000) * 1000;
  s.money += donations;
  s.energy = s.maxEnergy + (s.prep?.team ?? 0) * 10 + bonusEnergy;
  s.weekly = {};
  s.popularity = clamp(s.popularity + (50 - s.popularity) * 0.05, 0, 100);
  s.week += 1;
  if (s.week > s.totalWeeks) {
    return runElection(s, rng);
  }
  recordPoll(s, rng);
  s.goals = makeGoals(s, rng);
  if (debateWeeks(s).includes(s.week)) s.debate = startDebate(s);
  else if (rng() < 0.5) rollEvent(s, rng, CAMPAIGN_EVENTS);
  return s;
}

/** Semanas con debate: 1 en campañas de hasta 4 semanas, 2 hasta 8 y 3 en las más largas. */
export function debateWeeks(s: Pick<GameState, "totalWeeks">): number[] {
  const t = s.totalWeeks;
  if (t <= 4) return [t];
  if (t <= 8) return [...new Set([Math.ceil(t / 2), t])];
  return [...new Set([Math.ceil(t / 3), Math.ceil((2 * t) / 3), t])];
}

/** Probabilidad base de imponerse en un bloque de debate. */
export function debateWinChance(s: GameState): number {
  const me = player(s);
  return clamp(0.25 + me.leader.debate * 0.05 + (s.popularity - 50) / 250 - (RIVAL_POWER[s.difficulty] - 1) * 0.15 + (s.prep?.debate ?? 0) * 0.06, 0.1, 0.92);
}

export const DEBATE_BLOCKS = ["Economía y empleo", "Servicios públicos", "Modelo de país"] as const;
export const DEBATE_APPROACH: Record<DebateApproach, { label: string; hint: string }> = {
  propuesta: { label: "Defender propuestas", hint: "Seguro: +1 si convences, 0 si no" },
  ataque: { label: "Atacar al rival", hint: "Arriesgado: +2 o -2" },
  replica: { label: "Preparar la réplica", hint: "+2 si el rival ataca, 0 si no" },
};

export function startDebate(s: GameState): DebateState {
  const shares = nationalShares(s);
  const rival = s.parties.filter((p) => !p.isPlayer).sort((a, b) => (shares[b.id] ?? 0) - (shares[a.id] ?? 0))[0];
  s.counter += 1;
  return { id: `debate${s.counter}`, title: s.week === s.totalWeeks ? "Debate decisivo" : "Debate electoral", rivalId: rival?.id ?? "", blocks: [], total: 0 };
}

/** Juega un bloque del debate; al tercero aplica el resultado a encuestas y popularidad. */
export function debateMove(s0: GameState, approach: DebateApproach, rng: Rng = defaultRng): { state: GameState; text: string; tone: Tone; finished: boolean } {
  const d = s0.debate;
  if (!d || d.blocks.length >= DEBATE_BLOCKS.length) return { state: s0, text: "", tone: "neu", finished: false };
  const s = clone(s0);
  const deb = s.debate!;
  const rival = partyById(s, deb.rivalId);
  const p = debateWinChance(s);
  const rivalAttacks = rng() < (rival?.ai === "agresiva" ? 0.7 : 0.3);
  let score = 0;
  let text = "";
  if (approach === "propuesta") {
    score = rng() < p + 0.1 ? 1 : 0;
    text = score ? "Tus propuestas convencen al plató." : "Te cuesta concretar y el bloque queda en tablas.";
  } else if (approach === "ataque") {
    const odds = p + (rival?.ai === "agresiva" ? -0.1 : 0.05);
    score = rng() < odds ? 2 : -2;
    text = score > 0 ? `Arrinconas a ${rival?.leader.name ?? "tu rival"}.` : `${rival?.leader.name ?? "Tu rival"} desmonta tu ataque.`;
  } else if (rivalAttacks) {
    score = rng() < p + 0.2 ? 2 : 0;
    text = score ? "El rival ataca y tu réplica preparada le deja sin respuesta." : "El rival ataca y tu réplica no termina de funcionar.";
  } else {
    text = "Preparaste la réplica, pero el rival no entra al choque.";
  }
  if (rivalAttacks && approach !== "replica") { score -= 1; text += " El rival te golpea en su turno (-1)."; }
  deb.blocks.push({ approach, score, text });
  deb.total += score;
  if (deb.blocks.length < DEBATE_BLOCKS.length) return { state: s, text, tone: score > 0 ? "pos" : score < 0 ? "neg" : "neu", finished: false };
  const me = player(s);
  const total = deb.total;
  boostAll(s, me.id, total * 0.012);
  s.popularity = clamp(s.popularity + total * 1.5, 0, 100);
  if (rival) boostAll(s, rival.id, -total * 0.008);
  const verdict = total >= 2 ? "ganas el debate" : total <= -2 ? "pierdes el debate" : "el debate acaba igualado";
  addNews(s, `${deb.title}: ${me.leader.name} ${verdict}`, `Balance de ${total >= 0 ? "+" : ""}${total} en tres bloques frente a ${rival?.leader.name ?? "los rivales"}.`, total >= 2 ? "pos" : total <= -2 ? "neg" : "neu");
  s.prep.debate = 0;
  s.debate = null;
  recordPoll(s, rng);
  const last = s.polls[s.polls.length - 1];
  if (last) last.label = `${weekLabel(s)} debate`;
  return { state: s, text: `${text} Resultado final: ${verdict} (${total >= 0 ? "+" : ""}${total}).`, tone: total >= 2 ? "pos" : total <= -2 ? "neg" : "neu", finished: true };
}

// ---------- elecciones ----------
function snapshotOf(result: ElectionResult | null): ElectionSnapshot | null {
  if (!result) return null;
  return {
    label: result.label, votes: { ...result.votes }, seats: { ...result.seats },
    pct: { ...result.pct }, turnout: result.turnout,
  };
}

function distributePartyVotes(shares: Record<string, number>, total: number, rng: Rng): Record<string, number> {
  const entries = Object.entries(shares).map(([id, share]) => {
    const exact = Math.max(0, total * share * rand(rng, 0.94, 1.06));
    return { id, exact, votes: Math.floor(exact) };
  });
  const rawTotal = entries.reduce((sum, entry) => sum + entry.exact, 0);
  if (rawTotal <= 0 || total <= 0) return Object.fromEntries(entries.map((entry) => [entry.id, 0]));
  const scale = total / rawTotal;
  let assigned = 0;
  for (const entry of entries) {
    entry.exact *= scale;
    entry.votes = Math.floor(entry.exact);
    assigned += entry.votes;
  }
  const ordered = [...entries].sort((a, b) => (b.exact - b.votes) - (a.exact - a.votes));
  for (let i = 0; assigned < total && ordered.length; i = (i + 1) % ordered.length) {
    const entry = ordered[i];
    if (entry) { entry.votes += 1; assigned += 1; }
  }
  return Object.fromEntries(entries.map((entry) => [entry.id, entry.votes]));
}

export function runElection(s0: GameState, rng: Rng = defaultRng): GameState {
  const s = clone(s0);
  const previous = s.previousResults ?? s.results;
  const rules = ELECTION_RULES[s.scenario];
  const nationalTurnout = clamp(0.66 + rand(rng, -0.06, 0.06), 0.5, 0.85);
  const res: ElectionResult = {
    label: `Elecciones ${s.legislature === 1 ? "generales" : `legislatura ${s.legislature}`}`,
    turnout: 0, regions: {}, votes: {}, seats: {}, pct: {}, census: 0, ballots: 0,
    validVotes: 0, blankVotes: 0, invalidVotes: 0, overseasVotes: 0, previous: snapshotOf(previous),
  };
  for (const r of s.regions) {
    const census = Math.max(1, r.census ?? Math.round(r.voters * 1e6));
    const overseasCensus = clamp(r.overseasCensus ?? 0, 0, census);
    const residentCensus = census - overseasCensus;
    const regionalTurnout = clamp(nationalTurnout + rand(rng, -0.045, 0.045), 0.35, 0.9);
    const overseasTurnout = clamp(regionalTurnout * 0.55 + rand(rng, -0.06, 0.06), 0.12, 0.72);
    const residentBallots = Math.round(residentCensus * regionalTurnout);
    // El censo ya incluye al exterior: solo se añaden los votos, nunca otro censo o circunscripción.
    const overseasVotes = Math.round(overseasCensus * overseasTurnout);
    const ballots = residentBallots + overseasVotes;
    const invalidVotes = Math.min(ballots, Math.round(ballots * rand(rng, 0.004, 0.012)));
    const validVotes = ballots - invalidVotes;
    const blankVotes = Math.min(validVotes, Math.round(validVotes * rand(rng, 0.005, 0.018)));
    const partyValidVotes = validVotes - blankVotes;
    const votes = distributePartyVotes(regionShares(s, r.id), partyValidVotes, rng);
    const seats = dhondt(votes, r.seats, rules.threshold, validVotes);
    const pct: Record<string, number> = {};
    for (const p of s.parties) pct[p.id] = validVotes ? ((votes[p.id] ?? 0) / validVotes) * 100 : 0;
    const winner = Object.entries(votes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "";
    res.regions[r.id] = {
      votes, seats, pct, census, ballots, validVotes, blankVotes, invalidVotes,
      overseasVotes, turnout: ballots / census, winner,
      previousSeats: previous?.regions[r.id]?.seats ? { ...previous.regions[r.id]!.seats } : null,
    };
    res.census += census;
    res.ballots += ballots;
    res.validVotes += validVotes;
    res.blankVotes += blankVotes;
    res.invalidVotes += invalidVotes;
    res.overseasVotes += overseasVotes;
    for (const p of s.parties) {
      res.votes[p.id] = (res.votes[p.id] ?? 0) + (votes[p.id] ?? 0);
      res.seats[p.id] = (res.seats[p.id] ?? 0) + (seats[p.id] ?? 0);
      res.pct[p.id] = 0;
    }
  }
  res.turnout = res.census ? res.ballots / res.census : 0;
  for (const p of s.parties) res.pct[p.id] = res.validVotes ? ((res.votes[p.id] ?? 0) / res.validVotes) * 100 : 0;
  s.previousResults = previous;
  s.results = res;
  s.phase = "resultados";
  s.pendingEvent = null;
  const me = player(s);
  s.history = [...s.history, { label: res.label, seats: res.seats[me.id] ?? 0, pct: res.pct[me.id] ?? 0 }];
  s.coalition = emptyCoalition("Escrutinio completado. La investidura requiere apoyos y una votación parlamentaria.");
  addNews(s, "Noche electoral", `${me.abbr} obtiene ${res.seats[me.id] ?? 0} escaños (${(res.pct[me.id] ?? 0).toFixed(1)}%). Participación del ${(res.turnout * 100).toFixed(1)}%; ${res.overseasVotes.toLocaleString("es-ES")} votos del exterior integrados en sus circunscripciones.`, "neu");
  return s;
}

export function seatsOf(s: GameState, ids: string[]): number {
  return ids.reduce((a, id) => a + (s.results?.seats[id] ?? 0), 0);
}

const SUPPORT_BONUS: Record<PactSupport, number> = { coalicion: 0, investidura: 0.12, abstencion: 0.28 };
const CONCESSION_BONUS: Record<Concession, number> = { ninguna: 0, programa: 0.15, ministerios: 0.22 };
export const SUPPORT_LABEL: Record<PactSupport, string> = { coalicion: "Coalición de gobierno", investidura: "Apoyo a la investidura", abstencion: "Abstención" };
export const CONCESSION_LABEL: Record<Concession, string> = { ninguna: "Sin contrapartidas", programa: "Medidas de su programa", ministerios: "Ministerios" };

/** Probabilidad de que un partido acepte una oferta concreta. */
export function offerChance(s: GameState, pid: string, support: PactSupport, c: Concession): number {
  const me = player(s);
  const other = partyById(s, pid);
  if (!other || !s.results || other.isPlayer) return 0;
  const aff = pactAffinity(me, other);
  const mySeats = s.results.seats[me.id] ?? 0;
  const theirs = s.results.seats[pid] ?? 0;
  if (theirs === 0) return 0;
  let ch = 0.08 + aff * 0.6 + SUPPORT_BONUS[support] + CONCESSION_BONUS[c];
  if (other.allied) ch += 0.2;
  if (theirs > mySeats) ch -= support === "coalicion" ? 0.3 : 0.12;
  if (support === "coalicion" && c === "ninguna") ch -= 0.15;
  if (support === "coalicion" && aff < 0.35) ch = Math.min(ch, 0.06);
  ch -= (s.coalition.attempts[pid] ?? 0) * 0.1;
  return clamp(ch, 0.03, 0.95);
}

export function pactChance(s: GameState, pid: string, c: Concession): number {
  return offerChance(s, pid, "coalicion", c);
}

export function agreementOf(s: GameState, pid: string): PactAgreement | undefined {
  return s.coalition.agreements.find((a) => a.partyId === pid);
}

function syncPartners(co: CoalitionState) {
  co.partners = co.agreements.filter((a) => a.support === "coalicion").map((a) => a.partyId);
}

function agreementText(p: Party, support: PactSupport, c: Concession): string {
  return `${p.abbr}: ${SUPPORT_LABEL[support].toLowerCase()}${c === "ninguna" ? "" : ` a cambio de ${CONCESSION_LABEL[c].toLowerCase()}`}.`;
}

function addAgreement(s: GameState, p: Party, support: PactSupport, c: Concession) {
  const co = s.coalition;
  co.agreements = [...co.agreements.filter((a) => a.partyId !== p.id), { partyId: p.id, support, concession: c, text: agreementText(p, support, c), round: co.round }];
  co.rejected = co.rejected.filter((id) => id !== p.id);
  syncPartners(co);
  if (c === "ministerios") s.popularity = clamp(s.popularity - 1, 0, 100);
  if (c === "programa") {
    const me = player(s);
    me.ideology = clamp(me.ideology + Math.sign(p.ideology - me.ideology) * 0.5, -10, 10);
  }
}

const NEXT_CONCESSION: Record<Concession, Concession | null> = { ninguna: "programa", programa: "ministerios", ministerios: null };
const NEXT_SUPPORT: Record<PactSupport, PactSupport | null> = { coalicion: "investidura", investidura: "abstencion", abstencion: null };

export function canNegotiate(s: GameState, pid: string): string | null {
  if (s.phase !== "coalicion") return "Las negociaciones no están abiertas";
  const p = partyById(s, pid);
  if (!p || p.isPlayer) return "Partido no válido";
  if ((s.results?.seats[pid] ?? 0) === 0) return "Sin representación en el Congreso";
  if (s.coalition.rejected.includes(pid)) return "Ha roto las negociaciones";
  if (s.coalition.counterOffer) return "Responde antes a la contraoferta pendiente";
  return null;
}

export function offerPact(s0: GameState, pid: string, support: PactSupport, c: Concession, rng: Rng = defaultRng): { state: GameState; ok: boolean; text: string } {
  const blocked = canNegotiate(s0, pid);
  if (blocked) return { state: s0, ok: false, text: blocked };
  const s = clone(s0);
  const other = partyById(s, pid)!;
  const ch = offerChance(s0, pid, support, c);
  const co = s.coalition;
  co.attempts[pid] = (co.attempts[pid] ?? 0) + 1;
  if (rng() < ch) {
    addAgreement(s, other, support, c);
    co.message = `Acuerdo cerrado con ${other.abbr}.`;
    addNews(s, `Acuerdo ${s.parties.find((p) => p.isPlayer)?.abbr}–${other.abbr}`, agreementText(other, support, c), "pos");
    return { state: s, ok: true, text: `${other.name} acepta: ${SUPPORT_LABEL[support].toLowerCase()}.` };
  }
  const attempts = co.attempts[pid] ?? 0;
  const better = NEXT_CONCESSION[c];
  const lower = NEXT_SUPPORT[support];
  if (attempts < 3 && (better || lower) && rng() < 0.65) {
    const counter = better ? { support, concession: better } : { support: lower!, concession: c };
    co.counterOffer = { partyId: pid, ...counter, text: `${other.abbr} pide ${SUPPORT_LABEL[counter.support].toLowerCase()} con ${CONCESSION_LABEL[counter.concession].toLowerCase()}.` };
    co.message = co.counterOffer.text;
    return { state: s, ok: false, text: `${other.name} rechaza la oferta, pero plantea una contraoferta.` };
  }
  if (attempts >= 3) co.rejected.push(pid);
  co.message = `${other.abbr} rechaza la oferta.`;
  return { state: s, ok: false, text: `${other.name} rechaza la oferta${co.rejected.includes(pid) ? " y rompe las negociaciones" : ""}.` };
}

export function proposePact(s0: GameState, pid: string, c: Concession, rng: Rng = defaultRng) {
  return offerPact(s0, pid, "coalicion", c, rng);
}

export function answerCounter(s0: GameState, accept: boolean): GameState {
  const offer = s0.coalition.counterOffer;
  if (!offer) return s0;
  const s = clone(s0);
  const p = partyById(s, offer.partyId);
  s.coalition.counterOffer = null;
  if (accept && p) {
    addAgreement(s, p, offer.support, offer.concession);
    s.coalition.message = `Aceptas la contraoferta de ${p.abbr}.`;
    addNews(s, `Acuerdo con ${p.abbr}`, agreementText(p, offer.support, offer.concession), "pos");
  } else s.coalition.message = `Rechazas la contraoferta de ${p?.abbr ?? ""}.`;
  return s;
}

export function cancelAgreement(s0: GameState, pid: string): GameState {
  if (s0.phase !== "coalicion" || !agreementOf(s0, pid)) return s0;
  const s = clone(s0);
  s.coalition.agreements = s.coalition.agreements.filter((a) => a.partyId !== pid);
  syncPartners(s.coalition);
  s.coalition.message = `Has retirado el acuerdo con ${partyById(s, pid)?.abbr ?? ""}.`;
  return s;
}

/** Cuenta una votación de investidura. Primera votación: mayoría absoluta; siguientes: más síes que noes. */
export function tallyInvestiture(
  seats: Record<string, number>, total: number, yesIds: string[], abstainIds: string[],
  ballot: number, round: number, candidateId: string,
): InvestitureVote {
  const yes = yesIds.reduce((a, id) => a + (seats[id] ?? 0), 0);
  const abstain = abstainIds.filter((id) => !yesIds.includes(id)).reduce((a, id) => a + (seats[id] ?? 0), 0);
  const no = Math.max(0, total - yes - abstain);
  const required = ballot === 1 ? "absoluta" : "simple";
  const passed = required === "absoluta" ? yes >= Math.floor(total / 2) + 1 : yes > no;
  return { candidateId, ballot, round, yes, no, abstain, required, passed };
}

/** Votos previstos para la candidatura del jugador según los acuerdos cerrados. */
export function playerBloc(s: GameState): { yes: string[]; abstain: string[] } {
  const me = player(s);
  const yes = [me.id, ...s.coalition.agreements.filter((a) => a.support !== "abstencion").map((a) => a.partyId)];
  const abstain = s.coalition.agreements.filter((a) => a.support === "abstencion").map((a) => a.partyId);
  for (const p of s.parties) if (p.allied && !yes.includes(p.id) && !abstain.includes(p.id)) abstain.push(p.id);
  return { yes, abstain };
}

function ministriesFor(s: GameState, leader: string, partners: string[], agreements: PactAgreement[]): Record<string, number> {
  const weights: Record<string, number> = { [leader]: (s.results?.seats[leader] ?? 1) * 1.4 };
  for (const id of partners) {
    const extra = agreements.find((a) => a.partyId === id)?.concession === "ministerios" ? 1.5 : 1;
    weights[id] = Math.max(1, s.results?.seats[id] ?? 1) * extra;
  }
  const out = dhondt(weights, 22, 0);
  for (const id of partners) if ((out[id] ?? 0) === 0 && (out[leader] ?? 0) > 1) { out[id] = 1; out[leader] = (out[leader] ?? 1) - 1; }
  return out;
}

export function formGovernment(s0: GameState, vote: InvestitureVote | null = null): GameState {
  const s = clone(s0);
  const me = player(s);
  const agreements = s.coalition.agreements;
  const partners = agreements.filter((a) => a.support === "coalicion").map((a) => a.partyId);
  const supportParties = agreements.filter((a) => a.support === "investidura").map((a) => a.partyId);
  const bloc = seatsOf(s, [me.id, ...partners, ...supportParties]);
  s.government = {
    leaderParty: me.id, partners, supportParties, month: 0,
    approval: 52 + s.popularity / 10,
    stability: clamp((bloc >= majority(s) ? 88 : 62) - partners.length * 9 - supportParties.length * 4, 20, 95),
    economy: 50, actedThisMonth: false, president: me.leader.name, legislature: s.legislature,
    program: ["Programa electoral de la candidatura", ...agreements.filter((a) => a.concession === "programa").map((a) => `Medidas pactadas con ${partyById(s, a.partyId)?.abbr ?? ""}`)],
    agreements: agreements.map((a) => ({ ...a })), investiture: vote,
    ministries: ministriesFor(s, me.id, partners, agreements),
  };
  s.phase = "gobierno";
  s.coalition.counterOffer = null;
  addNews(s, `${me.leader.name} supera la investidura`, `${vote ? `${vote.yes} síes, ${vote.no} noes y ${vote.abstain} abstenciones. ` : ""}${partners.length ? `Gobierno de coalición con ${partners.map((id) => partyById(s, id)?.abbr).join(", ")}.` : "Gobierno en solitario."}`, "pos");
  return s;
}

/** Somete a votación la candidatura del jugador. */
export function callInvestiture(s0: GameState): { state: GameState; vote: InvestitureVote | null; text: string } {
  if (s0.phase !== "coalicion" || !s0.results) return { state: s0, vote: null, text: "No hay votación convocada" };
  if (s0.coalition.counterOffer) return { state: s0, vote: null, text: "Responde antes a la contraoferta" };
  const s = clone(s0);
  const me = player(s);
  const { yes, abstain } = playerBloc(s);
  const vote = tallyInvestiture(s.results!.seats, totalSeats(s), yes, abstain, s.coalition.ballot, s.coalition.round, me.id);
  s.coalition.lastVote = vote;
  if (vote.passed) return { state: formGovernment(s, vote), vote, text: "Investidura aprobada" };
  if (vote.ballot === 1) {
    s.coalition.ballot = 2;
    s.coalition.message = "Primera votación fallida. En 48 horas bastará la mayoría simple: puedes seguir negociando.";
    addNews(s, `${me.leader.name} no logra la mayoría absoluta`, `${vote.yes} síes frente a ${vote.no} noes. Habrá segunda votación.`, "neg");
    return { state: s, vote, text: "Primera votación fallida" };
  }
  s.phase = "investidura";
  s.coalition.message = "Tu candidatura ha sido rechazada. Otra candidatura intentará la investidura.";
  addNews(s, "Investidura fallida", `${me.abbr} pierde la segunda votación (${vote.yes} sí / ${vote.no} no).`, "neg");
  return { state: s, vote, text: "Investidura rechazada" };
}

export type PlayerVote = "si" | "no" | "abstencion";

/** Siguiente candidatura rival que se someterá a la investidura. */
export function nextRivalCandidate(s: GameState): Party | undefined {
  const res = s.results;
  if (!res) return undefined;
  return s.parties
    .filter((p) => !p.isPlayer && !s.coalition.candidates.includes(p.id) && (res.seats[p.id] ?? 0) > 0)
    .sort((a, b) => (res.seats[b.id] ?? 0) - (res.seats[a.id] ?? 0))[0];
}

/** Bloque que la IA reúne alrededor de un candidato rival (sin contar al jugador). */
export function rivalBloc(s: GameState, leader: Party): { partners: string[]; support: string[]; abstain: string[] } {
  const partners: string[] = [];
  const support: string[] = [];
  const abstain: string[] = [];
  for (const p of s.parties) {
    if (p.isPlayer || p.id === leader.id || (s.results?.seats[p.id] ?? 0) === 0) continue;
    const aff = pactAffinity(leader, p);
    if (aff >= 0.62) partners.push(p.id);
    else if (aff >= 0.45) support.push(p.id);
    else if (aff >= 0.3) abstain.push(p.id);
  }
  return { partners, support, abstain };
}

/** Investidura de un candidato rival. El jugador decide su voto. */
export function rivalInvestiture(s0: GameState, playerVote: PlayerVote): { state: GameState; text: string } {
  if (s0.phase !== "investidura" || !s0.results) return { state: s0, text: "No hay investidura rival pendiente" };
  const s = clone(s0);
  const me = player(s);
  const leader = nextRivalCandidate(s);
  if (!leader) return { state: repeatElection(s), text: "No hay candidaturas viables: repetición electoral" };
  s.coalition.candidates.push(leader.id);
  const bloc = rivalBloc(s, leader);
  const yes = [leader.id, ...bloc.partners, ...bloc.support, ...(playerVote === "si" ? [me.id] : [])];
  const abstain = [...bloc.abstain, ...(playerVote === "abstencion" ? [me.id] : [])];
  let vote = tallyInvestiture(s.results!.seats, totalSeats(s), yes, abstain, 1, s.coalition.round, leader.id);
  if (!vote.passed) vote = tallyInvestiture(s.results!.seats, totalSeats(s), yes, abstain, 2, s.coalition.round, leader.id);
  s.coalition.lastVote = vote;
  if (vote.passed) {
    const ministries = ministriesFor(s, leader.id, bloc.partners, []);
    const partnerSeats = seatsOf(s, [leader.id, ...bloc.partners, ...bloc.support]);
    s.government = {
      leaderParty: leader.id, partners: bloc.partners, supportParties: [...bloc.support, ...(playerVote === "si" ? [me.id] : [])], month: 0, approval: 50,
      stability: clamp((partnerSeats >= majority(s) ? 78 : 48) - bloc.partners.length * 8, 15, 90),
      economy: 50, actedThisMonth: false, president: leader.leader.name, legislature: s.legislature,
      program: [`Programa de ${leader.abbr}`], agreements: [], investiture: vote, ministries,
    };
    s.phase = "oposicion";
    addNews(s, `${leader.leader.name}, investido presidente`, `${leader.abbr} gobernará${bloc.partners.length ? ` con ${bloc.partners.map((id) => partyById(s, id)?.abbr).join(", ")}` : " en solitario"} (${vote.yes} síes en ${vote.ballot === 1 ? "primera" : "segunda"} votación). ${me.abbr} ${playerVote === "si" ? "apoya desde fuera del gobierno" : "pasa a la oposición"}.`, "neu");
    return { state: s, text: `${leader.abbr} logra la investidura` };
  }
  addNews(s, `Fracasa la investidura de ${leader.leader.name}`, `${vote.yes} síes frente a ${vote.no} noes.`, "neg");
  s.coalition.round += 1;
  if (s.coalition.round > 2) return { state: repeatElection(s), text: "Sin investidura: se repiten las elecciones" };
  s.phase = "coalicion";
  s.coalition.ballot = 1;
  s.coalition.counterOffer = null;
  s.coalition.rejected = [];
  s.coalition.message = `Fracasa la candidatura de ${leader.abbr}. Nueva ronda de consultas: es tu última oportunidad antes de repetir elecciones.`;
  return { state: s, text: `${leader.abbr} no logra la investidura. Nueva ronda.` };
}

/** El jugador renuncia a presentarse y deja paso a otra candidatura. */
export function renounceInvestiture(s0: GameState): GameState {
  if (s0.phase !== "coalicion") return s0;
  const s = clone(s0);
  s.phase = "investidura";
  s.coalition.counterOffer = null;
  s.coalition.message = "Renuncias a presentarte. Decide tu voto ante la siguiente candidatura.";
  return s;
}

export function repeatElection(s0: GameState, rng: Rng = defaultRng): GameState {
  const s = clone(s0);
  const repeated = s.coalition.repeated + 1;
  s.government = null;
  addNews(s, "Repetición electoral", "Ninguna candidatura logra la confianza del Congreso. Se disuelven las Cortes.", "neg");
  const next = startNewCampaign(s, rng, "anticipada");
  next.coalition.repeated = repeated;
  return next;
}

/** Compatibilidad: deja que la IA forme gobierno y el jugador vota en contra. */
export function goOpposition(s0: GameState): GameState {
  let s = s0;
  if (s.phase === "coalicion") s = renounceInvestiture(s);
  if (s.phase !== "investidura") return s0;
  return rivalInvestiture(s, "no").state;
}

export function leaveResults(s0: GameState): GameState {
  if (s0.phase !== "resultados") return s0;
  const s = clone(s0);
  s.phase = "coalicion";
  s.coalition.message = "Ronda de consultas abierta. Negocia apoyos y somete tu candidatura a votación.";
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
        return { state: startNewCampaign(s, defaultRng, "anticipada"), title: "¡Moción aprobada!", detail: "Elecciones anticipadas: vuelve la campaña.", tone: "pos" };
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
    return startNewCampaign(s, rng, "crisis");
  }
  if (g.month >= LEGISLATURE_MONTHS) {
    addNews(s, "Fin de legislatura", "Se convocan elecciones generales.", "neu");
    return startNewCampaign(s, rng, "ordinaria");
  }
  if (rng() < 0.4) rollEvent(s, rng, GOV_EVENTS);
  return s;
}

export function startNewCampaign(s0: GameState, rng: Rng = defaultRng, kind: CampaignKind | number = "ordinaria"): GameState {
  const weeks = typeof kind === "number" ? kind : CAMPAIGN_KINDS[kind].weeks;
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
  s.totalWeeks = weeks;
  s.campaignKind = typeof kind === "number" ? "personalizada" : kind;
  s.debate = null;
  s.saturation = {};
  s.prep = { debate: 0, team: 0 };
  s.rivalMoves = [];
  s.money = START_MONEY[s.difficulty];
  s.energy = s.maxEnergy;
  s.weekly = {};
  s.government = null;
  s.previousResults = s.results ?? s.previousResults ?? null;
  s.results = null;
  s.pendingEvent = null;
  s.polls = [];
  s.coalition = emptyCoalition();
  s.coalition.repeated = s0.coalition.repeated ?? 0;
  recordPoll(s, rng);
  s.goals = makeGoals(s, rng);
  addNews(s, "Arranca una nueva campaña", `Legislatura ${s.legislature}: campaña ${CAMPAIGN_KINDS[s.campaignKind].label.toLowerCase()} de ${s.totalWeeks} semanas.`, "neu");
  return s;
}

export function fmtMoney(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} M€`;
  return `${Math.round(n / 1000)} k€`;
}