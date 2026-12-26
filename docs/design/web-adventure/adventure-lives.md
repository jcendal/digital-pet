# Adventure lives · web

## Current rule

One heart is the last life. Losing with one ends the trip immediately. Losing with two consumes one, protects XP and advances or allows a retry against the final boss. A shelter restores one heart up to two. A saved journey at zero goes to the defeat summary on resume without an additional charge. See [current routes and settlement](rules.md).

## Historical design

The following boards and diagnosis document the earlier extra-retry mechanic for web 0.20.0. The boards show proposed UI rendered in Chromium on the compiled app with temporary DOM changes. They do not demonstrate implemented survival rules.

### Original request

Start each new adventure with one filled heart and one empty slot. Each heart pays for one continuation. Evaluate the count **before** the defeat.

| Event | Before | After | Consequence |
| --- | --- | --- | --- |
| Ordinary defeat | 2 | 1 | Advance once |
| Ordinary defeat | 1 | 0 | Advance once and keep both empty hearts visible |
| Ordinary defeat | 0 | 0 | End, keep the last reached position and return to the companion |
| Choose shelter | 0 or 1 | 1 or 2 | Gain one heart once |
| At capacity | 2 | 2 | No third heart |

## Screen studies

| State | Color 390 × 844 | LCD 320 × 568 |
| --- | --- | --- |
| Start, choice and duel | [Color](../../../assets/design/web-adventure/hearts-color390-0.png) | [LCD](../../../assets/design/web-adventure/hearts-lcd320-0.png) |
| Loss, warning and end | [Color](../../../assets/design/web-adventure/hearts-color390-1.png) | [LCD](../../../assets/design/web-adventure/hearts-lcd320-1.png) |
| Shelter and separate full-capacity example | [Color](../../../assets/design/web-adventure/hearts-color390-2.png) | [LCD](../../../assets/design/web-adventure/hearts-lcd320-2.png) |

Keep lives with the location and away from the three hits and two guard uses per fighter. Read out the remaining lives and announce changes once. The original boards show a warning that was later removed. Keep the usual route heading at zero lives in both themes. At capacity dim both shelter controls and keep an actionable alternative. Never block a route with no legal option.

## Observed behavior

Use the adventure test helper with Agumon in Dragon Eye Lake, Spanish, Color, 390 × 844. Set Math.random to 2 / 4294967296 in the isolated test profile before loading. Start the default journey, select the first fight twice and attack until each ends. Inspect the saved adventure after each choice and reload after the second defeat. Choose the shelter on the right and lose the next fight. Repeat from a fresh profile with 160 XP using Skip.

| Run | First loss | Second loss | After reload | Loss after shelter |
| --- | --- | --- | --- | --- |
| Manual, 0 XP | Choice, 0 XP | Choice, 0 XP | Third choice | Shield spent, choice |
| Skip, 160 XP | Choice, 157 XP | Choice, 153 XP | Third choice | Shield spent, 153 XP, choice |

[Actual screen after two defeats](../../../assets/design/web-adventure/hearts-before.png). Both runs recorded two opponent wins in IndexedDB before the shelter. The cooldown and network do not decide whether a loss terminates the journey.

- Web journey.ts initializes a boolean shield to false. settle increments the cursor for every outcome. afterOffer returns a choice until the end of the plan. route-controller.ts acknowledges ordinary receipts automatically.
- Core adventure-rewards.ts uses the shield to waive XP loss. adventure-route.ts hides an owned shield. The availability analysis assumes two shield states and three booster states. F16 in adventure-journey.test.ts encodes the earlier rule in rules.md.
- The transfer reader reconstructs effects from history. The map independently replays the shield and counts completed history entries. A terminal defeat needs a receipt without counting an additional cleared stop.

## Implemented behavior

New interactive web trips store `effects.lives`. Trips with `effects.shield` retain the old behavior. IndexedDB v6 prevents v5 writers from opening upgraded saves. Existing trips in active, previous and reserve slots keep their plans, rewards and battle checkpoints. Rollbacks must preserve the v6 reader. The portable v5 envelope remains unchanged. Its reader reconstructs lives, boosts, attempts and prices from the history and rejects a choice after a fatal loss. Deploy the updated backup reader with the web client.

Manual, Auto and Skip use the same settlement. The current life count is checked before the loss. A protected defeat costs one life and zero XP. It advances an ordinary stop or allows a fresh attempt at the same boss or guardian. A new attempt ID separates commands from the previous try. A star requires victory against the boss. Victories, draws and evolution keep available lives. At zero lives, defeat applies the capped loss even when the amount is zero and stores a terminal summary with the original cooldown. The fatal receipt and retries do not count as cleared stops. Care entries include a receipt index to order evolutions between retries.

[Implemented sequence in Chromium](../../../assets/design/web-adventure/hearts-implemented.png)
