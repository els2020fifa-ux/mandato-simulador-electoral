import { useState } from "react";
import { CalendarPlus, Megaphone, Mic2, MapPin, Users } from "lucide-react";
import { CAMPAIGN_ACTIVITY_CATALOG, resolveDebate, scheduleCampaignActivity, type CampaignActivity, type CampaignActivityType, type DebateApproach } from "../lib/game/campaign-engine";
import type { CareerState } from "../lib/game/career-engine";

export function CampaignPlanner({ career, onUpdate }: { career: CareerState; onUpdate: (next: CareerState) => void }) {
  const [type, setType] = useState<CampaignActivityType>("debate");
  const [title, setTitle] = useState("Debate electoral");
  const [date, setDate] = useState(career.currentDate);
  const [territory, setTerritory] = useState(career.setup.territoryId);
  const [participants, setParticipants] = useState("Candidaturas principales");
  const [quality, setQuality] = useState(3);
  const [message, setMessage] = useState("");\n  const [approaches, setApproaches] = useState<Record<string, DebateApproach>>({});
  const activities: CampaignActivity[] = career.campaignActivities ?? [];
  const nextElection = career.elections.filter((e) => e.status !== "completed").sort((a,b) => a.date.localeCompare(b.date))[0];
  const pending = activities.filter((a) => a.status === "scheduled");\n  const dueDebates = pending.filter((a) => a.type === "debate" && a.date <= career.currentDate);
  const completed = activities.filter((a) => a.status === "completed");

  function playDebate(activity: CampaignActivity) {\n    try {\n      const approach = approaches[activity.id] ?? "proposals";\n      const result = resolveDebate(activities, activity.id, approach);\n      onUpdate({ ...career, campaignActivities: result.activities, popularity: Math.max(0, Math.min(100, career.popularity + result.popularityImpact)), lastTurnSummary: result.result.summary, events: [{ id: `${activity.id}-result`, date: career.currentDate, title: "Resultado del debate electoral", description: result.result.summary, impact: `Popularidad: ${result.popularityImpact > 0 ? "+" : ""}${result.popularityImpact}` }, ...career.events].slice(0,24) });\n      setMessage(result.result.summary);\n    } catch (error) { setMessage(error instanceof Error ? error.message : "No se ha podido resolver el debate."); }\n  }\n\n  function submit() {
    try {
      if (!nextElection) throw new Error("No hay una próxima cita electoral.");
      const result = scheduleCampaignActivity(activities, { type, title, date, territory, participants, quality }, career.currentDate, nextElection.date, career.treasury);
      onUpdate({ ...career, campaignActivities: result.activities, treasury: result.treasury, lastTurnSummary: `Acto programado: ${title} en ${territory}.` });
      setMessage("Acto añadido a la agenda. El coste ya se ha descontado de la tesorería.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se ha podido programar el acto.");
    }
  }

  return <section className="mt-7 rounded-2xl border border-white/10 bg-[#101722] p-6">
    <div className="flex items-center gap-2 text-amber-300"><Megaphone size={18}/><span className="text-[10px] font-bold tracking-[0.18em]">CAMPAÑA ELECTORAL</span></div>
    <h2 className="mt-3 text-2xl font-black">Agenda de campaña</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Organiza debates, mítines y visitas. Cada acto consume presupuesto y su impacto se aplica cuando llega la fecha programada. La calidad representa cómo sale el acto, no una garantía de éxito.</p>
    <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <label className="text-xs text-slate-400">Tipo de acto<select value={type} onChange={e=>setType(e.target.value as CampaignActivityType)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f19] p-3 text-sm text-white">{Object.entries(CAMPAIGN_ACTIVITY_CATALOG).map(([key,item])=><option key={key} value={key}>{item.label} · {item.cost} puntos</option>)}</select></label>
      <label className="text-xs text-slate-400">Nombre del acto<input value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f19] p-3 text-sm text-white"/></label>
      <label className="text-xs text-slate-400">Fecha<input type="date" min={career.currentDate} max={nextElection?.date} value={date} onChange={e=>setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f19] p-3 text-sm text-white"/></label>
      <label className="text-xs text-slate-400">Territorio<input value={territory} onChange={e=>setTerritory(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f19] p-3 text-sm text-white"/></label>
      <label className="text-xs text-slate-400">Participantes<input value={participants} onChange={e=>setParticipants(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f19] p-3 text-sm text-white"/></label>
      <label className="text-xs text-slate-400">Resultado previsto (1–5)<input type="range" min="1" max="5" value={quality} onChange={e=>setQuality(Number(e.target.value))} className="mt-3 w-full"/><span className="text-amber-200">{quality}/5</span></label>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={submit} className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-4 py-3 text-sm font-bold text-slate-950"><CalendarPlus size={16}/> Programar acto</button><span className="text-xs text-slate-500">Tesorería disponible: {career.treasury}/100</span></div>
    {message && <p role="status" className="mt-3 text-sm text-amber-200">{message}</p>}
    {dueDebates.length > 0 && <div className="mt-6 rounded-xl border border-amber-300/30 bg-amber-300/5 p-4"><h3 className="text-sm font-bold text-amber-200">Debates listos para jugar</h3><p className="mt-1 text-xs text-slate-400">Elige tu estrategia antes de resolver cada debate. El resultado afectará a la popularidad.</p>{dueDebates.map(a=><div key={a.id} className="mt-3 rounded-lg border border-white/10 p-3"><strong className="text-sm">{a.title}</strong><p className="mt-1 text-xs text-slate-400">{a.territory} · {a.participants}</p><div className="mt-3 flex flex-wrap gap-2"><select value={approaches[a.id] ?? "proposals"} onChange={e=>setApproaches(old=>({...old,[a.id]:e.target.value as DebateApproach}))} className="rounded-lg border border-white/10 bg-[#080f19] px-3 py-2 text-xs text-white"><option value="data">Datos y cifras</option><option value="proposals">Propuestas concretas</option><option value="contrast">Contrastar a los rivales</option><option value="dialogue">Diálogo y tono conciliador</option></select><button onClick={()=>playDebate(a)} className="rounded-lg bg-amber-300 px-3 py-2 text-xs font-bold text-slate-950">Jugar debate</button></div></div>)}</div>}\n    <div className="mt-7 grid gap-6 lg:grid-cols-2">
      <div><h3 className="flex items-center gap-2 text-sm font-bold"><CalendarPlus size={16}/> Próximos actos ({pending.length})</h3>{pending.length ? <div className="mt-3 space-y-3">{pending.sort((a,b)=>a.date.localeCompare(b.date)).map(a=><div key={a.id} className="rounded-xl border border-white/10 bg-black/10 p-4"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{a.title}</strong><span className="text-xs text-amber-200">{a.date}</span></div><p className="mt-1 text-xs text-slate-400">{CAMPAIGN_ACTIVITY_CATALOG[a.type].label} · {a.territory} · {a.participants}</p><p className="mt-2 text-xs text-slate-500">Coste: {a.cost} · {a.type === "debate" ? (a.date <= career.currentDate ? "Listo para jugar" : "Se resolverá cuando llegue la fecha") : `Impacto previsto: ${a.popularityImpact > 0 ? "+" : ""}${a.popularityImpact} popularidad`}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-500">Todavía no hay actos programados.</p>}</div>
      <div><h3 className="flex items-center gap-2 text-sm font-bold"><Mic2 size={16}/> Actos celebrados ({completed.length})</h3>{completed.length ? <div className="mt-3 space-y-3">{completed.slice().reverse().map(a=><div key={a.id} className="rounded-xl border border-white/10 bg-black/10 p-4"><strong className="text-sm">{a.title}</strong><p className="mt-1 text-xs text-slate-400">{a.date} · {a.territory}</p><p className="mt-2 text-xs text-emerald-200">Impacto aplicado: {a.popularityImpact > 0 ? "+" : ""}{a.popularityImpact} popularidad</p>{a.debateResult && <p className="mt-1 text-xs text-slate-300">{a.debateResult.summary}</p>}</div>)}</div> : <p className="mt-3 text-sm text-slate-500">Aún no se ha celebrado ningún acto.</p>}</div>
    </div>
  </section>;
}
