import { useState, type ReactNode } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CAMPAIGN_KINDS, CHANNELS, ISSUES, SECTORS, ideologyLabel } from "@/lib/game/data";
import { ACTIONS, RALLY, actionCost, canDo, goalProgress, debateWeeks, debateWinChance, fmtMoney, majority, nationalShares, pactAffinity, partyById, player, projectSeats, regionShares, totalSeats, type ActionId, type ActionOutcome } from "@/lib/game/engine";
import type { ActionChoice, Channel, GameState, MediaTone, RallySize, Sector } from "@/lib/game/types";
import { electoralMapReading } from "@/lib/game/electoralMap";
import { seatRaces, type SeatRace } from "@/lib/game/seatRace";
import { cn } from "@/lib/utils";
import { Btn, Card, Dot, Empty, Meter, Stat, Title, fmtInt, fmtPct } from "./ui";
import { Hemicycle } from "./Hemicycle";
import { AlertTriangle, ArrowLeft, ArrowRight, BatteryCharging, CalendarDays, Check, Handshake, MapPin, Megaphone, Mic2, Newspaper, Radio, Target, TrendingDown, TrendingUp, UsersRound, WalletCards } from "lucide-react";
import { Situation } from "./Situation";
import { ProvinceMap } from "./ProvinceMap";
import { PollsCard } from "./Polls";

function pollDelta(s: GameState, partyId: string): number | null {
  const current = s.polls.at(-1)?.values[partyId];
  const previous = s.polls.at(-2)?.values[partyId];
  return current === undefined || previous === undefined ? null : current - previous;
}

function Delta({ value, suffix = "pt" }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="trend-neutral">Sin sondeo anterior</span>;
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : null;
  return <span className={cn("delta", value > 0 ? "delta-up" : value < 0 ? "delta-down" : "trend-neutral")}>{Icon ? <Icon className="size-3.5" /> : null}{value > 0 ? "+" : ""}{value.toFixed(1).replace(".", ",")} {suffix}</span>;
}

