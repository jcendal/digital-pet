import { displayCode, normalizeCode, type Profile, type SocialState, validCode } from "../../../domain/social/model.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { currentOnlineSession } from "../../platform/online-api.ts"
import type { SocialSession } from "./session.ts"

const t = (key: string) => IntlModule.translate(`social.${key}`)
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const pendingKey = "digital-pet:friend-invite"

function friendCode(input: string): string {
  const raw = input.trim()
  if (validCode(normalizeCode(raw))) return normalizeCode(raw)
  try {
    const url = new URL(raw, location.origin)
    if (url.origin === location.origin && url.pathname === "/" && url.hash.startsWith("#invite?"))
      return normalizeCode(new URLSearchParams(url.hash.slice(8)).get("code") ?? "")
  } catch {
    return ""
  }
  return ""
}

export function friendInvitations(
  engine: SocialSession,
  read: () => SocialState,
  ensureProfile: () => boolean,
  navigate: (view: string) => void,
  preview: (code: string, profile: Profile) => void,
  note: (message: string) => void,
) {
  const dialog = el<HTMLDialogElement>("friend-dialog")
  const input = el<HTMLInputElement>("social-target")
  const submit = el<HTMLButtonElement>("social-connect")
  const status = el("social-add-status")
  const feedback = el("friend-copy-status")
  let revision = 0
  let afterAlias: string | undefined
  const reset = () => {
    revision++
    submit.disabled = false
    status.textContent = ""
    feedback.textContent = ""
  }
  const lookup = async () => {
    reset()
    const code = friendCode(input.value)
    if (!validCode(code)) {
      status.textContent = t(/^\d{6}$/.test(input.value.trim()) ? "battleCodeHint" : "invalidFriendCode")
      return
    }
    const state = read()
    if (code === engine.code || state.friends[code]) {
      status.textContent = t(code === engine.code ? "self" : "alreadyFriend")
      return
    }
    if (
      [...Object.values(state.inbox), ...Object.values(state.outbox)].some(
        (r) => r.event.kind === "invite" && r.code === code && r.state === "pending",
      )
    ) {
      dialog.close()
      navigate("activity")
      note(t("requestPending"))
      return
    }
    const attempt = revision
    submit.disabled = true
    status.textContent = t("searching")
    try {
      const profile = await engine.lookup(code)
      if (attempt !== revision || !dialog.open) return
      dialog.close()
      preview(code, profile)
    } catch (error) {
      if (attempt === revision && dialog.open) {
        submit.disabled = false
        status.textContent = t(
          error instanceof Error && error.message === "social.notFound" ? "notFound" : "searchFailed",
        )
      }
    }
  }
  const open = (code = "") => {
    if (!ensureProfile()) {
      if (currentOnlineSession() && location.hash === "#profile") afterAlias = code
      else if (code && !currentOnlineSession()) sessionStorage.setItem(pendingKey, code)
      return
    }
    reset()
    input.value = code && validCode(code) ? displayCode(code) : ""
    if (!dialog.open) dialog.showModal()
    if (code) void lookup()
  }
  const route = () => {
    if (location.hash.startsWith("#invite?")) {
      const code = friendCode(location.href)
      history.replaceState(history.state, "", "/#friends")
      sessionStorage.removeItem(pendingKey)
      if (!validCode(code)) return note(t("invalidFriendCode"))
      open(code)
    } else if (currentOnlineSession() && sessionStorage.getItem(pendingKey)) {
      const code = sessionStorage.getItem(pendingKey)
      sessionStorage.removeItem(pendingKey)
      if (validCode(code)) {
        navigate("friends")
        open(code)
      }
    } else if (dialog.open && location.hash !== "#friends") dialog.close()
  }
  const copy = async (value: string) => {
    const attempt = revision
    try {
      await navigator.clipboard.writeText(value)
      if (attempt === revision) feedback.textContent = t("copied")
    } catch {
      if (attempt === revision) feedback.textContent = t("copyFailed")
    }
  }
  el("friends-copy-code").addEventListener("click", () => void copy(displayCode(engine.code)))
  el("friends-copy-invite").addEventListener("click", () => void copy(`${location.origin}/#invite?code=${engine.code}`))
  el("social-add").addEventListener("click", () => open())
  input.addEventListener("input", reset)
  dialog.addEventListener("close", () => {
    if (!dialog.open) reset()
  })
  el("social-add-form").addEventListener("submit", (event) => {
    event.preventDefault()
    if (!submit.disabled) void lookup()
  })
  el("online-migration").addEventListener("close", () => {
    if (!currentOnlineSession()) sessionStorage.removeItem(pendingKey)
  })
  window.addEventListener("hashchange", route)
  window.addEventListener("popstate", route)
  window.addEventListener("digital-pet:account-changed", () => {
    if (dialog.open) dialog.close()
    afterAlias = undefined
  })
  window.addEventListener("digital-pet:social-view-open", () => {
    if (location.hash !== "#profile") afterAlias = undefined
  })
  return {
    route,
    aliasSaved() {
      if (afterAlias === undefined) return
      const code = afterAlias
      afterAlias = undefined
      navigate("friends")
      open(code)
    },
  }
}
