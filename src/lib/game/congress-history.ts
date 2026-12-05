export interface HistoricalCandidacy {
  label: string;
  acronym: string;
  partyKey: string;
  votes: number;
  voteShare: number;
  seats: number;
}

export interface HistoricalProvinceResult {
  name: string;
  electors: number;
  voters: number;
  validVotes: number;
  nullVotes: number;
  blankVotes: number;
  turnout: number;
  voteReconciliationDelta: number;
  candidacies: HistoricalCandidacy[];
}

export interface HistoricalElectionResult {
  date: string;
  label: string;
  year: number;
  national: {
    electors: number;
    voters: number;
    validVotes: number;
    nullVotes: number;
    blankVotes: number;
    turnout: number;
    seats: number;
    voteReconciliationDelta: number;
    candidacies: HistoricalCandidacy[];
  };
  provinces: HistoricalProvinceResult[];
}

export interface CongressHistoryData {
  meta: {
    source: string;
    sourceUrl: string;
    license: string;
    attribution: string;
    workbook: string;
    workbookSha256: string;
    distributionLastUpdated: string;
    generatedAt: string;
    electionCount: number;
    constituencyCount: number;
    reconciliationWarningCount: number;
    reconciliationWarnings: { date: string; province: string; delta: number }[];
    note: string;
  };
  elections: Record<string, HistoricalElectionResult>;
}

export interface PartyHistoryPoint {
  date: string;
  label: string;
  year: number;
  votes: number;
  voteShare: number;
  seats: number;
  candidacyLabels: string[];
}

export function isCongressHistoryData(value: unknown): value is CongressHistoryData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<CongressHistoryData>;
  if (!data.meta || !data.elections || typeof data.elections !== "object") return false;
  const elections = Object.values(data.elections);
  if (elections.length !== 16 || data.meta.electionCount !== 16 || data.meta.constituencyCount !== 52) return false;
  return elections.every((election) =>
    typeof election.date === "string" &&
    election.national?.seats === 350 &&
    Array.isArray(election.provinces) &&
    election.provinces.length === 52 &&
    Array.isArray(election.national.candidacies) &&
    election.provinces.every((province) => Array.isArray(province.candidacies)),
  );
}

let cachedHistory: Promise<CongressHistoryData> | null = null;

export function loadCongressHistory(fetcher: typeof fetch = fetch): Promise<CongressHistoryData> {
  if (!cachedHistory) {
    cachedHistory = fetcher("/data/congreso-historico.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`No se pudo cargar el histórico electoral (HTTP ${response.status}).`);
        const data: unknown = await response.json();
        if (!isCongressHistoryData(data)) throw new Error("El histórico electoral está incompleto o tiene un formato no válido.");
        return data;
      })
      .catch((error: unknown) => {
        cachedHistory = null;
        throw error;
      });
  }
  return cachedHistory;
}

export function getPartyHistory(
  data: CongressHistoryData,
  partyKey: string,
  provinceName?: string,
): PartyHistoryPoint[] {
  return Object.values(data.elections)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((election) => {
      const source = provinceName
        ? election.provinces.find((province) => province.name === provinceName)?.candidacies ?? []
        : election.national.candidacies;
      const matches = source.filter((candidate) => candidate.partyKey === partyKey);
      const votes = matches.reduce((total, candidate) => total + candidate.votes, 0);
      const seats = matches.reduce((total, candidate) => total + candidate.seats, 0);
      const validVotes = provinceName
        ? election.provinces.find((province) => province.name === provinceName)?.validVotes ?? 0
        : election.national.validVotes;
      return {
        date: election.date,
        label: election.label,
        year: election.year,
        votes,
        voteShare: validVotes ? (votes / validVotes) * 100 : 0,
        seats,
        candidacyLabels: matches.map((candidate) => candidate.label),
      };
    });
}

export function getPartyOptions(data: CongressHistoryData) {
  const options = new Map<string, { key: string; label: string; acronym: string }>();
  for (const election of Object.values(data.elections)) {
    for (const candidate of election.national.candidacies) {
      if (!options.has(candidate.partyKey)) {
        options.set(candidate.partyKey, {
          key: candidate.partyKey,
          label: candidate.label,
          acronym: candidate.acronym,
        });
      }
    }
  }
  return [...options.values()].sort((a, b) => a.acronym.localeCompare(b.acronym, "es"));
}

export function getHistoricalElection(data: CongressHistoryData, date: string) {
  return data.elections[date];
}

export const CONGRESS_HISTORY_SOURCE = {
  name: "Ministerio del Interior",
  url: "https://infoelectoral.interior.gob.es/es/elecciones-celebradas/datos-abiertos/",
  license: "CC BY 4.0",
  coverage: "1977–2023",
} as const;
