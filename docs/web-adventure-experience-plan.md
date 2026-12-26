# Web adventure and experience plan

**Start with the [implementation brief](design/web-adventure/implementation-brief.md) and [review log](design/web-adventure/review.md) after context loss.** The detailed [rules](design/web-adventure/rules.md), [architecture](design/web-adventure/architecture.md), [compatibility contract](design/web-adventure/compatibility.md), [screen catalog](design/web-adventure/screens.md) and [acceptance suite](design/web-adventure/acceptance.md) take precedence over earlier experiments.

Proposed on 2026-12-22 against `59a972a`. This study changes no live saves or combat rules. Scope is the web game only. Keep token-based progression in other hosts unchanged. The brief records user decisions superseding parts of [the evolution baseline](evolution-gameplay-plan.md). Numerical tuning remains provisional.

The [current journey rules](design/web-adventure/rules.md) supersede the earlier design below. New web trips have linked roads, one starting life, a cap of two and a 15% regional boss chance. The other trips end with a chest offering regional XP (80%) or a same-stage companion (20%).

## Player contract

**New adventure design.** The [three-command specification](design/web-adventure/combat-commands.md) supersedes the automatic-only combat baseline below for newly started web journeys. It includes the two-guard limit, screen captures, odds and compatibility gates. Existing journeys retain this baseline.

Keep [the existing duel](../packages/digital-pet-core/src/domain/combat.ts). A random side starts, attacks alternate, three hits win, and 24 shots without a winner draw. Reset the score at every encounter. Strength controls accuracy. Show a single-use shelter icon. Keep damage bars and XP-based stat bonuses out of expeditions. Decisions happen on the map.

