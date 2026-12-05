import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AUTONOMOUS_COMMUNITIES, GENERAL_ELECTION_DISTRICTS, PROVINCIAL_CAPITALS } from "../lib/game/spain-data";
import { getCandidaciesForDistrict, getDistrictOptionsForChamber, getPartiesForDistrict, loadGeneralElection2026Data, mapDistrictBetweenChambers, type ElectionChamber, type GeneralElection2026Data } from "../lib/game/election-candidacies";
import { getPartiesForElection, getPartyById } from "../lib/game/party-catalog";
import { PartyLogoEditor, PartyMark, makeDefaultPartyLogo } from "../components/party-logo-editor";
import { PartyIdentityCard } from "../components/party-identity-card";
import { createCareer } from "../lib/game/career-engine";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Landmark,
  Map,
  Building2,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type StartMode = "create" | "existing";
type ElectionType = "municipal" | "regional" | "general";
type Scenario = "current" | "alternate";

type GameSetup = {
  startMode: StartMode;
  electionType: ElectionType;
  scenario: Scenario;
  partyName: string;
  acronym: string;
  leader: string;
  logoDataUrl: string;
  existingParty: string;
  territoryId: string;
  chamber: ElectionChamber;
  startYear: string;
};

const STORAGE_KEY = "mandato-game-setups-v1";

const electionOptions = [
  {
    id: "municipal" as const,
    title: "Municipales",
    detail: "Ayuntamientos, concejales y alcaldías.",
    icon: Building2,
  },
  {
    id: "regional" as const,
    title: "Autonómicas",
    detail: "Parlamentos y gobiernos de las 17 comunidades.",
    icon: Map,
  },
  {
    id: "general" as const,
    title: "Generales",
    detail: "Congreso, Senado e investidura del Gobierno.",
    icon: Landmark,
  },
];

const initialSetup: GameSetup = {
  startMode: "create",
  electionType: "general",
  scenario: "current",
  partyName: "",
  acronym: "",
  leader: "",
  logoDataUrl: "",
  existingParty: "pp",
  territoryId: "madrid",
  chamber: "congress",
  startYear: "2026",
};

export const Route = createFileRoute("/nueva-partida")({
  component: NewGamePage,
  head: () => ({
    meta: [
      { title: "Nueva partida — Mandato" },
      {
        name: "description",
        content: "Configura tu próxima carrera política en Mandato.",
      },
    ],
  }),
});

