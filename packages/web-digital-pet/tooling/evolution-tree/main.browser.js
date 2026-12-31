import { getStageKey, STAGE_VALUES } from "@jcendal/digital-pet-core/data/stages.ts"
import { FUSIONS, fusionFor, fusionOnly } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { IntlModule as core } from "@jcendal/digital-pet-core/i18n"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import { IntlModule as intl, resolveLocale, SUPPORTED_LOCALES } from "@jcendal/digital-pet-intl"
import { button, el, icon, portrait, t, text } from "../../src/client/features/dex/elements.browser.js"
import { initVisualTheme, setVisualTheme } from "../../src/client/features/theme/controller.ts"
import { badgeName } from "../../src/client/presentation/regional-badge.ts"
import { PYRAMID } from "../../src/domain/pet/evolution-routes.ts"
import { WEB_EXPERIENCE } from "../../src/domain/pet/web-experience.ts"
import { IntlModule } from "../../src/shared/i18n.ts"
import { evolutionGraph } from "./graph.ts"
import "./tree.css"
import { createMap } from "./map.browser.js"

const url = new URL(location.href)
IntlModule.setLocale(resolveLocale(url.searchParams.get("lang"), navigator.languages))
document.documentElement.lang = IntlModule.locale
const label = (key, params) => IntlModule.translate(`tree.${key}`, params)
document.title = `${label("title")} · Digital Pet`
initVisualTheme()
await setVisualTheme("color")

const { nodes, eggs, entries, issues, origin, path } = evolutionGraph()
const stage = (value) => core.translate(`stages.${getStageKey(value)}`)
const name = (entry) => {
  if (entry.origin) {
    const region = REGIONAL_EGG_DISCOVERIES.find((item) => item.familyId === entry.origin)
    return getRegion(region.regionId).name
  }
  return entry.node.stage ? entry.node.nameJp : t("classicEgg")
}
const image = (entry) => portrait(entry.node.id, entry.origin)
const start = "4-046"
const selection = () => {
  const keys = location.hash.slice(1).split("/")
  const entry = entries.get(keys.at(-1)) ?? entries.get(start) ?? eggs[0]
  const valid =
    keys.length > 1 &&
    keys.every((key, i) => {
      const item = entries.get(key)
      return item && (!i || item.parents.includes(keys[i - 1]))
    })
  return { entry, lineage: valid ? keys : path(entry.key) }
}
const pick = (options, title) => {
  const menu = el("select")
  menu.setAttribute("aria-label", title)
  for (const [value, caption] of options) menu.add(new Option(caption, value))
  return menu
}
const setFocus = (key, lineage = []) => {
  const hash = [...lineage, key].join("/")
  if (hash === location.hash.slice(1)) render()
  else location.hash = hash
}
const language = pick(
  SUPPORTED_LOCALES.map((code) => [code, code.toUpperCase()]),
  intl.scope("intl").translate("language.label"),
)
language.value = IntlModule.locale
language.onchange = () => {
  const next = new URL(location.href)
  next.searchParams.set("lang", language.value)
  location.assign(next)
}
const header = el(
  "header",
  "",
  el("b", "brand", "Digital Pet"),
  el("h1", "", label("title")),
  el(
    "span",
    "totals",
    `${nodes.length} Digimon`,
    el("span", "", `${nodes.reduce((sum, entry) => sum + entry.routes.length, 0)} ${t("routes")}`),
  ),
  language,
)

