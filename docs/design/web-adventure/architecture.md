# Web adventure · implementation map

[Brief](implementation-brief.md) · [Rules](rules.md) · [Storage](compatibility.md)

Read against 59a972a plus the user's working tree. Paths below are relative to the named package's src directory. “New” identifies proposed seams. No described API has been added to the runtime. Follow the [web dependency rules](../../../packages/web-digital-pet/docs/architecture.md).

## A1 · Responsibility graph

```mermaid
flowchart TD
  I[Sidebar controls in iframe] -->|validated intent| B[Web bridge]
  B --> C[Partner controller]
  C --> U[Route use case]
  U -->|atomic callback| S[IndexedDB adapter]
  S -->|snapshot| D[Pure transition and XP policy]
  F[Fields residents and slots] --> D
  K[Core combat and evolution predicates] --> D
  D -->|next snapshot and receipt| S
  S -->|after commit| P[Web presentation coordinator]
  P --> A[Existing animation sessions]
  A -->|frames and HUD| I
  P -->|typed projections| I
  P -->|checkpoint intent| C
  S -->|explicit snapshot| T[Transfer codec]
  T -->|manual backup only| O[Existing online adapter]
```

All durable effects, including checkpoints, pass through a command. Animations never make a second economy decision. Read projections must not start battles. No new service, permanent timer, external UI framework or AWS resource.

## A2 · Integration inventory

