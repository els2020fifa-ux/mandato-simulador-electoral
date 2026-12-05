/**
 * Catálogo territorial de España para el simulador.
 *
 * Contiene divisiones administrativas y nombres de capitales, no población,
 * escaños ni reglas electorales. Esos datos deben modelarse por convocatoria
 * y verificarse con fuentes oficiales antes de calcular resultados.
 */

export type CommunityId =
  | "AN" | "AR" | "AS" | "IB" | "CN" | "CB" | "CM" | "CL" | "CT"
  | "VC" | "EX" | "GA" | "MD" | "MC" | "NC" | "PV" | "RI";

export interface Province {
  id: string;
  name: string;
  capital: string;
  communityId: CommunityId;
}

export interface AutonomousCommunity {
  id: CommunityId;
  name: string;
  capital: string;
  capitalNote?: string;
  provinceIds: string[];
}

export interface AutonomousCity {
  id: "CE" | "ML";
  name: string;
  capital: string;
  kind: "autonomous-city";
}

export const AUTONOMOUS_COMMUNITIES: AutonomousCommunity[] = [
  { id: "AN", name: "Andalucía", capital: "Sevilla", provinceIds: ["almeria", "cadiz", "cordoba", "granada", "huelva", "jaen", "malaga", "sevilla"] },
  { id: "AR", name: "Aragón", capital: "Zaragoza", provinceIds: ["huesca", "teruel", "zaragoza"] },
  { id: "AS", name: "Principado de Asturias", capital: "Oviedo", provinceIds: ["asturias"] },
  { id: "IB", name: "Illes Balears", capital: "Palma", provinceIds: ["illes-balears"] },
  { id: "CN", name: "Canarias", capital: "Las Palmas de Gran Canaria y Santa Cruz de Tenerife", capitalNote: "Capitalidad compartida", provinceIds: ["las-palmas", "santa-cruz-tenerife"] },
  { id: "CB", name: "Cantabria", capital: "Santander", provinceIds: ["cantabria"] },
  { id: "CM", name: "Castilla-La Mancha", capital: "Toledo", provinceIds: ["albacete", "ciudad-real", "cuenca", "guadalajara", "toledo"] },
  { id: "CL", name: "Castilla y León", capital: "Valladolid", provinceIds: ["avila", "burgos", "leon", "palencia", "salamanca", "segovia", "soria", "valladolid", "zamora"] },
  { id: "CT", name: "Cataluña", capital: "Barcelona", provinceIds: ["barcelona", "girona", "lleida", "tarragona"] },
  { id: "VC", name: "Comunitat Valenciana", capital: "València", provinceIds: ["alicante", "castellon", "valencia"] },
  { id: "EX", name: "Extremadura", capital: "Mérida", provinceIds: ["badajoz", "caceres"] },
  { id: "GA", name: "Galicia", capital: "Santiago de Compostela", provinceIds: ["a-coruna", "lugo", "ourense", "pontevedra"] },
  { id: "MD", name: "Comunidad de Madrid", capital: "Madrid", provinceIds: ["madrid"] },
  { id: "MC", name: "Región de Murcia", capital: "Murcia", provinceIds: ["murcia"] },
  { id: "NC", name: "Comunidad Foral de Navarra", capital: "Pamplona / Iruña", provinceIds: ["navarra"] },
  { id: "PV", name: "País Vasco", capital: "Vitoria-Gasteiz", provinceIds: ["araba", "bizkaia", "gipuzkoa"] },
  { id: "RI", name: "La Rioja", capital: "Logroño", provinceIds: ["la-rioja"] },
];

