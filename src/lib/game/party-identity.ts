/**
 * Registro central de logotipos para identidades políticas.
 *
 * Solo se asignan recursos gráficos conocidos. Las formaciones sin una
 * referencia incorporada usan un monograma con sus siglas; nunca se inventa
 * un logotipo oficial.
 */
const LOGO_FILES_BY_ID: Record<string, string> = {
  pp: "Logo del PP (2022).svg",
  psoe: "Logotipo del PSOE.svg",
  vox: "VOX logo.svg",
  sumar: "Sumar icon.svg",
  podemos: "Logo de Podemos (2022).svg",
  erc: "ERC icono 2025.svg",
  junts: "Junts per Catalunya (2020).svg",
  cup: "Logo_CUP_monocolor_2025.svg",
  pnv: "Icono EAJ-PNV 2025.svg",
  "eaj-pnv": "Icono EAJ-PNV 2025.svg",
  "eh-bildu": "Icono de EH Bildu (2023).svg",
  bng: "BNG logo.svg",
  cc: "Coalicion Canaria 2017.png",
  upn: "Logo vertical UPN 2017.png",
  compromis: "Compromís (isotip).svg",
  "mas-madrid": "Más Madrid logo.svg",
  "teruel-existe": "Logotipo de Teruel Existe (2022).svg",
  prc: "Imagotipo del PRC (2025).svg",
  "nueva-canarias": "Nueva Canarias.svg",
  "adelante-andalucia": "Adelante Andalucía Logo.svg",
  "por-andalucia": "Isotipo de Por Andalucía.svg",
  "mes-per-mallorca": "Més per Mallorca logo.svg",
  par: "Logo del PAR (2023).svg",
  uyl: "Unión del Pueblo Leonés logo.svg",
  "geroa-bai": "Geroa Bai (current isotype).svg",
  pacma: "Logo PACMA (2013) large.svg",
};

const LOGO_FILES_BY_ACRONYM: Record<string, string> = {
  "PP": LOGO_FILES_BY_ID.pp,
  "PSOE": LOGO_FILES_BY_ID.psoe,
  "VOX": LOGO_FILES_BY_ID.vox,
  "SUMAR": LOGO_FILES_BY_ID.sumar,
  "PODEMOS": LOGO_FILES_BY_ID.podemos,
  "ERC": LOGO_FILES_BY_ID.erc,
  "JXCAT": LOGO_FILES_BY_ID.junts,
  "JUNTS": LOGO_FILES_BY_ID.junts,
  "CUP": LOGO_FILES_BY_ID.cup,
  "EAJ-PNV": LOGO_FILES_BY_ID.pnv,
  "PNV": LOGO_FILES_BY_ID.pnv,
  "EH BILDU": LOGO_FILES_BY_ID["eh-bildu"],
  "BNG": LOGO_FILES_BY_ID.bng,
  "CC": LOGO_FILES_BY_ID.cc,
  "UPN": LOGO_FILES_BY_ID.upn,
  "COMPROMIS": LOGO_FILES_BY_ID.compromis,
  "MM": LOGO_FILES_BY_ID["mas-madrid"],
  "MÉS": LOGO_FILES_BY_ID["mes-per-mallorca"],
  "NC": LOGO_FILES_BY_ID["nueva-canarias"],
  "PRC": LOGO_FILES_BY_ID.prc,
  "PAR": LOGO_FILES_BY_ID.par,
  "UPL": LOGO_FILES_BY_ID.uyl,
  "GBAI": LOGO_FILES_BY_ID["geroa-bai"],
  "PACMA": LOGO_FILES_BY_ID.pacma,
  "ADELANTE ANDALUCIA": LOGO_FILES_BY_ID["adelante-andalucia"],
  "POR ANDALUCIA": LOGO_FILES_BY_ID["por-andalucia"],
  "TERUEL EXISTE": LOGO_FILES_BY_ID["teruel-existe"],
};

function normalizePartyKey(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
}

export function getPartyLogoFile(acronym: string, partyId?: string): string | undefined {
  if (partyId) {
    const direct = LOGO_FILES_BY_ID[partyId] ?? LOGO_FILES_BY_ID[partyId.replace(/^ge2026-/, "")];
    if (direct) return direct;
  }
  return LOGO_FILES_BY_ACRONYM[normalizePartyKey(acronym)];
}

export function getPartyLogoUrl(acronym: string, partyId?: string): string | undefined {
  const file = getPartyLogoFile(acronym, partyId);
  return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}` : undefined;
}

export function hasPartyLogoReference(acronym: string, partyId?: string): boolean {
  return Boolean(getPartyLogoFile(acronym, partyId));
}

export function getPartyLogoCoverage() {
  return {
    mappedPartyIds: Object.keys(LOGO_FILES_BY_ID),
    mappedAcronyms: Object.keys(LOGO_FILES_BY_ACRONYM),
  };
}
