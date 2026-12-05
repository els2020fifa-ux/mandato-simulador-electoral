import type { Issue, Party, Policies, Region, ScenarioId } from "./types";

export const ISSUES: { id: Issue; label: string; left: string; right: string }[] = [
  { id: "economia", label: "Economía", left: "Más gasto público", right: "Menos impuestos" },
  { id: "sanidad", label: "Sanidad", left: "100% pública", right: "Colaboración privada" },
  { id: "educacion", label: "Educación", left: "Pública y laica", right: "Libertad de centro" },
  { id: "seguridad", label: "Seguridad", left: "Prevención social", right: "Mano firme" },
  { id: "vivienda", label: "Vivienda", left: "Control de alquileres", right: "Liberalizar suelo" },
  { id: "clima", label: "Clima", left: "Transición rápida", right: "Transición gradual" },
];

export const PARTY_COLORS = ["#8b5cf6", "#14b8a6", "#f59e0b", "#ec4899", "#22c55e", "#ef4444", "#3b82f6", "#f97316"];

export function ideologyLabel(v: number): string {
  if (v <= -6) return "Izquierda";
  if (v <= -2) return "Centroizquierda";
  if (v < 2) return "Centro";
  if (v < 6) return "Centroderecha";
  return "Derecha";
}

const r = (
  id: string, name: string, seats: number, lean: number, priority: Issue,
  x: number, y: number, w: number, h: number,
): Region => ({ id, name, seats, voters: Math.round(seats * 0.105 * 100) / 100, lean, priority, x, y, w, h });

