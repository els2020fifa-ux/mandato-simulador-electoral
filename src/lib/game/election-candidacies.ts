import type { PartyCatalogEntry } from "./party-catalog";
import {
  GENERAL_ELECTION_DISTRICTS,
  SENATE_CIRCUMSCRIPTIONS,
} from "./spain-data";

export type ElectionChamber = "congress" | "senate";

export interface ElectionCandidacy {
  id: string;
  sourcePartyId: string;
  partyId: string;
  chamber: ElectionChamber;
  districtId: string;
  districtName: string;
  ballotName: string;
  ballotAcronym: string;
  ballotOrder: number | null;
}

export interface GeneralElection2026Data {
  parties: PartyCatalogEntry[];
  candidacies: ElectionCandidacy[];
  loadedAt: string;
  source: string;
}

const CANDIDACIES_CSV_URL = "/data/candidaturas_29n_2026.csv";
const PARTIES_CSV_URL = "/data/partidos_29n_2026.csv";
const CACHE_KEY = "mandato-general-election-2026-matrix-v2";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const firstLine = clean.slice(0, clean.indexOf("\n") < 0 ? clean.length : clean.indexOf("\n"));
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (char === '"') {
      if (quoted && clean[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);

  const headers = rows.shift()?.map((header) => normalize(header).replace(/ /g, "_")) ?? [];
  return rows.map((cells) =>
    Object.fromEntries(headers.map((header, index) => [header, (cells[index] ?? "").trim()])),
  );
}

function value(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const found = row[normalize(key).replace(/ /g, "_")];
    if (found !== undefined && found !== "") return found;
  }
  return "";
}

function isProclaimed(raw: string): boolean {
  return ["1", "true", "si", "sí", "yes", "proclamada", "proclamado"].includes(normalize(raw));
}

function parseChamber(raw: string): ElectionChamber | null {
  const key = normalize(raw);
  if (key.includes("congreso")) return "congress";
  if (key.includes("senado")) return "senate";
  return null;
}

const districtAliasesRaw: Record<string, string> = {
  "araba alava": "araba",
  "alava araba": "araba",
  "alava": "araba",
  "araba": "araba",
  "bizkaia": "bizkaia",
  "vizcaya": "bizkaia",
  "gipuzkoa": "gipuzkoa",
  "guipuzcoa": "gipuzkoa",
  "balears illes": "illes-balears",
  "illes balears": "illes-balears",
  "islas baleares": "illes-balears",
  "illes balears mallorca": "mallorca",
  "gran canaria": "gran-canaria",
  "tenerife": "tenerife",
  "la palma": "la-palma",
  "la gomera": "la-gomera",
  "el hierro": "el-hierro",
  "fuerteventura": "fuerteventura",
  "lanzarote": "lanzarote",
  "menorca": "menorca",
  "ibiza": "ibiza",
  "eivissa": "ibiza",
  "formentera": "formentera",
  "las palmas": "las-palmas",
  "santa cruz de tenerife": "santa-cruz-tenerife",
  "a coruna": "a-coruna",
  "la rioja": "la-rioja",
  "castellon castelló": "castellon",
  "castellon": "castellon",
  "valencia valència": "valencia",
  "valencia": "valencia",
  "alicante alacant": "alicante",
  "alicante": "alicante",
  "illes balears": "illes-balears",
  "ceuta": "ce",
  "melilla": "ml",
};
const districtAliases = new Map(
  Object.entries(districtAliasesRaw).map(([label, id]) => [normalize(label), id]),
);

function resolveDistrictId(rawName: string, chamber: ElectionChamber): string | null {
  const key = normalize(rawName);
  const aliased = districtAliases.get(key);
  if (aliased) return aliased;
  if (chamber === "senate") {
    const island = SENATE_CIRCUMSCRIPTIONS.find((item) => normalize(item.name) === key);
    if (island) return island.id;
  }
  const congress = GENERAL_ELECTION_DISTRICTS.find((item) => normalize(item.name) === key);
  if (congress) return congress.id;
  const senate = SENATE_CIRCUMSCRIPTIONS.find((item) => normalize(item.name) === key);
  return senate?.id ?? null;
}

