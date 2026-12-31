# Regional evolution objectives · web v4

Implemented locally over `622168b`. [Changes by pair](regional-pilot.csv) · [Baseline at 15%](regional-simulation.md) · [Current policy](spec.md#individual-route-selection). The user approved the pilot and superseded the one-payment limit. The earlier projections below retain their original assumptions.

## Rule changes

Keep all 1,049 individual links, the ten manual fusions, the nine egg discoveries, the two-hour cooldown and the hidden final square. Roll when generating the preview of a new adventure. The preview stays fixed for that departure. A boss occupies 25% of finals and a chest 75%. This means a chance to **face** a boss conditional on reaching the end. Chest contents remain 80% XP and 20% recruitment conditional on a chest, before eligibility fallbacks. Keep the current boss requirement for eggs.

| Source stage | v3 named win routes | v4 named wins without a boss | v4 named wins plus a specific boss | Profile badge routes |
|---|---:|---:|---:|---:|
| 1–2 | 0 | 0 | 0 | 0 |
| 3 | 3 | 3 | 0 | 2 |
| 4 | 0 | 12 | 0 | 0 |
| 5 | 0 | 12 | 6 | 0 |
| 6 | 0 | 0 | 2 | 0 |
| Total | 3 | 27 | 8 | 2 |

The 34 edits replace 26 generic win goals, six journey goals and two mixed care and journey goals. The 35 routes with a named win include all eight hunts. XP-only paths stay at 582. All affected sources have an alternative without a named boss or badge. Both stage 6 alternatives still require adventure clears. The existing Tailmon → Mummymon route remains a separate **either boss** team star in the Pyramid. Agumon keeps its existing routes.

- **Local win**. A victory credited to the current form in the named region and a win in another distinct region, in either order. The three existing easy routes keep their single win. Count a normal fight even if the adventure ends in defeat. A final boss win can also count. No PvP, chest or second win in the same zone as a substitute. Stage 4 uses easy or medium areas. Two stage 5 branches venture into hard areas for a regular win.
- **Hunt**. One local win with the current form plus the exact regional boss star earned by any companion on this save, at any time. A single fight can meet both. Preserve the region and slot mapping including historical aliases. An existing star counts immediately. For stage 5, use two easy and four medium hunts. Reserve the two hard hunts for stage 6. Do not stack old care or clear thresholds on top.
- **Targeting**. For new adventures only, if a boss is rolled in the tracked region, prefer the required missing boss. Use the active partner's tracked hunt first, then the reserve's if applicable. When neither needs a matching boss, keep today's preference for missing stars. Never reroll when changing targets, restoring or resuming. No second choice on the adventure map. The last square stays hidden until reached.
- **Profile badge**. Two optional stage 3 branches use existing breeding achievements, shared across the save. Gazimon → Duskmon needs Darkness and Impmon → Troopmon needs Nightmare. Neither source has to fight a hard boss. Badge, egg and star remain distinct. Preserve the actual origin and consecutive breeding checks. Acquiring a form from a chest does not manufacture its badge. Keep earned badges through team changes and restoration.

## Route tracking and in-place decisions

Show just the immediate route. Keep the question mark and neutral route number until the destination is registered. Separate the source's victory and the shared boss with two check rows. Use the real boss portrait for an already seen boss. For an unseen one use the regional scenery or a star and the required boss name. Never use a locked destination's portrait as a hint. Preserve Color and LCD, actual device fonts, region art, checks and fixed action area. The badge row points to Profile.

1. After applying the current result and any required trial, recheck the tracked route. If eligible, take it. Without a marked route retain the uniform draw over eligible next steps only. No eligible alternative means a free wait. Fusion and mastery are excluded.
2. With a full bar, a blocked target and at least one valid alternative, show **Ruta pendiente** after the reward or battle. On the map, pause at the choice boundary and replace the lower controls. Keep the route, current position, lives, XP and upcoming paths visible. Away from the map use the same controls under the companion. The Dex remains available for tracking. It never opens automatically. Reloading restores the unresolved decision. Confirm against the save, team, companion, form and revisions, including shared evidence earned since the preview. Never interrupt a fight or reveal.
3. **Mantener ruta** shows both balances. On every refill, the player may explicitly pay half the stage threshold again. At 600/600 the player keeps 300. With 12 extra they keep 312. Preserve objectives, stars and the passive cap. A very large surplus refills at most to one point below threshold. Bank the rest in held XP until evolution. Repeated clicks, reloading and closing never authorize payment. Earlier route versions keep the free wait.
4. **Digievolucionar · Al azar** asks before leaving the tracked route. Only confirmation runs the normal uniform draw over available immediate destinations. No route-specific payment. Preserve the usual XP surplus, discovery and reveal. The saved reveal identifies the trip to resume after playback. **Volver** in either confirmation restores the decision without a write. If the original target became eligible while waiting, invalidate the old prompt and resolve normally.
5. Protect long waits against rapid successive evolutions. On leaving a held route, present one reveal at a time and allow the next target to be considered before spending carried XP on another evolution. This stop applies to v4 tracked routes and was not part of the simulations.

## Evidence and bounds

The [pilot ledger](regional-pilot.csv) uses the current v3 automatic duel probabilities and actual route generator. Each of 32 source and region pairs uses 1,024 boss maps and 1,024 chest maps. Eight additional paired samples estimate the other boss slot for untargeted comparisons. Total 81,920 plans. Use the [route study](../../../packages/web-digital-pet/tooling/evolution-tree/route-study.ts) lane policy, shelter when reachable, otherwise left, and integrate automatic combat outcomes including retries. Seed 481 for each pass, ledger order. Use even and odd slots for ordinary wins. For hunts hold the named slot fixed. Estimates assume a fixed source, no previous stars and repeated attempts, independent of XP. Boss columns describe the boss objective alone. A prior star removes the hunt entirely.

- For ordinary wins the chance of at least one victory per start ranges from 76.4% to 91.8%. Greymon has 89.3% in Digital City. These figures measure the named part only.
- Multiply the conditional boss victory probability by 0.25 to get the success rate per start. For target rate p and other slot rate q, the expected wait with both slots initially missing is (2 + q/p)/(p + q). After beating the other boss, only the target remains in the pool. Focused targeting reduces the mean to 1/p. For Mugendramon this changes 56.3 starts to 37.2. A player with no prior star can still take 85 starts at the 90th percentile. The hardest two hunts average 58–59 starts, with 132–136 at the 90th percentile. This is why team credit matters. The player can use a stronger partner.
- With a fixed Omegamon the previous nine-egg estimate falls from about 310 starts to 186. This excludes the actual hatch and breeding work. The increase to 25% also reduces opportunities for chests from 85 to 75 per 100 starts on average before losses.

### XP stress case

Use Tailmon with 0/480 XP tracking Mummymon, no previous star, in the Pyramid. The same 900 initial seeds (912570–913469) feed each policy. Draw the boss at 25%, use the current journey reducer, skip to automatic results, take available shelter, decline replacements and start every two hours until first star or 120 starts. Apply hypothetical charges after an unresolved full-bar adventure. Each policy covered 63,300 starts. No survey or player telemetry.

| Fee while waiting | Full before star or still waiting at cutoff | Stars by cutoff | Evolved by first star | Already past Mummymon by first star | Median charges | P90 charges |
|---|---:|---:|---:|---:|---:|---:|
| Free | 797 | 621 | 544 | 460 | 0 | 0 |
| Half once | 797 | 621 | 543 | 435 | 1 | 1 |
| Half at each refill | 797 | 621 | 471 | 0 | 14 | 26 |

14 payments represent 3,360 XP, seven full bars. These are bounded observations across all 900 series. The 279 unfinished runs in each policy are censored. A one-time fee alone still permits excess to skip the next choice. A regression case checks the separate stop after a large carry. A fee does not improve the odds of finding a boss.

## Compatibility and remaining risks

Route progress v4 starts with new forms. Preserve active v1–v3 goals, paid cooldowns, committed plans, stored stars, historical aliases and archived breeding records. No extra IndexedDB store. The portable v8 reader accepts v4 progress and verifies a paused adventure debit against the stage threshold, route and position in the action history. Saving a retry changes the XP ledger and suspended trip in one transaction. Deploy the updated backup reader with the web client. Older clients do not understand v4 progress.

Nine destinations have one individual incoming edge in the pilot. They are Garudamon X, MetalGreymon (Virus), MetalGreymon X, Titamon, Bagramon, MetalEtemon, Zhuqiaomon, BanchoLilimon and Duskmon. Duskmon depends on a second bloodline for this method. The slowest hunts can still take many starts. Track actual play experience before changing the probabilities again.

See the [review log](../web-adventure/review.md) for runtime checks. Screenshots use seeded local saves. The estimates above describe automatic play, without a guarantee of success within a fixed number of adventures.
