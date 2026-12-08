import { describe, expect, it } from "vitest";
import { DEMO_PARTY } from "@/lib/game/data";
import { createGame, endWeek, projectSeats, runElection, debateMove } from "@/lib/game/engine";
import { marginOfError, roundToTotal, seatsFromEstimate, simulatePoll, takePoll, voteIntention } from "@/lib/game/polls";
import type { GameState } from "@/lib/game/types";

function seeded(seed = 7) {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}
const cfg = { scenario: "espana" as const, difficulty: "normal" as const, electionDate: "2027-05-01", totalWeeks: 8, party: DEMO_PARTY };
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
const game = () => createGame(cfg, seeded());

describe("encuestas simuladas", () => {
  it("la estimación suma 100 y la intención directa con indecisos y abstención suma 100", () => {
    const s = game();
    for (let seed = 1; seed <= 60; seed++) {
      const p = simulatePoll(s, seed);
      expect(sum(p.values)).toBeCloseTo(100, 6);
      expect(sum(p.intention!) + p.undecided! + (100 - p.turnout!)).toBeCloseTo(100, 6);
      expect(Object.values(p.values).every((v) => v >= 0 && v <= 100)).toBe(true);
      expect(p.simulated).toBe(true);
    }
  });
  it("es reproducible: misma semilla o mismo RNG, misma encuesta; otra semilla, otra muestra", () => {
    const s = game();
    expect(simulatePoll(s, 1234)).toEqual(simulatePoll(s, 1234));
    expect(takePoll(s, seeded(5))).toEqual(takePoll(s, seeded(5)));
    expect(simulatePoll(s, 1234).values).not.toEqual(simulatePoll(s, 4321).values);
    expect(createGame(cfg, seeded(3)).polls).toEqual(createGame(cfg, seeded(3)).polls);
  });
  it("el margen de error sigue la fórmula muestral y acota la desviación", () => {
    const s = game();
    expect(marginOfError(1000)).toBeCloseTo(3.1, 1);
    const small = simulatePoll(s, 9, { sample: 800 });
    const big = simulatePoll(s, 9, { sample: 8000 });
    expect(small.margin!).toBeGreaterThan(big.margin!);
    expect(big.margin!).toBeCloseTo(marginOfError(big.effectiveSample!), 1);
    const truth = voteIntention(s);
    for (let seed = 1; seed <= 200; seed++) {
      const p = simulatePoll(s, seed);
      for (const [id, v] of Object.entries(p.values)) expect(Math.abs(v - truth[id]! * 100)).toBeLessThanOrEqual(p.margin! * 1.25 + 0.1);
    }
  });
  it("los indecisos bajan durante la campaña y reducen la muestra efectiva", () => {
    const s = game();
    const end = { ...s, week: s.totalWeeks };
    for (let seed = 1; seed <= 40; seed++) {
      const a = simulatePoll(s, seed, { sample: 3000, pollster: 0 });
      const b = simulatePoll(end, seed, { sample: 3000, pollster: 0 });
      expect(a.undecided!).toBeGreaterThan(b.undecided!);
      expect(a.effectiveSample!).toBeLessThan(b.effectiveSample!);
      expect(a.margin!).toBeGreaterThanOrEqual(b.margin!);
      expect(a.effectiveSample!).toBeLessThan(3000);
    }
  });
  it("los indecisos se reparten en parte por recuerdo de voto cuando hay elección anterior", () => {
    const s = game();
    const [a, b] = s.parties.map((p) => p.id);
    const pct = Object.fromEntries(s.parties.map((p) => [p.id, 0]));
    const withRecall = { ...s, previousResults: { ...runElection(s, seeded(2)).results!, pct: { ...pct, [a!]: 100 } } };
    expect(simulatePoll(withRecall, 77).values[a!]!).toBeGreaterThan(simulatePoll(s, 77).values[a!]!);
    expect(simulatePoll(withRecall, 77).values[b!]!).toBeLessThan(simulatePoll(s, 77).values[b!]!);
    expect(sum(simulatePoll(withRecall, 77).values)).toBeCloseTo(100, 6);
  });
  it("la intención pondera cada territorio por sus votantes", () => {
    const s = game();
    const [r1, r2] = s.regions;
    const [a, b] = s.parties;
    const two: GameState = { ...s, regions: [{ ...r1!, voters: 3 }, { ...r2!, voters: 1 }], support: Object.fromEntries(s.parties.map((p) => [p.id, { [r1!.id]: p.id === a!.id ? 10 : 0, [r2!.id]: p.id === b!.id ? 4 : 0 }])) };
    const v = voteIntention(two);
    expect(v[a!.id]).toBeCloseTo(0.75, 9);
    expect(v[b!.id]).toBeCloseTo(0.25, 9);
    expect(sum(v)).toBeCloseTo(1, 9);
  });
  it("tolera partidos sin apoyo, sin fila de apoyo y partidas sin datos", () => {
    const s = game();
    const ghost = { ...s.parties[1]!, id: "fantasma", abbr: "FAN", isPlayer: false };
    const extra: GameState = { ...s, parties: [...s.parties, ghost] };
    const p = simulatePoll(extra, 11);
    expect(p.values["fantasma"]).toBe(0);
    expect(p.seats!["fantasma"] ?? 0).toBe(0);
    expect(sum(p.values)).toBeCloseTo(100, 6);
    const gone: GameState = { ...s, parties: s.parties.slice(0, 3) };
    const q = simulatePoll(gone, 11);
    expect(Object.keys(q.values)).toHaveLength(3);
    expect(sum(q.values)).toBeCloseTo(100, 6);
    const empty = simulatePoll({ ...s, support: {} }, 11);
    expect(Object.values(empty.values).every((v) => v === 0)).toBe(true);
    expect(Object.values(empty.values).some(Number.isNaN)).toBe(false);
    expect(roundToTotal({ a: 1, b: 1, c: 1 }, 1000)).toEqual({ a: 334, b: 333, c: 333 });
  });
  it("la proyección de escaños usa el reparto territorial: suma 350 y coincide con el motor sin error muestral", () => {
    const s = game();
    expect(seatsFromEstimate(s, voteIntention(s))).toEqual(projectSeats(s));
    for (let seed = 1; seed <= 30; seed++) {
      const p = simulatePoll(s, seed);
      expect(sum(p.seats!)).toBe(350);
      const top = Object.entries(p.values).sort((x, y) => y[1] - x[1])[0]![0];
      expect(p.seats![top]).toBeGreaterThan(0);
    }
    const [a] = s.parties;
    const up = seatsFromEstimate(s, { ...voteIntention(s), [a!.id]: voteIntention(s)[a!.id]! * 1.3 });
    expect(up[a!.id]!).toBeGreaterThanOrEqual(projectSeats(s)[a!.id]!);
  });
  it("la serie semanal guarda ficha y variación, sin saltos mayores que el margen combinado", () => {
    const rng = seeded(21);
    let s = createGame(cfg, rng);
    for (let i = 0; i < 12 && s.phase === "campana"; i++) {
      while (s.debate) s = debateMove(s, "propuesta", rng).state;
      if (s.pendingEvent) s = { ...s, pendingEvent: null };
      s = endWeek(s, rng);
    }
    expect(s.polls.length).toBeGreaterThanOrEqual(8);
    for (let i = 1; i < s.polls.length; i++) {
      const prev = s.polls[i - 1]!, cur = s.polls[i]!;
      expect(cur.pollster).toBeTruthy();
      expect(cur.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const [id, d] of Object.entries(cur.delta!)) {
        expect(d).toBeCloseTo(cur.values[id]! - prev.values[id]!, 6);
        expect(Math.abs(d)).toBeLessThan(8);
      }
    }
  });
});