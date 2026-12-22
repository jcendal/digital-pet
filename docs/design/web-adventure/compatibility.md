# Persistence and compatibility

[Brief](implementation-brief.md) · [Architecture](architecture.md) · [Verification](acceptance.md)

## P1 · Record ownership

The [migration contract](save-migrations.md) tracks IndexedDB 4, gameplay rules 2 and portable format 5 independently. The following tables describe the intended ownership and release checks.

| Record | Owner | Save handling |
| --- | --- | --- |
| current | Principal, optional reserve, trainer metadata, archive, world visit, team revision | Each partner keeps its gauge, XP ledger, form, clock, origin, counts, food, hygiene, ready time and any deferred crossing. Reserve additionally keeps pausedAt and paused adventure |
| adventure | Principal trip only, wrapped in partnerId | Include as principalAdventure in the export. Never attach a reserve's trip here unless the slots actually switch |
| previous-save | Atomic local undo snapshot | Store the pair of current and adventure, with version. Read legacy single-state entries as lacking a principal trip. Undo swaps full pairs |
| pending-battle and battle:* | Existing PvP plan and local receipts | No socket session in a backup. Refuse snapshot or replacement during unsettled peer playback. Extend the receipt with the actual delta and crossing source |
| online:context, online:effect-lock, online:battle-intent, social:trade-lock | Device and authenticated transaction scope | Never copy to another installation. Resolve active intents before migration or replacement. Keep rotateSaveIdentity and existing context checks |
| arena-partner, paired-device, device-code | Host preferences | Keep local. Revalidate Arena ID against the restored pair. Clear stale selection, never silently pay the principal instead |
| migration:before-v3 and migration:before-v4 | Local migration snapshots | Keep separate from undo. The first XP snapshot preserves the owner, previous save, their adventure records and legacy clock. Exclude credentials and never upload automatically. |

**Transaction boundary.** Use the existing completed/resultOf pattern and abort-on-throw pattern from onlineTransaction. No network, animations or unrelated promises inside the transaction. Acquire any Web Lock outside it. Read all required keys under one readwrite transaction. Compare save identity, expected partner, node, team revision, route ID, route revision, step, event and owner. Validate and reduce. Write the new aggregate and receipt together. Broadcast the existing invalidation only after completion. A read of a stale or malformed route must return a recoverable error, never a new random route. An abort rolls back the full write set, including any clock change and rotation of save identity.

## P2 · Proposed portable snapshot

The following is a schema sketch. The canonical decoder returns an explicit versioned value. Serialize validated fields, never spread arbitrary imported objects into storage.

```ts
type PortableSaveV5 = Readonly<{
  version: 5
  state: WebPetV2
  principalAdventure?: PausedRoute
}>
type RouteBase = Readonly<{
  rules: 2
  id: string
  partnerId: string
  nodeId: string
  regionId: string
  locationId: string
  slot: 0 | 1
  finale: "boss" | "guardian"
  revision: number
  step: number
  startingXP: number
  spentGoals: number
  shield: boolean
  boostRemaining: 0 | 1 | 2
  stops: readonly RouteStop[]
  choices: readonly ChosenOption[]
}>
type RoutePhase =
  | { readonly kind: "choice" }
  | { readonly kind: "battle"; readonly event: RouteFight }
  | { readonly kind: "result"; readonly receipt: Receipt }
  | { readonly kind: "reveal"; readonly from: string; readonly to: string }
  | { readonly kind: "offer"; readonly opponentId: string }
  | { readonly kind: "summary" }
type PausedRoute = RouteBase & Readonly<{ phase: { kind: "choice" }; paused: true }>
```

- Live local records also hold phase, paused flag, committed event ID, queued continuation, intro flag, completed shots, chosen outcome, fixed payout inputs, last receipt, pending reveal and any offer. A terminal step is distinct from an outstanding choice. A snapshot of a stable unpaused choice can be exported as paused without stopping the live view. A running fight, offer, acting trial, result or reveal must finish or reach a safe checkpoint first. A deferred reserve crossing without a rolled plan is safe. Continue locally after interruption even when export is disabled.
- A stop has an integer position and either a scenic tag or one or two typed options. Each option has an opaque ID unique in its stop and a discriminant. Fight options store catalog node ID and role. Resource options store their type and policy index. No HTML, translations, assets, closures or precomputed client odds. Choices point only to prior options, once per actionable step. Persist the exact selected options so restore cannot reroll. Preserve boss aliases on existing saves.
- Validate a closed schema with bounded IDs, safe integers, known rules and region pair, supported recipe length, valid stages, distinct live IDs, monotone history, no cyclic reserve, legal cooldown bounds, nonnegative passiveUsed within allowance, gauge ≤ goal and a reason for complete bars. A missing ledger on v5 is an error. Check the owner ID and current form on both routes. Derive shield and boost by replaying the compact effect log of selected resources and outcomes. Reject impossible effects, spent thresholds, future choices, nested routes and self-contradictory status. Preserve source-specific waiting states. Never silently coerce an unknown version to v1.
- The compact log needs one record per resolved step with selected option, form before, outcome when applicable, charge consumption, applied amount and any ordered form transitions. Include the departure form, starting gauge and effects (initially none). In-flight shots are local only. Check completed shots under the same structural rules as domain/battle/saved-battle.ts, including alternating shooters, at most 24 shots, third hit only at the end and a draw only at shot 24. A v1 parseAdventure shape check alone does not enforce these properties.
- Retain 64 KiB for peer transfers and 4 MiB for manual backups. Enforce UTF-8 bytes consistently at encode and decode, including actual file whitespace where relevant. Respect the existing 256-event and 64-star decoder bounds. The social trade path has its own 128-archive guard. The transfer archive is limited by total bytes, not that trade guard. Keep compact summaries, never import receipts from an old device as online authorization. If a valid history cannot fit, keep the current local save intact, explain the limit and permit another supported larger channel. Do not truncate history to make a transfer fit.

