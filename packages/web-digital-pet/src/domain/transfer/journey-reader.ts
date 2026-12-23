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
import { availableOptions, fullShelter, proposeRoute } from "@jcendal/digital-pet-core/domain/adventure-route.ts"

import { type ExperienceLedger, hasNormalBranch } from "@jcendal/digital-pet-core/domain/experience.ts"
import { isWorldVisit } from "@jcendal/digital-pet-fields/application/world.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { attemptId, type Journey } from "../adventure/journey.ts"
import { journeyOdds, regionInput } from "../adventure/preview.ts"
import type { JourneyOwner, JourneySave } from "../pet/experience-upgrade.ts"
import type { LocalPetState } from "../pet/progress.ts"
import { WEB_EXPERIENCE, type WebPartner } from "../pet/web-experience.ts"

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

// Walk only the bounded keys of a reconstructed value. Ignore JSON field order, reject extra fields.
const same = (input: unknown, expected: unknown): boolean => {
  if (input === expected) return true
  if (
    !expected ||
    !input ||
    typeof expected !== "object" ||
    typeof input !== "object" ||
    Array.isArray(expected) !== Array.isArray(input)
  )
    return false
  const keys = Object.keys(expected)
  return (
    Object.keys(input).length === keys.length &&
    keys.every((key) => Object.hasOwn(input, key) && same(Reflect.get(input, key), Reflect.get(expected, key)))
  )
}
export type JourneyTransfer = Readonly<{ version: 5; state: JourneyOwner; principalAdventure?: Journey }>

const readXP = (value: unknown, nodeId: string): ExperienceLedger => {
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
  const possible = hasNormalBranch(node)
  check(!possible || !mastery)
  check(node.stage || (!held && !combatVictories))
  check(gauge === goal ? possible && input.completion : !excess && input.completion === undefined)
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

const readTrip = (value: unknown, partner: WebPartner): Journey => {
  const raw = record(value)
  const { id, visit, slot, history } = raw
  check(
    typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id) && isWorldVisit(visit) && (slot === 0 || slot === 1),
  )
  const combat = Object.hasOwn(raw, "combat") ? raw.combat : 1
  check(combat === 1 || combat === 2)
  const withLives = Object.hasOwn(record(raw.effects), "lives")
  check(!withLives || combat === 2)
  const departure = form(raw.departureNodeId)
  const projected = { ...partner, currentNodeId: departure.id }
  const { draws, finale } = record(raw.plan)
  check(Array.isArray(draws) && draws.length <= 32)
  let index = 0
  const result = proposeRoute(
    { ...regionInput(projected, visit.regionId, slot, combat), withLives },
    () => integer(draws[index++], 5) / 6,
    finale === "boss" ? "boss" : "recommended",
  )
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
        check(current.nextEvolutions.includes(target.id))
        const from = current.id
        current = target
        spent += goal
        return { from, to: target.id, goal, carried: integer(change.carried, 600001000) }
      })
      const cost = integer(row.spentGoals)
      check(
        cost > 0 &&
          cost >= spent &&
          (cost === spent || (!hasNormalBranch(current) && (cost - spent) % WEB_EXPERIENCE.goals[current.stage] === 0)),
      )
      spentGoals += cost
      minimumBalance = Math.max(0, minimumBalance - cost)
      care.push({
        beforeStep: cursor,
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
    const option = availableOptions(stop, effects).find((o) => same(item.option, o))
    check(option && !fullShelter(option, effects))
    const passive = integer(item.passive, Math.floor(WEB_EXPERIENCE.goals[current.stage] / 5))
    const balance = integer(item.balance, 600001000)
    const spendable = integer(item.spendable, balance)
    check(balance >= minimumBalance)
    const progress = item.outcome === "opponent" ? defeatResult(effects, stop.kind === "final") : "advance"
    // A terminal loss can never be exported as a resumable choice.
    check(progress !== "defeat")
    let applied = 0,
      shieldUsed = false,
      boostUsed = false
    let details: Pick<Journey["history"][number], "outcome" | "quote"> = {}
    if (option.kind === "fight") {
      const { outcome } = item
      check(outcome === "draw" || outcome === "opponent" || outcome === "player")
      const base = battlePrice(
        journeyOdds(combat)(current.combatStats, form(option.nodeId).combatStats),
        option.role === "boss",
      )
      // Reprice from the committed balance. Never trust a cost or a reward from a file.
      const quote = quoteEncounter(base, effects, {
        startingXP,
        spentGoals,
        balance,
        spendable,
      })
      // Different JS engines can differ by a few ULPs in Math.exp. The displayed mean
      // is informational. Integer charges and awards still have to match exactly.
      const mean = record(record(item.quote).base).mean
      check(typeof mean === "number" && Math.abs(mean - base.mean) < 1e-10)
      const result = resolveEncounter(quote, effects, outcome)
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
      check(
        current.evolutionRoutes
          ? current.evolutionRoutes.some(
              (route) => route.kind === "normal" && (route.canonicalTargetId ?? route.targetId) === target.id,
            )
          : current.nextEvolutions.includes(target.id),
      )
      current = target
      spent += goal
      const carried = integer(change.carried, 600001000)
      check(carried >= balance + applied - spent && carried <= balance + applied + passive - spent)
      return { from, to: current.id, goal, carried }
    })
    const masterySpent = integer(item.spentGoals) - spent
    check(
      masterySpent === 0 ||
        (!hasNormalBranch(current) &&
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
export const readPartner = (input: Fields, legacy: LegacyReader) => {
  const xp = readXP(input.xp, form(input.currentNodeId).id)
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
  const partner: WebPartner = { ...fields, rules: 2, xp, revision: integer(input.revision) }
  return partner
}

export const readJourneyTransfer = (input: Fields, legacy: LegacyReader): JourneyTransfer => {
  const raw = record(input.state)
  const principal = readPartner(raw, legacy)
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
    const partner = readPartner(record(source.partner), legacy)
    const pausedAt = integer(source.pausedAt, Date.now() + 86400000)
    check(
      partner.partnerId !== principal.partnerId &&
        !retiredPartners.some((p) => p.partnerId === partner.partnerId) &&
        pausedAt >= partner.xp.lastTickAt &&
        pausedAt >= Date.parse(partner.createdAt),
    )
    reserve = { partner, pausedAt, ...(source.trip !== undefined ? { trip: readTrip(source.trip, partner) } : {}) }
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
  const trip = input.principalAdventure === undefined ? undefined : readTrip(input.principalAdventure, state)
  if (trip) check(same(trip.visit, worldVisit) && trip.id !== reserve?.trip?.id)
  const transfer: JourneyTransfer = { version: 5, state, ...(trip ? { principalAdventure: trip } : {}) }
  check(same(input, transfer))
  return transfer
}

export const journeySnapshot = ({ owner, trip }: JourneySave): JourneyTransfer => {
  if (trip && trip.phase.kind !== "choice") return invalid()
  return { version: 5, state: owner, ...(trip ? { principalAdventure: { ...trip, paused: true } } : {}) }
}
