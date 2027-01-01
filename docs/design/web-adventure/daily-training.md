# Daily training for web adventures

Implemented for the web companion. The original design baseline was 10d9235. The daily rule supersedes single-trip consumption.
The implementation notes below take precedence over the earlier design experiments.
Read the [brief](implementation-brief.md), [review](review.md) and [combat rules](combat-commands.md) before implementation.

## Player contract

Train strength, evasion and precision once each per day. Play all three, any subset or none. Results last through **every adventure that day**, including bosses. A win, loss, retreat or new departure never resets a session. Training gives no XP, trophies, care, evolution progress, items, TP or permanent stat changes. No effect on social duels, evolution trials, Cursor or OpenCode. No account or network required.

Web defaults:

- Use the device's civil date, refreshing at local midnight, rather than a rolling timer. Show “Hasta las 00:00” beside earned bonuses. Construct the next calendar midnight in local time, including on 23/25-hour days. Recheck on foreground, date/time-zone change, session start, score settlement, preview and encounter start. Never assume a timer ran while suspended.
- Each hatched partner has a separate allowance, keyed by stable partner identity. Switching, changing a name, evolving or changing the lead does not refresh it. A newly recruited replacement inherits nothing. An egg cannot train. No training during that partner's active or paused adventure, battle, pending reward or evolution decision. Allow it throughout the ordinary departure cooldown.
- A fight starting before midnight keeps its opening numbers through resolution, even after reload. The next encounter, including one in a resumed trip, uses the new day's active values or zero. Refresh map estimates before confirmation. If the date changed while the player was deciding, show the updated preview and require a fresh selection. An unfinished training session expires at midnight and never consumes tomorrow's slot.
- Allow a result of zero. It still consumes the session. Show the zero result and a completion mark. Do not offer a fresh session. Exiting instructions costs nothing. Committing Start persists a reservation before input. On suspension pause the exercise. On reload restore settled attempts and restart the unfinished cue with the same seed. Explicit abandonment after confirmation settles earned hits and forfeits the rest. No free new session on back, tab switch or crash.
- Offline local saves cannot enforce time against deliberate device-clock or backup manipulation. Store the last claimed date per partner and discipline. Earlier device dates must neither reopen a later claim nor activate a future bonus. Do not accumulate missed days. No server clock, new cloud calls or background polling.

## References and adaptation

