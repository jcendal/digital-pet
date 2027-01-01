import { trainingFrames } from "@jcendal/digital-pet-animation/sequences/training.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import {
  calendar,
  type Drill,
  drills,
  type Session,
  score,
  type TrainingAction,
  today,
  trainingCue,
} from "../../../domain/adventure/training.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { visitGym } from "../../persistence/training-store.ts"
import { symbol } from "../../presentation/symbol.ts"
import { target } from "./area-view.ts"
import { playCue } from "./gym-input.ts"
import { gymScene } from "./gym-scene.ts"
import { element, label, nameOf } from "./route-elements.ts"
import "./gym.css"

const t = (key: string) => IntlModule.translate("gym." + key)
const icon = (d: Drill) => (d === "precision" ? target() : symbol(d))
const button = (caption: string, run: () => void, cls = "") => {
  const b = element("button", caption, cls)
  b.type = "button"
  b.onclick = run
  return b
}
const marksFor = (session: Session) => {
  const box = element("div", "", "gym-marks")
  const count = session.marks.length >= 3 && session.marks.slice(0, 3).every(Boolean) ? 4 : 3
  for (let i = 0; i < count; i++) {
    const hit = session.marks[i]
    const mark = element("i", "", hit === undefined ? "" : hit ? "ok" : "miss")
    if (i === 3) mark.classList.add("extra")
    mark.setAttribute("aria-label", hit === undefined ? String(i + 1) : t(hit ? "hit" : "miss"))
    box.append(mark)
  }
  return box
}

