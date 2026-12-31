# Web evolution map · family balance

Design for review against the local snapshot at 1464ed7 plus the existing working changes. [Resume brief](implementation-brief.md) · [Baseline and six recipes](spec.md) · [Evidence and matching limits](source-review.md) · [All forms](branch-forms.csv) · [All decisions](branch-decisions.csv).

## Decision

The [exception scenario](branch-exceptions.md) tests a flexible limit against this four-choice comparison map.

Prefer a recognizable evolution family. Allow up to four individual choices per non-egg ID, including any regional or Bond option. Keep a single strong continuation when that works better. Preserve the ten hatch origins, 31 historical hatch links and six existing two-parent recipes. The pairing requirement still uses actual Dex history and at least 80% of the current gauge. All 12 ingredients have egg routes. Paildramon now has two individual parents instead of five. Omegamon retains two. Four results stay fusion-only. Four additional recipes from the previous review remain outside this proposal.

The authoritative design map is the ordered adjacency list in branch-forms.csv. Split the balance column on pipes. The decision ledger identifies all three scenarios by non-empty cells, including the first draft. It contains 1,553 distinct ordered pairs across the three maps. Join on IDs and use the explicit stage column, especially for DoneDevimon. The two CSVs are documents. The client must never load the proposed graph from these files.

| Metric | Baseline | First prune | Repaired |
|---|---:|---:|---:|
| Individual edges without hatch links | 1,291 | 1,043 | 1,050 |
| Non-egg IDs without an individual parent | 81 | 85 | 35 |
| Reachable from any of ten eggs with goals | 413 | 393 | 495 |
| Including six fusions and descendants | 416 | 398 | 500 |
| Reachable via plain XP only | 365 | 296 | 333 |

The first cut removed the last incoming edge of 38 IDs and gave 34 others their first parent. It lost 56 previously reachable forms while gaining 36. The repaired model retains every previously parented ID, all 413 egg-reachable IDs and all 416 with shared Dex. It supplies first parents for 46 IDs. The 35 remaining roots have individual dispositions in branch-forms.csv. Four require fusion, six have a boss source and 25 have possible chest sources. After including descendants and fusion, 149 non-egg IDs still depend on other acquisition channels. All have a listed encounter or possible chest source. Availability in a pool does not guarantee a drop or prove a player has the necessary team or area.

## Pass one · from hatch to final

| Source stage | IDs | Before | Remove | Add | After |
|---|---:|---:|---:|---:|---:|
| Baby I | 31 | 34 | 0 | 8 | 42 |
| Baby II | 37 | 117 | 34 | 19 | 102 |
| Child | 85 | 370 | 161 | 37 | 246 |
| Adult | 152 | 372 | 115 | 70 | 327 |
| Perfect | 148 | 351 | 106 | 60 | 305 |
| Ultimate | 151 | 47 | 39 | 20 | 28 |
| Superior | 45 | 0 | 0 | 0 | 0 |

77 forms originally exceeded four choices. 296 change their set of destinations and 313 change destinations or eligibility. The 649 non-egg IDs now have zero, one, two, three or four exits in groups of 170, 147, 163, 99 and 70 respectively. All forms below stage six retain a plain XP exit.

