import { describe, expect, it } from "vitest";
import { evaluateInvestiture, summarizeParliament, type ParliamentaryGroup } from "./parliament";

const groups: ParliamentaryGroup[] = [
  { id: "A", name: "Grupo A", seats: 150 },
  { id: "B", name: "Grupo B", seats: 100 },
  { id: "C", name: "Grupo C", seats: 60 },
  { id: "D", name: "Grupo D", seats: 40 },
];

describe("Parlamento e investidura", () => {
  it("calcula mayoría absoluta y coaliciones mínimas", () => {
    const balance = summarizeParliament(groups);
    expect(balance.totalSeats).toBe(350);
    expect(balance.absoluteMajority).toBe(176);
    expect(balance.largestGroup?.id).toBe("A");
    expect(balance.majorityCoalitions).toContainEqual(["A", "B"]);
  });

  it("exige mayoría absoluta en primera votación", () => {
    const result = evaluateInvestiture(groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "B", vote: "no" },
      { groupId: "C", vote: "abstain" },
      { groupId: "D", vote: "no" },
    ], 1);
    expect(result.yes).toBe(150);
    expect(result.abstentions).toBe(60);
    expect(result.passed).toBe(false);
  });

  it("permite superar la segunda votación con más síes que noes", () => {
    const result = evaluateInvestiture(groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "B", vote: "abstain" },
      { groupId: "C", vote: "no" },
      { groupId: "D", vote: "no" },
    ], 2);
    expect(result.yes).toBe(150);
    expect(result.no).toBe(100);
    expect(result.passed).toBe(true);
  });

  it("cuenta las ausencias aparte y no como votos negativos", () => {
    const result = evaluateInvestiture(groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "B", vote: "abstain" },
    ], 2);
    expect(result.absent).toBe(100);
    expect(result.passed).toBe(true);
  });

  it("rechaza grupos duplicados, votos duplicados y grupos desconocidos", () => {
    expect(() => summarizeParliament([groups[0], groups[0]])).toThrow();
    expect(() => evaluateInvestiture(groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "A", vote: "no" },
    ], 1)).toThrow();
    expect(() => evaluateInvestiture(groups, [
      { groupId: "Z", vote: "yes" },
    ], 1)).toThrow();
  });
});
