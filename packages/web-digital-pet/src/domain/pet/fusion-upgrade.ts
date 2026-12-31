import { fusionFor } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { formerOmegamonParent, previousRoutes, retiredSoloStep } from "./evolution-routes.ts"
import type { JourneyOwner } from "./experience-upgrade.ts"
import type { WebPartner } from "./web-experience.ts"

// Preserve the gauge, outstanding trial and trip revision. A hold never grants a
// partner registration and can be released even if that registration is missing.
const upgradePartner = <T extends WebPartner>(partner: T): T => {
  const { target, ...progress } = partner.routes ?? previousRoutes()
  const recipe = fusionFor(partner.currentNodeId)
  if (target && retiredSoloStep(partner.currentNodeId, target, progress.version)) {
    return { ...partner, routes: recipe?.result === target ? { ...progress, fusion: true } : progress }
  }
  if (!progress.fusion && partner.xp.completion && formerOmegamonParent(partner.currentNodeId)) {
    return { ...partner, routes: { ...progress, fusion: true } }
  }
  return partner
}

export const upgradeFusionRoutes = (owner: JourneyOwner): JourneyOwner => {
  const main = upgradePartner(owner)
  if (!owner.reserve) return main
  const partner = upgradePartner(owner.reserve.partner)
  return partner === owner.reserve.partner ? main : { ...main, reserve: { ...owner.reserve, partner } }
}
