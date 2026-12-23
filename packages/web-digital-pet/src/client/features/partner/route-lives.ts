import type { Lives } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { IntlModule } from "../../../shared/i18n.ts"

const ns = "http://www.w3.org/2000/svg"
export const heart = (filled: boolean) => {
  const svg = document.createElementNS(ns, "svg")
  svg.setAttribute("viewBox", "0 0 11 10")
  svg.setAttribute("class", filled ? "route-heart filled" : "route-heart")
  svg.setAttribute("aria-hidden", "true")
  const layer = (d: string, fill: string) => {
    const path = document.createElementNS(ns, "path")
    path.setAttribute("d", d)
    path.setAttribute("fill", fill)
    svg.append(path)
  }
  layer("M2 0H5V1H6V0H9V1H10V2H11V5H10V6H9V7H8V8H7V9H6V10H5V9H4V8H3V7H2V6H1V5H0V2H1V1H2Z", "currentColor")
  layer("M2 1H5V2H6V1H9V2H10V5H9V6H8V7H7V8H6V9H5V8H4V7H3V6H2V5H1V2H2Z", "var(--heart-fill)")
  if (filled) {
    layer("M9 3H10V5H9V6H8V7H7V8H6V9H5V8H4V7H6V6H7V5H8V4H9Z", "var(--heart-shadow, currentColor)")
    layer("M2 2H4V3H3V4H2Z", "var(--lcd)")
  }
  return svg
}
export const lifeMeter = (count: Lives) => {
  const meter = document.createElement("b")
  meter.className = "route-lives"
  const title = IntlModule.translate("route.lives")
  meter.setAttribute("role", "img")
  meter.setAttribute("aria-label", title + " " + count + " / 2")
  meter.append(title, heart(count > 0), heart(count > 1))
  return meter
}
