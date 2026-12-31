# Web save migration contract

## Database 12 and portable save 8

Regional breeding reuses this unreleased format. Archiving either slot preserves its optional `originEggId`. An archive with an origin requires portable v8. The reader validates the family before retaining it. Existing archives without an origin stay unchanged. No second list of unlocks or separate transaction is necessary. A restored save and its undo slot each determine their own collection from visible form events.

Step 11 → 12 checks and upgrades both partners in both current and rollback saves in one transaction. On import, validate the original file and historical trip receipts before normalizing the same records. The seven retired individual paths to Omegamon and Paildramon are accepted only as historical evidence. For an actual ingredient, replace its marked target with a releasable hold. Also hold a previously completed bar on either Omegamon parent so pending trials and surplus survive. Preserve all progress when clearing an obsolete Paildramon target from Ankylomon, Hudiemon or Submarimon. Never grant a missing Dex entry or fuse automatically. Older device-style battles finish using the filtered web destinations.

## Database 11 and portable save 8

Step 10 → 11 fences incompatible writers. It preserves current and rollback slots. Routes v1 and v2 remain valid through the current form, with v1 promoted to v2 when a new chest clear needs independent evidence. Existing forms without route data keep device requirements until opt-in or form change. Former terminals can explicitly adopt the new exits while retaining mastery. New forms use route policy v3. A hold and a tracked path are mutually exclusive.

The portable reader accepts older files. Export v8 for v3 routes or a fusion hold in either slot. The decoder validates the current target against its own policy and accepts both historical and new transitions within a paused v8 adventure. New chest receipts use pool 3. Pool 2 retains its original six exclusions and unversioned receipts use the original pool. The backend imports this same decoder. Ship the updated reader before clients start uploading v8. See [verification](../web-evolution-audit/implementation.md).

Scope: browser saves, undo, local files, pairing and manual cloud restores. The migration runs on the device. It never schedules a network call or modifies the user's file or S3 object.

## Audit and decision

| Proposal | Decision | Reason |
| --- | --- | --- |
| Number every file 001, 002, 005 | Keep explicit ordered registries and descriptive names | Filenames and app release numbers have no execution semantics. A step from n always targets n + 1. Preserve all supported starting points. |
| Remove empty steps | Keep historical database boundaries | A v1 installation must pass through v2. Opening v4 excludes incompatible older writers even when gameplay conversion waits. |
| Always convert v4 to v5 on import | Reject | Reading an old offer or a restore preview must never award time or replace an ongoing evolution. Decode v1–4 into legacy units. Decode v5 separately. Convert installed legacy progress only on a safe read. |
| Additional applied-scripts table | Reject for a single linear chain | IndexedDB already commits its version with the layout. The owner's rules marker commits with both XP ledgers. A second log could disagree after undo, restore or an interrupted conversion. |
| Automatic restore of an older snapshot | Reject | A snapshot can predate a later import, exchange or new companion. Roll back failed transactions and retry from the unchanged save. Never guess which account or slot to overwrite. |
| Freeze published transformations | Keep historical fixtures and regression assertions | Exercise actual historical outcomes in unit and browser tests. Do not lock incidental source formatting with file hashes. |
| Validate before and after conversion | Required | Unknown rules, invalid gauges and malformed reserve slots previously reached the legacy simulator. See the [audit](review.md). |

## Execution

1. Open database version 9. Check the full registry against its fixed first supported version. Reject holes, duplicates, unknown versions and downgrades. In a physical upgrade validate affected existing owners before changing clocks. Abort the version transaction on failure. Preserve existing locks and the v3 snapshot.
2. Read local ownership through a shared validation boundary. Only an absent rules marker identifies historical units. A rules 2 owner requires a rules 2 reserve partner inside its paused slot. Validate IDs, known forms, clocks and XP units on both slots. Reject missing, fractional, negative and out-of-range gauges or mixed units. A missing record on a new installation is distinct from a malformed record. Never silently replace a corrupt record with a starter. Validate undo before swapping identities.
3. Defer legacy conversion while an operation owns the state, a trip is in progress or an evolution has to finish. Convert both partners together using the original difficulty setting and reserve pause time. Preserve IDs, history, unlocks, cooldowns and victories. Validate converted units and read the written owner back inside the transaction before success. Local validation must not apply network payload or history length limits. Normal reads do not perform conversion read-back.
4. Save the original preimage separately from undo on the first conversion. Never upload that record. Transaction failure leaves the last committed owner intact. On retry inspect the owner even when the physical database has already advanced. A subsequent successful open skips conversion. Unknown future data requires a compatible build. Damaged data requires recovery from a known-good copy or a forward repair, never silent deletion.
5. Reject unsupported rules and mixed XP units in legacy envelopes before projection. Preserve legacy defaults only for missing optional fields. File, pairing and cloud restore share the decoder. Keep active trials and local-only metadata out of network validation.

## Adventure routes

The 8 → 9 step blocks older clients from writing combat 3. Existing active, reserve and undo trips retain their versions, orders and original encounter prices. Validate the current profile from the opponent on replay. Only new web departures use combat 3. Deploy compatible readers before the new writer, including on rollback.

The 7 → 8 upgrade fences clients that cannot interpret lane choices and chest rewards. Preserve current and undo records without regenerating any route. A plan with no layout retains its old itinerary and historical prices. Preserve the old single-shield format. With numbered lives, returning at zero opens a terminal summary. All new departures use `layout: "lanes"`.

Portable versions 5 and 6 retain their envelopes. Reconstruct the plan from its draws, finale and slot and validate the chosen lane against the preceding receipt. Reject unknown layouts, altered routes and unreachable choices. Deploy the shared backup reader before publishing a web client that can save lane plans.

## Evolution guide

The 6 → 7 step fences incompatible writers. Never infer regional wins from the number of fights. Keep the existing form under its previous policy until a player confirms a route or an evolution commits. Newly created forms start with version 1 route progress. An absent goal preserves automatic selection and an absent progress object preserves old rules. Trainer stars are derived on demand.

Database step 9 → 10 fences old writers and admits existing combat-3 checkpoints. Preserve every recorded win and finale. The first new chest clear switches that form to progress v2, which validates independent win and completion sets. Never infer past chests. Read portable versions 1–4 with the ordered adapter and 5–7 with the journey reader. Write v7 if either slot has route progress. A pair with neither slot converted can still export as v5. Pairing requires both clients to understand the v7 protocol. Validate both slots, chosen destination, egg origin on regional links and unique region IDs. Only progress v1 requires clears to be a subset of wins. Reject v2 records and regional goals in v6 and all route data before v6. Keep local undo and the migration snapshot independent.

## Acceptance

- Exercise v1, v2, v3 and current stores, future databases, locked records, repeated opens, two tabs and an injected write failure followed by retry.
- A stage 3 owner at 20,000,000 of 40,000,000 retains 180 of 360. Check both partners and the original snapshot. A large valid local history must survive.
- Reject future rules on either slot, missing or negative XP, invalid undo and mixed envelopes. Assert unchanged records, including migration snapshots, the undo pair and the old clock.
- No new storage service, package, app version bump or physical schema bump is necessary. A future incompatible writer must reserve a higher database version and ship compatible readers first.

### Optional fusion provenance in v7

A new fusion event carries `fusionPartner` alongside the result ID and timestamp. The decoder verifies the preceding form and recorded partner against the exact recipe, in both orders. It does not infer a fusion from a species ID. Existing saves require no backfill. The writer retains v7 if the last fusion survives only in a retired history. The pending reveal lives in the existing local presentation record. The team, events and presentation journal commit together.
