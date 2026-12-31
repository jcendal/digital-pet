import { digitamaArtworkForOrigin } from "@jcendal/digital-pet-animation/render/digitama-artwork.ts"
import { evolutionPixels, REVEAL_SIZE } from "@jcendal/digital-pet-animation/themes/evolution-field.ts"
import { fusionPixels } from "@jcendal/digital-pet-animation/themes/fusion-field.ts"
import { lcdArtworkFrame, type PixelFrame } from "@jcendal/digital-pet-animation/themes/pixel-frame.ts"
import { VISUAL_THEMES } from "@jcendal/digital-pet-animation/themes/theme.ts"
import type { VisualThemeId } from "@jcendal/digital-pet-core/config/theme.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG, type MonsterFrameName } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"

export type RevealSnapshot = {
  readonly kind: "web-reveal"
  readonly tick: number
  readonly nodeId: string
  readonly pose: MonsterFrameName
  readonly origin?: string
  readonly fusionPartner?: string
}

const monochrome = ({ nodeId, pose, origin }: RevealSnapshot): PixelFrame | undefined => {
  const node = DIGIMON_CATALOG.byId.get(nodeId)
  if (!node) return undefined
  const egg = node.stage === 0 ? digitamaArtworkForOrigin(origin) : undefined
  const source = egg ?? MONSTER_FRAME_CATALOG.get(node.sprite, pose) ?? MONSTER_FRAME_CATALOG.get(node.sprite, "walk_1")
  return source ? lcdArtworkFrame(source.content, VISUAL_THEMES.lcd.tokens.ink) : undefined
}

/** Merge horizontal runs into one SVG path per color. Keep pixels crisp at any device width. */
export const paintEvolution = (
  svg: SVGElement,
  snapshot: RevealSnapshot,
  theme: VisualThemeId,
  colorFrame?: PixelFrame,
  otherFrame?: PixelFrame,
) => {
  const first = colorFrame ?? monochrome(snapshot)
  const pixels = snapshot.fusionPartner
    ? fusionPixels(
        snapshot.tick,
        theme,
        first,
        otherFrame ?? monochrome({ ...snapshot, nodeId: snapshot.fusionPartner }),
      )
    : evolutionPixels(snapshot.tick, theme, first)
  const runs = new Map<string, string[]>()
  for (let y = 0; y < REVEAL_SIZE; y++) {
    let x = 0
    while (x < REVEAL_SIZE) {
      const offset = y * REVEAL_SIZE
      const color = pixels[offset + x] ?? VISUAL_THEMES[theme].tokens.screen
      const start = x++
      while (x < REVEAL_SIZE && pixels[offset + x] === color) x++
      const row = runs.get(color) ?? []
      row.push(`M${start} ${y}h${x - start}v1H${start}z`)
      runs.set(color, row)
    }
  }
  const fragment = document.createDocumentFragment()
  for (const [color, parts] of runs) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
    path.setAttribute("d", parts.join(""))
    path.style.fill = color
    fragment.append(path)
  }
  svg.setAttribute("viewBox", `0 0 ${REVEAL_SIZE} ${REVEAL_SIZE}`)
  svg.replaceChildren(fragment)
}
