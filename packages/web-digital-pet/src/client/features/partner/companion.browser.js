import { IntlModule } from "../../../shared/i18n.ts"
import { symbol } from "../../presentation/symbol.ts"
import { classification } from "../dex/attributes.browser.js"
import "./companion.css"

const text = (tag, value) => {
  const item = document.createElement(tag)
  item.textContent = value
  return item
}

const routeControl = (info, navigate) => {
  const egg = info.mode === "egg"
  const control = document.createElement("button")
  control.id = "evolution-guide"
  control.append(symbol(info.icon))
  control.type = "button"
  control.onclick = egg
    ? () => document.getElementById("pet-egg")?.click()
    : () => navigate("/dex?selected=" + encodeURIComponent(info.id))
  const body = document.createElement("span")
  body.append(text("small", info.title), text("b", info.detail))
  control.append(body)
  if (!egg) control.append(symbol(info.mode === "completed" ? "check" : "next"))
  return control
}

// Keep the shared sidebar nodes alive. Its renderer updates them through animation and team changes.
export const renderCompanion = (info, navigate) => {
  const root = document.querySelector(".pet-module")
  if (!root) return
  const identity = root.querySelector(".identity")
  const progress = root.querySelector(".progress")
  const stage = root.querySelector("#stage")
  const indicators = root.querySelector("#pet-indicators")
  const toggle = root.querySelector("#adventure-toggle")
  if (!info) {
    if (!root.hasAttribute("data-companion")) return
    root.removeAttribute("data-companion")
    if (toggle) delete toggle.dataset.wait
    delete progress.dataset.key
    identity.append(stage)
    progress.querySelector(".progress-details").append(indicators)
    identity.querySelector(".companion-family")?.remove()
    progress.querySelector("#evolution-guide")?.remove()
    progress.querySelector(".hatch-label")?.remove()
    return
  }
  if (toggle && info.readyAt) {
    const minutes = Math.ceil(Math.max(0, info.readyAt - Date.now()) / 60000)
    const wait = IntlModule.translate("companion.wait", { value: minutes })
    if (toggle.dataset.wait !== wait) toggle.dataset.wait = wait
  }
  const key = JSON.stringify([IntlModule.locale, info.id, info.mode, info.icon, info.title, info.detail])
  if (progress.dataset.key === key) return
  progress.dataset.key = key
  root.dataset.companion = info.mode
  const family = document.createElement("div")
  family.className = "companion-family"
  family.append(stage)
  const attr = info.mode !== "egg" && classification(info.id, true)
  if (attr) family.append(attr)
  identity.querySelector(".companion-family")?.remove()
  identity.append(family, indicators)
  identity.toggleAttribute("data-long", identity.querySelector("#name").textContent.length > 19)
  progress.querySelector("#evolution-guide")?.remove()
  progress.querySelector(".hatch-label")?.remove()
  if (info.mode === "egg") {
    const label = text("span", IntlModule.translate("team.hatching"))
    label.className = "hatch-label"
    progress.append(label)
  }
  progress.append(routeControl(info, navigate))
}
