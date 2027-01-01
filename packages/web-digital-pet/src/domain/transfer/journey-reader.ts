import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import {
  battlePrice,
  defeatResult,
  initialEffects,
  quoteEncounter,
  resolveEncounter,
  type TripEffects,
  takeSupply,
} from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  expeditionRoute,
  fullShelter,
  proposeRoute,
  routeLanes,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { type ExperienceLedger, hasNormalBranch } from "@jcendal/digital-pet-core/domain/experience.ts"
import { isWorldVisit } from "@jcendal/digital-pet-fields/application/world.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { isArea } from "../adventure/area.ts"
import { attemptId, type Journey } from "../adventure/journey.ts"
import { interactive, isCombatVersion, journeyOdds, regionInput } from "../adventure/preview.ts"
import { validTraining } from "../adventure/training.ts"
import {
  evolutionRoutes,
  formerOmegamonParent,
  freshRoutes,
  previousRoutes,
  pyramidStar,
  type RouteProgress,
  retiredSoloStep,
  validRoutes,
  webHasBranch,
} from "../pet/evolution-routes.ts"
import type { JourneyOwner, JourneySave } from "../pet/experience-upgrade.ts"
import { upgradeFusionRoutes } from "../pet/fusion-upgrade.ts"
import type { LocalPetState } from "../pet/progress.ts"
import { WEB_EXPERIENCE, type WebPartner } from "../pet/web-experience.ts"
import { sameData as same } from "./same-data.ts"

type Fields = Record<string, unknown>
const invalid = (): never => {
  throw new Error(IntlModule.translate("protocol.theReceivedSaveContainsInvalidPartnerData"))
}
function check(condition: unknown): asserts condition {
  if (!condition) invalid()
}
const record = (value: unknown): Fields => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return invalid()
  return value as Fields
}
const integer = (value: unknown, max = Number.MAX_SAFE_INTEGER) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > max) return invalid()
  return value
}
const form = (value: unknown) => {
  if (typeof value !== "string") return invalid()
  return DIGIMON_CATALOG.byId.get(value) ?? invalid()
}

export type JourneyTransfer = Readonly<{
  version: 5 | 6 | 7 | 8 | 9
  state: JourneyOwner
  principalAdventure?: Journey
}>

const readXP = (value: unknown, nodeId: string, routes?: RouteProgress, historical = false): ExperienceLedger => {
  const input = record(value)
  const node = form(nodeId)
  const goal = WEB_EXPERIENCE.goals[node.stage]
  const gauge = integer(input.gauge, goal)
  const passiveUsed = integer(input.passiveUsed, Math.floor(goal / 5))
  const excess = integer(input.excess, 300000000)
  const held = integer(input.held, 300000000)
  const mastery = integer(input.mastery, 1000000)
  const lastTickAt = integer(input.lastTickAt, Date.now() + 86400000)
  const combatVictories = integer(input.combatVictories, 1000000)
  const possible = webHasBranch(node, routes)
  check(!possible || !mastery || ((routes?.version ?? 0) >= 3 && !hasNormalBranch(node)))
  check(node.stage || (!held && !combatVictories))
  check(
    gauge === goal
      ? (possible || routes?.fusion || (historical && formerOmegamonParent(nodeId))) && input.completion
      : !excess && input.completion === undefined,
  )
  const xp = { gauge, passiveUsed, excess, held, mastery, lastTickAt, combatVictories }
  if (!input.completion) return xp
  const { source, trial } = record(input.completion)
  check(
    source === "social" ||
      source === "food" ||
      source === "clean" ||
      source === "data" ||
      source === "adventure" ||
      source === "carry",
  )
  check(trial === "queued" || trial === "retry" || trial === "won" || trial === "none")
  check(node.stage > 0 && (source === "social") === (trial !== "none"))
  return { ...xp, completion: { source, trial } }
}

