import type { RegionOrigin } from "../../domain/pet/regional-badges.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { pixelIcon } from "./pixel-icon.ts"

const ribbon = [
  ".....kkkkkk.....",
  "...kkwwwwbbkk...",
  "..kwbbbaaabbak..",
  ".kwbaakkkkaabak.",
  ".kbakkggwwkkabk.",
  "kwbakggwwwgkabak",
  "kwakggwwwwwgkaak",
  "kwakwggwwggwkaak",
  "kbakwgggwwgwkaak",
  "kabakwwwwwwkabak",
  ".kbakkggggkkabk.",
  ".kabaakkkkaabak.",
  "..kabbbaabbbak..",
  "..krkkbbbbkkrk..",
  "..krrrkkkkrrrk..",
  "..krark..krark..",
  ".krrakk..kkarrk.",
  ".kkk......kkk...",
]
const marks: Record<RegionOrigin, readonly string[]> = {
  savannah: ["...xx...", "..xxxx..", ".xx..xx.", ".xx..xx.", ".xxxxxx.", "..x..x..", "..x..x..", "...xx..."],
  aquatic: ["...xx...", "...xx...", "..xxxx..", ".xxxxxx.", ".xxxxxx.", ".xx..xx.", "..xxxx..", "........"],
  forest: ["........", "....xxx.", "..xxxxx.", ".xx..xx.", ".x..xxx.", ".xxxxx..", ".xxx....", "x......."],
  machine: ["...xx...", ".xxxxxx.", "xxx..xxx", "xx....xx", "xx....xx", "xxx..xxx", ".xxxxxx.", "...xx..."],
  dragon: ["x......x", "xx.xx.xx", ".xxxxxx.", ".x.xx.x.", "..xxxx..", "..x..x..", "...xx...", "........"],
  jungle: ["..x..x..", "..x..x..", "x......x", "x..xx..x", "..xxxx..", ".xxxxxx.", ".xx..xx.", "........"],
  nightmare: ["...xx...", "..xx....", ".xx.....", ".xx.....", ".xxx....", "..xxxxx.", "...xxx..", "........"],
  dark: ["........", "x......x", "xx....xx", "xxx..xxx", ".xxxxxx.", ".xx..xx.", "..xxxx..", "...xx..."],
  mystery: ["........", ".xxxxxx.", ".xx..xx.", "....xxx.", "...xx...", "........", "...xx...", "........"],
}

export const badgeName = (origin: RegionOrigin) => IntlModule.translate("breeding." + origin)
export const badgeIcon = (origin: RegionOrigin, earned: boolean) => {
  const rows = ribbon.map((row, y) =>
    Array.from(row, (shade, x) => {
      const mark = marks[origin][y - 3]?.[x - 4]
      if (!mark || shade === "k") return shade
      return mark === "x" ? "g" : "w"
    }).join(""),
  )
  const icon = pixelIcon(rows, earned ? "regional-medal" : "regional-medal unearned")
  icon.dataset.origin = origin
  return icon
}
