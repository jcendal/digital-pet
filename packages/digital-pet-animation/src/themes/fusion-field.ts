import type { VisualThemeId } from "@jcendal/digital-pet-core/config/theme.ts"
import { evolutionPalettes, REVEAL_FRAME, REVEAL_SIZE } from "./evolution-field.ts"
import type { PixelFrame } from "./pixel-frame.ts"

// A pair of independently orbiting signals. Only the two known forms enter the charge.
export const fusionPixels = (tick: number, theme: VisualThemeId, first?: PixelFrame, second?: PixelFrame) => {
  const t = Math.max(0, Math.min(REVEAL_FRAME - 1, Math.floor(tick)))
  const pal = evolutionPalettes[theme]
  const size = REVEAL_SIZE,
    mid = size / 2
  const buf = Array<string>(size * size).fill(pal[0])
  const dot = (x: number, y: number, color: string) => {
    const i = Math.round(x),
      j = Math.round(y)
    if (i >= 0 && j >= 0 && i < size && j < size) buf[j * size + i] = color
  }
  const progress = Math.max(0, Math.min(1, (t - 10) / 19))
  const merge = progress * progress * (3 - 2 * progress)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - mid, y - mid)
      if (d < 44) dot(x, y, theme === "lcd" ? pal[0] : pal[1])
      if ((x % 12 === 0 || y % 12 === 0) && d > 28) dot(x, y, pal[theme === "lcd" ? 1 : 2])
    }
  for (const side of [-1, 1]) {
    const frame = side < 0 ? first : second
    const ink = side < 0 ? pal[4] : pal[5]
    const x = mid + side * 24 * (1 - merge)
    const y = mid + side * (4 * Math.sin(t / 5) + 10 * Math.sin(merge * Math.PI)) * (1 - merge)
    const r = 21 - merge * 14
    for (let i = 0; i < 240; i++) {
      const a = (i * Math.PI) / 120 + side * t * 0.09
      const radius = r + (i % 40 < 26 ? 2 : 0)
      dot(x + Math.cos(a) * r, y + Math.sin(a) * r, pal[3])
      if (i % 40 < 26) dot(x + Math.cos(a) * radius, y + Math.sin(a) * radius, ink)
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7 + side * t * 0.12
      const radius = r + 5 + ((i * 5 + t) % 8)
      const px = x + Math.cos(a) * radius,
        py = y + Math.sin(a) * radius
      dot(px, py, ink)
      dot(px + 1, py, ink)
      dot(px, py + 1, pal[6])
    }
    if (!frame || t >= 29) continue
    let left = frame.width,
      right = 0,
      top = frame.height,
      bottom = 0
    frame.pixels.forEach((value, i) => {
      if (!value) return
      const u = i % frame.width,
        v = Math.floor(i / frame.width)
      left = Math.min(left, u)
      right = Math.max(right, u)
      top = Math.min(top, v)
      bottom = Math.max(bottom, v)
    })
    const scale = Math.max(1, Math.min(2, Math.floor(32 / Math.max(1, right - left + 1, bottom - top + 1))))
    frame.pixels.forEach((value, i) => {
      const color = frame.palette[value]
      if (!color || !value) return
      const u = (i % frame.width) - (left + right) / 2,
        v = Math.floor(i / frame.width) - (top + bottom) / 2
      const dissolve = Math.max(0, (t - 16 - ((i * 7) % 8)) / 6)
      if (dissolve >= 1) return
      const px = x + side * u * scale,
        py = y + v * scale
      const paint = dissolve > 0 ? (i % 2 ? ink : pal[6]) : color
      for (let j = 0; j < scale * scale; j++)
        dot(
          px + (mid - px) * dissolve + (j % scale) - 0.5,
          py + (mid - py) * dissolve + Math.floor(j / scale) - 0.5,
          paint,
        )
    })
  }
  if (t >= 24) {
    const pulse = t - 24
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      for (let d = 0; d < pulse * (i % 2 ? 2 : 4); d++)
        dot(mid + Math.cos(a) * d, mid + Math.sin(a) * d, i % 2 ? pal[5] : pal[4])
    }
    for (let y = -pulse; y <= pulse; y++)
      for (let x = -pulse; x <= pulse; x++)
        if (Math.abs(x) + Math.abs(y) <= pulse) dot(mid + x, mid + y, theme === "lcd" ? pal[5] : pal[6])
  }
  return buf
}
