import {
  MONSTER_FRAME_CATALOG as catalog,
  MonsterFrame,
  MonsterFrameCatalog,
  type MonsterFrameName,
} from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import type { PixelFrame } from "../themes/pixel-frame.ts"

const poses = ["attack", "injured_1", "injured_2", "happy", "walk_1", "walk_2"] as const
const source = (sprite: string, pose: MonsterFrameName) => {
  const frame = catalog.get(sprite, pose)
  return frame?.content.trim() ? frame : undefined
}

// Minomon has no LCD sheet. Derive a single-bit pose from its own color
// artwork only when there is no usable LCD pose for this fighter.
const monochrome = (frame: PixelFrame) => {
  const ink = frame.palette.map(
    (color) =>
      color !== null &&
      parseInt(color.slice(1, 3), 16) + parseInt(color.slice(3, 5), 16) + parseInt(color.slice(5, 7), 16) < 360,
  )
  const dark = (i: number) => Number(ink[frame.pixels[i] ?? 0])
  const lines = []
  for (let y = 0; y < frame.height; y += 2) {
    let line = ""
    for (let x = 0; x < frame.width; x++) {
      const i = y * frame.width + x
      line += " ▀▄█"[dark(i) + dark(i + frame.width) * 2]
    }
    lines.push(line)
  }
  return new MonsterFrame(lines.join("\n"))
}

export const duelFrames = async (player: DigimonNode, opponent: DigimonNode) => {
  const pair = [player, opponent]
  if (pair.every((n) => poses.every((pose) => source(n.sprite, pose)))) return catalog
  const colors = pair.some((n) => !poses.some((pose) => source(n.sprite, pose)))
    ? await import("../themes/color-scene.ts")
    : undefined
  return new MonsterFrameCatalog(
    pair.map(({ id, sprite }) => [
      sprite,
      poses.map((pose) => {
        const lcd =
          source(sprite, pose) ??
          (pose === "injured_1" ? source(sprite, "injured_2") : undefined) ??
          source(sprite, "walk_1") ??
          source(sprite, "attack")
        if (lcd) return [pose, lcd] as const
        const frame = colors?.colorMonsterFrame(id, pose)
        if (!frame) throw new Error("Missing duel pose")
        return [pose, monochrome(frame)] as const
      }),
    ]),
  )
}
