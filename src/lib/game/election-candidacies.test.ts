import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { SENATE_CIRCUMSCRIPTIONS } from "./spain-data";
import {
  getCandidaciesForDistrict,
  getPartiesForDistrict,
  mapDistrictBetweenChambers,
  parseGeneralElection2026Csv,
} from "./election-candidacies";

const partiesCsv = [
  "id;siglas_normalizadas;nombre_canonico;es_coalicion",
  "1;FA;Frente Amplio;1",
  "2;SDP;Senado de Progreso;1",
  "3;FO;Frente Obrero;0",
  "4;EH BILDU;Euskal Herria Bildu;0",
  "5;EH BILDU-ERC;Euskal Herria Bildu - Esquerra Republicana de Catalunya;1",
].join("\n");

const candidaciesCsv = [
  "id;partido_siglas;partido_nombre;es_coalicion;junta_electoral;circunscripcion;camara;orden_boe;siglas_boe;nombre_boe;proclamada",
  "101;FA;Frente Amplio;1;Madrid;Madrid;Congreso de los Diputados;1;FA;Frente Amplio;1",
  "102;SDP;Senado de Progreso;1;Illes Balears;Formentera;Senado;1;SDP;Senado de Progreso;1",
  "103;FO;Frente Obrero;0;Sevilla;Sevilla;Congreso de los Diputados;2;FO;Frente Obrero;0",
  "104;EH BILDU-ERC;Euskal Herria Bildu - Esquerra Republicana de Catalunya;1;Navarra;Navarra;Congreso de los Diputados;1;EH BILDU-ERC;Euskal Herria Bildu - Esquerra Republicana de Catalunya;1",
].join("\n");

describe("29N 2026 constituency and chamber matrix", () => {
  it("imports the complete published 29N snapshot into all 52 Congress and 60 Senate districts", () => {
    const data = parseGeneralElection2026Csv(
      readFileSync(resolve(process.cwd(), "public/data/candidaturas_29n_2026.csv"), "utf8"),
      readFileSync(resolve(process.cwd(), "public/data/partidos_29n_2026.csv"), "utf8"),
      { expectedCount: 888 },
    );
    expect(data.candidacies).toHaveLength(888);
    expect(new Set(data.candidacies.filter((item) => item.chamber === "congress").map((item) => item.districtId))).toHaveLength(52);
    expect(new Set(data.candidacies.filter((item) => item.chamber === "senate").map((item) => item.districtId))).toHaveLength(60);
    const navarra = getCandidaciesForDistrict(data, "navarra", "congress");
    expect(navarra.some((item) => item.ballotAcronym === "EH BILDU" && item.ballotName === "EUSKAL HERRIA BILDU")).toBe(true);
  });

  it("models 60 Senate constituencies, including the separate Formentera district", () => {
    expect(SENATE_CIRCUMSCRIPTIONS).toHaveLength(60);
    expect(new Set(SENATE_CIRCUMSCRIPTIONS.map((item) => item.id)).size).toBe(60);
    expect(SENATE_CIRCUMSCRIPTIONS.find((item) => item.id === "formentera")?.name).toBe("Formentera");
    expect(SENATE_CIRCUMSCRIPTIONS.find((item) => item.id === "mallorca")?.provinceId).toBe("illes-balears");
  });

  it("maps island provinces to their main Senate constituency and back", () => {
    expect(mapDistrictBetweenChambers("las-palmas", "senate")).toBe("gran-canaria");
    expect(mapDistrictBetweenChambers("santa-cruz-tenerife", "senate")).toBe("tenerife");
    expect(mapDistrictBetweenChambers("illes-balears", "senate")).toBe("mallorca");
    expect(mapDistrictBetweenChambers("formentera", "congress")).toBe("illes-balears");
    expect(mapDistrictBetweenChambers("madrid", "senate")).toBe("madrid");
  });

  it("imports only proclaimed candidacies and resolves province/island names", () => {
    const data = parseGeneralElection2026Csv(candidaciesCsv, partiesCsv);
    expect(data.candidacies).toHaveLength(3);
    expect(getCandidaciesForDistrict(data, "madrid", "congress")).toHaveLength(1);
    expect(getCandidaciesForDistrict(data, "formentera", "senate")).toHaveLength(1);
    expect(getCandidaciesForDistrict(data, "sevilla", "congress")).toHaveLength(0);
  });

  it("rejects incomplete production imports instead of silently showing a partial ballot", () => {
    expect(() =>
      parseGeneralElection2026Csv(candidaciesCsv, partiesCsv, { expectedCount: 888 }),
    ).toThrow("3/888");
  });

  it("applies the BOE correction to the Navarra Congress ballot label", () => {
    const data = parseGeneralElection2026Csv(candidaciesCsv, partiesCsv);
    const navarra = getCandidaciesForDistrict(data, "navarra", "congress")[0];
    expect(navarra.sourcePartyId).toBe("5");
    expect(navarra.partyId).toBe("ge2026-4");
    expect(navarra.ballotName).toBe("Euskal Herria Bildu");
    expect(navarra.ballotAcronym).toBe("EH BILDU");
  });

  it("keeps the official ballot label and acronym for the selected district", () => {
    const data = parseGeneralElection2026Csv(candidaciesCsv, partiesCsv);
    const parties = getPartiesForDistrict(data, "madrid", "congress");
    expect(parties).toHaveLength(1);
    expect(parties[0].name).toBe("Frente Amplio");
    expect(parties[0].acronym).toBe("FA");
    expect(parties[0].entityType).toBe("coalicion");
  });

  it("does not mix Senate and Congress options for the same territory", () => {
    const data = parseGeneralElection2026Csv(candidaciesCsv, partiesCsv);
    expect(getPartiesForDistrict(data, "madrid", "senate")).toHaveLength(0);
    expect(getPartiesForDistrict(data, "formentera", "congress")).toHaveLength(0);
  });
});