function parseBoolean(raw: string): boolean {
  return ["1", "true", "si", "sí", "yes"].includes(normalize(raw));
}

function colorForParty(acronym: string, name: string): string {
  const key = normalize(acronym || name);
  const known: Record<string, string> = {
    pp: "#1769aa",
    psoe: "#e32636",
    vox: "#63a70a",
    podemos: "#71368a",
    pacma: "#7b3f98",
    fa: "#e85a9b",
    "frente amplio": "#e85a9b",
    fo: "#8c3d2e",
    "frente obrero": "#8c3d2e",
    salf: "#b58b22",
    "pcte": "#a72c2c",
  };
  return known[key] ?? "#718096";
}

export function parseGeneralElection2026Csv(
  candidaciesCsv: string,
  partiesCsv: string,
  options: { expectedCount?: number } = {},
): GeneralElection2026Data {
  const partyRows = parseCsv(partiesCsv);
  const partyMap = new Map<string, PartyCatalogEntry>();
  const partyLookup = new Map<string, PartyCatalogEntry>();

  for (const row of partyRows) {
    const sourceId = value(row, "id", "partido_id");
    const acronym = value(row, "siglas_normalizadas", "siglas", "acronimo");
    const name = value(row, "nombre_canonico", "nombre", "denominacion");
    if (!sourceId || !name) continue;
    const coalitionRaw = value(row, "es_coalicion", "coalicion");
    const coalition = parseBoolean(coalitionRaw) || normalize(coalitionRaw) === "coalicion";
    const party: PartyCatalogEntry = {
      id: `ge2026-${sourceId}`,
      name,
      acronym: acronym || name,
      scope: "estatal",
      entityType: coalition ? "coalicion" : "partido",
      color: colorForParty(acronym, name),
      territories: ["ES"],
      description: "Formación normalizada de la base de candidaturas proclamadas del 29N de 2026.",
    };
    partyMap.set(sourceId, party);
    partyLookup.set(normalize(acronym), party);
    partyLookup.set(normalize(name), party);
  }

  const rows = parseCsv(candidaciesCsv);
  const candidacies: ElectionCandidacy[] = [];
  const correctedNavarraEhBildu = [...partyMap.values()].find(
    (party) => normalize(party.acronym) === "eh bildu",
  );
  for (const row of rows) {
    if (!isProclaimed(value(row, "proclamada", "esta_proclamada", "proclamado"))) continue;
    const chamber = parseChamber(value(row, "camara", "cámara"));
    if (!chamber) continue;
    const sourcePartyId = value(row, "partido_id", "id_partido");
    const sourcePartyAcronym = value(row, "partido_siglas", "siglas_normalizadas", "partido_acronimo");
    const sourcePartyName = value(row, "partido_nombre", "nombre_canonico");
    const party =
      partyMap.get(sourcePartyId) ??
      partyLookup.get(normalize(sourcePartyAcronym)) ??
      partyLookup.get(normalize(sourcePartyName));
    if (!party) continue;
    const sourcePartyReference = sourcePartyId || party.id.replace(/^ge2026-/, "");
    const districtName =
      value(row, "circunscripcion", "circunscripción", "distrito", "isla") ||
      value(row, "junta", "junta_electoral", "junta_electoral_provincial");
    const districtId = resolveDistrictId(districtName, chamber);
    if (!districtId) continue;
    const sourceBallotAcronym = value(row, "siglas_boe", "siglas", "acronimo");
    const isCorrectedNavarraCongressLabel =
      chamber === "congress" &&
      districtId === "navarra" &&
      normalize(sourceBallotAcronym).includes("eh bildu") &&
      normalize(sourceBallotAcronym).includes("erc") &&
      Boolean(correctedNavarraEhBildu);
    const resolvedParty = isCorrectedNavarraCongressLabel ? correctedNavarraEhBildu! : party;
    const orderRaw = value(row, "orden_boe", "orden", "numero_orden", "numero");
    const order = Number.parseInt(orderRaw, 10);
    candidacies.push({
      id: value(row, "id", "candidatura_id") || `${chamber}-${districtId}-${sourcePartyId}`,
      sourcePartyId: sourcePartyReference,
      partyId: resolvedParty.id,
      chamber,
      districtId,
      districtName,
      ballotName: isCorrectedNavarraCongressLabel
        ? "EUSKAL HERRIA BILDU"
        : value(row, "nombre_boe", "denominacion_boe", "nombre_candidatura", "nombre", "denominacion") || party.name,
      ballotAcronym: isCorrectedNavarraCongressLabel
        ? resolvedParty.acronym
        : sourceBallotAcronym || party.acronym,
      ballotOrder: Number.isFinite(order) ? order : null,
    });
  }

  if (options.expectedCount !== undefined && candidacies.length !== options.expectedCount) {
    throw new Error(
      `La matriz se ha importado incompleta (${candidacies.length}/${options.expectedCount} candidaturas proclamadas). Se ha cancelado la carga para no mostrar una papeleta parcial.`,
    );
  }

  return {
    parties: [...partyMap.values()],
    candidacies,
    loadedAt: new Date().toISOString(),
    source: "BOE-A-2026-23103 · politicacomparada.org · CC BY 4.0",
  };
}

