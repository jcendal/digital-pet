# Functional specification · web adventure

The [v4 regional rules](../web-evolution-audit/regional-design.md) change 34 objectives for new forms and allow a confirmed half-bar retry on each refill when another route is ready. A ready tracked destination evolves directly. No eligible route means a free wait. The player confirms retry or a random eligible evolution directly on the adventure map or companion screen. Resume the same step after the debit or reveal.

The [v3 evolution rules](../web-evolution-audit/implementation.md) supersede earlier route counts and selection restrictions. They leave the battle engine, chest odds, adventure lives and XP prices unchanged.

[Brief](implementation-brief.md) · [Code contracts](architecture.md) · [Test catalog](acceptance.md)

The [adventure lives contract](adventure-lives.md) applies to new web routes. In-flight routes created through 0.20.0 retain a single optional shield and advance after ordinary defeats.

Status words distinguish **agreed** behavior from **proposed** tuning. The [plan](../../web-adventure-experience-plan.md) contains goal, time, price and example tables. Use its integer values, not the historical simulation below them. All rules are local per save. Nothing requires login to play an adventure.

## R1 · Journey generation

New web journeys with `combat: 3` apply [three-command combat](combat-commands.md) to fights and use its versioned Auto odds throughout selection and pricing. Earlier journey versions keep the original odds.

New journeys have a scrollable route, increasingly difficult encounters and a single endpoint. A linked fight and supply form one decision. The supply row shows the consequence of choosing that road. The recipes below count branch and resource rows separately.

| Recipe | Ordered stops, numbered from one | Branch rows | Linked supplies | Nominal duels including finale |
| --- | --- | --- | --- | --- |
| Easy | S F C R F V C R F E V B | 5 | 2 | 6–7 |
| Medium | S F C R F V C R F C V R F E V B | 7 | 3 | 8–9 |
| Hard | S F C R F V C R F C V R F C R F V E V B | 9 | 4 | 10–11 |

The duel counts assume a real boss and combat at every C. Subtract one for a chest and one for each data shortcut taken at C. A substituted supply encounter may add one.

S is preview and departure, F a mandatory fight, C two opponents, R the supply reached on the chosen side, V an automatic viewpoint, E a data shortcut or optional elite, B the rolled endpoint. S and V grant nothing. Traverse upward, reveal the next choice and leave the bottom controls fixed. Pause at a branch indefinitely, including offline. The same choice is available on return. A viewpoint offers time to inspect without requiring a click. A single fight can start on explicit action, never on a hidden tab.

**Selection order**

1. Resolve the saved visit and show the scrollable route with Back and Start. On preparing the map, roll once for a regional boss (roll below .15) or a chest. Reuse this draft when backing out and reopening the same preview. Start commits the exact route shown. Randomly choose among undefeated regional slots first, falling back to both. Only a successful commit sets readyAt to now + 7,200,000 ms. Pause, reload, switching partners and evolution preserve this result and cooldown.
2. Until the final stop is playable, render its tile as a square containing only a question mark. Keep the endpoint out of the header, tooltips and accessible names. Reveal the actual enemy or chest at the final decision. Reserve regional bosses for actual boss encounters and keep the risk flag on extreme fights. Only winning against a real boss can award its star. Guardians remain readable in earlier saves.
3. Exclude eggs, current species and current regional bosses from ordinary residents. Use the existing hit function and exact odds from the plan. Let p be player win probability. For compulsory F positions interpolate from .90 to .55 by F index. For C interpolate the two targets from (.80,.53) to (.67,.41). E targets .34. Prefer p ≥ max(.20, p of recommended final) and nonincreasing p on F then E. Pick from unused residents nearest target, tie-break by stable ID and use an injected random choice among the three closest satisfying candidates in production. Reserve candidates for downstream slots or backtrack. If the preferred pool is too small, fill only missing compulsory positions with remaining locals in descending p order, allowing p below .20 but never below finale odds. A malformed catalogue with too few distinct locals can still return a pool error.
4. A C pair needs a gap of at least .07 and higher base positive payout **and** higher expected net XP for the riskier enemy before modifiers. If unavailable, offer one viable rival vs +3 data. E without a valid elite becomes a resource fork. Repeated residents are allowed only after exhausting viable unique species and never consecutively on a playable path. Validate fork count and at least two meaningful choices on every reachable path.
5. Freeze IDs, forks, boss slot and resource alternatives once accepted. Record the pricing version. After a form change reprice remaining encounters with the new stats, keeping the itinerary even if ordering, eligibility or the best option changes. Never recompute another roll of a chosen encounter. If a form now matches a scheduled opponent, allow that duel. A post-evolution fork whose prices coincide still offers different species and potential recruits. Show actual amounts.
6. When C leads to R, including across V, connect the left option to the left supply and the right option to the right supply. Show each destination on the map and retain it in the accessible name of the choice. Keep the visible combat cards focused on the fight. The harder fight gates the right reward. If only one enemy fits, place it on the right and the data shortcut on the left. Paths rejoin after collecting the supply. Enforce the lane in the map, journey reducer and save reader.

**Travel warning.** Show the region's fixed Easy, Medium or Hard tier separately from the active partner's risk. Check again before travel. Only confirm when changing regions. Cancel by default and save only on explicit travel. Eggs and computer saves skip the partner-specific assessment.

- Current encounters use the game's tier distribution, nearest-tier substitution and combat stat adjustment. A weighted defeat probability of at least 65% triggers the encounter warning. Otherwise flag only bosses when every boss is below 5% player win probability in medium or hard regions.
- Assess regional risk with the active partner. Departure does not provide any manual slot or guardian selection.
- These warning thresholds are tuning choices. Warnings never block the trip, change opponents, consume a cooldown or make network requests.

