import { getPartyById } from "./party-catalog";
import { resolveCampaignActivities, type CampaignActivity } from "./campaign-engine";
import { allocateCongressDistrict, type CongressDistrictResult } from "./electoral-systems";
import { summarizeParliament, type ParliamentaryGroup } from "./parliament";
import { GENERAL_ELECTION_DISTRICTS } from "./spain-data";
import type { GovernmentProposal } from "./government";

export type CareerElectionType = "municipal" | "regional" | "general";
export type CareerScenario = "current" | "alternate";
export type CareerElectionStatus = "scheduled" | "called" | "completed";

export interface CareerSetup {
  startMode: "create" | "existing";
  electionType: CareerElectionType;
  scenario: CareerScenario;
  partyName: string;
  acronym: string;
  leader: string;
  logoDataUrl: string;
  existingParty: string;
  territoryId: string;
  chamber: "congress" | "senate";
  startYear: string;
}

export interface ElectionResult {
  turnout: number;
  winnerPartyId: string;
  winnerVoteShare: number;
  playerPartyId: string;
  playerVoteShare: number;
  playerRank: number;
  partyResults: Array<{ partyId: string; voteShare: number }>;
  districtResults?: CongressDistrictResult[];
  parliamentGroups?: ParliamentaryGroup[];
  absoluteMajority?: number;
  majorityCoalitions?: string[][];
}

export interface CareerElection {
  id: string;
  type: CareerElectionType;
  territoryId: string;
  date: string;
  status: CareerElectionStatus;
  reason: "initial" | "ordinary" | "early";
  result?: ElectionResult;
}

export interface CareerEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  impact: string;
}

export interface CareerState {
  id: string;
  name: string;
  setup: CareerSetup;
  currentDate: string;
  month: number;
  elections: CareerElection[];
  events: CareerEvent[];
  campaignActivities?: CampaignActivity[];
  governmentProposal?: GovernmentProposal;
  popularity: number;
  economy: number;
  treasury: number;
  governmentStability: number;
  lastTurnSummary: string;
  createdAt: string;
  version: 1;
}

const DAY = 86_400_000;
const FOUR_YEARS = 4;

const CONGRESS_SEATS_2023: Record<string, number> = {
  araba: 4, albacete: 4, alicante: 12, almeria: 6, avila: 3, badajoz: 5,
  "illes-balears": 8, barcelona: 32, burgos: 4, caceres: 4, cadiz: 9,
  castellon: 5, "ciudad-real": 5, cordoba: 6, "a-coruna": 8, cuenca: 3,
  girona: 6, granada: 7, guadalajara: 3, gipuzkoa: 6, huelva: 5, huesca: 3,
  jaen: 5, leon: 4, lleida: 4, "la-rioja": 4, lugo: 4, madrid: 37, malaga: 11,
  murcia: 10, navarra: 5, ourense: 4, asturias: 7, palencia: 3, "las-palmas": 8,
  pontevedra: 7, salamanca: 4, "santa-cruz-tenerife": 7, cantabria: 5, segovia: 3,
  sevilla: 12, soria: 2, tarragona: 6, teruel: 3, toledo: 6, valencia: 16,
  valladolid: 5, bizkaia: 8, zamora: 3, zaragoza: 7, ce: 1, ml: 1,
};

function allocateSimulatedCongress(
  parties: Array<{ partyId: string; voteShare: number }>,
  seed: string,
): { districtResults: CongressDistrictResult[]; parliamentGroups: ParliamentaryGroup[]; absoluteMajority: number; majorityCoalitions: string[][] } {
  const totals = new Map(parties.map((party) => [party.partyId, 0]));
  const districtResults = GENERAL_ELECTION_DISTRICTS.map((district) => {
    const seats = CONGRESS_SEATS_2023[district.id];
    if (!seats) throw new Error(`No hay una distribución de escaños configurada para ${district.id}.`);
    const localScores = parties.map((party) => {
      const random = randomFor(`${seed}:${district.id}:${party.partyId}`);
      return { partyId: party.partyId, score: Math.max(0.1, party.voteShare + (random() - 0.5) * 6) };
    });
    const total = localScores.reduce((sum, item) => sum + item.score, 0);
    const partyVotes = localScores.map((item) => ({ partyId: item.partyId, votes: Math.round(item.score / total * 100_000) }));
    const result = allocateCongressDistrict({
      districtId: district.id,
      seats,
      partyVotes,
      singleMemberPlurality: district.kind === "autonomous-city",
    });
    for (const party of result.results) totals.set(party.partyId, (totals.get(party.partyId) ?? 0) + party.seats);
    return result;
  });
  const parliamentGroups = parties.map((party) => ({
    id: party.partyId,
    name: party.partyId.startsWith("RIVAL-") ? `Rival ${party.partyId.slice(-1)}` : party.partyId,
    seats: totals.get(party.partyId) ?? 0,
  }));
  const balance = summarizeParliament(parliamentGroups);
  return { districtResults, parliamentGroups: balance.groups, absoluteMajority: balance.absoluteMajority, majorityCoalitions: balance.majorityCoalitions };
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addYears(date: Date, years: number): Date {
  const next = new Date(date);
  next.setUTCFullYear(next.getUTCFullYear() + years);
  return next;
}

function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function randomFor(seed: string): () => number {
  let state = hash(seed) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4_294_967_296;
  };
}

