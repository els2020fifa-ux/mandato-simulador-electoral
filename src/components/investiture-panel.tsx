import { useState } from "react";
import { Handshake, Landmark } from "lucide-react";
import { createGovernmentProposal, getGovernmentSupportSeats, submitGovernmentInvestiture } from "../lib/game/government";
import type { CareerState } from "../lib/game/career-engine";
import type { GroupInvestitureVote, ParliamentaryGroup } from "../lib/game/parliament";

type VoteChoice = GroupInvestitureVote["vote"];

export function InvestiturePanel({ career, onUpdate }: { career: CareerState; onUpdate: (next: CareerState) => void }) {
  const election = [...career.elections].reverse().find((item) => item.result?.parliamentGroups?.length);
  const groups = election?.result?.parliamentGroups ?? [];
  const proposal = career.governmentProposal;
  const [votes, setVotes] = useState<Record<string, VoteChoice | "">>({});
  const [message, setMessage] = useState("");

  if (!groups.length || !election?.result) return null;

  function startProposal() {
    const playerGroup = groups.find((group) => group.id === election?.result?.playerPartyId);
    const candidateName = career.setup.startMode === "create"
      ? career.setup.leader.trim() || career.name
      : career.name;
    const next = createGovernmentProposal({
      id: `government-${career.id}-${election.id}-${career.month}`,
      territoryId: career.setup.territoryId,
      chamberName: "Congreso de los Diputados",
      candidateName,
      supportingGroupIds: playerGroup ? [playerGroup.id] : [],
      cabinet: [{ id: `president-${career.id}`, name: candidateName, role: "Presidencia", ...(playerGroup ? { groupId: playerGroup.id } : {}) }],
    });
    onUpdate({ ...career, governmentProposal: next });
    setVotes({});
    setMessage("Propuesta de investidura registrada. Ahora negocia y registra el voto de cada grupo.");
  }

  function submitRound() {
    if (!proposal) return;
    if (groups.some((group) => !votes[group.id])) {
      setMessage("Debes registrar el voto de todos los grupos. Usa abstención cuando corresponda.");
      return;
    }
    try {
      const round = proposal.investitureRounds.length === 0 ? 1 : 2;
      const recordedVotes = groups.map((group) => ({ groupId: group.id, vote: votes[group.id] as VoteChoice }));
      const updatedProposal = {
        ...proposal,
        supportingGroupIds: recordedVotes.filter((vote) => vote.vote === "yes").map((vote) => vote.groupId),
      };
      const result = submitGovernmentInvestiture(updatedProposal, groups, recordedVotes, round);
      const passed = result.status === "invested";
      const rejected = result.status === "rejected";
      const stability = Math.max(0, Math.min(100, career.governmentStability + (passed ? 10 : rejected ? -8 : 0)));
      const popularity = Math.max(0, Math.min(100, career.popularity + (passed ? 2 : rejected ? -1 : 0)));
      const summary = result.investitureRounds[result.investitureRounds.length - 1];
      const event = {
        id: `${result.id}-round-${round}`,
        date: career.currentDate,
        title: passed ? "Investidura superada" : rejected ? "Investidura rechazada" : "Primera votación sin mayoría",
        description: summary.explanation + ` Sí: ${summary.yes}, no: ${summary.no}, abstenciones: ${summary.abstentions}, ausencias: ${summary.absent}.`,
        impact: passed ? "Comienza una nueva etapa de gobierno." : rejected ? "La estabilidad política se resiente." : "Se abre una segunda votación con mayoría simple.",
      };
      onUpdate({
        ...career,
        governmentProposal: result,
        governmentStability: stability,
        popularity,
        events: [event, ...career.events].slice(0, 24),
        lastTurnSummary: event.description,
      });
      setVotes({});
      setMessage(event.description);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se ha podido registrar la votación.");
    }
  }

  const round = proposal && proposal.status === "negotiating"
    ? (proposal.investitureRounds.length === 0 ? 1 : 2)
    : null;
  const supportSeats = proposal ? getGovernmentSupportSeats(proposal, groups) : 0;

  return (
    <section className="mt-7 rounded-2xl border border-white/10 bg-[#101722] p-6">
      <div className="flex items-center gap-2 text-amber-300"><Landmark size={18}/><span className="text-[10px] font-bold tracking-[0.18em]">PARLAMENTO Y GOBIERNO</span></div>
      <h2 className="mt-3 text-2xl font-black">Negociación de investidura</h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">La composición del Congreso ya está calculada. Negocia apoyos y registra el voto de cada grupo: no se presupone ningún pacto por afinidad ideológica.</p>
      {!proposal || proposal.status === "rejected" ? (
        <div className="mt-5">
          {proposal?.status === "rejected" && <p className="mb-3 text-xs text-rose-200">La propuesta anterior fue rechazada. Puedes presentar una nueva candidatura.</p>}
          <button type="button" onClick={startProposal} className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-4 py-3 text-sm font-bold text-slate-950"><Handshake size={16}/> Presentar candidatura a la presidencia</button>
        </div>
      ) : proposal.status === "invested" ? (
        <div className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-4">
          <div className="text-sm font-bold text-emerald-200">Gobierno investido</div>
          <p className="mt-1 text-xs text-slate-300">{proposal.candidateName} ha superado la investidura. El gobierno queda constituido en esta simulación.</p>
          <div className="mt-2 text-xs text-slate-400">Apoyos declarados: {supportSeats} escaños</div>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><div className="text-sm font-bold">{proposal.candidateName}</div><div className="text-xs text-slate-500">Votación {round} · {round === 1 ? "mayoría absoluta" : "mayoría simple"}</div></div>
            <div className="text-xs text-amber-200">Apoyos declarados: {supportSeats}/{groups.reduce((sum, group) => sum + group.seats, 0)}</div>
          </div>
          <div className="mt-4 space-y-2">
            {groups.map((group: ParliamentaryGroup) => (
              <label key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/10 p-3">
                <span className="text-sm text-slate-200">{group.name} <span className="text-xs text-slate-500">· {group.seats} escaños</span></span>
                <select value={votes[group.id] ?? ""} onChange={(event) => setVotes((current) => ({ ...current, [group.id]: event.target.value as VoteChoice | "" }))} className="rounded-lg border border-white/10 bg-[#080f19] px-3 py-2 text-xs text-white">
                  <option value="">Registrar voto…</option><option value="yes">A favor</option><option value="no">En contra</option><option value="abstain">Abstención</option>
                </select>
              </label>
            ))}
          </div>
          <button type="button" onClick={submitRound} className="mt-4 rounded-lg bg-amber-300 px-4 py-3 text-sm font-bold text-slate-950">Registrar votación</button>
        </div>
      )}
      {proposal?.investitureRounds.map((item) => <div key={item.round} className="mt-3 rounded-lg border border-white/10 p-3 text-xs text-slate-300">Votación {item.round}: {item.yes} sí · {item.no} no · {item.abstentions} abstenciones · {item.absent} ausencias. {item.explanation}</div>)}
      {message && <p role="status" className="mt-3 text-xs text-amber-200">{message}</p>}
      <p className="mt-4 text-[10px] leading-5 text-slate-500">Regla aplicada en Congreso: primera votación por mayoría absoluta; segunda por mayoría simple (más síes que noes). Este flujo aún no se usa para parlamentos autonómicos ni ayuntamientos.</p>
    </section>
  );
}
