import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { completed, resultOf } from "../../../src/client/persistence/database.ts"
import { applyJourneyRequest, type JourneyRequest } from "../../../src/client/persistence/journey-store.ts"
import { choices, type Journey } from "../../../src/domain/adventure/journey.ts"
import { previewTrip } from "../../../src/domain/adventure/preview.ts"
import { now, partner, seeded } from "../../unit/domain/lake-fixture.ts"

const pet = {
  ...partner(359),
  worldVisit: DEFAULT_WORLD_VISIT,
  bossVictories: [],
  teamRevision: 4,
  retiredPartners: [],
  socialCredits: [],
}
const draft = previewTrip(pet, pet.worldVisit, 0, "recommended", seeded(17), 1)
const request = { saveId: "timeline", teamRevision: 4 }
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const db = indexedDB.open("disposable-lake", 6)
    db.onupgradeneeded = () => {
      const store = db.result.createObjectStore("pet")
      store.put(pet, "current")
      store.put({ saveId: "timeline" }, "online:context")
    }
    db.onerror = () => reject(db.error)
    db.onsuccess = () => resolve(db.result)
  })
const run = async (req: JourneyRequest, abort = false, seed = 0) => {
  const db = await open()
  const tx = db.transaction("pet", "readwrite")
  const done = completed(tx)
  const store = tx.objectStore("pet")
  try {
    const applied = await applyJourneyRequest(store, req, now, () => seed / 4294967296)
    if (abort && applied) store.add("duplicate", "current")
    await done
    return Boolean(applied)
  } finally {
    db.close()
  }
}
export const startLives = () => {
  const preview = previewTrip(pet, pet.worldVisit, 0, "recommended", () => 0)
  if (preview.kind !== "ready") throw new Error("Missing preview")
  return run({ ...request, kind: "start", preview })
}
export const skip = (key: Journey, abort = false) => {
  if (key.phase.kind !== "battle") return false
  return run({ ...request, kind: "advance", key, command: { kind: "skip", id: key.phase.id } }, abort)
}
export const start = () => {
  if (draft.kind !== "ready") throw new Error("Missing preview")
  return run({ ...request, kind: "start", preview: draft })
}
export const inspect = async () => {
  const db = await open()
  try {
    const store = db.transaction("pet").objectStore("pet")
    const owner = await resultOf<typeof pet>(store.get("current"))
    const saved = await resultOf<{ state: Journey } | undefined>(store.get("adventure"))
    return { owner, trip: saved?.state }
  } finally {
    db.close()
  }
}
export const choose = async () => {
  const { owner, trip } = await inspect()
  if (!trip) throw new Error("Missing trip")
  const [option] = choices({ partner: owner, trip }, now)
  if (!option) throw new Error("Missing choice")
  return run(
    { ...request, kind: "advance", key: trip, command: { kind: "choose", option: 0, price: option.price } },
    false,
    trip.combat === 2 ? 2 : 0,
  )
}
export const checkpoint = async () => {
  const { trip } = await inspect()
  if (trip?.phase.kind !== "battle" || "duel" in trip.phase) return false
  const { id, intro, completedShots } = trip.phase
  return run({
    ...request,
    kind: "advance",
    key: trip,
    command: intro ? { kind: "checkpoint", shots: completedShots + 1, id } : { kind: "intro", id },
  })
}
export const finish = async (key: Journey, abort = false) => {
  if (key.phase.kind !== "battle") return false
  return run({ ...request, kind: "advance", key, command: { kind: "finish", id: key.phase.id } }, abort)
}
