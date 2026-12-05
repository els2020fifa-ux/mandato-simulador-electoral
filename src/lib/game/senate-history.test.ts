import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getSenatePartyHistory,
  isSenateHistoryData,
  type SenateHistoryData,
} from "./senate-history";

function fixture(): SenateHistoryData {
  const elections: SenateHistoryData["elections"] = {};
  for (let index = 0; index < 16; index += 1) {
    const date = `${1977 + index}-06-15`;
    const electedSenators = [{
      name: "SENADORA DE PRUEBA",
      candidacy: "PARTIDO DE PRUEBA",
      acronym: "PP",
      partyKey: "pp",
      votes: 1200,
      province: "Madrid",
      circumscription: "Madrid",
      districtId: "madrid",
    }];
    const province = (name: string) => ({
      name,
      electors: 10000,
      voters: 7000,
      validVotes: 6800,
      nullVotes: 200,
      blankVotes: 100,
      ballotsWithCandidacyVotes: 6700,
      turnout: 70,
      candidacies: [{
        label: "PARTIDO POPULAR - PP",
        acronym: "PP",
        partyKey: "pp",
        votes: 15000,
        seats: 1,
      }],
    });
    elections[date] = {
      date,
      label: date,
      year: 1977 + index,
      national: {
        electors: 520000,
        voters: 364000,
        validVotes: 353600,
        nullVotes: 10400,
        blankVotes: 5200,
        ballotsWithCandidacyVotes: 348400,
        turnout: 70,
        partySeatTotal: 1,
        electedMemberCount: 1,
        candidacies: [{
          label: "PARTIDO POPULAR - PP",
          acronym: "PP",
          partyKey: "pp",
          votes: 15000,
          seats: 1,
        }],
      },
      provinces: Array.from({ length: 52 }, (_, provinceIndex) => province(`Provincia ${provinceIndex + 1}`)),
      electedSenators,
      circumscriptions: [{
        id: "madrid",
        name: "Madrid",
        province: "Madrid",
        electedSenators,
      }],
    };
  }
  return {
    meta: {
      source: "Ministerio del Interior",
      resultsSourceUrl: "https://example.invalid/senado.xlsx",
      electedSourceUrl: "https://example.invalid/senado-cargos.xlsx",
      license: "CC BY 4.0",
      attribution: "Origen de los datos: Ministerio del Interior",
      resultsWorkbook: "Elecciones-Senado.xlsx",
      resultsWorkbookSha256: "a".repeat(64),
      electedWorkbook: "Elecciones-Senado-cargos-electos.xlsx",
      electedWorkbookSha256: "b".repeat(64),
      distributionLastUpdated: "2024-01-01",
      electionCount: 16,
      provinceCount: 52,
      electedMemberCounts: {},
      seatWarningCount: 0,
      seatWarnings: [],
      note: "Fixture de pruebas",
    },
    elections,
  };
}

describe("historical Senate data", () => {
  it("accepts only a complete 16-election, 52-province dataset", () => {
    const data = fixture();
    expect(isSenateHistoryData(data)).toBe(true);
    expect(isSenateHistoryData({ ...data, meta: { ...data.meta, electionCount: 15 } })).toBe(false);
  });

  it("tracks party votes, seats and elected senators without calculating a false vote percentage", () => {
    const history = getSenatePartyHistory(fixture(), "pp");
    expect(history).toHaveLength(16);
    expect(history[0]).toMatchObject({ votes: 15000, seats: 1, electedMembers: 1 });
    expect(history[0]).not.toHaveProperty("voteShare");
  });

  it("returns zeroes for a formation absent from an election", () => {
    expect(getSenatePartyHistory(fixture(), "absent")[0]).toMatchObject({
      votes: 0,
      seats: 0,
      electedMembers: 0,
    });
  });

  it("validates the committed official Ministry dataset and historical Ibiza-Formentera district", () => {
    const raw = readFileSync(resolve(process.cwd(), "public/data/senado-historico.json"), "utf8");
    const officialData: unknown = JSON.parse(raw);
    expect(isSenateHistoryData(officialData)).toBe(true);
    if (!isSenateHistoryData(officialData)) throw new Error("Official Senate history is incomplete");
    const election2023 = officialData.elections["2023-07-23"];
    expect(election2023.provinces).toHaveLength(52);
    expect(election2023.electedSenators.length).toBe(207);
    expect(election2023.electedSenators.length).toBe(election2023.national.electedMemberCount);
    expect(election2023.national.partySeatTotal).toBe(207);
    expect(officialData.meta.seatWarningCount).toBe(0);
    expect(election2023.circumscriptions).toHaveLength(59);
    expect(election2023.circumscriptions.some((district) => district.name === "Eivissa-Formentera")).toBe(true);
    expect(election2023.circumscriptions.some((district) => district.name === "Formentera")).toBe(false);
  });
});
