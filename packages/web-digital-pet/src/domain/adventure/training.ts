import type { DuelTraining } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"

export const drills = ["strength", "evasion", "precision"] as const
export type Drill = (typeof drills)[number]
export type Session = Readonly<{ seed: number; marks: readonly boolean[]; done: boolean }>
export type Training = Readonly<{
  version: 1
  owner: string
  day: number
  expires: number
  sessions: Partial<Record<Drill, Session>>
}>

export const calendar = (now: number) => {
  const d = new Date(now)
  const day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  return { day, expires: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() }
}
export const today = (training: Training | undefined, now: number) =>
  training && training.day === calendar(now).day && now < training.expires ? training : undefined

const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)
const exact = (x: Record<string, unknown>, keys: string[]) =>
  Object.keys(x).length === keys.length && keys.every((k) => Object.hasOwn(x, k))
const integer = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= 0
const needsFourth = (marks: readonly boolean[]) => marks.length >= 3 && marks.slice(0, 3).every(Boolean)
export const validTraining = (x: unknown, owner: string): x is Training => {
  if (
    !record(x) ||
    !exact(x, ["version", "owner", "day", "expires", "sessions"]) ||
    x.owner !== owner ||
    x.version !== 1 ||
    !integer(x.day) ||
    !integer(x.expires) ||
    !record(x.sessions)
  )
    return false
  const { day, expires, sessions } = x
  const midnight = new Date(Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100))
  if (
    midnight.getUTCFullYear() * 10000 + (midnight.getUTCMonth() + 1) * 100 + midnight.getUTCDate() !== day ||
    !Number.isFinite(midnight.getTime()) ||
    Math.abs(expires - midnight.getTime() - 86400000) > 14 * 3600000
  )
    return false
  return (
    Object.keys(sessions).length > 0 &&
    Object.entries(sessions).every(([key, s]) => {
      if (
        !drills.some((d) => d === key) ||
        !record(s) ||
        !exact(s, ["seed", "marks", "done"]) ||
        !integer(s.seed) ||
        s.seed > 0xffffffff ||
        typeof s.done !== "boolean" ||
        !Array.isArray(s.marks)
      )
        return false
      const marks = s.marks
      return (
        marks.length <= 4 &&
        Array.from(marks).every((m) => typeof m === "boolean") &&
        (marks.length < 4 || needsFourth(marks)) &&
        (!s.done ? marks.length < (needsFourth(marks) ? 4 : 3) : true)
      )
    })
  )
}
export const score = (session?: Session) => (session?.done ? session.marks.filter(Boolean).length : 0)
export const trainingBonus = (training: Training | undefined, now: number): DuelTraining | undefined => {
  const s = today(training, now)?.sessions
  if (!s) return
  const strength = score(s.strength),
    precision = score(s.precision),
    evasion = score(s.evasion)
  if (strength || precision || evasion) return { version: 1, strength, precision, evasion }
}
export type TrainingAction = { kind: "start" } | { kind: "hit" | "miss" | "finish"; seed: number; index: number }
export const train = (
  previous: Training | undefined,
  owner: string,
  drill: Drill,
  action: TrainingAction,
  day: number,
  now: number,
  seed: number,
): Training | null => {
  const date = calendar(now)
  if (
    day !== date.day ||
    (previous && (previous.owner !== owner || previous.day > day || (previous.day === day && now >= previous.expires)))
  )
    return null
  const current = today(previous, now) ?? { version: 1 as const, ...date, owner, sessions: {} as Training["sessions"] }
  const session = current.sessions[drill]
  let next: Session
  if (action.kind === "start") {
    if (session || !integer(seed) || seed > 0xffffffff) return null
    next = { seed, marks: [], done: false }
  } else {
    if (!session || session.done || session.seed !== action.seed || session.marks.length !== action.index) return null
    const marks = action.kind === "finish" ? session.marks : [...session.marks, action.kind === "hit"]
    next = {
      seed: session.seed,
      marks,
      done: action.kind === "finish" || marks.length === (needsFourth(marks) ? 4 : 3),
    }
  }
  return { ...current, sessions: { ...current.sessions, [drill]: next } }
}

// Both the input check and its artwork use the same timeline, independent of the display refresh rate.
export const trainingCue = (drill: Drill, session: Session) => {
  const i = session.marks.length
  const roll = ((session.seed >>> (i * 8)) & 255) / 255
  const extra = i === 3
  const center = 0.46 + roll * 0.32
  const tolerance = extra ? 0.063 : 0.105
  const crossing = 1500 + Math.round(roll * 520) - (extra ? 180 : 0)
  const flight = 310
  const charge = extra ? 1060 : 1310
  const period = extra ? 970 : 1390
  const target = (ms: number) => Math.sin(((ms - crossing) * Math.PI) / period)
  return {
    center,
    tolerance,
    charge,
    crossing,
    flight,
    target,
    timeout: drill === "evasion" ? crossing : drill === "strength" ? charge : crossing + period + 100,
    success: (ms: number) => {
      if (!Number.isFinite(ms) || ms < 0) return false
      if (drill === "strength") return Math.abs(ms / charge - center) <= tolerance
      if (drill === "evasion") return Math.abs(crossing - ms - 325) <= (extra ? 130 : 190)
      return ms < crossing + period + 100 && Math.abs(target(ms + flight)) <= (extra ? 0.28 : 0.4)
    },
  }
}
