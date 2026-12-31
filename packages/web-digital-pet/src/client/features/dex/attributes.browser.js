import "./attributes.css"
import { traits } from "../../../domain/pet/attributes.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { pixelIcon } from "../../presentation/pixel-icon.ts"

const icons = {
  data: [
    "....kkkk....",
    "..kkwwwwkk..",
    ".kwwbbbwwbk.",
    ".kbbaaaabbk.",
    ".kaabbbbaak.",
    ".kbbkkkkbbk.",
    ".kwwbbbbwwk.",
    ".kbbwwwwbbk.",
    ".kaabbbbaak.",
    ".kbbbaabbbk.",
    "..kkaaaakk..",
    "....kkkk....",
  ],
  vaccine: [
    ".....kk.....",
    "...kkwwkk...",
    ".kkwwbbwwkk.",
    ".kwbbwwbbak.",
    ".kbbbwwbbak.",
    ".kbwwwwwwak.",
    ".kbwwwwwwak.",
    "..kbbwwbak..",
    "..kbbwwbak..",
    "...kbaakk...",
    "....kaak....",
    ".....kk.....",
  ],
  virus: [
    "..k......k..",
    ".kbk....kbk.",
    ".kbakkkkabk.",
    ".kbbbbbbbbk.",
    "kbbwwbbwwbbk",
    "kbbaabbaabbk",
    "kabbbbbbbbak",
    ".kaakbbkaak.",
    "..kakkkkak..",
    ".kbk.kk.kbk.",
    ".kk......kk.",
    "............",
  ],
  free: [
    "..........kk",
    "........kkbk",
    "......kkbbwk",
    "....kkbbwkk.",
    "..kkbbbkk...",
    ".kbbbbwbbkk.",
    "kbwwwbbkk...",
    "kbbbbkwbbk..",
    ".kbbaakk....",
    ".kakk.......",
    "kk..........",
    "............",
  ],
  variable: [
    "...kk.......",
    "..kbk.......",
    ".kbkkkkkkkk.",
    "kbbbbbbbbbak",
    ".kbkkkkkkkk.",
    "..kk....k...",
    "...k....kk..",
    ".kkkkkkkkbk.",
    "kabbbbbbbbbk",
    ".kkkkkkkkbk.",
    "........kk..",
    "............",
  ],
  unknown: [
    "....kkkk....",
    "..kkbbbbkk..",
    ".kbbaaabbak.",
    ".kak...kbak.",
    "..k...kbak..",
    ".....kbak...",
    "....kbak....",
    "....kak.....",
    ".....k......",
    "....kkk.....",
    "....kbk.....",
    "....kkk.....",
  ],
  noData: [
    "..kkkkkkkk..",
    ".kwbbbbbbbk.",
    "kwbbbaaaabbk",
    "kbbkkkkkkbbk",
    "kbk......kbk",
    "kbk.kkkk.kbk",
    "kbk.kkkk.kbk",
    "kbk......kbk",
    "kbbkkkkkkbbk",
    "kabbbaaaabbk",
    ".kabbbbbbak.",
    "..kkkkkkkk..",
  ],
}

export const classification = (id, compact = false) => {
  const data = traits[id]
  if (!data) return null
  const [attribute, species] = data
  if (compact && !attribute) return null
  const row = document.createElement("span")
  row.className = "classification"
  if (attribute) {
    const label = document.createElement("span")
    label.className = "attribute"
    const name = document.createElement("span")
    name.textContent = IntlModule.translate("attribute." + attribute)
    label.title = name.textContent
    label.append(pixelIcon(icons[attribute], "attribute-icon " + attribute), name)
    row.append(label)
  }
  if (!compact) {
    const type = document.createElement("span")
    type.className = "species"
    type.textContent = IntlModule.translate("species." + species)
    row.append(type)
  }
  return row
}
