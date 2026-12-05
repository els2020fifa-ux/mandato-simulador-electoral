import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Clock3, Landmark, Megaphone, Play, TrendingUp } from "lucide-react";
import { getPartyById } from "../lib/game/party-catalog";
import { CampaignPlanner } from "../components/campaign-planner";
import { InvestiturePanel } from "../components/investiture-panel";
import {
  advanceCareerMonth,
  callEarlyElection,
  getNextElection,
  type CareerState,
} from "../lib/game/career-engine";

const STORAGE_KEY = "mandato-careers-v1";

export const Route = createFileRoute("/partida")({
  component: CareerPage,
  head: () => ({ meta: [{ title: "Modo carrera — Mandato" }] }),
});

function readCareers(): CareerState[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value as CareerState[] : [];
  } catch {
    return [];
  }
}

function saveCareer(career: CareerState) {
  const careers = readCareers();
  const next = [...careers.filter((item) => item.id !== career.id), career];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${value}T00:00:00.000Z`));
}

function electionLabel(type: CareerState["setup"]["electionType"]) {
  return type === "municipal" ? "Municipales" : type === "regional" ? "Autonómicas" : "Generales";
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <article className="rounded-xl border border-white/10 bg-[#111925] p-5">
      <div className="text-[10px] font-bold tracking-[0.16em] text-slate-500">{label}</div>
      <div className="mt-2 text-3xl font-black tabular-nums">{value}<span className="ml-1 text-sm text-slate-500">/100</span></div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">{detail}</p>
    </article>
  );
}

function CareerPage() {
  const [career, setCareer] = useState<CareerState | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    const found = readCareers().find((item) => item.id === id);
    if (found) setCareer(found);
    else setError("No se ha encontrado esta partida en el almacenamiento de este dispositivo. Vuelve a crearla desde Nueva partida.");
  }, []);

  const nextElection = useMemo(() => career ? getNextElection(career) : undefined, [career]);
  const territoryLabel = career?.setup.electionType === "general"
    ? career.setup.territoryId
    : career?.setup.territoryId;
  const leader = career?.setup.startMode === "create"
    ? career.setup.leader
    : getPartyById(career?.setup.existingParty ?? "")?.name ?? career?.setup.existingParty;

  function commit(next: CareerState) {
    try {
      saveCareer(next);
      setCareer(next);
      setError("");
    } catch {
      setError("No se ha podido guardar el avance en este dispositivo.");
    }
  }

  if (!career) {
    return (
      <main className="min-h-screen bg-[#080b12] px-5 py-20 text-slate-100">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#101722] p-7">
          <h1 className="text-2xl font-black">Partida no disponible</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">{error || "Cargando partida…"}</p>
          <Link to="/nueva-partida" className="mt-6 inline-flex rounded-lg bg-amber-300 px-5 py-3 text-sm font-bold text-slate-950">Crear partida</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-slate-100">
      <header className="border-b border-white/[0.08]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-300"><Landmark size={21} /></div>
            <div><div className="text-lg font-black tracking-[0.18em]">MANDATO</div><div className="text-[9px] font-semibold tracking-[0.24em] text-slate-500">MODO CARRERA</div></div>
          </Link>
          <Link to="/nueva-partida" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} /> Nueva partida</Link>
        </nav>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-[#1a2028] to-[#111722] p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-amber-300">CENTRO DE OPERACIONES · {career.currentDate.slice(0, 4)}</div>
              <h1 className="mt-3 text-3xl font-black sm:text-4xl">{career.name}</h1>
              <p className="mt-2 text-sm text-slate-400">{leader} · {electionLabel(career.setup.electionType)} · {career.setup.scenario === "current" ? "Marco realista" : "Historia alternativa"}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 px-5 py-4">
              <div className="text-[10px] font-bold tracking-widest text-slate-500">FECHA DE LA PARTIDA</div>
              <div className="mt-1 text-xl font-black">{formatDate(career.currentDate)}</div>
              <div className="mt-1 text-xs text-slate-500">Mes de carrera: {career.month}</div>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={() => commit(advanceCareerMonth(career))} className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-5 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-200"><Play size={16} /> Avanzar un mes</button>
            <button type="button" disabled={!nextElection || nextElection.status === "called"} onClick={() => commit(callEarlyElection(career))} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"><Megaphone size={16} /> Convocar elecciones anticipadas</button>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">El tiempo avanza por meses. Las convocatorias anticipadas se celebran tras un periodo de campaña de 60 días.</p>
        </section>

        <CampaignPlanner career={career} onUpdate={commit} />
        <InvestiturePanel career={career} onUpdate={commit} />

        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="POPULARIDAD" value={career.popularity} detail="Apoyo estimado a tu formación" />
          <Metric label="ECONOMÍA" value={career.economy} detail="Indicador general de actividad" />
          <Metric label="TESORERÍA" value={career.treasury} detail="Capacidad financiera disponible" />
          <Metric label="ESTABILIDAD" value={career.governmentStability} detail="Solidez del escenario institucional" />
        </section>

        {career.elections.some((election) => election.result) && (
          <section className="mt-7 rounded-2xl border border-white/10 bg-[#101722] p-6">
            <div className="text-[10px] font-bold tracking-[0.18em] text-amber-300">RESULTADOS ELECTORALES</div>
            <h2 className="mt-2 text-xl font-black">Historial de las urnas</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {career.elections.filter((election) => election.result).map((election) => {
                const result = election.result!;
                const seatCounts = new Map(result.parliamentGroups?.map((group) => [group.id, group.seats]) ?? []);
                return (
                  <article key={election.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-slate-300">{electionLabel(election.type)}</span>
                      <span className="text-[10px] text-slate-500">{formatDate(election.date)}</span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-4">
                      <div><div className="text-2xl font-black">{result.playerVoteShare}%</div><div className="text-xs text-slate-400">Tu candidatura · puesto {result.playerRank}º</div></div>
                      <div className="text-right"><div className="text-lg font-bold">{result.turnout}%</div><div className="text-xs text-slate-500">Participación</div></div>
                    </div>
                    {result.parliamentGroups && <div className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/5 px-3 py-2 text-xs text-amber-100">Congreso · 350 escaños · mayoría absoluta: {result.absoluteMajority}</div>}
                    <div className="mt-4 space-y-2">
                      {result.partyResults.map((party) => (
                        <div key={party.partyId}>
                          <div className="mb-1 flex justify-between text-[11px]"><span className={party.partyId === result.playerPartyId ? "font-bold text-amber-200" : "text-slate-400"}>{party.partyId === result.playerPartyId ? career.name : party.partyId.replace("RIVAL-", "Rival ")}</span><span className="tabular-nums text-slate-300">{party.voteShare}%{result.parliamentGroups ? ` · ${seatCounts.get(party.partyId) ?? 0} escaños` : ""}</span></div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={party.partyId === result.playerPartyId ? "h-full rounded-full bg-amber-300" : "h-full rounded-full bg-slate-500"} style={{ width: `${party.voteShare}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="mt-4 text-[10px] leading-5 text-slate-500">Los votos son simulados. En generales al Congreso, el reparto usa D’Hondt, umbral provincial del 3% y circunscripciones con el reparto de escaños de 2023 como base. Municipales, autonómicas y Senado requieren motores propios.</p>
          </section>
        )}

        <section className="mt-7 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <article className="rounded-2xl border border-white/10 bg-[#101722] p-6">
            <div className="flex items-center gap-2 text-amber-300"><CalendarDays size={18} /><span className="text-[10px] font-bold tracking-[0.18em]">PRÓXIMA CITA ELECTORAL</span></div>
            {nextElection ? (
              <>
                <h2 className="mt-4 text-2xl font-black">{electionLabel(nextElection.type)}</h2>
                <div className="mt-2 text-lg font-bold text-amber-200">{formatDate(nextElection.date)}</div>
                <p className="mt-2 text-xs text-slate-500">Territorio / circunscripción: {territoryLabel} · {nextElection.reason === "early" ? "Convocatoria anticipada" : nextElection.reason === "initial" ? "Elección inicial de la carrera" : "Ciclo ordinario simulado"}</p>
                <div className="mt-5 inline-flex rounded-md border border-white/10 px-3 py-1.5 text-[10px] font-bold text-slate-400">{nextElection.status === "called" ? "CONVOCADA" : "PROGRAMADA"}</div>
              </>
            ) : <p className="mt-4 text-sm text-slate-400">No hay elecciones pendientes.</p>}
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300"><Clock3 size={15} /> Calendario de la carrera</div>
              <p className="mt-2 text-xs leading-5 text-slate-500">La primera elección se celebra durante el primer año. Después, el motor programa el siguiente ciclo a cuatro años, salvo que convoques elecciones anticipadas.</p>
            </div>
          </article>

          <article className="rounded-2xl border border-white/10 bg-[#101722] p-6">
            <div className="flex items-center gap-2 text-amber-300"><TrendingUp size={18} /><span className="text-[10px] font-bold tracking-[0.18em]">CRÓNICA POLÍTICA</span></div>
            <h2 className="mt-3 text-lg font-bold">Último avance</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">{career.lastTurnSummary}</p>
            <div className="mt-6 border-t border-white/10 pt-5">
              <h3 className="text-xs font-bold tracking-wider text-slate-400">ÚLTIMOS ACONTECIMIENTOS</h3>
              <div className="mt-4 space-y-4">
                {career.events.slice(0, 5).map((event) => (
                  <div key={event.id} className="border-l-2 border-amber-300/40 pl-4">
                    <div className="text-[10px] font-semibold text-slate-500">{formatDate(event.date)}</div>
                    <div className="mt-1 text-sm font-bold">{event.title}</div>
                    <p className="mt-1 text-xs leading-5 text-slate-400">{event.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </section>
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error}</p>}
        <p className="mt-8 text-center text-[10px] leading-5 text-slate-600">SIMULACIÓN EN DESARROLLO · Los indicadores y resultados son generados por el motor del juego, no son predicciones ni datos electorales reales.</p>
      </div>
    </main>
  );
}