export const PROVINCES: Province[] = [
  { id: "almeria", name: "Almería", capital: "Almería", communityId: "AN" },
  { id: "cadiz", name: "Cádiz", capital: "Cádiz", communityId: "AN" },
  { id: "cordoba", name: "Córdoba", capital: "Córdoba", communityId: "AN" },
  { id: "granada", name: "Granada", capital: "Granada", communityId: "AN" },
  { id: "huelva", name: "Huelva", capital: "Huelva", communityId: "AN" },
  { id: "jaen", name: "Jaén", capital: "Jaén", communityId: "AN" },
  { id: "malaga", name: "Málaga", capital: "Málaga", communityId: "AN" },
  { id: "sevilla", name: "Sevilla", capital: "Sevilla", communityId: "AN" },
  { id: "huesca", name: "Huesca", capital: "Huesca", communityId: "AR" },
  { id: "teruel", name: "Teruel", capital: "Teruel", communityId: "AR" },
  { id: "zaragoza", name: "Zaragoza", capital: "Zaragoza", communityId: "AR" },
  { id: "asturias", name: "Asturias", capital: "Oviedo", communityId: "AS" },
  { id: "illes-balears", name: "Illes Balears", capital: "Palma", communityId: "IB" },
  { id: "las-palmas", name: "Las Palmas", capital: "Las Palmas de Gran Canaria", communityId: "CN" },
  { id: "santa-cruz-tenerife", name: "Santa Cruz de Tenerife", capital: "Santa Cruz de Tenerife", communityId: "CN" },
  { id: "cantabria", name: "Cantabria", capital: "Santander", communityId: "CB" },
  { id: "albacete", name: "Albacete", capital: "Albacete", communityId: "CM" },
  { id: "ciudad-real", name: "Ciudad Real", capital: "Ciudad Real", communityId: "CM" },
  { id: "cuenca", name: "Cuenca", capital: "Cuenca", communityId: "CM" },
  { id: "guadalajara", name: "Guadalajara", capital: "Guadalajara", communityId: "CM" },
  { id: "toledo", name: "Toledo", capital: "Toledo", communityId: "CM" },
  { id: "avila", name: "Ávila", capital: "Ávila", communityId: "CL" },
  { id: "burgos", name: "Burgos", capital: "Burgos", communityId: "CL" },
  { id: "leon", name: "León", capital: "León", communityId: "CL" },
  { id: "palencia", name: "Palencia", capital: "Palencia", communityId: "CL" },
  { id: "salamanca", name: "Salamanca", capital: "Salamanca", communityId: "CL" },
  { id: "segovia", name: "Segovia", capital: "Segovia", communityId: "CL" },
  { id: "soria", name: "Soria", capital: "Soria", communityId: "CL" },
  { id: "valladolid", name: "Valladolid", capital: "Valladolid", communityId: "CL" },
  { id: "zamora", name: "Zamora", capital: "Zamora", communityId: "CL" },
  { id: "barcelona", name: "Barcelona", capital: "Barcelona", communityId: "CT" },
  { id: "girona", name: "Girona", capital: "Girona", communityId: "CT" },
  { id: "lleida", name: "Lleida", capital: "Lleida", communityId: "CT" },
  { id: "tarragona", name: "Tarragona", capital: "Tarragona", communityId: "CT" },
  { id: "alicante", name: "Alicante / Alacant", capital: "Alicante", communityId: "VC" },
  { id: "castellon", name: "Castellón / Castelló", capital: "Castellón de la Plana", communityId: "VC" },
  { id: "valencia", name: "Valencia / València", capital: "València", communityId: "VC" },
  { id: "badajoz", name: "Badajoz", capital: "Badajoz", communityId: "EX" },
  { id: "caceres", name: "Cáceres", capital: "Cáceres", communityId: "EX" },
  { id: "a-coruna", name: "A Coruña", capital: "A Coruña", communityId: "GA" },
  { id: "lugo", name: "Lugo", capital: "Lugo", communityId: "GA" },
  { id: "ourense", name: "Ourense", capital: "Ourense", communityId: "GA" },
  { id: "pontevedra", name: "Pontevedra", capital: "Pontevedra", communityId: "GA" },
  { id: "madrid", name: "Madrid", capital: "Madrid", communityId: "MD" },
  { id: "murcia", name: "Murcia", capital: "Murcia", communityId: "MC" },
  { id: "navarra", name: "Navarra", capital: "Pamplona / Iruña", communityId: "NC" },
  { id: "araba", name: "Araba / Álava", capital: "Vitoria-Gasteiz", communityId: "PV" },
  { id: "bizkaia", name: "Bizkaia", capital: "Bilbao", communityId: "PV" },
  { id: "gipuzkoa", name: "Gipuzkoa", capital: "Donostia / San Sebastián", communityId: "PV" },
  { id: "la-rioja", name: "La Rioja", capital: "Logroño", communityId: "RI" },
];

