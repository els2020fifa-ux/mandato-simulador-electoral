/**
 * Catálogo inicial de formaciones políticas para partidas de Mandato.
 *
 * No incorpora líderes, escaños, porcentajes ni posiciones programáticas:
 * esos datos dependen del escenario y de la fecha de inicio. Los colores son
 * referencias visuales aproximadas, no una declaración de identidad oficial.
 */

import { getCommunityForProvince } from "./spain-data";

export type PartyScope = "estatal" | "territorial";
export type PoliticalEntityType = "partido" | "coalicion" | "federacion";

export interface PartyCatalogEntry {
  id: string;
  name: string;
  acronym: string;
  scope: PartyScope;
  entityType: PoliticalEntityType;
  color: string;
  territories: string[];
  description: string;
}

export const PARTY_CATALOG: PartyCatalogEntry[] = [
  {
    id: "pp",
    name: "Partido Popular",
    acronym: "PP",
    scope: "estatal",
    entityType: "partido",
    color: "#1769aa",
    territories: ["ES"],
    description: "Formación política de ámbito estatal.",
  },
  {
    id: "psoe",
    name: "Partido Socialista Obrero Español",
    acronym: "PSOE",
    scope: "estatal",
    entityType: "partido",
    color: "#e32636",
    territories: ["ES"],
    description: "Formación política de ámbito estatal.",
  },
  {
    id: "vox",
    name: "Vox",
    acronym: "VOX",
    scope: "estatal",
    entityType: "partido",
    color: "#63a70a",
    territories: ["ES"],
    description: "Formación política de ámbito estatal.",
  },
  {
    id: "sumar",
    name: "Sumar",
    acronym: "SUMAR",
    scope: "estatal",
    entityType: "coalicion",
    color: "#e85a9b",
    territories: ["ES"],
    description: "Espacio y coalición política de ámbito estatal.",
  },
  {
    id: "podemos",
    name: "Podemos",
    acronym: "PODEMOS",
    scope: "estatal",
    entityType: "partido",
    color: "#71368a",
    territories: ["ES"],
    description: "Formación política de ámbito estatal.",
  },
  {
    id: "erc",
    name: "Esquerra Republicana de Catalunya",
    acronym: "ERC",
    scope: "territorial",
    entityType: "partido",
    color: "#f5a623",
    territories: ["CT"],
    description: "Formación política con implantación en Cataluña.",
  },
  {
    id: "junts",
    name: "Junts per Catalunya",
    acronym: "JUNTS",
    scope: "territorial",
    entityType: "partido",
    color: "#00a6a6",
    territories: ["CT"],
    description: "Formación política con implantación en Cataluña.",
  },
  {
    id: "cup",
    name: "Candidatura d'Unitat Popular",
    acronym: "CUP",
    scope: "territorial",
    entityType: "partido",
    color: "#f2c230",
    territories: ["CT"],
    description: "Formación política con implantación en Cataluña.",
  },
  {
    id: "pnv",
    name: "Partido Nacionalista Vasco",
    acronym: "EAJ-PNV",
    scope: "territorial",
    entityType: "partido",
    color: "#168447",
    territories: ["PV"],
    description: "Formación política con implantación en el País Vasco.",
  },
  {
    id: "eh-bildu",
    name: "EH Bildu",
    acronym: "EH BILDU",
    scope: "territorial",
    entityType: "coalicion",
    color: "#a6ce39",
    territories: ["PV", "NC"],
    description: "Coalición política con implantación en Euskadi y Navarra.",
  },
  {
    id: "bng",
    name: "Bloque Nacionalista Galego",
    acronym: "BNG",
    scope: "territorial",
    entityType: "federacion",
    color: "#2b73b9",
    territories: ["GA"],
    description: "Formación política con implantación en Galicia.",
  },
  {
    id: "cc",
    name: "Coalición Canaria",
    acronym: "CC",
    scope: "territorial",
    entityType: "coalicion",
    color: "#f0c419",
    territories: ["CN"],
    description: "Coalición política con implantación en Canarias.",
  },
  {
    id: "upn",
    name: "Unión del Pueblo Navarro",
    acronym: "UPN",
    scope: "territorial",
    entityType: "partido",
    color: "#1d4e89",
    territories: ["NC"],
    description: "Formación política con implantación en Navarra.",
  },
  {
    id: "compromis",
    name: "Compromís",
    acronym: "COMPROMÍS",
    scope: "territorial",
    entityType: "coalicion",
    color: "#e5b323",
    territories: ["VC"],
    description: "Espacio político con implantación en la Comunitat Valenciana.",
  },
  {
    id: "mas-madrid",
    name: "Más Madrid",
    acronym: "MM",
    scope: "territorial",
    entityType: "partido",
    color: "#00a878",
    territories: ["MD"],
    description: "Formación política con implantación en la Comunidad de Madrid.",
  },
  {
    id: "teruel-existe",
    name: "Teruel Existe",
    acronym: "TE",
    scope: "territorial",
    entityType: "partido",
    color: "#e3a72f",
    territories: ["teruel"],
    description: "Formación política de ámbito provincial en Teruel.",
  },
  {
    id: "prc",
    name: "Partido Regionalista de Cantabria",
    acronym: "PRC",
    scope: "territorial",
    entityType: "partido",
    color: "#1687a7",
    territories: ["CB"],
    description: "Formación política con implantación en Cantabria.",
  },
  {
    id: "nueva-canarias",
    name: "Nueva Canarias",
    acronym: "NC",
    scope: "territorial",
    entityType: "partido",
    color: "#e66a2c",
    territories: ["CN"],
    description: "Formación política con implantación en Canarias.",
  },
  {
    id: "adelante-andalucia",
    name: "Adelante Andalucía",
    acronym: "AA",
    scope: "territorial",
    entityType: "coalicion",
    color: "#b28a38",
    territories: ["AN"],
    description: "Formación política con implantación en Andalucía.",
  },
  {
    id: "por-andalucia",
    name: "Por Andalucía",
    acronym: "POR ANDALUCÍA",
    scope: "territorial",
    entityType: "coalicion",
    color: "#62a744",
    territories: ["AN"],
    description: "Coalición política con implantación en Andalucía.",
  },
  {
    id: "mes-per-mallorca",
    name: "MÉS per Mallorca",
    acronym: "MÉS",
    scope: "territorial",
    entityType: "coalicion",
    color: "#70a83b",
    territories: ["illes-balears"],
    description: "Espacio político con implantación en Mallorca.",
  },
  {
    id: "par",
    name: "Partido Aragonés",
    acronym: "PAR",
    scope: "territorial",
    entityType: "partido",
    color: "#df9e28",
    territories: ["AR"],
    description: "Formación política con implantación en Aragón.",
  },
  {
    id: "uyl",
    name: "Unión del Pueblo Leonés",
    acronym: "UPL",
    scope: "territorial",
    entityType: "partido",
    color: "#e5bf32",
    territories: ["leon"],
    description: "Formación política con implantación en la provincia de León.",
  },
  {
    id: "geroa-bai",
    name: "Geroa Bai",
    acronym: "GEROA BAI",
    scope: "territorial",
    entityType: "coalicion",
    color: "#55a8a0",
    territories: ["NC"],
    description: "Coalición política con implantación en Navarra.",
  },
  {
    id: "pacma",
    name: "Partido Animalista PACMA",
    acronym: "PACMA",
    scope: "estatal",
    entityType: "partido",
    color: "#7b3f98",
    territories: ["ES"],
    description: "Formación política de ámbito estatal.",
  },
];

export function getPartyById(id: string): PartyCatalogEntry | undefined {
  return PARTY_CATALOG.find((party) => party.id === id);
}

export function getPartiesForTerritory(territoryId: string): PartyCatalogEntry[] {
  const communityId = getCommunityForProvince(territoryId)?.id ?? territoryId;
  return PARTY_CATALOG.filter(
    (party) =>
      party.scope === "estatal" ||
      party.territories.includes(territoryId) ||
      party.territories.includes(communityId),
  );
}
