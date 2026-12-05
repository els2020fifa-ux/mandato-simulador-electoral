import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getPartyHistory,
  getPartyOptions,
  isCongressHistoryData,
  type CongressHistoryData,
} from "./congress-history";

function fixture(): CongressHistoryData {
  const elections: CongressHistoryData["elections"] = {};
  for (let index = 0; index < 16; index += 1) {
    const date = `${1977 + index}-06-15`;
    const province = (name: string) => ({
      name,
      electors: 1000,
      voters: 700,
      validVotes: 680,
      nullVotes: 20,
      blankVotes: 10,
      turnout: 70,
      voteReconciliationDelta: 0,
      candidacies: [
        { label: "PARTIDO POPULAR - PP", acronym: "PP", partyKey: "pp", votes: 400, voteShare: 58.8235, seats: 1 },
        { label: "PARTIDO SOCIALISTA OBRERO ESPAÑOL - PSOE", acronym: "PSOE", partyKey: "psoe", votes: 270, voteShare: 39.7059, seats: 0 },
      ],
    });
    const provinces = Array.from({ length: 52 }, (_, provinceIndex) => province(`Provincia ${provinceIndex + 1}`));
    elections[date] = {
      date,
      label: date,
      year: 1977 + index,
      national: {
        electors: 52000,
        voters: 36400,
        validVotes: 35360,
        nullVotes: 1040,
        blankVotes: 520,
        turnout: 70,
        seats: 350,
        voteReconciliationDelta: 0,
        candidacies: [
          { label: "PARTIDO POPULAR - PP", acronym: "PP", partyKey: "pp", votes: 20800, voteShare: 58.8235, seats: 200 },
          { label: "PARTIDO SOCIALISTA OBRERO ESPAÑOL - PSOE", acronym: "PSOE", partyKey: "psoe", votes: 14040, voteShare: 39.7059, seats: 150 },
        ],
      },
      provinces,
    };
  }
  return {
    meta: {
      source: "Ministerio del Interior",
      sourceUrl: "https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Congreso.xlsx",
      license: "CC BY 4.0",
      attribution: "Origen de los datos: Ministerio del Interior",
      workbook: "Elecciones-Congreso.xlsx",
      workbookSha256: "a".repeat(64),
      distributionLastUpdated: "2024-01-01",
      electionCount: 16,
      constituencyCount: 52,
      reconciliationWarningCount: 0,
      reconciliationWarnings: [],
      note: "Fixture de pruebas",
    },
    elections,
  };
}

describe("historical Congress data", () => {
  it("accepts only a complete 16-election, 52-constituency dataset", () => {
    const data = fixture();
    expect(isCongressHistoryData(data)).toBe(true);
    const incomplete = { ...data, meta: { ...data.meta, electionCount: 15 } };
    expect(isCongressHistoryData(incomplete)).toBe(false);
  });

  it("builds party history with zeroes for elections not contested", () => {
    const data = fixture();
    const history = getPartyHistory(data, "pp");
    expect(history).toHaveLength(16);
    expect(history[0]).toMatchObject({ votes: 20800, seats: 200 });
    expect(history[0].voteShare).toBeCloseTo(58.8235, 4);
    expect(getPartyHistory(data, "not-present")[0]).toMatchObject({ votes: 0, seats: 0, voteShare: 0 });
  });

  it("can calculate a party's history in one province", () => {
    const history = getPartyHistory(fixture(), "pp", "Provincia 1");
    expect(history[0]).toMatchObject({ votes: 400, seats: 1 });
  });

  it("returns stable party options without merging distinct ballot labels", () => {
    const options = getPartyOptions(fixture());
    expect(options.map((option) => option.key)).toEqual(["pp", "psoe"]);
  });
  it("validates the committed Ministry dataset and its 2023 seat totals", () => {
    const raw = readFileSync(resolve(process.cwd(), "public/data/congreso-historico.json"), "utf8");
    const officialData: unknown = JSON.parse(raw);
    expect(isCongressHistoryData(officialData)).toBe(true);
    if (!isCongressHistoryData(officialData)) throw new Error("Official history fixture is incomplete");

    const election = officialData.elections["2023-07-23"];
    expect(election.provinces).toHaveLength(52);
    expect(election.national.seats).toBe(350);
    const seats = election.national.candidacies.reduce<Record<string, number>>((totals, candidate) => {
      totals[candidate.partyKey] = (totals[candidate.partyKey] ?? 0) + candidate.seats;
      return totals;
    }, {});
    expect(seats).toMatchObject({ pp: 137, psoe: 121, vox: 33, "coalition:sumar-2023": 31 });
    expect(getPartyHistory(officialData, "psoe").at(-1)?.seats).toBe(121);
    expect(getPartyHistory(officialData, "coalition:sumar-2023").at(-1)?.seats).toBe(31);
    expect(officialData.elections["1977-06-15"].national.candidacies.some((candidate) => candidate.partyKey === "candidatura:ap")).toBe(true);
    expect(officialData.elections["2026-11-29"]).toBeUndefined();
  });

});
