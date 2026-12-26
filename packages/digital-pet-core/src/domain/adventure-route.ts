import { afterFight, battlePrice, initialEffects, type TripEffects, takeSupply } from "./adventure-rewards.ts"
import { combatOdds } from "./combat-odds.ts"
import type { DigimonNode } from "./digimon-node.ts"

export const RECIPES = { easy: "SFCRFVCRFEVB", medium: "SFCRFVCRFCVRFEVB", hard: "SFCRFVCRFCVRFCRFVEVB" } as const
export type Fight = Readonly<{ kind: "fight"; role: "resident" | "elite" | "boss" | "guardian"; nodeId: string }>
export type RouteOption =
  | Fight
  | Readonly<{ kind: "data"; amount: number }>
  | Readonly<{ kind: "shield" | "boost" | "reward" }>
export type RouteStop = Readonly<{
  kind: "start" | "view" | "fixed" | "fork" | "cache" | "elite" | "final"
  options: readonly RouteOption[]
}>
export type RoutePlan = Readonly<{
  stops: readonly RouteStop[]
  layout?: "lanes"
  finale: "boss" | "guardian" | "reward"
  extreme: boolean
  draws: readonly number[]
}>
type Candidate = Readonly<{ id: string; p: number; win: number; mean: number }>
export type RouteInput = Readonly<{
  withLives?: boolean
  odds?: (player: DigimonNode, opponent: DigimonNode) => ReturnType<typeof combatOdds>
  partner: DigimonNode
  bosses: readonly DigimonNode[]
  slot: 0 | 1
  residents: readonly DigimonNode[]
  difficulty: keyof typeof RECIPES
}>

export const fullShelter = (option: RouteOption, effects: TripEffects) =>
  option.kind === "shield" && effects.lives === 2

export const availableOptions = (stop: RouteStop, effects: TripEffects) =>
  stop.options
    .filter(
      (option) => !(option.kind === "shield" && effects.shield) && !(option.kind === "boost" && effects.boostRemaining),
    )
    .slice(0, 2)

const fight = (nodeId: string, role: Fight["role"] = "resident"): Fight => ({ kind: "fight", nodeId, role })
const data = (amount: number): RouteOption => ({ kind: "data", amount })
const interpolate = (first: number, last: number, index: number, count: number) =>
  first + ((last - first) * index) / (count - 1)
const nearest = (target: number) => (a: Candidate, b: Candidate) =>
  Math.abs(a.p - target) - Math.abs(b.p - target) || a.id.localeCompare(b.id)
const sample = (values: Candidate[], target: number, random: () => number, draws: number[]) => {
  if (!values.length) return undefined
  const roll = random()
  if (!(roll >= 0 && roll < 1)) throw new Error("Invalid route roll")
  // Six buckets reproduce draws from lists of one, two or three without serializing floats.
  const bucket = Math.floor(roll * 6)
  const index = Math.floor((bucket * Math.min(3, values.length)) / 6)
  draws.push(bucket)
  return values.sort(nearest(target))[index]
}
const meaningful = (left: Candidate, right: Candidate) =>
  left.p - right.p >= 0.07 && left.win < right.win && left.mean < right.mean

export type RouteProposal =
  | { kind: "ready"; plan: RoutePlan }
  | { kind: "unavailable"; reason: "egg" | "pool" | "fork" }

export const ROUTE_WIN_FLOOR = 0.2
export const mandatoryFights = (tier: RouteInput["difficulty"]) => RECIPES[tier].split("F").length - 1