## R2 · Actions, effects and ordering

| Event | Award | Changes after resolution |
| --- | --- | --- |
| Data | +4 at first cache, +10 at last, interpolate and round between. Shortcut +3 | Can cross a threshold. No effect usage |
| Shelter | +1 life, up to two | Start with one. Victory, draw and evolution preserve lives |
| Booster | Two remaining battles | Each resolved adventure duel consumes one, including draws, losses and bosses. Multiply a win by 3/2 once, rounding halves up after base clamp |
| Victory | Base formula in plan, then boost | +1 current-form victory before eligibility, potential offer and boss slot award |
| Defeat | Spend one remaining life | 2 → 1 protects XP and advances or retries the boss. 1 → 0 ends on the last reached tile and applies the capped XP cost, even if that cost is zero. No victory, recruit or star |
| Chest | 80% regional XP or 20% companion | One draw per chest on opening. No booster, victory, star or additional reward |
| Draw | 0 | Continue unless finale. Finale ends without star. No free new roll |
| Retreat | 0 | Close, keep committed balance, no new star, clear route effects, keep cooldown |

**Chest rules for combat 3.** New maps draw a 25% boss chance and a 75% chest chance. Previously generated maps retain their outcome. The chest roll is independent and happens when the final choice commits. Until then show only the two possible reward types at the chest. Commit either XP or the offered form in the receipt before presentation. Preserve existing receipts and pre-combat-3 chest values.

| Zone | Base XP | XP added per stage after stage 1 | Last stage with an increase | Maximum XP |
| --- | ---: | ---: | ---: | ---: |
| Easy | 18 | 3 | 4 | 27 |
| Medium | 36 | 6 | 5 | 60 |
| Hard | 54 | 9 | 7 | 108 |

Use the active form at the chest. Apply XP through the data award with evolution, carry and mastery. For a companion draw, prefer regional residents of that stage, falling back to the same stage across the catalog. Exclude both team forms, current regional bosses and the [reviewed fusion results](../../../packages/digital-pet-core/src/domain/fusion.ts) across all zones. Also exclude the four fusion-only forms from new victory offers. Keep pending offers and existing team members. An opened combat-3 chest counts once per region and form toward completion before settling XP or offering a recruit. Preserve pre-award eligibility even if the opening form evolves. Already rolled offers keep their original pool. Passing gives no substitute XP.

**Recruitment.** Both battle and chest offers require an explicit slot followed by confirmation. Cancel backs out without writing. Passing a battle offer continues the journey and passing a chest offer shows the summary. Confirmation ends the active journey. Only archive the selected occupant, leave the other partner intact and allow filling an empty reserve. Disable reserve placement for a paused journey or pending trial. Validate again in the team transaction.

Lives and a booster can coexist. Hide a duplicate booster. At two lives a linked shelter becomes a booster, or +12 data if a boost will still be active. Keep the promised supply even when the battle costs a heart. A standalone full shelter is disabled. No effect applies to food, passives, PvP or a trial. Exiting before a committed fight settles is prohibited. A skip action can checkpoint the entire precommitted plan, never abort it.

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
| Food, cleanup, data, adventure win | Evaluate eligible targets once | Reveal directly or show missing requirements |
| Awarded multiplayer win | Latch source at first crossing, commit one same-stage trial | After the peer result. A reserve waits until active |
| Future action on already complete bar | Re-evaluate only on a relevant active change, preserve first source and trial disposition | No duplicate trial, selection or award |

Use the [web evolution policy](evolution-guide.md#implemented-web-policy) for new forms. Preserve imported care masks and victory checks only on existing forms until opt-in or evolution. The same canonical route projection drives XP settlement and the Dex. Following an eligible route selects it at threshold. A regional star route always requires explicit intent. The crossing action controls the source regardless of earlier contributions. A final apple after PvP evolves directly. A zero-award PvP match cannot trigger a test. Count adventure and successful trial wins before checking destinations. Keep ordinary peer wins outside the branch counter unless separately approved. The trial is a local fight. Never transmit it as another peer result.

**Missing conditions.** Hold the full threshold and store the excess separately. Show a reachable requirement derived from real predicates, for example wins in four of five regions. A win in a fifth region while full adds its reward once and resolves the branch. A confirmed switch to an available result spends the completed threshold without granting another award. A successful PvP trial satisfies the trial requirement while waiting. No passive change or rerender may reroll a branch. Forms with no normal route even at other care/victory values need a distinct terminal policy. Proposed mastery uses one counter per form and consumes whole goals without another duel or stat changes. Do not confuse an unmet condition with permanent absence.

**Trial failure.** Proposed loss leaves floor(.9 × goal), previous wins, used passive credit and retained excess. Store that excess separately from spendable funds until an actual evolution. Clear the failed crossing, allowing the next active crossing to determine the source. A draw retains the complete bar and offers a deliberate retry. Reload is never retry. Repeated loss must not clone the preserved excess.

**Carry.** Apply one rounded award once. On change subtract the outgoing goal, add any retained excess exactly once, reset form wins, preserve trainer history, egg provenance and care rules, and continue the trip. Several evolutions across one journey are legal. For an unusually large stored excess, process each crossed goal through the same eligibility check. A transfer of already awarded surplus is not a new PvP win. Persist a continuation after each form, consume a positive threshold each time, never recurse without a bound. No evolution after a loss or clock tick. Refuse impossible or unsafe integer states on import.