export async function loadGeneralElection2026Data(): Promise<GeneralElection2026Data> {
  const cached = typeof window !== "undefined" ? window.localStorage.getItem(CACHE_KEY) : null;
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as GeneralElection2026Data;
      if (parsed.candidacies?.length === 888 && parsed.parties?.length) return parsed;
    } catch {
      window.localStorage.removeItem(CACHE_KEY);
    }
  }

  const [candidaciesResponse, partiesResponse] = await Promise.all([
    fetch(CANDIDACIES_CSV_URL),
    fetch(PARTIES_CSV_URL),
  ]);
  if (!candidaciesResponse.ok || !partiesResponse.ok) {
    throw new Error("No se pudo descargar la matriz electoral del 29N desde la fuente de datos.");
  }
  const [candidaciesCsv, partiesCsv] = await Promise.all([
    candidaciesResponse.text(),
    partiesResponse.text(),
  ]);
  const data = parseGeneralElection2026Csv(candidaciesCsv, partiesCsv, { expectedCount: 888 });
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // The in-memory result remains usable when browser storage is unavailable.
  }
  return data;
}

export function getCandidaciesForDistrict(
  data: GeneralElection2026Data,
  districtId: string,
  chamber: ElectionChamber,
): ElectionCandidacy[] {
  return data.candidacies.filter(
    (item) => item.districtId === districtId && item.chamber === chamber,
  ).sort((a, b) => (a.ballotOrder ?? 999) - (b.ballotOrder ?? 999));
}

export function getPartiesForDistrict(
  data: GeneralElection2026Data,
  districtId: string,
  chamber: ElectionChamber,
): PartyCatalogEntry[] {
  const rows = getCandidaciesForDistrict(data, districtId, chamber);
  const seen = new Set<string>();
  const result: PartyCatalogEntry[] = [];
  for (const row of rows) {
    if (seen.has(row.partyId)) continue;
    const party = data.parties.find((item) => item.id === row.partyId);
    if (!party) continue;
    seen.add(row.partyId);
    result.push({
      ...party,
      name: row.ballotName,
      acronym: row.ballotAcronym,
    });
  }
  return result;
}


export function mapDistrictBetweenChambers(
  districtId: string,
  nextChamber: ElectionChamber,
): string {
  if (nextChamber === "senate") {
    const provinceToIsland: Record<string, string> = {
      "illes-balears": "mallorca",
      "las-palmas": "gran-canaria",
      "santa-cruz-tenerife": "tenerife",
    };
    return provinceToIsland[districtId] ??
      (SENATE_CIRCUMSCRIPTIONS.some((item) => item.id === districtId) ? districtId : "madrid");
  }

  const senateDistrict = SENATE_CIRCUMSCRIPTIONS.find((item) => item.id === districtId);
  return senateDistrict?.provinceId ?? districtId;
}

export function getDistrictOptionsForChamber(chamber: ElectionChamber) {
  return chamber === "congress"
    ? GENERAL_ELECTION_DISTRICTS
    : SENATE_CIRCUMSCRIPTIONS.map((item) => ({
        id: item.id,
        name: item.name,
        kind: item.kind,
        communityId: null,
      }));
}
