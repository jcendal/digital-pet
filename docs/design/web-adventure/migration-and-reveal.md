# Web migrations and evolution reveal

[Brief](implementation-brief.md) · [Compatibility](compatibility.md) · [Acceptance](acceptance.md)

**Local status · 2026-12-22.** See the [migration contract and audit](save-migrations.md). The working tree supports IndexedDB 4, rules 2 and portable format 5. Production deployment is separate.

## How a returning installation upgrades

Version numbers are independent. An app update from 3.00 to 5.14 might change the schema twice or leave it unchanged. The source of truth is the version on disk or in the file. The target is the latest compatible reader in the running build. A fresh install starts at physical version zero. It never needs a fabricated save. A returning installation can skip any number of app releases.

| Boundary | Current target | Behavior |
| --- | --- | --- |
| [IndexedDB](../../../packages/web-digital-pet/src/client/persistence/migrations/index.ts) | 4 | Create storage, support v1, attach clocks in v3, fence older writers in v4 |
| [Portable save](../../../packages/web-digital-pet/src/domain/transfer/protocol.ts) | 5 | The ordered v1–4 adapter preserves legacy units. The v5 decoder validates both slots and paused journeys. |
| [Game rules](../../../packages/web-digital-pet/src/domain/pet/experience-upgrade.ts) | 2 | Finish pending legacy work before converting the installed owner and reserve together. Validate the write in the same transaction. |

The [shared path selector](../../../packages/web-digital-pet/src/domain/migrations.ts) rejects gaps, duplicate steps, invalid numbers and downgrades. Entries represent n → n + 1. Each target has an independent registry. IndexedDB serializes upgrade transactions. The successful transaction advances the database version, so normal opens do not rerun it. Other tabs close on versionchange. A blocked request tells the user to close the other tabs and reload, aborting that request if it later unblocks. A newer database stays untouched.

The [v3 migration](../../../packages/web-digital-pet/src/client/persistence/migrations/v3-companion-clocks.ts) attaches the old shared cooldown only to its principal when no personal value exists. Zero is meaningful. It preserves independent reserve and previous-save values, enforcing the historical two-hour ceiling. A changed record set receives a device-local preimage under `migration:before-v3` in the same transaction. This is separate from the user's undo slot, excludes account credentials and is never uploaded. It is not a full export or an in-game restore button. On an abort, including write conflicts or insufficient space, the browser rolls back the transaction and old version. Use a corrected forward release, never clear player storage. A prepared trade or battle keeps its active payload. The compatibility reader handles the old clock after unlock. Existing care and terminal-form normalization remains in the gameplay reader.

The [transfer decoder](../../../packages/web-digital-pet/src/domain/transfer/protocol.ts) limits the original envelope before conversion, then rebuilds an allowlisted result. Decode the reserve within the same schema instead of recursively pretending it is a separate v2 transfer. Legacy defaults apply only to absent optional data. Invalid values still reach the strict validator. This covers JSON imports, manual cloud recovery, pairing and backend validation through their shared parser. A file is converted in memory on each import. Reopening an unchanged file leaves the original bytes intact. Accepting a restore replaces the local save under the existing context checks. Restore and undo now both reject pending multiplayer playback even without a context argument.

## Adding the next revision

1. Preserve every published step. Add a new script with its own immutable constants, append exactly one entry with the previous target as `from`, then raise the corresponding target by one. Test the oldest supported fixture, the immediate predecessor, a fresh install and an already-current save. Keep app semver out of comparisons.
2. Inside an IndexedDB upgrade, queue requests only on the supplied transaction. Call next once after scheduling all writes, inside the last read callback. Abort on conversion errors. Never perform fetch, timer waits or user interaction there. Any multi-session conversion requiring a live duel to finish needs a separate persisted gameplay marker and compatible readers.
3. Ship compatible readers before new writers. Database v4 protects the rules 2 writer. Keep original units pending legacy completion per P3. A physical version alone cannot prove a partner has changed scale. Never overwrite an earlier preimage or bulk rewrite S3.
4. Exercise [path tests](../../../packages/web-digital-pet/tests/unit/domain/migrations.test.ts) and [browser migrations](../../../packages/web-digital-pet/tests/e2e/migrations.spec.ts). A simulated duplicate snapshot key forces an actual write failure. Compare the entire original records and physical version after the abort. Include a prepared exchange and a future schema. Verify a compatible rollback build before publishing.

