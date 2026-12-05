import { describe, expect, it } from "vitest";
import {
  canFormGovernment,
  createGovernmentProposal,
  getGovernmentSupportSeats,
  submitGovernmentInvestiture,
} from "./government";
import type { ParliamentaryGroup } from "./parliament";

const groups: ParliamentaryGroup[] = [
  { id: "A", name: "Grupo A", seats: 150 },
  { id: "B", name: "Grupo B", seats: 100 },
  { id: "C", name: "Grupo C", seats: 60 },
  { id: "D", name: "Grupo D", seats: 40 },
];

function proposal() {
  return createGovernmentProposal({
    id: "gov-1", territoryId: "ES", chamberName: "Congreso",
    candidateName: "Candidata A", supportingGroupIds: ["A", "B"],
    cabinet: [
      { id: "pm", name: "Candidata A", role: "Presidencia", groupId: "A" },
      { id: "finance", name: "Ministro B", role: "Hacienda", groupId: "B" },
    ],
  });
}

describe("Formación de gobiernos", () => {
  it("crea una propuesta en negociación y calcula los escaños de apoyo", () => {
    const government = proposal();
    expect(government.status).toBe("negotiating");
    expect(getGovernmentSupportSeats(government, groups)).toBe(250);
    expect(canFormGovernment(government, groups)).toBe(true);
  });

  it("constituye el gobierno cuando supera la primera investidura", () => {
    const result = submitGovernmentInvestiture(proposal(), groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "B", vote: "yes" },
      { groupId: "C", vote: "no" },
      { groupId: "D", vote: "no" },
    ], 1);
    expect(result.status).toBe("invested");
    expect(result.investitureRounds[0].yes).toBe(250);
    expect(result.investedAt).toBeTruthy();
  });

  it("mantiene la negociación tras fallar la primera votación", () => {
    const result = submitGovernmentInvestiture(proposal(), groups, [
      { groupId: "A", vote: "yes" },
      { groupId: "B", vote: "abstain" },
      { groupId: "C", vote: "no" },
      { groupId: "D", vote: "no" },
    ], 1);
    expect(result.status).toBe("negotiating");
  });

  it("rechaza la propuesta tras fallar la segunda votación", () => {
    const result = submitGovernmentInvestiture(proposal(), groups, [
      { groupId: "A", vote: "no" },
      { groupId: "B", vote: "abstain" },
      { groupId: "C", vote: "yes" },
      { groupId: "D", vote: "yes" },
    ], 2);
    expect(result.status).toBe("rejected");
  });

  it("valida carteras duplicadas y evita volver a votar un gobierno ya investido", () => {
    expect(() => createGovernmentProposal({
      id: "x", territoryId: "ES", chamberName: "Congreso", candidateName: "X",
      supportingGroupIds: ["A"],
      cabinet: [
        { id: "1", name: "Uno", role: "Interior" },
        { id: "2", name: "Dos", role: "interior" },
      ],
    })).toThrow();
    const invested = submitGovernmentInvestiture(proposal(), groups, [
      { groupId: "A", vote: "yes" }, { groupId: "B", vote: "yes" },
    ], 1);
    expect(() => submitGovernmentInvestiture(invested, groups, [], 2)).toThrow();
  });
});