| Owner and current seam | Planned change | Side effect to guard |
| --- | --- | --- |
| digital-pet-core / domain/combat.ts, peer-combat.ts | Reuse COMBAT_POLICY, hitProbability and planCombat. New domain/combat-odds.ts computes exact W/L/D by two starters and nine transient score pairs for at most 24 shots | Never touch seeded peer plans, randomness order or 3-hit policy. Price cache keyed by effective stats and rules version |
| core / domain/adventure.ts, adventure-pacing.ts, adventure-encounter.ts | Keep legacy parser, bag, XP fractions, commands and policy. New domain/adventure-route.ts and adventure-rewards.ts own finite recipes, effect consumption, bounded search and receipts | Existing lost or evolved statuses terminate v1. Adding v2 outcomes directly to that switch could silently delete travel in other hosts |
| core / application/use-cases/explore-adventure.ts and application/ports/adventure-store.ts | New sibling route use case and readonly store port. Pass web policy, resolved catalog records, injected random and timestamp. Keep old service for in-flight v1 | Its legacy progression path calls endAdventure at threshold and can overwrite an offer. Never reuse that path for route settlement |
| core / domain/evolution.ts, evolution-options.ts, evolution-battle.ts | Keep applyTokenProgress and resolveEvolutionBattle for token hosts. Reuse availableEvolutionTargets, pickEvolutionTarget and same-stage validation. New pure XP reducer with explicit source and policy | Current resolver resets gauge on both outcomes. Do not call it then patch the result. Preserve canonical IDs, hygiene, victories, origin and saved legacy exceptions |
| digital-pet-fields / application/world.ts, data/regions.ts, data/bosses.ts, data/egg-discoveries.ts | Resolve visit, difficulty, ordinary pool, both slot IDs, aliases and egg unlocks here. Pass immutable values into core, never import fields from core | 20 locations share 10 regions. Dragon Eye Lake belongs to digital-ocean. Keep history and stars by region and canonical slot, not localized name or artwork |
| web-digital-pet / domain/pet/progress.ts, models.ts | New domain/pet/web-experience.ts supplies web goals, passive ledger and active source adapters. Replace current tick, petLocalEgg, consumeLocalFood and cleanLocalPoop award paths for v2. settingsFor and archiveFor must project the same units | Current advanceLocalPet can arm a duel on read. Never feed small XP units to million-scale sidebar settings. Use existing care scheduling, cleaning identities and origin-aware eggs |
| web / domain/pet/team.ts, client/features/team/controller.ts | Extend partnerState, localPartner, place and switch handoff. Carry both ledgers and paused routes, keep trainer-global data out of slots | rejectTeamCommand rejects pending targets or opponents on either slot. Store deferred reserve crossing as data, create the trial only after successful activation or the team can deadlock |
| web / client/persistence/pet-store.ts | Add one transactional route adapter adjacent to browserAdventureStore. Read principal, active route, pending battle, old ready time and locks in one transaction. Replace multiple partial writes with one final state write and one route write | readAdventureState filters mismatched nodeId. A form change must update both records, history and revision together. applyBrowserTeamCommand must move the entire route |
| web / client/features/partner/adventure.ts, presentation.ts, foreground-evolution.ts, evolution.ts, food.ts | Add a single dispatch decision per foreground owner. Keep animation state, focus gates, visibility rechecks, reduced motion and receipt identity. Reuse refreshAdventure for projection and actAdventure for commands | First refresh currently pauses a session. A module-level playing flag is local to one frame. Do not let a remount or second tab choose a fresh plan |
| web / client/bridge/frame.browser.js and client/presentation/browser-session.ts | Gate ticks by enabled route version, handle route intents, preserve presentation version checks, cancel listeners on navigation. Read committed form and pending projection after each action | Prevent normal idle frames, queued food or deferred evolution from interrupting a combat. No unconditional refresh-to-start behavior |
| digital-pet-animation / sessions/adventure-battle-session.ts, evolution-reveal-session.ts, evolution-presentation.ts | Adapt a saved battle to the existing session projection. Add an optional resume marker for intro completion. Use runEvolutionRevealSession directly on persisted automatic transitions | presentEvolution rejects non-eggs without an opponent and calls planCombat internally. Use a saved plan and shot cursor for a Social trial via the battle animation, then run the reveal separately |
| animation / sequences/evolution-battle-artwork.ts, themes/color-scene.ts, monster-visuals.ts | Keep layer order, facing, source shot, same-species pose fallback and 3-hit HUD. Route overlays consume existing frame metadata | Enemy projectiles face left. Do not add a generic flame over contact. Restore score from confirmed shots before rendering the next shooter |
| digital-pet-webviews / sidebar/webview-messages.ts, adventure-view.ts, adventure-client.browser.js, sidebar-render.ts, sidebar-styles.css | Add opt-in route projection and validated commands. Keep old payloads for existing consumers. New map script and CSS embedded through existing sidebar script and style assemblers, only when enabled | Current client expects travel and timed loot. Disable its v1 timers on a v2 projection. No transport calls or save mutation in DOM code |
| web / client/features/options/controller.ts and server/rendering/options-markup.ts | Remove old XP control and handlers only once migration is readable. Keep language, theme, egg, account, manual backup and legal controls in their existing order | Remove slider bindings, orphan IDs, copy and old level writes. Preserve saved experienceLevel solely for legacy readers |
| web / client/features/world/controller.ts, scenery.ts | Feed local preview from the visit, prevent changing the itinerary while active. Update star, map registration and egg availability once committed | Preserve location palette, map and Social navigation, existing world preference and unlocks after return |
| web / domain/battle/reward.ts, arena.ts, saved-battle.ts, client/features/battle/playback.ts and controller.ts | Pay via finishPendingBattle, store actual delta on battle receipt. Replace rewarded-only calculation and reserve positive-gauge comparison with receipt outcome. Version local reward target separately from the peer protocol | Keep canonical challenger perspective and v1 seed. An evolved or replaced participant cannot receive a stale award. No duplicate trial when the socket reconnects |
| web / domain/social/model.ts, exchange.ts, client/persistence/social-store.ts and online-social-store.ts | Route-specific eligibility gate on offered slot. Version the partner snapshot and enforce revision and identity checks. Treat an incoming food gift as availability only | Paused travel, trade locks, pending local battle and authenticated context changes require distinct handling. Preserve unrelated slot and trainer data |
| web / domain/transfer/protocol.ts, client/features/account, options and pairing controllers | One snapshot function, explicit legacy readers and new writers. See storage contract | File, cloud, previous save and peer transfer each have different gates. PairMessage contains a literal 4 |
| web-digital-pet-backend / runtime/saves.ts, backups.ts, adapters/s3-backups.ts and social-application.ts | Deploy compatible parsers for uploads and trade offers before producing new payloads | A client-only version bump can break cloud backup verification or exchanges even if local tests pass |

## A3 · Proposed contracts