const search = el("input")
search.type = "search"
search.placeholder = label("search")
search.setAttribute("aria-label", search.placeholder)
const stages = pick(
  [["", text("dexRender.allStages")], ...STAGE_VALUES.map((value) => [String(value), stage(value)])],
  text("dexRender.allStages"),
)
const all = [...eggs, ...nodes]
const skipsStage = (entry, id) => entries.get(id)?.node.stage > entry.node.stage + 1
const filters = {
  regional: (entry) => origin(entry.key) === "regional",
  fusionOnly: (entry) => fusionOnly(entry.key),
  fusionPairs: (entry) => Boolean(fusionFor(entry.key)),
  classic: (entry) => origin(entry.key) === "classic",
  unlinked: (entry) => origin(entry.key) === "unlinked",
  conditions: (entry) => entry.routes.some((route) => route.goal !== "natural"),
  archive: (entry) => entry.archive.length,
  alias: (entry) => entry.node.evolutionRoutes?.some((route) => route.canonicalTargetId),
  skips: (entry) => entry.routes.some((route) => skipsStage(entry, route.id)),
  issues: (entry) => issues.has(entry.key),
}
const filter = pick(
  [
    ["", text("dexRender.allRecords")],
    ...Object.entries(filters).map(([key, test]) => [key, `${label(key)} · ${all.filter(test).length}`]),
  ],
  label("filter"),
)
const count = el("small")
const list = el("div", "records")
count.setAttribute("aria-live", "polite")
const sidebar = el(
  "aside",
  "",
  el("h2", "", t("index"), count),
  el("label", "search", icon("glass"), search),
  stages,
  filter,
  list,
)
const index = button(
  "index",
  () => {
    sidebar.classList.toggle("open")
    index.setAttribute("aria-expanded", String(sidebar.classList.contains("open")))
    if (sidebar.classList.contains("open")) search.focus()
  },
  "mobile",
  icon("glass"),
  t("index"),
)
index.setAttribute("aria-expanded", "false")
const select = (key) => {
  if (mapMode && mapPercent <= 20) mapPercent = 100
  if (sidebar.classList.contains("open")) index.click()
  setFocus(key)
}
const records = new Map(
  all.map((entry) => {
    const row = button(
      "record",
      () => select(entry.key),
      "record",
      image(entry),
      el("span", "", el("b", "", name(entry)), el("small", "", `${entry.node.id} · ${stage(entry.node.stage)}`)),
      icon("next"),
    )
    return [entry.key, row]
  }),
)
const updateList = () => {
  const query = search.value.trim().toLowerCase()
  const matches = all.filter(
    (entry) =>
      (!stages.value || entry.node.stage === Number(stages.value)) &&
      (!filter.value || filters[filter.value](entry)) &&
      [entry.key, entry.node.nameJp, entry.node.nameEn, name(entry)].some((value) =>
        value.toLowerCase().includes(query),
      ),
  )
  const variants = matches.filter((entry) => entry.origin).length
  const totals = []
  if (!variants || matches.length > variants) totals.push(matches.length - variants)
  if (variants) totals.push(`${variants} ${t("variants")}`)
  count.textContent = totals.join(" + ")
  list.replaceChildren(...matches.map((entry) => records.get(entry.key)))
  list.scrollTop = 0
  if (!matches.length) list.append(el("p", "", text("dexRender.noMatchingRecordsBrTryAnotherNameId")))
}
search.oninput = stages.onchange = filter.onchange = updateList
search.onkeydown = (event) => {
  if (event.key === "Enter") list.querySelector("button")?.click()
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) index.click()
})

