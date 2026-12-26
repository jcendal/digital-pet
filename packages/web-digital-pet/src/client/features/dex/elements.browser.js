import { IntlModule as core } from "@jcendal/digital-pet-core/i18n"
import "./profile.css"
import { digitamaArtworkForOrigin } from "@jcendal/digital-pet-animation/render/digitama-artwork.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { IntlModule as views } from "@jcendal/digital-pet-webviews/i18n"
import { artworkToCenteredPixelArt } from "@jcendal/digital-pet-webviews/shared/pixel-artwork.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { webAsset } from "../../platform/assets.ts"

const paths = {
  strength:
    "M0 5H2V3H3V2H5V3H6V7H10V3H11V2H13V3H14V5H16V11H14V13H13V14H11V13H10V9H6V13H5V14H3V13H2V11H0ZM3 4H4V12H3ZM12 4H13V12H12Z",
  evasion:
    "M0 2h5v2H0ZM1 6h3v2H1ZM6 4h4V3h3V2h3v4h-2v1h-4v1h4v1h-2v1H8v1h3v1H9v2H5v1H2v-1H1v-3h2V9h1V7h2ZM7 5v1H6v2h1V7h1V6h3V5Z",
  check: "M0 5H2V7H4V9H6V7H8V5H10V3H12V1H14V5H12V7H10V9H8V11H6V13H4V11H2V9H0Z",
  back: "M10 1h2v3h-2v2H8v2H6v1h2v2h2v2h2v3h-2v-2H8v-2H6v-2H4V7h2V5h2V3h2Z",
  next: "M4 1h2v2h2v2h2v2h2v3h-2v2H8v2H6v2H4v-3h2v-2h2V9h2V8H8V6H6V4H4Z",
  heart: "M1 3h2V1h4v2h2V1h4v2h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z",
  flag: "M2 1h2v1h4v1h5V2h2v8h-2v1H8v-1H4v5H2z",
  lock: "M5 0h6v2h2v5h2v9H1V7h2V2h2zm0 7h6V2H5zm2 2v4h2V9Z",
  map: "M0 3h2V2h2V1h2v1h2v1h2V2h2V1h4v13h-3v1h-3v1H8v-1H6v-1H4v1H0zm2 2v7h2V4zm5 0v7h2V5zm5-1v8h2V3h-2Z",
  shell:
    "M6 0h4v1H6ZM4 1h2v2H4ZM10 1h2v2h-2ZM3 3h1v2H3ZM12 3h1v2h-1ZM2 5h1v3H2ZM13 5h1v3h-1ZM1 8h1v4H1ZM14 8h1v4h-1ZM2 12h1v2H2ZM13 12h1v2h-1ZM3 14h2v1H3ZM11 14h2v1h-2ZM5 15h6v1H5ZM7 6h2v2h2v2H9v2H7v-2H5V8h2Z",
  cup: "M3 0h10v2h3v6h-3v1h-2v2H9v2h4v2H3v-2h4v-2H5V9H3V8H0V2h3zM2 4v2h1V4zm11 0v2h1V4z",
  glass: "M3 1h7v2h2v7h-1v1h2v2h2v2h-3v-2h-2v-2H3v-1H1V3h2zm1 2v1H3v5h6V8h1V3z",
}

export const stageName = (entry) =>
  entry.stageKey && IntlModule.locale !== "en" ? core.translate(entry.stageKey) : entry.stage
