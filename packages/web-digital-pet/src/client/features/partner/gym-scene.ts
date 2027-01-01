import { type trainingFrames, trainingMotion } from "@jcendal/digital-pet-animation/sequences/training.ts"
import type { PixelFrame } from "@jcendal/digital-pet-animation/themes/pixel-frame.ts"
import type { Drill, trainingCue } from "../../../domain/adventure/training.ts"

type Frames = Awaited<ReturnType<typeof trainingFrames>>
type Frame = {
  drill: Drill
  cue: ReturnType<typeof trainingCue>
  time: number
  action: number | undefined
  outcome?: boolean
}
const crop = (frame: PixelFrame) => {
  const points: [number, number, string][] = []
  frame.pixels.forEach((value, i) => {
    const paint = frame.palette[value]
    if (paint) points.push([i % frame.width, Math.floor(i / frame.width), paint])
  })
  const xs = points.map((pt) => pt[0]),
    ys = points.map((pt) => pt[1])
  return { points, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
export const gymScene = (canvas: HTMLCanvasElement, frames: Frames, color: boolean) => {
  const g = canvas.getContext("2d")
  if (!g) throw new Error("Missing canvas")
  const cache = new Map<PixelFrame, ReturnType<typeof crop>>()
  const art = (frame: PixelFrame) => {
    const data = cache.get(frame) ?? crop(frame)
    cache.set(frame, data)
    return data
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  return (state?: Frame) => {
    const W = Math.max(84, Math.round(canvas.clientWidth / 3)),
      H = Math.max(58, Math.round(canvas.clientHeight / 3)),
      X = Math.floor(W / 2),
      Y = Math.round(H * 0.76)
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W
      canvas.height = H
    }
    const p = color
      ? [
          "#10253b",
          "#26455e",
          "#416889",
          "#7399b3",
          "#9ebed2",
          "#d2ecf6",
          "#f8ffff",
          "#197fc2",
          "#42e7f4",
          "#ffcb42",
          "#fff2a1",
          "#c24544",
          "#ef7454",
          "#90334b",
        ]
      : [
          "#26351e",
          "#425432",
          "#708057",
          "#8fa276",
          "#a5b789",
          "#bac79c",
          "#bac79c",
          "#425432",
          "#bac79c",
          "#bac79c",
          "#bac79c",
          "#425432",
          "#8fa276",
          "#26351e",
        ]
    const r = (x: number, y: number, w: number, h: number, k: number) => {
      g.fillStyle = p[k] ?? "black"
      g.fillRect(Math.round(x), Math.round(y), w, h)
    }
    r(0, 0, W, H, 4)
    r(0, 0, W, 7, 1)
    r(0, 7, W, 2, 2)
    r(0, Y - 9, W, 4, 2)
    r(0, Y - 5, W, H, 3)
    for (let x = -15; x < W + 10; x += 18)
      for (let y = Y - 4; y < H; y++) r(x + Math.floor(((x - X) * (y - Y + 4)) / 120), y, 1, 1, 2)
    for (let y = Y - 4; y < H; y += 8) r(0, y, W, 1, 2)
    function sprite(x: number, y: number, rows: string[]) {
      rows.forEach((s, j) => {
        ;[...s].forEach((a, i) => {
          if (a !== ".") r(x + i, y + j, 1, 1, parseInt(a, 16))
        })
      })
    }
    const ms = state?.time ?? 0
    const motion = trainingMotion(ms, state?.action, reduced)
    const drill = state?.drill
    const pose =
      state?.outcome !== undefined
        ? state.outcome
          ? frames.happy
          : frames.miss
        : (drill === "strength" && motion.impact) || (drill === "precision" && motion.firing)
          ? frames.hit
          : drill === "strength" && state?.action === undefined && ms > 0
            ? frames.attack
            : motion.walking || motion.jump > 0
              ? frames.step
              : frames.idle
    const hero = art(pose)
    const zoom = !state ? (H < 83 ? 1 : 1.5) : H < 78 ? 1.25 : 1.75
    const draw = (frame: ReturnType<typeof crop>, x: number, y: number, scale: number, flip: boolean) => {
      const { points, x0, x1, y1 } = frame
      const rx = (i: number) => Math.round(x + scale * (i - (x0 + x1 + 1) / 2))
      const ry = (i: number) => Math.round(y + scale * (i - y1 - 1))
      if (!color) {
        g.fillStyle = "#bac79c"
        for (const [a, b] of points) {
          const col = flip ? x1 + x0 - a : a
          g.fillRect(rx(col) - 1, ry(b) - 1, rx(col + 1) - rx(col) + 2, ry(b + 1) - ry(b) + 2)
        }
      }
      for (const [a, b, paint] of points) {
        const col = flip ? x1 + x0 - a : a
        g.fillStyle = color ? paint : "#26351e"
        g.fillRect(rx(col), ry(b), rx(col + 1) - rx(col), ry(b + 1) - ry(b))
      }
    }
    function bag(x: number, y: number, swing = 0) {
      for (let j = 4; j < y - 25; j += 3) {
        const pivot = !state ? x : Math.round(x - swing * (1 - j / Math.max(1, y - 25)))
        r(pivot - 1, j, 3, 2, 0)
        r(pivot, j + 2, 1, 1, 2)
      }
      for (let j = 0; j < 5; j++) {
        r(x - j - 1, y - 29 + j, 2, 2, 0)
        r(x + j, y - 29 + j, 2, 2, 0)
      }
      r(x - 6, y - 25, 13, 24, 0)
      r(x - 5, y - 26, 11, 26, 0)
      r(x - 5, y - 24, 11, 22, 13)
      r(x - 4, y - 23, 8, 19, 11)
      r(x - 4, y - 22, 2, 16, 12)
      for (const j of [-23, -7]) {
        r(x - 5, y + j, 11, 3, 1)
        r(x - 4, y + j, 8, 1, 4)
      }
      r(x - 2, y - 17, 5, 5, 0)
      r(x - 1, y - 16, 3, 3, 9)
      r(x, y - 15, 1, 1, 0)
    }
    function cannon(x: number, y: number) {
      r(x - 7, y - 3, 16, 4, 0)
      r(x - 5, y - 4, 12, 3, 2)
      r(x - 3, y - 10, 7, 8, 0)
      r(x - 2, y - 9, 3, 6, 4)
      r(x - 7, y - 17, 15, 10, 0)
      r(x - 5, y - 18, 11, 12, 0)
      r(x - 6, y - 16, 13, 8, 7)
      r(x - 4, y - 17, 9, 2, 8)
      r(x - 11, y - 15, 8, 6, 0)
      r(x - 11, y - 14, 6, 3, 3)
      r(x - 12, y - 16, 3, 8, 0)
      r(x - 11, y - 15, 1, 5, 9)
      r(x, y - 14, 5, 5, 0)
      r(x + 1, y - 13, 3, 3, 9)
    }
    const room = () => {
      r(0, 0, W, Y - 6, 3)
      for (let x = 3; x < W; x += 18) {
        r(x, 0, 1, Y - 5, 2)
        r(x + 1, 0, 1, Y - 5, 4)
      }
      r(0, 0, W, 7, 0)
      r(0, 5, W, 2, 2)
      for (const x of [X - 36, X - 9, X + 18]) {
        r(x, 2, 18, 2, 8)
        r(x + 1, 2, 16, 1, 6)
      }
      r(0, Y - 13, W, 7, 1)
      r(0, Y - 11, W, 1, 8)
      for (const s of [0, W - 9]) {
        r(s, 0, 9, Y - 4, 1)
        r(s + 2, 0, 5, Y - 4, 2)
        r(s + 3, 1, 2, Y - 9, 3)
        r(s, Y - 8, 9, 4, 0)
      }
      r(10, 9, W - 20, Y - 24, 1)
      r(12, 11, W - 24, Y - 28, 5)
      r(12, 11, W - 24, Math.floor((Y - 28) * 0.43), 4)
      r(X - 14, 15, 18, 2, 6)
      r(X - 9, 13, 9, 2, 6)
      r(W - 31, 20, 10, 2, 6)
      for (let x = 13; x < W - 16; x += 14) {
        const h = Math.round((Y - 29) * (0.15 + (0.39 * (x % 11)) / 11))
        r(x, Y - 17 - h, Math.min(9, W - 13 - x), h, 3)
        r(x + 2, Y - 19 - h, 3, 2, 3)
        for (let y = Y - 15 - h; y < Y - 21; y += 4) r(x + 1, y, 2, 2, 5)
      }
      for (let x = 12; x < W - 12; x += 8) {
        const h = Math.min(Y - 28, 4 + ((x * 7) % 13))
        r(x, Y - 17 - h, Math.min(7, W - 12 - x), h, 4)
      }
      for (let x = 12; x < W - 13; x += 20) r(x, 10, 1, Y - 26, 2)
      r(0, Y - 6, W, 2, 0)
    }
    room()
    if (!state) {
      r(X - 19, Y - 2, 38, 7, 1)
      r(X - 17, Y - 3, 34, 7, 8)
      r(X - 15, Y - 2, 30, 5, 2)
      bag(20, Y - 3)
      cannon(W - 20, Y)
      r(X - 1, 4, 3, 9, 1)
      for (let y = -6; y <= 6; y++)
        for (let x = -6; x <= 6; x++) {
          const d = Math.round(Math.sqrt(x * x + y * y))
          if (d <= 6) r(X + x, 18 + y, 1, 1, d === 6 ? 0 : d > 3 ? 11 : d > 1 ? 6 : color ? 9 : 0)
        }
      draw(hero, X, Y, zoom, true)
      return
    }
    const { cue, action } = state
    const u = drill === "strength" ? X - 13 : Math.round(W * 0.24),
      v = drill === "strength" ? X + 14 : W - u
    r(u - 10, Y, 20, 2, 2)
    let dx = 0,
      dy = 0
    if (drill === "strength") {
      const reach = ((hero.x1 - hero.x0 + 1) * zoom) / 2
      const swing = Math.round(motion.swing * 6)
      dx = (v - 6 - reach - u + 1) * motion.reach
      bag(v + swing, Y - 3, swing)
      if (motion.impact && action !== undefined && cue.success(action))
        sprite(v - 8, Y - 14, ["..9.9..", "..969..", "9966699", "..969..", "..9.9.."])
    } else if (drill === "evasion") {
      const distance = Math.min(1.37, Math.max(0, (ms - 640) / (cue.crossing - 640)))
      const k = Math.round(v - 13 - (v - 13 - u) * distance)
      dy = motion.jump * Math.min(Y - (hero.y1 - hero.y0 + 1) * zoom - 1, Math.max(30, Math.round(H * 0.25)))
      r(v - 2, Y - 7, 13, 7, 0)
      r(v, Y - 6, 9, 5, 3)
      cannon(v + 4, Y - 7)
      if (ms > 200 && ms < 640) r(v - 10, Y - 22, 3, 6, 9)
      if (ms >= 640 && distance < 1.37) {
        for (let x = 0; x < 3; x++) r(k + 5 + x * 2, Y - 20 + x * 2, 4, 1, 6)
        sprite(k - 4, Y - 23, [
          "..00000..",
          ".0999990.",
          "0966aa990",
          "096aa9990",
          "09aa99990",
          "099999cc0",
          "09999ccc0",
          ".0ccccc0.",
          "..00000..",
        ])
        r(k - 4, Y + 1, 9, 1, 2)
      }
    } else {
      const line = Y - 16,
        ty = line + Math.round(Math.min(24, Y - 28, H - line - 11) * cue.target(ms))
      r(v - 1, 10, 3, Y + 2, 1)
      r(v, 11, 1, Y, 5)
      for (let j = u + 14; j < v - 11; j += 4) {
        r(j - 1, line - 1, 4, 3, 5)
        r(j, line, 2, 1, 0)
      }
      for (let y = -10; y <= 10; y++)
        for (let x = -10; x <= 10; x++) {
          const h = Math.round(Math.hypot(x, y))
          if (h <= 10) r(v + x, ty + y, 1, 1, h === 10 ? 0 : h >= 7 ? 11 : h > 3 ? 6 : h === 3 ? 0 : 9)
        }
      r(v - 1, ty - 1, 3, 3, 0)
      if (action !== undefined && ms >= action && ms - action <= cue.flight) {
        const f = art(frames.shot)
        draw(
          f,
          u + 14 + ((v - u - 14) * (ms - action)) / cue.flight,
          line + (f.y1 - f.y0 + 1) * 0.75,
          1.5,
          frames.mirror,
        )
      }
    }
    draw(hero, u + dx, Y - dy, zoom, true)
  }
}
