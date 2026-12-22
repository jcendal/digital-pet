import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { LANGUAGE_PREFERENCE_KEY } from "@jcendal/digital-pet-intl"
import type { ExperienceLevel } from "../../../domain/pet/progress.ts"
import { MAX_BACKUP_BYTES, type PortableSave, parsePortableSave } from "../../../domain/transfer/protocol.ts"
import { ACTION_ICON_PATHS } from "../../../shared/action-icons.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { LANDSCAPE_MOTION_KEY, landscapeMotionEnabled } from "../../../shared/scene-motion.ts"
import { type OnlineContext, readOnlineContext, sameContext } from "../../persistence/online-store.ts"
import {
  exportSave,
  hasPreviousSave,
  readLocalState,
  replaceLocalState,
  restorePreviousSave,
  setExperienceLevel,
} from "../../persistence/pet-store.ts"
import { checkComputerSave } from "../../platform/computer-save.ts"
import {
  ACTIVE_SOURCE_KEY,
  refreshBrowserViews,
  resolveSaveSource,
  SOURCE_PREFERENCE_KEY,
} from "../../platform/save-source.ts"
import { initOnlineAccount } from "../account/controller.ts"
import type { BrowserBattleControls } from "../battle/controller.ts"
import type { BrowserPairingControls } from "../pairing/controller.ts"
import { openNewEgg, registerTeamBusyGuard } from "../team/controller.ts"
import { setVisualTheme, visualTheme } from "../theme/controller.ts"

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T
const levels: readonly ExperienceLevel[] = ["low", "normal", "high"]
const descriptions: Record<ExperienceLevel, string> = {
  low: IntlModule.translate("controller.aFasterJourneyOneTenthOfTheOriginal"),
  normal: IntlModule.translate("controller.aSteadyJourneyHalfTheOriginalExperience"),
  high: IntlModule.translate("controller.theOriginalPaceTakeYourTimeToEvolve"),
}