const readTrip = (
  value: unknown,
  partner: WebPartner,
  stars: readonly BossVictory[],
  version: 5 | 6 | 7 | 8 | 9,
): Journey => {
  const validStep = (node: ReturnType<typeof form>, to: string) => {
    if (retiredSoloStep(node.id, to, 1)) return true
    const origin = version >= 7 ? partner.originEggId : undefined
    const routes = evolutionRoutes(node, previousRoutes(), stars, origin)
    // Keep older star checks intact. From v5 the same pair can also use regional wins.
    if (version >= 8) {
      const progress: RouteProgress =
        partner.routes && partner.routes.version >= 5 ? partner.routes : { ...freshRoutes(), version: 4 }
      routes.push(...evolutionRoutes(node, progress, stars, origin))
    }
    return routes.some((r) => r.id === to && (r.goal !== "star" || (version >= 6 && pyramidStar(stars))))
  }
  const raw = record(value)
  const { id, visit, slot, history, roster, area } = raw
  check(
    typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id) && isWorldVisit(visit) && (slot === 0 || slot === 1),
  )
  const combat = Object.hasOwn(raw, "combat") ? raw.combat : 1
  check(isCombatVersion(combat))
  const withLives = Object.hasOwn(record(raw.effects), "lives")
  check(!withLives || interactive(combat))
  const departure = form(raw.departureNodeId)
  const projected = { ...partner, currentNodeId: departure.id }
  const { draws, finale, layout } = record(raw.plan)
  check(Array.isArray(draws) && draws.length <= 32)
  let index = 0
  // Rebuild every stop with the enemies available when the original map was rolled.
  check(roster === undefined || (roster === "web" && combat === 3))
  check(area === undefined || (roster === "web" && isArea(area)))
  const input = { ...regionInput(projected, visit.regionId, slot, combat, roster ?? "classic"), withLives }
  const draw = () => integer(draws[index++], 5) / 6
  const legacy = layout === undefined
  check((legacy && combat !== 3) || (layout === "lanes" && withLives && (finale === "boss" || finale === "reward")))
  const result = legacy
    ? proposeRoute(input, draw, finale === "boss" ? "boss" : "recommended")
    : expeditionRoute(input, draw, finale === "boss" ? "boss" : "reward")
  check(result.kind === "ready" && same(raw.plan, result.plan))
  const plan = result.plan
  const step = integer(raw.step, plan.stops.length - 1)
  const startingXP = integer(raw.startingXP, 600001000)
  check(
    step > 0 &&
      plan.stops[step]?.options.length &&
      Array.isArray(history) &&
      history.length < step + (withLives ? 2 : 0),
  )
  check(partner.xp.completion?.trial !== "queued" && partner.xp.completion?.trial !== "retry")
  let effects: TripEffects = initialEffects(withLives)
  let spentGoals = 0,
    cursor = 1
  let current = departure
  let minimumBalance = startingXP
  const receipts: Journey["history"][number][] = []
  const care: NonNullable<Journey["care"]>[number][] = []
  const rawCare = raw.care ?? []
  check(Array.isArray(rawCare) && rawCare.length <= 256)
  const applyCare = () => {
    while (care.length < rawCare.length) {
      const row = record(rawCare[care.length])
      if (row.beforeStep !== cursor || (withLives && row.beforeReceipt !== receipts.length)) break
      check(Array.isArray(row.changes) && row.changes.length <= 256)
      let spent = 0
      const changes = row.changes.map((value) => {
        const change = record(value)
        const target = form(change.to)
        const goal = WEB_EXPERIENCE.goals[current.stage]
        check(validStep(current, target.id))
        const from = current.id
        current = target
        spent += goal
        return { from, to: target.id, goal, carried: integer(change.carried, 600001000) }
      })
      const cost = integer(row.spentGoals)
      const retryTarget = row.retryTarget
      if (retryTarget !== undefined) {
        const routes = evolutionRoutes(current, freshRoutes(), stars, partner.originEggId)
        check(
          version >= 8 &&
            typeof retryTarget === "string" &&
            !changes.length &&
            cost === WEB_EXPERIENCE.goals[current.stage] / 2 &&
            routes.length > 1 &&
            routes.some((r) => r.id === retryTarget && r.conditions.length > 0),
        )
      } else
        check(
          cost > 0 &&
            cost >= spent &&
            (cost === spent ||
              ((!webHasBranch(current) || (version >= 8 && !webHasBranch(current, freshRoutes()))) &&
                (cost - spent) % WEB_EXPERIENCE.goals[current.stage] === 0)),
        )
      spentGoals += cost
      minimumBalance = Math.max(0, minimumBalance - cost)
      care.push({
        beforeStep: cursor,
        ...(retryTarget !== undefined ? { retryTarget } : {}),
        ...(withLives ? { beforeReceipt: receipts.length } : {}),
        spentGoals: cost,
        changes,
      })
    }
  }
  for (const entry of history) {
    applyCare()
    const item = record(entry)
    const stop = plan.stops[cursor]
    check(stop && item.step === cursor && item.nodeId === current.id)
    const option = routeLanes(plan, cursor, effects, receipts.at(-1)).find(
      ({ option, reachable }) => reachable && same(item.option, option),
    )?.option
    check(option && !fullShelter(option, effects))
    const passive = integer(item.passive, Math.floor(WEB_EXPERIENCE.goals[current.stage] / 5))
    const balance = integer(item.balance, 600001000)
    const spendable = integer(item.spendable, balance)
    check(balance >= minimumBalance)
    const progress = item.outcome === "opponent" ? defeatResult(effects, stop.kind === "final", legacy) : "advance"
    // A terminal loss can never be exported as a resumable choice.
    check(progress !== "defeat")
    let applied = 0,
      shieldUsed = false,
      boostUsed = false
    let details: Pick<Journey["history"][number], "outcome" | "quote"> = {}
    if (option.kind === "fight") {
      const { outcome } = item
      check(outcome === "draw" || outcome === "opponent" || outcome === "player")
      const base = battlePrice(journeyOdds(combat, area)(current, form(option.nodeId)), option.role === "boss")
      // Reprice from the committed balance. Never trust a cost or a reward from a file.
      const quote = quoteEncounter(
        base,
        effects,
        {
          startingXP,
          spentGoals,
          balance,
          spendable,
        },
        legacy,
      )
      // Different JS engines can differ by a few ULPs in Math.exp. The displayed mean
      // is informational. Integer charges and awards still have to match exactly.
      const mean = record(record(item.quote).base).mean
      check(typeof mean === "number" && Math.abs(mean - base.mean) < 1e-10)
      const result = resolveEncounter(quote, effects, outcome, legacy)
      applied = result.delta
      boostUsed = effects.boostRemaining > 0
      shieldUsed = result.consumedShield
      effects = result.effects
      details = { outcome, quote: { ...quote, base: { ...base, mean } } }
    } else {
      if (option.kind === "data") applied = option.amount
      effects = takeSupply(effects, option.kind)
    }
    check(typeof item.offer === "boolean" && (!item.offer || details.outcome === "player"))
    check(Array.isArray(item.changes) && item.changes.length <= 256 && (applied > 0 || !item.changes.length))
    const nodeId = current.id
    let spent = 0
    const changes = item.changes.map((value) => {
      const change = record(value)
      const from = current.id
      const goal = WEB_EXPERIENCE.goals[current.stage]
      const target = form(change.to)
      check(validStep(current, target.id))
      current = target
      spent += goal
      const carried = integer(change.carried, 600001000)
      check(carried >= balance + applied - spent && carried <= balance + applied + passive - spent)
      return { from, to: current.id, goal, carried }
    })
    const masterySpent = integer(item.spentGoals) - spent
    check(
      masterySpent === 0 ||
        ((!webHasBranch(current) || (version >= 8 && !webHasBranch(current, freshRoutes()))) &&
          masterySpent > 0 &&
          masterySpent % WEB_EXPERIENCE.goals[current.stage] === 0 &&
          applied > 0),
    )
    spentGoals += spent + masterySpent
    minimumBalance = balance + applied - spent - masterySpent
    check(minimumBalance + passive >= 0)
    const retry = progress === "retry"
    receipts.push({
      ...(retry ? { retry: true as const } : {}),
      step: cursor,
      id: attemptId(id, cursor, receipts),
      nodeId,
      option,
      ...details,
      passive,
      balance,
      spendable,
      applied,
      shieldUsed,
      boostUsed,
      star: false,
      offer: item.offer,
      changes,
      spentGoals: spent + masterySpent,
    })
    if (!retry) cursor++
    while (plan.stops[cursor]?.kind === "view") cursor++
  }
  applyCare()
  check(care.length === rawCare.length)
  check(cursor === step && partner.currentNodeId === current.id)
  check(partner.xp.gauge + partner.xp.held + partner.xp.excess >= minimumBalance)
  const trip: Journey = {
    rules: 2,
    ...(Object.hasOwn(raw, "combat") ? { combat } : {}),
    ...(roster ? { roster } : {}),
    ...(area ? { area } : {}),
    id,
    partnerId: partner.partnerId,
    nodeId: current.id,
    departureNodeId: departure.id,
    visit: { locationId: visit.locationId, regionId: visit.regionId },
    slot,
    plan,
    step,
    revision: integer(raw.revision),
    paused: true,
    phase: { kind: "choice" },
    startingXP,
    spentGoals,
    effects,
    history: receipts,
    ...(care.length ? { care } : {}),
  }
  check(same(value, trip))
  return trip
}

