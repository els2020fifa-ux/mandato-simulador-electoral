import { clamp, nationalShares, projectSeats, weekLabel, type Rng } from "./engine";
import type { GameState, PollPoint } from "./types";

/**
 * Motor demoscópico de la partida. Todo lo que sale de aquí es SIMULACIÓN:
 * las casas son ficticias y ninguna cifra procede de encuestas reales.
 *
 * Tres capas separadas:
 *  1. Intención de voto (`voteIntention`): apoyo territorial ponderado por votantes. Sin ruido.
 *  2. Estimación de voto (`simulatePoll`): muestra con indecisos, participación probable y error muestral.
 *  3. Proyección de escaños (`seatsFromEstimate`): la estimación trasladada a cada circunscripción
 *     y repartida con el mismo `projectSeats`/D'Hondt del motor electoral.
 */

export const POLL_NOTICE = "Simulación de la partida: casas demoscópicas y cifras ficticias, no son encuestas reales.";
export const POLL_HISTORY = 40;

/** Casas demoscópicas ficticias. */
export const POLLSTERS = [
  { name: "Instituto Albor", method: "Telefónica", sample: 3000 },
  { name: "Sondeos Meridiano", method: "Panel en línea", sample: 4200 },
  { name: "Gabinete Vértice", method: "Mixta", sample: 6000 },
  { name: "Panel Atalaya", method: "Panel en línea", sample: 3600 },
] as const;

/** Parte de los indecisos que se reparte según el recuerdo de voto de la elección anterior. */
const RECALL_WEIGHT = 0.3;
/** El error de cada partido se acota a ±2 desviaciones típicas para evitar saltos arbitrarios. */
const MAX_Z = 2;
const UNDECIDED_KEY = "#indecisos";
const ABSTENTION_KEY = "#abstencion";

/** Generador reproducible (mulberry32) a partir de una semilla entera. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: Rng): number {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v), -MAX_Z, MAX_Z);
}

/** Reparte `total` unidades enteras por restos mayores; el resultado suma exactamente `total` (o 0 si no hay datos). */
export function roundToTotal(values: Record<string, number>, total: number): Record<string, number> {
  const entries = Object.entries(values).map(([id, v]) => [id, Number.isFinite(v) && v > 0 ? v : 0] as const);
  const sum = entries.reduce((a, [, v]) => a + v, 0);
  const out: Record<string, number> = {};
  if (sum <= 0) { for (const [id] of entries) out[id] = 0; return out; }
  const exact = entries.map(([id, v]) => ({ id, exact: (v / sum) * total }));
  let assigned = 0;
  for (const e of exact) { out[e.id] = Math.floor(e.exact); assigned += out[e.id]!; }
  const order = [...exact].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)) || a.id.localeCompare(b.id));
  for (let i = 0; assigned < total && order.length; i = (i + 1) % order.length) { out[order[i]!.id]! += 1; assigned += 1; }
  return out;
}

function normalize(values: Record<string, number>): Record<string, number> {
  const sum = Object.values(values).reduce((a, b) => a + b, 0);
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(values)) out[id] = sum > 0 ? v / sum : 0;
  return out;
}

/** Intención de voto real de la partida (fracciones que suman 1): apoyo de cada circunscripción ponderado por sus votantes. */
export function voteIntention(s: GameState): Record<string, number> {
  const nat = nationalShares(s);
  const clean: Record<string, number> = {};
  for (const p of s.parties) { const v = nat[p.id]; clean[p.id] = v !== undefined && Number.isFinite(v) && v > 0 ? v : 0; }
  return normalize(clean);
}

/** Proyección de escaños de una estimación nacional (fracciones): desplaza cada circunscripción en la misma proporción y reutiliza `projectSeats`. */
export function seatsFromEstimate(s: GameState, estimate: Record<string, number>): Record<string, number> {
  const truth = voteIntention(s);
  const scale: Record<string, number> = {};
  for (const p of s.parties) { const t = truth[p.id] ?? 0; scale[p.id] = t > 0 ? (estimate[p.id] ?? 0) / t : 1; }
  return projectSeats(s, scale);
}

/** Margen de error aproximado (±puntos, 95 % de confianza, p = q = 50 %) para un número de entrevistas. */
export function marginOfError(interviews: number): number {
  return interviews > 0 ? 1.96 * Math.sqrt(0.25 / interviews) * 100 : 0;
}

function fieldworkDate(s: GameState): string | undefined {
  const end = Date.parse(`${s.electionDate}T00:00:00Z`);
  if (!Number.isFinite(end)) return undefined;
  const days = Math.max(0, s.totalWeeks - s.week + 1) * 7;
  return new Date(end - days * 86_400_000).toISOString().slice(0, 10);
}