export function Panel({ s, onEndWeek, onNavigate }: { s: GameState; onEndWeek: () => void; onNavigate: (tab: "acciones" | "mapa" | "noticias") => void }) {
  const me = player(s);
  const shares = nationalShares(s);
  const proj = projectSeats(s);
  const sorted = [...s.parties].sort((a, b) => (shares[b.id] ?? 0) - (shares[a.id] ?? 0));
  const last = s.week >= s.totalWeeks;
  const debates = debateWeeks(s);
  const nextDebate = debates.find((w) => w >= s.week);
  const myDelta = pollDelta(s, me.id);
  const completedGoals = s.goals.filter((g) => goalProgress(s, g)).length;
  return (
    <div className="command-grid">
      <div className="command-scene"><Situation s={s} title="Centro de mando" subtitle={last ? "La campaña entra en su recta final. El próximo movimiento decide tu llegada a las urnas." : "El pulso del país, la carrera por los escaños y tu próxima decisión."} /></div>
      <Card className="command-agenda">
        <div className="campaign-week-heading">
          <div><span>{CAMPAIGN_KINDS[s.campaignKind].label}</span><strong>Semana {s.week}<small> / {s.totalWeeks}</small></strong></div>
          <Dot color={me.color} className="size-5" />
        </div>
        <ol className="campaign-calendar" aria-label="Calendario de campaña">
          {Array.from({ length: s.totalWeeks }, (_, i) => i + 1).map((week) => <li key={week} className={cn(week < s.week && "week-past", week === s.week && "week-current", debates.includes(week) && "week-debate")} aria-current={week === s.week ? "step" : undefined}><span>{week}</span>{debates.includes(week) ? <Mic2 className="size-3" aria-label="Semana con debate" /> : null}</li>)}
        </ol>
        <div className="campaign-deadline"><CalendarDays className="size-4 text-primary" /><span>{last ? "Las urnas se abren al cerrar esta semana" : `Quedan ${s.totalWeeks - s.week + 1} semanas de campaña`}</span></div>
        <div className="resource-ledger">
          <div><WalletCards className="size-4 text-primary" /><span>Fondos</span><strong>{fmtMoney(s.money)}</strong></div>
          <div><BatteryCharging className="size-4 text-primary" /><span>Energía</span><strong>{s.energy}<small>{s.energy > s.maxEnergy + s.prep.team * 10 ? ` · base ${s.maxEnergy + s.prep.team * 10}` : ` / ${s.maxEnergy + s.prep.team * 10}`}</small></strong></div>
          <div><UsersRound className="size-4 text-primary" /><span>Popularidad</span><strong>{Math.round(s.popularity)}<small> / 100</small></strong></div>
        </div>
        <div className="next-milestone"><Mic2 className="size-4" /><p>{nextDebate ? <><b>Próximo debate · semana {nextDebate}</b><span>{Math.round(debateWinChance(s) * 100)} % de opciones por bloque · ensayo {s.prep.debate}/3</span></> : <><b>Debates celebrados</b><span>La campaña continúa hasta el cierre de urnas.</span></>}</p></div>
        {s.pendingEvent || s.debate ? <div className="pending-decision" role="status"><AlertTriangle className="size-4" /><span>{s.debate ? "Debate en curso: elige tu intervención." : `Decisión pendiente: ${s.pendingEvent?.title}`}</span></div> : null}
        <Btn className="mt-3 w-full" onClick={onEndWeek} disabled={!!s.pendingEvent || !!s.debate}>{last ? "Cerrar campaña e ir a las urnas" : "Resolver y terminar semana"}</Btn>
      </Card>
      <Card className="command-goals">
        <Title hint={`${completedGoals}/${s.goals.length} cumplidos · cierre semanal`}>Objetivos del equipo</Title>
        {s.goals.length ? (
          <ul className="weekly-objectives">
            {s.goals.map((g) => {
              const ok = goalProgress(s, g);
              return <li key={g.id} className={ok ? "objective-done" : undefined}><span className="objective-check">{ok ? <Check className="size-4" /> : <Target className="size-4" />}</span><span>{g.text}</span><small>{g.reward === "energia" ? "+15 energía" : "+2 popularidad"}</small></li>;
            })}
          </ul>
        ) : <Empty>Los objetivos aparecen al empezar cada semana.</Empty>}
      </Card>
      <Card className="command-rivals">
        <Title hint="Semana anterior">Movimientos rivales</Title>
        {s.rivalMoves.length ? (
          <ul className="rival-activity">
            {s.rivalMoves.map((m) => { const p = partyById(s, m.partyId); return <li key={m.partyId}><Dot color={p?.color ?? "#888"} /><div><strong>{p?.abbr ?? "Rival"}</strong><span>{m.text}</span></div></li>; })}
          </ul>
        ) : <Empty>Los rivales moverán ficha al terminar la primera semana.</Empty>}
      </Card>
      <Card className="command-seats">
        <Title hint={`Seguimiento interno · mayoría ${majority(s)}`}>Situación electoral</Title>
        <div className="support-headline"><div><span>Tu apoyo estimado</span><strong>{fmtPct((shares[me.id] ?? 0) * 100)}</strong></div><div><Delta value={myDelta} /><small>entre los dos últimos sondeos</small></div></div>
        <Hemicycle seats={proj} parties={s.parties} total={totalSeats(s)} />
        <ul className="party-standings">
          {sorted.map((p) => {
            const delta = pollDelta(s, p.id);
            return <li key={p.id}><Dot color={p.color} /><span className="party-standing-name">{p.abbr}{p.isPlayer ? " (tú)" : ""}</span><span className="party-standing-share">{fmtPct((shares[p.id] ?? 0) * 100)}<Delta value={delta} /></span><strong>{proj[p.id] ?? 0}<small> esc.</small></strong></li>;
          })}
        </ul>
      </Card>
      <PollsCard s={s} className="command-polls" />
      <Card className="command-news">
        <Title hint="Actualidad simulada"><span className="flex items-center gap-2"><Newspaper className="size-4 text-primary" />El pulso político</span></Title>
        <ul className="news-feed">{s.news.slice(0, 3).map((n) => <li key={n.id} className={`news-${n.tone}`}><span className="news-dateline">{n.label}</span><h3 className="font-display font-semibold">{n.title}</h3><p className="mt-1 text-xs text-muted-foreground">{n.body}</p></li>)}</ul>
        <Btn variant="ghost" className="mt-3 w-full" onClick={() => onNavigate("noticias")}>Toda la actualidad <ArrowRight className="size-4" /></Btn>
      </Card>
      <section className="command-priority">
        <Title>Próximo movimiento</Title>
        <div className="grid gap-2 sm:grid-cols-2"><Btn variant="soft" onClick={() => onNavigate("acciones")}><Target className="size-4" />Preparar acción de campaña<ArrowRight className="size-4" /></Btn><Btn variant="ghost" onClick={() => onNavigate("mapa")}><MapPin className="size-4" />Examinar escaños en disputa<ArrowRight className="size-4" /></Btn></div>
      </section>
    </div>
  );
}

