;(() => {
  const view = document.getElementById("world-map-view")
  if (!view) return
  const zones = Array.from(view.querySelectorAll("[data-map-zone]"))
  const options = Array.from(view.querySelectorAll("[data-map-location]"))
  const picker = view.querySelector("#map-location-picker")
  const progress = view.querySelector("#map-progress")
  const risk = view.querySelector("#map-picker-risk")
  const traveler = view.querySelector("#map-traveler")
  const controls = view.querySelectorAll(".map-controls button")
  const tabs = Array.from(view.querySelectorAll('[role="tab"]'))
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let visited
  let current
  let preview
  let walkingTimer

  const showLevel = (id, zone) => {
    const level = view.querySelector(id)
    level.dataset.level = zone.dataset.level
    level.querySelector("use").setAttribute("href", `#map-face-${zone.dataset.level}`)
    level.querySelector("span").textContent = zone.dataset.levelName
  }
  const selectZone = (zone) => {
    preview = zone
    for (const item of zones) item.toggleAttribute("data-preview", item === zone)
    const cleared = zone.hasAttribute("data-cleared")
    view.querySelector("#map-location-name").textContent = zone === current ? visited.dataset.name : zone.dataset.name
    view.querySelector("#map-picker-name").textContent = zone.dataset.name
    view.querySelector("#map-cleared").hidden = !cleared
    view.querySelector("#map-picker-cleared").hidden = !cleared
    risk.hidden = zone === current || !zone.hasAttribute("data-risk")
    showLevel("#map-current-level", zone)
    showLevel("#map-picker-level", zone)
  }
  const showProgress = (active) => {
    progress.setAttribute("aria-pressed", String(active))
    view.querySelector("#map-world-label").hidden = active
    view.querySelector("#map-progress-label").hidden = !active
    for (const zone of zones) {
      const star = active && zone.hasAttribute("data-cleared")
      zone.querySelector(".map-boss-star").hidden = !star
      zone.toggleAttribute("data-star", star)
    }
  }
  progress.addEventListener("click", () => showProgress(progress.getAttribute("aria-pressed") !== "true"))

  const step = (direction) => {
    if (!preview || preview.disabled) return
    const index = (zones.indexOf(preview) + direction + zones.length) % zones.length
    selectZone(zones[index])
  }
  view.querySelector("#map-prev").addEventListener("click", () => step(-1))
  view.querySelector("#map-next").addEventListener("click", () => step(1))
  const choose = (trigger) => {
    if (!preview || preview.disabled || picker.open) return
    for (const option of options) option.hidden = option.dataset.regionId !== preview.dataset.regionId
    // WebKit does not focus a button on pointer activation. Give the dialog a return target.
    trigger.focus({ preventScroll: true })
    picker.showModal()
    const target = visited.hidden ? options.find((option) => !option.hidden) : visited
    target?.focus()
  }
  view.querySelector("#map-choose").addEventListener("click", (event) => choose(event.currentTarget))
  view.querySelector("#map-picker-close").addEventListener("click", () => picker.close())
  for (const zone of zones)
    zone.addEventListener("click", () => {
      if (zone === preview) choose(zone)
      else selectZone(zone)
    })
  for (const option of options)
    option.addEventListener("click", () => {
      picker.close()
      if (option !== visited)
        window.dispatchEvent(new CustomEvent("digital-pet:map-travel", { detail: option.dataset.mapLocation }))
    })
  picker.addEventListener("click", (event) => {
    if (event.target !== picker) return
    const { left, right, top, bottom } = picker.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) picker.close()
  })
  view.querySelector("#map-atlas-panel").addEventListener("keydown", (event) => {
    if (picker.open || !current) return
    if (event.key === "Escape") selectZone(current)
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    step(event.key === "ArrowLeft" ? -1 : 1)
    if (event.target.closest("[data-map-zone]")) preview.focus()
  })
  const selectTab = (tab, focus = false) => {
    picker.close()
    requestedZone = undefined
    if (current) selectZone(current)
    if (tab.getAttribute("aria-selected") === "true") {
      if (focus) tab.focus()
      return
    }
    for (const item of tabs) {
      const active = item === tab
      item.setAttribute("aria-selected", String(active))
      item.tabIndex = active ? 0 : -1
      document.getElementById(item.getAttribute("aria-controls")).hidden = !active
    }
    if (focus) tab.focus()
    window.dispatchEvent(new Event("digital-pet:map-section"))
  }
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => selectTab(tab))
    tab.addEventListener("keydown", (event) => {
      const next = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key]
      if (next === undefined) return
      event.preventDefault()
      selectTab(tabs[next], true)
    })
  }

  let requestedZone
  window.addEventListener("digital-pet:preview-region", (event) => {
    const zone = zones.find((item) => item.dataset.regionId === event.detail)
    if (zone) {
      selectTab(tabs[0])
      requestedZone = zone
      if (current) selectZone(zone)
    }
  })
  window.addEventListener("digital-pet:map-state", (event) => {
    const state = event.detail
    const next = options.find((option) => option.dataset.mapLocation === state.locationId)
    if (!next) return
    const zone = zones.find((item) => item.dataset.regionId === next.dataset.regionId)
    if (!zone) return
    const changed = next !== visited
    if (changed) {
      picker.close()
      clearTimeout(walkingTimer)
      traveler.classList.toggle(
        "walking",
        Boolean(current && current !== zone && !view.hidden && !reducedMotion.matches),
      )
      traveler.style.left = zone.style.left
      traveler.style.top = zone.style.top
      traveler.hidden = false
      walkingTimer = setTimeout(() => traveler.classList.remove("walking"), 700)
      current = zone
      visited = next
    }
    for (const option of options) {
      const name = state.names[option.dataset.mapLocation]
      option.dataset.name = name
      option.querySelector(".map-option-name").textContent = name
      option.disabled = state.busy
      option.setAttribute("aria-pressed", String(option === visited))
    }
    let count = 0
    const wonLabel = view.querySelector("#map-cleared span").textContent
    for (const item of zones) {
      const cleared = state.bossRegionIds.includes(item.dataset.regionId)
      const dangerous = Boolean(state.risks[item.dataset.regionId])
      if (cleared) count++
      item.toggleAttribute("data-cleared", cleared)
      item.toggleAttribute("data-risk", dangerous)
      item.dataset.name = state.names[item.dataset.mapZone]
      item.dataset.levelName = state.levels[item.dataset.level]
      item.setAttribute(
        "aria-label",
        [item.dataset.name, item.dataset.levelName, cleared && wonLabel, dangerous && risk.textContent]
          .filter(Boolean)
          .join(", "),
      )
      item.disabled = state.busy
      item.setAttribute("aria-pressed", String(item === current))
    }
    for (const control of controls) control.disabled = state.busy
    view.querySelector("#map-count").textContent = `${count} / ${zones.length}`
    showProgress(progress.getAttribute("aria-pressed") === "true")
    selectZone(requestedZone ?? (changed ? current : preview))
    if (!state.busy) requestedZone = undefined
    view.querySelector("#map-status").textContent = state.error ?? ""
    view.setAttribute("aria-busy", String(state.busy))
  })
  window.addEventListener("digital-pet:map-open", () => {
    requestedZone = undefined
    if (current) selectZone(current)
    showProgress(false)
  })
  new MutationObserver(() => {
    if (view.hidden) picker.close()
  }).observe(view, { attributes: true, attributeFilter: ["hidden"] })
})()
