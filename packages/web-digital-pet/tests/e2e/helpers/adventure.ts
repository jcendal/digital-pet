import type { Page } from "@playwright/test"
import { openSavedGame } from "./saved-game.ts"

export const openAdventure = async (
  page: Page,
  { encounter, path }: { encounter?: "loot" | "battle" | "boss"; path?: string } = {},
) => {
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  const current = {
    partnerId: "adventure-pet",
    currentNodeId: "3-001",
    createdAt,
    lastTickAt: now,
    gauge: 0,
    isTerminal: false,
    events: [{ currentNodeId: "3-001", createdAt }],
  }
  if (!encounter) return openSavedGame(page, { current }, path)
  const battle = encounter !== "loot"
  const boss = encounter === "boss"
  const state = {
    id: battle ? "saved-trip" : "old-trip",
    nodeId: current.currentNodeId,
    regionId: "digital-ocean",
    running: false,
    // Resume two seconds before the next drop. Core tests cover the full quiet period.
    elapsedMs: battle ? 6000 : 61000,
    lastTickAt: now,
    nextEventAt: battle ? 21000 : 63000,
    sequence: battle ? 1 : 0,
    collected: 0,
    victories: 0,
    status: "travel",
    ...(battle && {
      event: {
        kind: "battle",
        id: 1,
        opponentNodeId: boss ? "6-095" : "3-007",
        difficult: boss,
        ...(boss && { rank: "boss" }),
        completedShots: 0,
        plan: { outcome: "player", shots: [1, 2, 3].map(() => ({ shooter: "player", hit: true })) },
      },
    }),
  }
  await openSavedGame(
    page,
    {
      current,
      adventure: { partnerId: current.partnerId, state },
      ...(battle && { "adventure-ready-at": now + 5 * 3600_000 }),
    },
    path,
  )
}
