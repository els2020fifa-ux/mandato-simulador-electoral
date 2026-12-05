import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowLeft, Landmark, Users, Vote } from "lucide-react";
import { PartyMark } from "../components/party-logo-editor";
import { PARTY_CATALOG, GENERAL_ELECTION_2026_CATALOG } from "../lib/game/party-catalog";
import {
  getSenatePartyHistory,
  getSenatePartyOptions,
  loadSenateHistory,
  type SenateHistoryData,
} from "../lib/game/senate-history";

export const Route = createFileRoute("/historial-senado")({
  component: SenateHistoryPage,
  head: () => ({
    meta: [
      { title: "Historial del Senado — Mandato" },
      { name: "description", content: "Resultados históricos del Senado, votos por candidatura y senadores elegidos." },
    ],
  }),
});

const numberFormat = new Intl.NumberFormat("es-ES");

function partyVisual(partyKey: string, acronym: string) {
  const catalogs = [...PARTY_CATALOG, ...GENERAL_ELECTION_2026_CATALOG];
  const known = catalogs.find((party) => party.id === partyKey || party.acronym.toUpperCase() === acronym.toUpperCase());
  return {
    id: known?.id ?? partyKey,
    color: known?.color ?? "#64748b",
    acronym: known?.acronym ?? acronym,
    name: known?.name ?? acronym,
  };
}

