import type { PartyCatalogEntry } from "../lib/game/party-catalog";
import { hasPartyLogoReference } from "../lib/game/party-identity";
import { PartyMark } from "./party-logo-editor";

export function PartyIdentityCard({ party }: { party: PartyCatalogEntry }) {
  const hasLogo = hasPartyLogoReference(party.acronym, party.id);
  const scopeLabel = party.scope === "estatal" ? "Ámbito estatal" : "Ámbito territorial";
  const typeLabel = party.entityType === "coalicion"
    ? "Coalición"
    : party.entityType === "federacion"
      ? "Federación"
      : "Partido político";

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]" aria-label={`Ficha de ${party.name}`}>
      <div className="flex items-center gap-3 p-4">
        <PartyMark acronym={party.acronym} color={party.color} partyId={party.id} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-slate-100">{party.name}</div>
          <div className="mt-0.5 text-xs text-slate-400">{party.acronym} · {typeLabel}</div>
          <div className="mt-1 text-[10px] font-medium text-slate-500">{hasLogo ? "Recurso gráfico asignado" : "Identificador provisional · logo oficial pendiente"}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] px-4 py-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Ámbito</div>
          <div className="mt-1 text-xs text-slate-200">{scopeLabel}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Organización</div>
          <div className="mt-1 text-xs text-slate-200">{typeLabel}</div>
        </div>
      </div>
      {party.description && <p className="border-t border-white/[0.08] px-4 py-3 text-xs leading-5 text-slate-400">{party.description}</p>}
      <div className="border-t border-white/[0.08] px-4 py-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Trayectoria electoral</div>
        {(party.hasCongressCandidacy || party.hasSenateCandidacy) ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {party.hasCongressCandidacy && <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-300">Congreso · 29N 2026</span>}
            {party.hasSenateCandidacy && <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-300">Senado · 29N 2026</span>}
          </div>
        ) : (
          <p className="mt-1 text-xs leading-5 text-slate-500">Todavía no hay resultados históricos incorporados para esta formación. No se mostrarán cifras hasta disponer de datos verificables.</p>
        )}
      </div>
    </section>
  );
}
