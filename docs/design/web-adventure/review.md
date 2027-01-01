# Review log · web adventure and XP

## Web precision and area selection

See [combat commands](combat-commands.md#web-adventure-areas). A new web trip carries its selected area in the existing journey record. A missing area is a legacy trip with neither field nor attribute effects, distinct from a new neutral field. Local interrupted-round validation and portable replay both use the saved area. Paused partners retain separate areas. Social matches use the original probabilities.

### Local functional validation · web v6

The region browser check still expected the former village bosses. Updated the assertion to verify Angemon and Angewomon and their Adult and Perfect stages. The six team cases passed on rerun, bringing the selected Chromium coverage to 91 passing cases. Six mobile WebKit checks passed, including a full boss journey, chest placement and a database 13 to 14 upgrade. Monorepo validation and the full route catalog checks passed.

Compared eight deterministic trips across the four areas at 0 and 359 starting XP against uninterrupted runs. At 64 choice points, JSON export, portable validation and resume preserved the selected area and available choice. The final histories, XP, victories and outcomes matched in all eight runs, including four evolutions. This was local validation only. Production backup transport was outside scope. No balance changes.

### Adventure map attribute placement

Rival attributes sit inside the upper left corner of the map tile, outside the name line. The approach animation uses the same content. Verified centered names and separate icon and portrait bounds at 320, 375 and 430 px in Chromium. BurningGreymon fit on one line at 320 and 375 px. Checked the LCD layout at 375 px and confirmed that the unrevealed final tile still shows only the question mark.

### Area picker and precision layout review

The neutral area now uses the Dex wing for Libre instead of the square minus. Only the presentation maps neutral to the free icon. The area grants no precision bonus, including to Free forms. Checked the picker, help, route and duel in Chromium in Color and LCD, including a 320 px viewport in Color.

The departure buttons now use one 44 px row. The attribute icon and name sit together. Only the area matching the active form shows its +2 and target on the right. This preview uses the same field bonus calculation as combat. With Agumon, switching selection to Virus leaves the +2 on Vaccine. Neither Free nor Data displays it. Confirmed in local Chromium. Selection uses the tinted background, inset edge and aria-pressed. A second browser pass caught a low contrast hover state in LCD. The picker now uses its own hover colors. Verified both selections in Chromium at 320, 375 and 430 px, including all four locales at 320 px.

Each comparison row now uses the same three column proportions as the portraits, independent of the label. Chromium measured identical column centers across all five rows at 320 and 375 px in the tested Spanish battles. The interrupted-duel browser case checks this alignment. The help diagram retains its separate arrow column.

## Web boss rotation and route v6

The web map replaces MetalEtemon with Baihumon, LordKnightmon with Xuanwumon, DarknessBagramon with Imperialdramon Paladin Mode, and Lucemon X with Jesmon GX. Jesmon GX also retains its original habitat. Castle bosses stay unchanged. Old stars apply to the same regional slot. Old maps with no roster marker replay the original opponents, even for chest endings. Newly opened chests use pool 4 and already offered rewards keep pools 1–3. Database 14 prevents stale writers and keeps both partners and rollback snapshots intact. Portable files retain the existing envelope.

For new maps, Angemon and Angewomon replace HolyAngemon and Seraphimon in the starting village. The slots are alternatives, not successive fights. Aegisdramon replaces Armagemon at Coela Beach, matching [its encounter alongside MegaSeadramon](https://wikimon.net/Aegisdramon). In the Wasteland, Armagemon replaces Ogudomon alongside [Imperialdramon Paladin Mode](https://wikimon.net/Imperialdramon:_Paladin_Mode). Only the stage 6 Armagemon lives at the beach and only the stage 7 variant lives in the Wasteland, avoiding a visually identical enemy before the boss. Ogudomon stays a resident and can be recruited. The Pyramid keeps [Jesmon GX and Ogudomon X](https://wikimon.net/Digimon_Chronicle_X_chapters).

Balance check with the current duel engine, 42,000 seeded fights per boss and player stage, sampling forms uniformly and using the built-in automatic policy for measurement. No attribute modifiers. Stage 4 player win rates in the village changed from 25.34% and 15.11% to 31.00% and 35.09%. Stage 6 against the second beach boss changed from 50.86% to 50.93%. Stage 7 against the second Wasteland boss changed from 50.09% to 50.15%. These are matchup estimates, not player telemetry or full adventure success rates.

Verified all forms across both slots and ten regions with three seeds. Browser checks cover old terminal adoption, hidden requirements, the Pyramid roster, and the 13 → 14 upgrade. See the [evolution audit](../web-evolution-audit/spec.md).

## Evolution route v5 · variety and regional badges

See [the web evolution audit](../web-evolution-audit/spec.md). Keep active goals unchanged on upgrade. The reader now accepts a paused adventure after Tailmon reaches Mummymon through the new regional victories. Verified that a local badge earned on one transition can qualify the next draw from the same XP award. The earlier unmarked draw excluded the newly unlocked choice until a second action. A wrong origin or a different transition still earns nothing.

## Evolution recovery after reloading the adventure map

- Reproduced a stalled reveal on three WebKit reloads. The save already held the new form and 7 excess XP. The document was visible but lacked window focus, so the reveal never advanced.
- A pending route evolution now uses the existing adventure visibility check. Other reveals still require focus. The cross-tab lock and the saved evolution remain unchanged.
- Verified the return to the next choice with 7 XP in an isolated WebKit session. The regression case keeps focus false through reload. All 50 selected WebKit cases passed.

## Companion screen · web browser saves

- Status and the location button occupy the first row. The second block groups name, stage, attribute and 12 px hygiene and victory indicators. The link opens the current form in the Dex. The egg card triggers the same action as tapping the egg.
- An unfinished target shows the next objective. Once the requirements are met, the same two-line card shows the route and completion status. Its 54 px frame and padding stay in place below the XP meter. The Dex check replaces the chevron on the right, and the card still opens the current form. The decision at full XP replaces that progress area only when the existing route rules call for it.
- The compact and inline versions were discarded. Compared the completed, pending and care cards at four mobile sizes in both themes. The frame, scene and XP bar occupy identical bounds across those three states at each size. Verified that the final layout keeps XP left and percent right in all nine local save states where the meter is present. Captured Color and LCD at 320 × 640, 375 × 728, 390 × 844 and 430 × 932. Checked all 72 layouts for alignment and overflow.
- The pending decision uses the Dex flag. Compared the fusion icon in Companion, Team and Dex in Chromium. All three use the same SVG asset in Color and the same monochrome path in LCD.
- Follow-up checks passed with workspace checks, build and static export, 190 web unit tests and 23 targeted Chromium cases, including offline egg care through the card and the completed route link.

## Integrated route decision · web v4

- The approved design replaces the earlier redirect to Dex and manual choice of an alternative. Keep the decision in the companion progress area or in the bottom map controls. The map shows upcoming tiles without enabling movement during confirmation.
- Verified both choices with local browser saves. A win at 359 XP added 8. Back and reload preserved 360 plus the surplus. Retry left 187 XP and the same path. The random evolution kept 7 XP, resumed after a reload during the reveal, and returned to step 1 of 9 with the remaining rows intact. Compare the permanent rows, since the landing effect temporarily duplicates the previous rival.
- Reviewed the rendered decision and both confirmations at 375 × 728 in Color and 320 × 640 in LCD. Corrected the companion button borders and the upcoming path highlight. Root checks and build passed, along with 190 web unit tests and 21 Chromium cases covering route choices, reveal, play and language selection.

## Regional route v4 · local implementation

[Rule decisions and estimates](../web-evolution-audit/regional-design.md) · [34 pairs](../web-evolution-audit/regional-pilot.csv). The player approved repeatable, confirmed half-bar retries with a free wait when no route is ready and automatic resolution when the marked route is ready. This replaces the earlier one-payment proposal. The full gauge, saved route and eligible alternatives determine whether to ask. No background debit or retry counter. Recheck the team, save and partner before spending. A paused trip records the debit separately from evolution and mastery.

- Rules pass. Matched all 34 pairs against the pilot. Checked 1,049 individual paths, an exact regional star including historical aliases, prior badges, v3 preservation, manual alternatives, three fills, a surplus larger than the next threshold and an invalid fee on restore. The complete adventure catalog passed for both slots, all regions and three seeds.
- Presentation pass. Checked the local web build with seeded saves in Color and LCD at 390 × 796 and 320 × 640. Shortened the badge heading, kept balances visible at confirmation and compacted the objective rows. Seven views across four combinations had no panel overflow in Spanish.
- Integration pass. After a combat, 359 + 8 points gave a choice, cancelling and reloading preserved it, confirming spent 180, and resuming showed step 1 with 187 points. Wait for the persisted detail view, since the confirmation preview already displays 187. Two pages returned `Cannot GET /dex` during concurrent output replacement. With the build complete, all 29 Chromium checks passed across routes, care, legacy duels, team, journey storage and locales.
- Local validation. Root check and build, static web export, 189 web unit tests, 67 backend tests and the full route audit passed. Remaining risk is the length of rare hunts. No production deployment or real account data used.

## Regional access simulation · analysis only

The [simulation report](../web-evolution-audit/regional-simulation.md) distinguishes boss victories, regional clears and breeding badges. Checked real automatic journeys, full XP carry, early-stage branches and hypothetical chest thresholds. Boss frequency and stored progress are unchanged. The suggested alternatives still need a product decision.

## Regional badges and traits · web implementation

The Profile album reads the same visible history as Dex. Confirmed all nine tracked and random transitions, concealment before reveal, archival after switching, v8 round trips and rejection of invalid origins. Existing archives without evidence remain uncredited. The first Chromium review found an oversized medal caused by the arena SVG rule. Scoped its size to 16 × 18 and verified an actual feeding evolution through Profile. In a separate narrow Team review, the longest label clipped in Spanish and Galician. Label visibility now depends on the available width with an accessible text alternative. The [regional study](../web-evolution-audit/regional-and-attributes.md) records the remaining coverage limits.

## Update continuity and breeding badges · earlier review

The [regional study](../web-evolution-audit/regional-and-attributes.md) recommends preserving compatible activity across updates. It identifies the evidence needed for regional badges and the limits of archived histories. No live behavior changed.

## Evolution policy v3 · local integration

Read the [implementation log](../web-evolution-audit/implementation.md) before the earlier reviews. The linked ledger records 1,049 active individual routes and ten exclusive manual fusions. Versioned eligibility now drives XP resolution, Dex, Team, the development map and transfers. Reviewed chest clears with either reward, in-flight legacy offers, held XP and the distinction between an unmet requirement and mastery. Database 12 covers active and rollback targets in both team slots. Confirmed 492 distinct forms through individual paths, 504 including fusions and descendants. Chromium passed all 52 focused scenarios after the static build completed. Running a production rebuild during the suite caused two transient HTTP 404 responses. Run the two steps sequentially. Remaining work concerns playtime and acquisition probability in live play, especially the six bosses without individual parents.

[Resume brief](implementation-brief.md) · [Plan](../../web-adventure-experience-plan.md) · [Screens](screens.md) · [Next implementation steps](acceptance.md)

## Integrated web build · local review on 2026-12-22

This entry supersedes the earlier implementation status below. No deployment.
The local browser now opens IndexedDB v4 and writes version 5 portable saves.
Keep the Lambda reader compatible before publishing the web client. A rollback
must retain the newer reader. A pre-conversion snapshot exists in IndexedDB
and is separate from the user-facing undo for imported saves.

1. Reviewed presentation and time. Primary actions use the color theme's navy
   and cyan edge. Tabs and selected destinations use blue. Secondary actions
   retain outlines. The reveal now centers the opaque sprite bounds. The
   attack and reveal checkpoints belong to the stored encounter. XP labels
   replace the old check prompt and hide unearned forms from Team and History.
2. Followed a lake journey through combat, shelter, choice, pause, restore,
   recruitment, evolution with surplus and boss settlement. A clipped preview
   marker needed layout before scrolling. An obsolete route could survive
   recruitment under the previous owner. Retire that record atomically and
   close panels whose owner or journey revision has changed.
3. Replayed migration and online flows. The test upload endpoint still parsed
   v4 only. Both endpoints now use the same portable reader. Sending the
   history twice exceeded the offer limit for long histories. Keep one
   history and a separately validated XP ledger. A Social threshold trial now
   has a reload and duplicate-credit regression test. Old team and travel
   fixtures needed their original schema or explicit version 5 assertions.

The first Chromium run had 99 passes and 11 failures. All 26 cases in the
affected files passed on rerun. Remaining release considerations include
physical devices, live authenticated storage and longer balance sessions.

### Additional regression findings

- Parallel browser tests shared an HTTP request log and simulated server
  errors. A warm reload appeared to fetch 85 assets. The isolated run fetched
  none. The service-worker suite now has its own preview port and the
  parallel Chromium run passed all 112 cases, including the v3 snapshot.
- The trial reducer supported retry after a draw, but the scene loader could
  roll a new battle on refresh. Only the player's retry action may move from
  retry to queued. Check both partner and revision. A forced draw with a full
  bar survives reload in WebKit. When a normal form needs more wins, report
  the nearest compatible victory threshold using its care mask.
- WebKit exposed a width-dependent overflow in the device code field at 320px.
  The device field uses fixed-width text at 16px with a 44px touch target.
  Both a wide synthetic code and the issued code are checked before transfer.

### Final local checks

- Root validation, including 136 web, 67 backend and 120 animation unit
  tests, and the static export passed. Vite still warns about large chunks.
- Chromium passed all 113 cases. WebKit passed the selected 44 cases with
  mobile emulation. The local visual gallery contains 57 captures.
- A separate simulation completed 2,400 trips and 28,800 stops. It used
  all ten regions, both boss slots, four starting forms (1-016, 3-001,
  4-054, 7-001), seeds 33i + slot for i from 1 to 30, alternating recommended
  and boss routes, random available choices, skipping playback and declining
  recruits. Agumon started at 359 XP, the other forms at zero. There were
  730 form changes and 622 stars. For every fifth seed, serialized and read
  the portable snapshot at each choice (5,760 reads). This tests continuity,
  not player pacing or balance.
- The anonymous public site and the sign-in redirects through Cognito
  reached Google. No account was selected. Authenticated tests used local
  services. Live S3 restoration and physical device testing remain unverified.

## Historical checkpoints

**2026-12-22 · baseline 59a972a · design reviewed three times · production implementation pending.** Existing working changes in frame, theme, options, assets and evolution-duel tests are outside this review's edits. No migration, game feature, release or change to cloud services was performed. Recheck the live diff before starting. The Spanish gallery, study scripts and captures are in the companion design package. This directory retains the decisions, traces to code, samples and three CSV reports.

## Follow-up · automatic migration and evolution presentation

**Supersedes the original status for these two slices only.** [Implemented locally and reviewed](migration-and-reveal.md). Physical database v3 and portable v1–4 now have ordered migration paths. Web evolution hides its target through the charge and draws a new reveal, including reduced motion. The ten 60-frame comparisons used original stand-ins. P2 save conversion, the new routes, XP rules, durable reveal resumption and deployment remain pending.

## Implementation progress

2026-12-22, working tree against 59a972a. The implementation request supersedes the design-only status. The production web app still opens IndexedDB v3, writes v4 transfers and plays legacy adventures. No cloud changes were made. The new transaction body requires a v4 database and an explicit rules 2 owner. Only a disposable browser fixture supplies them.

1. **Baseline.** Added v1–4 unit fixtures, legacy rollover and clipped PvP behavior, and a browser assertion for the abbreviated legacy battle. Repeated the 200,000 seeded combat plans from the study with identical win counts. Seven existing adventure browser cases passed in Chromium. This does not isolate the intermittent restart in the old foreground controller.
2. **Rules.** Added opt-in core odds, rewards and ledger modules and a web policy. Tested passive caps and fractions, care identity, waiting predicates, mastery, retained surplus, retry, the last credited source, the rolling Social cap and multiple evolutions. The pure conversion uses the old scale for both slots, settles old time once and defers busy saves. Activation and Social receipt delivery still require host integration.
3. **Routes and storage.** Exercised the generator with 38,940 recommended inputs and extra explicit boss attempts. Checked adjacent choices, usable effects, incentives, difficulty, slots and fallback destinations. Played a full lake route through a form change. Tested ordered reveal, offer, recruitment, star, pause, skip, retreat and summary transitions. The isolated IndexedDB test raced two tabs, reloaded at shot three, forced a duplicate-key abort and settled once. Six journey and migration browser cases passed in Chromium and six in WebKit. These checks cover saved state, not the new map or visual playback.
4. **Reader work started.** Added parsePortableSave for legacy and v5 validation in the shared web contract and Lambda backup validation. Kept parsePetTransfer and TRANSFER_VERSION legacy-only for existing controllers. Tested two paused journeys, modified payloads, private fields, byte limits and the backend publication path with in-memory storage. The new reader checks the saved itinerary against the generation draws and current catalogue. Freeze or migrate these inputs before any future catalogue or algorithm revision. No v5 upload or save conversion is enabled.

**Verification.** Root check and validate passed, including builds, 134 web and 66 backend unit tests. The build still reports large browser chunks. No browser tests were added to CI.

**Resume at the outstanding storage and integration cases of slices 3–4.** Add separate care records for changes while paused, peer and trade negotiation, main and reserve Social receipts with a persisted trial, and strict local battle and presentation recovery. Implement the whole-save undo and upgrade snapshot, lock handling, rollback and stale-client checks before changing the physical opener. Integrate the foreground owner and the web map only after compatible readers and recovery are verified. Finish the lake pilot, calibration and visual matrix from slices 5–6. Keep writer activation and deployment separate.

### Follow-up · regional difficulty and local opponents

The latest travel decision supersedes the alternate-region recommendation in the three historical passes below. The new route generator keeps the intended destination even for the 198 previously unsupported combinations per seed. It uses the best available local opponents and retains the regional finale when no guardian fits. The current catalogue passed 38,940 recommended previews plus explicit extreme boss checks. No change to the live random encounter odds or writer activation.

The web map now shows tier and primary-partner risk separately. The live game uses the legacy encounter distribution. The route estimator is tested separately and must be selected when the new adventure rules are enabled. See [R1](rules.md) for the adjustable thresholds. Both entry paths check the active partner, allow cancellation and guard the save against a partner change. The computer preference path stays independent.

Reviewed Color and LCD captures at 390 × 844 and 320 × 568. Increased the legibility of difficulty bars, added a legend, folded the warning into the pin and centered the confirmation actions. Root check and validate passed, including 136 web unit tests. One Chromium reload showed unstyled HTML during a concurrent build. With the build complete, all eight map and risk cases passed in Chromium and all eight in WebKit. Physical phones and user calibration remain unverified.

### Follow-up · regional icons

Five visual passes compared flat silhouettes, shaded skulls, a human portrait, curved horns and the final separated teeth with bright eyes. The web map uses the fifth set of original 20 × 20 pixel icons for the ten destinations, legend, current location, selector and regional guide. Use the same silhouettes for LCD. The exclamation mark still indicates personal risk. Boss stars sit outside the traveler's silhouette. The new icons replace the earlier difficulty bars without changing tier, odds, saved state or travel decisions.

### Follow-up · approved atlas and progress view

The approved revision replaces the face pins above with the original blue point, showing a yellow center and brackets for the preview. The traveler's location and preview are independent. Tap a point to preview it, then use the destination button or tap the same point again. The arrows cycle through the atlas. The difficulty artwork appears in the preview, dialog and regional guide. High-risk destinations retain the confirmation before travel.

The counter switches between ordinary points and stars for cleared regions. One or both regional bosses defeated count as one cleared region. The regional list retains habitat navigation, registration totals and both local destinations in the detailed guide. No change to saved state or combat policy is required.

Reviewed Color and LCD with three and ten cleared regions, a genuine battle result after reload, location selection and cancellation, offline visits and the computer preference path. Fixed WebKit focus restoration on Escape by focusing the launcher before opening the native dialog. Root validation passed. The local browser cases stay outside CI.

## Pass 1 · Establish contracts against existing behavior

- Traced XP producers, thresholds, care, transfer scale, combat results, catalog and field data. Identified premature trials on reads, clipped display vs actual XP, failed-trial reset, travel ending on threshold and missing active route in portable state. A visibility restart is a reported symptom. Instrument shot ownership before claiming a single proven root cause.
- Defined the local ledger, one award per outcome and a persisted presentation cursor. Kept the shared three-hit combat rule. Separated confirmed decisions from proposed prices and pacing in [R1–R4](rules.md).
- [First sweep](routes-first.csv) picked nearby mandatory residents greedily. A good early match could leave too few later opponents. 594, 656 and 656 combinations failed for seeds 1, 17 and 93.
- 20 states × two sizes in Chromium Color. The 40 renders exposed a missing background asset. Inspection also found a cropped partner label and ambiguous protection text at 320 px. See the [side-by-side comparison](screens.md).

## Pass 2 · Check ownership and failure boundaries

- Followed the active and reserve partner through switching, Arena, exchange, import, cloud backup, rollback and old clients. A form change can invalidate the saved route owner. A pending reserve trial can prevent the switch needed to resolve it. Store the new form with its route in one transaction, defer reserve presentation, and ship compatible readers first. See [A1–A3](architecture.md) and [P1–P4](compatibility.md).
- Tested eligibility separately from bar completion. Gekomon at three piles and four wins must wait. A fifth win or one cleanup allows different branches. Preserve overflow and the actual source while blocked. Distinguish this case from a terminal partner.
- [Second sweep](routes-second.csv) reserved enough unique residents for later mandatory fights. 458 failures per seed remained. Selecting the nearest guardian could still consume the only suitable resident.
- Reframed the current location, fixed the background, strengthened the LCD pointer and clarified protection. 20 states × two themes × four sizes gave 160 Chromium cases with no automated layout findings. Review still found a misleading default choice and excessive reveal texture.

## Pass 3 · Stress alternatives and recovery

- [Third sweep](routes.csv) filters guardian candidates for enough remaining compulsory opponents. Of 12,980 combinations per seed, 9,005 use the original finale and 3,777 use a recommended guardian. The remaining 198 require a different proposal. Never silently swap a boss or a region. A guardian does not award a star.
- 66 castle cases have no guardian, 64 jungle and 66 pyramid cases have fewer than three eligible residents, and two jungle cases fail the compulsory search. Village of Beginnings supplied a candidate for both slots of all 649 partners in each sample. Revalidate it against the current catalog and unlocked destinations before suggesting a move. Keep Cancel available and the cooldown untouched.
- Equalized alternate actions, simplified the reveal and added eight exceptional states. [28 scenes](screens.md) × Color and LCD × 320 × 568, 390 × 844, 430 × 932 and 1280 × 900. 224 cases in Chromium and 224 in WebKit with no findings in the scripted layout and asset checks. Separately exercised gallery navigation, the linked crossing, LCD, the blocked branch and map centering at 360 and 1280 px in both engines. Corrected initial iframe sizing during that check. These engines do not establish device, translation or production compatibility.
- Root check passed 10 tasks. Web unit suite passed 107 tests. These cover the existing tree. [Acceptance](acceptance.md) lists the separate tests required for implementation.

## Reproducing and interpreting the route study

Run `node routes.cjs` in the extracted design package beside `datos.js` and `modelo.js`. It regenerates the final report with the embedded historical catalog. Earlier CSVs are archived runs. Use the actual field tier instead of a positional tier array in production. Each row aggregates one region for one seed. Counts are per form and slot, not unique users or estimates of traffic. Each pass examined 38,940 inputs.

1. Compute exact odds for 649 hatched forms × ten regions × two boss slots. Remove self and both boss IDs. Exclude ordinary matches below .20. For a boss below .20 prefer a guardian nearest .38 leaving at least 3, 4 or 5 other opponents at equal or better odds for the player, according to tier. Remove the guardian. Enforce the finale floor. Reject pools under three.
2. Fill compulsory positions first. Sort unused candidates at or below previous player odds from easiest to hardest. With k positions remaining, exclude the last k − 1 candidates from the current draw. Rank the rest by target distance then ID. Choose among the first three with the seeded generator. Reserve an optional elite at least one percentage point harder than the last compulsory fight if possible.
3. At each rival fork avoid adjacent fixed species. Prefer unused matches. Count a two-rival fork only if it meets the gap and both payout checks in R1. Otherwise budget the data alternative. A missing elite budgets a resource fork. These are structural checks. They do not enumerate all possible sequences of resources, substitutes, recruitments and changing forms.
4. Production must separately validate each explicitly selected boss, legal resource choices along every path, and the absence of consecutive repeats. The sweep measures one recommended itinerary per input. It cannot certify all opt-in extreme bosses, a final price curve or every random seed.

## Handoff

Start with characterization and a disposable lake fixture, then implement the pure reducers. Keep writers disabled until migration, concurrent tabs, storage failure and rollback checks pass. Before rollout recalibrate actual time to **eligible evolution** with the revised shield, multiplier, carry and changing opponents. Measure care-only play and unavailable-region explanations. Check all four languages on small screens and actual mobile devices. No requested gameplay change is marked shipped by this review.

## Browser audit · 2026-12-22

### Pass 1 · Reproduction

The audit compares the working tree above 59a972a with the latest atlas decisions. The live browser still uses the original adventure and XP rules. The isolated journey store and the rules 2 tests cannot establish playable route coverage.

- QA01 · The visual tour captured Team as Dex, then retried a hidden frame on the Filters step. Reproduced on Chromium at 390 × 844. Team correctly opens first. The tour needs to select Dex explicitly and handle high-risk travel confirmations before checking scenery.
- QA02 · At 390 × 844 the device pairing input clips the example after its third group. Check the actual formatted code, the surrounding controls and the 320 px layout before fixing.
- QA03 · Open Map → Regions → Digital City, select Factorial Town and trigger a save notification. The guide resets to Digital City and scrolls to the top without a travel command. The new button could send the player to the wrong destination. Reproduced in es, gl, ko and en.
- QA04 · Map → Team → browser Back restores Partner. The map entered the history stack as the home page and briefly notified the companion frame that it was active.
- QA05 · The Social activity label hides the count at 320 px in Spanish and 360 px in Galician. A full friend code overflows by 81 px at 320 px. The pairing input overflows by 103 px. The last digits are visible while the beginning scrolls away.
- QA06 · The add and invite prompts require simultaneous presence despite queued mail. Gift and delivery details imply synchronous delivery. Spanish and Galician habitat labels mix English boss terminology with localized risk warnings.
- QA07 · The first 106-case Chromium run ended with 100 passes and six failures. Alongside QA01, the Dex filter, Team order, Spanish More and English Social navigation checks use outdated paths or labels. The battle receipt fixture calls a restore now forbidden during pending playback. Keep the guard, assert the refusal and exercise a conflicting legacy record separately.
- QA08 · The live battle result formats the full theoretical award even when the remaining gauge is smaller. The baseline already reproduces 98% → 100% as a nominal 20% win. Display the credited fraction for the selected fighter and preserve the original flat reward for pre-awarded legacy records. Keep progression and storage formats unchanged.
- QA09 · During the 12-second friend lookup, the user can edit the code or leave Social. Only the child section was checked, so the old lookup could still send the original invitation when the parent view was hidden. Invalidate the lookup on input or exit and check the destination before sending.

### Pass 2 · Fixes and targeted checks

The updated Chromium subset passed 33 cases, including all six failing specs, a new map history case and the 96-image tour. In five viewport and locale combinations the destination now stays on Factorial Town, Back restores Map and the formatted codes and activity count fit. Checked the saved-duel intro, contact, result, offer and reveal frames. The browser test for returning after 12 hours completed a single duel after a save refresh.

- QA10 · The static build with no online endpoint shows empty copy controls and an indefinite connection in device pairing and code combat. The socket cannot start in this configuration. Keep existing account actions for a configured service and show the actual unavailable state in the static build.
- QA11 · The guide refresh still replaces focused controls even if the data is identical. Preserve interaction on refresh, including focus when possible. The visual tour also captures the same viewport twice for Options and Backups.
- QA12 · Cross-theme review of the ten guides found truncated destination names in LCD (e.g. Ancient Dino Region and Upside-Down Pyramid). Wrapping was restricted to Color.
- Validation note · Running a separate production build while Playwright served dist/client briefly removed service-worker.js. The server exited with ENOENT. Discard that interrupted run and execute the full suite after building.
- QA13 · Reproduced a lost confirmation with a weak primary. Choose Dark Terminal, leave the warning open, deliver a save update and confirm. The preview still shows the castle, the saved location remains Dragon Eye Lake and no error appears. The busy flag prevented the first probe from waiting on the refresh, so the second probe read the selected location after the dialog closed. Save notifications increment the same revision used to reject stale navigation.
- QA14 · During regression testing the new missing-service status overwrote the result after resuming an agreed duel without the socket. Reproduced in battle.spec.ts. The unavailable message must be an initial state only. The outcome remains authoritative.
- QA15 · The boss-star check reloads directly on Map, previously assumed to reopen Partner. Verify that #map restores the saved region, then explicitly switch to Partner for the gauge assertion. Check that the progress toggle and single victory still survive navigation.
- QA16 · WebKit exposed a second hidden-frame assumption in the regional risk fixture. Loading /#map does not require the hidden Partner frame to paint. Wait on the map readiness and the persisted primary's expected cleared count instead.

### Pass 3 · Regression results and remaining scope

| Findings | Resolution and evidence |
| --- | --- |
| QA01, QA07, QA15, QA16 | The tour selects each active panel and accepts the risk dialog when present. The test for an old battle first checks that a current restore is refused and only then constructs a conflicting legacy fixture. The boss and regional tests check the visible route on reload. |
| QA02, QA05, QA12 | Formatted codes wrap their actions when needed. Tabs reserve room for the activity count. Both themes wrap location labels. The tour checks both choices in every regional guide for clipping. |
| QA03, QA04, QA11 | Map has a history entry at /#map. The regional preview, focus, scroll and expanded residents survive a normal save refresh. Changing the visit or source discards the preview. The map test exercises Back and Forward without committing travel. |
| QA06, QA09 | The four locales describe asynchronous friend requests and gifts. Spanish and Galician use consistent boss names. Changing the input or leaving the view cancels the outstanding lookup. The regression checks that no old invitation reaches the outbox. |
| QA08, QA14 | Battle completion reports the actual credited gauge fraction of the selected fighter. The 39.2M → 40M case yields 2%. An already rewarded legacy record keeps its historical flat prize. An unavailable socket cannot replace the restored result text. |
| QA10 | Offline-only builds identify unavailable features, disable unavailable inputs and prevent copying an empty code. A configured signed-out game keeps its login path. |
| QA13 | Save notifications during travel are coalesced until confirmation or cancellation. The transaction still verifies the original partner and form. Repeating the castle case now saves Dark Terminal. Both guide and atlas paths were exercised. |

The focused 19-case regression set passed in Chromium and WebKit. It covers both themes, reduced motion, reveal timing, a twelve-hour absence, playback recovery, partial XP, two-tab isolated journey recovery, WebSocket reconnect, signed-out traffic, pairing, friend lookup, offline region travel and navigation. Additional disposable browser sessions checked Spanish at 320 × 568 and 390 × 844, Galician at 360 × 720, Korean at 320 × 568 and English at 1280 × 900. With Color enabled at 320 × 568, both engines retained two piles and 10% after one cleaning, one feeding and a reload. The visual tour captured 96 states, including all 20 destinations and 10 regional guides in both themes. The local review gallery also contains before and after comparisons.

Production credentials, Google OAuth, deployed AWS services, real devices and physical network loss are outside this local audit. Browser tests use isolated storage and local backend adapters. The inactive rules 2 route UI, new XP policy and v5 writer are not validated as a live playthrough. Retain the implementation boundary above. Web bundles still trigger Vite's size warning. Run the static export after the build and before browser tests, never concurrently with their preview server.

Final verification · All 108 Playwright cases passed in Chromium, including the visual tour. The 19 targeted WebKit cases passed. Root validation and the static export passed. The local gallery loaded all 142 images at 360 and 1080 px.

## 2026-12-22 · Migration audit of the local working tree

The local implementation has advanced since the earlier v3 notes. The checked-in database opener at 59a972a requests version 2. The working tree requests version 4. Neither observation establishes the production version. Release numbers do not select migrations.

- IndexedDB applies contiguous steps in one version change transaction. Step 2 → 3 assigns clocks and preserves a preimage when needed. Step 3 → 4 fences old clients. Gameplay conversion to rules 2 runs separately on a safe read, after pending legacy commitments resolve. A failed gameplay write can leave a v4 database with a legacy save, so retry must inspect the save itself.
- Files, device transfers and cloud restores share the portable reader. Versions 1–4 use the legacy chain through v4. Format 5 has a separate decoder. Accepting a legacy file does not run a standalone 4 → 5 script or update an S3 object in place. The first pre-conversion snapshot is local and separate from undo.
- All 136 web unit tests passed. The six migration cases and one journey storage case passed in both Chromium and WebKit. Additional isolated local probes with a stage 3 owner at 20,000,000 of 40,000,000 preserved 180 of 360 from database versions 1 and 2. Two concurrent openers converged on one converted owner. A simulated exception on the converted owner write left the old owner and no partial conversion snapshot. This does not simulate physical disk exhaustion.

### Open findings before rollout

In isolated browser profiles, create a v4 database with a pet store and a legacy-shaped current owner at node 3-001, current timestamps and one valid event. Apply one mutation per run and open the game. Both browser engines reproduced the following results.

| Mutation | Observed persisted result | Required regression |
| --- | --- | --- |
| Add rules 3 and an unknown progress field to the owner or its legacy reserve | Converted to rules 2 and dropped the unknown field from the active record | Reject unknown rule versions before treating either slot as legacy. Preserve all records and explain that a newer client is required. |
| Remove the owner's gauge | Wrote a legacy gauge of 40,000,000 | Reject incomplete local data without advancing time, triggering evolution or writing a replacement. |
| Set the owner's gauge to −6,000,000 | Wrote −54 on the new scale | Validate input and converted output inside the transaction. Preserve the original and support recovery. |

These are synthetic malformed or future records, distinct from a newer IndexedDB version, which the opener already rejects. Add durable regression tests for these cases, both slots, retry after abort and unknown rules in previous saves. Validate a full local round trip before committing, without imposing portable size limits on local saves. Test recovery from the preserved snapshot and keep readers compatible with the highest deployed version. This pass audited the implementation only. It did not change runtime behavior or access production data.

References include [IndexedDB transaction abort](https://www.w3.org/TR/IndexedDB-3/#abort-transaction), [MongoDB schema versioning](https://www.mongodb.com/docs/manual/data-modeling/design-patterns/data-versioning/schema-versioning/) and [migrate-mongo pending scripts](https://github.com/seppevs/migrate-mongo).

## 2026-12-22 · Migration implementation and follow-up

The [revised contract](save-migrations.md) supersedes the earlier physical v3 status. The explicit registries remain. They now validate the first supported revision even if the caller starts later. No new version, applied-script log, filename ordering, external dependency or automatic historical snapshot replacement was introduced.

- The physical upgrade validates existing owners before clock conversion. A shared local reader checks both slots before use by gameplay, social effects or undo. Legacy file parsing rejects incompatible unit markers before projection. Future rules and malformed gauge probes above now fail without advancing the affected save.
- The XP write preserves the original owner, legacy timer, previous owner and both adventure records in the first local preimage. Conversion checks both ledgers and reads the new owner back inside its transaction. A simulated write failure and a deliberately mismatched write both rolled back, including the clock and snapshot. A subsequent read completed once. Checks include two tabs, incompatible undo, deferred trade, long histories and old files 1–4 through export to 5 and undo. Replacement before the first gameplay read now attaches the old timer to the outgoing save.
- WebKit's local upload test intermittently submitted a multipart body with an empty file instead of the declared 542 bytes. The local backend rejected the checksum with HTTP 409. This recurred once in 12 isolated runs. The client now materializes the browser-encoded multipart body with its matching boundary before sending it. The failure did not recur in 20 isolated repeats. Backend integrity checks are unchanged.

Validation uses disposable profiles, generated saves and local service adapters. Injected exceptions exercise transaction handling, not real disk exhaustion or power loss. A failed migration can retry. An already damaged save remains untouched for a compatible reader or deliberate repair. Do not silently restore a potentially unrelated snapshot. Before release confirm that the deployed readers support format 5 and use a rollback build compatible with database 4.

Final local checks passed. Root validation included 140 web and 67 backend unit tests. Static export succeeded. The same 38 integration cases passed in Chromium and WebKit, including 18 migration cases in each engine.

## 2026-12-22 · Post-release route usability

### Pass 1 · Reproduction on the v0.19.0 code

Played two deterministic lake trips through the finale in disposable Chromium profiles.
At 390 × 844 the viewport jumped from 459 to 382 px after the second result.
The counter skipped from 4 to 6 because it counted a hidden view. Both fork
tiles collapsed into a single centered portrait, and crossed lines implied paths
that did not represent the previous choice. At 320 × 568 the top of the supply
row was clipped. The pause label disappeared on hover. Odds and XP wrapped
mid-value and zero-cost losses looked the same as protection. The result and
summary required repeated confirmation even when nothing else happened.

### Pass 2 · Route and reward panel

Use the receipt count over playable stops, excluding start and view markers.
The marker occupies the selected lane. Reconstruct previous supply pairs from
consumed effects and use the domain quote for the current choice. An ordinary
result now advances through the existing acknowledgment command automatically.
Show its signed XP alongside the next choice, offer or summary. A result with
a pending reveal still requires confirmation. No changes to the save schema,
combat rules, boss requirements or XP pricing.

### Pass 3 · Motion and regression

Checked the transition at 0, 60, 130, 220, 340 and 420 ms. Keep the destination
visible until arrival, clamp camera travel at both ends and prevent taps on
moving choices. The two 320 × 568 lake snapshots now keep the player and both
active options visible. A 15-stop guardian trip kept a 151 px viewport during
all decisions at that size. The random lake run went from 68 to 90 XP with
three wins and four losses, including a shielded defeat. Reviewed color and
LCD, plus pause, reload, retreat, evolution, carry and boss reward. Root check
and build, 140 web unit tests and 10 Chromium integration tests passed. Repeated
both route tests on Chromium and WebKit after the final movement adjustments.
The runs used disposable profiles, including controlled rolls and skipped
animations for branch coverage. No production deployment.

### Combat exploration · proposal only

Examined [visible enemy intent](https://subsetgames.com/itb.html),
[patterns](https://game.capcom.com/manual/MHST_Multi/en/steam/page/6/2) and
[timed guards](https://www.nintendo.com/en-ca/whatsnew/pack-a-papery-punch-with-these-tips/).
A one-shot accuracy modifier is too similar to its defensive equivalent.
With the current 3 hits, 24 shots, both opening orders and 5–95% clamps,
enumerating the same live hit states as combatOdds with a 25 percentage point
bonus on the first player shot or penalty on the first rival shot gives these
win probabilities for Agumon.

| Rival | Current | Attack | Guard |
| --- | ---: | ---: | ---: |
| Hiyarimon | 79.48% | 83.84% | 85.04% |
| Betamon | 52.41% | 59.25% | 59.34% |
| MegaSeadramon | 26.65% | 33.15% | 32.69% |

Instead, prototype one optional command against elites and bosses. Show intent
before the exchange. Attack attempts an early interrupt, while guarding absorbs
one hit but forfeits the counterattack. Keep automatic resolution as the
default. Test whether either option dominates across score states before using
it. A real decision needs a persisted decision point before rolling the rest
of the fight, explicit auto odds, skip/resume parity and separate balance
checks. Existing precomputed encounters and other game modes must keep their
original results.

### Three actions · offline balance study only

The user proposed stacking accuracy from guarding until the next attack and a
less accurate, guard-piercing shot. The following limits are experimental.
Local Bun study against cad187b used the catalog, hitProbability, combatOdds
and planCombat. The normal-only control matched outcome and shot count for
all 10,000 validation draws. Two orders are hidden until both are chosen.
The original random opener resolves first each round. Stop on three hits or
24 attacks, counting blocked attacks. One guard stops a normal shot, and
any attack spends all accumulated precision, even on a miss.

- With unlimited guards, opposite phases of guard/normal stalled in every
  test case at the 24-round safety cutoff. Two guards per fighter per duel
  reduced this to 0.41% draws. After both are spent, guard is unavailable.
- Calibration seed 174373, validation seed 811559. Each sample has 10,000
  pair draws, 40% same stage, 40% adjacent, 20% further apart. Swap roles
  and reuse rolls. Both samples cover all 649 eligible forms. Opponent
  guard/heavy rates in percent are 10/15, 40/20, 25/10, 15/5, 35/10,
  20/15, 30/15 and 20/10. Unavailable guards resolve as normal attacks.
- Of 56 settings, two guards at +8 percentage points each, capped at 95%
  before multiplying heavy accuracy by 0.8 (5% minimum), gave the smallest
  spread across six simple strategies. The 20,000 validation duels averaged
  6.04 rounds versus 4.16 paired exchanges for normal-only. Draws rose from
  0.11% to 0.22%. The 90th percentile was nine rounds.
- Always normal, always heavy and alternating guard/normal won 49.99%,
  50.02% and 49.88% against the mixed pool. Heavy until the rival uses both
  guards, then normal, won 52.37% against that pool but just 37.54% against
  normal. No proof of optimality or measured human preferences.

No runtime changes. Before implementation, playtest duration and opponent
readability, particularly at early stages. Recalculate route odds, risk and
XP for an explicit auto policy and design deterministic resume/skip support.

### Three commands · high-fidelity review

The user approved two guards per fighter per encounter. [Decision and design](combat-commands.md) now take precedence over the earlier single-intervention study.

1. Reused the current partner shell, actual species frames, locations, font and palettes. The exhausted control was hard to read at 320 px and initiative was missing.
2. Added an explicit initiative label, retained zero with a dashed outline, expanded Auto's touch area and kept the control row fixed. Independent first-round fixtures originally showed inconsistent initiative.
3. Used controlled rolls to replay two real guard inputs from the same opening state, verified the displayed 53/61/69 and 42/49/55 progressions, and captured separate piercing, tied and win fixtures. The isolated Spanish prototype passed Chromium and WebKit checks in both palettes at four mobile sizes. Checked double guard, exhaustion, blocked and missed boosted shots, heavy penetration, initiative, the 24th attack draw and stopping Auto. The screenshots are design evidence only. Production odds, migrations, gameplay pacing, translations and save/resume remain implementation gates.

### Web-only refinement · hidden accuracy

Replaced the earlier numeric HUD examples with compact icon-and-name commands. The two shields by each fighter remain visible. Attack percentages, pending bonus and duplicate guard counts stay out of the action row. The same guard sequence still yields the tested normal and heavy accuracy internally. Verified the isolated prototype in Chromium and WebKit at four mobile sizes in Color and LCD. Cursor and OpenCode have no runtime changes in this diff. Their suites passed 133 and 322 tests respectively.

### Animation study · native pixel scale

Inspected the two live renderers at cad187b. Of 649 eligible forms, Color resolves 60 assigned forms and 589 generic, while LCD resolves 526 assigned forms and 123 generic. The offline prototype used the renderers to export a fixed-width sample atlas for local playback. This atlas is design tooling only. Production should reuse the existing presentation inputs.

The prototype compared 334 distinct directed projectile sequences across the two themes, 24 frames and both hit and miss branches (16,032 cases). Checks covered shared shot frame identity, guard outcomes and zero overdraw of the heavy projectile by the foreground effects on the guarded branch. Reviewed individual fist, arrow, bubble and generic examples. The sample defender is Agumon or MegaSeadramon. It does not validate every pairing or live frame cadence. The LCD renderer returned empty attack poses for Minomon and Megadramon. Resolve or supply missing source poses separately before rollout.

### Command combat implementation · web journeys

1. **Rules and continuity.** New routes use policy 1 with two guards, three scoring hits and a maximum of 24 attempted attacks. Compared the exact Auto price model against 30,000 seeded duels across three stat pairs. The route audit covers all 12,980 form, region and slot combinations with three route seeds. Extreme local fallbacks changed from 198 to 192. Agumon crosses the Digital City warning threshold. Legacy planners and their checkpoint tests remain in place.
2. **Presentation.** Reused the existing attack, impact, banner, boss and outcome sequences. Separate SVG pixels follow the active renderer. Browser captures at 320 px exposed a crowded impact caption. Compact screens now reclaim the disabled location row. LCD attacks can have up to three empty leading columns. Adjusted guard contact and verified all 649 eligible forms in both directions and palettes against Agumon. Empty LCD cells use an available pose of the same form. Minomon lacks an LCD sheet and uses a monochrome conversion of its own color poses in these battles only.
3. **Storage and verification.** IndexedDB v5 fences old writers. The v4 migration retains pending plans in active and rollback slots. Tests cover a paused legacy JSON route, new route history, duplicate submissions, skip, two tabs, a reload during a heavy, Auto interruption, evolution and a final star. The focused Chromium run passed 29 cases, and the seven new duel cases also passed in WebKit. All four locales and four mobile viewport sizes are represented. Full npm validation passed. These checks use local browser engines and synthetic saves, without a production deployment or physical-device performance measurement.

## Adventure lives · post-release audit of web 0.20.0

1. **Presentation.** Captured the compiled web UI in Chromium and prototyped lives on the location line. The first pass duplicated hearts at the end and inherited disabled styling in combat. Moved the indicator out of the faded presentation in the design and kept guard shields separate.
2. **Mobile review.** Rechecked Color at 390 × 844 and LCD at 320 × 568. Shortened the cooldown line, restored the enabled shelter at one life, and matched the full shelter tile to its disabled action. See the [prototype boards](adventure-lives.md).
3. **Runtime evidence.** With no prototype changes, reproduced two defeats and a persisted third choice, then a shelter and another defeat in Chromium. Repeated with different XP and Skip. F16 expressly expects ordinary defeat to advance. No gameplay or save changes were made. Next work would require a versioned settlement contract, compatibility tests and an explicit end reason. Boss retries and XP treatment are proposals.

## Adventure lives · local implementation

1. **Settlement and replay.** Shared the defeat decision between web play and portable import. Each rematch has a distinct identifier and leaves the map counter in place. Tested both XP floors, two boss retries through backup restoration, capacity enforcement and old interactive shield saves.
2. **Presentation.** Inspected Chromium captures at 390 × 844 in Color and 320 × 568 in LCD. Repeated the original manual sequence with Agumon at 160 XP. The first loss kept 160 XP and spent the heart. The second stopped the route at 1 / 9 with 156 XP. Reload preserved the terminal result and returning preserved the cooldown. [Updated zero-XP run](../../../assets/design/web-adventure/hearts-implemented.png).
3. **Storage and regressions.** Updated migration fixtures to separate v5 preflight rejection from v6 undo and retry tests. The 33 Chromium cases for duels, routes and migration passed, as did eight focused WebKit cases. After sharing the settlement predicate, reran five Chromium cases including concurrent writes and an aborted life debit. Full npm validation passed with 147 web unit tests. No production writes, physical device checks or live S3 transfers.

The zero-life choice keeps its normal heading and empty hearts. Removed the warning in all four languages and verified the zero-XP sequence in Chromium.

## Evolution routes and Dex study · web 0.20.1

1. **Catalog.** Compared the importer, canonical graph, XP settlement and live Dex markup. Reproduced redundant Mammon alternatives. Audited all 1,281 distinct non-egg normal pairs, including 701 with care-dependent availability.
2. **Pacing.** Compared 31,080 baseline progressions with 7,500 targeted sensitivity runs. Count-based gates saturate. Distinct regional objectives and explicit tracking warrant a pilot. Keep stars separate from guardian victories.
3. **Presentation.** Compared a grid, duplicate summary and compact list on the built app. Refined the list using the live font, frame, sprites and themes. Checked ten Dex states in Chromium at 390 × 844 Color and LCD, 360 × 740 Color and 320 × 568 LCD. No horizontal overflow or buttons under 44 px in the proposed Dex. Short screens scroll. [Study, examples and rollout gates](evolution-guide.md). No gameplay, save, host or deployment changes. Assignment of the full route set and user playtesting are pending.

## Dex design follow-up · two reviews

Compared the study with Team and History, then checked short-screen access and transitions. [Comparison and proposed behavior](evolution-guide.md#two-additional-design-reviews). Rendered 13 Spanish prototype states inside the local interface at 390 × 844 Color and LCD, 360 × 740 Color and 320 × 568 LCD. In the separate interactive prototype, checked ten views in Chromium and WebKit at both 390 Color and 320 LCD, including control height, horizontal overflow and footer visibility. Exercised tracking, switching, dropping a goal, region selection, search, cancellation and hidden results. Long lists still scroll. Simulated fixtures only. No gameplay or save changes.

## Evolution routes · web implementation after the two design reviews

1. **Rules and balance.** Compared route selection and XP settlement across 470 origins and 1,281 canonical normal pairs. Every evolving form keeps at least one natural result. The [implemented policy](evolution-guide.md#implemented-web-policy) lists the 71 conditional ordinary pairs and one deliberate regional unlock. Tests cover retained surplus, accepted care, a social trial, a protected defeat, finale retries after restore, shared stars and goal changes. Real player pacing remains unmeasured.
2. **Storage and compatibility.** Verified the version 7 writer fence, previous forms, recovery slots and portable data through v6. The backup service accepts a tracked result and rejects a target from the wrong form. Corrected order-sensitive offer matching on JSON round trips. Replacing a save invalidates an open choice. Preserved the warning after a refresh. Deploy the shared backup reader before the web client. Pairing requires an updated peer.
3. **Interface.** Compared the actual web build with the approved second revision in Color and LCD with local sample data. Checked small-screen controls down to 320 × 568, four languages, the index, concealed results, switching, confirmation and map preview. Corrected legacy CSS, stale manual refresh and WebKit message delivery. Confirmed the real active region remains unchanged after preview. [Web captures](evolution-guide.md#implemented-web-policy) use sample histories.

Validation passed with npm run validate and the web static build. Earlier browser runs covered adventure completion, team, translations, offline navigation and the map. A rebuild and live file edits interfered with two local browser tests. Retested after the build finished, including the stale-save warning fix. Final focused runs passed 36 Chromium cases and 13 WebKit cases. No production rollout or live AWS exercise.

## Companion switch and web Social duels

1. Traced intermittent portrait drift to an LCD view box overwriting cached Color coordinates on model refresh. The sidebar retains the LCD box separately. Color centers the painted frame independently of layout. Checked the visible artwork against the button center after switching and refreshing in both themes.
2. Replaced automatic peer battle planning with the [three commands](combat-commands.md#web-social-duels) for friends and codes. Tested changed reveals, reversed and duplicate messages, double guard, exhaustion, heavy attacks, invalid saved transcripts, restored outcomes and a single reward to the selected fighter. An initial browser run exposed stale friend actions after retreat and a close message lost on reload. Refresh after releasing the reservation and bound the wait even without the last frame.
3. Local validation passed with npm run validate and the static export. Focused runs passed eight Chromium and three WebKit cases with the local HTTP and socket adapters. Compared both perspectives at 320 CSS pixels. The disconnection case advances the browser clock past the turn deadline and checks that neither browser retains a lock, receipt or pending result. No production deployment or live AWS test.

### Web account and live duel review

- The two players now see the same matchup from their own perspective. The 20-second decision clock starts after animation and submits a normal attack on expiry. A channel failure has its own cutoff and still releases the fighter. The browser must be running to send a command.
- Gifts use the server receipt immediately. A confirmed gift can wait for collection across days without showing a retry action. A second unclaimed gift from the same friend is blocked during the relationship write. Older receipts remain individually collectible.
- Reviewed a Chrome recording of the local static export with live anonymous AWS session checks. Opening Options after reconnecting exposed stale offline feedback. Fixed and repeated the recording in LCD and Color. With 5.3 s of network latency, login stopped before reaching Google. Increased the navigation limit to 30 seconds and observed the Google account page origin on the second attempt.
- Local build only. The deployed client was examined separately below.

### Live production observations with two signed-in Chrome windows

The deployed client used automatic battles. The checks used game controls and the macOS accessibility tree. No video or credentials were collected. These observations do not validate the unreleased interactive protocol.

- Accepted one invitation. Both players became friends. The inviter retained the submitted friend code and an expanded form. The local client now clears the matching code on a successful submission.
- Hatched two eggs using the petting action. Arena enabled challenging an egg and showed a ready heading even when the local fighter could not fight. The local interface checks both stages and uses a neutral heading when unavailable.
- Navigated the recipient away from the game and sent one gift. The sender saw both a disabled sent button and an active retry action. The recipient returned and claimed one ration without a retry. Both pending counts returned to zero. The local client excludes acknowledged outgoing gifts from pending actions.
- Before sending a challenge both fighters were identified. Afterwards the sender saw only the title and close button, while the recipient had text and two actions without fighter cards. The local dialog shares the matchup renderer and shows progress until presentation starts.
- Leaving during a pending challenge left a stale dialog on the sender. Returning with Back restored an empty dialog on the recipient. Both recovered after closing. Local cleanup now closes the dialog on reset, invalidates stale presence on social navigation and distinguishes repeated S3 writes with equal content. A pending outgoing friend challenge allows five seconds for a transient offline indication to clear. A missed presence notification still falls back to the invitation timeout.
- One completed battle awarded 10 XP. Left the game during playback of another accepted battle. On return, the same winner finished with 20 XP total and a ration still available. Reloading both tabs kept those totals. Recheck with the interactive release, including idle attacks, withdrawal, duplicate gifts across midnight and network loss during command exchange.

## Web journey review · linked roads, chests and last hearts

Working tree based on `7a435c9`. Earlier changes for other web features were already present. This review covers local builds only.

1. **Generation and settlement.** Changing the preview selected another itinerary, and one heart was spent as an extra retry. Moved generation to Start. A roll below .15 selects a regional boss with priority for missing stars. Otherwise a chest gives one fifth of the current stage goal. Losing the last heart opens the summary even when XP cannot decrease. Existing boss and evolution credit rules stay in place.
2. **Reachability and saves.** A fork previously led to either cache. The displayed destinations, commands and restored history now share lane resolution. Preserve the announced substitute when starting the fork at full health and losing a heart. IndexedDB 8 fences older writers. Historical itineraries and charges remain readable. The catalog audit covered both slots and three seeds across all regions and eligible forms. Portable save checks reject lane changes and validate restored lives.
3. **Browser and regression.** Found and fixed clipped loss costs at 320 px. Show the next destination on each branch button when the map above is cropped. Reviewed local Chromium captures at 320 × 568 LCD and 390 × 844 color using deterministic chest runs and skipped combat playback. Checked victory, shelter, reward and totals. Final results include 37 Chromium cases and three targeted WebKit cases, including a boss victory and the first terminal loss. The repository validation, static build and full route audit passed.

Release the compatible backup reader before the web build. Measure the time to earned stars and multi-region evolution goals after release. The rarer boss roll changes their expected pace.

## Departure map review

1. The separate departure card hid the path and listed finale probabilities. The preview now uses the same scrollable route as play. Reopening the same draft in the current view reuses its selection. Only Start persists it.
2. The header and the last tile both disclosed the destination. Render a square question mark with a neutral accessible name until the last decision. Early retreat, pause and reload during an active trip preserve concealment.
3. Reviewed the opening, scrolled destination and chest reveal in Chromium at 390 × 844 Color and 320 × 568 LCD. Both route browser scenarios passed, including a complete boss journey. Separate deterministic runs reached and collected the chest in both themes.

## Fork cards

Removed the duplicate destination row and its spacing overrides from both themes. The map shows the next supply and the accessible name retains it. Inspected the live fork at 390 × 844 and 320 × 568. The Chromium route check verifies the map labels separately from the card text.

## Opponent balance · combat 3

1. **Baseline and tuning.** Earlier fixed Auto rates (25% defense and 19% heavy when available) made guaranteed breaks too rewarding. Retained the requested guaranteed hit, two guards, +8 aim, three hits to win and 24 attempts. An initial smart opponent overreacted after a heavy. Alternating heavy and guard won 62.66% against the defensive variant on the 20,000-duel calibration set. After adjusting guard and counter probabilities this fell to 50.05% on the same sample. A separate check with the new tactics and legacy piercing reduced always-heavy wins from 47.45% to 42.20% in that calibration set.
2. **Independent simulation.** Run `npm run balance:duels --workspace @jcendal/web-digital-pet` outside CI. Seed 704291 draws 50,000 pairs with equal, adjacent or more distant stages in a 40/40/20 split. Swap sides and reuse the same encounter seed. Each of 11 player strategies plays those 100,000 matches against nine forced profiles, the actual assignment and the legacy policy, totaling 12,100,000 duels. All 649 playable forms appear. Each profile comparison holds the same matchups fixed. These are synthetic player strategies, not estimates of human win rates.

| Opponent | Normal only | Heavy only | Alternate heavy and normal while guards remain | Auto |
| --- | ---: | ---: | ---: | ---: |
| legacy | 51.01% | 52.08% | 53.00% | 50.02% |
| catalog | 50.25% | 47.91% | 51.95% | 49.92% |
| simple · offensive | 53.16% | 48.99% | 50.87% | 49.94% |
| simple · balanced | 50.79% | 55.68% | 53.81% | 49.98% |
| simple · defensive | 49.35% | 63.06% | 57.81% | 50.21% |
| normal · offensive | 51.52% | 44.91% | 47.79% | 49.70% |
| normal · balanced | 50.11% | 50.06% | 50.14% | 49.80% |
| normal · defensive | 49.11% | 55.74% | 53.12% | 49.98% |
| smart · offensive | 51.77% | 42.47% | 49.87% | 49.71% |
| smart · balanced | 49.92% | 44.84% | 53.27% | 49.93% |
| smart · defensive | 49.02% | 47.50% | 56.25% | 50.16% |

With catalog assignment, Auto averaged 4.91 rounds, 53.01% of fights ended 3–2 and 0.092% drew. Smart opponents limited repeated heavy use but defensive opponents remained vulnerable to alternating attacks. The three skills do not guarantee a monotonic difficulty increase for every strategy. No experience or stat multiplier was added.

3. **Integration.** An independent audit drew a route for each playable form in each region (seed 529173). Playing the displayed opponents individually at departure stats gave 58.40% Auto victories across 77,390 encounters versus 58.46% predicted. Among 951 boss fights the simulated player won 29.23%. These rates include difficult destinations, ignore whether the player would reach a tile and do not count evolutions during a journey. Checked all 10,000 pairs of distinct catalog stat lines against the previous combat 2 estimator with zero difference in wins, losses and draws. The 38 Chromium checks covered reloads, interrupted commands, guaranteed breaks, last life, migration and both route flows. Four additional WebKit cases covered interrupted orders, shield break, terminal loss and boss completion. Repository validation and the 38,940-case catalog audit passed. Verify with human play before further tuning.

## Chest and recruitment review · web only

1. **Policy.** The former one-fifth award paid 168 XP at stage seven even on easy routes. New chest rewards in combat 3 use the regional scale in R2, capped at stages four, five and seven. Combat 2 retains its quoted amount. The 15% boss draw and the separate 15% chance after a victory remain unchanged.
2. **Persistence and team.** The draw is recorded on opening. A pending recruit lives in the local receipt and offer phase. Portable trips remain restricted to a paused choice. The store checks save identity, trip, offer and team revision and commits team placement and adventure closure together. Cancel returns to the previous choice. Only confirmation archives an occupant. The reserve cannot be overwritten during a journey or trial.
3. **Evidence.** With seed 481, 20 openings per form and region across 649 forms and 10 regions yielded 103,826 XP rewards and 25,974 offers. Every offer matched the active stage and excluded both team forms. The sampled reserve forced a catalog fallback in 214 of 6,490 pairs. Verified evolution and excess, legacy prices, cancellation, archived history, backup readback and a busy reserve. Chromium completed the lake route, reloaded the offer, backed out of principal replacement and confirmed secondary placement. Reviewed both themes at 390 × 844 and 320 × 568 respectively. WebKit also completed the small LCD flow. The web unit suite, workspace checks and static build passed. Reward frequency and payouts are measured, player preferences and actual XP per hour are still unmeasured.

## Web release checks · team, routes and chest

- Reviewed team members with a regional egg, an empty reserve, two fighters and long final-form names in both themes. The 320 × 568 view keeps numbers and both actions visible. The history strip uses past forms only. Swapping keeps the progress ledger with the correct partner.
- The departure preview and the first decision both display 0 / 9. The chest test could inspect an absent choice, then wait on the map while the game correctly awaited a combat command. Wait for the enabled choice before inspecting its odds. Three parallel repetitions and the full Chromium run reached the chest, reloaded it, cancelled and confirmed placement in reserve.
- The exhaustive route catalog passed across all regions and seeds. Visual capture now seeds a valid paused reserve and uses a separate signed-in local session for device pairing. These checks use local servers and isolated saves.

## Web evolution follow-up after the regional audit

1. Reconciled the immediate-step Dex, independent wins and clears, reviewed chest exclusions and regional origin with the [updated audit](../web-evolution-audit/spec.md#local-implementation-after-the-audit). Full navigation stays in the developer viewer. Legacy forms, boss stars, XP draws and original egg access remain intact.
2. Verified cloud backup decoding, local upgrade, two slots, old protocol data, hidden results, both rewards, order of evolution and offer, browser reload and tiny LCD. Added a version-9 live combat migration scenario. Root validation passed. See the audit for coverage and before/after ledgers.
3. No deployment. Alter-S loses its fresh solo acquisition. Confirm the Dex-based fusion design and check Shakkoumon and Silphymon before releasing the chest filter. No executable fusion or parent consumption has been authorized.

## Follow-up · manual Dex fusion

1. Rechecked the active web graph and current reward pools. Six exact pairs, all twelve parents in the chest pool, four results with zero ordinary inputs. Preserve seven solo entries into Omegamon and Paildramon. Keep earned partners, pending offers, trades and archived discoveries.
2. Tested both parent orders at the exact 80% boundary and one XP below, retired and reserve histories, archived evidence in portable v7, invalid markers, held surplus and repeated commands. The owner and reveal share one transaction. New victory offers exclude the four exclusives.
3. Inspected Chromium captures at 390 × 844 Color and 320 × 568 LCD. Fixed outward-facing sprites, a hidden XP meter on short devices, wrapping on the team badge, and the clipped confirmation. Rechecked the lead to Dex workflow, cancel, confirmation, reload and post-reveal history. The short-screen checks now cover visibility and vertical overflow. Recorded a local Color fusion through return to idle. Verified that the developer map resolves the two ingredients separately and links to them.
4. Root validation passed with 170 web and 67 backend unit tests. Static export and 20 targeted Chromium cases passed. This is local evidence using isolated game saves. No production deployment. See the [recipe and release notes](../web-evolution-audit/spec.md#manual-fusion-on-web).

## Follow-up · team and fusion visual audit

- Pass 1 compared identical saves on Partner and Team. Reused the shared care indicator for both victory counters, including compact numbers and accessible names. Found 3 px of header overflow on the smallest LCD layout.
- Pass 2 grouped the fusion emblem with the lead badge. In the compact layout, the text remains available to screen readers. Verified both headers fit. The fine details in the first two-tone emblem were hard to distinguish at normal scale.
- Pass 3 used a 20 px cyan and gold crest in Color, a 16 px silhouette in LCD and the same portrait corners as the Dex. Verified the XP mark, locked and available states, confirmation, and both counters before and after the fusion. Chromium captures cover 320 × 568, 390 × 844 and 487 × 865. The 18 focused browser checks passed.

## Daily training · design only

See the [daily training proposal](daily-training.md) for the midnight boundary, proposed drill scopes, original PS1
reference material and 14 visual passes. Daily replaces per-trip use. HTML review and captures are separate design
artifacts. No game code changed. Next decision is whether to separate heavy and normal accuracy rewards before simulation.

### Training partner artwork

Audited 649 non-egg forms against both renderers. Reviewed small and large cases on standalone gym frames, including
a small impact occlusion and LCD contrast against the wall trim. The [pose inventory](daily-training.md#partner-artwork-review--follow-up)
records the second Color attack and fallbacks. No live asset, battle or character change.


### Web gym implementation

- Integrated the [daily contract](daily-training.md#implementation-and-evidence) with the companion, local transactions, portable
  backups, map, encounter snapshots and replay. Used the shared animation library and existing assets. No remote session requests.
- Browser pass 1 found a stale heading and duplicate outcome message. Corrected both. Verified a three-hit session, extra cue,
  voluntary finish, reload and resumption of a trained fight in Chromium at 375×728.
- Browser pass 2 at 320×568 exposed missing LCD artwork for Minomon, low contrast over the trim and a clock without hands.
  Reused the duel fallback for the web portrait and idle artwork, improved contrast and separated the controls from the sprite.
  Checked WebKit LCD and Chromium Color with cooldown, early inputs, missed cues, confirmation and swap.
- Browser pass 3 completed all three drills at +4 with keyboard assistance. Checked the Bonuses shortcut and separate scope
  rows in the fight dialog at 375×728 and 320×568. The focused browser regression covers interruption, +0 and blocked repetition.
- Domain tests cover invalid records, daily reset, ownership, replay and 10,000 seeded auto fights against a single odds estimate.
  The broader catalog comparison is in the spec. The strength gain in automatic play is small. No adjustment to AI weights.
  Production backup round trips, physical touch devices and a full accessibility audit remain unverified.
