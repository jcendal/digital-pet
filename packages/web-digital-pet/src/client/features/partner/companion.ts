import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { fusionFor, fusionThreshold } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { drills, today } from "../../../domain/adventure/training.ts"
import {
  canAdoptRoutes,
  evolutionRoutes,
  freshRoutes,
  PYRAMID,
  previousRoutes,
  ROUTE_VERSION,
  type RouteProgress,
} from "../../../domain/pet/evolution-routes.ts"
import { fusionBlocked } from "../../../domain/pet/fusion.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { regionalBadges } from "../../../domain/pet/regional-badges.ts"
import { formOf, WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { badgeName } from "../../presentation/regional-badge.ts"

const t = (key: string) => IntlModule.translate("guide." + key)
const label = (key: string, value: string | number = "") => IntlModule.translate("companion." + key, { value })
const name = (id: string) => DIGIMON_CATALOG.byId.get(id)?.[IntlModule.locale === "en" ? "nameEn" : "nameJp"] ?? ""
const registered = (state: LocalPetState, id: string) =>
  [state, state.reserve, ...(state.retiredPartners ?? [])].some((p) => p?.events.some((e) => e.currentNodeId === id))

type Routes = ReturnType<typeof evolutionRoutes>
export const trackedRoute = (state: LocalPetState, routes: Routes, target: string) => {
  const seen = (id: string) => registered(state, id)
  const hidden = routes.filter((r) => !seen(r.id) && r.goal !== "valor" && r.goal !== "friendship")
  const number = hidden.findIndex((r) => r.id === target) + 1
  return { seen, caption: number ? t("route") + " " + String(number).padStart(2, "0") : t("following") }
}

export const companion = (state: LocalPetState, growth: string, choosingEvolution = false) => {
  const pet = state.webXP
  if (!pet || pet.currentNodeId !== state.currentNodeId) return
  const node = formOf(pet)
  const sessions = today(pet.training, Date.now())?.sessions
  const card = (icon: string, title: string, detail: string, mode = "full") => ({
    id: node.id,
    icon,
    title,
    detail,
    mode,
    partnerId: pet.partnerId,
    training:
      node.stage && !choosingEvolution && !state.onRoute && !state.pendingEvolution && !state.routeLocked
        ? drills.every((d) => sessions?.[d]?.done)
          ? "bonuses"
          : "train"
        : undefined,
  })
  if (!node.stage) return card("heart", t("care") + " · +1 %", label("petEgg"), "egg")
  const saved = pet.routes
  const recipe = fusionFor(node.id)
  if (recipe && saved?.fusion) {
    const known = registered(state, recipe.other)
    const threshold = fusionThreshold(WEB_EXPERIENCE.goals[node.stage])
    const ready =
      known &&
      state.gauge >= threshold &&
      !state.onRoute &&
      !state.reserve?.onRoute &&
      !state.routeLocked &&
      !fusionBlocked(pet, state.reserve?.webXP)
    return card(
      "fusion",
      ready ? label("fusionReady") : t("fusion") + " · " + t("reserved"),
      known ? label("with", name(recipe.other)) : t("dexPartner"),
    )
  }
  const progress: RouteProgress = canAdoptRoutes(node, saved)
    ? { ...freshRoutes(), ...saved, version: ROUTE_VERSION }
    : (saved ?? previousRoutes())
  const routes = evolutionRoutes(
    node,
    progress,
    state.bossVictories,
    pet.originEggId,
    saved?.target ? regionalBadges(state) : undefined,
  )
  const route = routes.find((r) => r.id === saved?.target)
  if (route) {
    const { caption } = trackedRoute(state, routes, route.id)
    const task = route.conditions.find((c) => c.count < c.required)
    if (!task) return card("flag", caption, label("met"), "completed")
    const { kind, region, boss, badge, count, required } = task
    const location = region ? getRegion(region).name : ""
    if (boss) return card("flag", caption + " · " + location, label("defeat", name(boss)))
    if (badge) return card("flag", t("badge"), badgeName(badge))
    if (region) return card("flag", caption + " · " + location, t(kind === "wins" ? "regionalWin" : kind))
    if (kind === "star") return card("flag", t("star"), getRegion(PYRAMID).name)
    if (kind === "care") return card("heart", t(kind) + " · " + count + " / " + required, label("care"))
    return card("flag", caption + " · " + count + " / " + required, t(kind === "wins" ? "explore" : kind))
  }
  if (growth !== "XP") return card("flag", growth, label("view"))
  if (!routes.length)
    return card(
      "map",
      label("final") + " · " + IntlModule.translate("route.mastery") + " " + pet.xp.mastery,
      label("profile"),
    )
  return card("map", routes.length === 1 ? label("single") : label("routes", routes.length), label("view"))
}
