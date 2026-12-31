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
import { svg, symbol } from "../../presentation/symbol.ts"
import { classification } from "./attributes.browser.js"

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
export const icon = (k) => (k === "cup" ? el("span", "symbol cup") : symbol(k))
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
    el(
      "div",
      "lead detail-name",
      el("small", "", sub),
      el("h2", "name", title),
      extra ? el("small", "", extra) : entry?.discovered ? classification(entry.id) : null,
    ),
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
