import type { MonsterFrameName } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import { assignedShot, genericShot } from "../themes/color-scene.ts"
import { resolveMonsterVisual, trainingImpact } from "../themes/monster-visuals.ts"
import { lcdArtworkFrame, type PixelFrame } from "../themes/pixel-frame.ts"
import { attackArtworkForSprite } from "./attack-artwork.ts"
import { duelFrames } from "./duel-frames.ts"
import { FIREBALL_LINES } from "./evolution-battle-artwork.ts"

const visible = (frame?: PixelFrame) => (frame?.pixels.some(Boolean) ? frame : undefined)
export const trainingFrames = async (node: DigimonNode, color: boolean) => {
  const library = color ? undefined : await duelFrames(node, node)
  const resolve = (pose: MonsterFrameName) => {
    const visual = resolveMonsterVisual(color ? "color" : "lcd", node.id, pose)
    if (visual.kind === "frame" && visible(visual.frame)) return visual.frame
    const lcd = library?.get(node.sprite, pose)
    if (lcd) return visible(lcdArtworkFrame(lcd.content, "#26351e"))
  }
  const idle = resolve("walk_1") ?? resolve("walk_2")
  if (!idle) throw new Error("Missing partner artwork")
  const step = resolve("walk_2") ?? idle
  const alternate = (frame?: PixelFrame) =>
    frame && frame.pixels.join(",") !== idle.pixels.join(",") ? frame : undefined
  const impact = color ? trainingImpact(node.id) : undefined
  const source = color ? assignedShot(node.id) : undefined
  const rows = attackArtworkForSprite(node.sprite, "right") ?? FIREBALL_LINES
  const shot = color
    ? (source ?? genericShot)
    : lcdArtworkFrame(rows.join("\n"), "#26351e", rows[0]?.length ?? 5, rows.length * 2)
  return {
    idle,
    step,
    attack: alternate(resolve("attack")) ?? step,
    hit: alternate(impact?.kind === "frame" ? visible(impact.frame) : resolve("attack")) ?? step,
    happy: alternate(resolve("happy")) ?? step,
    miss: alternate(resolve("injured_1")) ?? alternate(resolve("injured_2")) ?? step,
    shot,
    mirror: !!source,
  }
}

export const trainingMotion = (elapsed: number, actionAt: number | undefined, reduced: boolean) => {
  const after = actionAt === undefined ? -1 : elapsed - actionAt
  const recoil = after >= 0 && after < 480
  return {
    walking: !reduced && Math.floor(elapsed / 370) % 2 === 1,
    impact: recoil && after >= 115 && after <= 310,
    reach: recoil ? Math.min(1, after / 125, (480 - after) / 170) : 0,
    swing: reduced || after < 125 || after > 535 ? 0 : Math.sin(((after - 125) * Math.PI) / 410),
    jump: Math.max(0, 1 - ((after - 325) / 325) ** 2),
    firing: after >= 0 && after < 270,
  }
}
