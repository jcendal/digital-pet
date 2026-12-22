import { isWorldVisit, resolveWorldVisit } from "@jcendal/digital-pet-fields/application/world.ts"
import type { WorldVisit, WorldVisitStore } from "@jcendal/digital-pet-fields/domain/world.ts"
import { IntlModule } from "../../shared/i18n.ts"

import type { SaveSource } from "../platform/save-source.ts"
import { readLocalState, setWorldVisit } from "./pet-store.ts"

export const COMPUTER_WORLD_KEY = "digital-pet:computer-world"

/** Computer travel is a web preference. Browser travel belongs to the transferable save. */
export const worldStoreFor = (
  source: SaveSource,
  expected?: { partnerId: string; currentNodeId: string },
): WorldVisitStore => ({
  async load() {
    if (source === "browser") return resolveWorldVisit((await readLocalState()).worldVisit)
    try {
      return resolveWorldVisit(JSON.parse(localStorage.getItem(COMPUTER_WORLD_KEY) ?? "null"))
    } catch {
      return resolveWorldVisit(null)
    }
  },
  async save(visit: WorldVisit) {
    if (!isWorldVisit(visit)) throw new Error(IntlModule.translate("petStore.unknownDestination"))
    if (source === "browser") await setWorldVisit(visit, expected)
    else localStorage.setItem(COMPUTER_WORLD_KEY, JSON.stringify(resolveWorldVisit(visit)))
  },
})
