# Web evolution audit and proposal

## Web v6 · Inverted Pyramid badge and boss rotation

Lucemon: Satan Mode (6-079) → Lucemon X (7-027) requires a full stage gauge and the shared Mystery badge. The badge comes from raising Tsumemon into Gazimon from the Pyramid egg. A boss star alone unlocks the egg, not the badge. Previously terminal partners keep their mastery and can opt in by tracking the route. New forms use route version 6. The catalog now has 1,050 solo routes including 28 badge routes, 493 forms reachable from eggs and 505 including fusion lines. Recruitment uses the normal non-boss rules for former bosses.

The web roster has eight Virus, five Data, five Vaccine and two Unknown bosses. The eight named hunts retain their slots and the boss roll stays at 25%. Beelzebumon X now targets Armagemon (7-002) in the Wasteland. Stars earned for Ogudomon (7-031) or the earlier 6-014 in that slot still count. The beach form (6-017) does not count. Angemon is now a boss and leaves new chest rolls, but remains breedable from Patamon or Plotmon for Shakkoumon. Both angels can be raised from starter or savannah lines. Keep device rosters and historical maps separate. See the [adventure review](../web-adventure/review.md) for compatibility. Release the backend save reader together with the web client.

## Web v5 · implemented locally

The player approved [distribution H](variety.md) plus [27 badge routes](badge-variety.md). Compared with v4, [164 changes](variety-proposal.csv) and 25 additional badge requirements affect 189 distinct pairs. For new forms the 1,049 solo paths comprise 458 XP-only, 158 care, 155 general victory, 148 clear, 64 named victory, 22 combined care and clear, nine egg origin, eight named hunt and 27 badge routes. All ten manual fusions remain separate. The bonus for a previously earned Pyramid star is retained as an alternative for Tailmon. All nine badges have one use at each of stages 3, 4 and 5.

Database 13 closes out old writers. The active, reserve and rollback partners keep their current route version, target and progress. New forms and voluntary adoption by previously terminal forms use route version 5. Portable journey files stay at format 8. The reader accepts a v5 Pyramid evolution in a paused trip without requiring a boss star. The Dex explains the team-wide requirement before following an unearned badge. Newly earned badges become available even within a single multi-form XP award.

Audited all 1,049 pairs against H and the badge ledger, including the 13,824 marked and unmarked badge checks. The browser cases cover the Dex, hidden destinations, profile link, renewals, journey decisions and database upgrades. Publish the backend validators and the web bundle together through the unified release. Do not deploy the frontend alone.

## Web v4 · implemented locally

Read [regional objectives and repeated XP decisions](regional-design.md) and [the 34 pairs](regional-pilot.csv). Of 1,049 individual paths, 35 require a named win, including eight hunts. Two more require a shared breeding badge. The nine special egg paths and ten manual fusions stay separate. New maps draw 25% bosses and 75% chests. Preserve existing plans and the active form’s earlier route version. The v3 ledger below is the base graph. The player confirms retry or a random eligible evolution directly on the adventure map or companion screen. Resume the same step after the debit or reveal.

## Web v3 · implemented locally

Resume with [A01–A09, validation and open tuning questions](implementation.md), [the 1,509-pair ledger](web-v3.csv), the [brief](implementation-brief.md) and the working tree. This section and the selection contract below supersede the older simulations and proposals. 1,049 individual routes, 582 XP-only, 467 conditional. All ten manual Dex fusions are exclusive. Automatic reach with no objectives beyond egg origin is 181 forms. Full reach across eggs is 492, or 504 including fusions and descendants.

WarGreymon and MetalGarurumon now enter mastery unless held for Omegamon (Omnimon). XV-mon and Stingmon keep their other branches. Paildramon and Omegamon have no individual entry in any web policy. Neither is offered in new chests or after new victories. A previously acquired form or pending recruitment offer stays valid.

Only the current form is grandfathered, except for the seven retired links to fusion results. A previously terminal form can opt into new branches. Versioned web rules distinguish mastery from an unmet goal. An explicit fusion hold pauses ordinary resolution, including mastery, until released or fused. The saved progress, transfer and chest version rules are in [the migration contract](../web-adventure/save-migrations.md). No production deployment in this pass.

## Regional badges and attributes · implemented locally

