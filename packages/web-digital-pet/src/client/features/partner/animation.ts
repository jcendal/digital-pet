import { MonsterAnimationController } from "@jcendal/digital-pet-animation/idle/monster-animation.ts"
import { duelFrames } from "@jcendal/digital-pet-animation/sequences/duel-frames.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"

export const animation = new MonsterAnimationController(MONSTER_FRAME_CATALOG)

// A handful of partners lack an LCD walk pose. Reuse the same artwork as the gym.
const missing = new Map<string, ReturnType<typeof duelFrames>>()
export const fallbackPortrait = async (id: string) => {
  const node = DIGIMON_CATALOG.byId.get(id)
  if (!node?.stage) return
  const frames = missing.get(id) ?? duelFrames(node, node)
  missing.set(id, frames)
  return (await frames).get(node.sprite, "walk_1")
}
