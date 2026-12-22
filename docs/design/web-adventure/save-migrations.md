# Web save migration contract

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

1. Open database version 4. Check the full registry against its fixed first supported version. Reject holes, duplicates, unknown versions and downgrades. In a physical upgrade validate affected existing owners before changing clocks. Abort the version transaction on failure. Preserve existing locks and the v3 snapshot.
2. Read local ownership through a shared validation boundary. Only an absent rules marker identifies historical units. A rules 2 owner requires a rules 2 reserve partner inside its paused slot. Validate IDs, known forms, clocks and XP units on both slots. Reject missing, fractional, negative and out-of-range gauges or mixed units. A missing record on a new installation is distinct from a malformed record. Never silently replace a corrupt record with a starter. Validate undo before swapping identities.
3. Defer legacy conversion while an operation owns the state, a trip is in progress or an evolution has to finish. Convert both partners together using the original difficulty setting and reserve pause time. Preserve IDs, history, unlocks, cooldowns and victories. Validate converted units and read the written owner back inside the transaction before success. Local validation must not apply network payload or history length limits. Normal reads do not perform conversion read-back.
4. Save the original preimage separately from undo on the first conversion. Never upload that record. Transaction failure leaves the last committed owner intact. On retry inspect the owner even when the physical database has already advanced. A subsequent successful open skips conversion. Unknown future data requires a compatible build. Damaged data requires recovery from a known-good copy or a forward repair, never silent deletion.
5. Reject unsupported rules and mixed XP units in legacy envelopes before projection. Preserve legacy defaults only for missing optional fields. File, pairing and cloud restore share the decoder. Keep active trials and local-only metadata out of network validation.

## Acceptance

- Exercise v1, v2, v3 and current stores, future databases, locked records, repeated opens, two tabs and an injected write failure followed by retry.
- A stage 3 owner at 20,000,000 of 40,000,000 retains 180 of 360. Check both partners and the original snapshot. A large valid local history must survive.
- Reject future rules on either slot, missing or negative XP, invalid undo and mixed envelopes. Assert unchanged records, including migration snapshots, the undo pair and the old clock.
- No new storage service, package, app version bump or physical schema bump is necessary. A future incompatible writer must reserve a higher database version and ship compatible readers first.
