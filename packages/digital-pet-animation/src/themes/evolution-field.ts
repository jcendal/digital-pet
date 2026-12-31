import type { VisualThemeId } from "@jcendal/digital-pet-core/config/theme.ts"
import type { PixelFrame } from "./pixel-frame.ts"

export const REVEAL_FRAME = 36
export const EVOLUTION_FRAMES = 60
export const REVEAL_SIZE = 96

export const evolutionPalettes = {
  lcd: ["#bac79c", "#a7ba8a", "#879f72", "#627e59", "#364d30", "#26351e", "#deebbb"],
  color: ["#0c1937", "#103058", "#19598a", "#218cc5", "#53eff7", "#ffce46", "#fff7dc"],
} as const

/** Only the currently visible pose enters this renderer. No destination is required for the charge. */
export const evolutionPixels = (
  tick: number,
  theme: VisualThemeId,
  sprite: PixelFrame | undefined,
): readonly string[] => {
  const t = Math.max(0, Math.min(EVOLUTION_FRAMES - 1, Math.floor(tick)))
  const lcd = theme === "lcd"
  const pal = evolutionPalettes[theme]
  const buf = Array<string>(REVEAL_SIZE * REVEAL_SIZE).fill(pal[0])
  const dot = (x: number, y: number, n: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < 96 && y < 96) buf[y * 96 + x] = pal[n] ?? pal[0]
  }
  const ring = (r: number, k: number) => {
    for (let j = 0; j < 320; j++) {
      const a = (j * Math.PI) / 160
      dot(48 + Math.cos(a) * r, 48 + Math.sin(a) * r, k)
    }
  }
  const reveal = t >= REVEAL_FRAME,
    energy = Math.max(0, 1 - Math.abs(t - 32) / 22)
  const radius = 6 + (t < 31 ? (31 - t) * 0.6 : (t - 31) ** 2 * 1.25)
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 96; x++) {
      const d = Math.hypot(x - 48, y - 48)
      dot(
        x,
        y,
        lcd
          ? d < 31
            ? 0
            : d < 40
              ? 1
              : 0
          : reveal && d < 29
            ? 3
            : d < 23 + 13 * energy
              ? 2
              : d < 37 + 13 * energy
                ? 1
                : 0,
      )
      if (t >= 26 && !reveal && d < radius) dot(x, y, d < radius - 3 ? 6 : 5)
    }
  // Move nested gates outwards without cutting through the active pose.
  if (!reveal) {
    for (let k = 0; k < 4; k++) {
      const ratio = ((k * 12 + t * 1.28) % 48) / 48
      const side = 14 + 55 * ratio * ratio
      const a = t * 0.016 + ratio * 0.55
      for (let h = 0; h < 4; h++)
        for (let j = -side; j < side; j += 0.84) {
          const u = a + h * Math.PI * 0.5
          const x = side * Math.cos(u) - j * Math.sin(u),
            y = side * Math.sin(u) + j * Math.cos(u)
          if (x * x + y * y > 940) dot(48 + x, 48 + y, ratio > 0.86 ? 1 : 2)
        }
    }
  }

  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const length = t > 40 ? 0 : 3 + energy * 12
    for (let j = 0; j < length; j++) {
      const r = 48 + ((i * 7 + t) % 12) - j
      dot(48 + r * Math.cos(a), 48 + r * Math.sin(a), j < length * 0.75 ? 2 : 4)
    }
  }
  ring(41 + energy * 3, 2)
  if (reveal) ring(31 + Math.min(3, t - 36), 4)
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + t * 0.024
    const r = 12 + ((i * 37 - 2 * t + 150) % 50)
    if (r > 25) dot(48 + r * Math.cos(a), 48 + r * Math.sin(a), i % 3 ? 3 : 6)
  }
  // Six orbiting segments contract into the core.
  if (!reveal)
    for (let i = 0; i < 6; i++) {
      const a = t * 0.083 + (i * Math.PI) / 3
      const r = 34 - 12 * Math.max(0, 1 - Math.abs(t - 31) / 6)
      for (let j = 0; j < 20; j++) {
        const x = 48 + Math.cos(a + j * 0.022) * r,
          y = 48 + Math.sin(a + j * 0.022) * r
        dot(x, y, i % 2 ? 4 : 5)
        dot(x + Math.round(Math.cos(a + j * 0.022)), y + Math.round(Math.sin(a + j * 0.022)), i % 2 ? 4 : 5)
      }
    }
  if (reveal && t < 45) {
    const wave = 26 + (t - 36) * 5
    ring(wave, 6)
    ring(wave + 1, 5)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      for (let k = 0; k < 8; k++) dot(48 + Math.cos(a) * (wave + k), 48 + Math.sin(a) * (wave + k), i % 2 ? 5 : 6)
    }
  }
  if (t >= 43) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t * 0.01,
        r = 38
      const x = 48 + Math.cos(a) * r,
        y = 48 + Math.sin(a) * r
      for (let k = -2; k <= 2; k++) {
        dot(x, y + k, 5)
        dot(x + k, y, 5)
      }
    }
  }
  if (t >= 20 && t < 32) {
    for (let j = 0; j < 20; j++) {
      const a = j * 2.4 + t * 0.12,
        r = Math.max(2, 34 - (t - 20) * 2.1) + (j % 4) * 2
      const dx = 48 + Math.cos(a) * r,
        dy = 48 + Math.sin(a) * r
      for (let k = 0; k < 4; k++) dot(dx + (k % 2), dy + Math.floor(k / 2), j % 3 === 0 ? 5 : 6)
    }
  }
  if (sprite && (t < 26 || reveal)) {
    // Frames are grounded for walking. Center the opaque bounds inside the energy rings.
    let left = sprite.width,
      top = sprite.height,
      right = -1,
      bottom = -1
    sprite.pixels.forEach((value, i) => {
      if (!value) return
      const x = i % sprite.width,
        y = Math.floor(i / sprite.width)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    })
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2
    const dy = reveal
      ? -Math.round(4 * Math.sin(Math.min(1, (t - 36) / 9) * Math.PI))
      : Math.round(3 * Math.cos(0.16 * t))
    for (let j = 0; j < sprite.pixels.length; j++) {
      const index = sprite.pixels[j]
      if (!index) continue
      if (
        !reveal &&
        t >= 22 &&
        Math.abs((j % sprite.width) - cx) + Math.abs(Math.floor(j / sprite.width) - cy) > (26 - t) * 3
      )
        continue
      const x = Math.round(46.5 + ((j % sprite.width) - cx) * 3),
        y = Math.round(46.5 + (Math.floor(j / sprite.width) - cy) * 3) + dy
      const color = t >= 17 && t < 26 && j / 16 < 2 * (t - 16) ? pal[6] : sprite.palette[index]
      if (color) for (let k = 0; k < 9; k++) buf[(y + Math.floor(k / 3)) * 96 + x + (k % 3)] = color
    }
  }
  return buf
}