function partyName(setup: CareerSetup): string {
  return setup.startMode === "create"
    ? setup.partyName.trim()
    : getPartyById(setup.existingParty)?.name ?? setup.existingParty;
}

function firstElectionDate(start: Date): Date {
  const date = new Date(start);
  date.setUTCDate(date.getUTCDate() + 90);
  return date;
}

export function createCareer(setup: CareerSetup, id = `career-${Date.now().toString(36)}`): CareerState {
  const start = new Date(Date.UTC(Number(setup.startYear), 0, 1));
  const electionDate = firstElectionDate(start);
  const title = partyName(setup) || "Nueva carrera política";
  return {
    id,
    name: title,
    setup,
    currentDate: isoDate(start),
    month: 0,
    elections: [{
      id: `${id}-election-1`,
      type: setup.electionType,
      territoryId: setup.territoryId,
      date: isoDate(electionDate),
      status: "scheduled",
      reason: "initial",
    }],
    campaignActivities: [],
    events: [{
      id: `${id}-event-start`,
      date: isoDate(start),
      title: "Comienza tu carrera política",
      description: `Arranca el año ${start.getUTCFullYear()}. Tu primera cita con las urnas está prevista para el ${isoDate(electionDate)}.`,
      impact: "La campaña inicial ya está en el calendario.",
    }],
    popularity: 42,
    economy: 50,
    treasury: 50,
    governmentStability: 50,
    lastTurnSummary: "La partida está lista. Avanza un mes para comenzar a desarrollar la situación política.",
    createdAt: new Date().toISOString(),
    version: 1,
  };
}

