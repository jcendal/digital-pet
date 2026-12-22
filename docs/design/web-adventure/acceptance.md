# Acceptance plan and implementation order

[Brief](implementation-brief.md) · [Code map](architecture.md) · [Compatibility](compatibility.md) · [Screens](screens.md)

These are future implementation tests, not claims about production. The [review log](review.md) identifies checks that ran on the independent models and prototypes. Each row supplies a minimal fixture, action, observable outcome and the first suite to extend. Add negative and repeated delivery cases before changing a writer.

## T1 · Numeric fixtures

| ID | Setup and action | Assert | Suite |
| --- | --- | --- | --- |
| X01 | Stage 3, 0/360, wait 30 hours | 72/360, passiveUsed 72. Both remain unchanged after another year | local-progress |
| X02 | 354/360, unused allowance, two hours | +2, 356/360, used 2. At 359/360, +0 and never lower it | local-progress |
| X03 | Lose after exhausting 72, travel, reload, swap twice, trade or restore the same snapshot | Missing points never refill the 72 allowance | local-progress, team, exchange |
| X04 | All eight goals. Refresh repeatedly, clock moves backwards, restore after a long absence | Same tick once, retain partial time, no negative ticks, no activation, no next-form backlog | local-progress, companion-timers |
| X05 | Egg at 99, wait then stroke twice with same interaction ID | Clock cannot hatch. One accepted stroke, one origin-specific hatch event | egg-petting |
| X06 | 356/360, time due and a +3 apple, then another active action | Settle time first, 359 after eating, no trial. The actual crossing action sets the gate | feeding, hygiene |
| X07 | Consume one gifted apple twice or clean the same pile twice | One +3 per valid consumption or pile. Gift receipt alone gives zero | social-storage, hygiene |
| X08 | Agumon 348/360, win +32 vs Agunimon, deterministic eligible Greymon target | One win before evaluation, one archive transition, 20/480, new allowance zero, unchanged partner and route | adventure, evolution-care |
| X09 | Same win with boost and a shield | +48, carry 36, one boost charge consumed, shield intact. No second multiplier on surplus | new route-rewards unit suite |
| X10 | New Greymon vs same MegaSeadramon | Odds 39.89%, +44/−8 instead of 26.65%, +77/−9. No new boss or price change for a committed fight | combat-odds, adventure |
| X11 | Gekomon, three piles, four wins, full bar | No normal branch. Fifth victory allows 5-101 (Okuwamon). Cleaning one pile instead opens 5-121. One transition only | evolution-care |
| X12 | Eligible form needs exactly the remaining amount. Then another form reaches a goal on a later stop | First carry 0, second evolution allowed, both form records ordered and route identity unchanged | adventure, team |
| X13 | 160 starting XP, two costs of 9, then gain 20 and lose 9 | 151, 148, 168, 159. No reset of floor on reload. At new form zero, no devolution | route-rewards |
| X14 | Shelter, win, draw, defeat, defeat | First defeat consumes the shield for zero, second charges the quote down to floor. At the boss the shield never grants a star | route-rewards |
| X15 | Boost, data, win worth 77, draw, win | Data unchanged, boss win rounds to 116 in isolated payout test. Draw spends a use, final ordinary award unboosted. Test boss as terminal in integration | route-rewards |
| X16 | Every two-fight fork with neither caps nor effects | Harder rival pays strictly more and has higher mean. Both choices preview actual modified outcomes near the floor | route generator and odds |

## T2 · Branches, state machine and presentation

| ID | Fixture and event | Required observation |
| --- | --- | --- |
| F01 | Every catalog form × region × boss with three fixed seeds | Check 12/16/20 stops and 5/7/9 actual forks, monotone mandatory difficulty, no dead controls, no invalid repeats, known terminal role. Resolve every fallback before charging |
| F02 | Too few favorable encounters or no guardian | Keep the requested region and fill missing fights locally. Display its tier and flag risk for the primary partner on both travel paths. Cancel or Escape preserves the visit. Confirm travels without starting a cooldown or granting loot. |
| F03 | Two tabs confirm same preview or an obsolete option after a form change | Only one winner, one cooldown, no fresh plan for stale choice. Rejected tab refreshes projection |
| F04 | Background at intro, right after shot five, during impact, after result, before reveal and after transition | Same persisted plan and next unseen shot. At most an unconfirmed frame sequence can replay. Exactly one XP receipt and one evolution |
| F05 | Last shot completed, close before finish, retry finish twice and then skip | Single victory, single offer roll and single star. No payout if cursor is incomplete without deliberate skip |
| F06 | First visit after a long absence, an iframe refresh, a dialog and a visibility event | Time cannot activate a new duel. Resume an old pending trial once without overlapping journey and idle frames |
| F07 | Evolution, recruitment and boss success at same stop | Settle outgoing price once, reveal, ask before replacement, then summarize. Declining retains the evolved partner and star |
| F08 | Golden branch, loss, shield, return, pause, activation, cooldown | Same stop on resume, effects persist only during trip, cooldown is original absolute instant, no replacement of active itinerary |
| F09 | Both shooters, source fist and fallback shot, contact and miss frames | Verify facing at launch and contact, one assigned projectile, no flame overlay, miss clears shot, scores match stored hits |
| F10 | Theme change, resize, 200% zoom, keyboard, reduced motion, long strings and a narrow phone | No content trapped behind nav, reading and focus order match, current choice visible, recenter works, no repeated announcements or duplicate music |
| F11 | Trial is armed by last credited PvP point, previous 99% from care. Reverse the source order | One local trial only in the first case. Defeat at 360 leaves 324. Draw allows manual retry. Re-reading never changes result |
| F12 | Reserve receives a winning award that crosses, current principal stays active | Only reserve ledger changes, clock remains suspended. Team can activate reserve. One trial after activation |
| F13 | Last requirement missing, threshold reached via Social, trial won, later win in adventure | Latch successful trial, wait with excess, evolve without another test. Restore preserves the latch |
| F14 | All normal paths impossible vs temporarily impossible | Evaluate all care and win predicates. Show distinct mastery or missing condition. No endless retry, no automatic stat advantage |
| F15 | Two resource effects held, revisit an unconsumed cache, or optional elite unavailable | Two usable distinct options or reject preview. No duplicate shield or boost, no phantom fork count |
| F16 | Decline or return after each choice and in-flight fight | Stable return keeps earnings. In-flight return cannot discard the already rolled outcome. Terminal draw ends without reward |

