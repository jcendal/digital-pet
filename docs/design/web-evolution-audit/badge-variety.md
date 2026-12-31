# Regional breeding badges · extension to H

Approved and implemented locally in [web v5](spec.md). Simulations used the web rules at 324d6af. [H](variety.md) kept the v4 pilot, so seven of nine badges had no effect on eligibility. A badge records a consecutive local transition from the correct egg, shared across the save and never consumed. A recruited destination, an egg or a boss star alone does not count.

## Approved allocation

Retain the two v4 checks and change 19 care and six redundant XP routes. This leaves 458 XP-only, 158 care-only and 27 badge routes among 1,049 solo links. Leave the 22 combined care routes, all nine origin links and ten separate manual fusions alone. Keep the XP threshold, the uniform eligible draw and priority for a ready marked route.

Each cell after the earning transition is an existing link. Unmarked cells in the last three columns replace care. XP marks a former second XP choice. The IDs and names refer to the current web tree. This is a review ledger, not an in-game guide.

| Badge | Earn with matching egg | From stage 3 | From stage 4 | From stage 5 |
|---|---|---|---|---|
| savannah | Tunomon → Lopmon | Sunarizamon → Baboongamon | Drimogemon → Pandamon | WaruMonzaemon → SaberLeomon (XP) |
| aquatic | Pukamon → Swimmon | Swimmon → KaratukiNumemon | Octmon → MegaSeadramon | Hangyomon → Plesiomon (XP) |
| forest | Tanemon → Hawkmon | Hawkmon → Peckmon | Sunflowmon → Toropiamon | Lilamon → Rosemon |
| machine | Capromon → Junkmon | Hagurumon → Tankmon | DarkTyranomon → Megadramon | LoaderLeomon → GrandLocomon (XP) |
| dragon | Babydmon → Monodramon | Agumon (Black) → Monochromon | FlareLizamon → Triceramon | Grademon → DORUgoramon |
| jungle | Mochimon → Wormmon | Wormmon → Hudiemon | Flymon → CannonBeemon | Okuwamon → TigerVespamon |
| nightmare | PetiMeramon → Ghostmon | Impmon → Troopmon (v4) | Meramon → Flaremon | Fantomon → NoblePumpmon (XP) |
| dark | Yarmon → Dracumon | Gazimon → Duskmon (v4) | Devimon → LadyDevimon | Pumpmon → Piemon (XP) |
| mystery | Tsumemon → Gazimon | Patamon → Pidmon | Ebidramon → Sirenmon | SkullBaluchimon → Griffomon (XP) |

## Matched comparison

Simulate 108 starts per egg for ten egg families, each profile and each policy, giving 12,960 unmarked runs. Use the rotating active profile, seed offset 3939 and 80-departure limit in the [variety study](variety.md). Supply zero, three or nine badge histories via retired partners. For three, take a cyclic block of three in regional branch order, moving one position per replicate and egg. This balances individual badges but does not sample every triple. Recompute badges from the save during progression. Assume the starting egg is available. The simulation excludes the time to acquire it or build the album. No human telemetry.

Each percentage counts runs with at least one badge evolution, not the share of all transitions. The 18 arm uses only the first two source stages. The 36 arm adds nine more care conversions. The final comparisons use the same revised core pairs.

| Routes | Start with none | Start with three | Start with nine | XP share with nine | Starter forms lost without badges |
|---|---:|---:|---:|---:|---:|
| H, 2 | 0.00% | 0.28% | 0.74% | 50.80% | 0 |
| 18 | 0.56% | 2.31% | 5.37% | 50.80% | 3 |
| 27 | 0.65% | 3.33% | 8.61% | 50.29% | 5 |
| 36 | 0.65% | 3.98% | 11.39% | 50.29% | 8 |

All arms reached terminal forms within the cap in this active profile. Median departures to stage 6 or higher stayed at 42. A fresh profile can earn a badge during play. With 27 routes its XP share rose slightly from 50.75% to 50.84%. The main benefit is a reason to collect, not a large reduction in XP draws. Permanent badges behave like automatic eligibility for returning players. Beyond 27 the extra nine routes mainly benefit complete albums.

## Checks and limitations

- An earlier 27-pair draft lost 27 reachable forms from Nightmare alone with no badges. Replaced four candidate sources before the final comparison. A fixed empty album is a conservative graph check, as actual play can add badges. Relative to H the revised losses by egg are starter 5, savannah 1, aquatic 3, forest 2, machine 1, dragon 1, jungle 3, nightmare 1, dark 2 and mystery 1.
- Across all ten eggs combined, no additional form becomes unreachable for any of the 512 fixed badge combinations. The union remains 489 with none and 492 with all, assuming all other conditions can be met. This excludes transfers, chests as recruitment sources and fusion. All nine earning paths remain accessible without badges.
- Checked all 13,824 pair and album combinations against the web selector with fresh progress. The draw includes a badge route exactly when earned, and tracking selects only that target when ready. Each affected source retains an XP-only alternative. With a matching archive, 810 of 810 marked trials (30 per pair) reached the target within 48 departures without a retry charge.
- Keep active rule versions and show the missing Profile requirement before tracking. Paying half a gauge cannot earn a missing badge. Keep targets hidden until discovered. Database 13 protects this rule without rewriting existing routes.