const selectCls = "campaign-select";
const TONES: { id: MediaTone; label: string; detail: string }[] = [
  { id: "propositivo", label: "Propositivo", detail: "Puede destacar o pasar desapercibida" },
  { id: "ataque", label: "Ataque", detail: "Mayor riesgo y +5 de energía" },
  { id: "defensivo", label: "Prudente", detail: "Efecto pequeño y +1 popularidad" },
];
const ACTION_META: Record<ActionId, { category: string; icon: typeof Target }> = {
  mitin: { category: "Territorio", icon: Megaphone }, visita: { category: "Territorio", icon: MapPin },
  publicidad: { category: "Medios", icon: Radio }, entrevista: { category: "Medios", icon: Mic2 },
  propuesta: { category: "Programa", icon: Newspaper }, sectorial: { category: "Programa", icon: UsersRound },
  redes: { category: "Medios", icon: TrendingUp }, alianza: { category: "Estrategia", icon: Handshake },
  preparar: { category: "Equipo", icon: BatteryCharging }, recaudar: { category: "Finanzas", icon: WalletCards },
};

function ChoiceGrid<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; detail: string; meta?: string; warning?: boolean }[]; onChange: (value: T) => void }) {
  return <div className="choice-field"><span className="choice-label">{label}</span><div className="choice-grid">{options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={cn("choice-option", o.warning && "choice-risk")}><strong>{o.label}</strong><span>{o.detail}</span>{o.meta ? <small>{o.meta}</small> : null}</button>)}</div></div>;
}

function actionRisk(s: GameState, id: ActionId, c: ActionChoice, target: string | undefined): string {
  if (id === "mitin") {
    const repetitions = target ? s.weekly[`mitin:${target}`] ?? 0 : 0;
    if (c.size === "grande") return `Un gran acto con poca base local puede fracasar.${repetitions ? " Además, repetir provincia reduce el efecto." : ""}`;
    return repetitions ? "Ya hubo un mitin aquí esta semana: el efecto será menor." : "El efecto depende del carisma, la popularidad y el tamaño del acto.";
  }
  if (id === "publicidad") {
    const saturation = s.saturation[c.channel ?? "tv"] ?? 0;
    return saturation ? `Canal saturado ${saturation} ${saturation === 1 ? "vez" : "veces"}: la próxima inserción rinde menos. La saturación baja al cerrar la semana.` : "Sin saturación acumulada en este canal. El resultado puede variar.";
  }
  if (id === "entrevista") return c.tone === "ataque" ? "El ataque puede marcar la agenda o costarte apoyo y popularidad." : c.tone === "defensivo" ? "Evita el resultado negativo, pero tiene un efecto electoral pequeño." : "El resultado depende del debate del líder, la popularidad y el encaje del tema.";
  if (id === "redes") return "Resultado incierto: puede hacerse viral o generar una polémica con pérdida de apoyo.";
  if (id === "alianza") return "El otro partido puede rechazar. Un rechazo resta popularidad; la afinidad mejora las opciones.";
  if (id === "recaudar") return "El ingreso depende de la gestión y es variable. Siempre resta 1 de popularidad.";
  if (id === "propuesta") return (target && (s.weekly[`prop:${target}`] ?? 0) > 0) ? "Ya presentaste este tema esta semana: repetirlo reduce el efecto." : "Funciona mejor donde el tema es prioritario y tu postura encaja.";
  if (id === "sectorial") return "El efecto depende del número de circunscripciones donde ese colectivo es prioritario.";
  if (id === "preparar") return c.focus === "equipo" ? "La energía adicional estará disponible a partir de la próxima semana." : "El ensayo mejora las opciones por bloque y se consume al celebrarse el próximo debate.";
  return "Efecto territorial pequeño y aumento de popularidad.";
}

function choiceSummary(s: GameState, id: ActionId, c: ActionChoice, target: string | undefined): string {
  const region = target ? s.regions.find((r) => r.id === target)?.name : undefined;
  if (id === "mitin") return `${RALLY[c.size ?? "mediano"].label} · ${region ?? "Sin provincia"}`;
  if (id === "visita") return region ?? "Sin provincia";
  if (id === "publicidad") return `${CHANNELS[c.channel ?? "tv"].label}${c.channel === "exterior" ? ` · ${region ?? "Sin provincia"}` : ""}`;
  if (id === "entrevista" || id === "propuesta") return `${ISSUES.find((i) => i.id === target)?.label ?? "Sin tema"}${id === "entrevista" ? ` · ${TONES.find((t) => t.id === (c.tone ?? "propositivo"))?.label}` : ""}`;
  if (id === "sectorial") return SECTORS[c.sector ?? "agrario"].label;
  if (id === "alianza") return target ? partyById(s, target)?.name ?? "Partido no disponible" : "Sin partido";
  if (id === "preparar") return c.focus === "equipo" ? "Ampliar equipo" : "Ensayar debate";
  return id === "recaudar" ? "Encuentro con donantes" : "Difusión nacional";
}

