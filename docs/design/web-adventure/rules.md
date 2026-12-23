# Functional specification · web adventure

[Brief](implementation-brief.md) · [Code contracts](architecture.md) · [Test catalog](acceptance.md)

The [adventure lives contract](adventure-lives.md) applies to new web routes. In-flight routes created through 0.20.0 retain a single optional shield and advance after ordinary defeats.

Status words distinguish **agreed** behavior from **proposed** tuning. The [plan](../../web-adventure-experience-plan.md) contains goal, time, price and example tables. Use its integer values, not the historical simulation below them. All rules are local per save. Nothing requires login to play an adventure.

## R1 · Journey generation

New web journeys with `combat: 2` apply [three-command combat](combat-commands.md) to fights and use its versioned Auto odds throughout selection and pricing. Earlier journey versions keep the original odds.

**Agreed** — longer scrollable paths with more real decisions in harder zones, increasingly difficult opponents, a known boss and a three-hit duel. **Proposed** — use the existing regional tier and the following indexed recipes. One fork is one decision regardless of the number of enabled buttons. Confirmation, a single encounter, pause, return, panning and skipping a reveal never count.

| Recipe | Ordered stops, numbered from one | Forks | Resource forks | Nominal duels including finale |
| --- | --- | --- | --- | --- |
| Easy | S F C R F V C R F E V B | 5 | 2 | 6–7 |
| Medium | S F C R F V C R F C V R F E V B | 7 | 3 | 8–9 |
| Hard | S F C R F V C R F C V R F C R F V E V B | 9 | 4 | 10–11 |

Nominal counts assume a fight at every C, with or without the optional elite. Taking data at a substituted C removes one duel. A substitute resident at a resource fork adds one. Show the real alternatives at each step. Only the number of decisions is fixed.

S is preview and departure, F a mandatory fight, C two opponents, R a resource fork, V an automatic viewpoint, E a data shortcut or optional elite, B the selected finale. S and V grant nothing. Traverse upward, reveal the next choice and leave the bottom controls fixed. Pause at a branch indefinitely, including offline. The same choice is available on return. A viewpoint offers time to inspect without requiring a click. A single fight can start on explicit action, never on a hidden tab.

**Selection order**

1. Resolve region and location from the saved visit with field helpers. Present both regional boss slots with earned stars, missing star first. Build the candidate route without charging. Pressing Start checks the same partner, slot, revision, available timestamp and catalog. Only a successful commit sets readyAt = now + 7,200,000 ms. Quitting cannot reroll an active trip. Pausing, evolving or switching partners never changes that instant.
2. Use actual stats in new web routes. For a boss below 20% player win probability, label the risk explicitly and recommend a guardian near 38%. The player can still choose the actual boss. Only a real boss can grant a regional star. If no guardian leaves enough compulsory rivals, show the selected local boss as an extreme finale. Get confirmation before starting. Never change the destination or charge for an unsatisfiable route.
3. Exclude eggs, current species and current regional bosses from ordinary residents. Use the existing hit function and exact odds from the plan. Let p be player win probability. For compulsory F positions interpolate from .90 to .55 by F index. For C interpolate the two targets from (.80,.53) to (.67,.41). E targets .34. Prefer p ≥ max(.20, p of recommended final) and nonincreasing p on F then E. Pick from unused residents nearest target, tie-break by stable ID and use an injected random choice among the three closest satisfying candidates in production. Reserve candidates for downstream slots or backtrack. If the preferred pool is too small, fill only missing compulsory positions with remaining locals in descending p order, allowing p below .20 but never below finale odds. A malformed catalogue with too few distinct locals can still return a pool error.
4. A C pair needs a gap ≥ .07 and higher base positive payout **and** higher expected net XP for the riskier enemy before modifiers. If unavailable, offer one viable rival vs +3 data. E without a valid elite becomes a resource fork. Repeated residents are allowed only after exhausting viable unique species and never consecutively on a playable path. Validate fork count and at least two meaningful choices on every reachable path.
5. Freeze IDs, forks, boss slot and resource alternatives once accepted. Record the pricing version. After a form change reprice remaining encounters with the new stats, keeping the itinerary even if ordering, eligibility or the best option changes. Never recompute another roll of a chosen encounter. If a form now matches a scheduled opponent, allow that duel. A post-evolution fork whose prices coincide still offers different species and potential recruits. Show actual amounts.

**Travel warning.** Show the region's fixed Easy, Medium or Hard tier separately from the active partner's risk. Check again before travel. Only confirm when changing regions. Cancel by default and save only on explicit travel. Eggs and computer saves skip the partner-specific assessment.

- Current encounters use the game's tier distribution, nearest-tier substitution and combat stat adjustment. A weighted defeat probability of at least 65% triggers the encounter warning. Otherwise flag only bosses when every boss is below 5% player win probability in medium or hard regions.
- New routes use natural stats and the .20 target. Flag insufficient eligible locals for the mandatory fights and a guardian if both bosses are extreme. Use a boss-specific warning for remaining medium or hard regions where both bosses are extreme. Reassess the chosen slot at trip preview.
- These warning thresholds are tuning choices. Warnings never block the trip, change opponents, consume a cooldown or make network requests.

## R2 · Actions, effects and ordering

| Event | Award | Changes after resolution |
| --- | --- | --- |
| Data | +4 at first cache, +10 at last, interpolate and round between. Shortcut +3 | Can cross a threshold. No effect usage |
| Shelter | +1 life, up to two | Start with one. Victory, draw and evolution preserve lives |
| Booster | Two remaining battles | Each resolved adventure duel consumes one, including draws, losses and bosses. Multiply a win by 3/2 once, rounding halves up after base clamp |
| Victory | Base formula in plan, then boost | +1 current-form victory before eligibility, potential offer and boss slot award |
| Defeat | Spend one life instead of XP when available | With a life, advance or retry a final fight. Without one, apply the capped XP cost and end at the last reached tile. No victory, recruit or star |
| Draw | 0 | Continue unless finale. Finale ends without star. No free new roll |
| Retreat | 0 | Close, keep committed balance, no new star, clear route effects, keep cooldown |

