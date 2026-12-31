import { button, el, t } from "../../src/client/features/dex/elements.browser.js"
import { mapLayout } from "./layout.ts"
import "./map.css"

const width = 172
const height = 56
const pitch = 300
const step = 64
const margin = 28
const ns = "http://www.w3.org/2000/svg"

export const createMap = ({ entries, stage, name, image, select, label, detail }) => {
  const { columns, rows, positions } = mapLayout(entries)
  const content = el("div", "atlas")
  const heading = el("div", "atlas-stages")
  const canvas = el("div", "atlas-graph")
  const lines = document.createElementNS(ns, "svg")
  lines.setAttribute("aria-hidden", "true")
  const fullWidth = (columns.length - 1) * pitch + width + 2 * margin
  const fullHeight = rows * step
  lines.setAttribute("viewBox", `0 0 ${fullWidth} ${fullHeight}`)
  lines.setAttribute("preserveAspectRatio", "none")
  content.style.width = `${fullWidth}px`
  canvas.style.height = `${fullHeight}px`
  canvas.append(lines)
  content.append(heading, canvas)
  const horizontal = (value) => `${(100 * value) / fullWidth}%`
  const cards = new Map()
  const links = []
  const point = (key) => {
    const { column, row } = positions.get(key)
    return { x: margin + column * pitch, y: Math.round(row * step) }
  }
  for (const [i, column] of columns.entries()) {
    const title = el("span", "", stage(i), el("small", "", String(column.length)))
    title.style.left = horizontal(margin + i * pitch)
    title.style.width = horizontal(width)
    heading.append(title)
    for (const entry of column) {
      const { key } = entry
      const { x, y } = point(key)
      const card = button(
        "node",
        () => select(key),
        "atlas-node",
        image(entry),
        el("span", "", el("b", "", name(entry)), el("small", "", entry.node.id)),
      )
      card.title = [name(entry), stage(i), entry.node.id].join(" · ")
      Object.assign(card.style, {
        left: horizontal(x),
        top: `${y - height / 2}px`,
        width: horizontal(width),
        height: `${height}px`,
      })
      cards.set(key, card)
      canvas.append(card)
      for (const route of entry.routes) {
        if (!positions.has(route.id)) continue
        const target = point(route.id)
        const line = document.createElementNS(ns, "path")
        if (route.goal !== "natural") line.classList.add("conditional")
        if (target.x > x + pitch) line.classList.add("jump")
        lines.append(line)
        links.push({ line, from: key, to: route.id })
      }
    }
  }
  const focus = (entry) => {
    for (const item of cards.values()) {
      item.removeAttribute("data-state")
      item.removeAttribute("aria-current")
    }
    for (const { line, from, to } of links) {
      const active = entry.key === from || entry.key === to
      line.classList.toggle("active", active)
      if (active) {
        lines.append(line)
        cards.get(from === entry.key ? to : from).dataset.state = from === entry.key ? "next" : "previous"
      }
    }
    const selected = cards.get(entry.key)
    selected.dataset.state = "selected"
    selected.setAttribute("aria-current", "true")
    const strip = el("div", "atlas-links")
    const group = (title, items) => {
      const section = el("div", "", el("b", "", `${title} · ${items.length}`))
      for (const { key, route } of items) {
        const item = entries.get(key)
        if (!item) continue
        const choice = button("neighbor", () => select(key), "", image(item))
        choice.title = [name(item), key, route && detail(route)].filter(Boolean).join(" · ")
        choice.setAttribute("aria-label", choice.title)
        section.append(choice)
      }
      return section
    }
    strip.append(
      group(
        label("origins"),
        entry.parents.map((key) => ({ key })),
      ),
      el("strong", "", name(entry)),
      group(
        t("routes"),
        entry.routes.map((route) => ({ key: route.id, route })),
      ),
    )
    return { selected, strip }
  }
  let previousOverview
  const resize = (percent, viewport) => {
    content.style.setProperty("--inverse", String(100 / percent))
    const overview = percent <= 20
    if (previousOverview !== overview) {
      previousOverview = overview
      content.classList.toggle("overview", overview)
      for (const { line, from, to } of links) {
        const start = point(from)
        const end = point(to)
        const dx = overview ? width * 0.32 : 0
        const x = start.x + width - dx
        const target = end.x + dx
        const bend = (target - x) * 0.48
        line.setAttribute("d", `M${x} ${start.y} C${x + bend} ${start.y} ${target - bend} ${end.y} ${target} ${end.y}`)
      }
    }
    content.style.zoom = String(percent / 100)
    content.style.width = overview
      ? `${Math.max(fullWidth, ((viewport.clientWidth - 12) * 100) / percent)}px`
      : `${fullWidth}px`
  }
  return { content, focus, resize, fullWidth, fullHeight }
}
