import { BATTLE_GAP_COLUMNS as gap } from "../constants/evolution-battle.ts"
import { MONSTER_FRAME_COLUMNS as slot } from "../constants/monster-artwork.ts"
import { artworkPixels } from "../render/artwork-pixels.ts"
import { type VisualScene, visitLayerPixels } from "../themes/visual-scene.ts"

const shield = [
  "  ##     ",
  " #wc##   ",
  "#wttwc## ",
  "#ctgttbc#",
  "#ctttttb#",
  "#btt#ttb#",
  "#b##y##b#",
  "##yyyyy##",
  "#b#yyy#b#",
  " ##y#y#b#",
  " #c#t#tb#",
  "  #ctttb#",
  "  #bttb# ",
  "   #ctb# ",
  "    #cb# ",
  "     ##  ",
]
const palette = {
  color: {
    "#": "#101d33",
    b: "#147299",
    c: "#46ddea",
    t: "#55e4f5",
    g: "#e6ffff",
    y: "#ffcd3c",
    w: "#f7ffff",
    s: "#f47b25",
  },
  lcd: {
    "#": "#23351f",
    b: "#475f34",
    c: "#8da16c",
    t: "#a6be81",
    g: "#ebf4cc",
    y: "#f5ffd5",
    w: "#eeffd5",
    s: "#30412a",
  },
}
type Tone = keyof typeof palette.color
export type Effect = {
  reverse: boolean
  guard: boolean
  charge?: number
  travel?: number
  contact?: number
  breaks?: boolean
  blocked?: boolean
  rise?: number
}
export type Pixel = { x: number; y: number; color: string; opacity: number }

// All offsets are measured in the attacker's direction from the start of the gap.
export const duelEffects = (width: number, artwork: string, scene: VisualScene | undefined, effect: Effect) => {
  const { reverse, guard, charge, travel, contact, blocked, breaks } = effect
  const left = Math.max(0, Math.floor((width - slot * 2 - gap) / 2)) + slot
  const column = (v: number) => (reverse ? left + gap - 1 - v : left + v)
  const occupied = new Set<number>()
  let nose = -1,
    // LCD projectiles can end three columns before their transparent cell boundary.
    edge = gap - (scene ? 2 : 4)
  const visit = (x: number, y: number) => {
    const v = reverse ? left + gap - 1 - x : x - left
    if (v >= gap && y >= 6 && y <= 12) edge = Math.min(edge, v - 3)
    if (v < 0 || v >= gap || (!scene && (y < 2 || y >= 14))) return
    occupied.add(x + y * width)
    nose = Math.max(nose, v)
  }
  if (scene) for (const layer of scene.layers) visitLayerPixels(scene, layer, visit)
  else for (const { x, y } of artworkPixels(artwork)) visit(x, y)
  const colors = scene ? palette.color : palette.lcd
  const pixels: Pixel[] = []
  const px = (v: number, dy: number, tone: Tone, opacity = 1) => {
    const x = column(v),
      y = 8 + dy
    if (occupied.has(x + y * width)) return
    pixels.push({ x, y, color: colors[tone], opacity })
  }
  const dt = contact ?? (nose >= edge ? 0 : -1)
  const split = breaks && dt >= 0
  if (guard) {
    const extent = effect.rise === undefined ? 8 : 2 * (effect.rise + 1)
    for (const [row, line] of shield.entries())
      for (const [col, cell] of Array.from(line).entries()) {
        const dy = row - 8
        if (cell === " " || Math.abs(dy) > extent) continue
        let x = edge + col + (blocked && dt > 0 && dt < 3 ? 1 : 0),
          y = dy
        if (split) {
          if (dt >= 5 || Math.abs(dy) < dt * 2 + 1 || (dt > 1 && (row + col) % 3 !== 0)) continue
          const direction = dy < 0 ? -1 : 1
          y += direction * dt + (col % 3 === 0 ? direction : 0)
          x += dt * (col < 4 ? -1 : 1)
        }
        px(x, y, dt === 0 && cell === "c" ? "w" : (cell as Tone), cell === "t" ? 0.26 : 1)
      }
    if (dt >= 0 && dt < 5 && (blocked || split))
      for (const sign of [-1, 1]) {
        px(edge - 1 - dt, sign * (3 + dt), "w")
        px(edge + (split ? 2 + dt : -2 - dt), sign * (2 + dt), "c")
      }
  }
  if (charge !== undefined) {
    const z = 7 - charge
    for (const sign of [-1, 1]) {
      const x = -6 + Math.round(charge * 0.7)
      px(x, sign * (5 + z), "y")
      px(x - 1, sign * (6 + z), "s")
      px(z, sign * (2 + Math.floor(z / 2)), "y")
      px(z + 1, sign * (2 + Math.floor(z / 2)), "w")
      if (charge > 1 && charge < 7) {
        px(-2, sign * 4, "y")
        px(-1, sign * 3, "s")
        px(0, sign * 2, "y")
        px(1, sign, "w")
      }
      if (charge >= 4) {
        px(0, 0, "w")
        px(sign, 0, "y")
        px(0, sign, "y")
      }
    }
  } else if (travel !== undefined && nose >= 0) {
    for (const sign of [-1, 1]) {
      px(nose - 3, sign * 5, "y")
      px(nose - 4, sign * 5, "s")
      px(nose - 6, sign * 6, "y")
      if (travel % 3 === 0) px(nose - 2, sign * 5, "w")
    }
  }
  return { pixels, touch: nose >= edge }
}
