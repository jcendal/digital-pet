import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { DEFAULT_WORLD_VISIT, getLocation, getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { LOCATIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import { IntlModule as ViewIntl } from "@jcendal/digital-pet-webviews/i18n"
import type { WorldPanelModel } from "@jcendal/digital-pet-webviews/panels/world/world-model.ts"
import { renderWorldOverview, renderWorldRegion } from "@jcendal/digital-pet-webviews/panels/world/world-render.ts"
import { type RegionRisks, regionRisks, type TravelRisk } from "../../../domain/adventure/region-risk.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { peekLocalState } from "../../persistence/pet-store.ts"
import { COMPUTER_WORLD_KEY, worldStoreFor } from "../../persistence/world-store.ts"
import { webAsset } from "../../platform/assets.ts"
import { checkComputerSave } from "../../platform/computer-save.ts"
import {
  ACTIVE_SOURCE_KEY,
  resolveSaveSource,
  type SaveSource,
  SOURCE_PREFERENCE_KEY,
} from "../../platform/save-source.ts"

export const initBrowserWorld = async (): Promise<void> => {
  const regions = document.querySelector<HTMLElement>("#world-regions")!
  const content = document.querySelector<HTMLElement>("#world-content")!
  const status = document.querySelector<HTMLElement>("#world-status")!
  const photos = new Set<string>(JSON.parse(regions.dataset.photos ?? "[]"))
  const frames = Array.from(document.querySelectorAll<HTMLIFrameElement>(".web-view"))
  let visit: WorldVisit = DEFAULT_WORLD_VISIT
  let source: SaveSource = "browser"
  let selectedRegion: string | null = null
  let previewLocation: string | undefined
  let renderedRegion: string | null = null
  let renderedMarkup = ""
  let revision = 0
  let model: WorldPanelModel & { webXP?: boolean } = { registeredIds: [], residents: [] }
  const mapView = document.querySelector<HTMLElement>("#world-map-view")!
  const warning = document.querySelector<HTMLDialogElement>("#map-warning")!
  let risks: RegionRisks = {}
  let assessed = ""
  const assess = (nodeId: string, rules: 1 | 2) => {
    if (nodeId + rules !== assessed) {
      risks = regionRisks(nodeId, rules)
      assessed = nodeId + rules
    }
  }
  const confirmTravel = (place: string, name: string, risk: TravelRisk) =>
    new Promise<boolean>((resolve) => {
      warning.querySelector<HTMLElement>("#map-warning-title")!.textContent = place
      warning.querySelector<HTMLElement>("#map-warning-message")!.textContent = ViewIntl.translate(`map.${risk}`, {
        name,
      })
      warning.returnValue = ""
      warning.addEventListener("close", () => resolve(warning.returnValue === "travel"), { once: true })
      warning.showModal()
    })
  new MutationObserver(() => {
    if (mapView.hidden && warning.open) warning.close("cancel")
  }).observe(mapView, { attributes: true, attributeFilter: ["hidden"] })
  let mapReady = false
  let mapSaving = false
  let refreshAfterTravel = false
  let mapError = ""
  const updateMap = () => {
    window.dispatchEvent(
      new CustomEvent("digital-pet:map-state", {
        detail: {
          locationId: visit.locationId,
          names: Object.fromEntries(LOCATIONS.map((place) => [place.id, place.name])),
          levels: Object.fromEntries(
            ["easy", "medium", "hard"].map((level) => [level, ViewIntl.translate(`world.difficulty.${level}`)]),
          ),
          risks,
          bossRegionIds: (model.bossVictories ?? []).map((victory) => victory.regionId),
          busy: !mapReady || mapSaving,
          error: mapError,
        },
      }),
    )
  }

  const applyVisit = () => {
    const place = getLocation(visit.locationId)
    const photo = photos.has(place.id)
      ? `linear-gradient(#0b171a44, #0b171a55), url('${webAsset(`/regions/${place.id}/background.png`)}') center / cover no-repeat`
      : `linear-gradient(160deg, ${place.atmosphere[0]}, ${place.atmosphere[1]})`
    document.documentElement.style.background = photo
    for (const frame of frames)
      frame.contentWindow?.postMessage(
        { type: "digital-pet:world-changed", locationId: place.id, name: place.name },
        location.origin,
      )
  }
  for (const frame of frames) frame.addEventListener("load", applyVisit)

  const loadModel = async (
    regionId: string,
    selectedSource: SaveSource,
  ): Promise<WorldPanelModel & { primaryNodeId?: string; webXP?: boolean }> => {
    if (selectedSource === "browser") return (await import("../../presentation/browser-session.ts")).world(regionId)
    const response = await fetch(`/api/world?region=${encodeURIComponent(regionId)}`, { cache: "no-store" })
    if (!response.ok) throw new Error(IntlModule.translate("controller.couldNotLoadYourWorldPleaseTryAgain"))
    const data = await response.json()
    if (data.mode === "browser")
      throw new Error(IntlModule.translate("controller.computerSaveIsUnavailableChooseThisBrowserIn"))
    return data
  }
  const render = () => {
    const sameRegion = selectedRegion === renderedRegion
    const scrollTop = sameRegion ? regions.scrollTop : 0
    const markup = selectedRegion
      ? renderWorldRegion(
          getRegion(selectedRegion),
          model,
          visit,
          (id) => webAsset(`/regions/${id}/scene.svg`),
          previewLocation,
        )
      : renderWorldOverview(
          new Set(model.registeredIds),
          visit,
          (id) => webAsset(`/regions/${id}/scene.svg`),
          model.bossVictories,
          model.webXP ? "web" : "classic",
        )
    if (markup !== renderedMarkup) {
      const expanded = sameRegion && content.querySelector(".resident-more[open]")
      const focus = sameRegion ? content.querySelector<HTMLElement>(":focus") : null
      const key = focus?.id || focus?.dataset.location || focus?.dataset.region || focus?.dataset.worldDex
      content.innerHTML = markup
      renderedRegion = selectedRegion
      renderedMarkup = markup
      if (expanded) content.querySelector(".resident-more")?.setAttribute("open", "")
      if (key) {
        const id = CSS.escape(key)
        content
          .querySelector<HTMLElement>(
            `#${id}, .world-locations [data-location="${id}"], [data-region="${id}"], [data-world-dex="${id}"]`,
          )
          ?.focus({ preventScroll: true })
      }
    }
    for (const label of Array.from(content.querySelectorAll<HTMLElement>("[data-risk-region]"))) {
      const region = label.dataset.riskRegion!
      label.hidden = !risks[region]
    }
    regions.scrollTop = scrollTop
  }
  const refresh = async () => {
    const token = ++revision
    mapReady = false
    updateMap()
    const preferred = localStorage.getItem(SOURCE_PREFERENCE_KEY)
    const available = await checkComputerSave(document.documentElement.dataset.saveHost === "browser")
    const selectedSource = resolveSaveSource(preferred, available, localStorage.getItem(ACTIVE_SOURCE_KEY))
    const next = await worldStoreFor(selectedSource).load()
    if (token !== revision) return
    if (source !== selectedSource || visit.locationId !== next.locationId) previewLocation = undefined
    source = selectedSource
    visit = next
    mapError = ""
    applyVisit()
    if (!mapView.hidden) {
      status.textContent = IntlModule.translate("controller.loadingHabitatGuide")
      const nextModel = await loadModel(selectedRegion ?? visit.regionId, source)
      if (token !== revision) return
      model = nextModel
      assess(source === "browser" ? (nextModel.primaryNodeId ?? "") : "", nextModel.webXP ? 2 : 1)
      if (!regions.hidden) render()
      status.textContent = ""
    }
    mapReady = true
    updateMap()
  }
  const report = (error: unknown) => {
    const message = error instanceof Error ? error.message : IntlModule.translate("controller.couldNotLoadRegions")
    status.textContent = message
    mapError = message
    updateMap()
  }
  window.addEventListener("digital-pet:map-open", () => {
    updateMap()
    void refresh().catch(report)
  })
  const travel = async (locationId: unknown, fromRegions: boolean) => {
    const place = LOCATIONS.find((item) => item.id === locationId)
    if (!place || mapView.hidden || !mapReady || mapSaving || warning.open) return
    const next = { regionId: place.regionId, locationId: place.id }
    const travelSource = source
    const token = revision
    mapSaving = true
    mapError = ""
    try {
      const pet = travelSource === "browser" ? await peekLocalState() : undefined
      if (mapView.hidden || token !== revision) return
      if (travelSource === "browser" && !pet)
        throw new Error(IntlModule.translate("controller.couldNotLoadYourWorldPleaseTryAgain"))
      assess(pet?.currentNodeId ?? "", pet?.webXP ? 2 : 1)
      const risk = risks[place.regionId]
      if (pet && risk && visit.regionId !== next.regionId) {
        const partner = DIGIMON_CATALOG.byId.get(pet.currentNodeId)
        if (!partner || !(await confirmTravel(place.name, partner.nameEn, risk))) return
        if (mapView.hidden || token !== revision) return
      }
      updateMap()
      await worldStoreFor(travelSource, pet).save(next)
      refreshAfterTravel = false
      await refresh()
      for (const frame of frames) frame.contentWindow?.postMessage({ type: "browser-save-updated" }, location.origin)
      if (fromRegions && !mapView.hidden) window.dispatchEvent(new CustomEvent("digital-pet:navigate", { detail: "/" }))
    } catch (error) {
      report(error)
    } finally {
      mapSaving = false
      if (refreshAfterTravel) {
        refreshAfterTravel = false
        void refresh().catch(report)
      } else updateMap()
    }
  }
  window.addEventListener("digital-pet:map-travel", (event) => {
    void travel((event as CustomEvent).detail, false)
  })
  window.addEventListener("digital-pet:map-section", () => {
    if (!mapView.hidden && !regions.hidden) void refresh().catch(report)
  })
  window.addEventListener("digital-pet:save-updated", () => {
    // A background notification must not invalidate an open travel confirmation.
    // setWorldVisit still checks the primary partner inside the write transaction.
    if (mapSaving) refreshAfterTravel = true
    else void refresh().catch(report)
  })
  window.addEventListener("storage", (event) => {
    if (event.key === SOURCE_PREFERENCE_KEY || event.key === COMPUTER_WORLD_KEY) void refresh().catch(report)
  })
  content.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button")
    if (!button) return
    if (button.dataset.region) {
      previewLocation = undefined
      selectedRegion = button.dataset.region
      void refresh().catch(report)
    } else if (button.hasAttribute("data-world-back")) {
      previewLocation = undefined
      selectedRegion = null
      void refresh().catch(report)
    } else if (button.dataset.worldDex) {
      window.dispatchEvent(
        new CustomEvent("digital-pet:navigate", {
          detail: `/dex?selected=${encodeURIComponent(button.dataset.worldDex)}`,
        }),
      )
    } else if (button.id === "world-travel") {
      void travel(button.dataset.location, true)
    } else if (button.dataset.location) {
      const place = getLocation(button.dataset.location)
      previewLocation = place.id
      renderedMarkup = ""
      for (const item of Array.from(content.querySelectorAll<HTMLButtonElement>(".world-locations button")))
        item.setAttribute("aria-pressed", String(item === button))
      const preview = content.querySelector<HTMLImageElement>("#world-preview-image")!
      preview.src = webAsset(`/regions/${place.id}/scene.svg`)
      preview.alt = IntlModule.translate("controller.pixelLandscape", { name: place.name })
      const travel = content.querySelector<HTMLButtonElement>("#world-travel")!
      travel.dataset.location = place.id
      travel.querySelector("span")!.textContent =
        visit.locationId === place.id
          ? IntlModule.translate("controller.youAreHere")
          : IntlModule.translate("controller.travelHere")
    }
  })
  await refresh()
}