export const openGym = async (info: { id: string; partnerId: string }, trigger: HTMLButtonElement) => {
  const node = DIGIMON_CATALOG.byId.get(info.id)
  const screen = document.querySelector<HTMLElement>(".partner-device .screen")
  if (!node || !screen || screen.querySelector(".gym,.route-panel")) return
  const root = element("section", "", "gym")
  const masthead = screen.parentElement?.querySelector("h1")
  const original = masthead?.textContent
  if (masthead) masthead.textContent = t("title")
  root.lang = IntlModule.locale
  root.dataset.theme = document.documentElement.dataset.theme ?? "lcd"
  root.setAttribute("aria-label", t("title"))
  const visible = () =>
    root.isConnected &&
    !document.hidden &&
    (!window.frameElement || window.frameElement.classList.contains("active")) &&
    !window.top?.document.querySelector("dialog[open]")
  const life = new AbortController()
  let timer = 0,
    midnight = 0
  let stop: (() => void) | undefined
  let assisted = false
  let writing = false
  let pause: (() => void) | undefined
  let repaint = () => {}
  const cancel = () => {
    stop?.()
    stop = undefined
    pause = undefined
    window.clearTimeout(timer)
  }
  const close = () => {
    cancel()
    window.clearTimeout(midnight)
    life.abort()
    root.remove()
    if (masthead && masthead.textContent === t("title")) masthead.textContent = original ?? ""
    if (window.frameElement?.classList.contains("active")) trigger.focus({ preventScroll: true })
  }
  root.addEventListener("gym-close", close)
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !writing) {
        e.preventDefault()
        if (pause) pause()
        else close()
      }
    },
    { signal: life.signal },
  )
  const failure = () => {
    cancel()
    if (root.isConnected) root.replaceChildren(element("p", t("error")), button(label("back"), close))
  }
  root.dataset.partner = info.partnerId
  root.dataset.node = info.id
  screen.append(root)
  const key = { partnerId: info.partnerId, nodeId: info.id }
  try {
    const color = document.documentElement.dataset.theme === "color"
    const [data, frames] = await Promise.all([visitGym(key), trainingFrames(node, color)])
    if (!root.isConnected) return
    if (
      !data ||
      (data.training &&
        (data.training.day > data.scope.day ||
          (data.training.day === data.scope.day && Date.now() >= data.training.expires)))
    )
      return failure()
    const { scope } = data
    let sessions = today(data.training, Date.now())?.sessions ?? {}
    const dayValid = () => {
      const now = Date.now()
      return (
        scope.day === calendar(now).day &&
        (!data.training || data.training.day !== scope.day || now < data.training.expires)
      )
    }
    const recheck = () => {
      if (!dayValid()) close()
    }
    document.addEventListener("visibilitychange", recheck, { signal: life.signal })
    window.addEventListener("focus", recheck, { signal: life.signal })
    const expires = calendar(Date.now()).expires
    const reset = data.training?.day === scope.day ? Math.min(expires, data.training.expires) : expires
    midnight = window.setTimeout(close, Math.max(0, reset - Date.now()))
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("digital-pet:gym") : undefined
    if (channel) {
      channel.onmessage = (event) => {
        if (event.data === scope.saveId) close()
      }
      life.signal.addEventListener("abort", () => channel.close())
    }
    const watch = new ResizeObserver(() => repaint())
    life.signal.addEventListener("abort", () => watch.disconnect())
    const canvas = element("canvas")
    const scene = element("div", "", "gym-scene")
    const banner = element("div", "", "gym-banner")
    banner.setAttribute("role", "status")
    scene.append(canvas, banner)
    const paint = gymScene(canvas, frames, color)
    watch.observe(scene)
    const write = async (drill: Drill, action: TrainingAction, show: (s: Session) => void) => {
      if (writing || !visible()) return
      writing = true
      try {
        const next = await visitGym(key, { expected: scope, drill, action })
        const session = next?.training?.sessions[drill]
        if (!session || !next?.training) return failure()
        sessions = next.training.sessions
        if (!root.isConnected) return
        channel?.postMessage(scope.saveId)
        window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
        show(session)
      } catch {
        failure()
      } finally {
        writing = false
      }
    }
    const home = () => {
      cancel()
      if (!dayValid()) return close()
      banner.textContent = ""
      const head = element("header")
      const back = button("‹ " + label("back"), close, "gym-link")
      head.append(back, element("span", nameOf(node.id)))
      const count = drills.filter((d) => sessions[d]?.done).length
      const row = element("div", t("today") + " · " + count + " / 3", "gym-line")
      row.append(element("small", t("until")))
      root.replaceChildren(head, scene, row)
      for (const d of drills) {
        const session = sessions[d]
        const card = button("", () => exercise(d, session), session?.done ? "gym-card done" : "gym-card")
        card.dataset.drill = d
        card.append(
          icon(d),
          element("strong", t(d)),
          element("span", session?.done ? "+" + score(session) : session ? label("resume") : t("train")),
          symbol(session?.done ? "check" : "next"),
        )
        root.append(card)
      }
      repaint = () => paint()
      repaint()
      back.focus({ preventScroll: true })
    }
    const exercise = (drill: Drill, saved?: Session, play = false, feedback?: boolean) => {
      cancel()
      if (!dayValid()) return close()
      const session = saved ?? { seed: 0, marks: [], done: false }
      const cue = trainingCue(drill, session)
      const header = element("header")
      const title = element("strong", t(drill))
      title.prepend(icon(drill))
      header.append(title, marksFor(session))
      root.replaceChildren(header, scene)
      const meter = element("div", "", "gym-meter")
      meter.style.setProperty("--start", (cue.center - cue.tolerance) * 100 + "%")
      meter.style.setProperty("--end", (cue.center + cue.tolerance) * 100 + "%")
      meter.append(element("i"))
      const note = element("div", "", "gym-note")
      const actions = element("div", "", "gym-actions")
      const special = session.marks.length === 3 && session.marks.every(Boolean) && !session.done
      banner.classList.toggle("bad", feedback === false)
      banner.textContent =
        feedback !== undefined
          ? t(feedback ? "hit" : "miss")
          : session.done
            ? t(score(session) === 4 ? "perfect" : score(session) ? "completed" : "zero")
            : special
              ? t("extra")
              : ""
      if (drill === "strength" && !session.done && feedback === undefined) root.append(meter)
      root.append(note, actions)
      repaint = () =>
        paint({
          drill,
          cue,
          time: drill === "evasion" ? cue.crossing - 480 : 0,
          action: undefined,
          ...(feedback !== undefined || session.done ? { outcome: feedback ?? Boolean(score(session)) } : {}),
        })
      repaint()
      if (feedback !== undefined) {
        note.textContent = t(drill + "Scope") + " +" + session.marks.filter(Boolean).length
        const next = button(session.done ? t("completed") : t("next"), () => {})
        next.disabled = true
        actions.append(next)
        timer = window.setTimeout(() => exercise(drill, session, visible() && !session.done), 700)
        return
      }
      if (session.done) {
        note.className = "gym-receipt"
        note.append(
          icon(drill),
          element("strong", t(drill + "Scope") + " +" + score(session)),
          element("small", t("until")),
        )
        const back = button(t("back"), home, "primary-action")
        actions.append(back)
        back.focus({ preventScroll: true })
        return
      }
      const instruction = () => t(drill === "strength" && assisted ? "toggleHelp" : drill + "Help")
      note.textContent = instruction()
      if (!play) {
        const assist = button(
          t("slower"),
          () => {
            assisted = !assisted
            assist.setAttribute("aria-pressed", String(assisted))
            note.textContent = instruction()
          },
          "gym-assist",
        )
        assist.setAttribute("aria-pressed", String(assisted))
        root.insertBefore(assist, actions)
        const start = button(
          saved ? label("resume") : t("begin"),
          () => {
            if (saved) exercise(drill, saved, true)
            else void write(drill, { kind: "start" }, (s) => exercise(drill, s, true))
          },
          "primary-action",
        )
        actions.append(button(label("back"), home), start)
        start.focus({ preventScroll: true })
        return
      }
      const commit = (kind: "hit" | "miss" | "finish", show: (s: Session) => void) =>
        write(drill, { kind, seed: session.seed, index: session.marks.length }, show)
      const suspend = () => {
        if (writing) return
        cancel()
        banner.classList.remove("bad")
        banner.textContent = t("paused")
        actions.replaceChildren(
          button(t("finish"), () => {
            note.textContent = t("forfeit")
            actions.replaceChildren(
              button(label("resume"), () => exercise(drill, session, true)),
              button(t("confirm"), () => void commit("finish", (s) => exercise(drill, s))),
            )
          }),
          button(label("resume"), () => exercise(drill, session, true), "primary-action"),
        )
      }
      pause = suspend
      const triggerButton = button(
        t(drill === "strength" && assisted ? "toggle" : drill + "Action"),
        () => {},
        "primary-action",
      )
      actions.append(button(label("pause"), suspend), triggerButton)
      repaint = () => {}
      stop = playCue({
        drill,
        session,
        button: triggerButton,
        meter,
        assisted,
        paint,
        visible,
        pause: suspend,
        settle: (hit) => {
          triggerButton.disabled = true
          void commit(hit ? "hit" : "miss", (s) => exercise(drill, s, false, hit))
        },
      })
      if (special)
        timer = window.setTimeout(() => {
          banner.textContent = ""
        }, 650)
    }
    home()
  } catch {
    failure()
  }
}
