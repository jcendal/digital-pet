import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { EGG_FAMILIES, eggNodeForOrigin } from "@jcendal/digital-pet-core/data/egg-families.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import {
  availableEvolutionTargets,
  type EvolutionRoute as Reference,
} from "@jcendal/digital-pet-core/domain/evolution-options.ts"
import { type EvolutionRoute, evolutionRoutes, regionalBranches } from "../../src/domain/pet/evolution-routes.ts"

type Entry = {
  key: string
  node: DigimonNode
  origin?: string
  routes: EvolutionRoute[]
  parents: string[]
  archive: Reference[]
}

const entryFor = (node: DigimonNode, origin?: string): Entry => {
  const routes: EvolutionRoute[] = node.stage
    ? evolutionRoutes(node, undefined, [], regionalBranches.find((r) => r.from === node.id)?.origin)
    : availableEvolutionTargets(eggNodeForOrigin(node, origin)).map((id) => ({
        id,
        goal: "natural",
        conditions: [],
        ready: true,
      }))
  const archive =
    node.evolutionRoutes?.filter((r) => !routes.some((route) => route.id === (r.canonicalTargetId ?? r.targetId))) ?? []
  return {
    key: origin ?? node.id,
    node,
    ...(origin ? { origin } : {}),
    routes,
    parents: [],
    archive: origin ? [] : archive,
  }
}

// Keep one predecessor per form for the initial path. Expanding the whole DAG as
// a tree would duplicate every shared descendant once per possible history.
const pathsFrom = (entries: Map<string, Entry>, roots: string[]) => {
  const shortest = new Map<string, string[]>()
  for (const root of roots) {
    const paths = new Map<string, string[]>([[root, [root]]])
    for (const [key, path] of paths) {
      for (const { id, goal } of entries.get(key)?.routes ?? []) {
        if (goal === "regional" && !regionalBranches.some((r) => r.origin === path[0] && r.from === key)) continue
        if (!paths.has(id) && entries.has(id)) paths.set(id, [...path, id])
      }
    }
    for (const [key, path] of paths) if (path.length < (shortest.get(key)?.length ?? Infinity)) shortest.set(key, path)
  }
  return shortest
}

export const evolutionGraph = () => {
  const nodes = DIGIMON_CATALOG.nodes.map((node) => entryFor(node))
  const egg = nodes.find((entry) => entry.node.stage === 0)
  if (!egg) throw new Error("Missing Digitama")
  const eggs = EGG_FAMILIES.map((family) => entryFor(egg.node, family.id))
  const entries = new Map([...eggs, ...nodes].map((entry) => [entry.key, entry]))
  const issues = new Set<string>()
  for (const entry of entries.values()) {
    for (const { id } of entry.routes) {
      const target = entries.get(id)
      if (!target || target.node.stage <= entry.node.stage) issues.add(entry.key)
      if (target) target.parents.push(entry.key)
    }
  }
  const regional = pathsFrom(
    entries,
    eggs.map((entry) => entry.key),
  )
  const classic = pathsFrom(entries, [egg.key])
  const origin = (key: string) => (regional.has(key) ? "regional" : classic.has(key) ? "classic" : "unlinked")
  const path = (key: string) => regional.get(key) ?? classic.get(key) ?? [key]
  return { entries, nodes, eggs, issues, origin, path }
}