function ResultMetric({ label, before, after, format }: { label: string; before: number; after: number; format: (n: number) => string }) {
  const change = after - before;
  return <div><dt>{label}</dt><dd>{format(after)}</dd><span>{format(before)} antes · <b className={change > 0 ? "text-success" : change < 0 ? "text-destructive" : ""}>{change > 0 ? "+" : ""}{format(change)}</b></span></div>;
}

export function Actions({ s, onAction }: { s: GameState; onAction: (id: ActionId, target: string | undefined, choice: ActionChoice) => ActionOutcome }) {
  const [selected, setSelected] = useState<ActionId>("mitin");
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Partial<Record<ActionId, ActionChoice>>>({});
  const [stage, setStage] = useState<"edit" | "confirm" | "result">("edit");
  const [result, setResult] = useState<{ before: GameState; outcome: ActionOutcome } | null>(null);
  const me = player(s);
  const rivals = s.parties.filter((p) => !p.isPlayer && !p.allied);
  const regions = [...s.regions].sort((a, b) => b.seats - a.seats);
  const setC = (id: ActionId, c: ActionChoice) => { setChoices((x) => ({ ...x, [id]: { ...x[id], ...c } })); setStage("edit"); setResult(null); };
  const regionOptions = regions.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.seats} escaños · {fmtPct((regionShares(s, r.id)[me.id] ?? 0) * 100, 0)}</option>);
  const a = ACTIONS.find((action) => action.id === selected) ?? ACTIONS[0]!;
  const c: ActionChoice = { ...(a.id === "mitin" ? { size: "mediano" as const } : {}), ...(a.id === "publicidad" ? { channel: "tv" as const } : {}), ...(a.id === "entrevista" ? { tone: "propositivo" as const } : {}), ...(a.id === "sectorial" ? { sector: "agrario" as const } : {}), ...(a.id === "preparar" ? { focus: "debate" as const } : {}), ...choices[a.id] };
  const blocked = canDo(s, a, c);
  const price = actionCost(a, c);
  const def = a.target === "region" ? regions[0]?.id : a.target === "issue" ? ISSUES[0]?.id : a.target === "party" ? rivals[0]?.id : a.id === "publicidad" ? regions[0]?.id : undefined;
  const target = targets[a.id] ?? def;
  const missing = a.target === "party" && !target;
  const finalChoice: ActionChoice = a.id === "publicidad" && c.channel === "exterior" && target ? { ...c, region: target } : c;
  const uses = s.weekly[a.id] ?? 0;
  const shares = nationalShares(s);
  const Icon = ACTION_META[a.id].icon;
  const chooseAction = (id: ActionId) => { setSelected(id); setStage("edit"); setResult(null); };
  const resolve = () => {
    const outcome = onAction(a.id, target, finalChoice);
    setResult({ before: s, outcome });
    setStage("result");
  };
  return (
    <div className="campaign-actions-screen">
      <header className="campaign-actions-heading">
        <div><span className="section-kicker">Semana {s.week} · sala de campaña</span><h1 className="font-display text-3xl font-bold">Decisiones electorales</h1><p>Compara el gasto, configura la jugada y resuélvela. Cada efecto depende de las reglas actuales de la partida.</p></div>
        <div className="campaign-resource-strip"><Stat label="Fondos" value={fmtMoney(s.money)} /><Stat label="Energía" value={s.energy} sub={s.energy > s.maxEnergy + s.prep.team * 10 ? `Incluye bonificación · base ${s.maxEnergy + s.prep.team * 10}` : `Base ${s.maxEnergy + s.prep.team * 10}`} /><Stat label="Popularidad" value={Math.round(s.popularity)} /><Stat label="Apoyo" value={fmtPct((shares[me.id] ?? 0) * 100)} /></div>
      </header>
      <div className="action-layout">
        <Card className="action-index">
          <Title hint={`${ACTIONS.length} disponibles`}>Agenda de acciones</Title>
          <div className="action-index-grid">{ACTIONS.map((action) => {
            const ActionIcon = ACTION_META[action.id].icon;
            const used = s.weekly[action.id] ?? 0;
            return <button key={action.id} type="button" aria-pressed={selected === action.id} onClick={() => chooseAction(action.id)}><ActionIcon className="size-4" /><span><strong>{action.name}</strong><small>{action.limit ? `${used}/${action.limit} esta semana` : used ? `${used} realizadas` : ACTION_META[action.id].category}</small></span><ArrowRight className="size-3.5" /></button>;
          })}</div>
        </Card>
        <section className="action-workspace game-panel" aria-label={`Configurar ${a.name}`}>
          <header className="action-workspace-heading"><span className="action-icon"><Icon className="size-5" /></span><div><span>{ACTION_META[a.id].category}</span><h2 className="font-display text-2xl font-semibold">{a.name}</h2></div><span className="action-stage">{stage === "edit" ? "1 · Preparar" : stage === "confirm" ? "2 · Confirmar" : "3 · Resultado"}</span></header>
          {stage === "result" && result ? (() => {
            const after = result.outcome.state;
            const beforeSupport = (nationalShares(result.before)[me.id] ?? 0) * 100;
            const afterSupport = (nationalShares(after)[me.id] ?? 0) * 100;
            return <div className={cn("action-outcome", `outcome-${result.outcome.tone}`)} aria-live="polite"><span className="section-kicker">Acción resuelta</span><h3>{result.outcome.title}</h3><p>{result.outcome.detail}</p><dl className="outcome-metrics"><ResultMetric label="Apoyo" before={beforeSupport} after={afterSupport} format={(n) => fmtPct(n)} /><ResultMetric label="Fondos" before={result.before.money} after={after.money} format={(n) => fmtMoney(n)} /><ResultMetric label="Energía" before={result.before.energy} after={after.energy} format={(n) => fmtInt(n)} /><ResultMetric label="Popularidad" before={result.before.popularity} after={after.popularity} format={(n) => fmtInt(n)} /></dl><p className="outcome-note">Los cambios de apoyo son variaciones relativas del modelo; el próximo sondeo puede añadir margen aleatorio.</p><Btn onClick={() => { setStage("edit"); setResult(null); }}>Planificar otra acción <ArrowRight className="size-4" /></Btn></div>;
          })() : stage === "confirm" ? (
            <div className="action-confirm">
              <button type="button" className="action-back" onClick={() => setStage("edit")}><ArrowLeft className="size-4" />Volver a la configuración</button>
              <span className="section-kicker">Revisa antes de gastar</span><h3>{a.name}</h3><p className="confirm-choice">{choiceSummary(s, a.id, c, target)}</p>
              <dl className="confirm-ledger"><div><dt>Coste</dt><dd>{price.cost ? fmtMoney(price.cost) : "Gratis"}</dd></div><div><dt>Energía</dt><dd>−{price.energy}</dd></div><div><dt>Fondos después</dt><dd>{fmtMoney(s.money - price.cost)}</dd></div><div><dt>Energía después</dt><dd>{s.energy - price.energy}</dd></div></dl>
              <div className="action-risk"><AlertTriangle className="size-4" /><p><b>Efecto e incertidumbre</b><span>{actionRisk(s, a.id, c, target)}</span></p></div>
              <p className="confirm-description">{a.desc}</p>
              {blocked || missing ? <p className="action-blocked" role="status">{blocked ?? "Elige un partido disponible"}</p> : null}
              <div className="confirm-buttons"><Btn variant="ghost" onClick={() => setStage("edit")}>Seguir preparando</Btn><Btn disabled={!!blocked || missing} onClick={resolve}>Confirmar y resolver <Check className="size-4" /></Btn></div>
            </div>
          ) : (
            <div className="action-config">
              <p className="action-description">{a.desc}</p>
              {a.id === "mitin" ? <ChoiceGrid label="Tamaño del acto" value={c.size ?? "mediano"} onChange={(size) => setC("mitin", { size })} options={(Object.keys(RALLY) as RallySize[]).map((k) => ({ id: k, label: RALLY[k].label, detail: k === "pequeno" ? "Menor alcance y exposición" : k === "mediano" ? "Impacto territorial estándar" : "Máxima intensidad; riesgo con poca base", meta: `${fmtMoney(RALLY[k].cost)} · ${RALLY[k].energy} energía`, warning: k === "grande" }))} /> : null}
              {a.id === "publicidad" ? <ChoiceGrid label="Canal publicitario" value={c.channel ?? "tv"} onChange={(channel) => setC("publicidad", { channel })} options={(Object.keys(CHANNELS) as Channel[]).map((k) => ({ id: k, label: CHANNELS[k].label, detail: `${CHANNELS[k].hint}${(s.saturation[k] ?? 0) > 0 ? ` · saturación ${s.saturation[k]}` : ""}`, meta: `${fmtMoney(CHANNELS[k].cost)} · ${CHANNELS[k].energy} energía`, warning: (s.saturation[k] ?? 0) > 0 }))} /> : null}
              {a.id === "entrevista" ? <ChoiceGrid label="Tono de la entrevista" value={c.tone ?? "propositivo"} onChange={(tone) => setC("entrevista", { tone })} options={TONES.map((tone) => ({ ...tone, meta: `${fmtMoney(actionCost(a, { ...c, tone: tone.id }).cost)} · ${actionCost(a, { ...c, tone: tone.id }).energy} energía`, warning: tone.id === "ataque" }))} /> : null}
              {a.id === "sectorial" ? <ChoiceGrid label="Colectivo" value={c.sector ?? "agrario"} onChange={(sector) => setC("sectorial", { sector })} options={(Object.keys(SECTORS) as Sector[]).map((k) => ({ id: k, label: SECTORS[k].label, detail: ISSUES.find((i) => i.id === SECTORS[k].issue)?.label ?? "", meta: `${s.regions.filter((r) => r.priority === SECTORS[k].issue).length} circunscripciones prioritarias` }))} /> : null}
              {a.id === "preparar" ? <ChoiceGrid label="Inversión del equipo" value={c.focus ?? "debate"} onChange={(focus) => setC("preparar", { focus })} options={[{ id: "debate" as const, label: `Ensayar debate · ${s.prep.debate}/3`, detail: "Mejora las opciones en cada bloque del próximo debate", meta: `${fmtMoney(price.cost)} · ${price.energy} energía` }, { id: "equipo" as const, label: `Ampliar equipo · ${s.prep.team}/3`, detail: "+10 de energía semanal desde la semana siguiente", meta: `${fmtMoney(price.cost)} · ${price.energy} energía` }]} /> : null}
              {a.target || (a.id === "publicidad" && c.channel === "exterior") ? <label className="target-field"><span>{a.target === "party" ? "Partido con el que negociar" : a.target === "issue" ? "Tema de la intervención" : "Circunscripción de destino"}</span><select aria-label={`Destino de ${a.name}`} value={target ?? ""} onChange={(e) => { setTargets((t) => ({ ...t, [a.id]: e.target.value })); setStage("edit"); setResult(null); }} className={selectCls}>{a.target === "region" || (a.id === "publicidad" && c.channel === "exterior") ? regionOptions : null}{a.target === "issue" ? ISSUES.map((i) => <option key={i.id} value={i.id}>{i.label}</option>) : null}{a.target === "party" ? (rivals.length ? rivals.map((p) => <option key={p.id} value={p.id}>{p.name} · afinidad {Math.round(pactAffinity(me, p) * 100)} %</option>) : <option value="">Sin partidos disponibles</option>) : null}</select></label> : null}
              <div className="action-risk"><AlertTriangle className="size-4" /><p><b>Riesgo y rendimiento</b><span>{actionRisk(s, a.id, c, target)}</span></p></div>
              <dl className="action-cost-ledger"><div><dt>Coste</dt><dd>{price.cost ? fmtMoney(price.cost) : "Gratis"}</dd><span>Quedan {fmtMoney(s.money - price.cost)}</span></div><div><dt>Energía</dt><dd>{price.energy}</dd><span>Quedan {s.energy - price.energy}</span></div><div><dt>Uso semanal</dt><dd>{uses}{a.limit ? ` / ${a.limit}` : ""}</dd><span>{a.limit ? "Límite de esta acción" : "Sin límite específico"}</span></div></dl>
              {blocked || missing ? <p className="action-blocked" role="status">{blocked ?? "Elige un partido disponible"}</p> : null}
              <Btn className="w-full" disabled={!!blocked || missing} onClick={() => setStage("confirm")}>Revisar y confirmar <ArrowRight className="size-4" /></Btn>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const fmtRange = (v: [number, number]) => (v[1] <= 500 ? "menos de 500" : `≈ ${fmtInt(v[0])}–${fmtInt(v[1])}`);
const RACE_LABEL: Record<SeatRace["status"], string> = { objetivo: "Escaño a tu alcance", riesgo: "Escaño en riesgo", seguro: "Estable", lejos: "Lejos" };
function RaceList({ s, onPick }: { s: GameState; onPick: (rid: string) => void }) {
  const races = seatRaces(s).filter((r) => r.status === "objetivo" || r.status === "riesgo");
  if (!races.length) return <Empty>Ningún último escaño está ahora a menos de un 3 % de los votos estimados.</Empty>;
  return (
    <ul className="space-y-2">
      {races.slice(0, 12).map((r) => {
        const last = partyById(s, r.lastSeatParty);
        return (
          <li key={r.regionId}>
            <button type="button" onClick={() => onPick(r.regionId)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-secondary/60 p-3 text-left">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{r.name} · {r.seats} esc.</span>
                <span className="block text-xs text-muted-foreground">{r.status === "objetivo" ? `Último escaño: ${last?.abbr ?? "—"}. Te faltan ${fmtRange(r.votes)} votos` : `Defiendes el último escaño con ${fmtRange(r.votes)} votos de margen`}</span>
              </span>
              <span className={cn("text-right text-[11px]", r.status === "riesgo" ? "text-destructive" : "text-success")}>{RACE_LABEL[r.status]}<br /><span className="text-muted-foreground">confianza {r.confidence}</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function QuickAction({ s, regionId, onQuick }: { s: GameState; regionId: string; onQuick: (id: ActionId, region: string) => ActionOutcome }) {
  const [id, setId] = useState<"mitin" | "visita" | null>(null);
  const [result, setResult] = useState<ActionOutcome | null>(null);
  const region = s.regions.find((r) => r.id === regionId);
  if (result) return <div className="quick-action quick-result" aria-live="polite"><strong>{result.title}</strong><p>{result.detail}</p><Btn variant="ghost" onClick={() => setResult(null)}>Preparar otra acción</Btn></div>;
  if (!id) return <div className="quick-action"><span>Acción territorial · se configura antes de resolver</span><div><Btn variant="soft" onClick={() => setId("mitin")}>Preparar mitin aquí</Btn><Btn variant="ghost" onClick={() => setId("visita")}>Preparar visita</Btn></div></div>;
  const a = ACTIONS.find((action) => action.id === id)!;
  const choice: ActionChoice = id === "mitin" ? { size: "mediano" } : {};
  const price = actionCost(a, choice);
  const blocked = canDo(s, a, choice);
  return <div className="quick-action"><span>{id === "mitin" ? "Mitin mediano" : "Visita regional"} · {region?.name}</span><dl><div><dt>Coste</dt><dd>{fmtMoney(price.cost)}</dd></div><div><dt>Energía</dt><dd>{price.energy}</dd></div></dl><p>{actionRisk(s, id, choice, regionId)}</p>{blocked ? <p className="action-blocked">{blocked}</p> : null}<div><Btn variant="ghost" onClick={() => setId(null)}>Cancelar</Btn><Btn disabled={!!blocked} onClick={() => { setResult(onQuick(id, regionId)); setId(null); }}>Confirmar y resolver</Btn></div></div>;
}

export function MapView({ s, onQuick }: { s: GameState; onQuick?: (id: ActionId, region: string) => ActionOutcome }) {
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<"mapa" | "objetivos">("mapa");
  const campaign = s.phase === "campana";
  const region = s.regions.find((r) => r.id === sel);
  const res = !campaign && sel ? s.results?.regions[sel] : undefined;
  const reading = sel ? electoralMapReading(s, sel) : undefined;
  const me = player(s);
  const shares = sel ? regionShares(s, sel) : {};
  const rows = [...s.parties].sort((a, b) => (res ? (res.votes[b.id] ?? 0) - (res.votes[a.id] ?? 0) : (shares[b.id] ?? 0) - (shares[a.id] ?? 0)));
  return (
    <div className="space-y-4">
      {campaign ? <div role="group" aria-label="Vista del mapa" className="map-view-switch"><button type="button" aria-pressed={view === "mapa"} onClick={() => setView("mapa")}>Mapa y estimaciones</button><button type="button" aria-pressed={view === "objetivos"} onClick={() => setView("objetivos")}>Escaños en disputa</button></div> : null}
      {campaign && view === "objetivos" ? (
        <Card className="p-3">
          <Title hint="Estimación con margen de ±1,5 pt">Escaños en disputa</Title>
          <RaceList s={s} onPick={(rid) => { setSel(rid); setView("mapa"); }} />
        </Card>
      ) : (
        <Card className="p-3">
          <Title hint={campaign ? "Estimaciones de apoyo · no son resultados" : "Resultados finales"}>{s.regions.length} circunscripciones</Title>
          <ProvinceMap s={s} selected={sel} onSelect={setSel} />
        </Card>
      )}
      {!region ? <Empty>Toca una circunscripción para ver su detalle.</Empty> : (
        <Card>
          <Title hint={`${region.seats} escaños`}>{region.name}</Title>
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Stat label="Censo" value={fmtInt(res?.census ?? region.census ?? region.voters * 1e6)} />
            <Stat label="Censo exterior" value={fmtInt(region.overseasCensus ?? 0)} />
            <Stat label="Prioridad" value={ISSUES.find((i) => i.id === region.priority)?.label ?? ""} />
          </div>
          {res ? (
            <div className="mb-3 grid grid-cols-3 gap-2">
              <Stat label="Participación" value={fmtPct(res.turnout * 100)} />
              <Stat label="Voto exterior" value={fmtInt(res.overseasVotes)} />
              <Stat label="Blanco/nulo" value={fmtInt(res.blankVotes + res.invalidVotes)} />
            </div>
          ) : null}
          {reading?.status === "sin-datos" ? <Empty>Sin datos provinciales disponibles para este modo.</Empty> : <ul className="space-y-2">
            {rows.map((p) => {
              const pct = res ? res.pct[p.id] ?? 0 : (shares[p.id] ?? 0) * 100;
              const seats = res?.seats[p.id] ?? 0;
              const prev = res?.previousSeats?.[p.id];
              return (
                <li key={p.id} className="text-sm">
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2">
                    <Dot color={p.color} /><span className="truncate">{p.abbr}</span>
                    <span className="tabular text-muted-foreground">{fmtPct(pct)}{res && pct < 3 && pct > 0 ? " · bajo 3 %" : ""}</span>
                    {res ? <span className="tabular w-14 text-right font-semibold">{seats}{prev !== undefined ? <span className="text-[10px] text-muted-foreground"> ({seats - prev >= 0 ? "+" : ""}{seats - prev})</span> : null}</span> : null}
                  </div>
                  <Meter value={pct * 2} color={p.color} />
                </li>
              );
            })}
          </ul>}
          {campaign ? (() => { const r = seatRaces(s).find((x) => x.regionId === region.id); const last = r ? partyById(s, r.lastSeatParty) : undefined; return r ? <p className="mt-3 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">Último escaño estimado: <b className="text-foreground">{last?.abbr ?? "—"}</b>. {r.lastSeatParty === me.id ? `Margen ${fmtRange(r.votes)} votos` : `Para ganarlo necesitarías ${fmtRange(r.votes)} votos más`} (confianza {r.confidence}).</p> : null; })() : null}
          {onQuick && s.phase === "campana" ? <QuickAction key={region.id} s={s} regionId={region.id} onQuick={onQuick} /> : null}
        </Card>
      )}
    </div>
  );
}

export function News({ s }: { s: GameState }) {
  if (!s.news.length) return <Empty>Todavía no hay noticias.</Empty>;
  return (
    <ul className="news-page grid gap-4 lg:grid-cols-2">
      {s.news.map((n) => (
        <li key={n.id}>
          <Card className="news-story p-4">
            <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
              <span className={n.tone === "pos" ? "text-success" : n.tone === "neg" ? "text-destructive" : ""}>●</span>{n.label}
            </div>
            <h3 className="font-semibold leading-snug">{n.title}</h3>
            <p className="text-sm text-muted-foreground">{n.body}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function PartyView({ s, children }: { s: GameState; children: ReactNode }) {
  const me = player(s);
  return (
    <div className="space-y-4">
      <Card>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <div className="grid size-12 place-items-center rounded-xl font-display font-bold" style={{ backgroundColor: me.color }}>{me.abbr}</div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold">{me.name}</h2>
            <p className="truncate text-xs text-muted-foreground">{me.leader.name} · {ideologyLabel(me.ideology)}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="Carisma" value={me.leader.carisma} />
          <Stat label="Debate" value={me.leader.debate} />
          <Stat label="Gestión" value={me.leader.gestion} />
        </div>
        <ul className="mt-3 space-y-1 text-sm">
          {ISSUES.map((i) => {
            const v = me.policies[i.id];
            return <li key={i.id} className="flex justify-between gap-2"><span className="text-muted-foreground">{i.label}</span><span className="text-right">{v === 0 ? "Centrada" : v < 0 ? i.left : i.right}{Math.abs(v) === 2 ? " (firme)" : ""}</span></li>;
          })}
        </ul>
      </Card>
      <Card>
        <Title>Historial electoral</Title>
        {s.history.length ? (
          <ul className="space-y-1 text-sm">{s.history.map((h, i) => <li key={i} className="flex justify-between"><span>{h.label}</span><span className="tabular">{h.seats} esc. · {fmtPct(h.pct)}</span></li>)}</ul>
        ) : <Empty>Aún no has concurrido a unas elecciones.</Empty>}
      </Card>
      <Card>
        <Title>Rivales</Title>
        <ul className="space-y-2 text-sm">
          {s.parties.filter((p) => !p.isPlayer).map((p) => (
            <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
              <Dot color={p.color} /><span className="truncate">{p.name} · {p.leader.name}</span>
              <span className="text-xs text-muted-foreground">{p.allied ? "Aliado" : `Afinidad ${Math.round(pactAffinity(me, partyById(s, p.id) ?? p) * 100)} %`}</span>
            </li>
          ))}
        </ul>
      </Card>
      {children}
    </div>
  );
}