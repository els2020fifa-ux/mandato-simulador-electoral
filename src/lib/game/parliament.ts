/**
 * Composición parlamentaria e investidura.
 *
 * Modela votaciones de investidura en una cámara parlamentaria.
 * No presupone afinidades ideológicas ni pactos automáticos: los votos
 * afirmativos, negativos y abstenciones se introducen explícitamente.
 */

export interface ParliamentaryGroup {
  id: string;
  name: string;
  seats: number;
}

export type InvestitureVote = "yes" | "no" | "abstain";

export interface GroupInvestitureVote {
  groupId: string;
  vote: InvestitureVote;
}

export interface ParliamentaryBalance {
  totalSeats: number;
  absoluteMajority: number;
  groups: ParliamentaryGroup[];
  largestGroup?: ParliamentaryGroup;
  largestGroupShare: number;
  majorityCoalitions: string[][];
}

export interface InvestitureRoundResult {
  round: 1 | 2;
  totalSeats: number;
  presentVotes: number;
  yes: number;
  no: number;
  abstentions: number;
  absent: number;
  absoluteMajority: number;
  passed: boolean;
  rule: "absolute-majority" | "simple-majority";
  explanation: string;
}

function assertSeatCount(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} debe ser un entero no negativo.`);
  }
}

export function summarizeParliament(groups: ParliamentaryGroup[]): ParliamentaryBalance {
  const seen = new Set<string>();
  for (const group of groups) {
    if (!group.id.trim() || !group.name.trim()) throw new Error("Cada grupo necesita identificador y nombre.");
    if (seen.has(group.id)) throw new Error(`Grupo duplicado: ${group.id}`);
    seen.add(group.id);
    assertSeatCount(group.seats, `Los escaños de ${group.name}`);
  }
  const totalSeats = groups.reduce((sum, group) => sum + group.seats, 0);
  if (totalSeats < 1) throw new Error("La cámara debe tener al menos un escaño.");
  const sorted = [...groups].sort((a, b) => b.seats - a.seats || a.id.localeCompare(b.id));
  const majority = Math.floor(totalSeats / 2) + 1;
  const majorityCoalitions: string[][] = [];

  // Enumeración exacta de combinaciones para cámaras pequeñas/medianas.
  // Se limita a 20 grupos para evitar explosión combinatoria.
  if (groups.length <= 20) {
    const count = 1 << groups.length;
    for (let mask = 1; mask < count; mask += 1) {
      let seats = 0;
      const ids: string[] = [];
      for (let index = 0; index < groups.length; index += 1) {
        if ((mask & (1 << index)) !== 0) {
          seats += groups[index].seats;
          ids.push(groups[index].id);
        }
      }
      if (seats >= majority) {
        const isMinimal = ids.every((id) => {
          const removed = ids.filter((candidate) => candidate !== id);
          return groups.filter((group) => removed.includes(group.id)).reduce((sum, group) => sum + group.seats, 0) < majority;
        });
        if (isMinimal) majorityCoalitions.push(ids);
      }
    }
    majorityCoalitions.sort((a, b) => a.length - b.length || a.join("|").localeCompare(b.join("|")));
  }

  return {
    totalSeats,
    absoluteMajority: majority,
    groups: sorted,
    largestGroup: sorted[0],
    largestGroupShare: sorted[0] ? (sorted[0].seats / totalSeats) * 100 : 0,
    majorityCoalitions,
  };
}

/**
 * Evalúa una ronda de investidura. En primera votación se exige mayoría
 * absoluta de miembros de la cámara; en segunda, más síes que noes.
 * Las abstenciones y ausencias no cuentan como votos negativos.
 */
export function evaluateInvestiture(
  groups: ParliamentaryGroup[],
  votes: GroupInvestitureVote[],
  round: 1 | 2,
): InvestitureRoundResult {
  const balance = summarizeParliament(groups);
  const groupSeats = new Map(groups.map((group) => [group.id, group.seats]));
  const seen = new Set<string>();
  let yes = 0;
  let no = 0;
  let abstentions = 0;

  for (const vote of votes) {
    if (!groupSeats.has(vote.groupId)) throw new Error(`Grupo desconocido: ${vote.groupId}`);
    if (seen.has(vote.groupId)) throw new Error(`Voto duplicado del grupo: ${vote.groupId}`);
    seen.add(vote.groupId);
    const seats = groupSeats.get(vote.groupId) ?? 0;
    if (vote.vote === "yes") yes += seats;
    else if (vote.vote === "no") no += seats;
    else abstentions += seats;
  }

  const totalSeats = balance.totalSeats;
  const absent = totalSeats - yes - no - abstentions;
  const passed = round === 1
    ? yes >= balance.absoluteMajority
    : yes > no;

  return {
    round,
    totalSeats,
    presentVotes: yes + no,
    yes,
    no,
    abstentions,
    absent,
    absoluteMajority: balance.absoluteMajority,
    passed,
    rule: round === 1 ? "absolute-majority" : "simple-majority",
    explanation: round === 1
      ? (passed ? "La candidatura alcanza la mayoría absoluta." : "No alcanza la mayoría absoluta exigida en primera votación.")
      : (passed ? "Los votos afirmativos superan a los negativos." : "Los votos afirmativos no superan a los negativos."),
  };
}