The design follows [IndexedDB upgrade and multi-tab behavior](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), [Dexie versioned upgrades](https://dexie.org/docs/Tutorial/Design) and [Flyway's ordered forward migrations](https://documentation.red-gate.com/flyway/flyway-concepts/migrations/versioned-migrations). The implementation uses native browser transactions. There is no new runtime service, database engine or library.

## Reveal contract

The earlier two-portrait still V07 is a historical **post-result accounting example**. Never use it to preview the next species. The previous LCD renderer combined glyphs and Color crossfaded sprites before the reveal. The new web presentation opts into an independent host callback after the existing domain result commits. Editor clients retain their original presentation. The game still uses its own existing pose catalog. External study sheets use two original test figures.

| Ticks at nominal 70 ms | Visible content |
| --- | --- |
| 0–16 | Current companion only. Rotating gates, tracking sparks, rising pose |
| 17–25 | Light scans the current pose, then the outer pixels fall away |
| 26–35 | A neutral core contracts and expands. No destination pixels, name, silhouette or target in frame messages |
| 36–42 | Publish evolved state and new name with the first destination pose in the same synchronous turn. Release one radial pulse |
| 43–59 | Hold the result with six small glints and a settled pose |

The [effect](../../../packages/digital-pet-animation/src/themes/evolution-field.ts) takes one visible pose. The [web presenter](../../../packages/web-digital-pet/src/client/features/partner/evolution.ts) gates frames on focus, visibility, owner and revision. Reduced motion uses two stills. [Browser coverage](../../../packages/web-digital-pet/tests/e2e/evolution-reveal.spec.ts) samples every frame, visible name and identifier. The surface hides the selected landscape, food and egg feedback until completion. Pause and rendering overhead can extend the nominal 4.2 seconds. A full reload after settlement can still open on the new form. A durable reveal cursor across reloads or tabs belongs to the planned P2 protocol. This presentation is not a secrecy boundary against inspecting local save data.

The reference research covered the narrative trigger in [Toei's original episode guide](https://lineup.toei-anim.co.jp/ja/tv/dejimon/episode/2/), the device motif in [Bandai's 1999 edition](https://p-bandai.jp/item/item-1000137818/) and [recurring transformation conventions](https://wikimon.net/Evolution). No footage, logos or audio from the show were imported.

## Ten visual passes

Each row corresponds to a separate 60-frame strip with the same original test figures. Compare frames 22–26 for disappearance, 31–36 for timing, and 43–59 for readable hold. The comparison is between original revisions.

| Revision | Observation and change |
| --- | --- |
| 1 | Framing baseline. An empty center broke continuity |
| 2 | Added an energy core. The center stayed still too long |
| 3 | Contracted the core and drew inward particles |
| 4 | Scanned the outgoing pose. The orbit overlapped the old ring |
| 5 | Separated the rings and contracted the orbit |
| 6 | Added arrival movement and pulse. Too many lines crossed the hero |
| 7 | Added depth with nested gates, removed charge arcs on arrival |
| 8 | Reduced gate contrast, halved pulse rays and fragmented the original |
| 9 | Compressed the pause and expanded the core. The outer pulse began early |
| 10 | Synchronized release to frame 36, improved LCD contrast and moved the final glints |

Integration inspection additionally exposed inherited location art in the margins and reward particles over the charge. Hide both and test the computed scene. Validate the map separately when returning from the reveal.
