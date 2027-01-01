# Adventure duel · three commands

[Brief](implementation-brief.md) · [Screens](screens.md) · [Balance study](review.md#three-actions--offline-balance-study-only) · [Existing save rules](compatibility.md)

**Decision.** The player chose layout A, two guards per side per fight, and the three-command system below. This replaces the earlier optional single intervention and energy proposals for new web adventures. New web journeys use combat version 3 and policy 2. Existing combat version 2 adventures and web Social duels retain policy 1. Unversioned and version 1 routes finish with the original planner. The illustrated examples were prototypes. See the review log for runtime coverage.

## Web adventure areas

Offer two different areas, uniformly drawn without replacement after generating the itinerary. Preselect the first. Switching selection leaves the itinerary and hidden finale intact. Commit the selected area at departure. Recompute each side independently for each opponent and after evolving.

- Vaccine beats Virus, Virus beats Data, Data beats Vaccine. The advantaged side gets four points.
- The area adds two points to each matching fighter. Free is a neutral field and never matches an attribute. Other and absent attributes have no special matchups.
- The target beside the score shows the active total including guards. Inspect the score during a manual turn to compare both fighters. The map uses the same adjusted duel odds for win estimates and XP prices. Route generation uses the original odds so changing fields cannot redraw paths.

## One encounter

Use both catalog forms' existing strength and evasion. Start at zero hits, two available guards and zero pending accuracy boosts on each side. Draw one fair initiative coin and keep it throughout the fight. Every round each side chooses one order without seeing the current opposing choice. Both guards take effect before either shot. Attackers act in initiative order. A third hit ends the duel immediately, even on attempt 24. Otherwise 24 attacks without a winner draw. Each hit scores one. Misses and stopped attacks count as attempts. Guarding never counts as an attempt. A double guard advances the round with zero shots. At most four individual guards can be spent in a fight, so 14 rounds suffice for termination.

| Order | Effect on this round | Effect on the next attack |
| --- | --- | --- |
| Atacar | Roll normal accuracy unless blocked. A guard cancels it. | Consume all pending accuracy even on a miss or a block. |
| Defender | Spend one available guard and forgo shooting. Stop a normal strike. | Add eight percentage points even on a double guard or a penetrating hit. |
| Potente | Against an active guard, always break it and score one hit. Otherwise roll at 80% of boosted normal accuracy. | Consume all pending accuracy even on a miss. |

The cap is **two uses total per combatant per fight**. Attacking clears the pending bonus, never restores a guard. A third guard is invalid. The choice remains visible but disabled. A stale input must not turn into a different move. A penetrating hit does not destroy any additional guard. Under policy 1 a heavy can still miss against a guard. Neither action interacts with the separate journey shelter, which protects XP only on defeat.

For new web trips use the unrounded `hitProbability(attacker, defender)` plus the field and attribute points divided by 100 as p, capped at 0.95. Older trips without an area use the original probability. With g guards since the last attempted attack, normal accuracy is `min(0.95, p + 0.08 * g)`. Heavy accuracy is `max(0.05, 0.8 * normal)`. Apply the cap before the multiplier. Resolve using full precision and a roll strictly below the threshold. Keep the hit probability internal. Show the sum of active points beside the score before the cap and heavy multiplier. Keep the chance to win the entire fight on the route screen.

## Adventure opponents · combat 3

The current stage determines the skill band. The numeric part of the species ID cycles through offensive, defensive and balanced styles. This stable assignment avoids a new save field on every map node. It is a tuning choice. Changing the assignment or weights requires a new rules version because imports recompute old prices.

| Stage | Skill | Information used before choosing |
| --- | --- | --- |
| 1–2 | Simple | Style and its own legal guards. Can waste a heavy after the player has spent both guards. |
| 3–4 | Normal | Remaining guards and accumulated aim on both sides. Never use heavy against an opponent with zero guards. |
| 5–7 | Smart | Also evaluate both base hit chances and whether the player used heavy last round. Retain some chance of guarding after a heavy. |

All skills draw from weighted actions using the existing independent order roll. The smart opponent never receives the pending command, shot roll or any future random value. One bit of memory expires after the following exchange and is local to that fight. The player's Auto and Skip use normal balanced tactics. Both fighters have the same accuracy, guard and damage rules. No AI request leaves the device.

The approach uses the weighted selection described in [An Introduction to Utility Theory](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf). [Research on repeated simultaneous choices](https://pubmed.ncbi.nlm.nih.gov/38657419/) motivated testing predictable transitions such as alternating attack and heavy. The thresholds and frequencies are local design choices. See the [balance review](review.md#opponent-balance--combat-3).

## Screen contract

![Two consecutive guards, same initiative and actual commands](../../../assets/design/web-adventure/commands-rounds.png)

Agumon faces MegaSeadramon. The shield icons beside each fighter show remaining guards. After two blocks, Defender stays in place and becomes unavailable. These three frames show the same initiative, sprites and action positions before and after each guard.

![Independent examples of guard penetration, a tied score and victory](../../../assets/design/web-adventure/commands-outcomes.png)

- Keep the partner case, location, role, theme, type and navigation. Show the acting order above the field. Align each name with three hit squares and two guard icons. Filled squares count successful hits scored, not lives lost. Group and name both counters for screen readers.
- Put Atacar, Defender and Potente in one fixed row below the field. Each button contains only its pixel icon and verb. Keep the round above the row. Omit probabilities, bonus values and secondary figures from the commands, hints and accessible labels. Expose remaining defenses once with the fighter's score. Use a dashed disabled control after the last guard. Keep shape, text and contrast in LCD. Never encode state by hue alone.
- Show a shield beside the guarding sprite, then one result at a time. On piercing hits remove the shield, play the normal injury pose, announce the broken guard and credit exactly one hit. Keep the last exchange's two short labels until the next command. Avoid repeated modals. Preserve sprite orientation, assigned projectile and clear space for feedback. Announce both moves and score once, with a reduced-motion equivalent. Disable repeated input during playback.
- Auto is an explicit hands-free toggle. Turning it off finishes a committed round before returning control. Manual play has no countdown or background decisions. Keep focus on an available command, touch targets at least 44 px, and the same scene height on every round and result. Localize all copy using the existing four locales. Test long translated labels before shipping.
- The prototype's scene selector, sample pairings, restart and repeat are for review only. In production, continue to the existing route receipt, XP and evolution flow. Do not expose a reroll. Navigation remains subject to journey locks.

## Runtime integration

```mermaid
stateDiagram-v2
    [*] --> Choice
    Choice --> Ready: freeze quote, stats, initiative and seed
    Ready --> Committed: lock both orders and resolve once
    Committed --> Playback: persist result before drawing
    Playback --> Ready: nonterminal round acknowledged
    Playback --> Receipt: final playback acknowledged
    Ready --> Receipt: skip remaining rounds using Auto
    Playback --> Receipt: reuse committed round then skip remainder
    Receipt --> [*]: existing settlement and acknowledgment
```

1. **Rules.** Add a separate pure adventure round reducer beside `digital-pet-core/src/domain/combat.ts`. Preserve the existing `planCombat` and `combatOdds` contracts for legacy duels and all other callers. Expose a legal-order projection, aim calculation and ordered playback events. Never let the opponent policy read the submitted command or its roll. Use independent deterministic draws keyed by encounter seed, round, side and purpose. Preselect the opponent from the prior state. Both actors must use identical rules.
2. **Policy.** For policy 1 both sides in Auto use a guard on the first 25% of draws if available, heavy on the next 19% if the target has guards left, otherwise normal. Draws for unavailable actions become normal. The study's mixed validation population differs from this prototype policy. Version any future tuning separately. Check repeated openings, adversarial play and whether six rounds feel slow. No added timers, socket changes or remote progression.
3. **Odds.** Calculate both sides' Auto outcomes with the same transition rules before enabling new journeys. Sum over initiative, actions and hit branches. Memoize by policy, combat stats, hits, remaining guards, pending boosts, initiative and attempts. Each transition decreases remaining attempts plus guards. Validate latency and distribution before selecting an exact or precomputed implementation. Use a single versioned quote in route generation, region risk, choice display, XP and transfer verification. Label it as Auto odds. Lock the price when the fight is accepted. Never reprice after a manual choice. The original 20,000 duels are balance evidence, not a lookup table.
4. **Web state.** In `web-digital-pet/src/domain/adventure/journey.ts`, add a discriminated interactive battle branch. Keep current `battle.plan` and checkpoint logic for legacy fights. Freeze the same form, balance, passive XP, spendable amount and quote as today. Record trip and encounter IDs, rules and policy versions, seed, side to open, round, attempts, both scores, guards and boosts, current subphase and any committed orders, events and playback cursor. Use matching owner, revision, encounter and round as a write condition. Reject duplicate, stale and illegal commands. A single transaction commits the round before animation. Resume missing events, never reroll. Guard-only rounds need a round cursor independent of shot count. Supply one terminal outcome to the existing settlement path. Ensure only one receipt and one effect consumption.
5. **Presentation.** Keep state in the web journey controller, projection in the partner view and animation in `digital-pet-animation`. The renderer reads events without resolving them. Skip completes any committed round and uses the same deterministic Auto choices for the rest. Reload, backgrounding and double-tapping cannot change outcomes. Stop Auto when hidden and resume according to the saved setting only on the active owner. The design prototype deliberately has no persistence.
6. **Compatibility.** Version at journey creation. Assign unversioned journeys to the old planner via the ordered save migrator. Preserve their pending fights, route, quote, XP, star and receipt semantics until completion. Keep choice-only snapshot restrictions in `domain/transfer/journey-reader.ts`. Validate each history entry with the matching version's odds. Reject invalid or future data without overwriting local progress. Do not enable new writers until storage, import, cloud restore and rollback can read the new version. Evolution trials, Cursor and OpenCode keep their existing rules. Web Social uses the peer protocol below.

## Acceptance gates

| Case | Expected behavior |
| --- | --- |
| Commands in both themes | Icon and action name only, including after both blocks. Verify internal accuracy with the reducer. Never derive it from a visible percentage. |
| Two guards then a third input | Both defenses spent. +16 points before cap. Third command rejected without consuming a roll. |
| Guard → attack → guard | Two separate +8 boosts. Neither attack restores a defense. |
| Guard against guard, normal or heavy | Both spend on double guard, normal is stopped and a heavy pierces for exactly one hit under policy 2. |
| Base 88%, two guards | 95% normal and 76% heavy. Both clear the bonus, including on a failed attack. |
| 2–2, both would hit | Initiative decides. Cancel the second shot. At attempt 24 check victory first. |
| Auto, skip, hidden tab, reload and second tab | Identical policy and seed yield the same remaining results. Award once, including shelter, boost, boss star and evolution. |
| Old journey or unknown version | Complete old saved plans exactly. Refuse unknown versions without resetting the save. |
| Responsive layout | Check 320×568, 360×640, 390×844, 430×932, both themes, keyboard, reduced motion and four locales. No clipping or HUD movement. |


## Animation fidelity · web design revision

Keep the existing normal animation, pose changes, timing, projectile and impact logic. The heavy command uses the **same shot** in the same direction. User direction supersedes the earlier large, finely detailed shield mockups. Do not select a fire effect in response to a heavy command.

- Use the active theme's resolved attack. Color uses `colorArtworkScene` and LCD uses `renderEvolutionBattleArtwork` with the sidebar HUD exclusions. A species may have different artwork in each theme. Preserve the existing generic fallback where it applies. Never derive one theme from the other's projectile.
- Draw the guard on the fighter grid. The reference uses a nine-column silhouette about one fighter tall, with a solid rim, translucent fill and a reduced star. Keep the guard near the defender's leading side. Validate anchors for different poses and body shapes. The reference uses a 55-column stage. In production derive the origin from the live viewport, the two 16-column fighter slots and the 12-column gap.
- Introduce the heavy windup before travel. The prototype uses eight 70 ms ticks aligned with the previous pause for comparison. Add small highlights outside the occupied projectile pixels. Preserve the original shot's shape, palette, speed, mirroring and size. Use a separate presentation layer and keep it outside the base sprite atlas.
- Detect contact from the visible leading edge rather than a single fixed tick. On a stopped shot, remove it after contact and leave the defender uninjured. On a successful heavy, split an active guard, play the normal contact reaction and award one hit. Without a guard omit break effects. A miss never shatters the guard or scores. Keep simulation and presentation clocks separate.
- Compare normal and heavy per direction, theme and frame, including sparse and generic shots. Check the effect mask against the base projectile. A blocked normal may terminate early. Honor reduced motion and skip. The live web presenter now adds these effects to the current frame. The recorded prototype remains a separate reference.

## Storage and playback

IndexedDB v5 tags existing route records with combat version 1 in the active, reserve and rollback slots. A portable v5 file without a combat field retains the original planner on import. The portable reader reconstructs the route and validates its receipts with the matching version. Only a choice can be exported. A client pinned to IndexedDB v4 will reject the upgraded database. Any deployment rollback must retain the v5 reader.

The interactive battle stores the current state, seed, fixed initiative, policy, base accuracies, player order history, Auto setting and optional committed exchange. The exchange contains both orders, ordered strikes, the next state and the index of the first unacknowledged strike. A double guard has one presentation acknowledgment. Reload can replay the interrupted strike from its start. The final acknowledgment and settlement share one transaction. Skipping first takes the committed next state, then resolves the remaining rounds with the same Auto policy.

The Auto estimator compiles the legal guard and aim transitions once. It propagates the nine live score pairs through the graph and absorbs a win, loss or draw at the correct attempt. Initiative is symmetric until a simultaneous win or the single remaining attempt. Cache entries are keyed by both opposed stat differences, skill and style. Smart decisions also require the previous heavy flag in the transition graph. The route price remains fixed after choosing a fight, including when a player switches Auto on or off.

## Web Social duels

Both friend challenges and six-digit codes use battle protocol 2. Each side accepts once, then plays from the left. Both choose in parallel. Auto controls only the local fighter. Waiting disables all three commands and offers retreat after 1.5 seconds. Skip remains specific to Adventure.

- Keep the existing ordered socket channel and invitation window of 120 seconds. The channel expires 15 minutes after opening. Each player has 20 seconds from the end of the previous animation to choose a command. A timeout submits a normal attack using the same commit and reveal flow. Missing peer messages have separate transport deadlines. No heartbeat or mailbox polling is needed.
- The challenger is always the canonical player. Both commit to the initial randomness and then to one order per round, binding a fresh nonce to battle ID, round and role. Reveal only after both commitments. Combine both nonces in challenger order with the initial seed and round to resolve the exchange. Mirror the presentation for the receiver. Never substitute AI for a missing peer.
- Hold the local fighter while playing. A reload or retreat before the final agreement abandons the live session. A lost close message may leave the peer waiting until the deadline. Release the reservation without a prize. A prepared report must instead follow the durable decision, including when the socket is lost.
- Both devices report the same digest covering fighters, seed, shots, outcome, frozen stats and round transcript. AWS checks matching reports from channel members. It does not simulate the battle or validate a player's inventory. Deliberate disconnects can still prevent a result before commitment.
- On agreement, write the pending result before playing the last round. Validate the transcript with the shared reducer, replay only that round on recovery and use the existing atomic reward receipt. Keep the original alternating-shot reader for stored v1 battles. Live v1 and v2 clients cannot play each other. Deploy the longer backend channel lifetime before the web client.
