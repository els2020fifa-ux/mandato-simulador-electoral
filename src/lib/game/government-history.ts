export type GovernmentStatus = "investido" | "en-funciones" | "cambio-durante-legislatura" | "constituyente";

export interface GovernmentMilestone {
  date: string;
  president: string;
  party: string;
  mechanism: string;
}

export interface GovernmentAfterElection {
  electionDate: string;
  legislature: string;
  president: string;
  party: string;
  coalition?: string[];
  status: GovernmentStatus;
  summary: string;
  laterChanges?: GovernmentMilestone[];
  sourceUrls: string[];
}

/**
 * Political executive formed after each general election.
 * The election result and the government are deliberately separate:
 * a winning party does not automatically govern.
 */
export const GOVERNMENTS_AFTER_GENERAL_ELECTIONS: GovernmentAfterElection[] = [
  {
    electionDate: "1977-06-15",
    legislature: "Legislatura Constituyente",
    president: "Adolfo Suárez",
    party: "UCD",
    status: "constituyente",
    summary: "Gobierno de UCD durante la etapa constituyente; la investidura parlamentaria constitucional comenzó tras las elecciones de 1979.",
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx"],
  },
  {
    electionDate: "1979-03-01",
    legislature: "I Legislatura",
    president: "Adolfo Suárez",
    party: "UCD",
    status: "cambio-durante-legislatura",
    summary: "UCD mantuvo el Gobierno; Leopoldo Calvo-Sotelo sustituyó a Suárez en febrero de 1981.",
    laterChanges: [{ date: "1981-02-25", president: "Leopoldo Calvo-Sotelo", party: "UCD", mechanism: "Investidura del Congreso" }],
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx", "https://www.congreso.es/es/cem/sesiones-de-investidura"],
  },
  {
    electionDate: "1982-10-28",
    legislature: "II Legislatura",
    president: "Felipe González",
    party: "PSOE",
    status: "investido",
    summary: "Primer Gobierno de Felipe González.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx", "https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx"],
  },
  {
    electionDate: "1986-06-22",
    legislature: "III Legislatura",
    president: "Felipe González",
    party: "PSOE",
    status: "investido",
    summary: "Segundo mandato de Felipe González.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "1989-10-29",
    legislature: "IV Legislatura",
    president: "Felipe González",
    party: "PSOE",
    status: "investido",
    summary: "Tercer mandato de Felipe González.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "1993-06-06",
    legislature: "V Legislatura",
    president: "Felipe González",
    party: "PSOE",
    status: "investido",
    summary: "Cuarto mandato de Felipe González.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "1996-03-03",
    legislature: "VI Legislatura",
    president: "José María Aznar",
    party: "PP",
    status: "investido",
    summary: "Primer Gobierno de José María Aznar.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2000-03-12",
    legislature: "VII Legislatura",
    president: "José María Aznar",
    party: "PP",
    status: "investido",
    summary: "Segundo Gobierno de José María Aznar.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2004-03-14",
    legislature: "VIII Legislatura",
    president: "José Luis Rodríguez Zapatero",
    party: "PSOE",
    status: "investido",
    summary: "Primer Gobierno de José Luis Rodríguez Zapatero.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2008-03-09",
    legislature: "IX Legislatura",
    president: "José Luis Rodríguez Zapatero",
    party: "PSOE",
    status: "investido",
    summary: "Segundo Gobierno de José Luis Rodríguez Zapatero.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2011-11-20",
    legislature: "X Legislatura",
    president: "Mariano Rajoy",
    party: "PP",
    status: "investido",
    summary: "Gobierno del PP presidido por Mariano Rajoy.",
    sourceUrls: ["https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2015-12-20",
    legislature: "XI Legislatura",
    president: "Mariano Rajoy",
    party: "PP",
    status: "en-funciones",
    summary: "No se alcanzó un acuerdo de investidura; Rajoy y el Gobierno anterior permanecieron en funciones.",
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx", "https://www.congreso.es/es/cem/sesiones-de-investidura"],
  },
  {
    electionDate: "2016-06-26",
    legislature: "XII Legislatura",
    president: "Mariano Rajoy",
    party: "PP",
    status: "cambio-durante-legislatura",
    summary: "Gobierno del PP hasta la moción de censura de junio de 2018.",
    laterChanges: [{ date: "2018-06-01", president: "Pedro Sánchez", party: "PSOE", mechanism: "Moción de censura aprobada" }],
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx", "https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
  {
    electionDate: "2019-04-28",
    legislature: "XIII Legislatura",
    president: "Pedro Sánchez",
    party: "PSOE",
    status: "en-funciones",
    summary: "No prosperó la investidura y el Gobierno permaneció en funciones hasta la repetición electoral.",
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx", "https://www.congreso.es/es/cem/sesiones-de-investidura"],
  },
  {
    electionDate: "2019-11-10",
    legislature: "XIV Legislatura",
    president: "Pedro Sánchez",
    party: "PSOE",
    coalition: ["PSOE", "Unidas Podemos"],
    status: "investido",
    summary: "Primer Gobierno de coalición estatal de la etapa democrática reciente, PSOE y Unidas Podemos.",
    sourceUrls: ["https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx", "https://www.congreso.es/es/cem/sesiones-de-investidura"],
  },
  {
    electionDate: "2023-07-23",
    legislature: "XV Legislatura",
    president: "Pedro Sánchez",
    party: "PSOE",
    coalition: ["PSOE", "Sumar"],
    status: "investido",
    summary: "Investidura de Pedro Sánchez en noviembre de 2023; Gobierno de coalición PSOE-Sumar.",
    sourceUrls: ["https://www.congreso.es/es/cem/histxvleg", "https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx"],
  },
];

export function getGovernmentAfterElection(electionDate: string): GovernmentAfterElection | undefined {
  return GOVERNMENTS_AFTER_GENERAL_ELECTIONS.find((government) => government.electionDate === electionDate);
}
