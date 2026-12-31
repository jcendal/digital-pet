# Web evolution routes and Dex · design study

## Current rules · v4

The [regional follow-up](../web-evolution-audit/regional-design.md) takes precedence over v3 for new forms. It adds 24 named dual-region goals, eight named hunts and two shared badge checks. Preserve each current form’s saved rules. A voluntary half-bar payment is available again on every full gauge if a tracked goal is missing and a different evolution is possible. The player confirms retry or a random eligible evolution directly on the adventure map or companion screen. Resume the same step after the debit or reveal.

## Baseline · v3

Use the [web v3 implementation log](../web-evolution-audit/implementation.md) and [pair ledger](../web-evolution-audit/web-v3.csv). The following descriptions reflect earlier releases. Since v3 all eligible routes participate, including stars and matching origins. Only the next step can be tracked. Missing goals can hold the bar even on an untracked form. A registered partner permits an optional fusion hold. Fusion remains explicit. All ten recipes are exclusive, including Omegamon and Paildramon. The migration can also preserve an old selection as a hold before the other parent has been discovered.

Implemented locally against 7a435c9 after two design reviews. The earlier baseline and prototypes below are retained for comparison. [Review log](review.md) · [XP contract](rules.md) · [Save compatibility](compatibility.md).

## Implemented web policy