function NewGamePage() {
  const [setup, setSetup] = useState<GameSetup>(initialSetup);
  const [saved, setSaved] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState("");
  const [electionData, setElectionData] = useState<GeneralElection2026Data | null>(null);
  const [electionDataLoading, setElectionDataLoading] = useState(false);
  const [electionDataError, setElectionDataError] = useState("");
  const handleLogoChange = useCallback((logoDataUrl: string) => {
    setSetup((current) => ({ ...current, logoDataUrl }));
    setSaved(false);
    setError("");
  }, []);

  useEffect(() => {
    if (setup.startMode === "existing" && uses29NCatalog && !electionData) {
      setError("No se puede guardar una candidatura del 29N sin cargar la matriz oficial por circunscripción.");
      return;
    }
    if (setup.startMode === "existing" && uses29NCatalog && availableParties.length === 0) {
      setError("No hay una candidatura proclamada para esta circunscripción y cámara.");
      return;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const entries = JSON.parse(raw) as GameSetup[];
        setSavedCount(Array.isArray(entries) ? entries.length : 0);
      }
    } catch {
      setSavedCount(0);
    }
  }, []);

  useEffect(() => {
    if (setup.electionType !== "general" || setup.startYear !== "2026") return;
    let active = true;
    setElectionDataLoading(true);
    setElectionDataError("");
    loadGeneralElection2026Data()
      .then((data) => {
        if (active) setElectionData(data);
      })
      .catch((cause) => {
        if (active) {
          setElectionDataError(cause instanceof Error ? cause.message : "No se pudo cargar la matriz electoral.");
        }
      })
      .finally(() => {
        if (active) setElectionDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setup.electionType, setup.startYear]);

  function getAvailableParties(
    electionType: ElectionType,
    startYear: string,
    territoryId: string,
    chamber: ElectionChamber,
  ) {
    if (electionType === "general" && startYear === "2026") {
      return electionData
        ? getPartiesForDistrict(electionData, territoryId, chamber)
        : [];
    }
    return getPartiesForElection(electionType, startYear, territoryId);
  }

  useEffect(() => {
    const available = getAvailableParties(setup.electionType, setup.startYear, setup.territoryId, setup.chamber);
    if (available.length > 0 && !available.some((party) => party.id === setup.existingParty)) {
      setSetup((current) => ({ ...current, existingParty: available[0].id }));
    }
  }, [setup.electionType, setup.startYear, setup.territoryId, setup.chamber, electionData]);

  function update<K extends keyof GameSetup>(key: K, value: GameSetup[K]) {
    setSetup((current) => {
      const next = { ...current, [key]: value };
      if (key === "territoryId") {
        const available = getAvailableParties(next.electionType, next.startYear, String(value), next.chamber);
        if (!available.some((party) => party.id === next.existingParty)) {
          next.existingParty = available[0]?.id ?? next.existingParty;
        }
      }
      if (key === "chamber") {
        next.territoryId = mapDistrictBetweenChambers(next.territoryId, value as ElectionChamber);
        const options = getDistrictOptionsForChamber(value as ElectionChamber);
        if (!options.some((option) => option.id === next.territoryId)) {
          next.territoryId = options[0]?.id ?? next.territoryId;
        }
        const available = getAvailableParties(next.electionType, next.startYear, next.territoryId, value as ElectionChamber);
        if (available.length > 0 && !available.some((party) => party.id === next.existingParty)) {
          next.existingParty = available[0].id;
        }
      }
      return next;
    });
    setSaved(false);
    setError("");
  }

  function saveSetup() {
    if (setup.startMode === "create") {
      if (!setup.partyName.trim() || !setup.acronym.trim() || !setup.leader.trim()) {
        setError("Completa el nombre del partido, las siglas y el nombre de su líder.");
        return;
      }
    }
    if (setup.startMode === "existing" && uses29NCatalog && !electionData) {
      setError("Espera a que se carguen las candidaturas oficiales antes de iniciar la partida.");
      return;
    }
    if (setup.startMode === "existing" && !availableParties.some((party) => party.id === setup.existingParty)) {
      setError("Selecciona un partido disponible para esta elección y circunscripción.");
      return;
    }

    try {
      const setupToSave = setup.startMode === "create" && !setup.logoDataUrl
        ? { ...setup, logoDataUrl: makeDefaultPartyLogo(setup.acronym, "#1769aa") }
        : setup;
      const rawCareers = window.localStorage.getItem("mandato-careers-v1");
      const careers = rawCareers ? (JSON.parse(rawCareers) as ReturnType<typeof createCareer>[]) : [];
      const career = createCareer(setupToSave);
      window.localStorage.setItem("mandato-careers-v1", JSON.stringify([...careers, career]));
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const previous = raw ? (JSON.parse(raw) as GameSetup[]) : [];
      const entries = Array.isArray(previous) ? previous : [];
      const next = [...entries, setupToSave];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSavedCount(next.length);
      setSaved(true);
      setError("");
      window.location.assign(`/partida?id=${encodeURIComponent(career.id)}`);
    } catch {
      setError("No se ha podido crear la partida. Comprueba el espacio disponible en tu navegador.");
    }
  }

  const selectedElection = electionOptions.find((option) => option.id === setup.electionType);
  const uses29NCatalog = setup.electionType === "general" && setup.startYear === "2026";
  const availableParties = uses29NCatalog
    ? getAvailableParties(setup.electionType, setup.startYear, setup.territoryId, setup.chamber)
    : getPartiesForElection(setup.electionType, setup.startYear, setup.territoryId);
  const selectedParty = uses29NCatalog ? availableParties.find((party) => party.id === setup.existingParty) : (availableParties.find((party) => party.id === setup.existingParty) ?? getPartyById(setup.existingParty));
  const territoryOptions = setup.electionType === "general"
    ? (uses29NCatalog ? getDistrictOptionsForChamber(setup.chamber) : GENERAL_ELECTION_DISTRICTS)
    : setup.electionType === "regional"
      ? AUTONOMOUS_COMMUNITIES.map((community) => ({ id: community.id, name: community.name }))
      : PROVINCIAL_CAPITALS.map((capital) => ({ id: capital.id, name: capital.name, provinceName: capital.provinceName }));
  const selectedTerritory = territoryOptions.find((territory) => territory.id === setup.territoryId);
  const selectedCandidacies = uses29NCatalog && electionData ? getCandidaciesForDistrict(electionData, setup.territoryId, setup.chamber) : [];

  return (
    <main className="min-h-screen bg-[#080b12] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgba(180,120,42,0.12),transparent_35%)]" />
      <header className="relative z-10 border-b border-white/[0.08]">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              <Landmark size={21} />
            </div>
            <div>
              <div className="text-lg font-black tracking-[0.18em]">MANDATO</div>
              <div className="text-[9px] font-semibold tracking-[0.24em] text-slate-500">EL SIMULADOR ELECTORAL</div>
            </div>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
            <ArrowLeft size={16} /> Volver al inicio
          </Link>
        </nav>
      </header>

      <div className="relative z-[1] mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-amber-300">
            <Sparkles size={14} /> CONFIGURACIÓN DE PARTIDA
          </div>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Tu carrera política empieza aquí.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            Define desde dónde partes, qué elecciones quieres disputar y en qué contexto político vas a jugar.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-7">
            <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-amber-300">PASO 01</div>
                  <h2 className="mt-2 text-xl font-bold">¿Cómo quieres empezar?</h2>
                  <p className="mt-2 text-sm text-slate-400">Elige tu punto de partida político.</p>
                </div>
                <span className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-bold text-slate-500">OBLIGATORIO</span>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => update("startMode", "create")}
                  aria-pressed={setup.startMode === "create"}
                  className={`rounded-xl border p-5 text-left transition ${setup.startMode === "create" ? "border-amber-300/60 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}
                >
                  <div className="flex items-center justify-between">
                    <Landmark className={setup.startMode === "create" ? "text-amber-300" : "text-slate-500"} size={22} />
                    {setup.startMode === "create" && <Check size={18} className="text-amber-300" />}
                  </div>
                  <div className="mt-5 text-base font-bold">Crear mi propio partido</div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Construye una formación desde cero: nombre, siglas y liderazgo.</p>
                </button>
                <button
                  type="button"
                  onClick={() => update("startMode", "existing")}
                  aria-pressed={setup.startMode === "existing"}
                  className={`rounded-xl border p-5 text-left transition ${setup.startMode === "existing" ? "border-amber-300/60 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}
                >
                  <div className="flex items-center justify-between">
                    <ShieldCheck className={setup.startMode === "existing" ? "text-amber-300" : "text-slate-500"} size={22} />
                    {setup.startMode === "existing" && <Check size={18} className="text-amber-300" />}
                  </div>
                  <div className="mt-5 text-base font-bold">Dirigir un partido existente</div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Toma el mando de una formación política ya presente en España.</p>
                </button>
              </div>

              {setup.startMode === "create" ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-xs font-semibold text-slate-300">Nombre del partido</span>
                    <input value={setup.partyName} onChange={(event) => update("partyName", event.target.value)} maxLength={60} placeholder="Ej. Partido de Renovación Nacional" className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-amber-300/60" />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-slate-300">Siglas</span>
                    <input value={setup.acronym} onChange={(event) => update("acronym", event.target.value.toUpperCase().slice(0, 10))} maxLength={10} placeholder="Ej. PRN" className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-amber-300/60" />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-slate-300">Líder del partido</span>
                    <input value={setup.leader} onChange={(event) => update("leader", event.target.value)} maxLength={60} placeholder="Nombre del líder" className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-amber-300/60" />
                  </label>
                  <div className="sm:col-span-2">
                    <PartyLogoEditor acronym={setup.acronym || "PARTIDO"} initialColor="#1769aa" value={setup.logoDataUrl} onChange={handleLogoChange} />
                  </div>
                </div>
              ) : (
                <div className="mt-6">
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-slate-300">Partido que vas a dirigir</span>
                    <div className="relative">
                      <select value={setup.existingParty} disabled={uses29NCatalog && !electionData} onChange={(event) => update("existingParty", event.target.value)} className="w-full appearance-none rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 pr-10 text-sm text-white outline-none focus:border-amber-300/60">
                        {availableParties.map((party) => <option key={party.id} value={party.id}>{party.name} ({party.acronym}){uses29NCatalog ? ` · ${setup.chamber === "congress" ? "Congreso" : "Senado"}` : ""}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    </div>
                  </label>
                  {selectedParty && <PartyIdentityCard party={selectedParty} />}
                  {uses29NCatalog && electionDataLoading && <p className="mt-2 text-xs text-slate-400">Cargando las candidaturas por circunscripción y cámara…</p>}
                  {uses29NCatalog && electionDataError && <p role="alert" className="mt-2 text-xs text-rose-300">{electionDataError}</p>}
                  {uses29NCatalog && electionData && availableParties.length === 0 && <p className="mt-2 text-xs text-amber-200">No consta ninguna candidatura proclamada para esta circunscripción y cámara.</p>}
                  <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500"><CircleHelp size={14} className="mt-0.5 shrink-0" />{uses29NCatalog ? "La lista se filtra por la circunscripción y la cámara elegidas. Se muestra el nombre de la candidatura que figura en la papeleta, no solo el nombre normalizado del partido." : "Se muestran formaciones de referencia estatales y territoriales. Este listado todavía no representa una papeleta oficial fechada para esta modalidad."}</p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-7">
              <div className="text-[10px] font-bold tracking-[0.2em] text-amber-300">PASO 02</div>
              <h2 className="mt-2 text-xl font-bold">¿Qué elecciones vas a disputar?</h2>
              <p className="mt-2 text-sm text-slate-400">Las tres modalidades estarán disponibles en el simulador.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {electionOptions.map((option) => {
                  const Icon = option.icon;
                  const active = setup.electionType === option.id;
                  return (
                    <button key={option.id} type="button" onClick={() => {
                      update("electionType", option.id);
                      update("territoryId", option.id === "general" ? "madrid" : option.id === "regional" ? "MD" : "sevilla");
                    }} aria-pressed={active} className={`rounded-xl border p-4 text-left transition ${active ? "border-amber-300/60 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}>
                      <div className="flex items-center justify-between">
                        <Icon size={20} className={active ? "text-amber-300" : "text-slate-500"} />
                        {active && <Check size={16} className="text-amber-300" />}
                      </div>
                      <div className="mt-5 font-bold">{option.title}</div>
                      <div className="mt-2 text-xs leading-5 text-slate-400">{option.detail}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-7">
              <div className="text-[10px] font-bold tracking-[0.2em] text-amber-300">PASO 03</div>
              <h2 className="mt-2 text-xl font-bold">¿Dónde empieza tu campaña?</h2>
              <p className="mt-2 text-sm text-slate-400">
                {setup.electionType === "general" ? (uses29NCatalog && setup.chamber === "senate" ? "Selecciona una circunscripción provincial, insular o ciudad autónoma del Senado." : "Selecciona una circunscripción provincial o ciudad autónoma del Congreso.") : setup.electionType === "regional" ? "Selecciona una comunidad autónoma." : "Selecciona una capital provincial o ciudad autónoma del catálogo inicial."}
              </p>
              {uses29NCatalog && (
                <label className="mt-5 block">
                  <span className="mb-2 block text-xs font-semibold text-slate-300">Cámara</span>
                  <select value={setup.chamber} onChange={(event) => update("chamber", event.target.value as ElectionChamber)} className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                    <option value="congress">Congreso de los Diputados</option>
                    <option value="senate">Senado</option>
                  </select>
                </label>
              )}
              <label className="mt-5 block">
                <span className="mb-2 block text-xs font-semibold text-slate-300">Circunscripción</span>
                <select value={setup.territoryId} onChange={(event) => update("territoryId", event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  {territoryOptions.map((territory) => <option key={territory.id} value={territory.id}>{territory.name}</option>)}
                </select>
              </label>
              {setup.electionType === "municipal" && <p className="mt-3 text-xs leading-5 text-slate-500">Este es un catálogo inicial de capitales provinciales; todavía no contiene los más de 8.000 municipios de España.</p>}
              {uses29NCatalog && (
                <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.025] p-4">
                  {electionDataLoading && <p className="text-xs text-slate-400">Cargando las candidaturas proclamadas del BOE…</p>}
                  {electionDataError && <p role="alert" className="text-xs leading-5 text-rose-300">{electionDataError}</p>}
                  {electionData && (
                    <>
                      <div className="text-sm font-semibold text-slate-200">{selectedCandidacies.length} candidaturas proclamadas</div>
                      <p className="mt-1 text-xs text-slate-500">{setup.chamber === "congress" ? "Congreso" : "Senado"} · {selectedTerritory?.name} · Orden oficial de publicación</p>
                      <ul className="mt-3 space-y-1.5">
                        {selectedCandidacies.map((item) => (
                          <li key={item.id} className="flex items-start justify-between gap-3 text-xs">
                            <span className="text-slate-300">{item.ballotOrder ? `${item.ballotOrder}. ` : ""}{item.ballotName}</span>
                            <span className="shrink-0 text-slate-500">{item.ballotAcronym}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-[10px] leading-4 text-slate-600">Fuente: BOE-A-2026-23103 · base derivada del BOE con licencia CC BY 4.0. Las candidaturas se filtran por circunscripción y cámara.</p>
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-7">
              <div className="text-[10px] font-bold tracking-[0.2em] text-amber-300">PASO 04</div>
              <h2 className="mt-2 text-xl font-bold">El contexto de tu partida</h2>
              <p className="mt-2 text-sm text-slate-400">Elige el marco temporal y el tipo de escenario.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <button type="button" onClick={() => update("scenario", "current")} aria-pressed={setup.scenario === "current"} className={`rounded-xl border p-4 text-left transition ${setup.scenario === "current" ? "border-amber-300/60 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}>
                  <div className="flex items-center justify-between"><span className="font-bold">Marco realista</span>{setup.scenario === "current" && <Check size={16} className="text-amber-300" />}</div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Parte de un contexto político inspirado en la España contemporánea.</p>
                </button>
                <button type="button" onClick={() => update("scenario", "alternate")} aria-pressed={setup.scenario === "alternate"} className={`rounded-xl border p-4 text-left transition ${setup.scenario === "alternate" ? "border-amber-300/60 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}>
                  <div className="flex items-center justify-between"><span className="font-bold">Historia alternativa</span>{setup.scenario === "alternate" && <Check size={16} className="text-amber-300" />}</div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Un escenario ficticio donde los acontecimientos pueden tomar otro rumbo.</p>
                </button>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-xs font-semibold text-slate-300">Año de inicio</span>
                  <select value={setup.startYear} onChange={(event) => update("startYear", event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0a1019] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                    {["2026", "2027", "2028", "2029", "2030"].map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              </div>
            </section>

            {error && <div role="alert" className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
            {saved && (
              <div role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] p-5">
                <div className="flex items-center gap-2 font-bold text-emerald-200"><Check size={18} /> Configuración guardada en este dispositivo</div>
                <p className="mt-2 text-sm leading-6 text-slate-300">La partida se ha creado y se abrirá en el centro de operaciones. El progreso se guarda en este navegador.</p>
              </div>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">Podrás crear más de una configuración. Guardadas aquí: {savedCount}</p>
              <button type="button" onClick={saveSetup} className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-300 px-6 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-200">
                <Save size={16} /> Comenzar carrera <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-white/10 bg-[#101722] p-5 lg:sticky lg:top-6">
            <div className="text-[10px] font-bold tracking-[0.2em] text-slate-500">RESUMEN DE PARTIDA</div>
            <h2 className="mt-3 text-lg font-bold">Tu punto de partida</h2>
            <div className="mt-6 space-y-5">
              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-500">LIDERAZGO</div>
                <div className="mb-3 mt-2">{setup.startMode === "create" ? <PartyMark acronym={setup.acronym || "PARTIDO"} color="#1769aa" imageUrl={setup.logoDataUrl || makeDefaultPartyLogo(setup.acronym || "PARTIDO", "#1769aa")} /> : selectedParty ? <PartyMark acronym={selectedParty.acronym} color={selectedParty.color} partyId={selectedParty.id} /> : null}</div>
                <div className="mt-1 text-sm font-semibold">{setup.startMode === "create" ? (setup.partyName || "Tu nuevo partido") : (selectedParty?.name ?? "Partido sin identificar")}</div>
                <div className="mt-1 text-xs text-slate-500">{setup.startMode === "create" ? (setup.acronym ? `Siglas: ${setup.acronym}` : "Partido por definir") : (selectedParty?.acronym ?? "Partido existente")}</div>
              </div>
              <div className="h-px bg-white/[0.08]" />
              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-500">ELECCIONES</div>
                <div className="mt-1 text-sm font-semibold">{selectedElection?.title}</div>
              </div>
              <div className="h-px bg-white/[0.08]" />
              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-500">ESCENARIO</div>
                <div className="mt-1 text-sm font-semibold">{setup.scenario === "current" ? "Marco realista" : "Historia alternativa"}</div>
                <div className="mt-1 text-xs text-slate-500">Inicio en {setup.startYear}</div>
                <div className="mt-1 text-xs text-slate-500">Territorio: {selectedTerritory?.name ?? "Sin seleccionar"}</div>
              </div>
            </div>
            <div className="mt-7 rounded-xl border border-amber-300/15 bg-amber-300/[0.06] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-100"><CircleHelp size={15} /> ¿Qué se guarda?</div>
              <p className="mt-2 text-xs leading-5 text-slate-400">Tu partido, fecha, indicadores, calendario y acontecimientos. Se conserva en este navegador.</p>
            </div>
            <p className="mt-5 text-[10px] leading-5 text-slate-600">Versión de desarrollo. Las reglas electorales, los datos de partidos y la simulación se incorporarán progresivamente.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
