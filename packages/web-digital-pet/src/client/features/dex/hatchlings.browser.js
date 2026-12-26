import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { EGG_FAMILIES, eggNodeForOrigin } from "@jcendal/digital-pet-core/data/egg-families.ts"
import { availableEvolutionTargets } from "@jcendal/digital-pet-core/domain/evolution-options.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import { el, heading, portrait, t } from "./elements.browser.js"

const variant = (egg, origin, name, expanded) => {
  const summary = el("summary", "", el("span", "token", portrait(egg.id, origin), name))
  const ids = availableEvolutionTargets(eggNodeForOrigin(egg, origin))
  const children = ids.map((id) => {
    const node = DIGIMON_CATALOG.byId.get(id)
    return el("li", "hatchling", portrait(id), node.nameJp, el("small", "", id))
  })
  const group = el("details", "egg-variant", summary, el("ul", "", ...children))
  const key = origin ?? "classic"
  group.open = expanded.has(key)
  group.ontoggle = () => {
    if (!group.isConnected) return
    if (!group.open) {
      expanded.delete(key)
      // Keep the collapsed row in view even after scrolling through a long list.
      summary.scrollIntoView({ block: "nearest" })
    } else if (!expanded.has(key)) {
      expanded.add(key)
      // A long legacy list must reveal the first result rather than jump to its end.
      children[0]?.scrollIntoView({ block: "nearest" })
    }
  }
  return group
}

// Only the egg reference can show hatchlings without recording a discovery.
export const hatchlings = (egg, state, expanded) => {
  const rows = EGG_FAMILIES.map((family) => {
    const region = REGIONAL_EGG_DISCOVERIES.find((entry) => entry.familyId === family.id)
    return variant(egg, family.id, getRegion(region.regionId).name, expanded)
  })
  // Eggs carried over from before regional origins have their own possible outcomes.
  if ([state, state.reserve].some((partner) => partner?.currentNodeId === egg.id && !partner.originEggId))
    rows.unshift(variant(egg, undefined, t("classicEgg"), expanded))
  return el("div", "egg-variants", heading(t("variants"), String(rows.length)), ...rows)
}