/** Preview has no side effects. An extreme regional boss always needs an explicit opt-in. */
export const proposeRoute = (
  input: RouteInput,
  random: () => number,
  choice: "recommended" | "boss" = "recommended",
): RouteProposal => {
  const {
    partner,
    bosses,
    slot,
    difficulty,
    residents,
    odds: estimate = (a, b) => combatOdds(a.combatStats, b.combatStats),
  } = input
  const boss = bosses[slot]
  if (!boss || boss.stage === 0) throw new Error("Unknown finale")
  if (!partner.stage) return { kind: "unavailable", reason: "egg" }
  const recipe = RECIPES[difficulty]
  const draws: number[] = []
  const total = (key: string) => recipe.split(key).length - 1
  const required = mandatoryFights(difficulty)
  const excluded = new Set([partner.id, ...bosses.map((node) => node.id)])
  const candidates: Candidate[] = []
  for (const node of residents) {
    if (!node.stage || excluded.has(node.id)) continue
    excluded.add(node.id)
    const odds = estimate(partner, node)
    candidates.push({ id: node.id, p: odds.win, ...battlePrice(odds) })
  }
  const bossOdds = estimate(partner, boss).win
  const extreme = bossOdds < ROUTE_WIN_FLOOR
  const preferred = candidates.filter((c) => c.p >= ROUTE_WIN_FLOOR)
  const guardian =
    extreme && choice === "recommended"
      ? preferred
          .filter((g) => preferred.filter((c) => c !== g && c.p >= g.p).length >= required)
          .sort(nearest(0.38))[0]
      : undefined
  // Keep the local boss when training is impossible. Fill only missing slots with
  // the most approachable remaining locals, never a harder fight than the finale.
  const finale = guardian ? "guardian" : "boss"
  const floor = guardian?.p ?? bossOdds
  const pool = preferred.filter((c) => c !== guardian && c.p >= floor)
  if (pool.length < required) {
    const remaining = candidates
      .filter((c) => c.p < ROUTE_WIN_FLOOR && c.p >= floor)
      .sort((a, b) => b.p - a.p || a.id.localeCompare(b.id))
    pool.push(...remaining.slice(0, required - pool.length))
  }
  if (pool.length < required) return { kind: "unavailable", reason: "pool" }

  // Reserve the main path before drawing optional fights. Leave enough harder candidates to finish it.
  const used = new Set<string>()
  const fixed: Candidate[] = []
  let cap = 1
  for (let i = 0; i < required; i++) {
    const eligible = pool
      .filter((c) => !used.has(c.id) && c.p <= cap)
      .sort((a, b) => b.p - a.p || a.id.localeCompare(b.id))
    const pick = sample(
      eligible.slice(0, eligible.length - required + i + 1),
      interpolate(0.9, 0.55, i, required),
      random,
      draws,
    )
    if (!pick) return { kind: "unavailable", reason: "pool" }
    fixed.push(pick)
    cap = pick.p
    used.add(pick.id)
  }
  const choose = (valid: Candidate[], target: number) => {
    const fresh = valid.filter((c) => !used.has(c.id))
    const selected = sample(fresh.length ? fresh : valid, target, random, draws)
    if (selected) used.add(selected.id)
    return selected
  }
  const elite = choose(
    pool.filter((c) => c.p <= cap - 0.01),
    0.34,
  )
  let compulsory = 0,
    fork = 0,
    cache = 0
  let adjacent = new Set<string>()
  const stops: RouteStop[] = []
  for (const key of recipe) {
    if (key === "S" || key === "V") stops.push({ kind: key === "S" ? "start" : "view", options: [] })
    else if (key === "B") stops.push({ kind: "final", options: [fight(guardian?.id ?? boss.id, finale)] })
    else if (key === "F") {
      const resident = fixed[compulsory++]
      if (!resident) throw new Error("Incomplete route")
      adjacent = new Set([resident.id])
      stops.push({ kind: "fixed", options: [fight(resident.id)] })
    } else if (key === "E" && elite) {
      stops.push({ kind: "elite", options: [data(3), fight(elite.id, "elite")] })
    } else {
      const valid = pool.filter((c) => !adjacent.has(c.id) && c.id !== fixed[compulsory]?.id)
      if (key === "C") {
        const left = choose(valid, interpolate(0.8, 0.67, fork, total("C")))
        if (!left) return { kind: "unavailable", reason: "fork" }
        const right = choose(
          valid.filter((c) => meaningful(left, c)),
          interpolate(0.53, 0.41, fork++, total("C")),
        )
        adjacent = right ? new Set([left.id, right.id]) : new Set([...adjacent, left.id])
        stops.push({ kind: "fork", options: [fight(left.id), right ? fight(right.id) : data(3)] })
      } else {
        const value = key === "E" ? 3 : Math.round(interpolate(4, 10, cache++, total("R")))
        const preferred = key === "E" || cache % 2 === 0 ? "boost" : "shield"
        const options: RouteOption[] = [
          data(value),
          { kind: preferred },
          { kind: preferred === "shield" ? "boost" : "shield" },
        ]
        // The first two caches cannot be reached with both effects. Later ones may follow a data detour.
        if (cache > 2 || key === "E") {
          const fallback = choose(valid, 0.52)
          if (fallback) options.push(fight(fallback.id))
        }
        stops.push({ kind: "cache", options })
      }
    }
  }
  if (!hasUsableForks(stops, input.withLives)) return { kind: "unavailable", reason: "fork" }
  return { kind: "ready", plan: { stops, finale, extreme, draws } }
}