type LegacyReader = (input: Fields) => LocalPetState
export const readPartner = (input: Fields, legacy: LegacyReader, historical = false) => {
  const routes = input.routes
  check(
    routes === undefined ||
      validRoutes(
        routes,
        form(input.currentNodeId),
        typeof input.originEggId === "string" ? input.originEggId : undefined,
        historical,
      ),
  )
  const xp = readXP(input.xp, form(input.currentNodeId).id, routes, historical)
  const state = legacy({
    partnerId: input.partnerId,
    currentNodeId: input.currentNodeId,
    createdAt: input.createdAt,
    events: input.events,
    adventureReadyAt: input.adventureReadyAt,
    food: input.food,
    hygiene: input.hygiene,
    originEggId: input.originEggId,
    lastTickAt: xp.lastTickAt,
    isTerminal: false,
    gauge: 0,
  })
  const { gauge: _g, lastTickAt: _t, isTerminal: _terminal, ...fields } = state

  const training = input.training
  check(training === undefined || (form(input.currentNodeId).stage && validTraining(training, state.partnerId)))
  const partner: WebPartner = {
    ...(training ? { training } : {}),
    ...fields,
    rules: 2,
    xp,
    revision: integer(input.revision),
    ...(routes ? { routes } : {}),
  }
  return partner
}

