import type { Region } from "@jcendal/digital-pet-fields/domain/world.ts"
import { escapeHtml } from "../../shared/escape-html.ts"

type Difficulty = Region["difficulty"]

// One 20 × 20 grid per tier. Reuse the same artwork in map pins and translated labels.
const faces = {
  easy: [
    ".........##.........",
    ".....##.#tt####.....",
    "....#tt#thttttt#....",
    "..##tthhhttttttt#...",
    "...#thhttttthtttt##.",
    "..#thtttttttttttt#..",
    ".#ttttth#tttt#tttt#.",
    ".#tttt#oo#tt#o#tt#..",
    "..#tt#oooo##ooo#tt#.",
    "..#t#oossoooosso#t#.",
    "..##oo##oooo##oo##..",
    ".#sooo##oooo##ooos#.",
    ".#sooo##oooo##ooos#.",
    "..##ossoooooosso##..",
    "...#ooooooooooos#...",
    "....#oo#oooo#os#....",
    ".....#oo####os#.....",
    "......#soooos#......",
    ".......######.......",
    "....................",
  ],
  medium: [
    "....................",
    "......########......",
    "....##hhhhhhhh##....",
    "...#hhhhhhooooos#...",
    "..#hhhooooooososs#..",
    "..#hhooooooosooos#..",
    ".#hhooooooooooooos#.",
    ".#hoossssoossssoos#.",
    ".#oo#####oo#####oo#.",
    ".#oo#####oo#####os#.",
    ".#oo#####oo#####os#.",
    ".#soo###oooo###oss#.",
    "..#sooooo##ooooos#..",
    "..#hosoo####oosoo#..",
    "...##soooooooos##...",
    "....#o#oo##oo#o#....",
    "....#o#oo##oo#o#....",
    "....#s#ss##ss#s#....",
    "....############....",
    "....................",
  ],
  hard: [
    "...#............#...",
    "..#t#..........#t#..",
    ".#ht#..######..#th#.",
    "#ht#.##hhhhhh##.#th#",
    "#ht##oooooooooo##th#",
    "#htt#oooooooooo#tth#",
    "#sttt#oooooooo#ttts#",
    ".#sst#ohooooho#tss#.",
    "..###ooohhhhooo###..",
    "..#o##ooohhooo##o#..",
    "..#s####oooo####s#..",
    "..#s##tt#oo#tt##s#..",
    "..#oo###oooo###oo#..",
    "...#ossoo##oosso#...",
    "...#sooos##sooos#...",
    "....##oooooooo##....",
    ".....#ho#hh#oh#.....",
    ".....#os#ss#so#.....",
    ".....##.####.##.....",
    "....................",
  ],
} satisfies Record<Difficulty, string[]>

const colors = { "#": "ink", o: "base", s: "shadow", h: "light", t: "accent" }

const drawFace = (rows: readonly string[]) =>
  Object.entries(colors)
    .map(([pixel, tone]) => {
      const runs: string[] = []
      const pattern = new RegExp(`${pixel}+`, "g")
      for (const [y, row] of rows.entries())
        for (const { index, 0: run } of row.matchAll(pattern)) runs.push(`M${index} ${y}h${run.length}v1H${index}z`)
      return runs.length ? `<path fill="var(--face-${tone})" d="${runs.join("")}"/>` : ""
    })
    .join("")

export const difficultySymbols = `<svg width="0" height="0" aria-hidden="true" class="map-symbols"><defs>${Object.entries(
  faces,
)
  .map(([level, rows]) => `<symbol id="map-face-${level}" viewBox="0 0 20 20">${drawFace(rows)}</symbol>`)
  .join("")}</defs></svg>`

export const difficultyIcon = (level?: Difficulty) =>
  `<svg class="map-face" width="20" height="20" aria-hidden="true" shape-rendering="crispEdges"><use${level ? ` href="#map-face-${escapeHtml(level)}"` : ""}/></svg>`
