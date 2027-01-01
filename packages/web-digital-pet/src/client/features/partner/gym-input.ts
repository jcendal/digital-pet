import { type Drill, type Session, trainingCue } from "../../../domain/adventure/training.ts"
import type { gymScene } from "./gym-scene.ts"

type CueInput = {
  drill: Drill
  session: Session
  button: HTMLButtonElement
  meter: HTMLElement
  assisted: boolean
  paint: ReturnType<typeof gymScene>
  visible: () => boolean
  pause: () => void
  settle: (success: boolean) => void
}

// One cue owns its input listeners. A paused or reloaded cue reuses the saved seed and attempt index.
export const playCue = ({ drill, session, button, meter, assisted, paint, visible, pause, settle }: CueInput) => {
  const life = new AbortController()
  const { signal } = life
  const cue = trainingCue(drill, session)
  const strength = drill === "strength"
  const speed = assisted ? 0.65 : 1
  let start = performance.now(),
    charging = false,
    acted: number | undefined
  let pointer: number | undefined
  let frame = 0
  const elapsed = (at: number) => Math.max(0, (at - start) * speed)
  const stop = () => {
    life.abort()
    cancelAnimationFrame(frame)
  }
  const suspend = () => {
    stop()
    pause()
  }
  const press = (at: number) => {
    if (acted !== undefined || !visible()) return
    if (strength && !charging) {
      start = at
      charging = true
      return
    }
    if (strength && !assisted && charging) return
    if (elapsed(at) < cue.timeout) acted = elapsed(at)
  }
  const release = (at: number) => {
    if (strength && charging && acted === undefined && elapsed(at) < cue.timeout) acted = elapsed(at)
  }
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0 || pointer !== undefined || acted !== undefined) return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      pointer = e.pointerId
      press(e.timeStamp)
    },
    { signal },
  )
  button.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId !== pointer) return
      pointer = undefined
      if (!assisted) release(e.timeStamp)
    },
    { signal },
  )
  button.addEventListener("pointercancel", suspend, { signal })
  button.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === pointer) suspend()
    },
    { signal },
  )
  button.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== " " && e.key !== "Enter") return
      e.preventDefault()
      if (!e.repeat) press(e.timeStamp)
    },
    { signal },
  )
  button.addEventListener(
    "click",
    (e) => {
      if (e.detail === 0) press(e.timeStamp)
    },
    { signal },
  )
  window.addEventListener("blur", suspend, { signal })
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) suspend()
    },
    { signal },
  )
  button.addEventListener(
    "blur",
    () => {
      if (strength && charging && !assisted && acted === undefined && pointer === undefined) suspend()
    },
    { signal },
  )
  button.addEventListener(
    "keyup",
    (e) => {
      if (!assisted && (e.key === " " || e.key === "Enter")) release(e.timeStamp)
    },
    { signal },
  )
  button.focus({ preventScroll: true })
  const tick = (at: number) => {
    if (!visible()) return suspend()
    const time = strength && !charging ? 0 : elapsed(at)
    const timeout = acted === undefined && time >= cue.timeout
    if (timeout) acted = cue.timeout
    if (strength) meter.style.setProperty("--charge", Math.min(100, (100 * (acted ?? time)) / cue.charge) + "%")
    const end =
      drill === "evasion" ? cue.crossing + 260 : acted === undefined ? Infinity : acted + (strength ? 455 : cue.flight)
    paint({ drill, cue, time, action: acted === cue.timeout ? undefined : acted })
    if (time >= end) {
      stop()
      settle(acted !== undefined && acted < cue.timeout && cue.success(acted))
      return
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return stop
}