const viewport = el("div", "viewport")
const tree = el("div", "tree")
viewport.append(tree)
const center = (item) => item.scrollIntoView({ block: "center", inline: "center" })
let atlas
let mapMode = url.searchParams.get("view") === "map"
let mapPercent = viewport.clientWidth < 800 ? 80 : 100
let treePercent = 100
let selected
const zoom = button("center", () => scale(100), "", "100%")
let manualZoom = false
const showZoom = (percent) => {
  zoom.textContent = `${percent}%`
  minus.disabled = percent <= (mapMode ? 5 : 40)
  plus.disabled = percent >= 160
}
const scale = (percent) => {
  if (mapMode) {
    fitted = false
    mapPercent = percent
    atlas.resize(percent, viewport)
    center(selected)
  } else {
    manualZoom = true
    treePercent = percent
    tree.style.zoom = String(percent / 100)
    center(tree.querySelector(".focus"))
  }
  showZoom(percent)
}
const levels = [5, 10, 20, 30, 40, 60, 80, 100, 120, 140, 160]
const minus = button(
  "minus",
  () => scale(levels.findLast((level) => level < Number.parseInt(zoom.textContent, 10))),
  "",
  "−",
)
const plus = button("plus", () => scale(levels.find((level) => level > Number.parseInt(zoom.textContent, 10))), "", "+")
for (const control of [minus, plus]) control.setAttribute("aria-label", `${label("zoom")} ${control.textContent}`)
zoom.title = label("center")
const trail = el("nav")
trail.setAttribute("aria-live", "polite")
const switchView = button(
  "switch",
  () => {
    const next = new URL(location.href)
    if (mapMode) next.searchParams.delete("view")
    else next.searchParams.set("view", "map")
    history.replaceState(null, "", next)
    mapMode = !mapMode
    render()
  },
  "switch-view",
)
let fitted = false
const fitMap = () => {
  const ratio = Math.min(viewport.clientWidth / atlas.fullWidth, (viewport.clientHeight - 38) / atlas.fullHeight)
  scale(Math.max(1, Math.floor(ratio * 100)))
  fitted = true
}
const fit = button("fit", fitMap, "fit-map", label("fit"))
window.addEventListener("resize", () => {
  if (mapMode && fitted) fitMap()
})
const tools = el("div", "tools", index, switchView, trail, fit, el("div", "zoom", minus, zoom, plus))
const modes = el("div", "modes")
const recipes = el("div", "recipes")
const surface = el("main", "", tools, recipes, viewport, modes)
document.body.append(header, sidebar, surface)
let drag
viewport.onpointerdown = (event) => {
  if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("button")) return
  viewport.setPointerCapture(event.pointerId)
  drag = { x: event.clientX + viewport.scrollLeft, y: event.clientY + viewport.scrollTop }
}
viewport.onpointermove = (event) => {
  if (drag) viewport.scrollTo(drag.x - event.clientX, drag.y - event.clientY)
}
viewport.onlostpointercapture = () => {
  drag = undefined
}

