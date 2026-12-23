import { expect, test } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { EVOLUTION_BATTLE_TICK_MS, EVOLUTION_BATTLE_TRAVEL_MS } from "../src/constants/presentation-timing.ts"
import { artworkPixels } from "../src/render/artwork-pixels.ts"
import { duelEffects } from "../src/sequences/duel-effects.ts"
import { duelFrames } from "../src/sequences/duel-frames.ts"
import { defaultBattleScene, renderEvolutionBattleArtwork } from "../src/sequences/evolution-battle-artwork.ts"
import { colorArtworkScene } from "../src/themes/color-scene.ts"
import { visitLayerPixels } from "../src/themes/visual-scene.ts"

test("duel poses remain visible and effects never paint over an assigned projectile", async () => {
  const nodes = DIGIMON_CATALOG.nodes.filter((n) => n.stage)
  const target = DIGIMON_CATALOG.byId.get("3-001")
  if (!target) throw new Error("Missing target")
  const steps = Math.ceil(EVOLUTION_BATTLE_TRAVEL_MS / EVOLUTION_BATTLE_TICK_MS)
  for (const node of nodes) {
    const catalog = await duelFrames(node, target)
    for (const pose of ["attack", "walk_1", "walk_2", "happy", "injured_1", "injured_2"] as const) {
      if (!catalog.get(node.sprite, pose)?.content.trim()) throw new Error(node.id + " missing " + pose)
    }
    for (const reverse of [false, true]) {
      const [player, opponent] = reverse ? ([target, node] as const) : ([node, target] as const)
      const seen = new Set<string>()
      for (let i = 0; i <= steps; i++) {
        const scene = defaultBattleScene({ shooter: reverse ? "opponent" : "player", progress: i / steps })
        const width = 55
        const raw = renderEvolutionBattleArtwork(catalog, player.sprite, opponent.sprite, scene, width)
        const color = colorArtworkScene(
          { kind: "battle", player: player.sprite, opponent: opponent.sprite, width, scene },
          [player.id, opponent.id],
        )
        for (const visual of [color, undefined]) {
          const shot = new Set<number>()
          const visit = (x: number, y: number) => {
            if (x >= 21 && x < 33 && (visual || (y >= 2 && y < 14))) shot.add(x + y * width)
          }
          if (visual) for (const layer of visual.layers) visitLayerPixels(visual, layer, visit)
          else for (const { x, y } of artworkPixels(raw)) visit(x, y)
          if (!shot.size) throw new Error(node.id + " empty projectile")
          const { pixels, touch } = duelEffects(width, raw, visual, { guard: true, reverse, travel: i, breaks: true })
          if (pixels.some((p) => shot.has(p.x + p.y * width))) throw new Error(node.id + " overdraw")
          if (touch) seen.add(visual ? "color" : "lcd")
        }
      }
      expect(seen.size).toBe(2)
    }
  }
}, 15000)