The web Dex and threshold resolver share the canonical paths in [evolution-routes.ts](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts). All 470 non-egg origins with normal branches retain a natural exit. Of 1,281 distinct ordinary pairs, 1,210 require only XP, 30 require victories in three distinct regions, 39 require completing adventures in two distinct regions at stage 4 or three at later stages, and two bond routes require eight meals or individual cleanups in total plus completing adventures in two distinct regions. The additional Tailmon → Mummymon path requires a trainer star in the Inverted Pyramid and an explicit choice. An actual boss grants the star. A guardian counts toward finales only. Combat-3 chests count as completed adventures with either reward. Nine regional eggs each have one explicit extra branch tied to origin. The web Dex displays up to four immediate choices before expansion. Six reviewed pairs have a manual [Dex fusion](../web-evolution-audit/spec.md#manual-fusion-on-web) action at 80% XP. Other device references stay in developer tooling. See the [current evolution audit](../web-evolution-audit/spec.md#local-implementation-after-the-audit).

Progress starts at form entry. Changing or dropping the goal retains progress. A missing objective holds a completed bar. Players can keep playing or confirm an eligible result with surplus carried forward once. A pending multiplayer trial still has priority. Switching saves invalidates the open confirmation. [Compatibility and rollout](save-migrations.md#evolution-guide) cover existing forms and backup formats.

The [companion](../../../assets/design/web-adventure/evolution-live-home.png) links to the [Dex](../../../assets/design/web-adventure/evolution-live-main.png). Inspect a [tracked path](../../../assets/design/web-adventure/evolution-live-detail.png), [undiscovered goal on small LCD](../../../assets/design/web-adventure/evolution-live-locked.png) or [full bar](../../../assets/design/web-adventure/evolution-live-ready.png). These screenshots come from the web build with local sample saves. The tuning still needs human playtesting.

## Three observations

1. The reference importer clamps device care mistakes to the set of possible unclean pile counts. The web evaluates this snapshot after applying the action, including a clean that awards XP. In the [existing Dex](../../../assets/design/web-adventure/evolution-guide-first-color390-routes.png), Garurumon → Mammon shows 0/1/2 with 3+ or 5+ wins. The second branch adds no eligible state. These are allowed values, never progress. The [Pendulum Color manual](https://humulos.com/digimon/penc/manual/) distinguishes missed calls from waste and describes Jogress separately. [Time Stranger](https://www.bandainamcoent.com/news/digimon-story-time-stranger-what-you-need-to-know) illustrates branching through deliberate training. Use actions available in this web game.
2. The runtime catalog contains 1,284 non-egg normal edges and 1,281 distinct canonical pairs. Three aliases refer to the same target as another edge. Sweep care 0–3 and all effective victory thresholds with availableEvolutionTargets. 564 pairs only require XP, 624 depend on hygiene alone, 77 on hygiene and wins, 16 on wins alone. 226 exclude zero piles, 117 accept only three. From clean scheduling this can take 26 hours. No clean exit exists for Leomon X, Numemon X, Rhinomon X or Tyranomon X. From all ten current egg origins, normal graph reachability falls from 378 forms to 309 when always clean, excluding recruitment and exchanges.
3. The web credits adventure wins and won evolution trials per form. Standard peer wins earn capped XP without incrementing this counter. The effective thresholds are 3, 5, 7 and 10. Normal selection is uniform over eligible canonical destinations. Clean Garurumon with three wins gets Mammon one time in six in expectation. Clean Agumon with seven wins gets the Bond route one time in eleven. There are also 359 special and 594 Jogress reference edges. These are excluded from normal selection. 71 forms have only such verified exits. Keep unavailable connections in a separate archive. Never imply that grinding unlocks them.

## Balance model

The initial sample contains 20 repetitions per strategy and per eligible origin, 470 origins and three strategies. Extra Agumon and Garurumon samples extend each to 500 repetitions per strategy. Exclude extras from stage medians. Total 31,080 progressions, 221,213 trips, 1,209,777 sampled outcomes. Use the actual v2 route generator, regional residents, Auto odds, prices, shields, lives, terminal defeats and rematches. Draw one outcome by probability per encounter. No frame simulation. LCG seed 49107, multiplier 1664525 and increment 1013904223 modulo 2^32. Start with zero XP. Model a two-hour gap with the limited passive tick, a meal and a clean for 3 XP each. Stop on first crossing. No recruitment, social, human tactical inputs or telemetry. Strategies use a random easy destination and shelter then first choice, random regions and choices, or random regions with booster then elite and last fight preferred. Use recommended itineraries.

| Stage | Origins | Unique pairs | Hygiene dependent | Win dependent | Wins at full XP, P10 / median / P90 | Median trips |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| 1 | 31 | 34 | 0 | 0 | 4 / 5 / 6 | 3 |
| 2 | 35 | 108 | 63 | 0 | 8 / 11 / 14 | 4 |
| 3 | 85 | 370 | 241 | 2 | 16 / 20 / 24 | 6 |
| 4 | 148 | 371 | 149 | 58 | 21 / 25 / 30 | 7 |
| 5 | 142 | 351 | 203 | 31 | 28 / 32 / 36 | 8 |
| 6 | 29 | 47 | 45 | 2 | 36 / 40 / 44 | 10 |

Of 5,160 baseline runs across the 86 origins with numeric rules, 3,768 reached three wins during the first trip and all reached ten by threshold. A flat 25-win gate would admit 5.4% of stage 3, 59.7% of stage 4 and 99.2% of stage 5 simulations. Harder fights often grant more XP per win. Raising the count alone can favor farming.

## Candidate player contract

- Remove current waste from new web eligibility. Keep mood and cleaning XP. Preserve all unrestricted edges and provide at least one natural XP-only exit at each of the 470 already evolving origins. That promotes at least 159 paths, including 68 previously gated single exits, for a minimum of 723 XP-only pairs. Author optional objectives individually. Avoid automatically translating each mask into a chore.
- Without a tracked objective keep automatic normal selection from eligible canonical results. Explicitly activated exceptional routes require intent. At most one tracked route per partner. Progress accrues from form entry, including before tracking. Changing or removing a goal keeps earned evidence. A met goal guarantees that result at the XP threshold after any required social trial. Missing objectives hold completed XP, allow further play and offer confirmed change to an available alternative. Preserve excess, penalty limits, carry, mastery and adventure continuity. Show a decision only at a safe boundary. Do not interrupt combat or reroll a stored reveal.
- Credit only accepted care actions, one per consumed food or individually removed pile. Track distinct region wins separately from distinct winning finales. Boss and guardian both qualify for a finale. Only actual regional boss victories count for shared stars. Reuse earlier victories via region slot aliases. Never credit a protected loss, draw, repeated event or canceled write.
- Suggested pilot for Garurumon is MetalMamemon by XP, Mammon through a victory in each of five regions, WereGarurumon through completing adventures in two distinct regions. Agumon’s Valor path adds eight care actions to two distinct regional finales. Test Tailmon’s currently special Mummymon edge with one existing Inverted Pyramid star from any partner. This is an authored hypothesis. Its Angewomon exit stays natural. Do not infer valid fusion pairs or consume reserves.
- [Index](../../../assets/design/web-adventure/evolution-guide-v4-color390-index.png) → [available paths](../../../assets/design/web-adventure/evolution-guide-v4-color390-main.png) → [tracked route](../../../assets/design/web-adventure/evolution-guide-v4-color390-detail.png) or [undiscovered goal](../../../assets/design/web-adventure/evolution-guide-v4-color390-locked.png). Keep destination name, ID, sprite, silhouette and accessible labels hidden until discovery. [Full XP](../../../assets/design/web-adventure/evolution-guide-v4-color390-ready.png) · [shared star](../../../assets/design/web-adventure/evolution-guide-v4-color390-special.png) · [short LCD](../../../assets/design/web-adventure/evolution-guide-v4-lcd320-locked.png) and [scrolled controls](../../../assets/design/web-adventure/evolution-guide-v4-lcd320-locked-end.png).

A second experiment used seed 90107, three origins, 500 repetitions and five strategies including random, directed easy first-slot finales, new-region exploration, reduced care and 20% initial XP. For Tailmon the directed strategy selects a real Pyramid boss. The first three allow up to three further trips with protected completed XP. Total 7,500 progressions, 49,902 trips, 332,128 fights. These rates are scenario outcomes and do not estimate player prevalence.

| Goal and strategy | At XP crossing | Before another departure, including remaining current trip and care | By one extra trip including care |
| --- | ---: | ---: | ---: |
| Valor, random | 6.0% | 17.2% | 27.6% |
| Valor, directed | 48.6% | 82.4% | 93.4% |
| WereGarurumon, random | 46.4% | 56.4% | 65.8% |
| WereGarurumon, directed | 100% | 100% | 100% |
| Mammon, new regions | 93.0% | 93.0% | 99.4% |
| Pyramid, no prior star, random recommended | 0% | 0% | 0% |
| Pyramid, no prior star, selected boss | 70.4% | 76.4% | 81.4% |

One care per interval with random choices drops Valor to 0.2% at crossing. Avoid mandatory care grinds. Offer a boss selector for the star and retain risk warnings. Recommended training can replace the boss. Recheck low-care, no-social and carry-heavy cohorts before assigning the wider catalog.

## Implementation gates

1. Add an opt-in typed web policy and a single pure eligibility projection consumed by both settlement and Dex. Keep the shared imported snapshot, token hosts, old pending targets and legacy histories intact. Use canonical target IDs for selection, evidence keyed by stable region IDs and validated boss slots. The Dex needs active form state in addition to the current discovery archive. Keep filters, selection, back navigation and keyboard focus.
2. Commit evidence before threshold resolution in the same version-checked write as the encounter, care or trial. Bind progress to partner and form instance. Reset on a committed form change, pause reserves, remove trainer star entitlements when trading out, and re-evaluate against the receiving trainer. Keep hints and selection out of multiplayer trust decisions. Do not require cloud calls.
3. Version readers before writers. Existing IndexedDB v6 and portable v5 cannot reconstruct per-form regional wins. Preserve existing forms under their old rules until they change, including pending and paused adventures. Preserve explicit pending legacy targets and replace ambiguous legacy copy. Keep old terminal mastery forms terminal until an explicit opt-in path exists. Update portable journey replay, which currently accepts only normal edges, before activating a special. Test restoration, cloud validation, trade, undo, multiple tabs, trial retry, protection against duplicate credit, and legacy rollback. A grandfathered form with a blocked bar must have an explicit optional switch to the new natural fallback without losing XP.
4. Exhaustively check active-path accessibility, single-exit safety, stage skips, aliases, archive-only entries, missing prerequisites, social-only runs, and goal changes while full. Confirm no spoilers in DOM or assistive text. Validate all four locales and both themes, particularly long strings. The prototypes use Spanish and synthetic state only.

## Two additional design reviews

Each comparison reads left to right from the previous proposal to the first and second reviews. The baseline is the earlier design study. All states use sample data.

1. **Hierarchy and visual consistency.** The [Dex comparison](../../../assets/design/web-adventure/evolution-guide-compare-color390-main.png) aligns route counts and separates the current form's stats from possible destinations. Use the same pixel type scale and 44 px controls as Team and History. Reserve the segmented meter for XP. Carry the flag only on the chosen route. On short screens the first revision still required scrolling to follow a route.
2. **Navigation and next action.** The [secret route comparison](../../../assets/design/web-adventure/evolution-guide-compare-color390-locked.png) retains completed counts and shows instructions only for unfinished goals. Use a neutral placeholder without any destination artwork. Put the next action below the scrolling content. On [short LCD screens](../../../assets/design/web-adventure/evolution-guide-compare-lcd320-locked.png), move the XP fraction into the header. Keep both controls reachable and avoid a gold star for a region that has yet to be cleared.

Prefer the second revision for playtesting. A [route switch](../../../assets/design/web-adventure/evolution-guide-r2-color390-switch.png) names both routes and preserves progress. At [full XP](../../../assets/design/web-adventure/evolution-guide-r2-color390-ready.png), the first action continues the current route. Picking another result requires a [separate confirmation](../../../assets/design/web-adventure/evolution-guide-r2-color390-confirm.png). Cancel returns to the choices. Region selection and the evolution handoff are illustrative. No new game state is written.

Test whether players can identify the remaining task, distinguish tracking from committing an evolution and find the next region without assistance. Check translations and real data before rollout.
