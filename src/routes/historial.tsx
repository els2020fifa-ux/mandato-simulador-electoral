import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowLeft, BarChart3, Landmark, TrendingUp } from "lucide-react";
import { PartyMark } from "../components/party-logo-editor";
import { GENERAL_ELECTION_2026_CATALOG, PARTY_CATALOG } from "../lib/game/party-catalog";
import {
  getPartyHistory,
  getPartyOptions,
  loadCongressHistory,
  type CongressHistoryData,
} from "../lib/game/congress-history";
import { GOVERNMENTS_AFTER_GENERAL_ELECTIONS } from "../lib/game/government-history";

export const Route = createFileRoute("/historial")({
  component: ElectionHistoryPage,
  head: () => ({
    meta: [
      { title: "Historial electoral — Mandato" },
      { name: "description", content: "Evolución histórica de votos, porcentajes, escaños y gobiernos de España." },
    ],
  }),
});

const numberFormat = new Intl.NumberFormat("es-ES");
const percentFormat = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function visualForParty(partyKey: string, acronym: string) {
  if (partyKey === "coalition:sumar-2023") {
    return { id: "sumar", color: "#e85a9b", acronym: "SUMAR 2023", name: "Coalición Sumar (2023)" };
  }
  const catalogs = [...PARTY_CATALOG, ...GENERAL_ELECTION_2026_CATALOG];
  const known = catalogs.find((party) => party.id === partyKey || party.acronym.toUpperCase() === acronym.toUpperCase());
  return {
    id: known?.id ?? partyKey,
    color: known?.color ?? "#64748b",
    acronym: known?.acronym ?? acronym,
    name: known?.name ?? acronym,
  };
}

function statusLabel(status: string) {
  if (status === "constituyente") return "Etapa constituyente";
  if (status === "en-funciones") return "Gobierno en funciones";
  if (status === "cambio-durante-legislatura") return "Cambio de presidente";
  return "Gobierno formado";
}