export const SCENARIOS: Record<ScenarioId, { name: string; country: string; desc: string; cols: number; rows: number; regions: Region[]; rivals: Omit<Party, "isPlayer">[] }> = {
  espana: {
    name: "España (simulada)",
    country: "España",
    desc: "17 regiones esquemáticas y 350 escaños de prueba. Modelo simplificado: no reproduce las 52 circunscripciones provinciales ni las reglas oficiales de cada elección.",
    cols: 10,
    rows: 8,
    regions: [
      r("gal", "Galicia", 23, 2, "sanidad", 0, 0, 2, 2),
      r("ast", "Asturias", 7, -3, "economia", 2, 0, 2, 1),
      r("can", "Cantabria", 5, 1, "economia", 4, 0, 1, 1),
      r("pva", "País Vasco", 18, -2, "economia", 5, 0, 1, 1),
      r("nav", "Navarra", 5, 0, "educacion", 6, 0, 1, 2),
      r("ara", "Aragón", 13, 1, "economia", 7, 0, 1, 3),
      r("cat", "Cataluña", 48, -3, "vivienda", 8, 0, 2, 2),
      r("cyl", "Castilla y León", 31, 4, "sanidad", 2, 1, 4, 2),
      r("rio", "La Rioja", 4, 3, "economia", 6, 2, 1, 1),
      r("ext", "Extremadura", 10, -1, "sanidad", 1, 3, 2, 2),
      r("mad", "Madrid", 38, 3, "vivienda", 3, 3, 1, 2),
      r("clm", "Castilla-La Mancha", 21, 2, "economia", 4, 3, 3, 2),
      r("val", "Comunidad Valenciana", 33, 1, "vivienda", 7, 3, 1, 3),
      r("bal", "Baleares", 8, 1, "vivienda", 9, 3, 1, 1),
      r("mur", "Murcia", 10, 5, "seguridad", 6, 5, 1, 1),
      r("and", "Andalucía", 61, -1, "educacion", 1, 5, 5, 2),
      r("cnr", "Canarias", 15, 0, "clima", 0, 7, 2, 1),
    ],
    rivals: [
      { id: "ap", name: "Alianza Progresista", abbr: "AP", color: "#e5484d", ideology: -5, ai: "equilibrada", homeRegions: [],
        policies: { economia: -1, sanidad: -2, educacion: -1, seguridad: 0, vivienda: -1, clima: -1 },
        leader: { name: "Elena Robles", carisma: 7, debate: 6, gestion: 7 } },
      { id: "plu", name: "Partido Liberal Unido", abbr: "PLU", color: "#3e7bfa", ideology: 5, ai: "equilibrada", homeRegions: [],
        policies: { economia: 2, sanidad: 1, educacion: 1, seguridad: 1, vivienda: 1, clima: 0 },
        leader: { name: "Javier Montero", carisma: 6, debate: 7, gestion: 6 } },
      { id: "vec", name: "Verdes en Común", abbr: "VEC", color: "#30a46c", ideology: -8, ai: "agresiva", homeRegions: [],
        policies: { economia: -2, sanidad: -2, educacion: -2, seguridad: -1, vivienda: -2, clima: -2 },
        leader: { name: "Nuria Calvo", carisma: 8, debate: 6, gestion: 4 } },
      { id: "mp", name: "Movimiento Patria", abbr: "MP", color: "#5b6b2e", ideology: 8, ai: "agresiva", homeRegions: [],
        policies: { economia: 1, sanidad: 1, educacion: 2, seguridad: 2, vivienda: 1, clima: 2 },
        leader: { name: "Ramón Ibarra", carisma: 7, debate: 5, gestion: 4 } },
      { id: "bt", name: "Bloque Territorial", abbr: "BT", color: "#e2b714", ideology: -1, ai: "regional", homeRegions: ["cat", "pva", "nav", "gal", "cnr"],
        policies: { economia: 0, sanidad: -1, educacion: -1, seguridad: 0, vivienda: 0, clima: -1 },
        leader: { name: "Marta Ferrer", carisma: 6, debate: 7, gestion: 8 } },
    ],
  },
  valdoria: {
    name: "República de Valdoria",
    country: "Valdoria",
    desc: "País ficticio con 10 regiones y 200 escaños.",
    cols: 6,
    rows: 5,
    regions: [
      r("nor", "Nordmar", 18, 4, "seguridad", 0, 0, 2, 1),
      r("alt", "Altavista", 14, 2, "clima", 2, 0, 2, 1),
      r("pue", "Puertoclaro", 26, -3, "vivienda", 4, 0, 2, 2),
      r("ser", "Sierra Gris", 12, 5, "economia", 0, 1, 1, 2),
      r("cap", "Distrito Capital", 34, -1, "vivienda", 1, 1, 2, 2),
      r("val", "Valle Dorado", 20, 3, "economia", 3, 1, 1, 2),
      r("rib", "Ribera", 16, -4, "sanidad", 4, 2, 2, 1),
      r("lla", "Llanura Sur", 22, 1, "educacion", 0, 3, 3, 1),
      r("cos", "Costa Azur", 24, -2, "clima", 3, 3, 3, 1),
      r("isl", "Islas Brisa", 14, 0, "sanidad", 2, 4, 2, 1),
    ],
    rivals: [
      { id: "fpo", name: "Frente Popular Obrero", abbr: "FPO", color: "#e5484d", ideology: -6, ai: "agresiva", homeRegions: [],
        policies: { economia: -2, sanidad: -2, educacion: -1, seguridad: 0, vivienda: -2, clima: -1 },
        leader: { name: "Tomás Varga", carisma: 7, debate: 6, gestion: 5 } },
      { id: "uc", name: "Unión Conservadora", abbr: "UC", color: "#3e7bfa", ideology: 6, ai: "equilibrada", homeRegions: [],
        policies: { economia: 2, sanidad: 1, educacion: 2, seguridad: 2, vivienda: 1, clima: 1 },
        leader: { name: "Clara Weiss", carisma: 6, debate: 8, gestion: 7 } },
      { id: "ev", name: "Ecología Viva", abbr: "EV", color: "#30a46c", ideology: -3, ai: "equilibrada", homeRegions: [],
        policies: { economia: -1, sanidad: -1, educacion: -1, seguridad: -1, vivienda: -1, clima: -2 },
        leader: { name: "Iris Moreau", carisma: 8, debate: 5, gestion: 5 } },
      { id: "pn", name: "Partido del Norte", abbr: "PN", color: "#e2b714", ideology: 3, ai: "regional", homeRegions: ["nor", "alt", "ser"],
        policies: { economia: 1, sanidad: 0, educacion: 0, seguridad: 1, vivienda: 0, clima: 0 },
        leader: { name: "Erik Dahl", carisma: 5, debate: 6, gestion: 8 } },
    ],
  },
};

export const DEFAULT_POLICIES: Policies = { economia: 0, sanidad: 0, educacion: 0, seguridad: 0, vivienda: 0, clima: 0 };

export const DEMO_PARTY = {
  name: "Nuevo Rumbo",
  abbr: "NR",
  color: "#8b5cf6",
  ideology: 0,
  policies: { economia: 0, sanidad: -1, educacion: 0, seguridad: 1, vivienda: -1, clima: -1 } as Policies,
  leader: { name: "Lucía Andrade", carisma: 7, debate: 7, gestion: 6 },
};