- [Botamon](https://wikimon.net/Botamon#Evolves_To) gains Tokomon. This lets the starter reach Angemon via Patamon. [Agumon](https://wikimon.net/Agumon#Evolves_To) goes from 16 to four, preserving Greymon, Tyranomon and the Bond and adding GeoGreymon. Remove 13 others, including the two user examples. Both of those have device evidence. Their natural homes remain Patamon and [Gabumon](https://wikimon.net/Gabumon#Evolves_To). Plotmon can deliberately select Angemon. Agumon (Black) retains DarkTyranomon.
- Greymon defaults to MetalGreymon (Vaccine), with Virus and SkullGreymon by selection. The Vaccine branch defaults to WarGreymon. From the initial egg, the exact Koromon → Agumon → Greymon → Vaccine → WarGreymon route has probability 1/27 without objectives. Overall WarGreymon visitation drops from 5.13% to 3.70% as unrelated shortcuts disappear. Chance of visiting Agumon goes from 10% to 11.11%.
- [Tentomon](https://wikimon.net/Tentomon#Evolves_To) keeps insect forms. Kabuterimon regains a reliable insect path, AtlurKabuterimon loses Rosemon and Togemon → Lilimon → Rosemon no longer requires completed zones. [Togemon X](https://wikimon.net/Togemon_(X-Antibody)#Evolves_To) regains Lilimon X. [Tyranomon](https://wikimon.net/Tyranomon#Evolves_To) gains MetalTyranomon with a continuation to [RustTyranomon](https://wikimon.net/Rust_Tyranomon). Do not duplicate its stage-seven ID.
- [Ankylomon](https://wikimon.net/Ankylomon#Evolves_To) gets Triceramon and Mammon. [Valvemon](https://wikimon.net/Valvemon#Evolves_From) moves from Garurumon to Mechanorimon. [Whamon](https://wikimon.net/Whamon#Evolves_To) gains aquatic options. Mametyramon keeps Chaosdramon X accessible when the MegaSeadramon X shortcut disappears.
- Preserve the two Bonds, the Keramon X shortcut and three Imperialdramon jumps as exceptions to adjacent stages. Paladin Mode is a deliberate temporary bridge. There is no Dragon Mode in this snapshot. Renamon lacks the full ordinary fox family. Keep its non-X alternatives provisional until the missing forms have art and data. Avoid merging repeated references, notably Duskmon, DORUguremon, Armagemon, Dukemon X and RustTyranomon.

## Pass two · how to weigh a candidate

The points document editorial judgment. They are assigned after family review and are partly dependent on the selected graph. Never feed them back into the random pool. Neither an automatic top-four cut nor a claim of canon follows from this score.

- Affinity up to 55. Principal, Bond and unique regional branches get 55, natural alternatives 40, retained specialist paths 28, displaced draft options and Agumon → DarkTyranomon 22, remaining displaced crosses 6. This is a subjective classification.
- Provenance up to 25. A device record classified D gives 12 plus 2 per further distinct D module, capped at 16. S gives 5. Paired-only J gives zero on its own. Add 7 for a matched Wikimon listing and 2 for local source provenance. Identity corrections on Greymon and Whamon use the separately recorded alternative matches. Those scores depend on confirming the correction. Repeated mentions often refer to the same edition. A wiki match may be a card, without an individual video game precedent.
- Stage adjacency adds 10. Sole retained parent or regional identity adds 10. A high score alone cannot bypass a recipe, stage policy or save identity. Agumon → Greymon scores 90 with the classic mapping, GeoGreymon 71 and Tyranomon 75. Both rejected crosses score 41.
- The previous [OmniPet](https://digimon-db.omnipet.app.br/docs) pass covered 24 modules. Supplementary indexing covered 196 Wikimon pages, with 167 source pages matching one or more current or balanced pairs. This combines mechanical name matching with targeted manual readings. It is not individual verification of every published citation. See source-review.md for edition, archive and identity issues. Of 214 additions, 88 have D evidence, four S, five J and 117 no matching device entry. The five paired-only device additions have additional individual references to inspect in [Aquilamon](https://wikimon.net/Aquilamon#Evolves_To), [Wizarmon](https://wikimon.net/Wizarmon#Evolves_To), [Beelzebumon](https://wikimon.net/Beelzebumon#Evolves_To) and [Mugendramon](https://wikimon.net/Mugendramon#Evolves_To). Keep card-only or identity-sensitive additions subject to review before release.

## Pass three · repair and trade-offs

Six choices without a direct source are explicitly marked propuesta_local. Permit them only by deliberate selection. Pitchmon → Upamon opens the coastal branch. Pukamon → Gomamon X, Capromon → Kokuwamon X, Mochimon → Otamamon X, Nyaromon → Plotmon X and Tsumemon → Agumon (Black) X sit beside their base forms. [Yarmon](https://wikimon.net/Yarmon#Evolves_To) loses its unrelated X cluster. Without these six, the model covers 469 forms but loses 11 previous IDs, including Sangomon, Hookmon and several insect and aquatic X descendants. The conservative alternative would leave those forms on encounter or historical routes and explicitly relax the coverage constraint. Do not silently restore the eight-way lottery.

| Egg | Reach before → after | Exclusive before → after | Lost here | Gained here | XP only before → after |
|---|---:|---:|---:|---:|---:|
| Starter | 218 → 185 | 32 → 41 | 78 | 45 | 207 → 114 |
| Savannah | 122 → 127 | 14 → 38 | 62 | 67 | 103 → 60 |
| Coast | 99 → 79 | 16 → 22 | 52 | 32 | 91 → 33 |
| Forest | 115 → 89 | 25 → 20 | 58 | 32 | 104 → 56 |
| City | 100 → 70 | 24 → 17 | 42 | 12 | 91 → 42 |
| Dinosaurs | 62 → 55 | 16 → 16 | 11 | 4 | 30 → 25 |
| Jungle | 104 → 129 | 7 → 16 | 48 | 73 | 75 → 66 |
| Wasteland | 137 → 102 | 14 → 24 | 61 | 26 | 117 → 57 |
| Castle | 65 → 72 | 22 → 24 | 21 | 28 | 51 → 34 |
| Pyramid | 53 → 124 | 8 → 18 | 10 | 81 | 4 → 68 |

The starter retains the broadest and most exclusive pool. The main risks are the passive starter pool, the smaller City and Forest pools and the new breadth of Pyramid. Across eggs, XP alone loses 70 forms and gains 38. Retain the single-step target UX and hidden portraits. Do not use the review atlas in the player Dex.

## Rules and migration boundary

**Historical comparison only.** The [confirmed selection rule](spec.md#individual-route-selection) supersedes every selection-only assumption in this map and its CSVs. Marking a route guarantees it once eligible. Unmarked eligible routes participate in the draw when there is no tracked destination.

852 natural, 143 pick, 22 explore, 21 finales, nine regional and the three existing star and Bond rules make 1,050. An empty cell excludes the pair. A pick requires the player's explicit immediate selection and full XP. Preserve mastery if a terminal form has only optional continuations and none is selected. If implemented, retain the current rule for each unchanged merit. 21 main continuations become natural, 16 previously required clears and five required region victories. Five other merit paths disappear. 73 natural exits become picks. The other 70 picks are new.

For the comparison, traverse each origin independently, respecting origin conditions. Propagate uniform probability only over hatch and natural exits, holding each branch at a terminal if there is no such exit. Separately allow achievable objectives and then close the union under the six recipes and subsequent non-regional steps. The extra five forms are the four exclusives and SlashAngemon. This measures structural eligibility across repeated play. It does not simulate time, human choices or the availability of specific encounters.

Before implementation, version the web policy separately. Preserve prior IDs, history, reserve, earned regional credits and XP, including cap and pending duel state. Honor already committed encounters, old offers and any valid in-flight selected transition under its original policy for one step. If validation fails, prompt for a fresh choice without consuming XP or exposing a hidden portrait. Keep Cursor and OpenCode on their own policy. Check import, restore, paused runs, both team members, Dex registration, final mastery, rollback readers and client/server compatibility at implementation time.

For this design pass, independently reconstructed baseline and scenario edges from exported CSVs, excluded 1,036 archive entries, verified stage ordering, duplicates, degree, all ten origin sets, preserved IDs, automatic exits, hatch and special invariants, all six pairs and four exclusives. Rendered all nine document tabs, 660 nodes including the ten origins, desktop and narrow viewport. No game code, assets, saves or deployment changed. No game suite during calibration.
