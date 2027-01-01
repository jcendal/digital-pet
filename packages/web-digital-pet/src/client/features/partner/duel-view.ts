import { duelEffects, type Effect } from "@jcendal/digital-pet-animation/sequences/duel-effects.ts"
import type { Duel, Exchange, Order } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import type { Lives } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import type { BattleSide } from "@jcendal/digital-pet-core/domain/combat.ts"
import { type AdventureArea, precision } from "../../../domain/adventure/area.ts"
import { currentScene } from "../theme/controller.ts"
import { areaLabel, bonusTag, markAttribute, showBonuses } from "./area-view.ts"
import { action, element, label, nameOf } from "./route-elements.ts"
import { lifeMeter } from "./route-lives.ts"
import "./duel.css"

const ns = "http://www.w3.org/2000/svg"
const icons = {
  attack:
    "M13 1h2v4l-7 7-1-1 6-7V3h-1l-6 7-1-1 6-8zM2 7h2v1h1v1h1v1h1v1h1v1h1v2H7v-1H6v-1H5v1H4v1H3v1H1v-2h1v-1h1v-1h1v-1H3V9H2z",
  guard: "M6 1h4v1h3v1h2v6h-1v2h-2v2h-2v1H9v1H7v-1H6v-1H4v-2H2V9H1V3h2V2h3zM6 4H3v5h2v2h2v1h1V3H6z",
  auto: "M1 3h2v1h1v1h2v1h1v1h1v2H7v1H6v1H4v1H3v1H1zM8 3h2v1h1v1h2v1h1v1h1v2h-1v1h-1v1h-2v1h-1v1H8z",
  heavy: "M7 1h6L9 6h5L5 16l2-7H2z",
}
const icon = (name: keyof typeof icons) => {
  const svg = document.createElementNS(ns, "svg")
  const path = document.createElementNS(ns, "path")
  svg.setAttribute("viewBox", "0 0 16 16")
  svg.setAttribute("aria-hidden", "true")
  path.setAttribute("d", icons[name])
  path.setAttribute("fill", "currentColor")
  path.setAttribute("fill-rule", "evenodd")
  svg.append(path)
  return svg
}
export const overlay = (artwork: string, effects: Effect[]) => {
  const svg = document.querySelector<SVGSVGElement>("#artwork")
  if (!svg || !effects.some((effect) => effect.guard || effect.travel !== undefined || effect.charge !== undefined))
    return false
  const scene = currentScene(svg)
  const width = svg.viewBox.baseVal.width
  let touch = false
  const paints = new Map<string, string>()
  for (const effect of effects) {
    const result = duelEffects(width, artwork, scene, effect)
    touch ||= result.touch
    for (const { x, y, color, opacity } of result.pixels) {
      const key = color + " " + opacity
      paints.set(key, (paints.get(key) ?? "") + "M" + x + " " + y + "h1v1h-1z")
    }
  }
  const group = document.createElementNS(ns, "g")
  group.setAttribute("data-duel-effect", "")
  for (const [key, d] of paints) {
    const path = document.createElementNS(ns, "path")
    const [color, opacity] = key.split(" ")
    path.style.fill = color ?? "currentColor"
    path.setAttribute("opacity", opacity ?? "1")
    path.setAttribute("d", d)
    group.append(path)
  }
  svg.append(group)
  return touch
}