export interface PollOptions { pollster?: number; sample?: number }

/**
 * Simula una encuesta sobre el estado actual. Es determinista: misma partida y misma semilla, misma encuesta.
 * Regla del juego: los indecisos bajan según avanza la campaña y se reparten un 70 % como los decididos
 * y un 30 % según el recuerdo de voto de la elección anterior (si existe).
 */
export function simulatePoll(s: GameState, seed: number, opts: PollOptions = {}): PollPoint {
  const rng = seededRng(seed);
  const house = POLLSTERS[(opts.pollster ?? Math.floor(rng() * POLLSTERS.length)) % POLLSTERS.length]!;
  const sample = Math.max(100, Math.round(opts.sample ?? Math.round((house.sample * (0.9 + rng() * 0.2)) / 50) * 50));
  const progress = s.totalWeeks > 1 ? clamp((s.week - 1) / (s.totalWeeks - 1), 0, 1) : 1;
  const turnoutShare = clamp(0.62 + 0.04 * progress + (rng() - 0.5) * 0.04, 0.5, 0.85);
  const undecidedShare = clamp(0.22 - 0.14 * progress + (rng() - 0.5) * 0.03, 0.04, turnoutShare - 0.25);
  const decidedShare = turnoutShare - undecidedShare;
  const effectiveSample = Math.max(1, Math.round(sample * decidedShare));

  const truth = voteIntention(s);
  const ids = s.parties.map((p) => p.id);
  const drawn: Record<string, number> = {};
  for (const id of ids) {
    const p = truth[id] ?? 0;
    const z = gaussian(rng);
    drawn[id] = p > 0 ? Math.max(0, p + z * Math.sqrt((p * (1 - p)) / effectiveSample)) : 0;
  }
  const decided = normalize(drawn);

  const prevPct = (s.previousResults ?? s.results)?.pct ?? {};
  const recallRaw: Record<string, number> = {};
  for (const id of ids) recallRaw[id] = Math.max(0, prevPct[id] ?? 0);
  const recall = normalize(recallRaw);
  const hasRecall = Object.values(recall).some((v) => v > 0);
  const estimateRaw: Record<string, number> = {};
  for (const id of ids) {
    const d = decided[id] ?? 0;
    const alloc = hasRecall ? (1 - RECALL_WEIGHT) * d + RECALL_WEIGHT * (recall[id] ?? 0) : d;
    estimateRaw[id] = d * decidedShare + undecidedShare * alloc;
  }
  const estimate = normalize(estimateRaw);
  const hasData = Object.values(estimate).some((v) => v > 0);

  // Intención directa: sobre el total de la muestra, junto a indecisos y quienes no votarían (suma 100).
  const directRaw: Record<string, number> = { [UNDECIDED_KEY]: undecidedShare, [ABSTENTION_KEY]: 1 - turnoutShare };
  for (const id of ids) directRaw[id] = (decided[id] ?? 0) * decidedShare;
  const direct = roundToTotal(directRaw, 1000);
  const tenths = roundToTotal(estimate, 1000);
  const values: Record<string, number> = {};
  const intention: Record<string, number> = {};
  for (const id of ids) { values[id] = (tenths[id] ?? 0) / 10; intention[id] = (direct[id] ?? 0) / 10; }

  const previous = s.polls.at(-1);
  const delta: Record<string, number> = {};
  if (previous) for (const id of ids) {
    const before = previous.values[id];
    if (before !== undefined) delta[id] = Math.round(((values[id] ?? 0) - before) * 10) / 10;
  }
  const date = fieldworkDate(s);
  return {
    label: weekLabel(s), values, simulated: true, seed, week: s.week, ...(date ? { date } : {}),
    pollster: house.name, method: house.method, sample, effectiveSample,
    margin: Math.round(marginOfError(effectiveSample) * 10) / 10,
    turnout: hasData ? (1000 - (direct[ABSTENTION_KEY] ?? 0)) / 10 : Math.round(turnoutShare * 1000) / 10,
    undecided: hasData ? (direct[UNDECIDED_KEY] ?? 0) / 10 : Math.round(undecidedShare * 1000) / 10,
    intention, seats: seatsFromEstimate(s, estimate), delta,
  };
}

/** Encuesta de la semana con el RNG de la partida: consume un único número, que queda guardado como semilla. */
export function takePoll(s: GameState, rng: Rng): PollPoint {
  return simulatePoll(s, Math.floor(rng() * 2_147_483_647));
}