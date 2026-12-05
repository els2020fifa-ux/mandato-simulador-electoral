import { describe, expect, it } from "vitest";
import {
  advanceCareerMonth,
  callEarlyElection,
  createCareer,
  getNextElection,
  listUpcomingElections,
  type CareerSetup,
} from "./career-engine";

const setup: CareerSetup = {
  startMode: "create",
  electionType: "general",
  scenario: "current",
  partyName: "Partido Horizonte",
  acronym: "PH",
  leader: "Alex",
  logoDataUrl: "",
  existingParty: "pp",
  territoryId: "madrid",
  chamber: "congress",
  startYear: "2026",
};

describe("career engine", () => {
  it("creates an independent career beginning in 2026 with an initial election", () => {
    const career = createCareer(setup, "test-career");
    expect(career.currentDate).toBe("2026-01-01");
    expect(career.elections).toHaveLength(1);
    expect(getNextElection(career)?.date).toBe("2026-04-01");
    expect(career.name).toBe("Partido Horizonte");
  });

  it("advances one calendar month and updates simulation indicators deterministically", () => {
    const career = createCareer(setup, "stable-seed");
    const first = advanceCareerMonth(career);
    const second = advanceCareerMonth(first);
    expect(first.currentDate).toBe("2026-02-01");
    expect(first.month).toBe(1);
    expect(second.currentDate).toBe("2026-03-01");
    expect(first.popularity).toBe(advanceCareerMonth(career).popularity);
    expect(first.events[0].date).toBe(first.currentDate);
  });

  it("allows an early election to be called 60 days from the current date", () => {
    const career = createCareer(setup, "early-test");
    const called = callEarlyElection(career);
    expect(getNextElection(called)?.status).toBe("called");
    expect(getNextElection(called)?.reason).toBe("early");
    expect(getNextElection(called)?.date).toBe("2026-03-02");
  });

  it("resolves the first election and schedules the next ordinary cycle four years later", () => {
    let career = createCareer(setup, "election-test");
    for (let i = 0; i < 4; i += 1) career = advanceCareerMonth(career);
    expect(career.currentDate).toBe("2026-05-01");
    expect(career.elections.some((item) => item.status === "completed")).toBe(true);
    expect(listUpcomingElections(career)[0].date).toBe("2030-04-01");
    expect(career.events.some((event) => event.title === "Noche electoral")).toBe(true);
  });

  it("calculates a competitive result with turnout and a ranked party table", () => {
    let career = createCareer(setup, "competitive-result");
    for (let i = 0; i < 4; i += 1) career = advanceCareerMonth(career);
    const result = career.elections.find((item) => item.status === "completed")?.result;
    expect(result).toBeDefined();
    expect(result?.turnout).toBeGreaterThanOrEqual(50);
    expect(result?.turnout).toBeLessThanOrEqual(85);
    expect(result?.playerRank).toBeGreaterThanOrEqual(1);
    expect(result?.playerRank).toBeLessThanOrEqual(4);
    expect(result?.partyResults).toHaveLength(4);
    expect(result?.partyResults.reduce((sum, party) => sum + party.voteShare, 0)).toBeCloseTo(100, 0);
    expect(result?.partyResults[0].partyId).toBe(result?.winnerPartyId);
  });

  it("allocates 350 Congress seats across the 52 constituencies for general Congress elections", () => {
    let career = createCareer(setup, "congress-seat-test");
    for (let i = 0; i < 4; i += 1) career = advanceCareerMonth(career);
    const result = career.elections.find((item) => item.status === "completed")?.result;
    expect(result?.districtResults).toHaveLength(52);
    expect(result?.parliamentGroups?.reduce((sum, group) => sum + group.seats, 0)).toBe(350);
    expect(result?.absoluteMajority).toBe(176);
    expect(result?.districtResults?.reduce((sum, district) => sum + district.seats, 0)).toBe(350);
  });

  it("does not apply the Congress allocation model to Senate elections", () => {
    const senateSetup = { ...setup, chamber: "senate" as const };
    let career = createCareer(senateSetup, "senate-no-congress-test");
    for (let i = 0; i < 4; i += 1) career = advanceCareerMonth(career);
    const result = career.elections.find((item) => item.status === "completed")?.result;
    expect(result?.districtResults).toBeUndefined();
    expect(result?.parliamentGroups).toBeUndefined();
  });

  it("keeps all simulated indicators inside the 0–100 range", () => {
    let career = createCareer(setup, "range-test");
    for (let i = 0; i < 80; i += 1) career = advanceCareerMonth(career);
    for (const value of [career.popularity, career.economy, career.treasury, career.governmentStability]) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });
});
