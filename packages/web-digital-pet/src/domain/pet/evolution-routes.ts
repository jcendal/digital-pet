import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import { hasNormalBranch } from "@jcendal/digital-pet-core/domain/experience.ts"
import { fusionFor, fusionOnly } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { defeatedBossSlot, WEB_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import { revisedGoals, routesForVersion } from "./evolution-policy.ts"
import type { RegionOrigin } from "./regional-badges.ts"
import { regionalObjective } from "./regional-objectives.ts"

export const ROUTE_VERSION = 6
export type RouteProgress = Readonly<{
  version: 1 | 2 | 3 | 4 | 5 | typeof ROUTE_VERSION
  fusion?: true
  care: number
  wins: readonly string[]
  finales: readonly string[]
  target?: string
}>
export const freshRoutes = (): RouteProgress => ({ version: ROUTE_VERSION, care: 0, wins: [], finales: [] })
export const previousRoutes = (): RouteProgress => ({ ...freshRoutes(), version: 1 })
// Only the web rules exclude these destinations. Keep the device catalog intact.
export const soloForm = (node: DigimonNode): DigimonNode => {
  const allowed = (id: string) => !fusionOnly(id)
  if (
    node.nextEvolutions.every(allowed) &&
    !node.evolutionRoutes?.some((r) => !allowed(r.canonicalTargetId ?? r.targetId))
  )
    return node
  return {
    ...node,
    nextEvolutions: node.nextEvolutions.filter(allowed),
    ...(node.evolutionRoutes
      ? { evolutionRoutes: node.evolutionRoutes.filter((r) => allowed(r.canonicalTargetId ?? r.targetId)) }
      : {}),
  }
}

// Historical targets are readable in snapshots and trip receipts, never selectable.
export const formerOmegamonParent = (id: string) => id === "6-091" || id === "6-143"
export const retiredSoloStep = (from: string, to: string, version: RouteProgress["version"]) => {
  if (to === "7-032") return formerOmegamonParent(from)
  return (
    to === "5-105" &&
    (from === "4-038" || from === "4-116" || (version < 3 && ["4-005", "4-059", "4-118"].includes(from)))
  )
}

export const webHasBranch = (node: DigimonNode, progress?: RouteProgress) =>
  progress && progress.version >= 3 && node.stage !== 0
    ? routesForVersion(node.id, progress.version).length > 0
    : hasNormalBranch(soloForm(node))

// Previously terminal forms have no next transition at which to adopt the new tree.
// They keep mastery until the player explicitly follows one of the new branches.
export const canAdoptRoutes = (node: DigimonNode, progress?: RouteProgress) =>
  !webHasBranch(node, progress) && webHasBranch(node, freshRoutes())
export const PYRAMID = "upside-down-pyramid"
export type Goal =
  | "natural"
  | "valor"
  | "friendship"
  | "finales"
  | "explore"
  | "star"
  | "regional"
  | "care"
  | "win"
  | "journey"
  | "bond"
  | "gear"
  | "coela"
  | "regionalWin"
  | "hunt"
  | "badge"
export type EvolutionRoute = Readonly<{
  id: string
  goal: Goal
  ready: boolean
  conditions: readonly {
    kind: "care" | "wins" | "finales" | "star" | "otherWin" | "hunt" | "badge"
    count: number
    required: number
    region?: string
    boss?: string
    badge?: RegionOrigin
  }[]
}>

// Frozen for forms already in progress under v1/v2. A new catalog entry never inherits device hygiene masks.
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

// Only the matching egg lineage can opt into this extra step. Recruits have no origin.
export const regionalBranches = [
  { origin: "savannah", from: "2-024", to: "3-047" },
  { origin: "aquatic", from: "2-004", to: "3-069" },
  { origin: "forest", from: "2-020", to: "3-034" },
  { origin: "machine", from: "2-011", to: "3-040" },
  { origin: "dragon", from: "2-002", to: "3-051" },
  { origin: "jungle", from: "2-015", to: "3-080" },
  { origin: "nightmare", from: "2-005", to: "3-027" },
  { origin: "dark", from: "2-027", to: "3-083" },
  { origin: "mystery", from: "2-023", to: "3-026" },
] as const

export const pyramidStar = (stars: readonly BossVictory[]) =>
  [0, 1].some((slot) => defeatedBossSlot(PYRAMID, slot, stars, "web"))
export const evolutionRoutes = (
  node: DigimonNode,
  progress: RouteProgress = freshRoutes(),
  stars: readonly BossVictory[] = [],
  originEggId?: string,
  badges?: ReadonlySet<RegionOrigin>,
): EvolutionRoute[] => {
  const choices = new Map<string, Goal>()
  if (progress.version >= 3 && node.stage !== 0) {
    for (const [id, goal] of routesForVersion(node.id, progress.version)) choices.set(id, goal)
  } else {
    const targets =
      node.evolutionRoutes
        ?.filter(
          (r) => r.kind === "normal" || (r.kind === "special" && goals.get(node.id + "/" + r.targetId) === "star"),
        )
        .map((r) => r.canonicalTargetId ?? r.targetId) ?? node.nextEvolutions
    for (const id of targets) if (!fusionOnly(id)) choices.set(id, goals.get(node.id + "/" + id) ?? "natural")
  }
  const regional = regionalBranches.find((r) => r.from === node.id && r.origin === originEggId)
  if (regional) choices.set(regional.to, "regional")
  return Array.from(choices, ([id, goal]) => {
    const conditions: EvolutionRoute["conditions"][number][] = []
    const pair = node.id + "/" + id
    if (progress.version >= 5) goal = revisedGoals[pair] ?? goal
    // A previous Pyramid clear still qualifies Tailmon, even without wins on this form.
    const objective = goal === "star" && pyramidStar(stars) ? undefined : regionalObjective(progress.version, pair)
    if (objective) {
      if ("badge" in objective) {
        goal = "badge"
        conditions.push({
          kind: "badge",
          badge: objective.badge,
          count: Number(badges?.has(objective.badge) ?? false),
          required: 1,
        })
      } else {
        const { region, slot } = objective
        conditions.push({ kind: "wins", region, count: Number(progress.wins.includes(region)), required: 1 })
        if (slot === undefined) {
          goal = "regionalWin"
          const other = progress.wins.find((id) => id !== region)
          conditions.push({
            kind: "otherWin",
            ...(other ? { region: other } : {}),
            count: Number(Boolean(other)),
            required: 1,
          })
        } else {
          goal = "hunt"
          const boss = WEB_BOSS_SLOTS[region][slot]
          if (!boss) throw new Error("Missing regional boss")
          conditions.push({
            kind: "hunt",
            region,
            boss: boss.nodeId,
            count: Number(defeatedBossSlot(region, slot, stars, "web")),
            required: 1,
          })
        }
      }
    }
    if (goal === "care" || goal === "bond")
      conditions.push({
        kind: "care",
        count: progress.care,
        required: goal === "bond" ? (node.stage >= 5 ? 8 : 4) : Math.min(6, node.stage + 1),
      })
    if (goal === "journey" || goal === "bond")
      conditions.push({
        kind: "finales",
        count: progress.finales.length,
        required: goal === "bond" && node.stage >= 5 ? 3 : node.stage >= 5 || goal === "bond" ? 2 : 1,
      })
    if (goal === "win")
      conditions.push({ kind: "wins", count: progress.wins.length, required: node.stage >= 4 ? 2 : 1 })
    if (goal === "gear" || goal === "coela") {
      const region = goal === "gear" ? "gear-savannah" : "digital-ocean"
      conditions.push({ kind: "wins", region, count: Number(progress.wins.includes(region)), required: 1 })
    }
    if (goal === "valor" || goal === "friendship") conditions.push({ kind: "care", count: progress.care, required: 8 })
    if (goal === "finales" || goal === "valor" || goal === "friendship")
      conditions.push({ kind: "finales", count: progress.finales.length, required: node.stage >= 5 ? 3 : 2 })
    if (goal === "explore") conditions.push({ kind: "wins", count: progress.wins.length, required: 3 })
    if (goal === "star") conditions.push({ kind: "star", count: Number(pyramidStar(stars)), required: 1 })
    return { id, goal, conditions, ready: conditions.every((c) => c.count >= c.required) }
  })
}
export const routeTargets = (
  node: DigimonNode,
  progress: RouteProgress,
  stars: readonly BossVictory[],
  originEggId?: string,
  badges?: ReadonlySet<RegionOrigin>,
) =>
  evolutionRoutes(node, progress, stars, originEggId, badges)
    .filter((r) => r.ready && !progress.fusion && (!progress.target || r.id === progress.target))
    .map((r) => r.id)
export const recordVictory = (progress: RouteProgress, region: string, final: boolean): RouteProgress => {
  if (!Object.hasOwn(WEB_BOSS_SLOTS, region)) throw new Error("Unknown region")
  const add = (ids: readonly string[]) => (ids.includes(region) ? ids : [...ids, region])
  return { ...progress, wins: add(progress.wins), finales: final ? add(progress.finales) : progress.finales }
}
// V1 finales are a subset of wins. A chest can clear a region on a newly evolved form with no wins.
export const recordChest = (progress: RouteProgress, region: string): RouteProgress => {
  if (!Object.hasOwn(WEB_BOSS_SLOTS, region)) throw new Error("Unknown region")
  if (progress.finales.includes(region)) return progress
  return { ...progress, version: progress.version === 1 ? 2 : progress.version, finales: [...progress.finales, region] }
}
const validRegions = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= Object.keys(WEB_BOSS_SLOTS).length &&
  value.every((id) => typeof id === "string" && Object.hasOwn(WEB_BOSS_SLOTS, id)) &&
  new Set(value).size === value.length
export const validRoutes = (
  value: unknown,
  node: DigimonNode,
  originEggId?: string,
  historical = false,
): value is RouteProgress => {
  if (!value || typeof value !== "object") return false
  const p = value as RouteProgress
  return (
    (p.version === 1 ||
      p.version === 2 ||
      p.version === 3 ||
      p.version === 4 ||
      p.version === 5 ||
      p.version === ROUTE_VERSION) &&
    (!("fusion" in p) || (p.fusion === true && !("target" in p) && Boolean(fusionFor(node.id)))) &&
    Object.keys(p).every((k) => ["version", "target", "fusion", "care", "wins", "finales"].includes(k)) &&
    Number.isInteger(p.care) &&
    p.care >= 0 &&
    p.care <= 8 &&
    validRegions(p.wins) &&
    validRegions(p.finales) &&
    (p.version !== 1 || p.finales.every((id) => p.wins.includes(id))) &&
    (node.stage !== 0 || (!p.wins.length && !p.finales.length && !p.care && !p.target)) &&
    (!("target" in p) ||
      (historical && typeof p.target === "string" && retiredSoloStep(node.id, p.target, p.version)) ||
      evolutionRoutes(node, p, [], originEggId).some((r) => r.id === p.target))
  )
}
