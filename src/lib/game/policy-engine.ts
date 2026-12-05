/**
 * Motor de decisiones públicas.
 *
 * Las políticas tienen efectos explícitos y acotados sobre indicadores
 * abstractos de la partida. No representan previsiones económicas reales.
 * El coste se descuenta de tesorería antes de aplicar los efectos.
 */

export type PolicyArea =
  | "economy" | "taxation" | "health" | "education" | "housing"
  | "employment" | "security" | "environment" | "transport";

export interface PolicyEffects {
  economy: number;
  treasury: number;
  popularity: number;
  stability: number;
}

export interface PolicyDefinition {
  id: string;
  name: string;
  area: PolicyArea;
  description: string;
  cost: number;
  effects: PolicyEffects;
  durationMonths: number;
}

export interface PolicyIndicators {
  economy: number;
  treasury: number;
  popularity: number;
  stability: number;
}

export interface EnactedPolicy {
  id: string;
  policyId: string;
  name: string;
  area: PolicyArea;
  enactedAt: string;
  completesAt: string;
  cost: number;
  effects: PolicyEffects;
  status: "active" | "completed";
}

export interface PolicyDecisionResult {
  indicators: PolicyIndicators;
  policy: EnactedPolicy;
  summary: string;
}

export const POLICY_CATALOG: PolicyDefinition[] = [
  { id: "public-investment", name: "Plan de inversión pública", area: "economy", description: "Aumenta la inversión en infraestructuras y servicios públicos.", cost: 14, effects: { economy: 5, treasury: -3, popularity: 2, stability: 1 }, durationMonths: 12 },
  { id: "tax-cut", name: "Rebaja fiscal", area: "taxation", description: "Reduce determinados impuestos para estimular la actividad.", cost: 5, effects: { economy: 3, treasury: -7, popularity: 3, stability: -1 }, durationMonths: 6 },
  { id: "tax-reform", name: "Reforma progresiva de impuestos", area: "taxation", description: "Reordena la carga fiscal y refuerza la recaudación.", cost: 2, effects: { economy: -1, treasury: 7, popularity: -1, stability: 1 }, durationMonths: 9 },
  { id: "health-plan", name: "Refuerzo de la sanidad pública", area: "health", description: "Amplía recursos, personal y capacidad asistencial.", cost: 12, effects: { economy: 1, treasury: -3, popularity: 5, stability: 2 }, durationMonths: 12 },
  { id: "education-plan", name: "Plan de educación", area: "education", description: "Invierte en centros, formación y recursos educativos.", cost: 10, effects: { economy: 2, treasury: -2, popularity: 4, stability: 1 }, durationMonths: 18 },
  { id: "housing-plan", name: "Programa de vivienda asequible", area: "housing", description: "Impulsa vivienda pública y medidas de acceso al alquiler.", cost: 13, effects: { economy: 2, treasury: -4, popularity: 5, stability: 1 }, durationMonths: 18 },
  { id: "employment-plan", name: "Plan de empleo y formación", area: "employment", description: "Apoya contratación, recualificación y acceso al empleo.", cost: 9, effects: { economy: 4, treasury: -3, popularity: 3, stability: 1 }, durationMonths: 12 },
  { id: "security-plan", name: "Plan de seguridad ciudadana", area: "security", description: "Refuerza prevención, medios y coordinación de seguridad.", cost: 8, effects: { economy: 0, treasury: -2, popularity: 2, stability: 4 }, durationMonths: 9 },
  { id: "green-transition", name: "Transición energética", area: "environment", description: "Acelera eficiencia energética y energías renovables.", cost: 11, effects: { economy: 2, treasury: -3, popularity: 2, stability: 1 }, durationMonths: 18 },
  { id: "transport-plan", name: "Plan de transporte público", area: "transport", description: "Mejora conexiones, frecuencias y movilidad colectiva.", cost: 10, effects: { economy: 3, treasury: -3, popularity: 3, stability: 1 }, durationMonths: 12 },
];

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function assertIndicator(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${label} debe estar entre 0 y 100.`);
  }
}

function addMonths(date: string, months: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  const originalDay = value.getUTCDate();
  value.setUTCDate(1);
  value.setUTCMonth(value.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0)).getUTCDate();
  value.setUTCDate(Math.min(originalDay, lastDay));
  return value.toISOString().slice(0, 10);
}

export function getPolicyById(policyId: string): PolicyDefinition | undefined {
  return POLICY_CATALOG.find((policy) => policy.id === policyId);
}

export function enactPolicy(
  policyId: string,
  indicators: PolicyIndicators,
  enactedAt: string,
  existingPolicies: EnactedPolicy[] = [],
): PolicyDecisionResult {
  for (const [key, value] of Object.entries(indicators)) {
    assertIndicator(value, key);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(enactedAt) || Number.isNaN(new Date(`${enactedAt}T00:00:00.000Z`).getTime())) {
    throw new Error("La fecha de aprobación no es válida.");
  }
  const definition = getPolicyById(policyId);
  if (!definition) throw new Error(`Política desconocida: ${policyId}`);
  if (existingPolicies.some((policy) => policy.policyId === policyId && policy.status === "active")) {
    throw new Error("Esta política ya está activa.");
  }
  if (indicators.treasury < definition.cost) {
    throw new Error("La tesorería no dispone de fondos suficientes para esta medida.");
  }

  const nextIndicators: PolicyIndicators = {
    economy: clamp(indicators.economy + definition.effects.economy),
    treasury: clamp(indicators.treasury - definition.cost + definition.effects.treasury),
    popularity: clamp(indicators.popularity + definition.effects.popularity),
    stability: clamp(indicators.stability + definition.effects.stability),
  };
  const policy: EnactedPolicy = {
    id: `policy-${policyId}-${enactedAt}`,
    policyId,
    name: definition.name,
    area: definition.area,
    enactedAt,
    completesAt: addMonths(enactedAt, definition.durationMonths),
    cost: definition.cost,
    effects: { ...definition.effects },
    status: "active",
  };
  return {
    indicators: nextIndicators,
    policy,
    summary: `${definition.name} aprobada. Coste: ${definition.cost} puntos de tesorería. Finalización prevista: ${policy.completesAt}.`,
  };
}

export function completeDuePolicies(policies: EnactedPolicy[], currentDate: string): EnactedPolicy[] {
  return policies.map((policy) =>
    policy.status === "active" && policy.completesAt <= currentDate
      ? { ...policy, status: "completed" }
      : policy,
  );
}
