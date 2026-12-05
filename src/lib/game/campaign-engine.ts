export type CampaignActivityType = "debate" | "rally" | "launch" | "visit" | "sectorial";

export interface CampaignActivity {
  id: string;
  type: CampaignActivityType;
  title: string;
  date: string;
  territory: string;
  participants: string;
  quality: number;
  cost: number;
  status: "scheduled" | "completed";
  popularityImpact: number;
  description: string;
}

export const CAMPAIGN_ACTIVITY_CATALOG: Record<CampaignActivityType, { label: string; cost: number; baseImpact: number; description: string }> = {
  debate: { label: "Debate electoral", cost: 3, baseImpact: 0, description: "Debate entre candidaturas sobre los principales asuntos de campaña." },
  rally: { label: "Mitin", cost: 4, baseImpact: 2, description: "Acto público para movilizar simpatizantes y presentar propuestas." },
  launch: { label: "Presentación de candidatura", cost: 5, baseImpact: 3, description: "Presentación oficial de la candidatura y del equipo electoral." },
  visit: { label: "Visita territorial", cost: 2, baseImpact: 1, description: "Recorrido por municipios, barrios o zonas relevantes." },
  sectorial: { label: "Encuentro sectorial", cost: 2, baseImpact: 1, description: "Reunión con colectivos y sectores sociales." },
};

export function scheduleCampaignActivity(
  activities: CampaignActivity[],
  input: Omit<CampaignActivity, "id" | "status" | "cost" | "popularityImpact" | "description">,
  currentDate: string,
  electionDate: string,
  treasury: number,
  id = `campaign-${Date.now().toString(36)}`,
): { activities: CampaignActivity[]; treasury: number } {
  const definition = CAMPAIGN_ACTIVITY_CATALOG[input.type];
  if (!input.title.trim() || !input.territory.trim()) throw new Error("Indica un título y un territorio para el acto.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date < currentDate || input.date > electionDate) {
    throw new Error("La fecha debe estar entre hoy y la próxima cita electoral.");
  }
  if (!Number.isInteger(input.quality) || input.quality < 1 || input.quality > 5) throw new Error("La valoración prevista debe estar entre 1 y 5.");
  if (treasury < definition.cost) throw new Error("No hay tesorería suficiente para organizar este acto.");
  const activity: CampaignActivity = {
    ...input,
    id,
    title: input.title.trim(),
    territory: input.territory.trim(),
    status: "scheduled",
    cost: definition.cost,
    popularityImpact: Math.round(definition.baseImpact + (input.quality - 3) * (input.type === "debate" ? 1.5 : 1)),
    description: definition.description,
  };
  return { activities: [...activities, activity], treasury: treasury - definition.cost };
}

export function resolveCampaignActivities(activities: CampaignActivity[], date: string): {
  activities: CampaignActivity[];
  popularityImpact: number;
  completed: CampaignActivity[];
} {
  const completed = activities.filter((activity) => activity.status === "scheduled" && activity.date <= date);
  const completedIds = new Set(completed.map((activity) => activity.id));
  return {
    activities: activities.map((activity) => completedIds.has(activity.id) ? { ...activity, status: "completed" } : activity),
    popularityImpact: completed.reduce((total, activity) => total + activity.popularityImpact, 0),
    completed,
  };
}
