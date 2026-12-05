import { describe, expect, it } from "vitest";

import {
  AUTONOMOUS_CITIES,
  AUTONOMOUS_COMMUNITIES,
  GENERAL_ELECTION_DISTRICTS,
  PROVINCES,
  PROVINCIAL_CAPITALS,
  getCommunityForProvince,
} from "./spain-data";
import { PARTY_CATALOG, getPartyById, getPartiesForTerritory } from "./party-catalog";

describe("Spanish territorial catalog", () => {
  it("contains the 17 autonomous communities, 50 provinces and 2 autonomous cities", () => {
    expect(AUTONOMOUS_COMMUNITIES).toHaveLength(17);
    expect(PROVINCES).toHaveLength(50);
    expect(AUTONOMOUS_CITIES).toHaveLength(2);
  });

  it("maps every province to exactly one autonomous community", () => {
    const assigned = AUTONOMOUS_COMMUNITIES.flatMap((community) => community.provinceIds);
    expect(assigned).toHaveLength(50);
    expect(new Set(assigned).size).toBe(50);
    for (const province of PROVINCES) {
      expect(getCommunityForProvince(province.id)?.id).toBe(province.communityId);
    }
  });

  it("exposes 52 general-election districts without inventing seat allocations", () => {
    expect(GENERAL_ELECTION_DISTRICTS).toHaveLength(52);
    expect(GENERAL_ELECTION_DISTRICTS.filter((district) => district.kind === "province")).toHaveLength(50);
    expect(GENERAL_ELECTION_DISTRICTS.filter((district) => district.kind === "autonomous-city")).toHaveLength(2);
  });

  it("provides an initial list of 52 provincial capitals and autonomous cities", () => {
    expect(PROVINCIAL_CAPITALS).toHaveLength(52);
  });

  it("keeps territory identifiers unique", () => {
    const ids = [
      ...AUTONOMOUS_COMMUNITIES.map((community) => community.id),
      ...PROVINCES.map((province) => province.id),
      ...AUTONOMOUS_CITIES.map((city) => city.id.toLowerCase()),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Political party catalog", () => {
  it("has unique IDs and usable display fields", () => {
    const ids = PARTY_CATALOG.map((party) => party.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const party of PARTY_CATALOG) {
      expect(party.name.trim().length).toBeGreaterThan(0);
      expect(party.acronym.trim().length).toBeGreaterThan(0);
      expect(party.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("looks up parties and includes state-wide formations in every territory", () => {
    expect(getPartyById("pp")?.acronym).toBe("PP");
    expect(getPartiesForTerritory("AN").some((party) => party.id === "psoe")).toBe(true);
    expect(getPartiesForTerritory("AN").some((party) => party.id === "adelante-andalucia")).toBe(true);
    expect(getPartiesForTerritory("sevilla").some((party) => party.id === "adelante-andalucia")).toBe(true);
    expect(getPartiesForTerritory("leon").some((party) => party.id === "uyl")).toBe(true);
    expect(getPartiesForTerritory("teruel").some((party) => party.id === "teruel-existe")).toBe(true);
    expect(getPartiesForTerritory("huesca").some((party) => party.id === "teruel-existe")).toBe(false);
    expect(getPartiesForTerritory("AN").some((party) => party.id === "pnv")).toBe(false);
  });
});