const detail = (route) => {
  if (route.kind) return label(route.kind)
  if (route.goal === "regional") return t("regional")
  return route.conditions
    .map((c) =>
      c.badge
        ? t("badge") + " · " + badgeName(c.badge)
        : c.boss
          ? t("hunt") + " · " + name(entries.get(c.boss))
          : c.kind === "otherWin"
            ? t("otherWin")
            : c.region
              ? getRegion(c.region).name
              : c.kind === "star"
                ? `${t("star")} · ${getRegion(PYRAMID).name}`
                : `${t(c.kind === "wins" ? "explore" : c.kind === "finales" ? "distinct" : c.kind)} × ${c.required}`,
    )
    .join(" · ")
}
const card = (entry, cls, route, lineage) => {
  const badge = route && detail(route)
  const caption = name(entry)
  const body = [
    el("small", "", entry.node.id),
    image(entry),
    el("b", /\S{14}/.test(caption) ? "long" : "", caption),
    el("span", "stage", stage(entry.node.stage)),
  ]
  if (badge) body.push(el("span", route.kind ? "inactive" : "requirement", badge))
  const item =
    cls === "focus"
      ? el("div", "card focus", ...body)
      : button("focus", () => setFocus(entry.key, lineage), `card ${cls}`, ...body)
  item.title = [entry.node.nameJp, entry.node.nameEn, entry.node.id].join(" · ")
  return item
}
const children = (entry, history, archive = false) => {
  const row = el("ul", "branches")
  for (const route of archive ? entry.archive : entry.routes) {
    const id = archive ? route.targetId : route.id
    const child = entries.get(id)
    const branch = el("li", "", child ? card(child, "child", route, archive ? [] : history) : el("strong", "error", id))
    if (!archive && child && skipsStage(entry, id)) {
      const stageLabel = branch.querySelector(".stage")
      stageLabel.classList.add("skip")
      stageLabel.textContent += ` ↑${child.node.stage - entry.node.stage}`
      stageLabel.title = label("skips")
    }
    const aliases = entry.node.evolutionRoutes?.filter(
      (r) => r.canonicalTargetId && (archive ? route === r : r.canonicalTargetId === id && r.kind === "normal"),
    )
    for (const alias of aliases ?? []) {
      branch.firstChild.append(
        el("small", "alias", `${label("alias")} ${archive ? `→ ${alias.canonicalTargetId}` : alias.targetId}`),
      )
    }
    if (child && !archive && child.routes.length && !history.includes(id)) {
      const toggle = button(
        "expand",
        () => {
          const open = toggle.getAttribute("aria-expanded") === "true"
          if (open) branch.lastElementChild.remove()
          else
            branch.append(
              el(
                "div",
                "generation",
                el("div", "cost", `${WEB_EXPERIENCE.goals[child.node.stage]} XP`),
                children(child, [...history, id]),
              ),
            )
          describe(!open)
          center(toggle)
        },
        "expand",
      )
      const describe = (open) => {
        toggle.textContent = (open ? "− " : "+ ") + child.routes.length
        toggle.setAttribute("aria-expanded", String(open))
        toggle.title = label(open ? "collapse" : "expand", { name: name(child) })
        toggle.setAttribute("aria-label", toggle.title)
      }
      describe(false)
      branch.append(toggle)
    }
    row.append(branch)
  }
  return row
}
const render = (archive = false) => {
  const { entry, lineage } = selection()
  for (const row of records.values()) row.removeAttribute("aria-current")
  const active = records.get(entry.key)
  active.setAttribute("aria-current", "true")
  if (active.isConnected) active.scrollIntoView({ block: "center" })
  trail.replaceChildren(
    ...lineage
      .flatMap((key, i) => [
        icon("next"),
        button("crumb", () => setFocus(key, lineage.slice(0, i)), "", name(entries.get(key))),
      ])
      .slice(1),
  )
  // Show recipes separately. Treating a pair as two solo edges overstates reachability.
  const recipe = fusionFor(entry.key) ?? FUSIONS.find((pair) => pair.result === entry.key)
  recipes.replaceChildren()
  if (recipe) {
    const member = (id) => {
      const item = entries.get(id)
      const control = button(
        "recipe",
        () => select(id),
        "recipe",
        image(item),
        el("span", "", name(item).replaceAll("-", "‑")),
      )
      control.setAttribute("aria-current", String(id === entry.key))
      return control
    }
    recipes.append(
      el("b", "", (recipe.exclusive ? label("fusionOnly") : t("fusion")) + " · 80% XP"),
      member(recipe.parents[0]),
      "+",
      member(recipe.parents[1]),
      icon("next"),
      member(recipe.result),
    )
  }
  trail.scrollLeft = trail.scrollWidth
  fit.hidden = !mapMode
  switchView.replaceChildren(icon(mapMode ? "back" : "map"), label(mapMode ? "tree" : "map"))
  switchView.classList.toggle("atlas-toggle", mapMode)
  if (mapMode) {
    atlas ??= createMap({ entries, stage, name, image, select, label, detail })
    if (!atlas.content.isConnected) viewport.replaceChildren(atlas.content)
    const view = atlas.focus(entry)
    selected = view.selected
    modes.replaceChildren(view.strip)
    scale(mapPercent)
    return
  }
  if (!tree.isConnected) viewport.replaceChildren(tree)
  const parents = el("ul", "parents", ...entry.parents.map((key) => el("li", "", card(entries.get(key), "parent"))))
  parents.setAttribute("aria-label", label("origins"))
  const focus = card(entry, "focus")
  tree.replaceChildren()
  if (entry.parents.length) tree.append(parents)
  tree.append(focus)
  const total = archive ? entry.archive.length : entry.routes.length
  if (total) {
    const subtitle = archive
      ? t("inactive")
      : entry.node.stage
        ? `${WEB_EXPERIENCE.goals[entry.node.stage]} XP`
        : t("hatch")
    tree.append(el("div", "cost", subtitle), children(entry, lineage, archive))
  } else if (archive || !fusionFor(entry.key)) tree.append(el("div", "empty", label("none")))
  const mode = (inactive, title, n) => {
    const control = button("mode", () => render(inactive), "", title, el("b", "", String(n)))
    control.setAttribute("aria-pressed", String(archive === inactive))
    return control
  }
  modes.replaceChildren(
    mode(false, t("routes"), entry.routes.length),
    mode(true, label("archive"), entry.archive.length),
  )
  if (!manualZoom) {
    tree.style.zoom = "1"
    const compact =
      tree.offsetHeight > viewport.clientHeight ||
      (tree.offsetWidth > viewport.clientWidth && viewport.clientWidth > 600)
    treePercent = compact ? 80 : 100
    tree.style.zoom = String(treePercent / 100)
  }
  showZoom(treePercent)
  center(focus)
}
updateList()
render()
window.onhashchange = () => {
  mapMode = new URL(location.href).searchParams.get("view") === "map"
  render()
}
