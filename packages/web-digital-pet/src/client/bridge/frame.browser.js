import { LOCATIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { initVisualTheme } from "../features/theme/controller.ts"
import { webAsset } from "../platform/assets.ts"
import { browserSaveSelected } from "../platform/save-source.ts"
import "./styles.css"

function initWebBridge(page, locationIds) {
  initVisualTheme()
  const key = "digital-pet:" + page
  const refreshInterval = page === "sidebar" ? 800 : 5000
  let width = 40
  let busy = false
  let refreshRequested = false
  let dexSelection = null
  let guide
  const hostBrowser = document.documentElement.dataset.saveHost === "browser"
  let scenery
  let localPresenter
  let companionPresenter
  let playerBattle = null
  let adventurePresenter
  const adventureActive = () =>
    pageVisible() && browserSave() && playerBattle === null && !window.top.document.querySelector("dialog[open]")
  if (page === "sidebar")
    window.addEventListener(
      "DOMContentLoaded",
      async () => {
        scenery = (await import("../features/world/scenery.ts")).initPartnerScenery(refreshInterval)
      },
      { once: true },
    )
  const deliver = (data) => {
    if (page === "sidebar" && data.type === "animation-frame") {
      scenery?.stopStep()
      // The first solo frame after the outcome still belongs to the battle phase.
      document.getElementById("artwork")?.toggleAttribute("data-banner", !data.hud && !data.visual)
      const scene = data.visual?.kind === "battle" ? data.visual.scene : null
      const caption = document.getElementById("battle-caption")
      if (caption) {
        const result = scene?.lastResult ?? (scene?.outcomeLabel ? "outcome" : "")
        if (caption.dataset.result !== result) caption.dataset.result = result
      }
    }
    if (data.type === "presentation-state") scenery?.update(undefined)
    window.dispatchEvent(new MessageEvent("message", { data }))
    if (data.type === "animation-frame") scenery?.update(data.motion)
    if (page === "sidebar" && data.type === "presentation-state" && window.parent !== window)
      window.parent.postMessage({ type: "digital-pet:presentation-state", phase: data.state.phase }, location.origin)
  }
  const receiveBattle = (event) => {
    if (
      page !== "sidebar" ||
      event.source !== window.parent ||
      event.origin !== location.origin ||
      event.data?.type !== "digital-pet:battle-presentation" ||
      typeof event.data.battleId !== "string"
    )
      return
    presentBattle(event.data.battleId, event.data.message)
  }
  const presentBattle = (battleId, message) => {
    if (page !== "sidebar") return
    const ending = message?.type === "presentation-state" && message.state?.phase === "idle"
    if (!browserSave() && !ending) return
    if (message?.type === "sidebar-model" && message.kind === "partner") {
      playerBattle = battleId
      document.getElementById("trial-retry")?.remove()
      localPresenter?.cancelEvolutionPresentation()
      localPresenter?.updateFoodButton(
        null,
        width,
        deliver,
        () => false,
        () => false,
        () => {},
      )
    }
    if (playerBattle !== battleId) return
    if (
      message?.type !== "sidebar-model" &&
      message?.type !== "presentation-state" &&
      message?.type !== "animation-frame"
    )
      return
    deliver(message)
    if (ending) {
      playerBattle = null
      refresh()
    }
  }
  window.addEventListener("message", receiveBattle)
  window.addEventListener("message", (event) => {
    if (
      event.source !== window.parent ||
      event.origin !== location.origin ||
      event.data?.type !== "digital-pet:team-result"
    )
      return
    deliver(event.data.result)
    refresh()
  })
  const navigate = (path) => {
    if (window.parent === window) {
      location.href = path
      return
    }
    window.parent.postMessage({ type: "digital-pet:navigate", path }, location.origin)
  }
  const pageVisible = () =>
    document.visibilityState !== "hidden" && (!window.frameElement || window.frameElement.classList.contains("active"))
  const browserSave = browserSaveSelected
  const refresh = async () => {
    if (!pageVisible() || playerBattle !== null || adventurePresenter?.isPresentingAdventure()) return
    if (busy) {
      refreshRequested = true
      return
    }
    busy = true
    const preferred = localStorage.getItem("digital-pet:preferred-source")
    const deliverCurrent = (data) => {
      if (playerBattle !== null || adventurePresenter?.isPresentingAdventure()) return
      if (preferred !== localStorage.getItem("digital-pet:preferred-source")) {
        refreshRequested = true
        return
      }
      if (data.type === "dex-model" && dexSelection !== null) {
        const id = dexSelection === "index" ? data.model.currentNodeId : dexSelection
        dexSelection = null
        if (id) deliver({ type: "dex-select", id })
      }
      deliver(data)
    }
    try {
      const path = page === "sidebar" ? "/api/sidebar?width=" + width : "/api/" + page
      let data
      try {
        if (hostBrowser || browserSave()) data = { mode: "browser" }
        else {
          const response = await fetch(path, { cache: "no-store" })
          if (!response.ok) throw new Error(IntlModule.translate("frame.couldNotReadDigitalPetData"))
          data = await response.json()
        }
      } catch (error) {
        if (preferred === "sqlite" || localStorage.getItem("digital-pet:source") !== "browser") throw error
        data = { mode: "browser" }
      }
      if (preferred !== localStorage.getItem("digital-pet:preferred-source")) {
        refreshRequested = true
        return
      }
      if (data.mode === "browser") {
        localStorage.setItem("digital-pet:source", "browser")
        const local = await import("../presentation/browser-session.ts")
        if (page === "sidebar") {
          localPresenter = local
          companionPresenter ??= await import("../features/partner/companion.browser.js")
          adventurePresenter = await import("../features/partner/adventure.ts")
          deliverCurrent(await adventurePresenter.refreshAdventure())
          const snapshot = await local.sidebar(width)
          if (playerBattle !== null || adventurePresenter?.isPresentingAdventure()) return
          if (!local.isPresentingEvolution()) {
            deliverCurrent(snapshot.model)
            deliverCurrent(snapshot.frame)
            companionPresenter.renderCompanion(snapshot.companion, navigate)
          }
          const active = () =>
            pageVisible() && window.top.document.hasFocus() && !window.top.document.querySelector("dialog[open]")
          const valid = () =>
            preferred === localStorage.getItem("digital-pet:preferred-source") &&
            localStorage.getItem("digital-pet:source") === "browser"
          const changed = () => {
            window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
            refresh()
          }
          const showTrip = (id) =>
            adventurePresenter.openRoute({ width, active: adventureActive, deliver, changed }, id)
          if (!local.isPresentingEvolution()) {
            local.renderHomeDecision(
              snapshot.decision?.onRoute ? undefined : snapshot.decision,
              adventureActive,
              changed,
            )
            if (snapshot.decision?.onRoute && adventureActive()) await showTrip(true)
          }
          local.updateFoodButton(
            snapshot.decision ? null : snapshot.food,
            width,
            deliverCurrent,
            active,
            valid,
            changed,
          )
          let retry = document.getElementById("trial-retry")
          if (!snapshot.retry) retry?.remove()
          else {
            if (!retry) {
              retry = document.createElement("button")
              retry.type = "button"
              retry.id = "trial-retry"
              retry.className = "primary-action"
              document.querySelector(".arena")?.append(retry)
            }
            retry.textContent = IntlModule.translate("social.retry")
            retry.onclick = async () => {
              if (!active() || !valid() || retry.disabled) return
              retry.disabled = true
              try {
                if (await local.requestTrialRetry(snapshot.retry.partnerId, snapshot.retry.revision))
                  window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
              } finally {
                retry.disabled = false
                refresh()
              }
            }
          }
          if (snapshot.pending) {
            // After a mobile reload the visible adventure can resume before the window receives focus.
            const canPresent = snapshot.pendingOnRoute ? adventureActive : active
            let resumeTrip
            void local
              .presentPendingEvolution(width, deliverCurrent, canPresent, valid, (id) => {
                resumeTrip = id
                window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
              })
              .then(() => {
                if (resumeTrip && adventureActive()) return showTrip(resumeTrip)
              })
              .catch((error) => {
                const notice = document.getElementById("empty")
                if (notice) {
                  notice.hidden = false
                  notice.textContent = String(error)
                }
              })
          }
        } else if (page === "dex") {
          const { createGuide } = await import("../features/dex/guide.browser.js")
          const model = await local.dex()
          if (!pageVisible() || !browserSave() || preferred !== localStorage.getItem("digital-pet:preferred-source"))
            return
          guide ??= createGuide({
            navigate,
            refresh,
            active: () => pageVisible() && browserSave() && !window.top.document.querySelector("dialog[open]"),
          })
          guide.update(model, dexSelection)
          document.body.removeAttribute("data-dex-loading")
          dexSelection = null
        } else {
          deliverCurrent({ type: page + "-model", model: await local[page]() })
        }
      } else {
        document.getElementById("trial-retry")?.remove()
        document.querySelector("#content .evolution-choice")?.remove()
        localPresenter?.cancelEvolutionPresentation()
        if (page === "sidebar")
          localPresenter?.updateFoodButton(
            null,
            width,
            deliverCurrent,
            () => false,
            () => false,
            () => {},
          )
        deliverCurrent({ type: "presentation-state", state: { phase: "idle" } })
        companionPresenter?.renderCompanion()
        guide?.dispose()
        guide = undefined
        localStorage.setItem("digital-pet:source", "sqlite")
        if (page === "sidebar") {
          deliverCurrent(data.model)
          deliverCurrent(data.frame)
        } else {
          deliverCurrent({ type: page + "-model", model: data })
          if (page === "dex") document.body.removeAttribute("data-dex-loading")
        }
      }
    } catch (error) {
      const notice = document.getElementById("notice") || document.getElementById("empty")
      if (notice) {
        notice.hidden = false
        notice.textContent = String(error)
      }
    } finally {
      busy = false
      if (refreshRequested) {
        refreshRequested = false
        queueMicrotask(refresh)
      }
    }
  }
  window.digitalPetBridge = {
    presentBattle,
    async openDuel(id, player, opponent, receiver, width, submit) {
      document.querySelector(".gym")?.dispatchEvent(new Event("gym-close"))
      const { createPeerDuel } = await import("../features/partner/peer-duel.ts")
      return createPeerDuel(
        player,
        opponent,
        receiver,
        width,
        submit,
        deliver,
        () => playerBattle === id && browserSave(),
      )
    },
    getState: () => {
      try {
        return JSON.parse(sessionStorage.getItem(key) || "null")
      } catch {
        return null
      }
    },
    setState: (state) => sessionStorage.setItem(key, JSON.stringify(state)),
    postMessage: (message) => {
      if (message.type === "switch-companion" && page === "sidebar") {
        if (window.parent !== window)
          window.parent.postMessage({ type: "digital-pet:switch-companion", command: message.command }, location.origin)
        else
          void import("../persistence/pet-store.ts")
            .then(async (store) => {
              const outcome = await store.applyBrowserTeamCommand(message.command, browserSave)
              deliver({ type: "team-result", accepted: outcome.kind === "applied" })
              refresh()
            })
            .catch(() => {
              deliver({ type: "team-result", accepted: false })
              refresh()
            })
        return
      }
      if (message.type === "adventure" && page === "sidebar") {
        if (!browserSave()) return
        void import("../features/partner/adventure.ts")
          .then(async (adventure) => {
            adventurePresenter = adventure
            await adventure.actAdventure(message.command, width, adventureActive, deliver, () => {
              window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
              refresh()
            })
            if (message.command.kind === "tick" && !adventure.isPresentingAdventure() && adventureActive()) {
              const local = await import("../presentation/browser-session.ts")
              const snapshot = await local.sidebar(width)
              deliver(snapshot.model)
              deliver(snapshot.frame)
              companionPresenter?.renderCompanion(snapshot.companion, navigate)
            }
          })
          .catch((error) => {
            const notice = document.getElementById("empty")
            if (notice) {
              notice.hidden = false
              notice.textContent = String(error)
            }
          })
        return
      }
      if (message.type === "pet-partner" && page === "sidebar") {
        const active = () =>
          pageVisible() && playerBattle === null && !window.top.document.querySelector("dialog[open]")
        const reply = (reaction) => deliver({ type: "partner-petted", interactionId: message.interactionId, reaction })
        if (!active()) {
          reply()
          return
        }
        const browser = browserSave()
        void (async () => {
          const result = browser
            ? await (await import("../presentation/browser-session.ts")).petPartner(
                width,
                () => active() && browserSave(),
              )
            : await fetch("/api/pet?width=" + width, { method: "POST" }).then((response) => {
                if (!response.ok) throw new Error("Pet interaction unavailable")
                return response.json()
              })
          if (!active() || browser !== browserSave()) return reply()
          if (result?.reaction) {
            deliver(result.frame)
          }
          reply(result?.reaction)
        })().catch(() => reply())
        return
      }
      if (message.type === "pet-egg" && page === "sidebar") {
        const reply = (accepted) => deliver({ type: "egg-petted", interactionId: message.interactionId, accepted })
        if (!browserSave()) {
          reply(false)
          return
        }
        void import("../presentation/browser-session.ts")
          .then(async (local) => {
            const accepted = await local.petEgg(
              message.partnerId,
              message.interactionId,
              () => pageVisible() && browserSave() && !window.top.document.querySelector("dialog[open]"),
            )
            reply(accepted)
            if (accepted) window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
            refresh()
          })
          .catch(() => {
            reply(false)
            refresh()
          })
        return
      }
      if (message.type === "clean-poop" && page === "sidebar") {
        if (localStorage.getItem("digital-pet:source") === "browser")
          void import("../presentation/browser-session.ts")
            .then(async (local) => {
              await local.cleanPoop(
                message.partnerId,
                message.poopId,
                () => pageVisible() && browserSave() && !window.top.document.querySelector("dialog[open]"),
              )
              window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
              refresh()
            })
            .catch(() => refresh())
        return
      }
      if (message.type === "artwork-width") {
        width = message.width
        return
      }
      if (message.type === "open-panel") {
        navigate("/" + message.panel)
        return
      }
      if (message.type === "history-dex") {
        navigate("/dex?selected=" + encodeURIComponent(message.id))
        return
      }
      if (message.type === "dex-reference") {
        if (localStorage.getItem("digital-pet:source") === "browser") {
          if (typeof message.url === "string" && message.url.startsWith("https://digimon.net/"))
            window.open(message.url, "_blank", "noopener")
        } else {
          window.open("/api/reference?id=" + encodeURIComponent(message.id) + "&source=sqlite", "_blank", "noopener")
        }
        return
      }
      if (message.type.endsWith("-ready")) {
        if (page === "dex") {
          dexSelection ??= new URLSearchParams(location.search).get("selected") || "index"
          const notice = document.getElementById("notice")
          notice.textContent = IntlModule.translate("optionsMarkup.loading")
          notice.hidden = false
        }
        refresh()
        setInterval(() => {
          if (pageVisible()) refresh()
        }, refreshInterval)
        document.addEventListener("visibilitychange", () => {
          if (pageVisible()) refresh()
        })

        return
      }
      if (message.type.endsWith("-refresh")) refresh()
    },
  }
  window.addEventListener("storage", (event) => {
    if (event.key === "digital-pet:preferred-source") {
      document.getElementById("trial-retry")?.remove()
      localPresenter?.cancelEvolutionPresentation()
      refresh()
    }
  })
  if (page === "sidebar") {
    document.addEventListener("click", (event) => {
      if (event.target.closest("#world-location"))
        window.parent.postMessage({ type: "digital-pet:map-open" }, location.origin)
    })
    window.addEventListener("message", (event) => {
      if (
        event.source !== window.parent ||
        event.origin !== location.origin ||
        event.data?.type !== "digital-pet:world-changed"
      )
        return
      if (!locationIds.includes(event.data.locationId)) return
      document
        .querySelector(".arena")
        .style.setProperty("--location-background", `url("${webAsset(`/regions/${event.data.locationId}/scene.svg`)}")`)
      document.querySelector(".arena").dataset.locationId = event.data.locationId
      scenery?.setLocation(event.data.locationId)
      document.getElementById("world-location").textContent = event.data.name + " →"
    })
  }
  window.addEventListener("message", (event) => {
    if (
      event.source === window.parent &&
      event.origin === location.origin &&
      event.data?.type === "digital-pet:view-visible"
    ) {
      if (page === "dex" && (!event.data.preserveSelection || !guide)) dexSelection = event.data.selected || "index"
      refresh()
    }
    if (
      event.source === window.parent &&
      event.origin === location.origin &&
      event.data?.type === "browser-save-updated"
    ) {
      // Social sync also refreshes the save. The running duel checks its own
      // pending evolution key every frame, so only a real change should stop it.
      refresh()
    }
  })
}

initWebBridge(
  document.body.dataset.page,
  LOCATIONS.map((place) => place.id),
)
