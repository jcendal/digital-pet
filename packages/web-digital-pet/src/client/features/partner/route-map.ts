import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import type { RouteOption, RoutePlan } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { getLocation } from "@jcendal/digital-pet-fields/application/world.ts"
import { artworkToCenteredPixelArt } from "@jcendal/digital-pet-webviews/shared/pixel-artwork.ts"
import { choices, type Journey } from "../../../domain/adventure/journey.ts"
import type { JourneyOwner } from "../../../domain/pet/experience-upgrade.ts"
import { formOf, WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { webAsset } from "../../platform/assets.ts"
import "./route.css"

export const label = (key: string) => IntlModule.translate("route." + key)
export const nameOf = (id: string) => DIGIMON_CATALOG.byId.get(id)?.nameEn ?? ""
export const element = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", cls = "") => {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
export const action = (id: string, text: string, run: () => void, primary = false) => {
  const button = element("button", text, primary ? "primary-action" : "")
  button.type = "button"
  button.dataset.routeAction = id
  button.addEventListener("click", run)
  return button
}
const portrait = (id: string) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  const node = DIGIMON_CATALOG.byId.get(id)
  const frame = node && MONSTER_FRAME_CATALOG.get(node.sprite, "walk_1")
  if (frame) {
    const art = artworkToCenteredPixelArt(frame.content, 18)
    svg.setAttribute("viewBox", art.viewBox)
    const path = document.createElementNS(svg.namespaceURI, "path")
    path.setAttribute("d", art.path)
    path.setAttribute("fill", "currentColor")
    svg.append(path)
    svg.dataset.monsterId = id
  }
  svg.setAttribute("aria-hidden", "true")
  return svg
}
const stopName = (option: RouteOption) => (option.kind === "fight" ? nameOf(option.nodeId) : label(option.kind))
const icon = (option: RouteOption) => {
  if (option.kind === "fight") return portrait(option.nodeId)
  const item = element("span", option.kind === "data" ? "◆" : "", "route-item")
  if (option.kind !== "data") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    svg.setAttribute("viewBox", "0 0 16 16")
    const path = document.createElementNS(svg.namespaceURI, "path")
    path.setAttribute("fill", "currentColor")
    path.setAttribute(
      "d",
      option.kind === "boost"
        ? "M7 1h6v2h-1v2h-2v2h4v1h-1v1h-1v1h-1v1h-1v1h-1v1H8v1H7v1H5v-2h1v-3H2V8h1V6h1V4h2V2h1Z"
        : "M6 2h2v1h1V2h2v2h-1v2h1v2h1v2h1v2h2v2H1v-2h2v-2h1V8h1V6h1V4H5V2ZM7 9v2H6v3h4v-3H9V9Z",
    )
    path.setAttribute("fill-rule", "evenodd")
    svg.append(path)
    item.append(svg)
  }
  item.dataset.kind = option.kind
  item.setAttribute("aria-hidden", "true")
  return item
}
const pathBetween = (sources: number, targets: number) => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  path.setAttribute("viewBox", "0 0 100 30")
  path.setAttribute("preserveAspectRatio", "none")
  path.setAttribute("aria-hidden", "true")
  const positions = (n: number) => (n === 2 ? [25, 75] : [50])
  for (const x of positions(sources))
    for (const y of positions(targets)) {
      const line = document.createElementNS(path.namespaceURI, "path")
      line.setAttribute("d", "M" + x + " 0L" + y + " 30")
      line.setAttribute("vector-effect", "non-scaling-stroke")
      path.append(line)
    }
  return path
}
export const signed = (n: number) => (n > 0 ? "+" : "") + n + " XP"
export const routeMap = (
  panel: HTMLElement,
  owner: JourneyOwner,
  plan: RoutePlan,
  trip: Journey | undefined,
  select: (i: number) => void,
) => {
  const place = getLocation(owner.worldVisit.locationId)
  const step = trip?.step ?? 1
  const last = trip?.history.at(-1)
  const before = last?.changes[0]
  const concealed = trip && (trip.phase.kind === "result" || trip.phase.kind === "reveal") && before
  const id = concealed ? before.from : owner.currentNodeId
  const goal = concealed ? before.goal : WEB_EXPERIENCE.goals[formOf(owner).stage]
  const gauge = concealed ? goal : owner.xp.gauge
  const top = element("header")
  top.append(
    element("strong", label("title")),
    element("span", Math.min(step, plan.stops.length) + " / " + plan.stops.length),
  )
  const location = element("div", place.name, "route-location")
  const effects = trip?.effects
  if (effects?.shield) location.append(element("b", label("shield")))
  if (effects?.boostRemaining) location.append(element("b", " ×1.5 · " + effects.boostRemaining))
  const status = element("div", "", "route-status")
  status.append(element("strong", nameOf(id)), element("span", gauge + " / " + goal + " XP"))
  const meter = element("meter")
  meter.max = goal
  meter.value = gauge
  meter.setAttribute("aria-label", "XP")
  const map = element("div", "", "route-map")
  map.tabIndex = 0
  map.setAttribute("aria-label", place.name)
  const background = element("img")
  background.alt = ""
  background.src = webAsset("/regions/" + place.id + "/scene.svg")
  const viewport = element("div", "", "route-viewport")
  viewport.append(background, map)
  const stops = plan.stops.map((stop, index) => ({ stop, index })).filter(({ stop }) => stop.kind !== "view")
  const available = trip ? choices({ partner: owner, trip }, Date.now()) : []
  const current = stops.findLast(({ index }) => index < step)?.index ?? 0
  let previous = 0
  for (const { stop, index } of stops.reverse()) {
    const row = element("div", "", "route-row")
    const active = index === step && available.length > 0
    const past = index < current
    const visited = trip?.history.find((r) => r.step === index)
    const options = active ? available.map((c) => c.option) : visited ? [visited.option] : stop.options.slice(0, 2)
    const count = index === current ? 1 : options.length || 1
    if (previous) map.append(pathBetween(previous, count))
    previous = count
    if (index === current) {
      row.dataset.here = "true"
      const marker = element("div", "", "route-tile")
      marker.append(portrait(id), element("span", nameOf(id)))
      row.append(marker)
    } else if (!options.length) row.append(element("div", label("start"), "route-tile"))
    else
      for (const [i, option] of options.entries()) {
        const tile = active ? action("node-" + i, "", () => select(i)) : element("div")
        tile.classList.add("route-tile")
        if (past) tile.classList.add("visited")
        tile.append(icon(option), element("span", stopName(option)))
        row.append(tile)
      }
    map.append(row)
  }
  panel.append(top, location, status, meter, viewport)
  const focus = map.querySelector<HTMLElement>("[data-here]")
  if (focus) {
    const center = () => {
      map.scrollTop = focus.offsetTop - map.clientHeight * 0.65 + focus.clientHeight * 0.5
    }
    requestAnimationFrame(center)
  }
  return available
}