export const AUTONOMOUS_CITIES: AutonomousCity[] = [
  { id: "CE", name: "Ceuta", capital: "Ceuta", kind: "autonomous-city" },
  { id: "ML", name: "Melilla", capital: "Melilla", kind: "autonomous-city" },
];

/** Circunscripciones provinciales y ciudades autónomas; no incluye reparto de escaños. */
export const GENERAL_ELECTION_DISTRICTS = [
  ...PROVINCES.map((province) => ({
    id: province.id,
    name: province.name,
    kind: "province" as const,
    communityId: province.communityId,
  })),
  ...AUTONOMOUS_CITIES.map((city) => ({
    id: city.id.toLowerCase(),
    name: city.name,
    kind: "autonomous-city" as const,
    communityId: null,
  })),
];

export const PROVINCIAL_CAPITALS = [
  ...PROVINCES.map((province) => ({
    id: province.id,
    name: province.capital,
    provinceName: province.name,
    communityId: province.communityId,
  })),
  ...AUTONOMOUS_CITIES.map((city) => ({
    id: city.id.toLowerCase(),
    name: city.capital,
    provinceName: city.name,
    communityId: null,
  })),
];


/**
 * Circunscripciones específicas del Senado (60).
 * Las tres provincias insulares se desglosan en islas; Formentera tiene
 * circunscripción propia en esta convocatoria.
 */
export interface SenateCircumscription {
  id: string;
  name: string;
  provinceId: string;
  kind: "province" | "island" | "autonomous-city";
}

const MAINLAND_PROVINCES = PROVINCES.filter(
  (province) => !["illes-balears", "las-palmas", "santa-cruz-tenerife"].includes(province.id),
);

export const SENATE_CIRCUMSCRIPTIONS: SenateCircumscription[] = [
  ...MAINLAND_PROVINCES.map((province) => ({
    id: province.id,
    name: province.name,
    provinceId: province.id,
    kind: "province" as const,
  })),
  { id: "mallorca", name: "Mallorca", provinceId: "illes-balears", kind: "island" },
  { id: "menorca", name: "Menorca", provinceId: "illes-balears", kind: "island" },
  { id: "ibiza", name: "Ibiza", provinceId: "illes-balears", kind: "island" },
  { id: "formentera", name: "Formentera", provinceId: "illes-balears", kind: "island" },
  { id: "gran-canaria", name: "Gran Canaria", provinceId: "las-palmas", kind: "island" },
  { id: "lanzarote", name: "Lanzarote", provinceId: "las-palmas", kind: "island" },
  { id: "fuerteventura", name: "Fuerteventura", provinceId: "las-palmas", kind: "island" },
  { id: "tenerife", name: "Tenerife", provinceId: "santa-cruz-tenerife", kind: "island" },
  { id: "la-palma", name: "La Palma", provinceId: "santa-cruz-tenerife", kind: "island" },
  { id: "la-gomera", name: "La Gomera", provinceId: "santa-cruz-tenerife", kind: "island" },
  { id: "el-hierro", name: "El Hierro", provinceId: "santa-cruz-tenerife", kind: "island" },
  { id: "ce", name: "Ceuta", provinceId: "ce", kind: "autonomous-city" },
  { id: "ml", name: "Melilla", provinceId: "ml", kind: "autonomous-city" },
];

export function getSenateCircumscription(id: string): SenateCircumscription | undefined {
  return SENATE_CIRCUMSCRIPTIONS.find((item) => item.id === id);
}

export function getCommunityForProvince(provinceId: string): AutonomousCommunity | undefined {
  const province = PROVINCES.find((item) => item.id === provinceId);
  return province
    ? AUTONOMOUS_COMMUNITIES.find((community) => community.id === province.communityId)
    : undefined;
}
