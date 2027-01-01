// Offline evidence for docs/design/web-evolution-audit. No save or browser required.

import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { availableEvolutionTargets } from "@jcendal/digital-pet-core/domain/evolution-options.ts"
import { getRegionBosses } from "@jcendal/digital-pet-fields/application/world.ts"
import { WEB_BOSS_IDS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import { chestCandidates } from "../../src/domain/adventure/chest.ts"
import { BOSS_CHANCE, journeyOdds } from "../../src/domain/adventure/preview.ts"
import { regionalBranches } from "../../src/domain/pet/evolution-routes.ts"
import { evolutionGraph } from "./graph.ts"

const { entries, eggs, nodes, issues, origin } = evolutionGraph()
if (issues.size) throw new Error("Resolve invalid edges before measuring reachability")
const ordered = [...entries.values()].sort((a, b) => a.node.stage - b.node.stage)
const families = eggs.map((egg) => egg.key)

const row = (...values: (string | number | boolean)[]) =>
  console.log(
    values
      .map((value) => (/[",\r\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value)))
      .join(","),
  )

// All parents precede their children. Add the mass of converging histories only
// when their routes are ready with empty objectives and no chosen target.
const distribution = (key: string, tracked: boolean) => {
  let total = 0
  const mass = new Map([[key, 1]])
  for (const entry of ordered) {
    const value = mass.get(entry.key)
    if (!value) continue
    const routes = entry.routes.filter((route) =>
      route.goal === "regional"
        ? regionalBranches.some((r) => r.origin === key && r.from === entry.key)
        : tracked || route.ready,
    )
    if (!routes.length) total += value
    for (const { id } of routes) mass.set(id, (mass.get(id) ?? 0) + value / routes.length)
  }

  if (Math.abs(total - 1) > 1e-10) throw new Error("Terminal probability mismatch")
  return mass
}
const reach = families.map((key) => distribution(key, true))
const regionsFor = (key: string) => families.filter((_, i) => reach[i]?.has(key))

function forms() {
  const xp = families.map((key) => distribution(key, false))
  const pools = REGIONAL_EGG_DISCOVERIES.map(({ regionId }) => ({
    regionId,
    ids: new Set(
      nodes.flatMap(({ node }) => (node.stage ? chestCandidates(regionId, node).map((candidate) => candidate.id) : [])),
    ),
  }))
  row(
    "id",
    "jp",
    "en",
    "stage",
    "origin",
    "parents",
    "exits",
    "xp_exits",
    "regional_eggs",
    "boss_in",
    "possible_chest_in",
    "same_reference",
    "flags",
    ...families.map((key) => `p_xp_${key}`),
  )
  for (const { key, node, parents, routes } of nodes) {
    const variants = nodes.filter((n) => n.key !== key && n.node.url === node.url)
    const flags = [
      node.stage > 0 && !parents.length && "no-parent",
      node.stage < 6 && !routes.length && "early-end",
      node.stage > 0 && routes.length > 4 && "wide",
      parents.length >= 8 && "convergence",
      variants.length > 0 && "variant",
      parents.length > 0 &&
        parents.every((a) => !entries.get(a)?.routes.some((r) => r.id === key && r.goal === "natural")) &&
        "goal-only",
    ]
    row(
      key,
      node.nameJp,
      node.nameEn,
      node.stage,
      origin(key),
      parents.length,
      routes.length,
      routes.filter((r) => r.goal === "natural").length,
      regionsFor(key).join("|"),
      pools
        .filter((p) => WEB_BOSS_IDS[p.regionId]?.includes(key))
        .map((p) => p.regionId)
        .join("|"),
      pools
        .filter((p) => p.ids.has(key))
        .map((p) => p.regionId)
        .join("|"),
      variants.map((n) => n.key).join("|"),
      flags.filter(Boolean).join("|"),
      ...xp.map((m) => Number((m.get(key) ?? 0).toPrecision(9))),
    )
  }
}

function links() {
  row(
    "from",
    "name",
    "stage",
    "to",
    "target",
    "target_stage",
    "web",
    "conditions",
    "reference",
    "raw_targets",
    "sources",
    "legacy_min_p0",
    "legacy_min_p1",
    "legacy_min_p2",
    "legacy_min_p3",
    "flags",
  )
  for (const { key, node, routes, archive, origin: family } of entries.values()) {
    const references = family ? [] : (node.evolutionRoutes ?? [])
    const limits = references.flatMap((r) => r.requirements ?? [])
    if (limits.some((r) => r.maxVictories !== null)) throw new Error(`Revisit the minimum-only export for ${key}`)
    const ceiling = Math.max(12, ...limits.map((r) => r.minVictories))
    const states =
      node.stage && routes.length
        ? [0, 1, 2, 3].map((piles) =>
            Array.from({ length: ceiling + 1 }, (_, wins) => availableEvolutionTargets(node, piles, wins)),
          )
        : []
    const emit = (id: string, web: string, conditions: string, refs: typeof references) => {
      const target = entries.get(id)?.node
      if (!target) throw new Error(`Unknown target ${id}`)
      const active = web !== "archive"
      const minima =
        active && web !== "star" && web !== "regional"
          ? states.map((s) => s.findIndex((options) => options.includes(id)))
          : []
      const flags = [
        active && target.stage - node.stage > 1 && "skip",
        active && target.url === node.url && "same-reference",
        minima[0] === -1 && "needs-piles",
        minima.some((v) => v > 0) && "win-check",
        minima.length > 0 && !minima.includes(0) && "needs-wins",
        refs.some((r) => r.canonicalTargetId) && "alias",
      ]
      row(
        key,
        node.nameJp,
        node.stage,
        id,
        target.nameJp,
        target.stage,
        web,
        conditions,
        [...new Set(refs.map((r) => r.kind))].join("|"),
        refs.map((r) => r.targetId).join("|"),
        [...new Set(refs.flatMap((r) => r.sources))].join("|"),
        ...[0, 1, 2, 3].map((i) => (minima[i] === -1 ? "blocked" : (minima[i] ?? ""))),
        flags.filter(Boolean).join("|"),
      )
    }
    for (const route of routes)
      emit(
        route.id,
        node.stage ? route.goal : "hatch",
        route.goal === "regional"
          ? "origin=" + regionalBranches.find((r) => r.from === key)?.origin
          : route.conditions.map((c) => `${c.kind}=${c.boss ?? c.badge ?? c.region ?? c.required}`).join("|"),
        references.filter((r) => (r.canonicalTargetId ?? r.targetId) === route.id),
      )
    for (const r of archive) emit(r.targetId, "archive", "", [r])
  }
}

// Optimistic automatic-play estimate. Both bosses equally likely, no losses
// en route, always farming a region that has not yet counted for this form.
function finales() {
  const odds = journeyOdds(3)
  row(
    "from",
    "name",
    "target",
    "required",
    ...REGIONAL_EGG_DISCOVERIES.map((r) => r.familyId),
    "best_regions",
    "expected_starts",
  )
  for (const { key, node, routes } of nodes) {
    for (const route of routes) {
      const gate = route.conditions.find((c) => c.kind === "finales")
      if (!gate) continue
      const chances = REGIONAL_EGG_DISCOVERIES.map(({ regionId, familyId }) => {
        const bosses = getRegionBosses(regionId, DIGIMON_CATALOG, "web")
        const win = bosses.reduce((sum, boss) => sum + odds(node, boss).win, 0) / bosses.length
        return { familyId, win: 1 - BOSS_CHANCE + BOSS_CHANCE * win }
      })
      const best = chances.toSorted((a, b) => b.win - a.win).slice(0, gate.required)
      const starts = best.reduce((sum, r) => sum + 1 / r.win, 0)
      row(
        key,
        node.nameJp,
        route.id,
        gate.required,
        ...chances.map((r) => r.win.toFixed(6)),
        best.map((r) => r.familyId).join("|"),
        starts.toFixed(2),
      )
    }
  }
}

if (process.argv[2] === "finales") finales()
else if (process.argv[2] === "forms") forms()
else if (process.argv[2] === "links") links()
else throw new Error("Choose forms, links or finales")