See the [C–E review](regional-and-attributes.md) and [649-ID attribute ledger](web-attributes.csv). Current migration and draw rules remain in force. The local Profile album derives nine awards from exact egg origin and consecutive non-fusion changes in the same journey, including reserve and retired companions. Team shows the attribute and Dex adds the type on known forms. Seven 12 × 12 icons share their pixel grid between Color and LCD. The metadata has no combat effect. See the [implementation notes](regional-and-attributes.md#implementación-web). The six skipped stages already have requirements.

## Regional access · balance review only

See the [web simulation](regional-simulation.md) and [per-region rates](regional-simulation.csv) at 622168b. This baseline predates v4 badge checks. Badges are never consumed. Nine eggs require a boss win and Tailmon alone needs a specific star for Mummymon. The review found long waits and immediate double evolutions. Alternative chest thresholds remain proposals. No runtime change.

## Individual route selection

Confirmed user decision for the next web design. This supersedes manual-only assumptions in earlier scenarios, including the historical `pick` label. Applies to individual evolution only. Fusion remains a separate explicit action.

| At full XP and after any required trial | Result |
|---|---|
| No target | Draw uniformly from every eligible immediate destination, once per ID. Skip unmet conditions. |
| Eligible target selected | Evolve to that exact destination. |
| Selected target locked with a ready alternative | For v4, ask on each full bar. Pay half a stage only on explicit confirmation to keep tracking, or confirm a ready alternative for free. Earlier versions preserve the free wait. |
| No eligible destination on a progressing form | Wait for free and keep XP. Never select a locked route. |

Evaluate conditions for the current form after crediting the triggering action. Include a goal earned on the same action that fills the XP bar. Previous Dex discovery only affects visibility. An eligible undiscovered destination participates. Three unconditional routes and one gated route yield 1/3 each before the gate and 1/4 each afterwards with no target. Tracking the ready fourth yields 100% for that step only.

The [target filter](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts) now implements this for every eligible destination. The historical proposal’s 142 selection-only rows have been resolved individually.

## Historical studies

The remaining sections describe the development history. Use the implementation log above for active behavior and counts.

## Branch exceptions · design for review

Read [the four candidates and six objectives](branch-exceptions.md) and [the candidate screen](branch-screen.csv) alongside the repaired map. Four is a review threshold. The optional overlay keeps the same reachable sets across the ten eggs combined, changes access by origin and reduces the number of forms without an individual parent from 35 to 33. The base ledgers remain intact for comparison. No gameplay changes.

## Hierarchical balance · comparison map

Read [branch balance](branch-balance.md), [all decisions](branch-decisions.csv) and [every form](branch-forms.csv) after the brief. This scenario replaces the earlier additive recommendation for discussion. It preserves the same local baseline. The first prune broke 56 previously reachable paths to forms. The repaired graph preserves all 413 initial IDs across the ten origins. It proposes 455 removals, 214 additions and 94 rule-only changes. Six local exceptions, XP-only diversity, changes to goals and treatment of outstanding saves remain review items. Checked the exported graph, the map and all nine document tabs. No runtime edits or game suite during calibration.

## Source comparison · design only

Read the [source review and proposed map](source-review.md), [pair ledger](source-comparison.csv) and [candidate routes](candidate-routes.csv) before making any evolution changes. The alternate scenarios are pending design review. The local rules below remain the baseline.

Read the [implementation brief](implementation-brief.md) first. Baseline HEAD `1464ed78e81aaace407afbd5202f6307337a00e3` plus the local evolution viewer. The viewer and its uncommitted work predate this audit.

## Local implementation after the audit

This section supersedes the earlier proposal wherever they differ. Earlier sections and baseline CSVs describe the pre-change release. No push, deployment, online account change or combat adjustment. Reconcile this section with the [follow-up decisions](implementation-brief.md#follow-up-decisions--supersede-the-audit-only-scope).

### Web rules

- A win in each of three distinct regions qualifies for exploration. A cleared region comes from winning the finale or opening the combat-3 chest. Both reward types count on the acting form at settlement. A declined recruit does not remove credit. A chest alone never grants a fight win, boss star or regional egg. No retroactive credit. Two clears for stage 4 and Bonds, three for later stages. Care and XP remain unchanged. The two independent region sets are necessary when a form change precedes a chest.
- A zero-XP offer can resolve a completed goal. Existing trial restrictions, held surplus and reveal ordering still apply. The offer records its pool version and reserve alongside the pre-change opener. Accepting it validates the original pool after reveal. Offers already rolled under the old rules remain valid. Legacy adventures keep their original completion bonus.
- In-game Dex only offers immediate playable routes. Four are initially visible. The tracked route comes first, then regional, special, familiar and discovered choices. The rest expand in place. User selection applies for one evolution. No final destination planner. Keep unseen portraits and names hidden through confirmation, including the regional branch. The existing public egg hatch list remains the sole explicit exception. Device references stay in developer tooling.
- Database 10 fences older writers and accepts ongoing combat 3 from database 9. The upgrade never grants an evolution. Keep route records with version 1 until a chest adds a clear, then use version 2 with independent region sets. Old saves lacking route progress keep their original transition until opt-in. Portable v7 handles new progress, regional steps in paused trips, both team members, backups and pairing. Keep readers for 1–6. Deploy the shared backup reader before the new client and retain it on rollback. A v6-only peer needs an update.

### Regional comparison

[Current forms](current-forms.csv) and [current links](current-links.csv) cover 650 IDs and 1,332 active links including eggs. Compared every regional membership and every XP-only probability against the original ledgers. Deliberate coverage rises from 378 to 413. Zero old routes lost and zero XP-only visit probabilities changed. The new authored links are web design choices, not claims about official lore. They require a matching individual origin and explicit choice. No extra stats or automatic weight. Recruit and classic sources remain distinct. Exclusive counts compare only the ten egg families.

| Origin | New immediate option | Reach before → after | Exclusive before → after |
|---|---|---:|---:|
| Starter | Unchanged | 218 → 218 | 38 → 32 |
| Savannah | Tunomon → Lopmon | 116 → 122 | 8 → 14 |
| Beach | Pukamon → Swimmon | 94 → 99 | 14 → 16 |
| Forest | Tanemon → Hawkmon | 109 → 115 | 24 → 25 |
| City | Capromon → Junkmon | 96 → 100 | 22 → 24 |
| Dino | Babydmon → Monodramon | 37 → 62 | 9 → 16 |
| Jungle | Mochimon → Wormmon | 81 → 104 | 5 → 7 |
| Wasteland | PetiMeramon → Ghostmon | 126 → 137 | 11 → 14 |
| Castle | Yarmon → Dracumon | 56 → 65 | 19 → 22 |
| Pyramid | Tsumemon → Gazimon | 4 → 53 | 3 → 8 |

Starter shares DarkTyranomon, Tuskmon, Hudiemon, Gokimon, Archnemon and Paildramon with additional families. It remains first in total and exclusive reach. Pyramid retains its original automatic shortcut. A separate emblem for raising a local lineage is only a proposal. It could record a milestone once per save without extra power, material rewards or a visible target chain. No emblem data is written.

### Manual fusion on web

Six reviewed unordered pairs are executable. Four results now require fusion for new acquisition through gameplay. Dex → discovered form → Fusion shows the immediate pair only. A matching lead can confirm from either side. The [registry](../../../packages/digital-pet-core/src/domain/fusion.ts) is independent of the 196 historical device targets. No automatic exit was deleted. The historical CSVs count single-parent links and exclude two-parent recipes.

| Parents | Result | XP required | Policy |
|---|---|---:|---|
| Angemon + Ankylomon | Shakkoumon | 384 / 480 | Exclusive |
| Aquilamon + Tailmon | Silphymon | 384 / 480 | Exclusive |
| Apollomon + Dianamon | GraceNovamon | 576 / 720 | Exclusive |
| BlitzGreymon + CresGarurumon | Omegamon Alter-S | 576 / 720 | Exclusive |
| XV-mon + Stingmon | Paildramon | 384 / 480 | Keep five solo inputs |
| WarGreymon + MetalGarurumon | Omegamon | 576 / 720 | Keep two solo inputs |

- All twelve parents occur in at least one current chest pool. Ankylomon and XV-mon have no path from a regional egg. Shakkoumon may therefore be harder to discover than Silphymon. All six results stay out of new chests and the four exclusives also stay out of new victory offers. Preserve already rolled offers, existing partners, valid transfers and trades.
- Use actual form events in current, reserve and retired histories. Seeing an enemy or the public hatch list is insufficient. Neither the name nor the image of a missing parent or result is shown. No requirement to have both in the team. No other partner changes.
- Require the lead's current gauge to reach 80%, rounded up. Mastery cycles and held XP do not count. Normal auto-evolution or mastery rollover can still occur at 100%. The player spends the current bar, keeps any protected surplus, and starts fresh progress on the result. Prevent overflow into a further stage, pending trials, full portable history, unfinished trips in either slot and conflicting mutations. This command never starts a duel.
- The IndexedDB write rechecks save identity, team and lead revisions, locks, XP and the exact pair. It commits the owner, an event with optional fusionPartner and the reveal together. The portable v7 reader verifies the previous form, other parent and result. Old histories need no synthetic evidence. Retry from the persisted animation checkpoint with no second grant. Preserve normal evolution playback. Color and LCD render only the two inputs before frame 36. Reduced motion skips the charge.
- The developer tree and map show a separate clickable recipe in the top bar with filters for ingredients and exclusives. Do not infer standalone ancestry or random odds from these links. Examon is still pending review.

### Pre-fusion availability audit (historical)

Zero executable fusion-only results. Of 196 distinct archived Jogress targets, 28 lack active single-parent routes. Four of those also have special references, leaving 24 with only Jogress references. The archives do not encode valid pairs. Six pairs reviewed in pass 5 are now explicit chest exclusions, reducing the union from 629 to 623. Omegamon and Paildramon retain their two and five active inputs. Shakkoumon, Silphymon, GraceNovamon and Alter-S have none. Examon remains pending confirmation of the recipe. No species has been taken out of an existing automatic evolution draw.

**Before release**, address availability for new saves. In an offline probe of combat 3, iterate the 649 non-egg players, regions and slots, skip regions with no remaining candidate or candidates harder than the boss, generate 16 reward plans per retained combination using seed 481, and retire results once seen. Of 162,128 attempts, only GraceNovamon and Omegamon appeared among the six. This sample does not prove absence. Separately, Alter-S is resident only in Village and fails the boss difficulty ceiling against both slots for all 648 other forms. It has no new solo source after the chest change. Shakkoumon and Silphymon can meet the ceiling but face equal-stat ties ordered by ID and selection among the closest three. Their availability is unproven. Do not claim that surviving in a region file guarantees a recruitment opportunity.

Preferred next decision, still pending: require an exact active parent plus the other parent recorded in the local Dex. Use the same archive as the Dex, including active, reserve and retired histories. A preview, encounter, offer or public hatchling list is insufficient. Make fusion manual, hidden until discovery and non-consuming for the reserve. First candidate is Alter-S. Review availability of both parents before expanding. Ankylomon and XV-mon still lack regional ancestry. Keep legacy selections, Paladin draws and old histories unchanged. Do not treat having a portrait as proof of performing a fusion.

### Validation

Root validation and static export passed. 167 web and 67 backend unit cases. Chromium passed 44 checks for migration, evolution, team and journey, then 21 with Color preference including both reveal themes and duel recovery. Rechecked the final Dex order on LCD and Color. Fixed small LCD overflow, an unsupported combat-3 checkpoint in the database preflight, and test fixture version and quota mismatches. Re-ran seeds 481 and 117 across 353,280 plans. The first seed reproduces the original comparison byte-for-byte. Median modeled starts with the new rules are 3.27, 6.68 and 10.03. No production telemetry or live backend validation.

## Historical audit progress

- Passes 1–6 complete. Recommendation awaiting product decisions. No gameplay changes authorized by the audit.
- Start with the [objective and compatibility proposal](#1-repair-objective-pacing-first), then [family and branch changes](#2-give-each-family-a-reason-to-return-and-simplify-choices), then [the optional fusion pilot](#3-pilot-one-real-fusion). The first addresses the mismatch between rare bosses and repeat objectives without replacing current mechanics.
- Evidence includes [650 saved IDs](forms.csv), [2,359 active and reference rows](links.csv), [41 final-fight comparisons](finales.csv) and [71 route comparisons](pacing.csv). Re-run the [offline study](#evidence-and-reproduction) and check HEAD after compaction. Preserve the distinction between shipped behavior and the design below.
- Validation on the working tree passed. Root check 10/10 tasks, web unit suite 161/161, root build 4/4 tasks. Regenerated all four CSVs and compared byte-for-byte. Verified local documentation links, canonical edge uniqueness, stage order, objective counts and terminal probability mass. This is a source audit and offline simulation without production accounts, telemetry or new browser flows.

## Pass 1 · Which rules actually run?

The current web policy lives in [evolution-routes.ts](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts). A new form has a `routes` object. The web calculates candidates independently of the device masks. A followed route supplies one eligible ID when ready. Without a target the engine draws uniformly from ready routes except the star route. A pending target can hold a full bar and carry excess. A social completion additionally passes through its trial. Newly reached forms reset objectives, even within a multi-form award. Terminal forms use mastery. See [web XP](../../../packages/web-digital-pet/src/domain/pet/web-experience.ts), [thresholds](../../../packages/digital-pet-core/src/domain/experience.ts) and [selection](../../../packages/digital-pet-core/src/domain/evolution-battle.ts).

An old non-egg partner without `routes` uses [the device resolver](../../../packages/digital-pet-core/src/domain/evolution-options.ts) for its first transition. Following a route, confirming an available alternative or changing form moves it onto current rules. A clean removes a pile before eligibility is evaluated. A maxed counter or a prior star cannot reconstruct regional history. The [guide](../../../packages/web-digital-pet/src/client/features/dex/guide.browser.js) projects the modern choices even for legacy forms, with a warning. This can explain mismatches. Cursor and OpenCode still need the shared legacy rules.

[The importer](../../../scripts/import-evolution-reference.py) merges devices by ordered pair. A normal observation wins over special and Jogress, then Jogress takes precedence over special. Explicit care evidence takes priority, ranges are clamped to 0–3, alternatives within a pair are ORed. Sources are pooled across observations. Source count does not certify a specific predicate, stage or partner. [Snapshot](../../../packages/digital-pet-core/src/data/evolution-reference.json) reviewed 2026-10-16 per metadata. 1,284 normal + 594 Jogress + 359 special + 12 withdrawn = 2,249. Runtime adds 72 further unverified historical references and 31 classic hatches. Three duplicate normal targets collapse via the DORUguremon alias. Web activates one special pair. Thus 1,281 + 1 + 31 = 1,313 unique active catalog links. The ten separate regional hatches make 1,323 visible edges. The 1,036 inactive references comprise 594 Jogress, 358 other specials and 84 unverified. The Dex archive only includes special and Jogress. The developer view includes unverified links too.

All 650 catalog IDs and ten egg variants resolve a Color portrait. No missing active targets, duplicate canonical choices, non-increasing stages or cycles. The reference source defines a species, while the gameplay stage comes from the reviewed catalog. For example DoneDevimon keeps ID 5-033 at stage 6. These are structural checks only.

## Pass 2 · Structure and editorial triage

Count actual stages, excluding all eggs from both endpoints unless explicitly called hatches. Reach assumes any valid goal can be deliberately satisfied on the current form. It is a graph upper bound, not population telemetry.

| Stage | Forms | From ten eggs | Classic adds | Neither | No exit | Mean exits | ≥6 exits | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 31 | 10 | 21 | 0 | 0 | 1.10 | 0 | 2 |
| 2 | 37 | 11 | 23 | 3 | 2 | 2.92 | 5 | 7 |
| 3 | 85 | 44 | 37 | 4 | 0 | 4.35 | 21 | 16 |
| 4 | 152 | 91 | 49 | 12 | 4 | 2.45 | 10 | 7 |
| 5 | 148 | 103 | 22 | 23 | 6 | 2.37 | 4 | 7 |
| 6 | 151 | 100 | 19 | 32 | 122 | 0.31 | 2 | 6 |
| 7 | 45 | 19 | 4 | 22 | 45 | 0 | 0 | 0 |
| Total | 649 | 378 | 175 | 96 | 179 | 1.98 | 42 | 16 |

Of the 96 outside both lineages, 82 have no parent at all. A player can enter another component via recruitment. Only 797 of 1,282 active non-hatch pairs start inside the regional graph. No source specifies that stage 7 must be the destination of every line. Stage 6 has 122 legitimate endpoints by current policy.

- Branching median among 470 origins is two. There are 135 singletons, 151 doubles, 63 triples, 46 with four, 33 with five, 24 with six and 18 with seven or more. 75 exceed four (48 reachable regionally). A hard cap of four would hide or remove 172 links. Stage 3 contains half of the 42 six-plus cases. Agumon has 16, Gabumon, Palmon and Piyomon 13 each, Gizamon 10, Blucomon, Jazamon and Patamon nine each. For Agumon even Garurumon, Devimon and Coelamon compete equally with Greymon when untracked. Some are device-supported surprises. A single source is weak grounds for deletion since 825/1,284 raw normals have one.
- Convergence deserves its own review. PlatinumNumemon has 12 parents, Mametyramon and Ebemon X 11, Dinotigermon, Gaioumon and Holydramon X ten. Many paths to the same target undermine exclusivity even if a specific parent has a hard objective.
- Twelve terminals before 6. Moonmon and Sunmon have only unverified exits, Omekamon only specials, Tylomon, Fugamon and Rhinomon none. All six are outside regional ancestry. Nanomon, Gerbemon, Giromon, Jyagamon, Tekkamon and Vademon are reachable stage-5 terminals. Nanomon has an archived special, Gerbemon and Jyagamon have archived Jogress among their options. The other three have no recorded exits. Mastery here can surprise players. Never activate an unverified reference just to fill a hole.
- Eleven pairs share a reference URL. Duskmon, Tailmon, Velgrmon, Whamon, DORUguremon, Raihimon, Armagemon, Dukemon X, Rafflesimon, Rasenmon and RustTyranomon need variant labels. DORUguremon 5-146 has no active parent and duplicates 5-034's exits. Canonicalization of inbound normals does not erase saved history. Only Tailmon 3-025 → 4-047 looks like a self-transition. The [BE chart](https://humulos.com/digimon/vbbe/all/) distinguishes Child and regular Tailmon. The [official entry](https://digimon.net/reference_en/detail.php?directory_name=tailmon) describes the Champion. The child is not regionally reachable. Display the stage explicitly and retain both IDs.

### All 15 jumps across at least one stage

| Origins | Destination | Interpretation |
|---|---|---|
| Agumon, Gabumon | Vritramon, Garummon respectively | Two 3→5 PenZ branches. Separate hybrid choices from typical next steps. |
| Agumon, Gabumon | Their respective Bonds | Two authored 3→7 exceptions with care and finales. |
| Keramon X | Diablomon X | Only exit, automatic 3→7. The [DMX3 chart](https://humulos.com/digimon/dmx/3/) also has a special unlock context. A real device branch can still be an economic shortcut here. |
| Angewomon, Dinobeemon, Mummymon | Imperialdramon Paladin | Three automatic 5→7 shortcuts, even before obtaining Fighter. Highest narrative concern. |
| Dinobeemon, Chimairamon, Mummymon, Paildramon | Imperialdramon Fighter | Four automatic 5→7 shortcuts. Preserve evidence separately from the intended story. |
| Chimairamon, MetalTyranomon | Chaosdramon | Two automatic 5→7 equipment lines. Review catalog stage and alternate forms before changing them. |
| Baalmon | Beelzebumon Blast | One automatic 5→7 variant shortcut. Review the intermediate form. |

These are 13 XP-only jumps and two deliberate Bonds, from ten sources. All ten sources are regionally reachable. Compare the [official Fighter entry](https://digimon.net/reference_en/detail.php?directory_name=imperialdramonfightermode) describing Dragon's transformation and [Paladin entry](https://digimon.net/reference_en/detail.php?directory_name=imperialdramonpaladinmode) describing Omnimon's power. Treat the latter as a separate transformation candidate, not proof that two individuals must be consumed. The review covers every link structurally. Lore checks are targeted, not a certification of every individual device path.

## Pass 3 · What a regional egg actually buys

[Family data](../../../packages/digital-pet-core/src/data/egg-families.ts) select exactly one hatch. [Discovery](../../../packages/digital-pet-fields/src/data/egg-discoveries.ts) gives the starter immediately and the other nine on a first boss victory in the corresponding region. The [store](../../../packages/web-digital-pet/src/client/persistence/pet-store.ts) checks unlocks. Past the hatch, an identical form with identical progress gets the same choices regardless of origin. An originless legacy egg can hatch into 31 forms. Never substitute that for the current starter in measurements.

All columns count distinct non-egg forms. All = deliberate access. XP = only natural edges. New = additional to starter. Own = absent from all nine other regional lineages, ignoring classic eggs and recruitment. Late = Own at stages ≥5. Gate = reachable targets with at least one gated incoming link anywhere. Strict = reachable targets with **only** gated incoming links. End 7 and Early are probabilities of ending at 7 or before 6 respectively, under XP-only automatic progression.

| Region / key | Hatch | All | XP | New | Own | Late | Gate | Strict | Stage 7 | End 7 | Early |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Village / starter | Botamon | 218 | 207 | 0 | 38 | 9 | 28 | 2 | 16 | 21.45% | 3.40% |
| Savannah / savannah | Punimon | 116 | 103 | 32 | 8 | 2 | 19 | 2 | 13 | 16.25% | 6.11% |
| Beach / aquatic | Pitchmon | 94 | 91 | 14 | 14 | 3 | 7 | 2 | 11 | 12.53% | 1.39% |
| Forest / forest | Yuramon | 109 | 104 | 46 | 24 | 7 | 20 | 1 | 6 | 2.94% | 13.19% |
| City / machine | Choromon | 96 | 91 | 33 | 22 | 8 | 12 | 3 | 11 | 26.83% | 2.67% |
| Dino / dragon | Petitmon | 37 | 30 | 9 | 9 | 0 | 7 | 1 | 3 | 10.00% | 0% |
| Jungle / jungle | Bubbmon | 81 | 75 | 22 | 5 | 0 | 15 | 2 | 8 | 13.39% | 7.51% |
| Wasteland / nightmare | Mokumon | 126 | 117 | 33 | 11 | 2 | 24 | 1 | 11 | 27.43% | 2.25% |
| Castle / dark | Kiimon | 56 | 51 | 30 | 19 | 8 | 8 | 1 | 10 | 33.67% | 0% |
| Pyramid / mystery | Kuramon | 4 | 4 | 4 | 3 | 0 | 0 | 0 | 1 | 100% | 0% |

Method. Starting mass 1 at each egg. Visit in ascending stage order. Split each mass equally among ready branches with zero objectives. Sum all incoming probability at shared nodes. Terminal mass is exactly 1 per egg within floating point tolerance. Each form can be visited only once. Probability of visiting is different from probability of ending there. The counterfactual with all objectives met uses the same traversal with every goal except the explicit star. Stage-7 chances for Dino fall to 5% and Wasteland to 18.96% in that scenario. Meeting objectives can dilute other results. None of these estimates includes quitting, death, lack of XP, player targeting or replacement. When following an eligible route, that particular next step is deterministic. No measured player distribution is available.

All 1,024 subsets of ten eggs were compared. All ten are necessary to reach the union of 378. For the 222 reachable forms at stage ≥5, seven suffice and are necessary (omit Dino, Jungle and Pyramid). For all 19 at stage 7, exactly starter, savannah and dark suffice. Their unique stage-7 results among eggs are the two Bonds and Beelzebumon X. The other 26 stage-7 forms comprise four classic-only and 22 outside both. A final stage alone does not measure value.

- Dino has no unique late form but reaches Breakdramon at 19.44% vs starter 2.88%, and Slayerdramon at 16.67% vs 0.83%. Jungle has GranKuwagamon 10.98% vs 1.13% and TigerVespamon 8.60% vs 0.14%. These advantages disappear for someone following the same accessible path intentionally.
- Forest adds the most new forms, yet has the highest early termination. Rafflesimon 6-114 is a frequent destination at 18.24%. The similar 7-036 is a separate ID. The chance of arriving at stage 7 should not be confused with arriving at a species with the same name.
- Pyramid guarantees Kuramon → Tsumemon → Keramon X → Diablomon X. Castle can also reach Diablomon X (11.11% on XP only). From an empty egg this costs 100 + 140 + 220 + 360 = 820 nominal XP against 2,620 through every stage to 7, a 68.7% discount before passive credit. The family skips three bars. Its unlock requires a boss in a hard region. It is an express collectible, not a broad tree.
- Only Village can grow both its local boss IDs, Savannah, Beach, Forest and City can grow one each, and the last five families can grow neither of their own two bosses. This is why “regional” should not imply an eventual local boss.

### Alternate acquisition

[Journey settlement](../../../packages/web-digital-pet/src/domain/adventure/journey.ts) can offer a defeated opponent at 15% including a boss. [Chest candidates](../../../packages/web-digital-pet/src/domain/adventure/chest.ts) use the current stage, exclude active and reserve forms and all twenty current boss IDs, prefer region residents and fall back to the catalog. Across every region and possible starting form with no reserve, 629 non-boss forms can appear, including all 11 strict targets and 186/196 Jogress results. Of 96 outside both egg trees, 86 are potential chest offers. The other ten are bosses. This is a union of pools, not a claim that any one team has direct access to all 629. A recruit is a new individual, not evidence of performing the route.

For a new trip, chance of a particular chest offer = 0.85 × P(reach chest | reward) × 0.20 / eligible pool size if present, conditional on the team at opening. Even with perfect completion, a pool of ten yields 1.7% per start for that ID, not 20%. A boss recruit has an upper bound of 0.15 × 0.15 = 2.25% per start before slot selection and losses. The first boss victory also unlocks its egg regardless of recruitment. Keep “found”, “raised by this route” and “fused” distinct.

## Pass 4 · Care, wins and time to unlock

### Device and legacy rules

[Eligibility](../../../packages/digital-pet-core/src/domain/evolution-options.ts) was evaluated over all 470 branching forms × four pile counts × 13 win counts (0–12), 24,440 states, for 1,281 canonical normal pairs. No upper bound and no minimum above ten occurs. All higher counts therefore match the last bucket. The [links ledger](links.csv) records the actual minimum under each pile count, including alternatives. Counts below are transitions, not users.

| Legacy predicate | Pairs | Interpretation |
|---|---:|---|
| No restrictions | 564 | Always eligible |
| Pile restriction alone | 624 | Some patterns require cleanliness |
| Victory check alone | 17 | All pile counts possible |
| Both dimensions restricted | 76 | Not necessarily a positive minimum on both |
| Any restriction on piles | 700 | 54.6% of normals |
| Must leave piles | 226 | 17.6%, across 146 origins |
| Any win check | 93 | Two can be met with zero wins under another care pattern |
| Must have wins | 91 | 7.1%, across 84 origins |
| Must have wins and leave piles | 4 | Both minima positive |

Minimum piles for the 226 are one for 15, two for 94 and exactly three for 117. Allowed pile sets and pair counts are 0123 ×581, 012 ×311, 01 ×134, 3 ×117, 23 ×93, 0 ×27, 123 ×12, 13 ×2, 013 ×2, 2 ×1, 1 ×1. A range would misrepresent four non-contiguous cases. With no cleaning after a fresh clock, [hygiene intervals](../../../packages/digital-pet-core/src/domain/hygiene.ts) of 2, 8, 16 hours compound to 2, 10, 26 hours. This is not a universal wait per form. Cleaning resets the timer and prior piles can carry over.

Mandatory win minima are three for 83, five for four, seven for two Bonds, ten for two routes to Beelzebumon X. Growmon → MegaloGrowmon and MegaloGrowmon → Dukemon need zero at 0–1 piles, three at two and are unavailable at three. Kuwagamon → Okuwamon needs three or five depending on care. AeroV-dramon → Hououmon needs five when clean but three with one or two. The four joint minima are DarkKnightmon → Beelzebumon, both DORUguremon IDs → DORUgoramon and RizeGreymon → Duftmon, each 1–3 piles plus three wins. Fifteen origins have a win test on their only exit. Among the 796 ordinary pairs starting inside the regional graph, 105 require piles and 79 require wins under these legacy rules, two require both.

| Legacy wins | No option at 0 piles | At 1 | At 2 | At 3 |
|---:|---:|---:|---:|---:|
| 0 | 23 | 23 | 33 | 82 |
| 3 | 5 | 6 | 17 | 78 |
| 5 or 7 | 5 | 6 | 17 | 77 |
| ≥10 | 4 | 5 | 16 | 77 |

At perfect cleanliness even unlimited wins cannot unlock Leomon X, Rhinomon X or Tyranomon X → Yatagaramon (three piles), nor Numemon X → MegaSeadramon X / Okuwamon X (two or three). All four lie outside regional ancestry, so this is a compatibility risk, not an ordinary fresh-starter lock. The [upgrade](../../../packages/web-digital-pet/src/domain/pet/experience-upgrade.ts) preserves the old counter on existing forms. In web XP it increments on positive adventure awards of the combat kind and a won evolution trial. It is not a reliable substitute for victories in distinct regions.

### Current web rules

- 1,210/1,282 natural (94.38%), 72 objective pairs from 70 origins. All 470 branching forms have a natural exit. Zero mandatory piles, zero raw win thresholds. Of the old 226 dirty branches, 223 are now natural, two require finales and one exploration.
- 30 exploration links (24 from stage 4 and six from 5) require a victory in each of five distinct regions. 39 finale links require two distinct winning finales from stage 4 (22), three from stage 5 (16) or 6 (one). Both Bonds require eight positive care actions plus two distinct winning finales. A meal or completed single cleanup gives one care, capped at eight, and 3 XP. Eight such actions give only 24/360 XP at stage 3. The remaining Tailmon → Mummymon route needs explicit tracking or selection and one trainer Pyramid star, including recognized historic slots. Tortamon also reaches Mummymon by XP.
- 64 gated edges start on regional paths, leading to 44 distinct IDs. The other eight start at Galgomon, Meicoomon, TiaLudomon, Turuiemon, Zubaeagermon, Delumon and the two DORUguremon IDs. Of 51 distinct targets globally, 40 have some alternative natural incoming edge (55/72 gated pairs lead to one of these 40). A natural parent can itself be hard to obtain. For example BeelStarmon X needs three finales for Beelzebumon X, while Raihimon 6-122 has the same target as its only natural exit, outside both egg graphs.
- The 11 strict targets are Astamon, Knightmon, MarinDevimon, Meicrackmon Vicious Mode, TonosamaGekomon, Zudomon, Belphemon Rage Mode, Duftmon, Lotusmon and both Bonds. All except Meicrackmon are regionally reachable. In the union, natural-only reach is 365 vs 378 with objectives. The other three forms gained in addition to those ten strict targets are Beowolfmon, Vamdemon and Beelzebumon X. The goal is often a particular lineage rather than a unique species.

### Why the hard objectives stall

[New draws](../../../packages/web-digital-pet/src/domain/adventure/preview.ts) use 15% boss and 85% reward. [Current plans](../../../packages/digital-pet-core/src/domain/adventure-route.ts) force the boss choice when rolled. Guardians count on historical plans only. A settled fight win gives a region on the current form even if the adventure later fails. A boss win also gives a finale, even if the trainer already has its star. Duplicates within a region do not count. An opened chest grants no finale for either loot type. The [two-hour cooldown](../../../packages/digital-pet-core/src/domain/adventure-pacing.ts) runs from the start on that individual. A tracked full bar can coexist with new trips unless a trial is pending. Switching goals keeps progress before completion. At full XP the resolver allows choosing a ready exit, not freely starting a new incomplete goal.

Assume independent starts, move to an uncredited region after each success, always retain the same form and let q be the conditional probability of reaching and winning a rolled boss, including retries. Then p = 0.15q, expected starts = k/p. Probability by n starts is 1 minus the sum of binomial terms for 0 through k−1 successes. Even a perfect player can miss the boss repeatedly.

| q | Goals | Mean starts | Median | 90th percentile | By 10 | By 20 |
|---:|---:|---:|---:|---:|---:|---:|
| 100% | 2 | 13.33 | 11 | 25 | 45.57% | 82.44% |
| 100% | 3 | 20.00 | 18 | 34 | 17.98% | 59.51% |
| 60% | 2 | 22.22 | 19 | 42 | 22.54% | 54.84% |
| 60% | 3 | 33.33 | 30 | 58 | 5.40% | 26.66% |
| 35% | 2 | 38.10 | 32 | 73 | 9.37% | 28.30% |
| 35% | 3 | 57.14 | 51 | 100 | 1.31% | 8.47% |

Three perfect boss victories already imply 38 hours of expected cooldown between first and last start at the earliest possible cadence. This is neither play time nor a guaranteed wait. A first boss for an egg under q=60% averages 11.11 starts. Speeding up route objectives need not change egg rarity.

## Pass 5 · Fusion audit

The [earlier design](../../evolution-gameplay-plan.md#manual-jogress) describes a manual action. The [reference type](../../../packages/digital-pet-core/src/domain/evolution-options.ts) only stores one source and a target. The [Dex model](../../../packages/digital-pet-webviews/src/panels/dex/dex-model.ts) and web guide show an archive. There is no executable two-parent recipe, team command, atomic reserve release or fusion lineage in the current web implementation. These are not hidden unlocks. The viewer deliberately keeps references apart from active links.

594 unary Jogress observations originate at 232 IDs and lead to 196 IDs. 310 are 4→5, 239 are 5→6, 24 are 6→7, eight are 5→7 and 13 stay at the same stage. 46 targets have one source, 56 have two and 94 have three or more. Pairing all sources of each target would invent 952 unordered possibilities while still leaving 46 targets without a pair. 28 targets have no active parent, 153 are reachable from regional eggs, and 186 can appear in at least one chest pool. Those sets overlap. Shared targets, attributes and device-specific substitutions cannot identify valid partners on their own.

| Result and evidence | What the game actually does | Risk / recommendation |
|---|---|---|
| [Omegamon 7-032](https://digimon.net/reference_en/detail.php?directory_name=omegamon) | WarGreymon 6-143 and MetalGarurumon 6-091 each have it as their only natural exit. Eight eggs reach it. Archived sources are Angewomon and HolyAngemon. | Cannot generate a recipe from those two archive entries. Removing the solo links creates two new terminals. Defer any exclusivity change. |
| [Omegamon Alter-S 7-033](https://digimon.net/reference_en/detail.php?directory_name=omegamon-alter-s) | BlitzGreymon 6-028 and CresGarurumon 6-038 are terminal and match the archived sources and official pair. Neither now evolves into it. Both are obtainable from each of five eggs. | Best additive pilot. Current stage-7 chest pools in Village and Jungle can also offer the result. |
| [GraceNovamon 7-018](https://digimon.net/reference_en/detail.php?directory_name=gracenovamon) | Apollomon 6-015 and Dianamon 6-041 are both terminals. Three regional families can independently raise both. No active incoming link. | Second pilot candidate. Document the pair explicitly. |
| [Paildramon 5-105](https://digimon.net/reference_en/detail.php?directory_name=paildramon) | Five solo paths, including XV-mon 4-038 and Stingmon 4-116. Both parents require a classic egg or an alternative acquisition. Archived sources are Gokimon and Shadramon. | The two archived IDs are not a reliable substitute for the official pair. Do not remove starter's route. |
| [Shakkoumon 5-120](https://digimon.net/reference_en/detail.php?directory_name=shakkoumon) and [Silphymon 5-123](https://digimon.net/reference_en/detail.php?directory_name=silphymon) | Archive matches Angemon + Ankylomon and Aquilamon + Tailmon 4-047. No active incoming link. Ankylomon and Aquilamon lack regional ancestry. | Plan access to both parents first. Avoid identifying Tailmon by display name. |
| Imperialdramon Paladin 7-020 | Three solo paths, plus archived Fighter, Omegamon and Jewelbeemon. Dragon Mode is absent as a standalone named form. | Review as a separate power transfer. A regular 7→7 link would violate the current progression invariant. |
| Examon 7-014 | Breakdramon and Slayerdramon are both terminal and share its two archived references. Dino and starter can each raise both. | The [official card](https://world.digimoncard.com/cards/?free=EX3-074&search=true) supports DNA evolution without establishing an exclusive species pair. Interesting Dino specialty. Keep pending explicit pair approval rather than inferring an executable rule. |

The [Vital Series manual](https://humulos.com/digimon/vbdm/manual/) also illustrates why reserve consumption must be an explicit product decision. A device can retain its backup. The previous project plan instead archives the reserve. Neither an archive listing nor a source-device detail amounts to user consent to lose a companion.

## Pass 6 · Comparative balance experiment

[Final fight only](finales.csv) isolates the effect of strength, evasion and tactics. For each of the 41 finale-dependent links, including both Bonds, compute the actual [v3 automatic duel odds](../../../packages/digital-pet-core/src/domain/adventure-duel-odds.ts) against twenty bosses. Assume both slots are equally likely, always reach the boss, one attempt per encounter, and select the best distinct regions. Add 1 / (0.15 × mean win chance of the two slots) per region. Median expected starts across links is 45.99. Agumon and Gabumon require 57.50 and 57.21 respectively. These are controlled comparisons, not lower bounds for manual players or a spare life.

[Full route comparison](pacing.csv) uses 69 distinct source forms behind 71 links (Garurumon and RizeGreymon each supply two different gated routes). Each seed covers 69 × 10 regions × two slots × two endings × 64 generated maps = 176,640 plans. Seeds 481 and 117 give 353,280 plans overall. For each plan the experiment integrates win, draw and loss probabilities instead of rolling one outcome. It uses the live route generator, lane locks, effects and v3 duel odds. The policy takes an available shelter or the fork leading to one, otherwise the first reachable lane. Losing with one life ends the run, losing with two advances with one or retries the boss once. A boss draw earns no credit. The first won fight counts for exploration even if a later fight ends the run. A proposed clear requires a won boss or reaching and opening a chest, regardless of loot.

For each region average both boss slots and weight boss and reward branches by 0.15 and 0.85. Select the k highest regional success probabilities separately for each rule. Add their reciprocals, counting only the first credit per region. Holding a tracked form fixed isolates objective cost. No form change, slot preference from existing stars, player skill, quitting, XP bottleneck, exchange or replacement is simulated. Fight outcomes are independent given the current stats. The results describe this policy, **not observed player averages**. The 15% boss rate and combat parameters remain unchanged in both arms.

| Links | Current → tested requirement | Median expected starts now (range) | Tested (range) | Second seed medians |
|---|---|---:|---:|---:|
| 30 | Any win in 5 → 3 regions | 5.47 (5.43–5.63) | 3.27 (3.24–3.33) | 5.47 → 3.27 |
| 24 | Two boss regions → two cleared regions | 113.28 (50.01–140.15) | 6.68 (5.04–6.70) | 113.36 → 6.68 |
| 17 | Three boss regions → three cleared regions | 129.15 (75.25–129.68) | 10.03 (7.79–10.05) | 129.20 → 10.03 |

All 41 finale links together move from 113.91 to 6.69 median expected starts in the first run. Agumon moves from 140.15 to 6.63 and Gabumon from 124.96 to 6.10, excluding time for the eight care actions and XP. Small changes across seeds test map sampling stability only. The huge difference from perfect play is consistent with having to survive several independent fights before even attempting a rare boss. Do not infer that these counts apply to players choosing orders manually.

## Recommendation · staged web changes, pending approval

### 1. Repair objective pacing first

Adopt three distinct winning regions for exploration, two distinct completed regions for stage 4 and Bonds, three for later forms. Retain eight meals or cleanups on Bonds, the explicit Pyramid star, current XP goals, hidden reveals and 15% bosses. This produces roughly three, seven and ten automatic starts per objective in this model. Keeping five for exploration is also viable at 5.47 starts, but three leaves clearer separation from two full clears. Boss wins remain uniquely valuable for stars, eggs and the chance to recruit the boss. Do not award any of those on a chest. Never reintroduce incentives to avoid cleaning.

- Put the web definition in [evolution-routes.ts](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts). Version the objective record. Keep distinct sets for wins and clears, seeded from existing wins and finales, without inventing prior chest completions. A clear does not imply a win for this form. It may have evolved at the previous step. Remove the old subset invariant only for the new schema. Preserve the target, care, XP, surplus, stored trials and trainer stars. Never convert a lifetime win number into regional victories.
- In journey settlement credit the acting form exactly once before reward XP, guarded by trip, step, revision and partner. Count a chest at settlement even if the player rejects the recruit. A zero-XP recruit currently takes the zero-delta penalty branch and does not resolve a full bar. Add an explicit objective-only settlement that can resolve a pending threshold once without fabricating XP. Validate the rolled recruit against the **pre-award** team. The [current acceptance check](../../../packages/web-digital-pet/src/domain/adventure/journey.ts) recomputes candidates from the current form, which could invalidate a legitimate offer after a new clear causes evolution. Save the original team context in the receipt and check it on replay. Never grant the incoming recruit its predecessor's credit.
- Preserve old journeys with their original replay contract and accepted targets. Migrate principal and reserve, local saves, exported files and private backups together. [Journey reader](../../../packages/web-digital-pet/src/domain/transfer/journey-reader.ts) reads v5/v6 and checks each evolution against current routes. Introduce a new negotiated format for new progress and receipts, with historical validation for older formats. Do not rewrite stored encounters, change outcomes on load, or run a surprise evolution during migration. Re-evaluate a newly ready full bar via an explicit confirmation.
- For older forms without routes, show actual legacy eligibility and a direct opt-in to the new rules with a preview. Keep the old first transition if declined. At a blocked full bar offer valid natural choices on confirmation. Do not silently redirect an intended device path. Test all four clean-locked forms. Leave shared hygiene and non-web clients unchanged.
- In Dex use a short task, distinct-region marks and a link to an uncredited region. Explicitly distinguish winning a fight, finishing a route and earning a boss star. Update all four locales and the prior guide together. Keep hidden forms hidden. Reward following a demanding line with a lineage mark rather than claiming the form cannot be found elsewhere.

### 2. Give each family a reason to return and simplify choices

- Show up to four recommendations, ordered by tracked goal, family highlight, authored familiar line and another distinctive branch. Deduplicate, use stable IDs as tie breakers, and keep all remaining choices in a single expandable list with its count. A terminal warning and objective summary should appear before following. Do not hide the only natural exit. The developer map continues to expose all edges and direct comparisons. Keep the game's undiscovered portraits and names secret beyond the public hatchlings.
- Use an authored family challenge, once per family per save, attached to the actual egg origin and an uninterrupted raised lineage. First completion grants a family emblem and records the raised route in Dex. No cross-save global uniqueness and no economic advantage from repeating easy adventures. Recruits, swaps, transfers without verifiable origin and previously discovered portraits do not mint an emblem by themselves. A swapped team member keeps its own origin. Use existing trusted history where sufficient and make unclear old histories eligible for future progress, never revoke prior discoveries. No paid, online or trading dependency.
- Proposed highlights all use existing reachable endpoints. Starter and Savannah use the two Bonds, Beach Zudomon, Forest Rafflesimon 6-114, City Knightmon, Dino either Breakdramon or Slayerdramon, Jungle either GranKuwagamon or TigerVespamon, Wasteland Demon 6-037, Castle Beelzebumon X, Pyramid Diablomon X. For Pyramid make the emblem require first mastery after the guaranteed evolution, not a second hidden wall on its only path. One 840-XP mastery cycle moves its nominal challenge to 1,660 XP. Keep the 820 XP transition visible as an intentional fast path. Measure use before adjusting prices.
- Additional tangible advantage for deliberate play. Offer **optional** guided tracking from the chosen egg to an eligible family highlight, recomputing a valid next hop after each form and stopping at the highlight. Use the existing explicit follow behavior, require confirmation for special objectives, permit cancellation at every form and never choose a replacement automatically. A path planner must include objective costs as well as hop count. If an award could cross several forms, pause at the next decision with retained surplus instead of rolling past the promised choice. Keep manual single-step tracking for everyone. This makes each of ten families useful to plan, even where another family shares its endpoint. It does not manufacture exclusive species.
- Compare two alternatives. A 2:1 random weight for a single familiar natural target moves Agumon → Greymon from 6.67% to 12.50%, Gabumon → Garurumon from 8.33% to 15.38%, and Piyomon → Birdramon and Palmon → Togemon from 7.69% to 14.29% each (2 / (n+1) with n natural choices). It still gives poor control and penalizes collectors of other lines. Prefer explicit guidance with 100% selection at each fulfilled tracked threshold, leaving the original random draw intact for untracked play.
- First editorial patch candidate after review. Make the three Paladin shortcuts explicit opt-ins, never random. Preserve valid outstanding targets and a visible choice under alternate routes. Applied alone in the model, this leaves 364 of 365 XP-only regional forms reachable automatically, all 378 deliberately reachable and no new terminals. The largest change is Jungle, whose stage-7 endpoint rate drops from 13.39% to 10.26%. For comparison, removing **all** 12 multi-exit, XP-only stage jumps from the automatic pool leaves all 470 origins with a natural exit, but cuts XP-only automatic regional coverage from 365 to 359. Garummon, MagnaGarurumon, Blast Mode, Fighter Mode, Paladin Mode and Chaosdramon drop out. Stage-7 probability from Jungle falls from 13.39% to 8.03%. Avoid that blanket change. Keep the 378 deliberate targets as a regression floor. Validate historical receipts separately from new selection.
- Mark all twelve early termini as such. Curate the six reachable ones first, starting with Forest's Vademon (5.50% of XP-only starts) and Gerbemon (3.85%). Add an exit only after validating evidence and mastery compatibility. DORUguremon 5-034 and 5-146 have different stats (82/43 vs 70/55) despite matching exits. Never silently normalize saved combatants, chest pools, boss slots or event IDs based on a shared URL.

### 3. Pilot one real fusion

Define a versioned two-parent rule in a separate registry, never an XP edge. First proposed unordered recipe uses 6-028 + 6-038 → 7-033. Both parents are normal terminals, both can be raised independently from starter, savannah, aquatic, machine and nightmare. Eight families can supply the first and five the second. The current 378 egg-only targets remain intact. With a second individual, this adds one crafted result outside the single-origin graph, zero deleted routes and zero new dead ends. Discovery of Alter-S from a chest is already possible. Keep that distinction clear, and label the first fusion in its history. Avoid extending this to Omegamon or changing chest eligibility in the pilot.

1. Keep a pure pair evaluator in core, activated only by the web application. Require two different partner IDs in the right current forms, exact rule ID and version, canonical order for matching while retaining principal identity. No combat, active or paused trip, pending trial, transfer, exchange, reward, partner mutation or unresolved XP completion. Check both revisions and team revision inside the same persistence transaction.
2. In Team show an action only for an implemented pair. Preview both portraits, the two names, the consequence for each slot and a hidden silhouette for an unseen result. Explicit confirmation must say that the reserve leaves the active team under the prior plan. Cancellation changes nothing. Respect reduced motion. This irreversible design needs explicit product approval before implementation.
3. Preserve principal identity, care, trainer stars and unlocks, record immutable references to both histories and origins, archive the reserve as a fusion parent and release its slot once. Keep the later cooldown. Reset form gauge, held XP, mastery, counters and objectives, without granting victories or immediate evolution. Preserve spent mastery in history. Use a command ID and compare-and-swap so reload, double click or stale tabs cannot consume a second partner.
4. Version local, backup, history and exchange projections before writing any new lineage. Avoid serializing two recursive saves. Validate references, distinct parents, exact recipe and prior IDs on import. A fused partner must never resurrect a reserve via exchange or restoration of the post-fusion snapshot. Restoring an older complete backup remains allowed. Display a dedicated two-parent junction in the review map and a separate implemented recipe list in Dex. Archive-only entries must say they are historical references.

### Delivery gates and open decisions

1. Before implementation, accept the objective table and decide whether family marks and a reserve-consuming fusion should ship. The highest-value independent change is credit for completed chest runs. Do not change global XP, make rare species unavailable elsewhere or discard branch evidence to achieve this.
2. Re-run every current and old predicate, compare reachable sets by egg, and verify no cycles or lost natural exit. Assert one clear per region per form, actual victories only for exploration, no free boss star, both chest kinds, draw, loss, final retry, pre/post-award team validation, full XP, overflow and social trials. Confirm restore and backwards compatibility across each supported version. Test principal and reserve, double submission, rejected action, stale revision, cancellation and cross-tab conflicts.
3. Review both themes with the current Dex, egg selection, terminal forms, a 16-choice node and unknown forms. Test the live gameplay loop with manual and automatic battles before finalizing difficulty. A target of roughly 3–4, 5–8 and 8–12 starts for the three objective tiers is a proposed automatic-play benchmark, not a promise. Do not use the offline model to claim retention or real-world completion time.
4. Roll out objective changes separately from editorial access and fusion. Keep past versions readable before enabling new writes. A rollback must retain readers for all already written records. Update the prior guide, journey specification and tests with any accepted policy. No AWS, game, catalog, animation or host behavior changed in this audit.

## Evidence and reproduction

All four CSVs are UTF-8 snapshots generated from local source. Use the [developer viewer](../../../CONTRIBUTING.md#inspect-web-evolutions) to inspect the flagged IDs. From the repository root, run the following commands to regenerate evidence to temporary files and compare with the local snapshot.

```sh
tools=packages/web-digital-pet/tooling/evolution-tree
audit=docs/design/web-evolution-audit
for report in forms links
do
  bun "$tools/audit.ts" "$report" > "/tmp/pet-$report.csv" && diff -q "$audit/current-$report.csv" "/tmp/pet-$report.csv"
done
bun "$tools/audit.ts" finales > /tmp/pet-finales.csv && diff -q "$audit/finales.csv" /tmp/pet-finales.csv
bun "$tools/route-study.ts" 481 > /tmp/pet-pacing.csv && diff -q "$audit/pacing.csv" /tmp/pet-pacing.csv
bun "$tools/route-study.ts" 117 > /tmp/pet-pacing-second.csv
```

- [Forms](forms.csv) lists all 650 persisted IDs. Regional eggs are keys in [links](links.csv), not additional saved species. Filter by origin, parents, exits, flags and chest pools. The classic egg itself is tagged classic. Positive p_xp columns are visit probabilities in [0,1] without objectives. For subset coverage, union the sets of IDs with a matching regional_eggs key. Compute exclusive sets by subtracting all other families. For a deliberate link exclude an origin outside the egg's reachable set. For the alternate auto-pool comparison, suppress XP-only jumps of more than one stage with multiple natural exits when dividing probability mass.
- [Links](links.csv) includes all 1,323 active links and 1,036 archived observations. Filter web by archive, hatch, natural or goal. Pipe-separated lists preserve source tags and raw IDs. Empty minimum means inapplicable, blocked means impossible for that pile count, and zero means no wins needed. Flags needs-piles and needs-wins mean unconditional positive minimum. A win-check can depend on the pile count. Each archived Jogress record is unary.
- [Finales](finales.csv) reports conditional single-attempt win probabilities per region. [Pacing](pacing.csv) compares equivalent goal classes from the same source. Join to links on source and wins/explore or finales/finales, valor, friendship. The star is trainer-wide and excluded. [Exporter](../../../packages/web-digital-pet/tooling/evolution-tree/audit.ts) and [route study](../../../packages/web-digital-pet/tooling/evolution-tree/route-study.ts) are offline commands outside game entry points, CI test loops and browser bundles.
