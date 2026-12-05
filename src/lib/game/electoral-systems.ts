/**
 * Métodos electorales aislados de la interfaz.
 *
 * Este módulo implementa únicamente la asignación de escaños del Congreso
 * por circunscripción provincial: umbral del 3% de votos válidos (incluidos
 * los votos en blanco) y D'Hondt. Ceuta y Melilla eligen un diputado por
 * mayoría simple. No usar para Senado, municipales ni autonómicas.
 */

export interface CongressPartyVote {
  partyId: string;
  votes: number;
}

export interface CongressDistrictInput {
  districtId: string;
  seats: number;
  /** Votos emitidos por electores residentes en España. */
  partyVotes: CongressPartyVote[];
  /** Votos CERA asignados a esta misma circunscripción provincial. */
  overseasPartyVotes?: CongressPartyVote[];
  blankVotes?: number;
  /** Ceuta y Melilla: una sola acta por mayoría simple, sin D'Hondt. */
  singleMemberPlurality?: boolean;
}

export interface PartySeatResult {
  partyId: string;
  votes: number;
  /** Desglose informativo: los votos CERA ya están incluidos en votes. */
  overseasVotes: number;
  residentVotes: number;
  voteShare: number;
  seats: number;
}

export interface CongressDistrictResult {
  districtId: string;
  validVotes: number;
  thresholdVotes: number;
  seats: number;
  results: PartySeatResult[];
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} debe ser un entero no negativo.`);
  }
}

/**
 * Reparte los escaños de una circunscripción del Congreso.
 * Los votos válidos incluyen votos a candidaturas y votos en blanco;
 * los votos nulos quedan fuera y no se reciben en esta función.
 */
export function allocateCongressDistrict(input: CongressDistrictInput): CongressDistrictResult {
  if (!Number.isSafeInteger(input.seats) || input.seats < 1) {
    throw new Error("La circunscripción debe tener al menos un escaño.");
  }
  const blankVotes = input.blankVotes ?? 0;
  assertNonNegativeInteger(blankVotes, "Los votos en blanco");

  const seen = new Set<string>();
  const overseas = new Map<string, number>();
  for (const entry of input.overseasPartyVotes ?? []) {
    if (!entry.partyId.trim()) throw new Error("Cada candidatura CERA debe tener un identificador.");
    assertNonNegativeInteger(entry.votes, `Los votos CERA de ${entry.partyId}`);
    overseas.set(entry.partyId, (overseas.get(entry.partyId) ?? 0) + entry.votes);
  }
  const votes = input.partyVotes.map((entry) => {
    if (!entry.partyId.trim()) throw new Error("Cada candidatura debe tener un identificador.");
    if (seen.has(entry.partyId)) throw new Error(`Candidatura duplicada: ${entry.partyId}`);
    seen.add(entry.partyId);
    assertNonNegativeInteger(entry.votes, `Los votos de ${entry.partyId}`);
    return {
      partyId: entry.partyId,
      residentVotes: entry.votes,
      overseasVotes: overseas.get(entry.partyId) ?? 0,
      votes: entry.votes + (overseas.get(entry.partyId) ?? 0),
    };
  });
  for (const partyId of overseas.keys()) {
    if (!seen.has(partyId)) {
      throw new Error(`La candidatura CERA ${partyId} no existe en el escrutinio de la circunscripción.`);
    }
  }

  const validVotes = votes.reduce((sum, item) => sum + item.votes, blankVotes);
  const thresholdVotes = validVotes * 0.03;
  const eligible = votes.filter((item) => item.votes >= thresholdVotes);
  const seatsByParty = new Map(votes.map((item) => [item.partyId, 0]));

  if (input.singleMemberPlurality || input.seats === 1) {
    const winner = [...votes].sort((a, b) => b.votes - a.votes || a.partyId.localeCompare(b.partyId))[0];
    if (winner && winner.votes > 0) seatsByParty.set(winner.partyId, 1);
  } else {
    const quotients = eligible.flatMap((party) =>
      Array.from({ length: input.seats }, (_, index) => ({
        partyId: party.partyId,
        quotient: party.votes / (index + 1),
        divisor: index + 1,
      })),
    ).sort((a, b) =>
      b.quotient - a.quotient ||
      a.partyId.localeCompare(b.partyId) ||
      a.divisor - b.divisor,
    );

    for (const award of quotients.slice(0, input.seats)) {
      seatsByParty.set(award.partyId, (seatsByParty.get(award.partyId) ?? 0) + 1);
    }
  }

  return {
    districtId: input.districtId,
    validVotes,
    thresholdVotes,
    seats: input.seats,
    results: votes
      .map((party) => ({
        ...party,
        voteShare: validVotes === 0 ? 0 : (party.votes / validVotes) * 100,
        seats: seatsByParty.get(party.partyId) ?? 0,
      }))
      .sort((a, b) => b.seats - a.seats || b.votes - a.votes || a.partyId.localeCompare(b.partyId)),
  };
}
