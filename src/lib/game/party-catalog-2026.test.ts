import { describe, expect, it } from "vitest";

import {
  GENERAL_ELECTION_2026_CATALOG,
  GENERAL_ELECTION_2026_SOURCE,
  getPartiesForElection,
  getPartyById,
} from "./party-catalog";

describe("29N 2026 general-election catalogue", () => {
  it("contains only the 59 normalized formations with at least one proclaimed list", () => {
    expect(GENERAL_ELECTION_2026_CATALOG).toHaveLength(59);
    expect(
      GENERAL_ELECTION_2026_CATALOG.every(
        (party) => party.hasCongressCandidacy === true || party.hasSenateCandidacy === true,
      ),
    ).toBe(true);
  });

  it("marks the 51 Congress and 41 Senate formations separately", () => {
    expect(
      GENERAL_ELECTION_2026_CATALOG.filter((party) => party.hasCongressCandidacy),
    ).toHaveLength(51);
    expect(
      GENERAL_ELECTION_2026_CATALOG.filter((party) => party.hasSenateCandidacy),
    ).toHaveLength(41);
  });

  it("contains 15 coalitions as electoral options in their own right", () => {
    expect(
      GENERAL_ELECTION_2026_CATALOG.filter((party) => party.entityType === "coalicion"),
    ).toHaveLength(15);
  });

  it("does not split coalition components into separate 29N ballot options", () => {
    const ids = GENERAL_ELECTION_2026_CATALOG.map((party) => party.id);
    expect(ids).toContain("frente-amplio");
    expect(ids).toContain("senado-de-progreso");
    expect(ids).not.toContain("sumar");
    expect(ids).not.toContain("mas-madrid");
    expect(ids).not.toContain("por-andalucia");
    expect(ids).not.toContain("nueva-canarias");
    expect(ids).not.toContain("cup");
    expect(ids).not.toContain("par");
    expect(ids).not.toContain("prc");
    expect(ids).not.toContain("uyl");
  });

  it("includes lesser-known and territorial candidacies with proclaimed lists", () => {
    const ids = GENERAL_ELECTION_2026_CATALOG.map((party) => party.id);
    for (const id of [
      "frente-obrero",
      "salf",
      "pcte",
      "por-un-mundo-mas-justo",
      "drago-canarias",
      "alternativa-malaguena",
      "soria-ya",
      "teruel-existe",
      "valencia-unida",
      "feministas-al-congreso",
      "agrupacion-herrena-independiente",
      "sa-unio",
    ]) {
      expect(ids).toContain(id);
    }
  });

  it("applies the BOE correction that changes the Navarra Congress label to EH Bildu", () => {
    const ehBildu = GENERAL_ELECTION_2026_CATALOG.find((party) => party.id === "eh-bildu");
    const ehBilduErc = GENERAL_ELECTION_2026_CATALOG.find((party) => party.id === "eh-bildu-erc");
    expect(ehBildu?.hasCongressCandidacy).toBe(true);
    expect(ehBilduErc?.hasCongressCandidacy).toBe(false);
    expect(ehBilduErc?.hasSenateCandidacy).toBe(true);
  });

  it("does not mark the non-proclaimed Eguzkilore Senate list as a valid candidacy", () => {
    const eguzkilore = GENERAL_ELECTION_2026_CATALOG.find((party) => party.id === "eguzkilore");
    expect(eguzkilore?.hasCongressCandidacy).toBe(true);
    expect(eguzkilore?.hasSenateCandidacy).toBe(false);
  });

  it("uses the dated catalogue only for the 2026 general-election setup", () => {
    expect(getPartiesForElection("general", "2026", "sevilla")).toBe(
      GENERAL_ELECTION_2026_CATALOG,
    );
    expect(getPartiesForElection("general", "2027", "sevilla")).not.toBe(
      GENERAL_ELECTION_2026_CATALOG,
    );
  });

  it("keeps unique IDs and complete display fields", () => {
    const ids = GENERAL_ELECTION_2026_CATALOG.map((party) => party.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const party of GENERAL_ELECTION_2026_CATALOG) {
      expect(party.name.trim()).not.toBe("");
      expect(party.acronym.trim()).not.toBe("");
      expect(party.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("records the official election date and its BOE corrections", () => {
    expect(GENERAL_ELECTION_2026_SOURCE.electionDate).toBe("2026-11-29");
    expect(GENERAL_ELECTION_2026_SOURCE.boeReference).toBe("BOE-A-2026-23103");
    expect(GENERAL_ELECTION_2026_SOURCE.correctionReferences).toEqual([
      "BOE-A-2026-23383",
      "BOE-A-2026-24503",
    ]);
  });

  it("prefers the dated election display identity in lookups", () => {
    expect(getPartyById("junts")?.acronym).toBe("JxCat");
    expect(getPartyById("cc")?.acronym).toBe("CC");
    expect(getPartyById("frente-amplio")?.acronym).toBe("FA");
  });
});