function SenateHistoryPage() {
  const [data, setData] = useState<SenateHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("2023-07-23");
  const [selectedProvince, setSelectedProvince] = useState("España");
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [selectedParty, setSelectedParty] = useState("pp");

  useEffect(() => {
    let active = true;
    loadSenateHistory()
      .then((history) => {
        if (active) setData(history);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "No se pudo cargar el histórico del Senado.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const electionOptions = useMemo(() => data
    ? Object.values(data.elections).sort((a, b) => b.date.localeCompare(a.date))
    : [], [data]);
  const election = data?.elections[selectedDate];
  const partyOptions = useMemo(() => data ? getSenatePartyOptions(data) : [], [data]);
  const provinceOptions = useMemo(() => election?.provinces.map((province) => province.name) ?? [], [election]);
  const districtOptions = useMemo(() => {
    if (!election) return [];
    return election.circumscriptions.filter((district) => selectedProvince === "España" || district.province === selectedProvince);
  }, [election, selectedProvince]);

  useEffect(() => {
    if (partyOptions.length && !partyOptions.some((party) => party.key === selectedParty)) {
      setSelectedParty(partyOptions[0].key);
    }
  }, [partyOptions, selectedParty]);

  const province = election?.provinces.find((item) => item.name === selectedProvince);
  const candidacies = selectedProvince === "España"
    ? election?.national.candidacies ?? []
    : province?.candidacies ?? [];
  const senators = (election?.electedSenators ?? []).filter((senator) => {
    const provinceMatches = selectedProvince === "España" || senator.province === selectedProvince;
    const districtMatches = selectedDistrict === "all" || senator.districtId === selectedDistrict;
    return provinceMatches && districtMatches;
  });
  const selectedOption = partyOptions.find((party) => party.key === selectedParty);
  const visual = partyVisual(selectedParty, selectedOption?.acronym ?? selectedParty);
  const partyHistory = data ? getSenatePartyHistory(data, selectedParty) : [];
  const chartData = partyHistory.map((point) => ({
    year: String(point.year),
    seats: point.seats,
    votesMillions: Number((point.votes / 1_000_000).toFixed(2)),
    electedMembers: point.electedMembers,
  }));
  const selectedPartyResult = candidacies.find((item) => item.partyKey === selectedParty);
  const topElected = [...senators].sort((a, b) => b.votes - a.votes).slice(0, 12);
  const provinceMetrics = province ?? election?.national;

  function changeProvince(value: string) {
    setSelectedProvince(value);
    setSelectedDistrict("all");
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-slate-100">
      <header className="border-b border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/historial" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
            <ArrowLeft size={16} /> Volver al historial general
          </Link>
          <div className="text-xs font-black tracking-[0.2em] text-amber-200">MANDATO · ARCHIVO ELECTORAL</div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="max-w-3xl">
          <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300">CÁMARA ALTA · ESPAÑA</div>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Historial del Senado</h1>
          <p className="mt-4 text-sm leading-7 text-slate-400 sm:text-base">
            Votos agregados por candidatura, escaños y resultados personales de los senadores elegidos en cada convocatoria.
          </p>
        </div>

        {loading && <div className="mt-10 rounded-2xl border border-white/10 bg-[#101722] p-8 text-sm text-slate-400">Cargando las 16 convocatorias oficiales del Senado…</div>}
        {error && <div role="alert" className="mt-10 rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6 text-sm text-rose-200">{error}</div>}

        {data && election && (
          <>
            <section className="mt-9 grid gap-4 rounded-2xl border border-white/10 bg-[#101722] p-5 sm:grid-cols-3 sm:p-6">
              <div>
                <label htmlFor="senate-date" className="mb-2 block text-xs font-semibold text-slate-300">Convocatoria</label>
                <select id="senate-date" value={selectedDate} onChange={(event) => { setSelectedDate(event.target.value); setSelectedDistrict("all"); }} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  {electionOptions.map((item) => <option key={item.date} value={item.date}>{item.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="senate-province" className="mb-2 block text-xs font-semibold text-slate-300">Provincia</label>
                <select id="senate-province" value={selectedProvince} onChange={(event) => changeProvince(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  <option value="España">Toda España</option>
                  {provinceOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="senate-district" className="mb-2 block text-xs font-semibold text-slate-300">Circunscripción para senadores elegidos</label>
                <select id="senate-district" value={selectedDistrict} onChange={(event) => setSelectedDistrict(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-white outline-none focus:border-amber-300/60">
                  <option value="all">Todas las circunscripciones</option>
                  {districtOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>
            </section>

            <section className="mt-6 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#101722] p-4">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-500"><Users size={13}/> CENSO</div>
                <div className="mt-2 text-xl font-black tabular-nums">{numberFormat.format(provinceMetrics?.electors ?? 0)}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101722] p-4">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-500"><Vote size={13}/> VOTANTES</div>
                <div className="mt-2 text-xl font-black tabular-nums">{numberFormat.format(provinceMetrics?.voters ?? 0)}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101722] p-4">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-500">PARTICIPACIÓN</div>
                <div className="mt-2 text-xl font-black tabular-nums">{(provinceMetrics?.turnout ?? 0).toLocaleString("es-ES", { maximumFractionDigits: 2 })}%</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101722] p-4">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-500"><Landmark size={13}/> SENADORES ELECTOS</div>
                <div className="mt-2 text-xl font-black tabular-nums">{numberFormat.format(election.national.electedMemberCount)}</div>
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Resultados por candidatura</h2>
                  <p className="mt-1 text-xs text-slate-500">{selectedProvince === "España" ? "Agregado nacional" : selectedProvince} · {election.label}</p>
                </div>
                <span className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400">{candidacies.length} candidaturas</span>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-white/[0.025] text-[10px] uppercase tracking-wider text-slate-500">
                    <tr><th className="px-4 py-3">Candidatura</th><th className="px-4 py-3 text-right">Votos a candidatos</th><th className="px-4 py-3 text-right">Escaños</th></tr>
                  </thead>
                  <tbody>
                    {candidacies.map((candidate) => {
                      const candidateVisual = partyVisual(candidate.partyKey, candidate.acronym);
                      return (
                        <tr key={candidate.label} className={`border-t border-white/[0.06] ${candidate.partyKey === selectedParty ? "bg-white/[0.035]" : ""}`}>
                          <td className="px-4 py-3">
                            <button type="button" onClick={() => setSelectedParty(candidate.partyKey)} className="flex items-center gap-3 text-left hover:text-amber-100">
                              <PartyMark acronym={candidateVisual.acronym} color={candidateVisual.color} partyId={candidateVisual.id} />
                              <span><span className="block font-medium text-slate-200">{candidate.label}</span><span className="mt-1 block text-[10px] text-slate-500">{candidate.acronym}</span></span>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-300">{numberFormat.format(candidate.votes)}</td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-white">{candidate.seats}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-slate-500">
                «Votos a candidatos» suma las marcas personales recibidas por los candidatos de cada candidatura; una persona electora puede marcar varios nombres. Por eso estas cifras no son papeletas y no se expresan como porcentaje sobre votos válidos.
              </p>
              {selectedProvince !== "España" && ["Balears, Illes", "Balears Illes", "Palmas, Las", "Las Palmas", "Santa Cruz de Tenerife"].includes(selectedProvince) && (
                <p className="mt-2 text-[11px] leading-5 text-amber-200">El fichero de resultados agrega los votos de candidaturas a nivel provincial. No permite repartir estos totales entre las islas; el detalle insular disponible corresponde a los senadores elegidos.</p>
              )}
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
                <div>
                  <h2 className="font-bold">Senadores elegidos</h2>
                  <p className="mt-1 text-xs text-slate-500">{selectedDistrict === "all" ? selectedProvince : districtOptions.find((item) => item.id === selectedDistrict)?.name} · {senators.length} personas</p>
                </div>
                <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
                  {senators.map((senator, index) => {
                    const senatorVisual = partyVisual(senator.partyKey, senator.acronym);
                    return (
                      <div key={`${senator.province}-${senator.name}-${index}`} className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-200">{senator.name}</div>
                          <div className="mt-1 truncate text-[10px] text-slate-500">{senator.acronym} · {senator.circumscription}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold tabular-nums">{numberFormat.format(senator.votes)}</div>
                          <div className="text-[10px] text-slate-500">votos personales</div>
                        </div>
                      </div>
                    );
                  })}
                  {!senators.length && <div className="rounded-lg border border-white/10 p-5 text-sm text-slate-500">No hay senadores elegidos para este filtro.</div>}
                </div>
                <p className="mt-3 text-[11px] leading-5 text-slate-500">La fuente ofrece el voto individual de los senadores elegidos, no el desglose de votos de todos los candidatos no elegidos.</p>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
                <h2 className="font-bold">Votos personales de los elegidos</h2>
                <p className="mt-1 text-xs text-slate-500">Los 12 senadores con más votos en el filtro actual.</p>
                <div className="mt-5 h-[480px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topElected.map((senator) => ({ name: senator.name, votes: senator.votes, party: senator.acronym }))} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 10 }}>
                      <CartesianGrid stroke="#ffffff14" strokeDasharray="3 3" />
                      <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={115} tick={{ fill: "#cbd5e1", fontSize: 9 }} />
                      <Tooltip contentStyle={{ background: "#111925", border: "1px solid #ffffff20", borderRadius: 10, color: "#fff" }} formatter={(value) => [numberFormat.format(Number(value)), "Votos personales"]} />
                      <Bar dataKey="votes" name="Votos personales" fill="#d6ad63" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <section className="mt-6 rounded-2xl border border-white/10 bg-[#101722] p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-4">
                <PartyMark acronym={visual.acronym} color={visual.color} partyId={visual.id} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">Trayectoria de {selectedOption?.label ?? visual.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">Selecciona una candidatura en la tabla para cambiar la formación seguida.</p>
                </div>
                <select aria-label="Formación para la trayectoria" value={selectedParty} onChange={(event) => setSelectedParty(event.target.value)} className="max-w-full rounded-lg border border-white/10 bg-[#080d15] px-3 py-2 text-xs text-white">
                  {partyOptions.map((item) => <option key={item.key} value={item.key}>{item.acronym} · {item.label}</option>)}
                </select>
              </div>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-400">Escaños</div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid stroke="#ffffff14" strokeDasharray="3 3" />
                        <XAxis dataKey="year" tick={{ fill: "#94a3b8", fontSize: 9 }} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 9 }} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: "#111925", border: "1px solid #ffffff20", borderRadius: 10, color: "#fff" }} />
                        <Bar dataKey="seats" name="Escaños" fill={visual.color} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-400">Votos personales sumados por candidatura</div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid stroke="#ffffff14" strokeDasharray="3 3" />
                        <XAxis dataKey="year" tick={{ fill: "#94a3b8", fontSize: 9 }} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 9 }} />
                        <Tooltip contentStyle={{ background: "#111925", border: "1px solid #ffffff20", borderRadius: 10, color: "#fff" }} formatter={(value) => [numberFormat.format(Number(value)), "Votos personales sumados"]} />
                        <Bar dataKey="votesMillions" name="Millones de votos personales" fill={visual.color} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-slate-500">Los votos sumados de candidaturas del Senado no son comparables con porcentajes de voto del Congreso: cada elector puede seleccionar varios candidatos.</p>
            </section>

            <footer className="mt-10 rounded-xl border border-white/10 bg-white/[0.02] p-5 text-xs leading-6 text-slate-400">
              <div className="font-semibold text-slate-200">Fuente y límites de la serie</div>
              <p className="mt-2">Origen de los datos: Ministerio del Interior · Licencia CC BY 4.0 · {data.meta.electionCount} elecciones · 52 provincias · 1977–2023.</p>
              <p>{data.meta.note}</p>
              {data.meta.seatWarningCount > 0 && <p className="mt-2 text-amber-200">Se han detectado {data.meta.seatWarningCount} diferencias entre los escaños agregados por candidatura y las filas de cargos electos. Se conservan ambas cifras oficiales sin ajustes.</p>}
              <div className="mt-3 flex flex-wrap gap-4">
                <a className="text-amber-200 underline underline-offset-4" href={data.meta.resultsSourceUrl} target="_blank" rel="noreferrer">Resultados por candidatura</a>
                <a className="text-amber-200 underline underline-offset-4" href={data.meta.electedSourceUrl} target="_blank" rel="noreferrer">Senadores elegidos</a>
              </div>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