export const initBrowserOptions = async (): Promise<void> => {
  const theme = byId<HTMLSelectElement>("theme-select")
  theme.value = visualTheme()
  theme.addEventListener("change", () => {
    void setVisualTheme(theme.value === "color" ? "color" : "lcd").catch(() => {
      theme.value = visualTheme()
      byId("options-status").textContent = IntlModule.translate("theme.saveError")
    })
  })
  const language = document.querySelector<HTMLSelectElement>("#language-select")!
  language.value = IntlModule.locale
  language.addEventListener("change", () => {
    localStorage.setItem(LANGUAGE_PREFERENCE_KEY, language.value)
    // Reload all views together so models, notifications and controls use one locale.
    location.reload()
  })

  const dialog = byId<HTMLDialogElement>("options-dialog")
  const landscape = byId<HTMLButtonElement>("landscape-motion")
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  const describeLandscape = () => {
    const on = landscapeMotionEnabled(localStorage.getItem(LANDSCAPE_MOTION_KEY), reducedMotion.matches)
    landscape.setAttribute("aria-pressed", String(on))
    byId("landscape-motion-state").textContent = on
      ? IntlModule.translate("controller.on")
      : IntlModule.translate("controller.off")
  }
  landscape.addEventListener("click", () => {
    const on = landscape.getAttribute("aria-pressed") !== "true"
    localStorage.setItem(LANDSCAPE_MOTION_KEY, on ? "on" : "off")
    describeLandscape()
  })
  window.addEventListener("storage", (event) => {
    if (event.key === LANDSCAPE_MOTION_KEY || event.key === null) describeLandscape()
  })
  reducedMotion.addEventListener("change", describeLandscape)
  describeLandscape()
  const computer = byId<HTMLInputElement>("source-computer")
  const browser = byId<HTMLInputElement>("source-browser")
  const fieldset = byId<HTMLFieldSetElement>("browser-options")
  const newPartnerOptions = byId<HTMLFieldSetElement>("new-partner-options")
  const slider = byId<HTMLInputElement>("experience-level")
  const description = byId<HTMLElement>("experience-description")
  const status = byId<HTMLElement>("options-status")
  const backupFile = byId<HTMLInputElement>("backup-file")
  const backupConfirm = byId<HTMLElement>("backup-confirm")
  const backupRestore = byId<HTMLButtonElement>("backup-restore")
  const importDialog = byId<HTMLDialogElement>("backup-import-dialog")
  const importStatus = byId("backup-import-status")
  const backupResult = byId("backup-result")
  let pendingBackup: PortableSave | null = null
  let importContext: OnlineContext | undefined
  let undoContext: OnlineContext | undefined
  let previousSelected = false
  let importing = false
  const dismissResult = (): void => {
    backupResult.hidden = true
    undoContext = undefined
  }
  const showResult = async (key = "backup.imported"): Promise<void> => {
    const message = byId("backup-result-message")
    message.dataset.i18n = `web:${key}`
    message.textContent = IntlModule.translate(key)
    undoContext = await readOnlineContext()
    backupResult.hidden = false
  }
  byId("backup-result-close").addEventListener("click", dismissResult)
  window.addEventListener("digital-pet:backup-restored", () => void showResult("backup.recovered"))
  window.addEventListener("digital-pet:save-updated", () => {
    if (undoContext)
      void readOnlineContext().then((current) => {
        if (undoContext && !sameContext(current, undoContext)) dismissResult()
      })
  })
  let pairing: BrowserPairingControls | undefined
  let battles: BrowserBattleControls | undefined
  let social: BrowserPairingControls | undefined
  let available: boolean | null = null
  let source = resolveSaveSource(
    localStorage.getItem(SOURCE_PREFERENCE_KEY),
    null,
    localStorage.getItem(ACTIVE_SOURCE_KEY),
  )

  const browserOnly = document.documentElement.dataset.saveHost === "browser"
  available = await checkComputerSave(browserOnly)
  source = resolveSaveSource(
    localStorage.getItem(SOURCE_PREFERENCE_KEY),
    available,
    localStorage.getItem(ACTIVE_SOURCE_KEY),
  )
  const describeAvailability = () => {
    computer.disabled = available !== true
    byId("computer-availability").textContent =
      available === true
        ? IntlModule.translate("controller.available")
        : available === false
          ? IntlModule.translate("controller.unavailable")
          : IntlModule.translate("controller.offline")
    byId("computer-connection-hint").textContent =
      available === true
        ? IntlModule.translate("controller.yourComputerCompanionIsReady")
        : browserOnly
          ? IntlModule.translate("controller.useTheLocalAppOnYourComputerTo")
          : available === false
            ? IntlModule.translate("controller.noComputerCompanionFoundStartOneInCursor")
            : IntlModule.translate("controller.openDigitalPetOnThisComputerThenTry")
    byId("computer-retry").hidden = browserOnly || available === true
  }
  describeAvailability()

  const describe = (level: ExperienceLevel): void => {
    description.textContent = descriptions[level]
    slider.setAttribute(
      "aria-valuetext",
      level === "low"
        ? IntlModule.translate("controller.low")
        : level === "normal"
          ? IntlModule.translate("controller.normal")
          : IntlModule.translate("controller.high"),
    )
    const index = levels.indexOf(level)
    byId("experience-amount").textContent = level === "low" ? "10%" : level === "normal" ? "50%" : "100%"
    byId("experience-control").style.setProperty("--range-fill", `${index * 50}%`)
    for (const button of Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-experience-index]")))
      button.setAttribute("aria-pressed", String(Number(button.dataset.experienceIndex) === index))
  }
  const refreshSettings = async (): Promise<void> => {
    if (source !== "browser") return
    const pet = await readLocalState()
    byId("growth-help").hidden = !pet.webXP
    byId("experience-control").closest("section")!.hidden = Boolean(pet.webXP)
    const level = pet.experienceLevel ?? "high"
    slider.value = String(levels.indexOf(level))
    describe(level)
    byId("backup-previous").hidden = !(await hasPreviousSave())
  }
  const updateSource = async (): Promise<void> => {
    localStorage.setItem(ACTIVE_SOURCE_KEY, source)
    computer.checked = source === "sqlite"
    browser.checked = source === "browser"
    fieldset.disabled = source !== "browser"
    byId<HTMLFieldSetElement>("browser-backup-options").disabled = source !== "browser"
    newPartnerOptions.disabled = source !== "browser"
    byId("browser-options-hint").hidden = source === "browser"
    backupConfirm.hidden = true
    pendingBackup = null
    pairing?.setBrowserEnabled(source === "browser")
    battles?.setBrowserEnabled(source === "browser")
    social?.setBrowserEnabled(source === "browser")
    await refreshSettings()
    refreshBrowserViews()
  }
  describe("high")
  await updateSource()
  let checking: Promise<void> | undefined
  const refreshAvailability = (): Promise<void> => {
    if (checking) return checking
    checking = (async () => {
      const previous = available
      available = await checkComputerSave(browserOnly)
      describeAvailability()
      const next = resolveSaveSource(
        localStorage.getItem(SOURCE_PREFERENCE_KEY),
        available,
        localStorage.getItem(ACTIVE_SOURCE_KEY),
      )
      if (next !== source || previous !== available) {
        source = next
        await updateSource()
      } else await refreshSettings()
    })().finally(() => {
      checking = undefined
    })
    return checking
  }
  byId("options-button").addEventListener("click", () => {
    byId("options-status").textContent = ""
    dialog.showModal()
    byId("options-button").setAttribute("aria-expanded", "true")
    dialog.querySelector(".dialog-body")?.scrollTo(0, 0)
    void refreshAvailability()
  })
  dialog.addEventListener("close", () => {
    byId("options-button").setAttribute("aria-expanded", "false")
    dismissResult()
  })
  byId("computer-retry").addEventListener("click", () => {
    void refreshAvailability()
  })
  window.addEventListener("online", () => {
    void refreshAvailability()
  })
  window.addEventListener("storage", (event) => {
    if (event.key !== SOURCE_PREFERENCE_KEY) return
    source = resolveSaveSource(event.newValue, available, localStorage.getItem(ACTIVE_SOURCE_KEY))
    void updateSource()
  })
  for (const radio of [computer, browser])
    radio.addEventListener("change", () => {
      if (social?.busy) {
        computer.checked = source === "sqlite"
        browser.checked = source === "browser"
        status.textContent = IntlModule.translate("social.busy")
        return
      }
      source = radio.value === "browser" ? "browser" : "sqlite"
      localStorage.setItem(SOURCE_PREFERENCE_KEY, source)
      void updateSource()
        .then(() => {
          status.textContent = ""
        })
        .catch((error: unknown) => {
          status.textContent = String(error)
        })
    })
  slider.addEventListener("input", () => describe(levels[Number(slider.value)] ?? "high"))
  byId("backup-download").addEventListener("click", async () => {
    if (source !== "browser") return
    try {
      const blob = new Blob([JSON.stringify(await exportSave())], {
        type: "application/json",
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `digital-pet-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      status.textContent = IntlModule.translate("controller.backupDownloadedKeepTheFileSomewhereSafe")
    } catch (error) {
      status.textContent = String(error)
    }
  })
  const describeImport = (): void => {
    const title = byId("backup-import-title")
    const key = previousSelected ? "backup.recoverTitle" : "backup.title"
    title.dataset.i18n = `web:${key}`
    title.textContent = IntlModule.translate(key)
    byId("backup-accept")
      .querySelector("path")
      ?.setAttribute("d", ACTION_ICON_PATHS[previousSelected ? "restore" : "import"])
  }
  const showPreview = (): void => {
    describeImport()
    byId("backup-picker").hidden = true
    backupConfirm.hidden = false
    const label = byId("backup-accept-label")
    label.dataset.i18n = previousSelected ? "web:backup.recover" : "web:backup.import"
    label.textContent = IntlModule.translate(previousSelected ? "backup.recover" : "backup.import")
    if (!importDialog.open) importDialog.showModal()
    byId("backup-cancel").focus()
  }
  byId("backup-import").addEventListener("click", () => {
    dismissResult()
    previousSelected = false
    describeImport()
    backupConfirm.hidden = true
    byId("backup-picker").hidden = false
    importStatus.textContent = ""
    importDialog.showModal()
    void refreshSettings()
    backupFile.click()
  })
  byId("backup-choose").addEventListener("click", () => backupFile.click())
  importDialog.addEventListener("cancel", (event) => {
    if (importing) event.preventDefault()
  })
  importDialog.addEventListener("close", () => {
    pendingBackup = null
    importContext = undefined
    previousSelected = false
    backupConfirm.hidden = true
    byId("backup-import").focus()
  })
  backupFile.addEventListener("change", async () => {
    const file = backupFile.files?.[0]
    backupFile.value = ""
    pendingBackup = null
    previousSelected = false
    importStatus.textContent = ""
    if (!file || source !== "browser") return
    if (file.size > MAX_BACKUP_BYTES) {
      importStatus.textContent = IntlModule.translate("controller.thisBackupFileIsTooLarge")
      return
    }
    try {
      pendingBackup = parsePortableSave(JSON.parse(await file.text()) as unknown, MAX_BACKUP_BYTES)
      importContext = await readOnlineContext()
      byId("backup-pet-name").textContent = DIGIMON_CATALOG.byId.get(pendingBackup.state.currentNodeId)?.nameEn ?? ""
      byId("backup-preview").textContent = file.name
      showPreview()
    } catch {
      importStatus.textContent = IntlModule.translate("controller.thisBackupCouldNotBeRead")
    }
  })
  byId("backup-previous").addEventListener("click", async () => {
    previousSelected = true
    pendingBackup = null
    importContext = await readOnlineContext()
    byId("backup-pet-name").textContent = IntlModule.translate("backup.previous")
    byId("backup-preview").textContent = ""
    showPreview()
  })
  byId("backup-cancel").addEventListener("click", () => importDialog.close())
  byId("backup-accept").addEventListener("click", async () => {
    if (importing || source !== "browser" || !importContext || (!pendingBackup && !previousSelected)) return
    if (pairing?.busy || battles?.busy || social?.busy) {
      importStatus.textContent = IntlModule.translate("controller.finishTheCurrentTransferOrBattleFirst")
      return
    }
    importing = true
    const controls = ["backup-accept", "backup-cancel", "backup-dialog-close"].map((id) => byId<HTMLButtonElement>(id))
    for (const control of controls) control.disabled = true
    try {
      if (previousSelected) {
        if (!(await restorePreviousSave(importContext)))
          throw new Error(IntlModule.translate("controller.thereIsNoPreviousSaveToRestore"))
      } else if (pendingBackup) await replaceLocalState(pendingBackup, importContext)
      const resultKey = previousSelected ? "backup.recovered" : "backup.imported"
      importDialog.close()
      refreshBrowserViews()
      status.textContent = ""
      await showResult(resultKey)
    } catch (error) {
      importStatus.textContent =
        error instanceof Error && error.message === "online.saveChanged"
          ? IntlModule.translate("online.saveChanged")
          : String(error)
    } finally {
      importing = false
      for (const control of controls) control.disabled = false
    }
  })
  backupRestore.addEventListener("click", async () => {
    if (source !== "browser" || !undoContext || backupRestore.disabled) return
    if (pairing?.busy || battles?.busy || social?.busy) {
      status.textContent = IntlModule.translate("controller.finishTheCurrentTransferOrBattleFirst")
      return
    }
    backupRestore.disabled = true
    try {
      if (await restorePreviousSave(undoContext)) {
        refreshBrowserViews()
        status.textContent = IntlModule.translate("controller.previousSaveRestored")
      }
      dismissResult()
    } catch {
      dismissResult()
      status.textContent = IntlModule.translate("online.saveChanged")
    } finally {
      backupRestore.disabled = false
    }
  })
  for (const button of Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-experience-index]")))
    button.addEventListener("click", () => {
      slider.value = button.dataset.experienceIndex ?? "2"
      slider.dispatchEvent(new Event("input"))
      slider.dispatchEvent(new Event("change"))
    })
  slider.addEventListener("change", async () => {
    if (source !== "browser") return
    if (pairing?.busy || battles?.busy || social?.busy) {
      status.textContent = IntlModule.translate("controller.finishTheCurrentTransferOrBattleFirst")
      await refreshSettings()
      return
    }
    try {
      await setExperienceLevel(levels[Number(slider.value)] ?? "high")
      refreshBrowserViews()
      status.textContent = IntlModule.translate("controller.experienceRequirementSaved")
    } catch (error) {
      status.textContent = String(error)
    }
  })
  registerTeamBusyGuard(() => Boolean(pairing?.busy || battles?.busy || social?.busy))
  byId("new-partner").addEventListener("click", () => {
    if (source !== "browser") return
    if (pairing?.busy || battles?.busy || social?.busy) {
      status.textContent = IntlModule.translate("controller.finishTheCurrentTransferOrBattleFirst")
      return
    }
    dialog.close()
    openNewEgg()
  })
  window.addEventListener("digital-pet:save-updated", () => {
    void refreshSettings()
  })
  await initOnlineAccount(() => Boolean(pairing?.busy || battles?.busy || social?.busy))
  try {
    const module = await import("../pairing/controller.ts")
    pairing = await module.initBrowserPairing(() => Boolean(battles?.busy || social?.busy))
    pairing.setBrowserEnabled(source === "browser")
  } catch (error) {
    byId("pair-summary").textContent = IntlModule.translate("controller.devicePairingUnavailable", {
      value0: String(error),
    })
  }
  try {
    const module = await import("../battle/controller.ts")
    battles = await module.initBrowserBattles(() => Boolean(pairing?.busy || social?.busy))
    battles.setBrowserEnabled(source === "browser")
  } catch (error) {
    byId("battle-status").textContent = IntlModule.translate("controller.playerBattlesUnavailable", {
      value0: String(error),
    })
    byId<HTMLButtonElement>("battle-button").disabled = true
    byId("battle-button").title = IntlModule.translate("controller.playerBattlesUnavailableReloadToTryAgain")
  }
  try {
    const module = await import("../social/controller.ts")
    social = await module.initBrowserSocial(
      () => Boolean(pairing?.busy || battles?.busy),
      (accountId) => {
        if (!battles) throw new Error("social.offline")
        battles.challengeFriend(accountId)
      },
    )
    social.setBrowserEnabled(source === "browser")
  } catch {
    byId("social-status").textContent = IntlModule.translate("social.offline")
  }
}
