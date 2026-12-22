import type { JourneyOwner } from "../../domain/pet/experience-upgrade.ts"
import type { LocalPetState } from "../../domain/pet/progress.ts"
import { checkSavedProgress } from "../../domain/pet/saved-progress.ts"
import { resultOf } from "./database.ts"

export type Stored = LocalPetState | JourneyOwner

export const readOwner = async (store: IDBObjectStore, key: "current" | "previous-save" = "current") => {
  const owner = await resultOf<Stored | undefined>(store.get(key))
  if (owner !== undefined) checkSavedProgress(owner)
  return owner
}
