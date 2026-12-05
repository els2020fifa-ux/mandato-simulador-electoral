export interface HistoricalSenateCandidacy {
  label: string;
  acronym: string;
  partyKey: string;
  votes: number;
  seats: number;
}

export interface HistoricalElectedSenator {
  name: string;
  candidacy: string;
  acronym: string;
  partyKey: string;
  votes: number;
  province: string;
  circumscription: string;
  districtId: string;
}

export interface HistoricalSenateProvince {
  name: string;
  electors: number;
  voters: number;
  validVotes: number;
  nullVotes: number;
  blankVotes: number;
  ballotsWithCandidacyVotes: number;
  turnout: number;
  candidacies: HistoricalSenateCandidacy[];
}

export interface HistoricalSenateCircumscription {
  id: string;
  name: string;
  province: string;
  electedSenators: HistoricalElectedSenator[];
}

export interface HistoricalSenateElection {
  date: string;
  label: string;
  year: number;
  national: {
    electors: number;
    voters: number;
    validVotes: number;
    nullVotes: number;
    blankVotes: number;
    ballotsWithCandidacyVotes: number;
    turnout: number;
    partySeatTotal: number;
    electedMemberCount: number;
    candidacies: HistoricalSenateCandidacy[];
  };
  provinces: HistoricalSenateProvince[];
  electedSenators: HistoricalElectedSenator[];
  circumscriptions: HistoricalSenateCircumscription[];
}

export interface SenateHistoryData {
  meta: {
    source: string;
    resultsSourceUrl: string;
    electedSourceUrl: string;
    license: string;
    attribution: string;
    resultsWorkbook: string;
    resultsWorkbookSha256: string;
    electedWorkbook: string;
    electedWorkbookSha256: string;
    distributionLastUpdated: string;
    electionCount: number;
    provinceCount: number;
    electedMemberCounts: Record<string, number>;
    seatWarningCount: number;
    seatWarnings: { date: string; partySeatTotal: number; electedMemberRows: number; delta: number }[];
    note: string;
  };
  elections: Record<string, HistoricalSenateElection>;
}

export interface SenatePartyHistoryPoint {
  date: string;
  label: string;
  year: number;
  votes: number;
  seats: number;
  electedMembers: number;
  candidacyLabels: string[];
}

export function isSenateHistoryData(value: unknown): value is SenateHistoryData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<SenateHistoryData>;
  if (!data.meta || !data.elections || typeof data.elections !== "object") return false;
  const elections = Object.values(data.elections);
  if (elections.length !== 16 || data.meta.electionCount !== 16 || data.meta.provinceCount !== 52) return false;
  return elections.every((election) =>
    typeof election.date === "string" &&
    Array.isArray(election.provinces) &&
    election.provinces.length === 52 &&
    Array.isArray(election.electedSenators) &&
    Array.isArray(election.circumscriptions) &&
    election.national.electedMemberCount === election.electedSenators.length &&
    election.provinces.every((province) => Array.isArray(province.candidacies)),
  );
}

let cachedSenateHistory: Promise<SenateHistoryData> | null = null;

export function loadSenateHistory(fetcher: typeof fetch = fetch): Promise<SenateHistoryData> {
  if (!cachedSenateHistory) {
    cachedSenateHistory = fetcher("/data/senado-historico.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`No se pudo cargar el histórico del Senado (HTTP ${response.status}).`);
        const data: unknown = await response.json();
        if (!isSenateHistoryData(data)) throw new Error("El histórico del Senado está incompleto o tiene un formato no válido.");
        return data;
      })
      .catch((error: unknown) => {
        cachedSenateHistory = null;
        throw error;
      });
  }
  return cachedSenateHistory;
}

export function getSenatePartyHistory(data: SenateHistoryData, partyKey: string): SenatePartyHistoryPoint[] {
  return Object.values(data.elections)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((election) => {
      const matches = election.national.candidacies.filter((candidate) => candidate.partyKey === partyKey);
      return {
        date: election.date,
        label: election.label,
        year: election.year,
        votes: matches.reduce((total, candidate) => total + candidate.votes, 0),
        seats: matches.reduce((total, candidate) => total + candidate.seats, 0),
        electedMembers: election.electedSenators.filter((senator) => senator.partyKey === partyKey).length,
        candidacyLabels: matches.map((candidate) => candidate.label),
      };
    });
}

export function getSenatePartyOptions(data: SenateHistoryData) {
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