The [PS1 manual](https://www.videogamemanual.com/ps1/Digimon%20World%203%20%28USA%29.pdf#page=13)
distinguishes physical strength and speed from magical accuracy and evasion. [Leomon's gym](https://stratswiki.com/digimon-world-3/walkthrough/part-1/)
offers three spending levels (1, 5 and 10 TP, earning 5 per rookie level). Other gyms include Garudamon, Togemon
and the [Legendary Gym](https://stratswiki.com/digimon-world-3/extras/legendary-gym/).
The [reconstructed animation](https://regame-labs.github.io/dw3_decomp/menus_2gym_2actor_8c.html) and
[result logic](https://regame-labs.github.io/dw3_decomp/result_8c_source.html) describe automatic rolls,
a nominal 75% basic chance before equipment, three marks, an extra chance after a perfect set and distinct advanced
training rules. The normal battle-stat gains per success at those costs are 1–2, 7–8 and 14–16 with an extra 2, 10 or 20 on bonus success.
These historical values are reference material only.

[Video chapters](https://www.youtube.com/watch?v=sShYu5m_BnU) show bag strikes (00:13), projectile defense (02:38),
yoga (05:05), arithmetic study (07:28), rope (10:50), then fire, water, ice, wind, dark, lightning and machine resistance drills.
Preserve the short sequence, readable props, attempt marks, specific reactions and extra opportunity. Use original gym art,
a direct skill check and the web device frame. No imported game assets, permanent economy, elemental courses or new combat moves.

## Session flow

Partner → Train → Today's gym → choose a drill → instruction and Start → three attempts → bonus only at 3/3 → receipt → gym.
Keep the existing adventure shortcut, swap control, XP, route prompt and five navigation destinations. Return focus to the
trigger. The gym shows today's partner, per-drill score and completion, and one shared expiry. Avoid an extra screen to claim
a result. Persist on settlement and display the receipt in the same scene. At 3/3 offer one harder cue automatically.
A fourth miss keeps +3. Award one provisional point per success, capped at four. No daily streak or requirement to finish all three.

| Drill | Single action | What the player reads | Resolution and feedback |
| --- | --- | --- | --- |
| Strength | Hold and release a charge, or toggle with keyboard | The moving pointer and bracketed band below a hanging bag | Release inside band. Short recoil on miss, swinging bag and impact burst on hit. A held timeout misses. |
| Evasion | Tap to jump | A cannon winds up, flashes, then fires at varying speeds | Clear the projectile at crossing. One jump per cue, a visible landing, no repeated jump from a held key. |
| Precision | Tap to shoot | A vertically moving target and fixed firing line | Evaluate the center band at projectile arrival, not at tap. Normalize projectile flight across all partners. |

Target 8–12 s for strength, 10–15 for evasion, 8–12 for precision, excluding instructions and pauses.
Show three reserved marks, blue ring for success and red cross for miss. Reveal a fourth gold mark only when earned.
Keep shape differences in LCD. Show short instructions before the first timed cue. Use generous hit zones and never rely on
color, audio or rapid tapping. Pointer capture, touch, Space/Enter and a single-switch charge option share one state machine.
Reject key repeats, double touch and synthetic follow-up clicks. Pause on blur, pointer cancellation and visibility loss.
Use monotonic active time, deterministic cue offsets, continuous crossing checks and event timestamps. Render with requestAnimationFrame.
Reduced motion removes shake, decorative particles and parallax. Provide a slower assisted cue mode with the same rewards.
Keep the action button stationary, at least 44 CSS px high. Localize the real UI in en, es, gl and ko.

## Combat design alternatives

The existing logistic check in digital-pet-core/src/domain/combat.ts already uses strength to increase accuracy.
At equal stats +4 strength gives about +3.99 percentage points. Simply stacking general precision almost doubles that gain.
Compare these proposals before choosing values. Both retain three hits to win, two guards, +8 aim per guard, +4 attribute,
+2 area for matching participants and guaranteed heavy breaks on guards. A point below means a percentage point unless
explicitly described as a stat. The implementation uses option 2.

1. Direct stats. Add strength and evasion to the temporary combat stats (cap 100) and add precision to all player attacks.
2. Preferred prototype. Strength adds points only to an unguarded heavy after its penalty. Precision adds points only to
   normal shots. Evasion raises the player's temporary evasion stat (cap 100) against both attacks. Cap final probability
   at the existing bounds. A blocked or guaranteed strike is never rerolled. Do not show the two offensive values as a sum.
   Label their scopes in the detail view. A neutral normal 50% and heavy 40% become 53% and 42% with precision 3 and strength 2.

Share one policy between manual orders, automatic play, AI estimates, preview odds, saved-round replay and the combat detail.
The map must show trained odds without regenerating the route, area choices, chest, rival or boss. For the first experiment
freeze reward pricing at pre-training odds to avoid penalizing preparation. Validate this against current XP rules before release.
Compare no training, individual drills and all-perfect results over early/late stages, all four areas, each AI style, weak and
strong matchups, bosses and full runs. Measure win-rate deltas, expected XP, bonus saturation and whether skipping feels punitive.

## Implementation seams and durability

- Web domain owns the calendar and training transitions. Pass a clock and seeded cue plan as data. Keep DOM and storage out of rules.
  Store a bounded record per partner and discipline with local day, expiry instant, session identity, version, seed, ordered marks,
  status and revision. Derive points from validated marks. Only 3 hits unlock a fourth mark. No transient pixels, input traces or timers in saves.
- Use the existing web persistence and partner controller. Gate concurrent starts, cue writes and settlement with one IndexedDB
  transaction per transition checking owner, session and revision. Notify other tabs on changes. Never start or report success after
  a failed write. A saved receipt is idempotent. Validate dates, ownership, terminal states and marks at every import boundary.
- Snapshot the applied modifiers and policy version **per encounter** alongside the seed. Today’s record can expire independently.
  Existing trips and fights lacking this information replay unchanged. Introduce a versioned migration only after checking the current
  database and portable schema. Include bounded daily state in manual export and S3 backups. Update the shared portable reader and
  backend validation before publishing new saves. Legacy saves default to empty allowances. No new infrastructure.
- Inspect web src/domain/adventure/{journey,area,preview,round-state}.ts, domain/transfer/journey-reader.ts and
  client/persistence/journey-store.ts. Keep shared encounter math in digital-pet-core with opt-in versioning, including
  adventure-duel.ts and adventure-duel-odds.ts. Put animation timing in digital-pet-animation and web-only navigation in the web host.
  Use the existing sidebar renderer, frame, font, tokens and controls. Keep the CSP and bridge validation. Do not expose new controls in other hosts.

## Acceptance checks

Check 0/3, partial success, 3/3 then miss, 4/4, two trips in one day, a different partner, replacement, evolution, a paused trip,
midnight during a cue, preview and combat, spring/autumn clock changes, backward clocks, two tabs, storage failure, save transfer,
legacy replay and resume at each cue. Compare both themes at 320×568, 375×728 and 430×932 with long names, reduced motion and keyboard.
Confirm no PvP, XP, inventory, route generation or other-host regression. See the review log for completed checks and remaining coverage.

## Visual review · isolated prototype

The mockup uses the local web font, device styles, navigation symbols, strength and evasion icons and target definition.
Bit is original placeholder artwork. The production partner and its attack frames remain a future integration.
Each review below was rendered in a browser. The companion entry is a placement study. Navigation moves between
illustrative frames and does not evaluate timing. The 14 numbered comparison plates stay outside the repository.

| Pass | Observation and decision |
| --- | --- |
| 01 | A separate Back row left the small LCD gym almost invisible. |
| 02 | Move Back to the header. Check geometry again because the link is taller than the heading. |
| 03 | Give the city depth, add equipment, separate spent drills with a check, reserve the full hit area. |
| 04 | The first charge test uses a yellow-only cue and places the bag out of reach. |
| 05 | Add boundaries and shorten reach. Fractional canvas transforms blur the companion. |
| 06 | Snap sprite edges to integer pixels. Inspect clearance over the ball and check the shadow. |
| 07 | Add the target rail. A success with an out-of-band marker misrepresents the input. |
| 08 | Align release and hit. Raise the projectile path above the trim. Label the fourth cue with a diamond. |
| 09 | The zero-result banner overlaps the raised target on a small phone. The evasion receipt repeats its label. |
| 10 | Park the target for results. Pair effect with expiry. A rehearsal needs the actual cue before Start. |
| 11 | Restore sample gauge and ball, include the third station and partner name, inspect tall phone composition. |
| 12 | Preview entry under Adventure. The first placement loses important existing partner controls. |
| 13 | Restore switch, counters and route block in the placement study. Reduce the short-screen portrait. |
| 14 | Compare the three scenes in one frame. Keep the primary action fixed. Review already played and zero results. |

Follow-up: verify that an unopened row leads to instructions and completed rows retain the exact score, including +0
and +1. Compare Color and LCD during the same session. Distinguish an available extra attempt from an earned fourth mark.
The design matrix covers 34 screen states in two themes and three sizes. Bounds checks and a scripted walk-through
do not establish input responsiveness, gameplay balance or production compatibility.

## Partner artwork review · follow-up

The new standalone design viewer replaces Bit with the selected catalog form. Its full selector is a design tool only.
Live training resolves the current partner by node ID and must never expose an undiscovered form in the picker.
Do not key a form solely by sprite name. Use the existing portrait identity, facing right toward the equipment.

Local inventory at 10d9235 compares decoded, palette-resolved pixels against walk_1 across 649 non-egg node IDs.
This is asset coverage, not a claim that every form is currently obtainable. Each theme has a distinct walk_2 for every
node after the duel fallbacks. Treat a blank sheet as missing. Use the duel fallback path independently per pose.

| Check | Color | LCD |
| --- | ---: | ---: |
| Standard attack differs from rest | 184 | 632 |
| Second source attack differs from rest | 642 | No second pose |
| Happy differs from rest | 649 | 637 |
| First injury differs from rest | 649 | 638 |
| Dedicated projectile assignment in current renderer | 60 | 526 |

- Strength: anticipation, lean toward the bag, contact and recovery. The existing Color resolver maps attack to attack_1.
  Use an opt-in training-only lookup for attack_2 from the existing Color sheet. In seven Color and 17 LCD cases where
  the attack equals idle, use walk_2 with a short step and bag recoil. Never add a generic fist or arm to a species.
- Evasion: there is no jump pose. Move the grounded sprite along an arc with a stationary shadow and switch to walk_2
  around the apex. A flying partner gains height. Keep timing and collision independent of opaque pixel dimensions.
- Precision: reuse the battle projectile selection and facing including its generic shot when no assignment exists.
  The generic shot currently covers 589 Color forms and 123 LCD forms. A species-specific shot for every form would
  require separate mapping work. Preserve one flight duration. Do not mix the fallback with the assigned effect.
- Outcome: use happy or a distinct step on success. Try both injury frames before the step fallback on failure.
  LCD Minomon needs monochrome synthesis. Megadramon needs fallback poses. Four other LCD forms lack a usable walk_1.
  Ground and center on visible pixels, keep a constant scale per form, reduce impact flashes on small forms and
  preserve silhouette contrast over the dark trim. Avoid fractional edge blur.
- This replaces the earlier placeholder in the design only. Check moving footage and frame pacing, including
  transitions, before release. The viewer shows selectable keyframes and does not implement a playable session.


## Implementation and evidence

- The switch, training key and existing adventure key share one row at the top of the scene. The switch is present only with a reserve.
  All three targets are 52 CSS pixels high. The adventure key retains its timer. Training changes to Bonuses once all three sessions finish.
  The web gym uses the current partner in Color and LCD. The input layer supports touch, pointer and keyboard. Slow mode runs at 65%
  speed with two presses for strength. Changing exercises retains the slow-mode choice until the gym closes.
- Version 1 of the combat modifiers uses separate accuracy bonuses for unguarded heavy and normal strikes and a capped evasion stat.
  The adventure map uses trained automatic odds and the original encounter price. A new encounter captures the modifiers once.
  A legacy adventure without an area stays on the prior rules. Standalone duels and trials have no training parameter.
- IndexedDB 15 prevents older clients writing through the new schema. Absent records require no rewrite. Each partner has a bounded
  record with date, expiry, owner, seed and marks per drill. The seed and number of marks identify the next allowed input.
  The transaction compares the save, team revision, form and partner. Completed results are derived from the marks.
  Portable version 9 is emitted for saves with training. The shared backup reader accepts older versions. Release the compatible
  backup validator before the web client. The pairing protocol expects matching client versions.
- Automatic odds comparison across 1,866 ordered catalog matchups, one opponent sampled from each available adjacent or same stage,
  excluding self, rotating the four areas. Opponent index within each stage was (71 × player index + 19) modulo stage size.
  At +4 in one exercise, mean win probability changed by +0.31 percentage points for strength, +3.97 for evasion and +4.12 for precision.
  All three at +2 averaged +4.18 points. All three at +4 averaged +8.33 points (range +2.87 to +11.32).
  These are analytic automatic encounter odds. Manual play, frequency-weighted campaign results and complete adventure simulations
  remain separate questions. Strength is situational because automatic play seldom selects heavy strikes and breaking guard already succeeds.
