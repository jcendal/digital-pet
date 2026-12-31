import { STAGE_VALUES } from "@jcendal/digital-pet-core/data/stages.ts"
import type { evolutionGraph } from "./graph.ts"

type Entries = ReturnType<typeof evolutionGraph>["entries"]

// Keep a single column per actual stage, including disconnected and shared forms.
// Sweep both ways to group relatives without changing the game catalog order.
export const mapLayout = (entries: Entries) => {
  const columns = STAGE_VALUES.map((stage) => [...entries.values()].filter((entry) => entry.node.stage === stage))
  const ranks = new Map<string, number>()
  const rank = (column: (typeof columns)[number]) =>
    column.forEach(({ key }, i) => {
      ranks.set(key, (i + 0.5) / column.length)
    })
  columns.forEach(rank)
  for (let pass = 0; pass < 6; pass++) {
    const forward = pass % 2 === 0
    for (const column of forward ? columns : columns.toReversed()) {
      const scores = new Map<string, number>()
      for (const entry of column) {
        const neighbors = forward ? entry.parents : entry.routes.map((route) => route.id)
        const positions = neighbors.flatMap((key) => ranks.get(key) ?? [])
        const score = positions.length
          ? positions.reduce((a, b) => a + b, 0) / positions.length
          : (ranks.get(entry.key) ?? 0)
        scores.set(entry.key, score)
      }
      column.sort((a, b) => (scores.get(a.key) ?? 0) - (scores.get(b.key) ?? 0))
      rank(column)
    }
  }
  const rows = Math.max(...columns.map((column) => column.length))
  const positions = new Map<string, { column: number; row: number }>()
  columns.forEach((column, x) => {
    column.forEach(({ key }, i) => {
      positions.set(key, { column: x, row: ((i + 0.5) * rows) / column.length })
    })
  })
  return { columns, rows, positions }
}