export const t = (k) => IntlModule.translate("guide." + k)
export const text = (k) => views.translate(k)
export const el = (tag, cls = "", ...children) => {
  const item = document.createElement(tag)
  item.className = cls
  for (const child of children) if (child !== undefined && child !== null) item.append(child)
  return item
}
const svg = (d, cls) => {
  const ns = "http://www.w3.org/2000/svg"
  const image = document.createElementNS(ns, "svg")
  image.setAttribute("class", cls)
  image.setAttribute("viewBox", "0 0 16 16")
  image.setAttribute("aria-hidden", "true")
  const path = document.createElementNS(ns, "path")
  path.setAttribute("d", d)
  path.setAttribute("fill", "currentColor")
  path.setAttribute("fill-rule", "evenodd")
  image.append(path)
  return image
}
const portraits = new Map()
export const portrait = (id, origin) => {
  const key = origin ?? id
  if (!portraits.has(key)) {
    const node = DIGIMON_CATALOG.byId.get(id)
    const frame = digitamaArtworkForOrigin(origin) ?? MONSTER_FRAME_CATALOG.get(node.sprite, "walk_1")
    portraits.set(key, artworkToCenteredPixelArt(frame?.content ?? "", 16))
  }
  const { path, viewBox } = portraits.get(key)
  const art = svg(path, "portrait-art")
  art.dataset.monsterId = id
  if (origin) art.dataset.eggOrigin = origin
  art.dataset.lcdBox = viewBox
  art.setAttribute("viewBox", viewBox)
  return art
}
export const sprite = (entry) =>
  entry?.discovered
    ? portrait(entry.id)
    : svg("M5 3h6v1H5zM4 4h2v2H4zM10 4h2v3h-2zM8 7h3v1H8zM7 8h2v3H7zM7 13h2v2H7z", "portrait-art")
export const icon = (k) => svg(paths[k], "symbol " + k)
export const token = (k, label) => el("span", "token", icon(k), label)
export const button = (name, click, cls = "btn", ...children) => {
  const item = el("button", cls, ...children)
  item.type = "button"
  item.dataset.action = name
  item.addEventListener("click", click)
  return item
}
export const action = (key, click, image) => button(key, click, "btn cta", token(image, t(key)))
export const link = (key, click, count = "") =>
  button(key, click, "link", t(key), el("span", "token", count, icon("next")))
export const heading = (title, extra = "") => el("h3", "bar", title, el("small", "", extra))
export const line = (left, right) => el("div", "line", el("span", "", left), el("span", "", right))
export const note = (label) => el("p", "note", label)
export const list = (...rows) => el("div", "route-list", ...rows)
export const hero = (entry, title, sub, extra, origin) =>
  el(
    "div",
    "identity",
    el(
      "div",
      "portrait" + (entry?.discovered ? "" : " mystery"),
      origin && entry?.discovered ? portrait(entry.id, origin) : sprite(entry),
    ),
    el("div", "lead detail-name", el("small", "", sub), el("h2", "name", title), extra ? el("small", "", extra) : null),
  )
export const combatStats = (stats) =>
  el(
    "dl",
    "combat-stats",
    ...["strength", "evasion"].map((key) => {
      const fill = el("span")
      fill.style.width = stats[key] + "%"
      const meter = el("span", "stat-meter", fill)
      meter.setAttribute("aria-hidden", "true")
      return el(
        "div",
        "stat-" + key,
        el("dt", "token", icon(key), text("dexClient." + key)),
        el("dd", "", el("span", "stat-value", String(stats[key])), meter),
      )
    }),
  )
export const row = (entry, name, subtitle, click, count = "", active = false) => {
  const item = button(
    "record",
    click,
    "record" + (active ? " tracked" : "") + (entry?.discovered ? "" : " unknown"),
    sprite(entry),
    el("span", "lead", el("b", "entry-name", name), subtitle ? el("small", "", subtitle) : null),
    count ? el("span", "count", count) : null,
    icon(active ? "flag" : "next"),
  )
  if (active) {
    item.setAttribute("aria-current", "true")
    item.append(el("span", "sr", t("following")))
  }
  return item
}
export const regionTile = (region, earned = true) => {
  const place = getRegion(region)
  const img = el("img", "zone")
  img.alt = ""
  img.src = webAsset("/regions/" + place.defaultLocationId + "/scene.svg")
  return el(
    "div",
    "tile",
    el("span", "token", img, place.name),
    earned ? el("span", "ok", icon("check"), el("span", "sr", t("done"))) : el("small", "", t("missing")),
  )
}
