import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { afterFight, initialEffects, takeSupply } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  fullShelter,
  linkedFork,
  type RouteOption,
  routeLanes,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { getLocation } from "@jcendal/digital-pet-fields/application/world.ts"
import { artworkToCenteredPixelArt } from "@jcendal/digital-pet-webviews/shared/pixel-artwork.ts"
import { choices, completedStops, type Journey } from "../../../domain/adventure/journey.ts"
import type { TripPreview } from "../../../domain/adventure/preview.ts"
import type { JourneyOwner } from "../../../domain/pet/experience-upgrade.ts"
import { formOf, WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { webAsset } from "../../platform/assets.ts"
import { lifeMeter } from "./route-lives.ts"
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
export const portrait = (id: string) => {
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
export const stopName = (option: RouteOption) => (option.kind === "fight" ? nameOf(option.nodeId) : label(option.kind))
const icon = (option: RouteOption) => {
  if (option.kind === "fight") return portrait(option.nodeId)
  const item = element("span", option.kind === "data" ? "◆" : "", "route-item")
  if (option.kind === "reward") {
    const chest = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    chest.setAttribute("viewBox", "0 0 16 16")
    for (const [fill, d] of [
      ["currentColor", "M3 2h10v1h2v2h1v9H0V5h1V3h2Z"],
      ["var(--chest, var(--lcd))", "M3 3h10v1h1v3H2V4h1ZM1 9h14v4H1Z"],
      ["currentColor", "M3 3h1v10H3ZM12 3h1v10h-1ZM6 6h4v5H6Z"],
      ["var(--key, var(--lcd))", "M7 7h2v3H7ZM5 4h6v1H5Z"],
    ] as const) {
      const path = document.createElementNS(chest.namespaceURI, "path")
      path.setAttribute("d", d)
      path.setAttribute("fill", fill)
      chest.append(path)
    }
    item.append(chest)
  } else if (option.kind !== "data") {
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
type Row = { lanes: number[]; selected?: number }
const pathBetween = (upper: Row, lower: Row, linked: boolean) => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  path.setAttribute("viewBox", "0 0 100 30")
  path.setAttribute("preserveAspectRatio", "none")
  path.setAttribute("aria-hidden", "true")
  if (linked) {
    for (const x of lower.lanes) {
      const line = document.createElementNS(path.namespaceURI, "path")
      line.setAttribute("d", "M" + x + " 30V0")
      line.setAttribute("vector-effect", "non-scaling-stroke")
      if (lower.selected !== undefined)
        line.setAttribute("class", lower.selected !== x ? "bypassed" : upper.selected === x ? "traveled" : "accessible")
      path.append(line)
    }
    return path
  }
  for (const [row, y] of [
    [upper, 0],
    [lower, 30],
  ] as const) {
    for (const x of row.lanes) {
      const line = document.createElementNS(path.namespaceURI, "path")
      line.setAttribute("d", "M" + x + " " + y + "L50 15")
      line.setAttribute("vector-effect", "non-scaling-stroke")
      if (row.selected !== undefined) line.setAttribute("class", row.selected === x ? "traveled" : "bypassed")
      path.append(line)
    }
  }
  return path
}

export const signed = (n: number) => (n > 0 ? "+" : "") + n + " XP"

export const positionRoute = (panel: HTMLElement, destination?: RouteOption) => {
  const map = panel.querySelector<HTMLElement>(".route-map")
  const marker = map?.querySelector<HTMLElement>("[data-here]")
  if (!map || !marker) return
  const track = map.querySelector<HTMLElement>(".route-track")
  const previous = track?.querySelector<HTMLElement>("[data-previous]")
  const recenter = action("center", "◎", () => center())
  recenter.classList.add("route-center")
  recenter.setAttribute("aria-label", label("center"))
  recenter.hidden = true
  map.after(recenter)
  // Center the occupied and upcoming rows as one unit. The first and last
  // pairs clamp to the scroll limits, so the camera can travel less than a row.
  const camera = (tile: HTMLElement) => {
    const row = tile.closest<HTMLElement>(".route-row")
    if (!row) return 0
    const above = track?.querySelector<HTMLElement>('[data-step="' + (Number(row.dataset.step) + 1) + '"]')
    const top = above?.offsetTop ?? row.offsetTop
    const bottom = row.offsetTop + row.offsetHeight
    const desired = (bottom + top - map.clientHeight) / 2
    return Math.round(Math.max(0, Math.min(map.scrollHeight - map.clientHeight, desired)))
  }
  let target = 0
  const center = () => {
    target = camera(marker)
    map.scrollTop = target
    recenter.hidden = true
  }
  center()
  map.addEventListener("scroll", () => {
    recenter.hidden = Math.abs(map.scrollTop - target) < 24
  })
  const resize = new ResizeObserver(center)
  resize.observe(map)
  if (destination && previous && track && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const from = previous.getBoundingClientRect()
    const to = marker.getBoundingClientRect()
    const dx = from.left + from.width / 2 - to.left - to.width / 2
    const dy = from.top - to.top
    const timing = { duration: 420, easing: "cubic-bezier(.42,0,.25,1)" }
    const landing = element("div", "", "route-tile route-landing")
    landing.setAttribute("aria-hidden", "true")
    landing.append(icon(destination), element("span", stopName(destination).split(" (")[0]))
    landing.style.left = to.left - map.getBoundingClientRect().left + to.width / 2 + "px"
    landing.style.top = to.top - track.getBoundingClientRect().top + "px"
    track.append(landing)
    landing.animate([{ opacity: 1, offset: 0.5 }, { opacity: 0 }], { ...timing, fill: "forwards" })
    const distance = camera(previous) - target
    // A second tap on the same spot must not choose a newly arriving fork.
    const actions = panel.querySelectorAll<HTMLButtonElement>(".route-row button, .route-choice")
    const lock = (value: boolean) =>
      actions.forEach((button) => {
        button.inert = value
      })
    lock(true)
    const travel = track.animate([{ transform: "translateY(" + -distance + "px)" }, { transform: "none" }], timing)
    const unlock = () => {
      landing.remove()
      lock(false)
    }
    previous.animate([{ opacity: 0 }, { opacity: 0.88 }], timing)
    travel.oncancel = unlock
    travel.onfinish = unlock
    const junction = marker.closest(".route-linked")
      ? 0
      : map.clientWidth / 2 - (to.left - map.getBoundingClientRect().left + to.width / 2)
    marker.animate(
      [
        { transform: "translate(" + dx + "px," + dy + "px)" },
        { transform: "translate(" + junction + "px," + dy / 2 + "px)" },
        { transform: "none" },
      ],
      timing,
    )
  }
  return () => resize.disconnect()
}

export const routeMap = (
  panel: HTMLElement,
  owner: JourneyOwner,
  route: TripPreview | Journey,
  select?: (i: number) => void,
) => {
  const trip = "phase" in route ? route : undefined
  const place = getLocation(owner.worldVisit.locationId)
  const { plan } = route
  const last = trip?.history.at(-1)
  const before = last?.changes[0]
  const concealed = trip && (trip.phase.kind === "result" || trip.phase.kind === "reveal") && before
  const id = concealed ? before.from : owner.currentNodeId
  const goal = concealed ? before.goal : WEB_EXPERIENCE.goals[formOf(owner).stage]
  const gauge = concealed ? goal : owner.xp.gauge
  const stops = plan.stops.map((stop, index) => ({ stop, index })).filter(({ stop }) => stop.kind !== "view")
  const reached = trip ? completedStops(trip) : []
  const completed = reached.length
  const top = element("header")
  top.append(element("strong", place.name), element("span", completed + " / " + (stops.length - 1), "route-count"))
  // Do not create a name, tooltip or sprite until the final decision is playable.
  const finalStep = plan.stops.length - 1
  const reveal =
    trip &&
    (trip.step > finalStep ||
      (trip.step === finalStep &&
        (trip.phase.kind === "choice" || last?.step === finalStep || trip.phase.kind === "summary")))
  const finale = reveal ? plan.stops[finalStep]?.options[0] : undefined
  const location = element("div", "", "route-location")
  if (finale?.kind === "fight") {
    const objective = element(
      "span",
      (plan.extreme && finale.role === "boss" ? "⚠ " : finale.role === "boss" ? "★ " : "") +
        label(finale.role) +
        " · " +
        nameOf(finale.nodeId),
    )
    objective.title = objective.textContent ?? ""
    location.append(objective)
  } else if (finale?.kind === "reward") location.append(element("span", label("reward")))
  else location.append(element("span", label("title")))
  const effects = trip?.effects ?? initialEffects(true)
  if (effects.shield) {
    const guard = element("b", "", "route-guard")
    guard.setAttribute("role", "img")
    guard.setAttribute("aria-label", label("guard"))
    guard.title = label("guard")
    location.append(guard)
  }
  if (effects.boostRemaining) location.append(element("b", label("multiplier") + " · " + effects.boostRemaining))
  if (effects.lives !== undefined) location.append(lifeMeter(effects.lives))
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
  const track = element("div", "", "route-track")
  map.append(track)
  viewport.append(background, map)
  const available = trip ? choices({ partner: owner, trip }, Date.now()) : []
  let lower: Row | undefined
  // Replay consumed effects from receipts so a substituted supply does not
  // revert to the plan's default pair on resume or after using a shield.
  let replay = initialEffects(effects.lives !== undefined)
  for (const [position, { stop, index }] of stops.entries()) {
    const row = element("div", "", "route-row")
    const active = index === trip?.step && available.length > 0
    const visited = reached[position - 1]
    const linked = !!linkedFork(plan, index)
    const paths = routeLanes(plan, index, index === trip?.step ? effects : replay, reached[position - 2])
    const options = paths.map((item) => item.option)
    if (linked) row.classList.add("route-linked")
    const lanes = options.length === 2 ? [25, 75] : [50]
    const chosen = visited
      ? options.findIndex(
          (o) =>
            o.kind === visited.option.kind &&
            (o.kind !== "data" || (visited.option.kind === "data" && visited.option.amount === o.amount)) &&
            (o.kind !== "fight" || (visited.option.kind === "fight" && visited.option.nodeId === o.nodeId)),
        )
      : 0
    const here: Row = { lanes, ...(position <= completed ? { selected: lanes[chosen] } : {}) }
    if (lower) track.prepend(pathBetween(here, lower, linked))
    lower = here
    row.dataset.step = String(position)
    if (stop.kind === "final") row.classList.add("route-final")
    for (const i of lanes.keys()) {
      const option = options[i]
      const accessible = paths[i]?.reachable !== false
      const choice = linked ? 0 : i
      const tile = active && accessible && select ? action("node-" + choice, "", () => select(choice)) : element("div")
      if (panel.dataset.phase === "decision" && index === trip?.step && accessible) tile.classList.add("route-upcoming")
      if (!accessible) tile.classList.add("bypassed")
      tile.classList.add("route-tile")
      if (tile instanceof HTMLButtonElement && option && fullShelter(option, effects)) tile.disabled = true
      if (
        trip?.phase.kind === "summary" &&
        trip.phase.reason === "defeat" &&
        index === trip?.step &&
        option?.kind === "fight" &&
        last?.option.kind === "fight"
      ) {
        tile.classList.add(option.nodeId === last.option.nodeId ? "route-defeated" : "bypassed")
      }
      if (stop.kind === "final" && !reveal) {
        tile.classList.add("route-mystery")
        tile.setAttribute("role", "img")
        tile.setAttribute("aria-label", IntlModule.translate("petStore.unknownDestination"))
        tile.textContent = "?"
      } else if (i === chosen && position === completed) {
        tile.dataset.here = "true"
        tile.append(portrait(id), element("span", nameOf(id)))
      } else {
        if (position <= completed) tile.classList.add(i === chosen ? "visited" : "bypassed")
        if (i === chosen && position === completed - 1) tile.dataset.previous = "true"
        if (option) {
          const fullName = stopName(option)
          tile.append(icon(option), element("span", fullName.split(" (")[0]))
          tile.title = fullName
        } else tile.append(element("span", label("origin")))
      }
      row.append(tile)
    }
    track.prepend(row)
    if (visited) {
      replay =
        visited.option.kind === "fight"
          ? afterFight(replay, visited.outcome === "opponent")
          : takeSupply(replay, visited.option.kind)
    }
  }
  panel.append(top, location, status, meter, viewport)
  return available
}
