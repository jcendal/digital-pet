import { expect, it } from "bun:test"
import { colorMonsterFrame } from "@jcendal/digital-pet-animation/themes/color-scene.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { EGG_FAMILIES } from "@jcendal/digital-pet-core/data/egg-families.ts"
import { FUSIONS } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { evolutionRoutes, regionalBranches } from "../../../src/domain/pet/evolution-routes.ts"
import { evolutionGraph } from "../../../tooling/evolution-tree/graph.ts"
import { mapLayout } from "../../../tooling/evolution-tree/layout.ts"

const graph = evolutionGraph()

it("indexes every form and regional portrait with reversible, strictly advancing web links", () => {
  expect(graph.nodes.length).toBe(DIGIMON_CATALOG.nodes.length)
  expect(graph.entries.size).toBe(graph.nodes.length + EGG_FAMILIES.length)
  expect([...graph.issues]).toEqual([])
  for (const entry of graph.entries.values()) {
    const { node, routes, key } = entry
    expect(colorMonsterFrame(node.id, "walk_1", entry.origin)?.pixels.some(Boolean), key).toBe(true)
    if (node.stage)
      expect(routes).toEqual(
        evolutionRoutes(node, undefined, [], regionalBranches.find((r) => r.from === node.id)?.origin),
      )
    for (const route of routes) expect(graph.entries.get(route.id)?.parents).toContain(key)
    for (const ref of entry.archive) {
      expect(graph.entries.has(ref.targetId)).toBe(true)
      expect(routes.some((route) => route.id === (ref.canonicalTargetId ?? ref.targetId))).toBe(false)
    }
  }
})

it("adds a unique regional hatch lineage without giving away another egg’s specialty", () => {
  const reach = (origin: string, includeRegional: boolean) => {
    const found = new Set<string>()
    const family = EGG_FAMILIES.find((item) => item.id === origin)
    if (!family) throw new Error("Missing family")
    for (const id of family.hatchIds) found.add(id)
    for (const id of found) {
      const node = DIGIMON_CATALOG.byId.get(id)
      if (!node) throw new Error("Missing node")
      for (const route of evolutionRoutes(node, undefined, [], includeRegional ? origin : undefined))
        found.add(route.id)
    }
    return found
  }
  const lineages = EGG_FAMILIES.map(({ id }) => ({ id, old: reach(id, false), current: reach(id, true) }))
  const all = new Set(lineages.flatMap((l) => [...l.current]))
  expect(all.has("7-027")).toBe(true)
  expect(all.size).toBe(493)
  for (const recipe of FUSIONS) for (const id of recipe.parents) expect(all.has(id)).toBe(true)
  for (const recipe of FUSIONS) all.add(recipe.result)
  for (const id of all) {
    const entry = graph.entries.get(id)
    if (!entry) throw new Error(id)
    for (const route of entry.routes) all.add(route.id)
  }
  expect(all.size).toBe(505)
  for (const { origin, to } of regionalBranches) {
    expect(lineages.filter(({ current }) => current.has(to)).map(({ id }) => id)).toEqual([origin])
  }
  for (const { id, old, current } of lineages) {
    expect([...old].every((form) => current.has(form))).toBe(true)
    if (id === "starter") expect(current).toEqual(old)
    else {
      const exclusive = (forms: "current" | "old") =>
        [...(forms === "old" ? old : current)].filter(
          (form) => !lineages.some((other) => other.id !== id && other[forms].has(form)),
        ).length
      // Shared Peckmon offsets Jungle’s new exclusive Wormmon. The total must not shrink.
      expect(exclusive("current") - exclusive("old")).toBeGreaterThanOrEqual(id === "jungle" ? 0 : 1)
      expect(current.size).toBeGreaterThan(old.size)
    }
  }
})

it("keeps classic and regional paths distinct without hiding disconnected forms", () => {
  for (const family of EGG_FAMILIES) {
    expect(graph.entries.get(family.id)?.routes.map((route) => route.id)).toEqual(family.hatchIds)
  }
  for (const { key } of graph.nodes) {
    const path = graph.path(key)
    expect(path.at(-1)).toBe(key)
    if (graph.origin(key) === "unlinked") expect(path).toEqual([key])
    else expect(graph.entries.get(path[0])?.node.stage).toBe(0)
    for (let i = 1; i < path.length; i++) expect(graph.entries.get(path[i])?.parents).toContain(path[i - 1])
  }
  expect(graph.origin("1-001")).toBe("classic")
  expect(graph.origin("1-002")).toBe("regional")
  expect(graph.entries.get("4-046")?.parents).toContain("3-022")
  expect(graph.entries.get("4-046")?.parents).not.toContain("3-001")
  expect(graph.entries.get("4-047")?.routes.find((route) => route.id === "5-097")?.goal).toBe("regionalWin")
})

it("places every form once in its actual stage with room for every portrait", () => {
  const { columns, positions, rows } = mapLayout(graph.entries)
  expect(positions.size).toBe(graph.entries.size)
  for (const [i, column] of columns.entries()) {
    let previous = -0.5
    for (const entry of column) {
      const position = positions.get(entry.key)
      expect(position?.column).toBe(entry.node.stage)
      expect(position?.column).toBe(i)
      expect(position.row - previous).toBeGreaterThanOrEqual(1 - 1e-9)
      expect(position.row).toBeLessThanOrEqual(rows - 0.5)
      previous = position.row
    }
  }
})
