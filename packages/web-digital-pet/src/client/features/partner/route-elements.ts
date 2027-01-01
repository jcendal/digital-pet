import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { artworkToCenteredPixelArt } from "@jcendal/digital-pet-webviews/shared/pixel-artwork.ts"
import { IntlModule } from "../../../shared/i18n.ts"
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
