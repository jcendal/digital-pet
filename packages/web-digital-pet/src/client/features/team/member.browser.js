import "@jcendal/digital-pet-webviews/shared/care-indicators.browser.js"
import "@jcendal/digital-pet-webviews/shared/care-indicators.css"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { EGG_FAMILIES } from "@jcendal/digital-pet-core/data/egg-families.ts"

import { fusionFor } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import { IntlModule as views } from "@jcendal/digital-pet-webviews/i18n"
import { WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { combatStats, el, icon, portrait, stageName, t, text } from "../dex/elements.browser.js"
import "./member.css"
import { classification } from "../dex/attributes.browser.js"

const copy = (key) => IntlModule.translate("team." + key)
const eggRegion = (origin) => {
  const entry = REGIONAL_EGG_DISCOVERIES.find((egg) => egg.familyId === origin)
  return entry ? getRegion(entry.regionId).name : t("classicEgg")
}

const growth = (member, node) => {
  const goal = WEB_EXPERIENCE.goals[node.stage]
  const percent = Math.min(100, (member.gauge * 100) / goal)
  const mastery = member.progress.mastery !== undefined
  const label =
    node.stage === 0
      ? copy("hatching")
      : mastery
        ? IntlModule.translate("route.mastery") + " " + member.progress.mastery
        : "XP"
  const value = node.stage === 0 ? Math.floor(percent) + " %" : member.gauge + " / " + goal
  const fill = el("span")
  fill.style.width = percent + "%"
  const bar = el("span", "team-meter", fill)
  bar.setAttribute("aria-hidden", "true")
  return el("div", "team-growth", el("span", "", label), el("span", "", value), bar)
}

const journey = (member) => {
  const forms = member.journey?.filter((id, index, ids) => id !== ids[index - 1] && DIGIMON_CATALOG.byId.has(id))
  if (!forms || forms.length < 2) return null
  const strip = el("span", "token")
  for (const id of forms) {
    if (strip.childElementCount) strip.append(icon("next"))
    strip.append(portrait(id, id === "0-001" ? member.originEggId : undefined))
  }
  strip.setAttribute("role", "img")
  strip.setAttribute("aria-label", forms.map((id) => DIGIMON_CATALOG.byId.get(id).nameJp).join(", "))
  return el("div", "team-journey", copy("journey"), strip)
}

const hatchling = (origin) => {
  const family = EGG_FAMILIES.find((egg) => egg.id === origin)
  if (family?.hatchIds.length !== 1) return null
  const node = DIGIMON_CATALOG.byId.get(family.hatchIds[0])
  return el("div", "team-hatchling", copy("hatchesInto"), el("span", "token", portrait(node.id), node.nameJp))
}

const victories = (count) =>
  window.createCareIndicator(
    "victories",
    views.translate("sidebar.combatVictories", { count }),
    new Intl.NumberFormat(IntlModule.locale, { notation: "compact", maximumFractionDigits: 1 }).format(count),
  )

export const renderMember = (slot, member, writable) => {
  const role = el("span", "team-role", text("team." + slot))
  if (!member) {
    const shell = el("div", "portrait", icon("shell"))
    return el(
      "article",
      "team-member vacant",
      role,
      el(
        "div",
        "identity",
        shell,
        el("div", "team-detail", el("h3", "", text("team.empty")), writable ? el("p", "", copy("add")) : null),
      ),
    )
  }
  const node = DIGIMON_CATALOG.byId.get(member.nodeId)
  const egg = node.stage === 0
  const wins = member.progress?.wins
  const heading = el(
    "div",
    "team-heading",
    role,
    classification(node.id, true),
    slot === "principal" && member.progress && fusionFor(node.id)
      ? el("span", "token team-fusion", icon("fusion"), el("span", "", t("fusion")))
      : null,
    !egg && wins !== undefined ? victories(wins) : null,
  )
  const detail = el(
    "div",
    "team-detail",
    el("small", "", egg ? eggRegion(member.originEggId) : stageName(member) + " · " + member.nodeId),
    el("h3", "", member.name, icon("next")),
    member.progress ? growth(member, node) : null,
  )
  return el(
    "a",
    "team-member",
    heading,
    el("div", "identity", el("div", "portrait", portrait(member.nodeId, egg ? member.originEggId : undefined)), detail),
    egg ? hatchling(member.originEggId) : combatStats(node.combatStats),
    egg && slot === "principal" && member.progress ? el("p", "", copy("petEgg")) : null,
    egg ? null : journey(member),
  )
}
