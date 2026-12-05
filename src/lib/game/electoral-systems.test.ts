import { describe, expect, it } from "vitest";
import { allocateCongressDistrict } from "./electoral-systems";

describe("Congreso: reparto por circunscripción", () => {
  it("aplica D'Hondt y reparte todos los escaños", () => {
    const result = allocateCongressDistrict({
      districtId: "sevilla",
      seats: 6,
      partyVotes: [
        { partyId: "A", votes: 100_000 },
        { partyId: "B", votes: 80_000 },
        { partyId: "C", votes: 30_000 },
      ],
    });
    expect(result.results.reduce((sum, party) => sum + party.seats, 0)).toBe(6);
    expect(result.results.find((party) => party.partyId === "A")?.seats).toBe(3);
    expect(result.results.find((party) => party.partyId === "B")?.seats).toBe(2);
    expect(result.results.find((party) => party.partyId === "C")?.seats).toBe(1);
  });

  it("calcula el umbral sobre votos válidos incluyendo blancos", () => {
    const result = allocateCongressDistrict({
      districtId: "test",
      seats: 3,
      blankVotes: 1_000,
      partyVotes: [
        { partyId: "A", votes: 90_000 },
        { partyId: "B", votes: 7_000 },
        { partyId: "C", votes: 2_000 },
      ],
    });
    expect(result.validVotes).toBe(100_000);
    expect(result.thresholdVotes).toBe(3_000);
    expect(result.results.find((party) => party.partyId === "C")?.seats).toBe(0);
  });

  it("usa mayoría simple para las circunscripciones uninominales", () => {
    const result = allocateCongressDistrict({
      districtId: "ceuta",
      seats: 1,
      singleMemberPlurality: true,
      partyVotes: [
        { partyId: "A", votes: 4_000 },
        { partyId: "B", votes: 4_500 },
      ],
    });
    expect(result.results.find((party) => party.partyId === "B")?.seats).toBe(1);
  });

  it("rechaza datos de votos inválidos y candidaturas duplicadas", () => {
    expect(() => allocateCongressDistrict({
      districtId: "x", seats: 2,
      partyVotes: [{ partyId: "A", votes: -1 }],
    })).toThrow();
    expect(() => allocateCongressDistrict({
      districtId: "x", seats: 2,
      partyVotes: [{ partyId: "A", votes: 1 }, { partyId: "A", votes: 2 }],
    })).toThrow();
  });
});
