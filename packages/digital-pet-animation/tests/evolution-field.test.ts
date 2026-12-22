import { expect, test } from "bun:test"
import { EVOLUTION_FRAMES, evolutionPixels, REVEAL_SIZE } from "../src/themes/evolution-field.ts"

test("the settled reveal centers the visible pixels even with uneven transparent margins", () => {
  const pixels = Array<number>(16 * 16).fill(0)
  for (let y = 10; y < 16; y++) for (let x = 1; x < 6; x++) pixels[y * 16 + x] = 1
  for (const theme of ["lcd", "color"] as const) {
    const frame = evolutionPixels(EVOLUTION_FRAMES - 1, theme, {
      pixels,
      width: 16,
      height: 16,
      palette: [null, "#de0001"],
    })
    const visible = frame.flatMap((color, i) => (color === "#de0001" ? [i] : []))
    expect(visible).toHaveLength(6 * 5 * 9)
    for (const axis of [visible.map((i) => i % REVEAL_SIZE), visible.map((i) => Math.floor(i / REVEAL_SIZE))]) {
      expect(Math.abs((Math.min(...axis) + Math.max(...axis)) / 2 - (REVEAL_SIZE - 1) / 2)).toBeLessThanOrEqual(0.5)
    }
  }
})
