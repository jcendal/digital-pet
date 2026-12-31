import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { FormChange } from "@jcendal/digital-pet-core/domain/experience.ts"
import {
  rejectTeamCommand,
  type TeamCommand,
  type TeamCommandOutcome,
} from "@jcendal/digital-pet-core/domain/partner-team.ts"
import { freshRoutes } from "./evolution-routes.ts"
import { type JourneySave, switchTravelers } from "./experience-upgrade.ts"
import type { LocalPartnerState, LocalPetState } from "./progress.ts"
import { archivePartner } from "./progress.ts"
import { localTeam } from "./team.ts"
import { tickPartner, type WebPartner } from "./web-experience.ts"

export type Reveal = {
  resumeTrip?: string
  partnerId: string
  changes: readonly FormChange[]
  index: number
  tick: number
  fusion?: { other: string; gauge: number; revision: number }
}
export const needsTrial = (partner: WebPartner) => ["queued", "retry"].includes(partner.xp.completion?.trial ?? "")

export const partnerView = (partner: WebPartner, onRoute = false): LocalPartnerState => ({
  ...partner,
  webXP: partner,
  onRoute,
  gauge: partner.xp.gauge,
  isTerminal: false,
  combatVictories: partner.xp.combatVictories,
  lastTickAt: partner.xp.lastTickAt,
})
/** Keep the legacy view contract out of storage. Never serialize this projection as a save. */
export const teamView = ({ owner, trip }: JourneySave, reveal?: Reveal): LocalPetState => {
  const {
    reserve,
    worldVisit,
    teamRevision,
    bossVictories,
    retiredPartners,
    socialCredits: _credits,
    ...principal
  } = owner
  // Settlement is durable before playback. Do not expose future forms via Team, Social or Dex.
  const phase = trip?.phase
  const scene =
    reveal ??
    (phase?.kind === "result" || phase?.kind === "reveal"
      ? { changes: trip?.history.at(-1)?.changes ?? [], index: phase.kind === "result" ? 0 : phase.index }
      : undefined)
  const change = scene?.changes[scene.index]
  const pending = needsTrial(principal) || reveal
  return {
    ...partnerView(principal, Boolean(trip)),
    routeLocked: Boolean(trip && (!trip.paused || trip.phase.kind !== "choice")),
    worldVisit,
    teamRevision,
    bossVictories,
    retiredPartners,
    ...(change && scene
      ? {
          currentNodeId: change.from,
          gauge: reveal?.fusion?.gauge ?? change.goal,
          events: principal.events.slice(0, scene.index - scene.changes.length),
        }
      : {}),
    ...(pending
      ? { pendingEvolution: { targetNodeId: change?.to ?? null, opponentNodeId: null, readyAt: principal.revision } }
      : {}),
    ...(reserve
      ? { reserve: { ...partnerView(reserve.partner, Boolean(reserve.trip)), pausedAt: reserve.pausedAt } }
      : {}),
  }
}
export const changeTeam = (
  save: JourneySave,
  command: TeamCommand,
  now: number,
  blocked: boolean,
  origin?: string,
): { outcome: TeamCommandOutcome; save?: JourneySave } => {
  const { owner, trip } = save
  const fail = rejectTeamCommand(
    localTeam(teamView(save)),
    command,
    blocked || needsTrial(owner) || Boolean(trip && (!trip.paused || trip.phase.kind !== "choice")),
  )
  if (fail) return { outcome: fail }
  const done = (next: JourneySave) => ({
    outcome: { kind: "applied" as const, team: localTeam(teamView(next)) },
    save: next,
  })
  const busy = { outcome: { kind: "rejected" as const, reason: "busy" as const } }
  if (command.kind === "switch") {
    const next = switchTravelers(save, command.expectedRevision, now)
    return next ? done(next) : busy
  }
  const primary = command.slot === "principal"
  const old = primary ? owner : owner.reserve?.partner
  if ((primary ? trip : owner.reserve?.trip) || (old && needsTrial(old))) return busy
  const currentNodeId = command.partner.currentNodeId
  if (DIGIMON_CATALOG.byId.get(currentNodeId)?.stage !== 0 || command.partner.gauge !== 0)
    return { outcome: { kind: "rejected", reason: "invalid_input" } }
  const createdAt = new Date(now).toISOString()
  const egg: WebPartner = {
    partnerId: crypto.randomUUID(),
    currentNodeId,
    createdAt,
    events: [{ createdAt, currentNodeId }],
    rules: 2,
    routes: freshRoutes(),
    revision: 0,
    adventureReadyAt: 0,
    ...(origin ? { originEggId: origin } : {}),
    xp: { gauge: 0, passiveUsed: 0, held: 0, excess: 0, mastery: 0, lastTickAt: now, combatVictories: 0 },
  }
  const meta = {
    teamRevision: owner.teamRevision + 1,
    retiredPartners: old ? [...owner.retiredPartners, archivePartner(old, createdAt)] : owner.retiredPartners,
  }
  if (primary)
    return done({
      owner: {
        ...egg,
        ...meta,
        worldVisit: owner.worldVisit,
        bossVictories: owner.bossVictories,
        socialCredits: owner.socialCredits,
        ...(owner.reserve ? { reserve: owner.reserve } : {}),
      },
    })
  return done({
    ...save,
    owner: { ...owner, ...tickPartner(owner, now), ...meta, reserve: { partner: egg, pausedAt: now } },
  })
}
