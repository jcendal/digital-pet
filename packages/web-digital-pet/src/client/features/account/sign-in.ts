import { IntlModule } from "../../../shared/i18n.ts"

const t = (key: string) => IntlModule.translate("online." + key)
const pending = "online:signing-in"
export const initSignIn = () => {
  const dialog = document.querySelector<HTMLDialogElement>("#online-migration")!
  const controls = Array.from(document.querySelectorAll<HTMLAnchorElement>("a.google-action"))
  const failure = new URL(location.href).searchParams.get("login")
  const returning = sessionStorage.getItem(pending) === "1" || failure === "failed" || failure === "cancelled"
  if (failure === "failed" || failure === "cancelled") {
    const clean = new URL(location.href)
    clean.searchParams.delete("login")
    history.replaceState(history.state, "", clean)
  }
  let opening = false
  let offline = false
  let slow: number | undefined
  let timeout: number | undefined
  const render = (key: string, reason = "", busy = false) => {
    for (const control of controls) {
      const label = control.querySelector<HTMLElement>("[data-i18n]")!
      label.dataset.i18n = "web:online." + key
      label.textContent = t(key)
      control.setAttribute("aria-busy", String(busy))
      control.setAttribute("aria-disabled", String(busy))
      const feedback = control.nextElementSibling as HTMLElement
      feedback.textContent = reason ? t(reason) : ""
      feedback.hidden = !reason
    }
  }
  const finish = (reason = "") => {
    opening = false
    offline = reason === "loginOffline"
    clearTimeout(slow)
    clearTimeout(timeout)
    sessionStorage.removeItem(pending)
    render(reason ? "retryLogin" : "google", reason)
  }
  const fail = () => finish(navigator.onLine ? "loginFailed" : "loginOffline")
  if (returning && !dialog.open) dialog.showModal()
  render("checkSession", "", true)
  for (const control of controls) {
    control.addEventListener("click", (event) => {
      event.preventDefault()
      if (opening || control.getAttribute("aria-disabled") === "true") return
      if (!navigator.onLine) return fail()
      opening = true
      sessionStorage.setItem(pending, "1")
      render("openGoogle", "", true)
      slow = window.setTimeout(() => render("openGoogle", "loginSlow", true), 4000)
      timeout = window.setTimeout(() => {
        window.stop()
        fail()
      }, 30_000)
      location.assign(control.href)
    })
  }
  const cancel = () => {
    if (!opening) return
    window.stop()
    finish()
  }
  dialog.addEventListener("close", cancel)
  document.getElementById("options-dialog")?.addEventListener("close", cancel)
  window.addEventListener("online", () => {
    if (offline && !opening) finish()
  })
  window.addEventListener("offline", () => {
    if (opening) {
      window.stop()
      fail()
    }
  })
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && opening) finish("loginCancelled")
  })
  return {
    connected: () => {
      if (opening) return
      finish()
      if (dialog.open) dialog.close()
    },
    signedOut: () => {
      if (opening) return
      finish(returning ? (failure === "failed" ? "loginFailed" : "loginCancelled") : "")
      if (!dialog.open && !localStorage.getItem("online:migration-dismissed")) dialog.showModal()
    },
    failed: () => {
      if (!opening) fail()
    },
  }
}