export const readJourneyTransfer = (input: Fields, legacy: LegacyReader): JourneyTransfer => {
  const version = input.version
  check(version === 5 || version === 6 || version === 7 || version === 8 || version === 9)
  const raw = record(input.state)
  const principal = readPartner(raw, legacy, true)
  const { worldVisit, bossVictories, retiredPartners, teamRevision } = legacy({
    ...principal,
    gauge: 0,
    lastTickAt: principal.xp.lastTickAt,
    isTerminal: false,
    worldVisit: raw.worldVisit,
    bossVictories: raw.bossVictories,
    retiredPartners: raw.retiredPartners,
    teamRevision: raw.teamRevision,
  })
  check(worldVisit && bossVictories && retiredPartners && teamRevision !== undefined)
  check(principal.xp.completion?.trial !== "queued" && principal.xp.completion?.trial !== "retry")
  const credits = raw.socialCredits
  check(Array.isArray(credits) && credits.length <= 20)
  const socialCredits = credits.map((value) => {
    const item = record(value)
    return { at: integer(item.at, Date.now() + 86400000), amount: integer(item.amount, 10) }
  })
  check(socialCredits.every((c) => c.amount > 0) && socialCredits.reduce((n, c) => n + c.amount, 0) <= 20)
  let reserve: JourneyOwner["reserve"]
  if (raw.reserve !== undefined) {
    const source = record(raw.reserve)
    const partner = readPartner(record(source.partner), legacy, true)
    const pausedAt = integer(source.pausedAt, Date.now() + 86400000)
    check(
      partner.partnerId !== principal.partnerId &&
        !retiredPartners.some((p) => p.partnerId === partner.partnerId) &&
        pausedAt >= partner.xp.lastTickAt &&
        pausedAt >= Date.parse(partner.createdAt),
    )
    reserve = {
      partner,
      pausedAt,
      ...(source.trip !== undefined ? { trip: readTrip(source.trip, partner, bossVictories, version) } : {}),
    }
  }
  const state = {
    ...principal,
    worldVisit,
    bossVictories,
    retiredPartners,
    teamRevision,
    socialCredits,
    ...(reserve ? { reserve } : {}),
  }
  const trip =
    input.principalAdventure === undefined
      ? undefined
      : readTrip(input.principalAdventure, state, bossVictories, version)
  if (trip) check(same(trip.visit, worldVisit) && trip.id !== reserve?.trip?.id)
  if (version < 9) check(!state.training && !reserve?.partner.training)
  if (version < 8) check(!requiresV8(state))
  if (version < 7) {
    check(!hasFusion(state))
    for (const pet of [principal, reserve?.partner]) {
      if (!pet?.routes) continue
      check(
        version === 6 && pet.routes.version === 1 && validRoutes(pet.routes, form(pet.currentNodeId), undefined, true),
      )
    }
  }
  const transfer: JourneyTransfer = { version, state, ...(trip ? { principalAdventure: trip } : {}) }
  check(same(input, transfer))
  const owner = upgradeFusionRoutes(state)
  return owner === state ? transfer : journeySnapshot({ owner, ...(trip ? { trip } : {}) })
}

const requiresV8 = (owner: JourneyOwner) =>
  owner.retiredPartners.some((p) => p.originEggId) ||
  [owner, owner.reserve?.partner].some((p) => (p?.routes?.version ?? 0) >= 3 || p?.routes?.fusion)
const hasFusion = (owner: JourneyOwner) =>
  [owner, owner.reserve?.partner, ...owner.retiredPartners].some((p) => p?.events.some((e) => e.fusionPartner))

export const journeySnapshot = ({ owner, trip }: JourneySave): JourneyTransfer => {
  if (trip && trip.phase.kind !== "choice") return invalid()
  return {
    version:
      owner.training || owner.reserve?.partner.training
        ? 9
        : requiresV8(owner)
          ? 8
          : owner.routes || owner.reserve?.partner.routes || hasFusion(owner)
            ? 7
            : 5,
    state: owner,
    ...(trip ? { principalAdventure: { ...trip, paused: true } } : {}),
  }
}
