import { describe, expect, it } from "vitest";
import { resolveCampaignActivities, resolveDebate, scheduleCampaignActivity } from "./campaign-engine";

describe("campaign engine", () => {
  const input = { type: "debate" as const, title: "Debate a tres", date: "2026-03-01", territory: "Madrid", participants: "Tres candidaturas", quality: 5 };
  const rallyInput = { ...input, type: "rally" as const, title: "Mitin central" };
  it("schedules a debate, charges its cost and records participants", () => {
    const result = scheduleCampaignActivity([], input, "2026-01-01", "2026-04-01", 20, "debate-1");
    expect(result.treasury).toBe(17);
    expect(result.activities[0].participants).toBe("Tres candidaturas");
    expect(result.activities[0].status).toBe("scheduled");
  });
  it("rejects acts outside the campaign calendar or without budget", () => {
    expect(() => scheduleCampaignActivity([], { ...input, date: "2026-05-01" }, "2026-01-01", "2026-04-01", 20)).toThrow();
    expect(() => scheduleCampaignActivity([], input, "2026-01-01", "2026-04-01", 2)).toThrow();
  });
  it("keeps debates pending until the player chooses a strategy", () => {
    const scheduled = scheduleCampaignActivity([], input, "2026-01-01", "2026-04-01", 20, "debate-play").activities;
    const due = resolveCampaignActivities(scheduled, "2026-03-01");
    expect(due.completed).toHaveLength(0);
    const played = resolveDebate(due.activities, "debate-play", "proposals");
    expect(played.activities[0].status).toBe("completed");
    expect(played.result.candidateScore).toBe(5);
    expect(played.popularityImpact).toBeGreaterThan(0);
  });
  it("applies impact only when the scheduled date arrives", () => {
    const scheduled = scheduleCampaignActivity([], rallyInput, "2026-01-01", "2026-04-01", 20, "rally-2").activities;
    const early = resolveCampaignActivities(scheduled, "2026-02-01");
    expect(early.completed).toHaveLength(0);
    const due = resolveCampaignActivities(early.activities, "2026-03-01");
    expect(due.completed).toHaveLength(1);
    expect(due.popularityImpact).toBe(4);
    expect(due.activities[0].status).toBe("completed");
  });
});