export function getNextElection(state: CareerState): CareerElection | undefined {
  return state.elections
    .filter((election) => election.status !== "completed")
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

export function advanceCareerMonth(state: CareerState): CareerState {
  const nextDate = new Date(`${state.currentDate}T00:00:00.000Z`);
  nextDate.setUTCMonth(nextDate.getUTCMonth() + 1);
  const date = isoDate(nextDate);
  const month = state.month + 1;
  const random = randomFor(`${state.id}:${month}`);
  const economicShift = Math.round((random() - 0.48) * 8);
  const popularityShift = Math.round((random() - 0.5) * 6);
  const stabilityShift = Math.round((random() - 0.48) * 6);
  const economy = clamp(state.economy + economicShift);
  const popularity = clamp(state.popularity + popularityShift + Math.round((economy - 50) / 18));
  const governmentStability = clamp(state.governmentStability + stabilityShift);
  const treasury = clamp(state.treasury + Math.round((economy - 50) / 12) - 1);
  const eventPool = [
    { title: "Debate sobre el coste de vida", description: "Los hogares siguen de cerca la evolución de los precios y los salarios.", impact: "La economía influye en la valoración del gobierno." },
    { title: "Negociación parlamentaria", description: "Los grupos políticos negocian apoyos para las próximas iniciativas.", impact: "La estabilidad depende de la capacidad de alcanzar acuerdos." },
    { title: "Agenda territorial", description: "Las demandas de distintos territorios vuelven al centro del debate público.", impact: "La gestión territorial puede alterar la opinión pública." },
    { title: "Balance de gestión", description: "Medios y ciudadanía evalúan las decisiones adoptadas durante el último periodo.", impact: "La popularidad evoluciona con los resultados percibidos." },
    { title: "Presión presupuestaria", description: "El equipo económico revisa ingresos, gastos y prioridades.", impact: "La tesorería condiciona las decisiones futuras." },
  ];
  const event = eventPool[Math.floor(random() * eventPool.length)];
  let next: CareerState = {
    ...state,
    currentDate: date,
    month,
    popularity,
    economy,
    treasury,
    governmentStability,
    events: [{ id: `${state.id}-event-${month}`, date, ...event }, ...state.events].slice(0, 24),
    lastTurnSummary: `Avance de ${date.slice(0, 7)}: ${event.title.toLowerCase()}. Popularidad ${popularity}/100, economía ${economy}/100 y estabilidad ${governmentStability}/100.`,
  };
  const campaign = resolveCampaignActivities(next.campaignActivities ?? [], date);
  next = { ...next, campaignActivities: campaign.activities, popularity: clamp(next.popularity + campaign.popularityImpact) };
  if (campaign.completed.length > 0) {
    const names = campaign.completed.map((activity) => activity.title).join(", ");
    next = { ...next, events: [{ id: `${state.id}-campaign-${month}`, date, title: "Actos de campaña celebrados", description: `${names}. La repercusión se incorpora a la popularidad.`, impact: `Impacto total: ${campaign.popularityImpact > 0 ? "+" : ""}${campaign.popularityImpact}.` }, ...next.events].slice(0, 24) };
  }
  return resolveDueElections(next);
}

export function callEarlyElection(state: CareerState): CareerState {
  const pending = getNextElection(state);
  if (!pending || pending.status === "completed") return state;
  const current = new Date(`${state.currentDate}T00:00:00.000Z`);
  current.setUTCDate(current.getUTCDate() + 60);
  const date = isoDate(current);
  const elections = state.elections.map((election) =>
    election.id === pending.id ? { ...election, date, status: "called" as const, reason: "early" as const } : election,
  );
  return {
    ...state,
    elections,
    events: [{
      id: `${state.id}-event-call-${state.month}`,
      date: state.currentDate,
      title: "Convocatoria electoral anticipada",
      description: `Se han convocado elecciones para el ${date}. Comienza la cuenta atrás de 60 días.`,
      impact: "La legislatura queda pendiente de la cita electoral.",
    }, ...state.events].slice(0, 24),
    lastTurnSummary: `Elecciones anticipadas convocadas para el ${date}.`,
  };
}

function resolveDueElections(state: CareerState): CareerState {
  let next = state;
  const due = state.elections.filter((election) =>
    election.status !== "completed" && election.date <= state.currentDate,
  );
  for (const election of due) {
    const random = randomFor(`${state.id}:result:${election.id}`);
    const playerPartyId = state.setup.startMode === "create" ? (state.setup.acronym.trim() || state.name) : (state.setup.existingParty || state.name);
    const campaign = (state.campaignActivities ?? []).filter((activity) => activity.status === "completed" && activity.date <= election.date);
    const campaignQuality = campaign.length === 0 ? 3 : campaign.reduce((sum, activity) => sum + activity.quality, 0) / campaign.length;
    const playerStrength = Math.max(8, 24 + (state.popularity - 50) * 0.42 + (state.economy - 50) * 0.12 + (state.governmentStability - 50) * 0.06 + (campaignQuality - 3) * 1.4);
    const rivalStrengths = [22 + random() * 12, 16 + random() * 10, 9 + random() * 8];
    const strengths = [playerStrength, ...rivalStrengths];
    const totalStrength = strengths.reduce((sum, value) => sum + value, 0);
    const partyResults = [{ partyId: playerPartyId, voteShare: strengths[0] / totalStrength * 100 }, ...rivalStrengths.map((_, index) => ({ partyId: `RIVAL-${index + 1}`, voteShare: strengths[index + 1] / totalStrength * 100 }))].map((item) => ({ ...item, voteShare: Math.round(item.voteShare * 10) / 10 })).sort((a, b) => b.voteShare - a.voteShare);
    const playerRank = partyResults.findIndex((item) => item.partyId === playerPartyId) + 1;
    const playerVoteShare = partyResults.find((item) => item.partyId === playerPartyId)?.voteShare ?? 0;
    const winner = partyResults[0];
    const turnout = Math.round(Math.max(50, Math.min(85, 68 + (state.economy - 50) * 0.08 + (state.governmentStability - 50) * 0.1 + (random() - 0.5) * 8)) * 10) / 10;
    const congress = election.type === "general" && state.setup.chamber === "congress"
      ? allocateSimulatedCongress(partyResults, `${state.id}:${election.id}`)
      : undefined;
    const result: ElectionResult = {
      turnout, winnerPartyId: winner.partyId, winnerVoteShare: winner.voteShare,
      playerPartyId, playerVoteShare, playerRank, partyResults,
      ...(congress ? congress : {}),
    };
    const won = playerRank === 1;
    const nextDate = isoDate(addYears(new Date(`${election.date}T00:00:00.000Z`), FOUR_YEARS));
    const completed: CareerElection = { ...election, status: "completed", result };
    const future: CareerElection = {
      id: `${election.id}-next`,
      type: election.type,
      territoryId: election.territoryId,
      date: nextDate,
      status: "scheduled",
      reason: "ordinary",
    };
    next = {
      ...next,
      elections: [...next.elections.map((item) => item.id === election.id ? completed : item), future],
      events: [{
        id: `${state.id}-result-${election.id}`,
        date: state.currentDate,
        title: "Noche electoral",
        description: `Participación: ${turnout}%. ${winner.partyId} gana con ${winner.voteShare}% de los votos. ${next.name} obtiene ${playerVoteShare}% y queda en ${playerRank}ª posición; ${won ? "podrá intentar formar gobierno" : "tendrá que valorar pactos o pasar a la oposición"}.`,
        impact: "Resultado generado por el motor de la partida; no representa datos reales.",
      }, ...next.events].slice(0, 24),
      lastTurnSummary: `Elecciones: ${next.name} logra ${playerVoteShare}% y queda en ${playerRank}ª posición. Participación: ${turnout}%. Próxima convocatoria: ${nextDate}.`,
    };
  }
  return next;
}

export function listUpcomingElections(state: CareerState): CareerElection[] {
  return state.elections
    .filter((election) => election.status !== "completed")
    .sort((a, b) => a.date.localeCompare(b.date));
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}
