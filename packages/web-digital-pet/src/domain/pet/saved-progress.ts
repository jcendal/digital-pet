import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { parseAdventure } from "@jcendal/digital-pet-core/domain/adventure.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { isCombatVersion } from "../adventure/preview.ts"
import { validTraining } from "../adventure/training.ts"
import { validRoutes } from "./evolution-routes.ts"
import { isExperienceLevel } from "./progress.ts"
import { WEB_EXPERIENCE } from "./web-experience.ts"

type Fields = Record<string, unknown>
const record = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value)
const natural = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max
const invalid = (): never => {
  throw new Error(IntlModule.translate("petStore.invalidProgress"))
}

const checkRules = (slot: Fields) => {
  if ("rules" in slot && slot.rules !== 2) throw new Error(IntlModule.translate("petStore.newerVersion"))
}

export const checkLegacyTrip = (trip: unknown) => {
  if (!record(trip)) return invalid()
  checkRules(trip)
  if ("rules" in trip) invalid()
}

const checkPartner = (slot: Fields, journey: boolean, historical: boolean) => {
  checkRules(slot)
  const node = typeof slot.currentNodeId === "string" && DIGIMON_CATALOG.byId.get(slot.currentNodeId)
  if (
    !node ||
    typeof slot.partnerId !== "string" ||
    !slot.partnerId ||
    !Array.isArray(slot.events) ||
    slot.events.length === 0 ||
    typeof slot.createdAt !== "string" ||
    !Number.isFinite(Date.parse(slot.createdAt)) ||
    (slot.adventureReadyAt !== undefined && !natural(slot.adventureReadyAt)) ||
    "webXP" in slot ||
    ("training" in slot && (!journey || !node.stage || !validTraining(slot.training, slot.partnerId))) ||
    ("routes" in slot &&
      (!journey ||
        !validRoutes(
          slot.routes,
          node,
          typeof slot.originEggId === "string" ? slot.originEggId : undefined,
          historical,
        ))) ||
    journey !== (slot.rules === 2)
  )
    return invalid()

  if (!journey) {
    if (
      "xp" in slot ||
      !natural(slot.gauge, 300_000_000) ||
      !natural(slot.lastTickAt) ||
      typeof slot.isTerminal !== "boolean" ||
      (slot.combatVictories !== undefined && !natural(slot.combatVictories))
    )
      invalid()
    return
  }
  const xp = slot.xp
  const goal = WEB_EXPERIENCE.goals[node.stage]
  if (
    !record(xp) ||
    "gauge" in slot ||
    "lastTickAt" in slot ||
    !natural(slot.revision) ||
    !natural(xp.gauge, goal) ||
    !natural(xp.lastTickAt) ||
    !natural(xp.passiveUsed, Math.floor(goal / 5)) ||
    !natural(xp.combatVictories) ||
    !natural(xp.held) ||
    !natural(xp.excess) ||
    !natural(xp.mastery) ||
    (xp.gauge === goal ? !record(xp.completion) : xp.completion !== undefined || xp.excess !== 0)
  )
    invalid()
}

// On-device records can contain pending trials and histories larger than an export.
// Inspect progress without projecting the record through the portable decoder.
export const checkSavedProgress = (owner: unknown, historical = false) => {
  if (!record(owner)) return invalid()
  const journey = owner.rules === 2
  checkPartner(owner, journey, historical)
  if (owner.experienceLevel !== undefined && !isExperienceLevel(owner.experienceLevel)) invalid()
  const reserve = owner.reserve
  if (reserve === undefined) return
  if (!record(reserve) || !natural(reserve.pausedAt)) return invalid()
  checkRules(reserve)
  if (journey) {
    if ("rules" in reserve || "xp" in reserve || "gauge" in reserve) return invalid()
    if (reserve.trip !== undefined) {
      if (!record(reserve.trip)) return invalid()
      checkRules(reserve.trip)
      if ("combat" in reserve.trip && !isCombatVersion(reserve.trip.combat)) invalid()
      if (reserve.trip.rules !== 2) return invalid()
    }
  } else {
    if ("partner" in reserve || "trip" in reserve) return invalid()
    if (reserve.adventure !== undefined) {
      checkLegacyTrip(reserve.adventure)
      if (!parseAdventure(reserve.adventure)) invalid()
    }
  }
  const partner = journey ? reserve.partner : reserve
  if (!record(partner) || partner.partnerId === owner.partnerId) return invalid()
  checkPartner(partner, journey, historical)
}