// A full shelter stays visible but cannot be chosen. Test every reachable pair of effects.
export const hasUsableForks = (stops: readonly RouteStop[], withLives = false) => {
  let states = [initialEffects(withLives)]
  for (const stop of stops) {
    if (stop.kind === "view" || stop.kind === "start") continue
    const next = new Map<number, TripEffects>()
    const add = (effects: TripEffects) =>
      next.set((effects.lives ?? Number(effects.shield)) * 3 + effects.boostRemaining, effects)
    for (const state of states) {
      const options = availableOptions(stop, state)
      if (options.length !== (stop.kind === "fixed" || stop.kind === "final" ? 1 : 2)) return false
      if (options.every((option) => fullShelter(option, state))) return false
      for (const option of options) {
        if (fullShelter(option, state)) continue
        if (option.kind === "fight") {
          if (state.lives !== 0) add(afterFight(state, true))
          add(afterFight(state, false))
        } else add(takeSupply(state, option.kind))
      }
    }
    states = [...next.values()]
  }
  return true
}

// Old saved plans must still replay their original draws. New expeditions reserve
// the regional boss pool even on bonus runs so a boss is never an ordinary rival.
export const expeditionRoute = (input: RouteInput, random: () => number, finale: "boss" | "reward"): RouteProposal => {
  const result = proposeRoute(input, random, "boss")
  if (result.kind !== "ready") return result
  const { plan } = result
  const stops = plan.stops.map((stop, i): RouteStop => {
    if (stop.kind === "final" && finale === "reward") return { kind: "final", options: [{ kind: "reward" }] }
    // A sparse pool can substitute data for the second opponent. The better
    // supply still belongs behind the fight, never behind the free shortcut.
    if (stop.kind === "fork" && stop.options[1]?.kind === "data")
      return { ...stop, options: [...stop.options].reverse() }
    // A booster or shelter at the very last cache is useless without a final fight.
    if (finale === "reward" && stop.kind === "cache" && i === plan.stops.length - 3) {
      const rival = stop.options.find((o) => o.kind === "fight")
      return { kind: "elite", options: rival ? [data(3), rival] : [data(3)] }
    }
    return stop
  })
  return {
    kind: "ready",
    plan: { layout: "lanes", stops, draws: plan.draws, finale, extreme: finale === "boss" && plan.extreme },
  }
}

export const linkedFork = (plan: RoutePlan, step: number) => {
  if (plan.layout !== "lanes" || plan.stops[step]?.kind !== "cache") return undefined
  let i = step - 1
  while (plan.stops[i]?.kind === "view") i--
  const fork = plan.stops[i]
  return fork?.kind === "fork" ? fork : undefined
}

// Lanes retain their physical indices even when only one of them is reachable.
export const routeLanes = (
  plan: RoutePlan,
  step: number,
  effects: TripEffects,
  previous?: { option: RouteOption; shieldUsed?: boolean },
) => {
  const stop = plan.stops[step]
  if (!stop) return []
  const fork = linkedFork(plan, step)
  // Advertise the right lane after its required battle. If the battle costs
  // a spare heart, still give the supply shown when the player chose the lane.
  const supply = fork && !previous ? afterFight(effects, false) : effects
  const options = availableOptions(stop, supply)
  const lane =
    fork && previous
      ? fork.options.findIndex(
          (o) =>
            o.kind === previous.option.kind &&
            (o.kind !== "fight" || (previous.option.kind === "fight" && o.nodeId === previous.option.nodeId)),
        )
      : undefined
  return options.map((option, index) => {
    // A full shelter cannot strand the right lane.
    if (fork && option.kind === "shield" && (supply.lives === 2 || previous?.shieldUsed))
      option = supply.boostRemaining ? data(12) : { kind: "boost" }
    return { option, reachable: lane === undefined || lane === index }
  })
}