Illustrative TypeScript. Reuse catalog types and branded IDs already present. Keep the aggregate in the web adapter and accept only the projection a pure reducer uses. Runtime decoders validate unknown data before narrowing. The save format has its own version, independent of route rules and wire commands.

```ts
type CreditSource = "time" | "stroke" | "food" | "clean" | "data" | "adventure" | "social"
type Completion = Readonly<{
  source: Exclude<CreditSource, "time">
  trial: "none" | "queued" | "recorded" | "retry" | "won"
}>
type ProgressV2 = Readonly<{
  passiveUsed: number
  excess: number
  completion?: Completion
  mastery: number
}>
type Expected = Readonly<{
  partnerId: string
  nodeId: string
  routeId: string
  revision: number
  step: number
}>
type Action =
  | { readonly kind: "choose"; readonly optionId: string }
  | { readonly kind: "checkpoint"; readonly eventId: string; readonly completedShots: number }
  | { readonly kind: "finish" | "skip" | "ack"; readonly eventId: string }
  | { readonly kind: "pause" | "resume" | "retreat" }
  | { readonly kind: "recruit"; readonly eventId: string; readonly accept: boolean }
type RouteRequest = Expected & Action
type Receipt = Readonly<{
  id: string
  source: CreditSource
  quoted: number
  applied: number
  before: number
  after: number
  carried: number
  reason?: "shield" | "floor" | "passive-limit" | "quota" | "waiting"
}>
```

Preview and start have separate schemas because a route ID does not yet exist. Start accepts a stable preview ID, expected partner, node, team revision, visit and chosen finale. It cannot accept a price, roster, shot result or local time from a frame. A stale request returns the latest projection and typed reason. Validate enum, bounded string lengths, safe integer ranges and required fields. Generate opaque identifiers in the adapter. Use a stable event and ordinal for each continued threshold. One receipt per source per event. Keep caller-provided interaction IDs only for duplicate detection.

| Command | Accepted state | Durable transition |
| --- | --- | --- |
| Preview / Start | No live trip, hatched, available, valid preview on Start | Preview pure. Start stores a plan, first actionable step and cooldown |
| Choose data or effect | At current choice with matching version | Apply once, optionally enqueue reveal. Advance to next actionable step |
| Choose opponent | At choice or finale | Freeze form, stats, exact definition of quote, opponent, shot plan, intro status and cursor zero |
| Checkpoint | Committed battle, owner visible | Advance by one confirmed shot. Same cursor is a no-op. Wrong ID, jump or reversal rejected |
| Finish / Skip | End of confirmed shots / deliberate skip | Use saved outcome only. Skip finishes remaining shots in one write. Resolve effects, reveal and offer exactly once |
| Ack | Pending result or reveal ID | Remove only the matching presentation and surface the next pending item, never award XP |
| Pause / Resume | Any live route / paused current owner | Suspend view without changing rolls, XP or choices. Restore the exact substate. Suspend only the owner's presentation on visibility loss |
| Recruit / Retreat | Offer / stable inter-event choice | Reject or confirm as specified in R2. Retire only on confirmed replacement. Clear trip effects and write summary on exit |

**Foreground selection.** Resume the already committed battle or reveal before any fresh interaction. Finish any legacy pending peer playback before arming a new evolution trial. A pending reveal or offer suppresses idle and clock-triggered presentation. Use the existing digital-pet:evolution Web Lock once per session, never acquire recursively from a held callback. Where Web Locks are unavailable, claim a presentation generation in a short IndexedDB transaction. Recheck owner and revision at every checkpoint, release on hide, and allow explicit recovery to replace a dead generation. A superseded owner can never commit. No continuous API checks. Rewind at most an unconfirmed animation segment, never the committed shots, intro flag or award. Different tabs read the durable cursor rather than relying on a module flag.

**Style and dependency checks.** Use readonly types, explicit .ts package imports, small pure functions with supplied time and RNG, typed rejection unions and existing IntlModule resources for en, es, gl and ko. Reuse workspaces, avoid generic repositories or a second animation engine. Preserve CSP/nonce, escapeHtml in renderers, textContent for browser text and static .browser.js/.css sources imported with text attributes. No executable template strings or generated catalog edits. Root Biome and npm workspace checks apply. The standalone mock is evidence only.