export const createDuelView = (
  player: string,
  opponent: string,
  lives: Lives | undefined,
  submit: (order: Order | "auto" | "skip") => void,
  exit?: () => void,
  area?: AdventureArea,
) => {
  const root = document.querySelector<HTMLElement>(".pet-module")
  const content = root?.querySelector<HTMLElement>("#content")
  const header = root?.querySelector<HTMLElement>(".pet-header")
  if (!root || !content || !header) throw new Error("Missing battle screen")
  const toolbar = element("div", "", "duel-tools")
  const auto = action("auto", label("auto"), () => submit("auto"))
  auto.prepend(icon("auto"))
  toolbar.append(auto)
  let exitTimer: number | undefined
  const leave = exit ? action("exit", label("exit"), exit) : undefined
  if (leave) {
    leave.hidden = true
    toolbar.append(leave)
  } else toolbar.append(action("skip", label("skip"), () => submit("skip")))
  const lineup = element("div", "", "duel-lineup")
  let current: Duel | undefined
  const inspect = area
    ? action("bonuses", "", () => {
        if (current)
          showBonuses(
            lineup,
            area,
            player,
            opponent,
            current.fighters.player.aim,
            current.fighters.opponent.aim,
            current.training,
          )
      })
    : undefined
  inspect?.setAttribute("aria-label", label("bonuses"))
  const controls = element("div", "", "duel-console")
  const orders = element("div", "", "duel-orders")
  const turn = element("div", "", "duel-turn")
  const recap = element("div", "", "duel-recap")
  const announce = element("span", "", "duel-announcement")
  announce.setAttribute("role", "status")
  const caption = root.querySelector("#battle-caption")
  caption?.setAttribute("aria-live", "off")
  let announced = 0
  const commands = ["attack", "defend", "heavy"] as const
  const buttons = commands.map((name) => {
    const key = name === "defend" ? "guard" : name
    const button = action(key, label(name), () => submit(key))
    button.prepend(icon(key))
    orders.append(button)
    return button
  })
  const names = { player: nameOf(player), opponent: nameOf(opponent) }
  const sides = ["player", "opponent"] as const
  const score = (duel: Duel, exchange?: Exchange, cursor = 0) => {
    current = duel
    lineup.replaceChildren()
    if (inspect) lineup.append(inspect)
    for (const side of sides) {
      const box = element("div")
      const { hits, guards } = duel.fighters[side]
      const points = element("span", "", "duel-points")
      const scored =
        hits +
        (exchange?.strikes
          .slice(0, cursor)
          .filter((s) => s.shooter === side && (s.result === "hit" || s.result === "break")).length ?? 0)
      const left = guards - Number(exchange?.orders[side] === "guard")
      for (let j = 0; j < 3; j++) points.append(element("i", "", j < scored ? "scored" : ""))
      for (let j = 0; j < 2; j++) {
        const shield = icon("guard")
        shield.classList.toggle("spent", j >= left)
        points.append(shield)
      }
      points.setAttribute("role", "img")
      points.setAttribute(
        "aria-label",
        names[side] + " · " + label("hits") + " " + scored + " · " + label("defenses") + " " + left,
      )
      const title = element("strong", names[side])
      if (area) {
        const self = side === "player"
        const id = self ? player : opponent
        markAttribute(title, id, !self)
        const spentAim = exchange?.strikes.slice(0, cursor).some((shot) => shot.shooter === side)
        const { total } = precision(id, self ? opponent : player, area, spentAim ? 0 : duel.fighters[side].aim)
        if (total) {
          points.append(bonusTag(total))
          points.setAttribute(
            "aria-label",
            points.getAttribute("aria-label") + " · " + label("precision") + " +" + total,
          )
        }
      }
      box.append(title, points)
      lineup.append(box)
    }
  }
  const summary = (exchange: Exchange | undefined, side: BattleSide) => {
    if (!exchange) return ""
    const order = exchange.orders[side]
    if (order === "guard") return label("defend")
    const shot = exchange.strikes.find((s) => s.shooter === side)
    return shot ? label(order) + " · " + label(shot.result) : ""
  }
  const status = (duel: Duel, exchange?: Exchange) => {
    window.clearTimeout(exitTimer)
    if (leave) leave.hidden = true
    turn.replaceChildren(
      element("span", label("round") + " " + duel.round),
      element("span", label(duel.first === "player" ? "first" : "rivalFirst")),
    )
    if (!exchange || exchange.next.round === announced) return
    announced = exchange.next.round
    recap.replaceChildren(...sides.map((side) => element("span", summary(exchange, side))))
    announce.textContent = sides
      .map(
        (side) =>
          names[side] +
          " · " +
          summary(exchange, side) +
          " · " +
          label("hits") +
          " " +
          exchange.next.fighters[side].hits,
      )
      .join(". ")
  }
  const setAuto = (value: boolean) => auto.setAttribute("aria-pressed", String(value))
  const enable = (ready: boolean, guards: number) => {
    if (inspect) inspect.disabled = !ready
    for (const button of buttons) {
      const spent = button.dataset.routeAction === "guard" && !guards
      button.disabled = !ready || spent
      button.classList.toggle("spent", spent)
    }
    if (ready && document.activeElement === document.body) buttons[0]?.focus({ preventScroll: true })
  }
  root.classList.add("dueling")
  controls.append(recap, turn, orders, announce)
  content.append(lineup, controls)
  header.append(toolbar)
  const location = root.querySelector("#world-location")
  const row = element("div", "", "duel-location")
  if (location && lives !== undefined) {
    location.before(row)
    if (area) row.append(areaLabel(area))
    row.append(location, lifeMeter(lives))
  }
  return {
    score,
    status,
    enable,
    setAuto,
    settling: () => {
      window.clearTimeout(exitTimer)
      if (leave) leave.hidden = true
      auto.disabled = true
      if (turn.lastElementChild) turn.lastElementChild.textContent = label("settling")
    },
    countdown: (seconds: number) => {
      let time = turn.querySelector("time")
      if (!time) {
        time = element("time")
        turn.prepend(time)
      }
      const text = String(seconds) + " s"
      if (time.textContent !== text) time.textContent = text
      time.classList.toggle("urgent", seconds <= 5)
    },
    waiting: () => {
      turn.querySelector("time")?.remove()
      if (leave)
        exitTimer = window.setTimeout(() => {
          leave.hidden = false
        }, 1500)
      if (turn.lastElementChild) turn.lastElementChild.textContent = label("waiting")
      announce.textContent = label("waiting")
    },
    remove: () => {
      window.clearTimeout(exitTimer)
      root.classList.remove("dueling")
      caption?.setAttribute("aria-live", "polite")
      if (location && row.isConnected) row.replaceWith(location)
      toolbar.remove()
      lineup.remove()
      controls.remove()
    },
  }
}