Lives and a booster can coexist. Hide a duplicate booster. At two lives keep the shelter visible but disable it in both the map and choice panel. Data remains available. No effect applies to food, passives, PvP or a trial. Exiting before a committed fight settles is prohibited. A skip action can checkpoint the entire precommitted plan, never abort it.

**Settlement transaction** — reject a stale identity, command or phase first. Use one supplied timestamp. Settle whole due time units for the outgoing form. Apply the committed battle outcome and effects, update victory and star, record the recruitment roll exactly once, then apply active XP, branch and carry. Commit position, effects and owner form together. Retries and terminal losses leave position unchanged. Persist a receipt and any reveal. Render only after commit. If threshold, star, offer and end coincide, present result → reveal(s) → offer → summary. A declined offer leaves the next stop intact. Accepting a replacement is a separately confirmed end of the current trip and archives the original partner. Keep existing 15% proposal after wins, with no silent slot replacement.

## R3 · Progress ledger

For each partner, store integer gauge, current form, passiveUsed, lastTickAt, current-form victories, optional completion and pending presentation. Goal and per-tick amount come from the web policy. Principal only. Settle the clock before a care action, route commitment, battle settlement, team change, manual snapshot and stable partner read. A preview is pure. Reads may settle elapsed time but cannot choose a target or begin a new trial.

- **Agreed.** At most floor(goal / 5) time XP ever per form and never above floor(goal × 99 / 100) by time. Earned time credit survives later losses. Already higher balances remain unchanged. Consume all elapsed whole ticks including blocked ticks, preserve fractional time, never grant negative or duplicate time on clock rollback. Bound multiplication by remaining allowance. If locked, defer the read to the next safe mutation. A reserve accrues no ticks. Resume with its clock shifted by rested time. An actual form change starts its clock at settlement. A declined branch, archive read, failed trial, transfer or mastery loop does not reset allowance.
- **Proposed.** +1 per accepted egg stroke, +3 per consumed food or pile. Use the existing identity checks, food schedule and hygiene cadence. A social food delivery makes food available, never grants a second award. Keep the existing cooldown on the partner. Separate the passive receipt from an active reward even when both mature together.
- A loss is limited to the available balance in the current form. Also cap by the remaining distance to the trip's original net-loss floor. Use journey coordinates J = sum of goals consumed since departure + gauge + retained excess. Floor = max(0, startingXP − 12). A loss debits at most min(quotedLoss, max(0, J − floor), spendableBalance). For a locked full bar only unprotected excess is spendable. Never debit a completed threshold or previous form. Do not set a fresh −12 allowance at each evolution. Passive or care XP earned during the trip is reported separately from the adventure net. Do not subtract projected gains twice.
- Preview always shows the actual loss as one heart or the capped XP cost and the full positive award including carry. Keep base amount, applied change, split between bars and source in the receipt. Moving 348 → 360 → 20 is +32, never −328. If a user acts with a stale quote after an external mutation, refresh it without starting the duel.

## R4 · Threshold transitions

| Threshold source | Commit | Presentation |
| --- | --- | --- |
| Clock | Impossible, even for an egg | Idle or existing pending presentation |
| Stroke | Resolve origin-specific hatch target | Existing hatch reveal |
| Food, cleanup, data, adventure win | Evaluate normal eligible targets once | Reveal directly or show missing requirements |
| Awarded multiplayer win | Latch source at first crossing, commit one same-stage trial | After the peer result. A reserve waits until active |
| Future action on already complete bar | Re-evaluate only on a relevant active change, preserve first source and trial disposition | No duplicate trial, selection or award |

Use normal branches only and preserve care masks, current-form victory tests, canonical IDs and existing selectors. The crossing action controls the source regardless of earlier contributions. A final apple after PvP evolves directly. A zero-award PvP match cannot trigger a test. Count adventure and successful trial wins before checking destinations. Keep ordinary peer wins outside the branch counter unless separately approved. The trial is a local fight. Never transmit it as another peer result.

**Missing conditions.** Hold the full threshold and store the excess separately. Show a reachable requirement derived from real predicates, for example four of five wins. A fifth win while full adds its own reward once, then resolves the branch. A successful PvP trial satisfies the trial requirement while waiting. No passive change or rerender may reroll a branch. Forms with no normal route even at other care/victory values need a distinct terminal policy. Proposed mastery uses one counter per form and consumes whole goals without another duel or stat changes. Do not confuse an unmet condition with permanent absence.

**Trial failure.** Proposed loss leaves floor(.9 × goal), previous wins, used passive credit and retained excess. Store that excess separately from spendable funds until an actual evolution. Clear the failed crossing, allowing the next active crossing to determine the source. A draw retains the complete bar and offers a deliberate retry. Reload is never retry. Repeated loss must not clone the preserved excess.

**Carry.** Apply one rounded award once. On change subtract the outgoing goal, add any retained excess exactly once, reset form wins, preserve trainer history, egg provenance and care rules, and continue the trip. Several evolutions across one journey are legal. For an unusually large stored excess, process each crossed goal through the same eligibility check. A transfer of already awarded surplus is not a new PvP win. Persist a continuation after each form, consume a positive threshold each time, never recurse without a bound. No evolution after a loss or clock tick. Refuse impossible or unsafe integer states on import.
