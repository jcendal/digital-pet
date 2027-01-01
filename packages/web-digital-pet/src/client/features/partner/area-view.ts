import {
  ADVANTAGE_POINTS,
  type AdventureArea,
  advantages,
  FIELD_POINTS,
  fieldBonus,
  precision,
} from "../../../domain/adventure/area.ts"
import { traits } from "../../../domain/pet/attributes.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { pixelIcon } from "../../presentation/pixel-icon.ts"
import { attributeIcon } from "../dex/attribute-icon.ts"
import { action, element, label, nameOf, portrait } from "./route-elements.ts"
import "./area.css"

const pixels = [
  "............kk..",
  "...........kbk..",
  "....kkkk..kbbkkk",
  "..kkaaaakkkbbbk.",
  ".kaawwwwakkkkk..",
  ".kawwaawkkaak...",
  "kawwaaakkwwak...",
  "kawaawkkwaaak...",
  "kawaakkaaawak...",
  "kawaaaaaaawak...",
  "kawwaaaaawwak...",
  ".kawwaaawwak....",
  ".kaawwwwwaak....",
  "..kkaaaaakk.....",
  "....kkkkk.......",
  "................",
]
export const target = () => pixelIcon(pixels, "precision-icon")

const attributeName = (value: string) => IntlModule.translate("attribute." + value)
const areaName = (value: AdventureArea) => (value === "neutral" ? label("neutral") : attributeName(value))
const emblem = (value: AdventureArea) => attributeIcon(value === "neutral" ? "free" : value)

export const markAttribute = (node: HTMLElement, id: string, after = false) => {
  const key = traits[id]?.[0]
  if (!key) return
  const icon = attributeIcon(key)
  icon.setAttribute("role", "img")
  icon.removeAttribute("aria-hidden")
  const name = attributeName(key)
  icon.setAttribute("aria-label", name)
  if (after) node.append(icon)
  else node.prepend(icon)
  return name
}
const attribute = (key: string) => {
  const item = element("span", attributeName(key), "area-tag")
  item.prepend(attributeIcon(key))
  return item
}
const fieldName = (value: AdventureArea) => label("area") + " " + areaName(value)
export const areaLabel = (value: AdventureArea) => {
  const item = element("span", fieldName(value), "area-tag")
  item.prepend(emblem(value))
  return item
}
const showDialog = (root: HTMLElement, title: string, ...items: HTMLElement[]) => {
  const dialog = element("dialog", "", "area-dialog")
  const heading = element("div", title, "area-heading")
  heading.prepend(target())
  dialog.setAttribute("aria-label", title)
  dialog.append(
    heading,
    ...items,
    action("close-bonuses", IntlModule.translate("social.close"), () => dialog.close()),
  )
  dialog.addEventListener("close", () => dialog.remove(), { once: true })
  root.append(dialog)
  dialog.showModal()
}
const help = (root: HTMLElement, area: AdventureArea) => {
  const intro = element("div", "", "area-intro")
  intro.append(areaLabel(area), area === "neutral" ? label("noBonus") : amount(FIELD_POINTS))
  const text = element("p", label(area === "neutral" ? "neutralRule" : "areaRule"))
  const cycle = element("div", "", "area-intro")
  cycle.append(label("advantageTitle"), element("span", amount(ADVANTAGE_POINTS)))
  const grid = element("div", "", "area-grid area-cycle")
  for (const [key, weak] of Object.entries(advantages)) {
    grid.append(attribute(key), element("span", "→", "area-arrow"), attribute(weak))
  }
  showDialog(root, label("precision"), intro, text, cycle, grid)
}
export const areaPicker = (nodeId: string, draft: { areas: readonly AdventureArea[]; area: AdventureArea }) => {
  const root = element("div", "", "area-picker")
  const head = element("div", label("chooseArea"), "area-intro")
  head.append(action("area-help", label("areaHelp"), () => help(root, draft.area)))
  const options = element("div", "", "area-options")
  options.setAttribute("role", "group")
  options.setAttribute("aria-label", label("chooseArea"))
  const select = (key: AdventureArea) => {
    draft.area = key
    for (const button of Array.from(options.querySelectorAll("button")))
      button.setAttribute("aria-pressed", String(button.dataset.routeAction === "area-" + key))
  }
  for (const key of draft.areas) {
    const card = action("area-" + key, "", () => select(key))
    card.append(emblem(key), element("span", areaName(key)))
    const points = fieldBonus(nodeId, key)
    if (points) {
      const bonus = element("span", amount(points), "area-tag")
      bonus.append(target())
      card.append(bonus)
    }
    options.append(card)
  }
  select(draft.area)
  root.append(head, options)
  return root
}

const profile = (id: string) => {
  const item = element("div", "", "area-profile")
  const key = traits[id]?.[0]
  item.append(portrait(id), element("span", nameOf(id)), key ? attribute(key) : element("span", label("noAttribute")))
  return item
}
const amount = (n: number) => (n ? "+" + n : "–")
export const bonusTag = (total: number) => {
  const tag = element("span", amount(total), "duel-bonus")
  tag.prepend(target())
  return tag
}
export const showBonuses = (
  root: HTMLElement,
  area: AdventureArea,
  player: string,
  opponent: string,
  aim: number,
  otherAim: number,
  training?: import("@jcendal/digital-pet-core/domain/adventure-duel.ts").DuelTraining,
) => {
  const a = precision(player, opponent, area, aim)
  const b = precision(opponent, player, area, otherAim)
  const profiles = element("div", "", "area-grid area-profiles")
  profiles.append(profile(player), "VS", profile(opponent))
  const rows = [profiles]
  const add = (stat: keyof typeof a, text: string) => {
    const row = element("div", "", "area-grid area-" + stat)
    row.append(element("span", amount(a[stat])), element("span", text), element("span", amount(b[stat])))
    rows.push(row)
  }
  add("advantage", label("advantage"))
  add("field", fieldName(area))
  if (aim || otherAim) add("defense", label("guardBonus"))
  add("total", training ? label("precision") : label("total"))
  if (training) {
    rows.push(element("div", IntlModule.translate("gym.title"), "area-tip"))
    for (const key of ["strength", "precision", "evasion"] as const) {
      if (!training[key]) continue
      const row = element("div", "", "area-grid area-training")
      row.append(
        element("span", amount(training[key])),
        element("span", IntlModule.translate("gym." + key + "Scope")),
        element("span", "–"),
      )
      rows.push(row)
    }
  }
  if (aim || otherAim) rows.push(element("div", label("guardRule"), "area-tip"))
  showDialog(root, training ? IntlModule.translate("gym.bonuses") : label("bonuses"), ...rows)
}
