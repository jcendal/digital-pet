# Web evolution map · special branches

Design for review against the [repaired balance](branch-balance.md). The atlas shows that comparison map. Its special branches annex illustrates the following alternative. Preserve the previous ledgers so each decision can be compared.

## When to exceed four

Review a fifth route when a species has a distinctive evolution mechanism, a coherent group of related forms in one edition, or a documented connection that gives a parent to an isolated form. Check the exact variant, stage, remaining automatic routes and the effects on all ten eggs. A high count alone is weak evidence. For example, five adults in iC 10x share the same five destinations. Combining unrelated rosters can make every species look unusually versatile.

The [screen](branch-screen.csv) covers 77 non-egg forms with more than four outgoing individual routes locally and 46 with five or more distinct next-stage matches in one external edition. They overlap by 23 forms. Tokomon X adds one cross-edition case for 101 rows. This is a mechanical screen followed by targeted review. The maximum uses matched direct records from the [source review](source-review.md), grouped by parent, module and edition, excluding explicit fusion and ambiguous records. Each row gives one highest-count example. A blank edition means no comparable row. Conditions in the games can differ. The proposed destinations column lists all individual exits for each screened parent. The delta below also covers removals outside the screen.

## Six proposed objectives

Append these to the four existing choices for each parent in the repaired map. Each addition requires full XP and the listed objective during the current form. With no tracked destination, every ready route joins the draw. Tracking a ready destination guarantees it. See the [selection contract](spec.md#individual-route-selection). These are web design choices. Sources support the pairs, not the numerical requirements.

| Parent | Destination | Web objective | Evidence |
|---|---|---|---|
| 3-058 Patamon | 4-075 Manbomon | Earn XP from a win in Playa Coela (`digital-ocean`) | [Patamon](https://wikimon.net/Patamon#Evolves_To) and [Light](https://digimon.net/reference_en/detail.php?directory_name=manbomon) |
| 3-058 Patamon | 4-151 Rhinomon | Finish adventures in two distinct regions | [Patamon](https://wikimon.net/Patamon#Evolves_To) and [Miracles](https://digimon.net/reference_en/detail.php?directory_name=rhinomon) |
| 3-042 Kokuwamon | 4-121 Tankmon | Earn XP from a win in Sabana Orientación (`gear-savannah`) | [Pendulum Color version 5](https://digimon-db.omnipet.app.br/gathering/penc) contains all five together. [Kokuwamon](https://wikimon.net/Kokuwamon#Evolves_To) also has a solo route. Tankmon is already automatic in the local baseline. |
| 2-022 Tokomon X | 3-061 Renamon X | Three successful feedings or cleanings in total | [Digital Monster X XA](https://digimon-db.omnipet.app.br/gathering/dmx) |
| 2-022 Tokomon X | 3-017 Dracomon X | Earn XP from one adventure win in any region | [Digital Monster X XB](https://digimon-db.omnipet.app.br/gathering/dmx) and [Tokomon X](https://wikimon.net/Tokomon_(X-Antibody)#Evolves_To) |
| 3-054 Otamamon | 4-075 Manbomon | Same Light objective as Patamon | [Armor chart](https://wikimon.net/Digimental_Evolution_Chart) and [Manbomon](https://wikimon.net/Manbomon). Conditional on the downstream review below. |

Tokomon X combines two editions. Neither has all six in the matched sample. Both new children lacked any individual parent in the repaired map. Tokomon X itself depends on recruitment or a historical Puttimon line. No new egg route results. Keep earlier chest eligibility unchanged.

## Three proposed removals from the repaired map

1. Remove 3-078 V-mon → 4-151 Rhinomon. The [card precedent](https://wikimon.net/V-mon#Evolves_To) is weaker than Patamon's named armor connection. This removes one proposed option from Savannah. Keeping both is possible if retaining that region's access matters more.
2. Remove 3-010 BushiAgumon → 4-075 Manbomon. This is a documented Pen20 connection. Prefer the two Light parents and keep Arresterdramon and Reppamon for BushiAgumon. This is an editorial choice with a cost to players who already use that route.
3. Remove 4-075 Manbomon → 5-115 RizeGreymon if adding Otamamon. Retaining this Pen20 route with the new parents would add seven forms each to Jungle and Pyramid, including ShineGreymon. Removing it limits the gain to Manbomon. Hangyomon remains for Manbomon. GeoGreymon and Arresterdramon still lead to RizeGreymon. A conservative option is to defer Otamamon and both Manbomon removals together.

## Other candidates

- [V-mon](https://digimon.net/reference_en/detail.php?directory_name=v-mon) is a strong future candidate for several armors. Fladramon and Lighdramon are absent. Magnamon is stage six here. Preserve its progression through Paildramon or HolyAngemon. Avoid using X variants to stand in for absent regular forms such as Pegasmon. Armadimon already has Submarimon and Wormmon has Shadramon.
- [Pulsemon](https://wikimon.net/Pulsemon) has a training-driven precedent in Vital Bracelet. Runnermon, Exermon and Namakemon are missing. Revisit when those forms exist.
- [Yarmon](https://wikimon.net/Yarmon#Evolves_To) has five matched choices in XC and five in XD with two shared. Reassigning all five relocated X branches to Yarmon while keeping the four repaired exits would give nine. Castle would have 52 exclusive forms versus 41 for Starter and Jungle would fall from 16 to 12. Defer that package. Keep Agumon's three familiar automatic routes and its Bond objective.

## Graph check and implementation boundary

Applying the six additions and three removals to the repaired graph gives 1,053 individual links excluding hatches. Relative to the local game that is 218 additions, 456 removals and 95 retained pairs with changed rules. Two parents have five exits and two have six. The combined reachable ID sets remain identical to the repaired map at 495 from eggs with goals, 500 with shared Dex and fusion, and 333 by XP alone. The XP-only ID sets also match per egg in the old comparison model. Recalculate XP-only reach when the historical selection-only pairs have been reviewed. This does not establish equal probabilities, completion time or difficulty.

| Origin | Reachable before → after | Exclusive before → after |
|---|---:|---:|
| Starter | 185 → 189 | 41 → 41 |
| Savannah | 127 → 126 | 38 → 37 |
| Jungle | 129 → 130 | 16 → 16 |
| Pyramid | 124 → 125 | 18 → 18 |

The remaining six origins have the same reachable sets. Starter gains Rhinomon, MetalMamemon, CresGarurumon and HeavyLeomon. Savannah loses Rhinomon. Egg access assumes that a player can meet objectives. No game suite was run for this design pass.

Use the existing per-form care, wins and finales records in the web pet domain. Credit actions already completed in that form. A finale is a chest or a defeated boss. Evaluate eligibility independently of tracking. The six proposed routes use the same draw as ordinary routes once their conditions are satisfied. Retain the ability to switch to an eligible route at full XP without loss. Preserve hidden names and portraits, show only next-step requirements, and retain all six fusion recipes and the 80% threshold. Honor in-flight targets under the prior policy as described in the balance document. Verify localization, saved targets, imports and server validation before implementation.
