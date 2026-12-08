import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, FlaskConical } from "lucide-react";
import { majority } from "@/lib/game/engine";
import { POLL_NOTICE } from "@/lib/game/polls";
import type { GameState } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { Card, Dot, Empty, Title } from "./ui";

const num = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Sondeos simulados: ficha técnica, intención directa, estimación, variación y escaños proyectados. Solo lee el estado. */
export function PollsCard({ s, className }: { s: GameState; className: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const polls = s.polls;
  const index = picked === null || picked >= polls.length ? polls.length - 1 : picked;
  const poll = polls[index];
  const data = polls.map((p, i) => ({ label: p.label, i, ...p.values }));
  if (!poll) return <Card className={className}><Title hint="Simulación">Sondeos de intención de voto</Title><Empty>Todavía no se ha publicado ningún sondeo en esta campaña.</Empty></Card>;
  const sorted = [...s.parties].sort((a, b) => (poll.values[b.id] ?? 0) - (poll.values[a.id] ?? 0));
  const hasSheet = poll.sample !== undefined;
  const abstention = poll.turnout !== undefined ? 100 - poll.turnout : undefined;
  return (
    <Card className={className}>
      <Title hint="Simulación de la partida"><span className="flex items-center gap-2"><FlaskConical className="size-4 text-primary" />Sondeos de intención de voto</span></Title>
      <div className="poll-browser">
        <button type="button" aria-label="Sondeo anterior" disabled={index <= 0} onClick={() => setPicked(index - 1)}><ChevronLeft className="size-4" /></button>
        <div className="min-w-0">
          <strong className="truncate">{poll.pollster ?? "Sondeo sin ficha"}</strong>
          <span>{poll.week !== undefined ? `Semana ${poll.week}` : poll.label}{poll.label.includes("debate") ? " · tras el debate" : ""}{poll.date ? ` · campo hasta ${fmtDate(poll.date)}` : ""} · {index + 1}/{polls.length}</span>
        </div>
        <button type="button" aria-label="Sondeo siguiente" disabled={index >= polls.length - 1} onClick={() => setPicked(index + 1 >= polls.length - 1 ? null : index + 1)}><ChevronRight className="size-4" /></button>
      </div>
      {hasSheet ? (
        <dl className="poll-sheet" aria-label="Ficha técnica">
          <div><dt>Muestra</dt><dd>{poll.sample!.toLocaleString("es-ES")}<small> entrevistas</small></dd></div>
          <div><dt>Margen de error</dt><dd>±{num(poll.margin ?? 0)}<small> pt · 95 %</small></dd></div>
          <div><dt>Participación est.</dt><dd>{num(poll.turnout ?? 0)}<small> %</small></dd></div>
          <div><dt>Indecisos</dt><dd>{num(poll.undecided ?? 0)}<small> %</small></dd></div>
        </dl>
      ) : <p className="poll-note">Sondeo de una versión anterior de la partida: se conserva la estimación, pero no tiene ficha técnica.</p>}
      <div className="poll-table-wrap">
        <table className="poll-table">
          <thead><tr><th scope="col">Candidatura</th><th scope="col">Directa</th><th scope="col">Estimación</th><th scope="col">Var.</th><th scope="col">Escaños</th></tr></thead>
          <tbody>
            {sorted.map((p) => {
              const d = poll.delta?.[p.id];
              return (
                <tr key={p.id} className={p.isPlayer ? "poll-me" : undefined}>
                  <th scope="row"><Dot color={p.color} /><span>{p.abbr}{p.isPlayer ? " (tú)" : ""}</span></th>
                  <td>{poll.intention ? `${num(poll.intention[p.id] ?? 0)} %` : "—"}</td>
                  <td className="poll-estimate">{poll.values[p.id] !== undefined ? `${num(poll.values[p.id]!)} %` : "—"}</td>
                  <td className={cn(d === undefined || d === 0 ? "trend-neutral" : d > 0 ? "delta-up" : "delta-down")}>{d === undefined ? "—" : `${d > 0 ? "+" : ""}${num(d)}`}</td>
                  <td>{poll.seats ? poll.seats[p.id] ?? 0 : "—"}</td>
                </tr>
              );
            })}
            {hasSheet && poll.undecided !== undefined && abstention !== undefined ? <>
              <tr className="poll-aux"><th scope="row"><span>Indecisos</span></th><td>{num(poll.undecided)} %</td><td colSpan={3}>repartidos en la estimación</td></tr>
              <tr className="poll-aux"><th scope="row"><span>No votaría</span></th><td>{num(abstention)} %</td><td colSpan={3}>fuera de la estimación</td></tr>
            </> : null}
          </tbody>
        </table>
      </div>
      <p className="poll-note">
        {hasSheet ? <>«Directa» es el porcentaje sobre toda la muestra; «Estimación» reparte indecisos y suma 100 % del voto a candidaturas. {poll.method ? `Entrevista: ${poll.method.toLowerCase()}. ` : ""}Margen calculado sobre {poll.effectiveSample?.toLocaleString("es-ES")} entrevistas con voto decidido. Escaños proyectados provincia a provincia con D'Hondt{poll.seats ? ` · mayoría ${majority(s)}` : ""}. </> : null}
        {POLL_NOTICE}
      </p>
      <h3 className="poll-subtitle">Evolución de la estimación</h3>
      {data.length < 2 ? <Empty>La evolución aparecerá cuando se publique el segundo sondeo.</Empty> : (
        <div className="h-44 poll-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: -24, right: 8, top: 4 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="i" tickFormatter={(i: number) => polls[i]?.label.replace(" debate", "*") ?? ""} tick={{ fontSize: 10, fill: "currentColor" }} />
              <YAxis tick={{ fontSize: 10, fill: "currentColor" }} unit="%" />
              <Tooltip labelFormatter={(i) => { const p = polls[Number(i)]; return p ? `${p.label}${p.pollster ? ` · ${p.pollster}` : ""}` : ""; }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
              {s.parties.map((p) => <Line key={p.id} dataKey={p.id} name={p.abbr} stroke={p.color} strokeWidth={p.isPlayer ? 3 : 1.5} dot={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}