function ElectionHistoryPage() {
  const [data, setData] = useState<CongressHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedParty, setSelectedParty] = useState("pp");
  const [selectedProvince, setSelectedProvince] = useState("España");

  useEffect(() => {
    let active = true;
    loadCongressHistory()
      .then((history) => {
        if (active) setData(history);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "No se pudo cargar el histórico electoral.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const partyOptions = useMemo(() => data ? getPartyOptions(data) : [], [data]);
  const provinces = useMemo(() => {
    if (!data) return [];
    const latest = data.elections["2023-07-23"];
    return latest?.provinces.map((province) => province.name) ?? [];
  }, [data]);

  useEffect(() => {
    if (partyOptions.length && !partyOptions.some((party) => party.key === selectedParty)) {
      setSelectedParty(partyOptions[0].key);
    }
  }, [partyOptions, selectedParty]);

  const selectedOption = partyOptions.find((party) => party.key === selectedParty);
  const partyVisual = visualForParty(selectedParty, selectedOption?.acronym ?? selectedParty);
  const history = data ? getPartyHistory(data, selectedParty, selectedProvince === "España" ? undefined : selectedProvince) : [];
  const chartData = history.map((point) => ({
    year: String(point.year),
    votesMillions: Number((point.votes / 1_000_000).toFixed(3)),
    voteShare: Number(point.voteShare.toFixed(2)),
    seats: point.seats,
  }));
  const contested = history.filter((point) => point.votes > 0 || point.seats > 0);
  const latest = [...contested].reverse()[0];
  const peakSeats = Math.max(0, ...history.map((point) => point.seats));
  const peakShare = Math.max(0, ...history.map((point) => point.voteShare));

  return (
    <main className="min-h-screen bg-[#080b12] text-slate-100">
      <header className="border-b border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
            <ArrowLeft size={16} /> Volver a Mandato
          </Link>
          <div className="text-xs font-black tracking-[0.2em] text-amber-200">MANDATO · ARCHIVO ELECTORAL</div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="max-w-3xl">
          <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300">DATOS HISTÓRICOS · ESPAÑA</div>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Historial electoral</h1>
          <Link to="/historial-senado" className="mt-5 inline-flex rounded-lg border border-amber-300/30 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/10">Consultar también el historial del Senado</Link>
          <p className="mt-4 text-sm leading-7 text-slate-400 sm:text-base">
            Sigue la evolución de cada candidatura en las elecciones generales al Congreso: votos, porcentaje, escaños y contexto de gobierno.
          </p>
        </div>

        {loading && (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#101722] p-8 text-sm text-slate-400">
            Cargando las 16 convocatorias oficiales del Congreso…
          </div>
        )}
        {error && (
          <div role="alert" className="mt-10 rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6 text-sm text-rose-200">
            {error}
          </div>
        )}

        {data && (
          <>
            <section className="mt-9 grid gap-4 rounded-2xl border border-white/10 bg-[#101722] p-5 sm:grid-cols-[1fr_260px] sm:p-6">
              <div>
                <label htmlFor="history-party" className="mb-2 block text-xs font-semibold text-slate-300">Formación o candidatura</label>
                <select id="history-party" value={selectedParty} onChange={(event) => setSelectedParty(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  {partyOptions.map((party) => <option key={party.key} value={party.key}>{party.acronym} · {party.label}</option>)}
                </select>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  Se conservan las denominaciones originales de las papeletas. Solo se agrupan las variantes de siglas expresamente equivalentes; las coaliciones no se suman automáticamente a sus partidos integrantes.
                </p>
              </div>
              <div>
                <label htmlFor="history-territory" className="mb-2 block text-xs font-semibold text-slate-300">Territorio</label>
                <select id="history-territory" value={selectedProvince} onChange={(event) => setSelectedProvince(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  <option value="España">Toda España</option>
                  {provinces.map((province) => <option key={province} value={province}>{province}</option>)}
                </select>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">El Congreso se elige por circunscripciones provinciales.</p>
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-4">
                <PartyMark acronym={partyVisual.acronym} color={partyVisual.color} partyId={partyVisual.id} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold">{partyVisual.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{partyVisual.acronym} · {selectedProvince}</p>
                </div>
                <div className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">{contested.length} convocatorias con voto o escaño</div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="text-[10px] font-bold tracking-wider text-slate-500">ÚLTIMO RESULTADO</div>
                  <div className="mt-2 text-2xl font-black tabular-nums">{latest ? latest.seats : "—"}</div>
                  <div className="mt-1 text-xs text-slate-400">{latest ? `${latest.year} · ${percentFormat.format(latest.voteShare)} %` : "Sin resultado en el periodo"}</div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="text-[10px] font-bold tracking-wider text-slate-500">MÁXIMO DE ESCAÑOS</div>
                  <div className="mt-2 text-2xl font-black tabular-nums">{peakSeats}</div>
                  <div className="mt-1 text-xs text-slate-400">En una convocatoria</div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="text-[10px] font-bold tracking-wider text-slate-500">MÁXIMO % DE VOTO</div>
                  <div className="mt-2 text-2xl font-black tabular-nums">{percentFormat.format(peakShare)}%</div>
                  <div className="mt-1 text-xs text-slate-400">Sobre votos válidos</div>
                </div>
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="text-amber-300" size={18} />
                  <h3 className="font-bold">Evolución del voto</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">Porcentaje sobre los votos válidos en cada convocatoria.</p>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
                      <CartesianGrid stroke="#ffffff14" strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} unit="%" />
                      <Tooltip contentStyle={{ background: "#111925", border: "1px solid #ffffff20", borderRadius: 10, color: "#fff" }} formatter={(value) => [`${value}%`, "Voto"]} />
                      <Line type="monotone" dataKey="voteShare" stroke={partyVisual.color} strokeWidth={2.5} dot={{ r: 3, fill: partyVisual.color }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="text-amber-300" size={18} />
                  <h3 className="font-bold">Representación en el Congreso</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">Escaños obtenidos en cada elección.</p>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
                      <CartesianGrid stroke="#ffffff14" strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: "#111925", border: "1px solid #ffffff20", borderRadius: 10, color: "#fff" }} />
                      <Bar dataKey="seats" name="Escaños" fill={partyVisual.color} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#101722]">
              <div className="border-b border-white/10 px-5 py-4 sm:px-6">
                <h3 className="font-bold">Resultados convocatoria a convocatoria</h3>
                <p className="mt-1 text-xs text-slate-500">Los ceros indican que la formación no figura con esa identidad de candidatura en esa convocatoria.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-white/[0.025] text-[10px] uppercase tracking-wider text-slate-500">
                    <tr><th className="px-5 py-3">Elección</th><th className="px-5 py-3 text-right">Votos</th><th className="px-5 py-3 text-right">% válido</th><th className="px-5 py-3 text-right">Escaños</th></tr>
                  </thead>
                  <tbody>
                    {[...history].reverse().map((point) => (
                      <tr key={point.date} className="border-t border-white/[0.06]">
                        <td className="px-5 py-3 font-medium text-slate-200">{point.label}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-slate-300">{numberFormat.format(point.votes)}</td>
                        <td className="px-5 py-3 text-right tabular-nums text-slate-300">{percentFormat.format(point.voteShare)}%</td>
                        <td className="px-5 py-3 text-right font-bold tabular-nums text-white">{point.seats}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-10">
              <div className="flex items-center gap-3">
                <Landmark className="text-amber-300" size={20} />
                <div>
                  <h2 className="text-2xl font-black">Gobiernos y legislaturas</h2>
                  <p className="mt-1 text-xs text-slate-500">Quién gobernó después de cada elección y cuándo cambió el Ejecutivo.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {[...GOVERNMENTS_AFTER_GENERAL_ELECTIONS].reverse().map((government) => (
                  <article key={government.electionDate} className="rounded-xl border border-white/10 bg-[#101722] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold tracking-wider text-slate-500">{government.legislature}</span>
                      <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-400">{statusLabel(government.status)}</span>
                    </div>
                    <div className="mt-3 text-sm font-bold text-white">{government.president}</div>
                    <div className="mt-1 text-xs text-slate-400">{government.party}{government.coalition ? ` · Coalición: ${government.coalition.join(" + ")}` : ""}</div>
                    <p className="mt-3 text-xs leading-5 text-slate-400">{government.summary}</p>
                    {government.laterChanges?.map((change) => (
                      <div key={change.date} className="mt-3 border-l-2 border-amber-300/50 pl-3">
                        <div className="text-xs font-semibold text-amber-100">{change.president} · {change.party}</div>
                        <div className="mt-1 text-[10px] text-slate-500">{change.date} · {change.mechanism}</div>
                      </div>
                    ))}
                  </article>
                ))}
              </div>
            </section>

            <footer className="mt-10 rounded-xl border border-white/10 bg-white/[0.02] p-5 text-xs leading-6 text-slate-400">
              <div className="font-semibold text-slate-200">Fuente y metodología</div>
              <p className="mt-2">Origen de los datos: Ministerio del Interior · Licencia CC BY 4.0 · {data.meta.electionCount} elecciones · {data.meta.constituencyCount} circunscripciones · 1977–2023.</p>
              <p>Los porcentajes se calculan sobre votos válidos, incluidos los votos en blanco y excluidos los nulos. Los votos de candidaturas incluyen el voto CERA; no se suma de nuevo.</p>
              {data.meta.reconciliationWarningCount > 0 && (
                <div className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.04] p-3 text-amber-100">
                  <p>El fichero de origen contiene {data.meta.reconciliationWarningCount} diferencias de conciliación entre votos de candidaturas, blancos y votos válidos. Mandato las conserva y documenta; no ajusta cifras para hacerlas cuadrar.</p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold underline underline-offset-4">Ver diferencias registradas</summary>
                    <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
                      {data.meta.reconciliationWarnings.map((warning) => (
                        <li key={`${warning.date}-${warning.province}`} className="flex flex-wrap justify-between gap-2">
                          <span>{warning.date} · {warning.province}</span>
                          <span className="tabular-nums">{warning.delta > 0 ? "+" : ""}{numberFormat.format(warning.delta)} votos</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
              <p className="mt-2">Los resultados históricos terminan en 2023 porque esa es la cobertura del fichero oficial consultado. La convocatoria del 29N de 2026 del proyecto se mantiene como conjunto separado y no se presenta como parte de esta serie histórica.</p>
              <a className="mt-2 inline-block text-amber-200 underline underline-offset-4" href={data.meta.sourceUrl} target="_blank" rel="noreferrer">Consultar fichero oficial del Ministerio del Interior</a>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
