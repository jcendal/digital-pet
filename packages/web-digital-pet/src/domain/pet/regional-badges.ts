import { regionalBranches } from "./evolution-routes.ts"
import type { LocalPartnerState } from "./progress.ts"

export type RegionOrigin = (typeof regionalBranches)[number]["origin"]

// Only a local, consecutive transition counts. Recruitment and trades start a new history.
type History = Pick<LocalPartnerState, "events" | "originEggId">
export const regionalBadges = (
  state: History & {
    reserve?: History | { partner: History }
    retiredPartners?: readonly History[]
  },
) => {
  const reserve = state.reserve && "partner" in state.reserve ? state.reserve.partner : state.reserve
  const earned = new Set<RegionOrigin>()
  for (const partner of [state, reserve, ...(state.retiredPartners ?? [])]) {
    if (!partner?.originEggId) continue
    const branch = regionalBranches.find((b) => b.origin === partner.originEggId)
    if (!branch || earned.has(branch.origin)) continue
    if (
      partner.events.some(
        (event, i) =>
          event.currentNodeId === branch.to &&
          !event.fusionPartner &&
          partner.events[i - 1]?.currentNodeId === branch.from,
      )
    )
      earned.add(branch.origin)
  }
  return earned
}