- Active XP completes a form. Only the credited multiplayer win that crosses the threshold triggers an evolution duel. Use [per-form evolution goals](design/web-adventure/evolution-guide.md#implemented-web-policy) in place of hygiene and total-win gates for new forms. Regional stars remain trainer-wide.
- A lost expedition duel costs XP and advances the journey. A lost boss duel ends the trip without a star. A draw costs zero. Returning between events keeps settled progress. Never discard an outcome by closing a tab.
- Offer an explicit choice of boss before charging the existing two-hour cooldown per partner. Keep existing regional slots, legacy aliases and egg unlocks. A local guardian is a training finish without a star.
- Use the existing companion frame and navigation. Scroll vertically within the map, reveal the next fork, allow manual inspection and recenter after choosing. Keep actions fixed below the map. Show actual win odds and effective changes before commitment. Support keyboard, reduced motion, LCD patterns and the color palette of each location.

## Reproduced defects and existing design constraints

| Source under packages | Observation with synthetic data | Required change |
| --- | --- | --- |
| web-digital-pet/src/domain/pet/progress.ts and client/persistence/pet-store.ts | At 10%, 50% and 100% requirement Agumon's goals are 4M, 20M and 40M. Feeding always grants 5%, passive growth always 2% every two hours. Switching 20M/40M to low immediately arms a trial | Normalize before changing units. Retire the requirement setting after conversion |
| web-digital-pet/src/domain/social/exchange.ts and domain/pet/team.ts | A 50% low-setting Agumon arrives at 5% on high. The partner payload lacks the old multiplier | Transmit versioned units, validate sender and receiver |
| web-digital-pet/src/domain/battle/reward.ts and client/features/battle/playback.ts | At 98%, a same-stage win can advertise 20% and credit 2%. A six-stage gap yields a theoretical 1,280% | Return the committed delta to playback |
| web-digital-pet/src/client/features/partner/evolution.ts | The win boolean collapses a draw into a loss. A failed trial resets the entire bar | Preserve all three outcomes, resume a persisted shot plan |
| digital-pet-core/src/application/use-cases/explore-adventure.ts | Reaching the threshold can close travel and discard an offer. Reading the pet can independently arm a trial | Settle the event and evolve between encounters, then resume travel |
| web-digital-pet/src/domain/transfer/protocol.ts | Active travel lives outside the serialized principal state. Reserve travel may be embedded | Save and restore both slots and their travel atomically |

[Existing pacing](../packages/digital-pet-core/src/domain/adventure-pacing.ts) draws two duels, two fragments and a meal per five events with 45–65 seconds between draws. Loot grants 2%, victories grant 2/5/15/50% by rank, recruitment has a 15% chance and defeat ends travel without costing XP. Timed growth alone fills every stage in 100 hours. These are baseline policies, not all defects.

## Expedition design

The route follows a sequence of forks with reconvergence. [Slay the Spire](https://store.steampowered.com/app/646570/Slay_the_Spire/) illustrates visible path risk and [Darkest Dungeon II](https://www.playstation.com/en-us/games/darkest-dungeon-2/) provides a reference for rests between encounters. The following numbers come from this game's combat policy and catalog.

| Stop | Dragon Eye Lake with Agumon | Rule |
| --- | --- | --- |
| 1 | Coast | Preview goal, possible costs and return |
| 2 | Pichimon | Aim for 90% player win probability |
| 3 | Hiyarimon or Armadillomon | Aim for 80% vs 53% |
| 4 | Data or shelter | +4 XP or a shield against the next loss |
| 5 | Bukamon | Aim for 71% |
| 6 | Lookout | Automatic scenery transition and return point |
| 7 | Upamon or Agunimon | Aim for 67% vs 41% |
| 8 | Data or shelter | +10 XP or a shield against the next loss |
| 9 | Betamon | Aim for 55% |
| 10 | Shortcut or BurningGreymon | +3 XP or optional elite near 34% |
| 11 | Summit | Return with current balance or face the finale |
| 12 | MegaSeadramon | Regional boss or explicitly labeled guardian |

Test 5, 7 and 9 decisions across easy, medium and hard regions (12, 16 and 20 stops respectively). The lake is the easy example. Each supply fork offers two useful options. Data grants immediate XP. Shelter grants one non-stacking shield consumed only on defeat, including the final boss. It prevents XP loss without granting a win. An alternative booster multiplies victory XP by 1.5 for the next two resolved duels, including the boss, rounded once. It never multiplies penalties, data or carryover. Effects expire on return and survive evolution. Avoid offering a duplicate effect. These amounts and lengths remain tuning proposals.

Choose the finale first. Use natural stats in new web expeditions only. The existing +15 to an upper-stage enemy's strength and evasion reduces Agumon's chance against Ikkakumon from 41.1% to 14.6% and against MegaSeadramon from 26.7% to 8.1%. Keep existing saved plans, PvP and trials unchanged by this modifier decision.

For an actual boss below 20% offer a resident guardian near 38% and keep the extreme boss opt-in. Exclude self and both bosses from ordinary residents. Prefer unused species with odds at least as high as the recommended finale. Mainline odds at 2, 5, 9 and the optional elite must never increase. Optional fork spikes may be followed by relief. Require a seven percentage point gap and strictly higher base payout and expected delta for the harder rival. Otherwise offer a +3 data detour. Replace an unavailable elite with a resource fork. The latest study samples among the nearest viable odds after ID tie-breaking. Production should sample within validated bands and persist the route before revealing it.

The original six-stop discovery idea remains outside the primary release. The generator reserves mandatory fights and chooses a viable guardian before pricing forks. If none fits, retain the regional boss and fill missing slots with the easiest remaining local rivals within the finale limit. Confirm high-risk travel separately from starting the adventure. See the [three historical sweeps and implementation results](design/web-adventure/review.md).

## Web XP policy

| Stage | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Goal | 100 | 140 | 220 | 360 | 480 | 600 | 720 | 840 |
| Every two hours | 2 | 2 | 3 | 5 | 7 | 9 | 11 | 13 |
| Lifetime passive allowance per form | 20 | 28 | 44 | 72 | 96 | 120 | 144 | 168 |
| Highest passive endpoint | 99 | 138 | 217 | 356 | 475 | 594 | 712 | 831 |
| Mean days to first full bar with one mixed trip daily | — | 1.94 | 2.96 | 4.61 | 5.96 | 7.62 | 10.47 | 12.20 |

Track passive credit actually granted per partner and form. For goal T, balance X and lifetime credit U, grant **max(0, min(due, floor(T / 5) − U, floor(99 × T / 100) − X))**. Apply the same rule to eggs, offline catch-up and active play. Never reduce existing XP. Consume elapsed whole intervals even when blocked, keep the fractional interval and never bank skipped ticks. Waiting cannot trigger a trial, hatch, grant mastery or satisfy a pending branch. Losing XP, failing a trial, restoring, exchanging, switching slots or starting a new trip cannot refill U. Reset only on actual form change or a new partner. For a legacy save with no source history, propose starting U at zero once, without changing existing XP or crediting old elapsed time.

Keep +1 per egg stroke and +3 per consumed item or cleanup. Reserve timers remain paused. Passive growth alone never completes the bar. From zero, Pichimon through Omnimon require 8, 12, 20, 26, 32, 39 and 45 whole days at five daily care actions. Revisit care amounts before launch. The daily model applies twelve passive ticks first, then the original lake sequence with one shield per shelter, no booster, then five care actions. It stops at first full bar, before eligibility or evolution. Changing care or route lengths requires recalibration.

### Odds and payouts

Use the engine's hit probability and policy. Propagate probability for both possible starters with equal mass over all still-live hit counts 0–2 on each side. Absorb a third hit, then count any remaining mass after 24 shots as a draw. Cache by effective stats and rules version. Never consult a rolled plan for the preview. Use unrounded win and loss probabilities W and L.

```text
risk   = clamp((0.90 - W) / 0.65, 0, 1)
loss   = round(3 + 6 * risk)
target = 4 + 6 * risk + (regionalBoss ? 4 : 0)
win    = clamp(round((target + L * loss) / max(W, 0.01)), 4, regionalBoss ? 90 : 70)
mean   = W * win - L * loss
floor  = max(0, startingXP - 12)
```

Round halves up. Apply the floor in cumulative trip XP coordinates, including thresholds already spent. Clamp current-form XP to zero and never undo a form change. Pay the full positive delta, split the receipt at the threshold and transfer surplus once. Reprice future fights after a form change.

| Agumon's choice | Win chance | Win | Loss | Base mean |
| --- | --- | --- | --- | --- |
| Hiyarimon | 79.5% | +7 | −4 | +4.74 |
| Armadillomon | 52.4% | +20 | −6 | +7.63 |
| Upamon | 77.7% | +8 | −4 | +5.32 |
| Agunimon | 41.1% | +32 | −8 | +8.42 |
| BurningGreymon | 30.4% | +52 | −9 | +9.53 |
| MegaSeadramon | 26.7% | +77 | −9 | +13.92 |

### Historical calibration before the shield and overflow changes

The figures below describe the first prototype with protection for two duels and a frozen full bar. They are a comparison baseline only. Rerun the sweep with evolving partners, the one-loss shield and boosters before using it for release tuning.

At 160/360, propagate the distribution of integer balances through every selected event with floor, protection and cap. No outside care or passive XP during this calculation.

| Fixed strategy | Mean change | P10 / median / P90 | Net loss chance | Expected wins | Reach finale if first defeat ends travel |
| --- | --- | --- | --- | --- | --- |
| Easy forks, both shelters, shortcut | +55.99 | +23 / +43 / +120 | 0.036% | 4.02 | 22.08% |
| Hard second fork, data then shelter, shortcut | +61.20 | +16 / +56 / +124 | 1.43% | 3.66 | 11.67% |
| Hard forks, both data nodes, elite | +71.15 | +3 / +64 / +143 | 6.99% | 3.69 | 2.34% |

The last column is a counterfactual on this new route. It motivates continuing after defeat. Of 32 fixed choices, hard forks, shelter then data and elite yield +72.74 mean XP. The second data payout increased from 4 to 10 after testing 8, 10 and 12 against the shelter's expected savings. At 330/360 the prudent strategy has a higher mean (+27.91 vs +26.08) but a lower chance of filling the bar (78.9% vs 88.9%) than the risky strategy. That distinction makes the player's objective matter.

Sweep 649 hatched forms × 10 regions × 2 boss slots. The deterministic model checked probability mass and bounds in 38,940 distributions at half bar. No inverted base incentives in 23,325 two-rival forks. Mainline odds never increase. Risk beats prudent mean in 12,828 of 12,980 combinations. The 152 exceptions concern babies. All 1,360 baby matchups, 1,519 child and 1,096 adult matchups put the actual boss below 20%. Of these 3,975 cases, 66 lack a viable guardian. Treat those as launch blockers for the affected routes.

Cross-check with 50,000 calls to `planCombat` each for Agumon vs Pichimon, Betamon, Ikkakumon and MegaSeadramon. With seed 12345678, LCG multiplier 1664525 and increment 1013904223 modulo 2^32, observed wins were 91.018%, 52.824%, 41.094% and 27.1%. All were within 0.5 percentage points of the exact model. Repeat with varied routes before publishing. These are not observations of player behavior.

## Evolution and friendly battles

- Resolve an event using the pre-event form and agreed price. Settle passive time separately before the action, count any credited victory, apply the award, then evaluate branches. Only an actual crossing by multiplayer XP starts a same-stage trial. A care action or adventure event completing the last point evolves directly, even after 99% multiplayer progress. No history-based restrictions. Eggs hatch through an active action.
- If requirements are missing, lock the completed bar, record its source and surplus, show the missing requirement, and recheck on an active relevant event. Preserve active excess once in a separate balance. Protect the completed threshold from losses. For a form with no possible normal branch, use a separate mastery cycle. Do not repeatedly queue a trial.
- On successful trial count its victory once. On loss retain 90% of the goal and wins, with no reset of passive credit. On draw retain the full bar and offer explicit retry. Hold any surplus separately until successful evolution. The proposed practice-opponent exception is out of scope.
- Apply normal eligible selection, reset form wins, start the next form with unmultiplied surplus and a new passive clock. Allow repeated evolution in a trip. Persist each result once. For example, 348 + 32 − 360 leaves 20/480 if Greymon is selected. Keep partner ID, route ID, cursor, original resident and boss IDs, flags, cooldown, shield and remaining boosts. Refresh only unresolved odds and prices with the new stats, never an already committed plan. MegaSeadramon changes from 26.65% and +77/−9 for Agumon to 39.89% and +44/−8 for Greymon. Preserve route identity even if the guardian or relative difficulty would be different on a fresh roll.
- Treat Social separately. Propose friendly wins at half ordinary reward rounded to at most 10 XP, up to 20 XP per trainer per rolling 24 hours. No losses on disconnect, draw or friendly defeat. Keep PvP wins outside branch requirements. Apply the receipt to the actual participant, including reserves, without resuming timers. Local caps are not anti-cheat guarantees.

## Delivery sequence and release gates

1. **Characterization.** Reproduce the scale, transfer, payout, draw and foreground restart issues in small deterministic tests. Return one committed XP receipt with requested and effective change. Keep core policy pure, region data in fields, presentation in animation and webviews, and orchestration in web. Do not add a remote progression service or per-shot socket traffic.
2. **Persistence before UI.** Version the web rules. Store identity, team revision, slot, route, choices, prices, initial XP, floor, charges, stars, event ID, outcome plan and shot cursor. Commit a choice before playback. Use an IndexedDB transaction with phase and revision guards for XP, wins, offer, star and cursor. Reject stale actions and duplicate results. One presentation owner across tabs, with crash recovery. Resume the next unseen shot. Accelerating settles the same plan.
3. **Conflicts.** Persist passive credit, completion source, retained excess, committed branch, pending animation and next route cursor atomically. Advance the saved route's current node ID on evolution while retaining the same partner. Show the evolution between encounters before recruitment. Resume without resampling on reload. Preserve any pending offer against the updated revision. Prevent an active participant from exchanging or entering Arena during travel.
4. **Migration.** Back up locally before writing. Read transfer versions 1–4. Convert both slots once using old stage and old setting. Round the clamped fraction times the new goal, capping incomplete bars one point below goal. Preserve pending trial identity, opponent, target and timestamp, histories, origin, wins, clocks, hygiene, cooldowns and unlocks. Finish in-progress legacy trips on their old policy before converting the save. Reject stale writers.
5. **Compatibility.** Ship readers before version 5 writers. Include compact travel and trial state for both slots in manual save, S3 backup, restore and undo. Validate the 64 KiB transfer and 4 MiB backup limits before writing. Update strict social validators first. Require fresh offers from incompatible clients when source scale is absent. Finish already committed operations under their original contract. Keep compatible readers during rollback and disable new trips first.
6. **Lake pilot.** Test 320 × 568, 390 × 844, 430 × 844, desktop, Safari and Chromium, all four languages and both themes locally. Cover offline reload, double click, background wake, quota errors, two tabs, reserve switching, imported pending duels, simultaneous trial and offer, exact threshold and loss floor. Measure comprehension of shelter, retreat, XP loss and branch eligibility with actual players.
7. **Regional rollout.** Re-run coverage for variable routes, after-evolution pricing and time to successful evolution. Exercise all 198 fallback combinations, including the 66 without a guardian. Verify no added polling. Test credit exhaustion across losses and backup round trips, above-99% saves, eggs, mixed-source crossings, missing prerequisites, exact and surplus payouts, two evolutions, final-boss wins and reloads at each boundary. No production change is part of this proposal.
