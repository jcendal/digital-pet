# Web adventure screen catalog

[Brief](implementation-brief.md) · [Acceptance](acceptance.md) · [Review](review.md)

These are proposed screens rendered with the web device styling and existing sprite assets. They illustrate fixed states. The design gallery links examples for review. It does not read a save, execute production fights, authorize a trade or restore a backup. The HTML gallery and additional sizes are in the companion design package. The 37 reference captures below are retained in the repository.

## V1 · What changed

The [three-command duel](combat-commands.md#screen-contract) is the current design for new adventure battles. Its controls and examples supersede earlier automatic-only fight mockups. The journey receipt and evolution still follow the existing sequence.

| Initial framing | High contrast experiment | Proposed |
| --- | --- | --- |
| ![First pass](../../../assets/design/web-adventure/camp-pass-1.png) | ![Second pass](../../../assets/design/web-adventure/camp-pass-2.png) | ![Third pass](../../../assets/design/web-adventure/camp-pass-3.png) |

1. On a short display, the first crop hid the companion's label. The shelter subtitle could read as a penalty. A missing copied device background also surfaced in local resource checks.
2. Recentered around the active pair while reserving space below for the partner. Added an arrow and stronger outline for LCD. The second button's fill looked like a recommendation. Diagonal hatching competed with the reveal.
3. Keep equal initial button weight. Restore the light field behind Greymon. Use the existing color and LCD backgrounds, a double outline for the current fork in LCD, a position indicator and short action copy. A filled button denotes a single primary action. Keep the HUD separate from expedition effects.

## V2 · Golden sequence

**Updated after review.** V07 shows post-reveal accounting only. Never display this comparison during the transformation. Use the [timed reveal contract](migration-and-reveal.md) for the actual moment of evolution.

| 07 · Choose | 07 · Settle | 07 · Reveal | 08 · Continue |
| --- | --- | --- | --- |
| ![Fork](../../../assets/design/web-adventure/risk-color-390.png) | ![Win](../../../assets/design/web-adventure/duel-color-390.png) | ![Carry](../../../assets/design/web-adventure/evolve-color-390.png) | ![Resume](../../../assets/design/web-adventure/after-color-390.png) |

These four states constitute a linked example. The other screens are independent fixtures and may show different choices or balances. The preview does not model every intermediate step. In production draw from the committed receipt, never copy these numbers into the UI.

## V3 · State inventory

| ID | View at 390 × 844 | Required signal |
| --- | --- | --- |
| V01 | [Departure](../../../assets/design/web-adventure/start-color-390.png) | Confirm goal, slots, length and cooldown before charging |
| V02 | [Choice](../../../assets/design/web-adventure/fork-color-390.png) | Both choices equally weighted. Preview win chance, reward and loss |
| V03 | [Shelter](../../../assets/design/web-adventure/camp-color-390.png) | Data now or protection on next loss |
| V04 | [Booster](../../../assets/design/web-adventure/power-color-390.png) | Data vs two resolved battles of boosted victory XP |
| V05 | [Hard branch](../../../assets/design/web-adventure/risk-color-390.png) | Agumon 348/360, needs 12, Agunimon offers +32 |
| V06 | [Hit](../../../assets/design/web-adventure/duel-color-390.png) | Show three hits against one and a +32 receipt |
| V07 | [Reveal](../../../assets/design/web-adventure/evolve-color-390.png) | Account for 12 spent and 20 carried. No duel |
| V08 | [Continuation](../../../assets/design/web-adventure/after-color-390.png) | Greymon 20/480, same lake and step 08, no new cooldown |
| V09 | [Protected loss](../../../assets/design/web-adventure/shield-color-390.png) | Shield consumed, zero cost, advance after Betamon |
| V10 | [Optional fight](../../../assets/design/web-adventure/elite-color-390.png) | Take +3 or risk the elite, prices use Greymon |
| V11 | [Finale](../../../assets/design/web-adventure/boss-color-390.png) | Victory probability and price recalculated, slot unchanged |
| V12 | [Summary](../../../assets/design/web-adventure/end-color-390.png) | Star, net XP, form changes and wins in one record |
| V13 | [Passive cap](../../../assets/design/web-adventure/time-color-390.png) | No passive gain at 72/72. Show the remaining four points |
| V14 | [Waiting](../../../assets/design/web-adventure/gate-color-390.png) | Gekomon with three piles and four wins. Win or clean |
| V15 | [Social crossing](../../../assets/design/web-adventure/trial-color-390.png) | Show the peer result before the local trial |
| V16 | [Trial loss](../../../assets/design/web-adventure/loss-color-390.png) | 324/360, keep used time and existing victories |
| V17 | [Resume](../../../assets/design/web-adventure/recovery-color-390.png) | Use a confirmed 2–1 score and the next shot, no reroll |
| V18 | [Alternative](../../../assets/design/web-adventure/guardian-color-390.png) | Label star eligibility before choosing the extreme boss |
| V19 | [Medium preview](../../../assets/design/web-adventure/forest-color-390.png) | Forest palette and seven decisions |
| V20 | [Hard preview](../../../assets/design/web-adventure/ash-color-390.png) | Wasteland palette and nine decisions |
| V21 | [Active effects](../../../assets/design/web-adventure/boost-color-390.png) | Show both charges and effective +21 and zero cost |
| V22 | [Recruitment](../../../assets/design/web-adventure/offer-color-390.png) | After any reveal. Confirmation identifies the replaced partner |
| V23 | [Retreat](../../../assets/design/web-adventure/return-color-390.png) | Keep balance, discard effects and show remaining wait |
| V24 | [Trial draw](../../../assets/design/web-adventure/draw-color-390.png) | Explicit retry with full gauge preserved |
| V25 | [Unavailable](../../../assets/design/web-adventure/no-route-color-390.png) | Pichimon at Myotismon Castle. No cooldown on rejection |
| V26 | [Mastery hypothesis](../../../assets/design/web-adventure/master-color-390.png) | Omnimon cycle without promising another form |
| V27 | [Deferred trial](../../../assets/design/web-adventure/reserve-color-390.png) | Rest timer stopped and activation still allowed |
| V28 | [Manual restore](../../../assets/design/web-adventure/saved-color-390.png) | Inspect both form and journey before confirming overwrite |

**Narrow references** · [Decision](../../../assets/design/web-adventure/risk-color-320.png) · [After evolution](../../../assets/design/web-adventure/after-color-320.png) · [LCD fork](../../../assets/design/web-adventure/risk-lcd-320.png) · [LCD effects](../../../assets/design/web-adventure/boost-lcd-320.png) · [LCD evolution](../../../assets/design/web-adventure/evolve-lcd-320.png) · [LCD conditions](../../../assets/design/web-adventure/gate-lcd-320.png).

## V4 · Production layout and accessibility contract

- Reuse the companion shell. Do not resize the bezel, navigation or global close controls between screens. Use one live phase title, stop count, location, active effects, partner name, numeric XP and meter. Reserve the central scroll area for the map or scene. Keep the two actions and a short status visible below it. Long names wrap on actions. Use a short label on the map with the full name available to assistive technology. Never shrink the entire production device to simulate a phone.
- Match web tokens for heading 16 px, name 14, actions/body 12, labels 11 and metadata 10. Minimum hit area 44 × 44 CSS px. Inset the focus outline. Icons precede the action. The prototype's compact text at 320 needs a production check using token overrides and long Korean and Galician strings.
- Focus the new phase heading once after the user's choice. Use a polite live result with the actual change and remaining XP. Never announce every shot frame or move keyboard focus during idle scrolling. Combine “41 percent chance to win, gain 32, lose 8” into the accessible button name. Say “protected” instead of a negative zero. A clock budget is distinct from the main meter.
- Two visible branches must map one-to-one to the fixed buttons in reading order. Production map hit areas activate the same intent as their matching buttons. Future nodes show information only. Dragging, incidental pointer movement or tapping a disabled option never commits. Allow scroll and keyboard inspection. Keep the active character and both choices on screen at 320 × 568. Show recenter only when away. Panning alone never changes game state. Recenter on a new step or deliberate action, preserve inspection on a same-size redraw.
- Preserve the original lake, forest, castle and wasteland atmosphere. Distinguish active/future/visited using stroke, glyph and text, not hue alone. LCD uses its own sprite frames. Reserve visible text for effects when color is unavailable. Use existing battle banner, hit/miss and projectile implementation for the real fight. The mock score frame does not certify projectile timing. Keep existing music preference and switch to combat music only during actual battle, back to world on return. Respect reduced motion and disabled scenery.
- In the actual application expose pause and return through the adventure controls. Confirm early return with remaining cooldown and discarded effects. Resume from a stable choice after navigation. A failed save keeps the previous state and offers retry. An unavailable or incompatible save must never look like an invitation to start a new pet.
