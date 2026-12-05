import { describe, expect, it } from "vitest";
import {
  POLICY_CATALOG,
  completeDuePolicies,
  enactPolicy,
  getPolicyById,
  type EnactedPolicy,
  type PolicyIndicators,
} from "./policy-engine";

const indicators: PolicyIndicators = {
  economy: 50, treasury: 50, popularity: 50, stability: 50,
};

describe("Motor de decisiones políticas", () => {
  it("ofrece un catálogo de políticas por áreas públicas", () => {
    expect(POLICY_CATALOG.length).toBeGreaterThanOrEqual(10);
    expect(getPolicyById("health-plan")?.area).toBe("health");
    expect(getPolicyById("housing-plan")?.area).toBe("housing");
  });

  it("descuenta el coste y aplica efectos explícitos", () => {
    const result = enactPolicy("health-plan", indicators, "2026-01-01");
    expect(result.indicators.treasury).toBe(35);
    expect(result.indicators.popularity).toBe(55);
    expect(result.policy.status).toBe("active");
    expect(result.policy.completesAt).toBe("2027-01-01");
  });

  it("impide aprobar una política sin presupuesto suficiente", () => {
    expect(() => enactPolicy("housing-plan", { ...indicators, treasury: 4 }, "2026-01-01")).toThrow();
  });

  it("impide duplicar una política que sigue activa", () => {
    const first = enactPolicy("health-plan", indicators, "2026-01-01");
    expect(() => enactPolicy("health-plan", first.indicators, "2026-02-01", [first.policy])).toThrow();
  });

  it("marca las políticas como completadas al alcanzar su fecha", () => {
    const policy = enactPolicy("health-plan", indicators, "2026-01-01").policy;
    const updated = completeDuePolicies([policy], "2027-01-01");
    expect(updated[0].status).toBe("completed");
  });

  it("mantiene los indicadores dentro del rango 0–100", () => {
    const result = enactPolicy("public-investment", {
      economy: 99, treasury: 99, popularity: 99, stability: 99,
    }, "2026-01-01");
    for (const value of Object.values(result.indicators)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });
});
