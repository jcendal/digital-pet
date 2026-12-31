# Evolution variety study · web 0.22.2

Historical simulation at 303580d. H was implemented with the [badge adjustment](badge-variety.md) in web v5. See [the 164 changed pairs](variety-proposal.csv) and [the v4 rules](regional-design.md). The study preserved companions in progress, ten manual fusions, nine regional origin branches and all ordered targets.

## What the player sees

Count a transition once according to its additional requirement. A region clear comes from a chest or a defeated boss. Reaching the final square alone is insufficient. Wins count distinct regions of the current form. A hunt includes a shared star and a local victory. A breeding badge comes from profile history.

| Family | Current | H |
|---|---:|---:|
| XP alone | 582 | 464 |
| Food or cleaning | 177 | 177 |
| Wins in any eligible region or regions | 112 | 155 |
| Clear one or more distinct regions | 109 | 148 |
| Win in a named region, sometimes plus another | 27 | 64 |
| Care and clears | 22 | 22 |
| Regional egg origin | 9 | 9 |
| Star or hunt | 9 | 8 |
| Profile breeding badge | 2 | 2 |
| Total | 1,049 | 1,049 |

Change 118 natural routes and redistribute 46 existing objectives across 145 source forms. Preserve at least one natural exit wherever it exists. Among the 477 sources, 125 have only one link and it uses XP alone. Among the 1,040 non-origin links, the number of sources with a repeated goal on sibling routes falls from 147 to 10. The ten remaining repeats are deliberately natural alternatives. Koromon keeps Agumon for XP and Guilmon for three care actions. Betamon needs one win and BushiAgumon one clear.

## Methods

Use the web journey generator, auto duel resolution, journey reducer, real XP and care actions, progress eligibility and regional objectives. Run each policy in its own Bun process with an in-memory goal overlay. The 25% boss draw, unmarked uniform draw and tracked priority stay intact. All origins start at their actual hatchlings with no prior boss history. Always decline replacement offers. Give each egg equal weight. No human telemetry, PvP, manual combat, trading, fusion or time spent unlocking eggs. Treat each adventure as instantaneous. A cap is a censored observation.

Across the current version and A–I, 132,600 unmarked trajectories initiated 6,697,855 adventures. The primary sweep used 250 runs per egg, policy and profile for the first three profiles. Follow-up screens used 120 runs for baseline and F–I, then 160 for baseline and H–I, then 120 for baseline and H–I. All follow-ups include the fourth profile. Seed the game fixture LCG with the unsigned sum of 2654435761 times the one-based replicate, 424431 times the zero-based egg index and offset 3939, 20003187, 712311133 or 131505421 respectively. Stop at a form without solo transitions or after 80 departures.

Prefer shelter or the lane leading to it, then the first viable option. Repeat Village of Beginnings or cycle in catalog order, offset by replicate and departure index, through easy maps before stage 4, easy and medium before 6 and all maps thereafter. Start every two hours. Active play feeds and cleans before each trip. Occasional play starts every eight hours, cares every other visit and chooses the lower defeat risk when shelter is absent.

| Last sample, 1,200 runs per cell | XP share v4 → H | Reached terminal v4 → H | Distinct terminals v4 → H |
|---|---:|---:|---:|
| Repeat, no care | 86.08% → 72.45% | 83.33% → 85.75% | 51 → 53 |
| Rotate, no care | 76.17% → 62.70% | 87.67% → 90.42% | 75 → 81 |
| Rotate and care | 60.67% → 49.89% | 100% → 100% | 121 → 121 |
| Occasional | 60.19% → 49.44% | 100% → 100% | 120 → 120 |

Median departures to first stage 6 or higher among those reaching it stayed at 50, 49, 42 and 40. Repeating one map limits later choices. In all four samples combined the starter egg's terminal rate without care fell from 85.08% to 82.31% when rotating maps. Some lines lead to forms such as Jesmon requiring care and three clears. Alternative I swapped Guilmon and BushiAgumon's requirements. It improved this rate to 85.69% but lowered the starter single-map terminal rate from 88.92% to 82.92%, compared with 87.69% for H. Keep H for review. A lower XP share alone does not establish a better balance.

## Marked goals and risks

Tested all 1,049 targets in isolation, 20 runs each per comparison arm from zero XP. Supply matching origins and the two badge histories where needed. Visit the specified location until the win or required star, otherwise cycle easy regions. Care every visit and always pay half a bar when a blocked target has an alternative. At 48 starts v4 reached 20,916 of 20,980 targets and H reached 20,928. All 164 changes completed in all 20 H trials. Total retry charges fell from 897 to 714. Twenty attempts per edge are a screen, not proof.

In the separate 400-run test per boss path with no prior stars, Tailmon reached Mummymon in 270 of 400 by 120 starts, with median 76 departures and 16 half-bar charges. A win in the Pyramid plus another region reached 400 of 400, median 10 departures and zero charges. The changed rule was tested in C and is identical for this pair in H. A pre-existing Pyramid star already allows the current rule to finish in a median eight starts. Preserve previous star credit if adopting H. The eight other hunts remain late goals. The two hardest stage 6 hunts finished 353 and 356 of 400 by 120 starts. Account-wide stars can bypass the wait, so avoid adding mandatory rare hunts.

Before any rollout, version the modified objectives for new forms, keep existing active rules, review the named locations and the starter regressions, and verify Dex, transfers and paused journeys. No new rule may silently replace a tracked choice. No randomness weights changed in this study.
