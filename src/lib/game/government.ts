/**
 * Formación de gobiernos a partir de una mayoría parlamentaria.
 *
 * No negocia ni reparte ministerios automáticamente: registra una propuesta
 * política explícita y solo constituye el gobierno cuando supera la
 * investidura configurada en el motor parlamentario.
 */
import {
  evaluateInvestiture,
  type GroupInvestitureVote,
  type InvestitureRoundResult,
  type ParliamentaryGroup,
} from "./parliament";

export type GovernmentStatus = "negotiating" | "invested" | "rejected";

export interface CabinetMember {
  id: string;
  name: string;
  role: string;
  groupId?: string;
}

export interface GovernmentProposal {
  id: string;
  territoryId: string;
  chamberName: string;
  candidateName: string;
  supportingGroupIds: string[];
  cabinet: CabinetMember[];
  status: GovernmentStatus;
  investitureRounds: InvestitureRoundResult[];
  createdAt: string;
  investedAt?: string;
}

export interface GovernmentProposalInput {
  id: string;
  territoryId: string;
  chamberName: string;
  candidateName: string;
  supportingGroupIds: string[];
  cabinet: CabinetMember[];
}

export function createGovernmentProposal(input: GovernmentProposalInput): GovernmentProposal {
  if (!input.id.trim() || !input.territoryId.trim() || !input.chamberName.trim()) {
    throw new Error("La propuesta necesita identificador, territorio y cámara.");
  }
  if (!input.candidateName.trim()) throw new Error("Debe designarse una persona candidata a la presidencia.");
  const supporting = [...new Set(input.supportingGroupIds)];
  if (supporting.length !== input.supportingGroupIds.length) {
    throw new Error("No se puede incluir dos veces al mismo grupo en el acuerdo.");
  }
  if (input.cabinet.length === 0) throw new Error("La propuesta debe incluir al menos un cargo de gobierno.");
  const roles = new Set<string>();
  const members = new Set<string>();
  for (const member of input.cabinet) {
    if (!member.id.trim() || !member.name.trim() || !member.role.trim()) {
      throw new Error("Cada integrante del gobierno necesita nombre, identificador y cartera.");
    }
    if (roles.has(member.role.toLocaleLowerCase())) throw new Error(`Cartera duplicada: ${member.role}`);
    if (members.has(member.id)) throw new Error(`Integrante duplicado: ${member.name}`);
    roles.add(member.role.toLocaleLowerCase());
    members.add(member.id);
  }
  return {
    ...input,
    supportingGroupIds: supporting,
    cabinet: input.cabinet.map((member) => ({ ...member })),
    status: "negotiating",
    investitureRounds: [],
    createdAt: new Date().toISOString(),
  };
}

export function submitGovernmentInvestiture(
  proposal: GovernmentProposal,
  groups: ParliamentaryGroup[],
  votes: GroupInvestitureVote[],
  round: 1 | 2,
): GovernmentProposal {
  if (proposal.status !== "negotiating") {
    throw new Error("Esta propuesta ya no está en fase de investidura.");
  }
  const groupIds = new Set(groups.map((group) => group.id));
  for (const groupId of proposal.supportingGroupIds) {
    if (!groupIds.has(groupId)) throw new Error(`El grupo del acuerdo no existe en la cámara: ${groupId}`);
  }
  const result = evaluateInvestiture(groups, votes, round);
  const rounds = [...proposal.investitureRounds, result];
  return {
    ...proposal,
    investitureRounds: rounds,
    status: result.passed ? "invested" : (round === 2 ? "rejected" : "negotiating"),
    investedAt: result.passed ? new Date().toISOString() : undefined,
  };
}

export function getGovernmentSupportSeats(
  proposal: GovernmentProposal,
  groups: ParliamentaryGroup[],
): number {
  const support = new Set(proposal.supportingGroupIds);
  return groups
    .filter((group) => support.has(group.id))
    .reduce((sum, group) => sum + group.seats, 0);
}

export function canFormGovernment(
  proposal: GovernmentProposal,
  groups: ParliamentaryGroup[],
): boolean {
  const groupIds = new Set(groups.map((group) => group.id));
  return proposal.supportingGroupIds.length > 0 &&
    proposal.supportingGroupIds.every((id) => groupIds.has(id)) &&
    getGovernmentSupportSeats(proposal, groups) > 0;
}
