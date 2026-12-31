import { fusionFor, fusionThreshold } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { freshRoutes, webHasBranch } from "./evolution-routes.ts"
import type { JourneySave } from "./experience-upgrade.ts"
import { formOf, projectProgress, tickPartner, WEB_EXPERIENCE, type WebPartner } from "./web-experience.ts"
import { needsTrial, type Reveal } from "./web-team.ts"

export type FusionIntent = Readonly<{
  partnerId: string
  currentNodeId: string
  revision: number
  teamRevision: number
  target: string
}>

export const fusionBlocked = (partner: WebPartner, reserve?: WebPartner) => {
  const recipe = fusionFor(partner.currentNodeId)
  return !recipe || needsTrial(partner) || Boolean(reserve && needsTrial(reserve)) || partner.events.length >= 256
}

export const registeredPartner = (owner: JourneySave["owner"], other: string) =>
  [owner, owner.reserve?.partner, ...owner.retiredPartners].some((p) =>
    p?.events.some((event) => event.currentNodeId === other),
  )

// Check actual owned forms, including retired generations. Seeing a sprite never counts.
export const fuse = ({ owner, trip }: JourneySave, intent: FusionIntent, now: number) => {
  const recipe = fusionFor(owner.currentNodeId)
  if (
    !recipe ||
    recipe.result !== intent.target ||
    owner.partnerId !== intent.partnerId ||
    owner.currentNodeId !== intent.currentNodeId ||
    owner.revision !== intent.revision ||
    owner.teamRevision !== intent.teamRevision ||
    trip ||
    owner.reserve?.trip ||
    fusionBlocked(owner, owner.reserve?.partner)
  )
    return null

  if (!registeredPartner(owner, recipe.other)) return null

  const partner = tickPartner(owner, now)
  const goal = WEB_EXPERIENCE.goals[formOf(partner).stage]
  if (partner.xp.gauge < fusionThreshold(goal)) return null
  // Only actual XP can meet the threshold. Trial surplus belongs to the next form.
  const carried = partner.xp.held + partner.xp.excess
  const changes = [{ from: owner.currentNodeId, to: recipe.result, goal, carried }]
  // Do not skip the fused form when a long adventure earned more than one full gauge.
  const result = formOf({ ...partner, currentNodeId: recipe.result })
  const nextGoal = WEB_EXPERIENCE.goals[result.stage]
  const progress = webHasBranch(result, freshRoutes())
  const ledger = {
    gauge: progress ? Math.min(nextGoal, carried) : carried % nextGoal,
    lastTickAt: now,
    passiveUsed: 0,
    combatVictories: 0,
    held: 0,
    mastery: progress ? 0 : Math.floor(carried / nextGoal),
    excess: progress ? Math.max(0, carried - nextGoal) : 0,
    ...(progress && carried >= nextGoal ? { completion: { source: "carry" as const, trial: "none" as const } } : {}),
  }
  const next = {
    ...owner,
    ...projectProgress(partner, { ledger, changes, spentGoals: partner.xp.gauge }, now, recipe.other),
    teamRevision: owner.teamRevision + 1,
  }
  const reveal: Reveal = {
    partnerId: owner.partnerId,
    index: 0,
    tick: 0,
    fusion: { other: recipe.other, gauge: partner.xp.gauge, revision: next.revision },
    changes,
  }
  return { owner: next, reveal }
}