## P3 · Upgrade sequence

1. **Reader release.** Keep the ordered legacy v1–4 adapter and the strict v5 reader. Do not convert an offer or preview. The installed owner changes units only when the legacy activity has settled. Verify the backend readers before enabling new uploads and offers.
2. **Fence old tabs.** IndexedDB v4 closes older clients on versionchange. A blocked request asks the user to close other tabs. Reject stale or future versions and never treat them as an empty player. Physical upgrade alone does not enable new writers.
3. **Quiesce.** Finish existing peer commitments, prepared exchanges, in-flight trial with fixed target, open offers or v1 travel under their original contract. A paused reserve journey also counts. Allow resume or deliberate return, never force a reset. If an old save is still busy the entire save remains on v1 policy, with new v1 starts disabled during handover. Prioritize completion of legacy events over opening a new adventure. No retroactive loss, duplicate receipt or newly generated opponent during migration.
4. **Convert once.** Snapshot original, normalize each slot with the save's old level (missing = high) and its own old stage. Clamp the fraction. Round to nearest new point and cap incomplete balances at goal − 1. Preserve an already earned legacy full bar through its legacy resolution before converting. Example for stage 3, 2M/4M, 10M/20M and 20M/40M all become 180/360. Keep archive, IDs, origin, counters, clocks, readiness and old boss aliases. Set passiveUsed to zero once because historical source attribution is unavailable. At the cutover discard pre-migration tick backlog after settling legacy time under the old rules, using pausedAt for reserve. Do not grant the same interval on both policies.
5. **Validate and activate.** Compare an encoded round trip before committing the conversion marker. Check revision again on write. Generate no network call. Retry after quota failure against the same snapshot. A second migration of v2 is identity. Old imports run through the same normalization on explicit restore. Repeated restores create independent timelines, consistent with the existing local game. This cannot guarantee device-wide anti-duplication.
6. **Rollback.** Disable new starts first. Continue reading migrated saves and resolving existing journeys. Keep recovery code capable of opening the highest deployed physical version and v5 readers. Never roll back to an older physical opener. Restoring the explicit upgrade snapshot is a separate choice with a clear warning about newer progress. No database deletion or automatic overwrite.

## P4 · Feature interactions

| Action | While paused at a choice | While battle, reveal or transaction is pending |
| --- | --- | --- |
| Switch principal and reserve | Atomic exchange of active and nested routes. Shift growth and hygiene timers by the rest duration. Preserve cooldown by absolute readyAt | Reject and keep authoritative snapshot. A deferred reserve trial must allow activation |
| Eat or clean | Allowed once physically returned to care at a stable pause. Update route node and reprice if form changes. Bound time independently | Wait until settlement. Accepting a gift only supplies food, never XP |
| World navigation | Inspect freely. Disable new destination for the active journey until return. Retain origin if visits change elsewhere | Foreground pause, no duplicate music or playback |
| Replace, recruit, new egg | Require explicit return before overwriting a traveling slot. A winning recruitment offer has a separate confirmed closing transition | Only the active matching offer can replace. Validate history capacity first |
| PvP and trade | Ineligible for the occupied slot. A free partner can participate when presentation is idle. Check both the separate principal route and nested reserve | Reject stale operations. Acknowledge already committed online effects exactly once against the correct context |
| Export, cloud, pairing | One snapshot function. Check identity before producing bytes, export paused projection and restore with the same itinerary | Block new exports until safe. Do not let a late response overwrite newer state |
| Restore and undo | Warn on overwrite, verify compatibility and revision first. Swap full bundles, rotate identity and drop stale UI cursors | Block even when expected online context is absent. Existing replacement checks pending-battle only for some callers |
| Logout, offline or failed backup | Keep all local progression. Manual uploads only | A local committed route survives failed requests or session invalidation. Do not replay an online commitment |

**Interoperability.** Update account/controller.ts, options/controller.ts and pairing/controller.ts together. Replace literal request version 4 and equality-only matching by explicit supported versions. Use highest mutual lossless format. If the recipient only understands old amounts and the source has new semantics, require an update before sending. Never down-convert by guessing a multiplier. Read old cloud backups with the old decoder. Do not bulk rewrite private objects.

**Trades.** Add explicit offer schema and progress units outside the partner projection. parseOffer currently forbids experienceLevel, pendingEvolution and adventure. Its current-version wrapper cannot infer the sender's previous multiplier. New offers must be exchanged only when the receiving peer and backend support them. Renew unprepared legacy offers. Never rewrite a prepared snapshot in place. Existing online-social-store compares JSON representations of both prepared offers during recovery, so preserve the original serializer and field order through legacy commit. Carry gauges, passiveUsed, cooldown and care, but no trainer stars or route. Forbid a transfer while waiting on a trial or with unsettled excess. Freeze transaction context until remote ack or abort. Preserve deletion of the sent principal's route only for an eligible, already idle slot. Never delete the other slot's journey.