## T3 · Save, release and compatibility

| ID | Scenario | Required observation |
| --- | --- | --- |
| P01 | Read valid v1 through v4 including low/normal/high, absent level, reserve and old boss aliases | Both slots preserve normalized progress and trainer state. Double migration byte-equivalent for canonical fields. Legacy completed plans keep their participants |
| P02 | Incomplete bar one unit short, archived histories, old final flag and pending v1 trip | Never round incomplete to full, never pay dormant legacy XP. Finish legacy travel under its own rules before converting |
| P03 | Manual file and S3 backup, peer snapshot, restore and undo with two paused trips | Round-trip both itineraries and effect logs. No account IDs, locks or device IDs copied. No implicit upload |
| P04 | Equal to and one byte above each envelope limit, malformed route, unsupported version, wrong owner, illegal effects | Reject before local write except valid boundary. Confirm client and backend agree and keep the last valid backup |
| P05 | Mixed client versions and already prepared or committed trades | Decline incompatible new transfers, renew ambiguous offers, recover old commitments exactly once with the old codec |
| P06 | Logout, delayed online ack, stale receipt after save rotation, interrupted replacement, storage full | No credit to wrong pet, no lost previous snapshot. Aborted write leaves all old records and flags intact |
| P07 | Old tab holds DB open, physical upgrade blocked, cached stale offline bundle, rollback | Show recovery actions, preserve data, reject stale writes. New compatible reader can finish migrated routes |
| P08 | Offline start, network trace during travel, screen redraw, manual backup | No route traffic, remote calculation or added polling. Only requested manual backup uses existing service |
| P09 | Web legacy and route modes beside editor hosts and local read-only data | Existing token thresholds, old battle behavior and archive reads remain unchanged. No browser mutation on read-only sources |

## Implementation slices

1. Establish golden failures in web tests under tests/unit/domain and tests/e2e. Snapshot v1–4 examples and existing pending battles before modifying migration. Lock the three-hit engine with the seeded checks from the plan.
2. Add pure odds, pricing, ledger, goals and branch reducers behind an explicit web policy. Verify X01–X16 with a fake clock and seeded rolls. Cross-host defaults remain unchanged.
3. Build route generation and reducer, then the store adapter. Test F01–F08 and P01–P07 against disposable data, including writer conflicts and database aborts. Do not enable new writers yet.
4. Add compatible protocol readers, server fixtures, web projections and foreground coordinator. Integrate direct reveal first and the PvP-only trial second. Verify F09–F16, both reserve directions, file/peer/cloud and backend round trips.
5. Wire one lake pilot behind the web policy. Test care-only players, meaningful choices and short-screen readability. Validate fallback coverage, all regional slots, prices after rebranching, and time to actual eligible evolution before broad enablement.
6. Verify build artifacts and previous bundle recovery. Publish compatible readers before writers using the existing release flow when implementation is separately authorized. No staged cloud environment is needed for this design.

**Suite map.** Extend web tests/unit/domain/{local-progress,local-models,egg-petting,feeding,hygiene,arena,battle-reward,saved-battle,team,transfer-protocol}.test.ts and social/exchange.test.ts. Extend web tests/e2e/{adventure,evolution-duel,evolution-care,companion-timers,battle-reward,color-attacks,arena,team,world-map,online-recovery,online-traffic,online-pairing,account,music,i18n,mobile-safari}.spec.ts. Keep existing cursor-adventure coverage. Update backend tests/{backups,contracts,social}.test.ts. Add route-specific tests alongside them. Old automatic-duel tests need a legacy fixture or explicit Social source. Keep their visibility and recovery assertions.

**Commands from the workspace root for implementation.** Run npm run check, npm run test --workspace @jcendal/web-digital-pet, affected workspace tests, npm run build and npm run validate for the cross-package changes. Run Playwright locally in Chromium and WebKit and review contact frames, layout and contrast. Keep visual runs out of GitHub Actions. A build or an isolated mock does not substitute for testing the migrated game.
