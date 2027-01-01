import { traits } from "../../../domain/pet/attributes.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { attributeIcon } from "./attribute-icon.ts"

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
    label.append(attributeIcon(attribute), name)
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
