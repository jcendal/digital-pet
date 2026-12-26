import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import { defeatedBossSlot, REGION_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"

export type RouteProgress = Readonly<{
  version: 1
  care: number
  wins: readonly string[]
  finales: readonly string[]
  target?: string
}>
export const freshRoutes = (): RouteProgress => ({ version: 1, care: 0, wins: [], finales: [] })
export const PYRAMID = "upside-down-pyramid"
export type Goal = "natural" | "valor" | "friendship" | "finales" | "explore" | "star"
export type EvolutionRoute = Readonly<{
  id: string
  goal: Goal
  ready: boolean
  conditions: readonly { kind: "care" | "wins" | "finales" | "star"; count: number; required: number }[]
}>

// Authored canonical pairs. A new catalog entry never inherits device hygiene masks.
// Leave a natural exit even for forms whose only branches required combat.
const goals = new Map<string, Goal>()
const assign = (goal: Goal, pairs: readonly string[]) => {
  for (const pair of pairs) {
    if (goals.has(pair)) throw new Error("Duplicate evolution goal")
    goals.set(pair, goal)
  }
}
assign("valor", ["3-001/7-041"])
assign("friendship", ["3-022/7-042"])
assign("star", ["4-047/5-097"])
assign("explore", [
  "4-046/5-073",
  "4-016/5-058",
  "4-017/5-082",
  "4-026/5-086",
  "4-031/5-059",
  "4-032/5-143",
  "4-036/5-082",
  "4-051/5-077",
  "4-060/5-143",
  "4-062/5-081",
  "4-066/5-101",
  "4-070/5-086",
  "4-078/5-080",
  "4-079/5-127",
  "4-084/5-131",
  "4-087/5-139",
  "4-090/5-077",
  "4-102/5-020",
  "4-107/5-082",
  "4-115/5-131",
  "4-121/5-058",
  "4-123/5-058",
  "4-129/5-081",
  "4-143/5-127",
])
assign("explore", ["5-010/6-143", "5-029/6-105", "5-081/6-066", "5-101/6-066", "5-115/6-074", "5-143/6-086"])
assign("finales", [
  "4-046/5-139",
  "4-009/5-115",
  "4-011/5-098",
  "4-014/5-043",
  "4-018/5-142",
  "4-019/5-048",
  "4-027/5-080",
  "4-028/5-098",
  "4-045/5-112",
  "4-049/5-121",
  "4-068/5-061",
  "4-074/5-011",
  "4-075/5-115",
  "4-077/5-079",
  "4-099/5-009",
  "4-103/5-012",
  "4-110/5-027",
  "4-120/5-062",
  "4-124/5-111",
  "4-127/5-063",
  "4-131/5-006",
  "4-146/5-036",
])
assign("finales", [
  "5-001/6-137",
  "5-004/6-081",
  "5-009/6-026",
  "5-011/6-025",
  "5-012/6-074",
  "5-027/6-026",
  "5-034/6-150",
  "5-062/6-078",
  "5-063/6-123",
  "5-082/6-086",
  "5-098/6-130",
  "5-111/6-031",
  "5-115/6-052",
  "5-127/6-130",
  "5-139/6-130",
  "5-146/6-150",
  "6-024/7-004",
])

export const pyramidStar = (stars: readonly BossVictory[]) =>
  [0, 1].some((slot) => defeatedBossSlot(PYRAMID, slot, stars))
export const evolutionRoutes = (
  node: DigimonNode,
  progress: RouteProgress = freshRoutes(),
  stars: readonly BossVictory[] = [],
): EvolutionRoute[] => {
  const ids = new Set(
    node.evolutionRoutes
      ?.filter((r) => r.kind === "normal" || (r.kind === "special" && goals.get(node.id + "/" + r.targetId) === "star"))
      .map((r) => r.canonicalTargetId ?? r.targetId) ?? node.nextEvolutions,
  )
  return Array.from(ids, (id) => {
    const goal = goals.get(node.id + "/" + id) ?? "natural"
    const conditions: EvolutionRoute["conditions"][number][] = []
    if (goal === "valor" || goal === "friendship") conditions.push({ kind: "care", count: progress.care, required: 8 })
    if (goal === "finales" || goal === "valor" || goal === "friendship")
      conditions.push({ kind: "finales", count: progress.finales.length, required: node.stage >= 5 ? 3 : 2 })
    if (goal === "explore") conditions.push({ kind: "wins", count: progress.wins.length, required: 5 })
    if (goal === "star") conditions.push({ kind: "star", count: Number(pyramidStar(stars)), required: 1 })
    return { id, goal, conditions, ready: conditions.every((c) => c.count >= c.required) }
  })
}
export const routeTargets = (node: DigimonNode, progress: RouteProgress, stars: readonly BossVictory[]) =>
  evolutionRoutes(node, progress, stars)
    .filter((r) => r.ready && (progress.target ? r.id === progress.target : r.goal !== "star"))
    .map((r) => r.id)
export const recordVictory = (progress: RouteProgress, region: string, final: boolean): RouteProgress => {
  if (!Object.hasOwn(REGION_BOSS_SLOTS, region)) throw new Error("Unknown region")
  const add = (ids: readonly string[]) => (ids.includes(region) ? ids : [...ids, region])
  return { ...progress, wins: add(progress.wins), finales: final ? add(progress.finales) : progress.finales }
}
const validRegions = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= Object.keys(REGION_BOSS_SLOTS).length &&
  value.every((id) => typeof id === "string" && Object.hasOwn(REGION_BOSS_SLOTS, id)) &&
  new Set(value).size === value.length
export const validRoutes = (value: unknown, node: DigimonNode): value is RouteProgress => {
  if (!value || typeof value !== "object") return false
  const p = value as RouteProgress
  return (
    p.version === 1 &&
    Object.keys(p).every((k) => ["version", "target", "care", "wins", "finales"].includes(k)) &&
    Number.isInteger(p.care) &&
    p.care >= 0 &&
    p.care <= 8 &&
    validRegions(p.wins) &&
    validRegions(p.finales) &&
    p.finales.every((id) => p.wins.includes(id)) &&
    (node.stage !== 0 || (!p.wins.length && !p.care && !p.target)) &&
    (!("target" in p) || evolutionRoutes(node).some((r) => r.id === p.target))
  )
}
