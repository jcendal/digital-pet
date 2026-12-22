import { exchangeJourney } from "@jcendal/digital-pet-core/domain/partner-exchange.ts"
import { usesJourneyRules } from "../../domain/pet/experience-upgrade.ts"
import type { LocalPetState } from "../../domain/pet/progress.ts"
import { applyExchange, offerMatches } from "../../domain/social/exchange.ts"
import type { Offer } from "../../domain/social/model.ts"
import { parseTradePartner } from "../../domain/transfer/protocol.ts"
import { readOwner } from "./saved-owner.ts"

export const commitExchange = async (store: IDBObjectStore, current: LocalPetState, local: Offer, remote: Offer) => {
  const id = crypto.randomUUID(),
    now = Date.now()
  if (!current.webXP && !remote.progress) {
    store.put(applyExchange(current, local, remote, id, now), "current")
    return
  }
  if (!local.progress || !remote.progress || !offerMatches(current, local)) throw new Error("social.stale")
  const owner = await readOwner(store)
  if (!owner || !usesJourneyRules(owner)) throw new Error("social.stale")
  const old = local.partner
  const incoming = {
    ...parseTradePartner({ ...remote.partner, ...remote.progress }),
    ...exchangeJourney(remote.partner.currentNodeId, now),
    partnerId: id,
    revision: 0,
    xp: { ...remote.progress.xp, lastTickAt: now },
  }
  const meta = {
    teamRevision: owner.teamRevision + 1,
    retiredPartners: [
      ...owner.retiredPartners,
      {
        partnerId: old.partnerId,
        createdAt: old.createdAt,
        events: old.events,
        retiredAt: new Date(now).toISOString(),
      },
    ],
  }
  store.put(
    local.slot === "reserve"
      ? { ...owner, ...meta, reserve: { partner: incoming, pausedAt: now } }
      : {
          ...incoming,
          ...meta,
          worldVisit: owner.worldVisit,
          bossVictories: owner.bossVictories,
          socialCredits: owner.socialCredits,
          ...(owner.reserve ? { reserve: owner.reserve } : {}),
        },
    "current",
  )
}
