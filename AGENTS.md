<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Mandato
- Game rules live in pure functions in `src/lib/game/engine.ts` (state in, new state out); UI in `src/components/mandato/` only calls them. Why: rules stay testable in `src/test/engine.test.ts`.
- Saves go through `migrateState` in `src/lib/game/storage.ts`; new state fields must get a default there. Why: old saves must load without resetting.
- The game renders client-side from localStorage after mount (no SSR reads). Why: avoids hydration mismatches.
- Campaign length comes from `CAMPAIGN_KINDS` in `data.ts` (custom 2–16); never hardcode weeks. Why: durations are per-scenario settings.
- Seat-race estimates live in `src/lib/game/seatRace.ts` and must reuse `dhondt`, shown as ranges with confidence. Why: avoid false precision and a second seat formula.
- Action decisions travel as `ActionChoice` into `performAction`/`actionCost`; debates are `debateMove` blocks, not events. Why: one cost source for UI and engine.
- Legislature rules live in `src/lib/game/parliament.ts` (`legAction`, `castVote`, `legEndMonth`); `Government.leg` is created lazily by `ensureLegislature` (also in `migrateState`). Why: v3 saves and new governments get a cabinet without touching investiture code.
- Institutional simplifications are labelled «Regla del juego» in UI/news text. Why: keep the Spanish framework honest.

- Visual presentation uses shared semantic tokens, UI primitives and the read-only Situation scene; responsive command layouts remain separate from game rules. Why: restyling cannot mutate saves or electoral calculations.

- Electoral map colors and modes come from the read-only electoralMapReading adapter; bundled EPSG:3035 paths map source provinces to existing region IDs. Why: geometry and tie/missing-data presentation must never change election calculations or saves.
- Electoral results and consultations share read-only ElectoralPresentation primitives; forecasts use tallyInvestiture, and completed ballots use stored votes. Why: visual arithmetic stays identical to game rules without adding counting stages or parallel negotiation state.

- Polls are built only by `src/lib/game/polls.ts` (`voteIntention` → `simulatePoll` → `seatsFromEstimate`), seeded from one RNG draw, and seats go through `projectSeats(s, scale)`; UI reads the stored `PollPoint`. Why: reproducible polls, no second seat formula, and every figure stays labelled as simulation.