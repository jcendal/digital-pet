# Web evolution and fusion audit

Historical baseline. See the [implemented policy](implementation.md) and [individual before/after ledger](web-v3.csv) for the updated figures.

Working tree at 1464ed7 including local changes. Read the [selection decision](spec.md#individual-route-selection), [route ledger](route-audit.csv) and [form ledger](form-audit.csv). The web column is the local modern web policy. Production deployment was not checked. The proposal applies the six additions and three removals in [branch exceptions](branch-exceptions.md) to the repaired graph. All conclusions about that scenario are conditional.

## Count once per acquisition rule

One individual route is an ordered pair of catalog IDs. Count fusion once per unordered pair. There are 650 catalog IDs including the generic egg, ten playable hatch links and 31 historical generic hatch links. Neither hatch set nor the 1,036 archived observations is counted below.

| Requirement beyond the XP bar | Local web | Proposal |
|---|---:|---:|
| None | 1,210 | 851 |
| Win with XP in three distinct adventure regions | 30 | 22 |
| One adventure win with XP anywhere | 0 | 1 |
| Win with XP in Playa Coela | 0 | 2 |
| Win with XP in Sabana Orientación | 0 | 1 |
| Complete two different regions | 22 | 11 |
| Complete three different regions | 17 | 10 |
| Eight care actions and two distinct completions | 2 | 2 |
| Three care actions | 0 | 1 |
| Matching origin egg | 9 | 9 |
| Trainer's Pyramid star | 1 | 1 |
| Unresolved former selection-only label | 0 | 142 |
| **Individual routes** | **1,291** | **1,053** |
| Fusion recipes | 6 | 6 |
| **Combined** | **1,297** | **1,059** |

Individual routes lead to 537 and 585 distinct IDs respectively. Four more are exclusive to fusion. Different parents and rules can lead to the same destination. The two mixed fusion results already occur among solo destinations. Sources with individual exits change from 470 to 479. Stage counts from Baby I through Superior are 34 / 117 / 370 / 372 / 351 / 47 / 0 locally and 42 / 104 / 248 / 326 / 305 / 28 / 0 in the proposal.

The [web rules](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts) count different regions within the current form. A [current adventure](../../../packages/web-digital-pet/src/domain/adventure/journey.ts) credits a clear when the chest is opened or the final boss is defeated. Historical guardian victories can also count. No route requires a chest exclusively. Chests can advance 41 current routes or 23 proposed routes including the two Bonds. A boss win can credit both the battle and completion record. Counters do not multiply on return visits. Care counts successful feedings and cleanings. Old forms without a route record can still use legacy conditions until adoption or the next form. The historical 226 dirty and 91 minimum-win cases are not extra modern branches.

New trips draw a chest 85% of the time and a boss 15%. A [chest](../../../packages/web-digital-pet/src/domain/adventure/chest.ts) attempts a same-stage offer 20% of the time with XP as fallback. The other 80% awards XP. A separate 15% recruitment roll follows eligible won fights. Neither offer is a digivolution. Across all local region pools 623 distinct non-egg IDs are possible chest candidates before excluding team members, 20 are reserved as bosses and the six recipe results are excluded. This is potential membership, not a per-run probability. Mixed fusion results can still be recruited after eligible battles. The four exclusives are filtered from those new offers.

## Main findings

1. **Selection is inconsistent today.** [The untracked filter](../../../packages/web-digital-pet/src/domain/pet/evolution-routes.ts#L144) removes the nine matching regional exits and Tailmon → Mummymon even after the Pyramid star is earned. With all requirements met the draw includes 1,281 routes. Explicit selection covers all 1,291. Update the filter, regional hint and [previous expectations](../../../packages/web-digital-pet/tests/unit/domain/evolution-routes.test.ts) together. Preserve origin and star checks. The user decision retains the existing wait state if a selected goal is incomplete.
2. **142 routes still lack a valid rule.** They span 116 parents and 137 destinations. Of these, 73 currently need only XP and 69 are new. Sixty-seven destinations have no other individual parent in the proposal. Dropping the rows would leave 21 forms with no exit. BeelStarmon X would have only a three-region gate. Its display needs a way to make progress at full XP. Resolve the 23 stage-six pending routes separately from early branches. Review the 73 existing XP routes for preservation first. Do not equate rarity with manual activation.
3. **Changing the map in isolation would break progression and saves.** There are 456 removals from 235 parents, 218 additions, 95 changes to retained requirements and ten draw changes. Thirty previously terminal forms gain 32 routes. Twenty-one previously progressing forms become terminal. The [core threshold](../../../packages/digital-pet-core/src/domain/experience.ts#L95) checks normal branches before consulting the web eligibility list. The [reader](../../../packages/web-digital-pet/src/domain/transfer/journey-reader.ts) checks mastery, completion, paused steps and tracked IDs. Version the web policy, use the same terminal decision in UI, settlement and validation, and migrate valid pending targets and history before rejecting old data. Keep mastery earned under the old policy. Validate both slots, exchanges, local saves, backups and interrupted trips. These are integration risks, not evidence that an existing save was lost.
4. **Fusion availability can expire mid-trip.** [Fusion](../../../packages/web-digital-pet/src/domain/pet/fusion.ts) is unavailable while either member has a trip, even paused. At 100% XP four eligible terminal parents roll into mastery and reset the bar. The other eight can evolve. A player can cross 80% and lose the opportunity before leaving the adventure. Offer a deliberate hold for a known fusion at 80% with the option to continue normally. Do not auto-fuse. WarGreymon and MetalGarurumon each currently reach Omegamon deterministically at full XP without a partner, so fusion only buys earlier access. Keep the mixed policy pending a separate choice.
5. **The proposed requirements need new presentation.** The [Dex objective renderer](../../../packages/web-digital-pet/src/client/features/dex/guide.browser.js#L63) iterates a single non-star condition as an array of regions. A sole care count for Tokomon X is numeric and would fail at `.slice()`. A specific region also needs an ID check and map destination. Current generic wins count any distinct region. Derive forward and reverse Dex links from the same web rules. The reverse view currently filters catalog predecessors, which can omit newly authored pairs.
6. **Four ordinary stage skips remain outside Bond.** Keramon X → Diablomon X skips from stage 3 to 7 on XP alone. Paildramon → Imperialdramon Fighter also skips a stage on XP. The two unresolved skips are Dinobeemon → Fighter and Paildramon → Paladin. Resolve these before making pending routes automatic. Of the 15 current skips, two are intentional Bonds and 13 are XP-only. No decreasing stages, cycles, duplicate pairs or exclusive fusion results on solo routes were found.

## Fusion coverage

Both orders work. The lead supplies 80% of the current gauge. Actual ownership of the exact other ID in the active, reserve or retired event history is required. The reserve survives. The lead's gauge is spent, and held surplus is handled separately. Eligibility is independent of route tracking. A pending multiplayer trial also blocks fusion.

| Parents | Result | Threshold | Solo inputs, local → proposed |
|---|---|---:|---:|
| XV-mon + Stingmon | Paildramon | 384 / 480 | 5 → 2 |
| Angemon + Ankylomon | Shakkoumon | 384 / 480 | 0 → 0 |
| Aquilamon + Tailmon | Silphymon | 384 / 480 | 0 → 0 |
| Apollomon + Dianamon | GraceNovamon | 576 / 720 | 0 → 0 |
| WarGreymon + MetalGarurumon | Omegamon | 576 / 720 | 2 → 2 |
| BlitzGreymon + CresGarurumon | Omegamon Alter-S | 576 / 720 | 0 → 0 |

The local ten eggs cover ten of the twelve parents. XV-mon and Ankylomon need a different acquisition path such as recruitment. All twelve are in the full proposal. Ankylomon depends on Pitchmon → Upamon, an unresolved local design choice. Reserve a credible path through the coastal egg before signing off Shakkoumon. The full proposal has an unresolved Stingmon → Paildramon path as well. The other solo parent is XV-mon.

## Reach and sensitivity

Traverse the ten eggs independently, filter regional links by origin, union the results, then repeatedly add available fusions and their descendants. Counts exclude the egg. Full reach assumes achievable conditions and repeated play. It measures the graph, not the chance of any player's success.

| Scenario | Solo from eggs | Including fusion and descendants |
|---|---:|---:|
| Local web | 413 | 416 |
| Proposed graph with every pending edge available under some achievable rule | 495 | 500 |
| Proposed graph omitting all 142 pending edges | 384 | 387 |

All 413 current IDs remain in the full solo graph. Omitting pending edges loses 69 of these current IDs even though other forms are added. Without optional objectives or selection, local XP-only access covers 365 IDs. Including matching regional routes in the local draw raises this to 399. For the proposed graph, counting matching origins and no additional goals gives 365 IDs with pending edges omitted, or 473 if all become XP-only. The earlier 333 figure excludes regional draws. These bounds are not a recommendation to enable every route automatically.

The full proposal leaves 149 forms beyond breeding and shared Dex fusions. Of those, 142 are possible chest candidates and seven are bosses. Counting the 31 stage-one forms separately, 33 later forms lack individual parents. Four are exclusive fusions, 23 are in the chest pool and six are bosses. Individual connectivity is distinct from accessibility within one origin.

## Verification scope

Read the current TypeScript domain with Bun. Compared the exact 1,291 triples of origin, destination and rule with the CSV. Applied a final XP point to every selected route with fulfilled conditions, sampled each uniform draw interval with and without objectives, and verified 72 unmet marked objectives wait. The regional routes require a matching origin to exist. Confirmed distinct and repeated chest regions, a zero-XP offer on a full bar, and a queued social trial. Checked 12 fusion directions at threshold, one XP below, with missing history and with a trip. Crossed the 100% boundary for all 12 parents. Generated 1,460 reward previews for 73 relevant forms, ten regions and both boss slots using a fixed draw. All returned ready. No battle completion rates inferred.

The CSVs use stable IDs. The route file is the union of 1,509 ordered pairs. The form file lists the 649 non-egg IDs and flags the 51 terminal changes. No production, browser session, game data or runtime code changed. No end-to-end suite was run.
