import { IntlModule } from "../../i18n.ts"

export const initTeamPanel = (renderMember) => {
  const root = document.getElementById("team-members")
  if (!root) return
  const rendered = []
  let model
  let eggs = []
  let chosen = 0
  let expected
  let pending = false
  const byId = (id) => document.getElementById(id)
  const copy = (key, values) => IntlModule.translate(key, values)
  const send = (action) => window.dispatchEvent(new CustomEvent("digital-pet:team-action", { detail: action }))
  const expectation = () => ({
    expectedRevision: model.revision,
    expectedPrincipalId: model.principal?.partnerId ?? null,
    expectedReserveId: model.reserve?.partnerId ?? null,
  })
  const updateActions = () => {
    if (!model) return
    const create = byId("team-egg")
    const swap = byId("team-switch")
    create.hidden = !model.writable
    create.disabled = pending || !model.canCreate || !eggs.length
    create.classList.toggle("primary-action", !model.reserve)
    swap.hidden = !model.reserve || !model.writable
    swap.disabled = pending || !model.canSwitch
    byId("team-rest").hidden = !model.reserve
  }
  const render = () => {
    for (const [index, slot] of ["principal", "reserve"].entries()) {
      const member = model[slot]
      const previous = root.children[index]
      const key = JSON.stringify([model.writable, member])
      if (previous && rendered[index] === key) continue
      const row = renderMember(slot, member, model.writable)
      if (member) {
        row.href = `/dex?selected=${encodeURIComponent(member.nodeId)}`
        row.dataset.teamSlot = slot
        row.addEventListener("click", (event) => {
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          window.dispatchEvent(new CustomEvent("digital-pet:navigate", { detail: row.getAttribute("href") }))
        })
      }
      const focused = previous === document.activeElement
      if (previous) previous.replaceWith(row)
      else root.append(row)
      if (focused) row.focus({ preventScroll: true })
      rendered[index] = key
    }
    updateActions()
  }
  const renderEgg = () => {
    const egg = eggs[chosen]
    if (!egg) return
    byId("egg-name").textContent = egg.name
    byId("egg-preview").querySelector("path").setAttribute("d", egg.artwork)
    byId("egg-preview").dataset.monsterId = "0-001"
    byId("egg-preview").dataset.eggOrigin = egg.id
    byId("egg-preview").setAttribute("viewBox", egg.viewBox)
    byId("egg-unlock").textContent = egg.unlocked ? copy("eggs.available") : egg.hint
    byId("egg-create").textContent = copy("eggs.chooseThis")
    byId("egg-create").disabled = pending || !egg.unlocked || !model?.canCreate
    const slot = byId("egg-slot").value
    byId("egg-replacement").textContent = model?.[slot]
      ? copy("eggs.replaces", { name: model[slot].name })
      : copy("eggs.freeSlot")
  }
  byId("team-egg").addEventListener("click", () => {
    if (pending || !model?.canCreate || !eggs.length) return
    expected = expectation()
    chosen = Math.max(
      0,
      eggs.findIndex((egg) => egg.id === "starter"),
    )
    byId("egg-slot").value = model.reserve ? "principal" : "reserve"
    byId("egg-status").textContent = ""
    renderEgg()
    byId("egg-carousel").showModal()
  })
  byId("team-switch").addEventListener("click", () => {
    if (!model?.canSwitch || pending) return
    pending = true
    send({ kind: "switch", ...expectation() })
    render()
  })
  byId("egg-close").addEventListener("click", () => byId("egg-carousel").close())
  byId("egg-previous").addEventListener("click", () => {
    chosen = (chosen + eggs.length - 1) % eggs.length
    renderEgg()
  })
  byId("egg-next").addEventListener("click", () => {
    chosen = (chosen + 1) % eggs.length
    renderEgg()
  })
  let swipeStart = null
  byId("egg-carousel").addEventListener(
    "touchstart",
    (event) => {
      swipeStart = event.touches[0]?.clientX ?? null
    },
    { passive: true },
  )
  byId("egg-carousel").addEventListener(
    "touchend",
    (event) => {
      const end = event.changedTouches[0]?.clientX
      if (swipeStart !== null && end !== undefined && Math.abs(end - swipeStart) > 48 && eggs.length) {
        chosen = (chosen + (end < swipeStart ? 1 : -1) + eggs.length) % eggs.length
        renderEgg()
      }
      swipeStart = null
    },
    { passive: true },
  )
  byId("egg-slot").addEventListener("change", renderEgg)
  byId("egg-carousel").addEventListener("keydown", (event) => {
    if (event.target.closest("select") || !["ArrowLeft", "ArrowRight"].includes(event.key)) return
    event.preventDefault()
    chosen = (chosen + (event.key === "ArrowLeft" ? -1 : 1) + eggs.length) % eggs.length
    renderEgg()
  })
  byId("egg-create").addEventListener("click", () => {
    if (pending || !eggs[chosen]?.unlocked || !expected) return
    pending = true
    updateActions()
    send({ ...expected, kind: "create-egg", familyId: eggs[chosen].id, slot: byId("egg-slot").value })
    renderEgg()
  })
  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== location.origin) return
    const data = event.data
    if (data?.type === "team-model") {
      if (model?.writable !== data.model.writable) {
        byId("team-status").textContent = data.model.writable ? "" : copy("team.computerHint")
      }
      model = data.model
      render()
    }
    if (data?.type === "eggs-model") {
      eggs = data.eggs
      updateActions()
      if (byId("egg-carousel").open) renderEgg()
    }
    if (data?.type === "team-result") {
      pending = false
      byId("team-status").textContent = data.message
      byId("egg-status").textContent = data.message
      if (data.accepted) byId("egg-carousel").close()
      if (model) render()
      renderEgg()
    }
  })
}
