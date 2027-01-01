import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { ADVENTURE_POLICY } from "@jcendal/digital-pet-core/domain/adventure.ts"
import { finishDuel, type Order, playRound, startDuel } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { ADVENTURE_PACING } from "@jcendal/digital-pet-core/domain/adventure-pacing.ts"
import {
  battlePrice,
  defeatResult,
  type EncounterQuote,
  initialEffects,
  quoteEncounter,
  resolveEncounter,
  type TripEffects,
  takeSupply,
} from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  type Fight,
  fullShelter,
  linkedFork,
  type RouteOption,
  type RoutePlan,
  routeLanes,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { tacticsFor } from "@jcendal/digital-pet-core/domain/adventure-tactics.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { type BattleOutcome, type BattlePlan, planCombat } from "@jcendal/digital-pet-core/domain/combat.ts"
import { type FormChange, spendableXP } from "@jcendal/digital-pet-core/domain/experience.ts"
import { fusionOnly } from "@jcendal/digital-pet-core/domain/fusion.ts"
import type { TeamSlot } from "@jcendal/digital-pet-core/domain/partner-team.ts"
import { defeatedBossSlot } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import { freshRoutes } from "../pet/evolution-routes.ts"
import type { JourneyOwner } from "../pet/experience-upgrade.ts"
import { archivePartner } from "../pet/progress.ts"
import type { RegionOrigin } from "../pet/regional-badges.ts"
import { applyPartnerAction, formOf, tickPartner, WEB_EXPERIENCE, type WebPartner } from "../pet/web-experience.ts"
import { type AdventureArea, duelBonus, isArea } from "./area.ts"
import { CHEST_VERSION, type ChestVersion, chestCandidates, openChest } from "./chest.ts"
import { type CombatVersion, interactive, isCombatVersion, journeyOdds, type TripPreview } from "./preview.ts"
import type { RoundState } from "./round-state.ts"
import { trainingBonus } from "./training.ts"

type Encounter = Readonly<{
  kind: "battle"
  id: string
  fight: Fight
  intro: boolean
  quote: EncounterQuote
  balance: number
  spendable: number
  passive: number
}>
export type InteractiveBattle = Encounter & Readonly<{ duel: RoundState }>
type Battle = InteractiveBattle | (Encounter & Readonly<{ plan: BattlePlan; completedShots: number }>)
type Phase =
  | { kind: "choice" }
  | Battle
  | { kind: "result"; id: string }
  | { kind: "reveal"; id: string; index: number; tick?: number }
  | { kind: "offer"; id: string; nodeId: string }
  | { kind: "summary"; id: string; reason?: "defeat" }
export type StopReceipt = Readonly<{
  id: string
  step: number
  option: RouteOption
  nodeId: string
  outcome?: BattleOutcome
  quote?: EncounterQuote
  applied: number
  balance: number
  spendable: number
  passive: number
  changes: readonly FormChange[]
  spentGoals: number
  retry?: true
  shieldUsed: boolean
  boostUsed: boolean
  star: boolean
  chestRecruit?: string
  chestPool?: { version: Exclude<ChestVersion, 1>; reserveId?: string }
  offer: boolean
}>
export type Journey = Readonly<{
  rules: 2
  roster?: "web"
  area?: AdventureArea
  combat?: CombatVersion
  id: string
  partnerId: string
  nodeId: string
  visit: WorldVisit
  slot: 0 | 1
  plan: RoutePlan
  revision: number
  step: number
  paused: boolean
  phase: Phase
  startingXP: number
  departureNodeId: string
  spentGoals: number
  effects: TripEffects
  care?: readonly {
    beforeStep: number
    beforeReceipt?: number
    retryTarget?: string
    spentGoals: number
    changes: readonly FormChange[]
  }[]
  history: readonly StopReceipt[]
}>
export type TravelState = Readonly<{
  partner: WebPartner
  reserveNodeId?: string
  badges?: Set<RegionOrigin>
  trip: Journey
  victories: readonly BossVictory[]
}>
export type JourneyCommand =
  | { kind: "choose"; option: number; price: Pick<EncounterQuote, "win" | "loss"> | null }
  | { kind: "intro" | "finish" | "skip" | "ack" | "decline"; id: string }
  | { kind: "frame"; id: string; tick: number }
  | { kind: "order"; id: string; round: number; order: Order | "auto" }
  | { kind: "auto"; id: string; enabled: boolean }
  | { kind: "played"; id: string; round: number; cursor: number }
  | { kind: "checkpoint"; id: string; shots: number }
  | { kind: "pause" | "resume" | "retreat" }

const balance = ({ xp }: WebPartner) => xp.gauge + xp.excess + xp.held
// Rematches share a tile, but stale commands must never match another attempt.
export const attemptId = (id: string, step: number, history: Journey["history"]) => {
  const base = id + "." + step
  return history.at(-1)?.step === step ? base + "." + history.length : base
}
export const completedStops = (trip: Journey) => trip.history.filter((item) => item.step < trip.step && !item.retry)

export const beginJourney = (
  initial: WebPartner,
  visit: WorldVisit,
  preview: TripPreview,
  id: string,
  now: number,
): JourneyStart | null => {
  if (
    !id ||
    !isCombatVersion(preview.combat) ||
    (preview.area !== undefined && (!isArea(preview.area) || preview.combat !== 3)) ||
    (preview.combat === 3 && preview.plan.layout !== "lanes") ||
    initial.revision !== preview.revision ||
    initial.partnerId !== preview.partnerId ||
    initial.currentNodeId !== preview.nodeId ||
    visit.regionId !== preview.visit.regionId ||
    visit.locationId !== preview.visit.locationId ||
    (initial.adventureReadyAt ?? 0) > now ||
    initial.xp.completion?.trial === "queued" ||
    initial.xp.completion?.trial === "retry" ||
    !formOf(initial).stage
  )
    return null
  const partner = {
    ...tickPartner(initial, now),
    adventureReadyAt: now + ADVENTURE_PACING.cooldownMs,
    revision: initial.revision + 1,
  }
  return {
    partner,
    trip: {
      rules: 2,
      combat: preview.combat,
      ...(preview.area ? { area: preview.area } : {}),
      ...(preview.combat === 3 ? { roster: "web" as const } : {}),
      id,
      partnerId: partner.partnerId,
      nodeId: partner.currentNodeId,
      visit,
      slot: preview.slot,
      plan: preview.plan,
      revision: 0,
      step: 1,
      paused: false,
      phase: { kind: "choice" },
      startingXP: balance(partner),
      departureNodeId: partner.currentNodeId,
      spentGoals: 0,
      effects: initialEffects(interactive(preview.combat)),
      history: [],
    },
  }
}
type JourneyStart = Pick<TravelState, "partner" | "trip">

const enemy = (fight: Fight) => {
  const node = DIGIMON_CATALOG.byId.get(fight.nodeId)
  if (!node?.stage) throw new Error("Missing opponent")
  return node
}

const legacyBonus = (partner: WebPartner) => WEB_EXPERIENCE.goals[formOf(partner).stage] / 5

export const choices = ({ trip, partner }: JourneyStart, now: number) => {
  const stop = trip.plan.stops[trip.step]
  if (!stop || trip.effects.lives === 0 || trip.phase.kind !== "choice" || trip.paused) return []
  const settled = tickPartner(partner, now)
  let next = trip.step + 1
  while (trip.plan.stops[next]?.kind === "view") next++
  const destinations = linkedFork(trip.plan, next) === stop ? routeLanes(trip.plan, next, trip.effects) : []
  return routeLanes(trip.plan, trip.step, trip.effects, trip.history.at(-1))
    .filter((lane) => lane.reachable)
    .map(({ option }, index) => {
      const destination = destinations[index]?.option
      if (option.kind !== "fight")
        return {
          option,
          destination,
          price: null,
          odds: null,
          automatic: false,
          bonus: option.kind === "reward" && trip.combat !== 3 ? legacyBonus(settled) : undefined,
        }
      const untrained = journeyOdds(trip.combat ?? 1, trip.area)(formOf(settled), enemy(option))
      const training = trip.area && trainingBonus(settled.training, now)
      const odds = training
        ? journeyOdds(trip.combat ?? 1, trip.area, training)(formOf(settled), enemy(option))
        : untrained
      const price = quoteEncounter(
        battlePrice(untrained, option.role === "boss"),
        trip.effects,
        {
          startingXP: trip.startingXP,
          spentGoals: trip.spentGoals,
          balance: balance(settled),
          spendable: spendableXP(settled.xp),
        },
        trip.plan.layout === undefined,
      )
      return { option, destination, price, odds, automatic: interactive(trip.combat), bonus: undefined }
    })
}

const settle = (
  state: TravelState,
  option: RouteOption,
  now: number,
  random: () => number,
  battle?: Encounter & { outcome: BattleOutcome },
): TravelState => {
  const { trip, partner } = state
  const outcome = battle?.outcome
  const resolved = battle ? resolveEncounter(battle.quote, trip.effects, battle.outcome) : undefined
  const effects = resolved?.effects ?? (option.kind === "fight" ? trip.effects : takeSupply(trip.effects, option.kind))
  const progress =
    outcome === "opponent" ? defeatResult(trip.effects, trip.plan.stops[trip.step]?.kind === "final") : "advance"
  // Roll only inside the successful choice transaction. Reopening a saved offer never rolls again.
  const chest =
    option.kind !== "reward"
      ? undefined
      : trip.combat === 3
        ? openChest(trip.visit.regionId, formOf(partner), random, state.reserveNodeId)
        : { amount: legacyBonus(partner), recruit: undefined }
  const delta = resolved?.delta ?? chest?.amount ?? (option.kind === "data" ? option.amount : 0)
  const star =
    option.kind === "fight" &&
    option.role === "boss" &&
    outcome === "player" &&
    !defeatedBossSlot(trip.visit.regionId, trip.slot, state.victories, "web")
  const offer =
    Boolean(chest?.recruit) ||
    (outcome === "player" &&
      option.kind === "fight" &&
      !fusionOnly(option.nodeId) &&
      random() < ADVENTURE_POLICY.recruitmentChance)
  const action =
    chest && trip.combat === 3
      ? { kind: "chest" as const, amount: delta, region: trip.visit.regionId }
      : delta <= 0
        ? { kind: "penalty" as const, amount: Math.abs(delta) }
        : { kind: battle ? ("adventure" as const) : ("data" as const), amount: delta }
  const victories =
    star && option.kind === "fight"
      ? [
          ...state.victories,
          { regionId: trip.visit.regionId, nodeId: option.nodeId, defeatedAt: new Date(now).toISOString() },
        ]
      : state.victories
  const award =
    outcome === "player" && option.kind === "fight"
      ? {
          ...action,
          victory: { region: trip.visit.regionId, final: option.role === "boss" || option.role === "guardian" },
        }
      : action
  const result = applyPartnerAction(partner, partner, award, now, random, victories, state.badges)
  if (!result) throw new Error("Invalid settlement")
  let step = progress === "advance" ? trip.step + 1 : trip.step
  while (trip.plan.stops[step]?.kind === "view") step++
  const id = attemptId(trip.id, trip.step, trip.history)
  const { changes, passive, spentGoals } = result.receipt
  const receipt: StopReceipt = {
    id,
    step: trip.step,
    option,
    nodeId: trip.nodeId,
    ...(battle ? { outcome: battle.outcome, quote: battle.quote } : {}),
    applied: delta,
    balance: battle?.balance ?? balance(partner) + passive,
    spendable: battle?.spendable ?? spendableXP(partner.xp) + passive,
    passive: passive + (battle?.passive ?? 0),
    changes,
    spentGoals,
    ...(progress === "retry" ? { retry: true as const } : {}),
    shieldUsed: resolved?.consumedShield ?? false,
    boostUsed: Boolean(battle && trip.effects.boostRemaining),
    star,
    ...(chest?.recruit
      ? {
          chestRecruit: chest.recruit,
          chestPool: { version: CHEST_VERSION, ...(state.reserveNodeId ? { reserveId: state.reserveNodeId } : {}) },
        }
      : {}),
    offer,
  }
  return {
    ...state,
    partner: result.partner,
    victories,
    trip: {
      ...trip,
      nodeId: result.partner.currentNodeId,
      spentGoals: trip.spentGoals + spentGoals,
      step,
      revision: trip.revision + 1,
      history: [...trip.history, receipt],
      phase:
        progress === "defeat"
          ? { kind: "summary", id: `${id}.defeat`, reason: "defeat" }
          : { kind: "result", id: `${id}.result` },
      effects: step === trip.plan.stops.length && effects.lives === undefined ? initialEffects(false) : effects,
    },
  }
}

const afterPresentation = (trip: Journey, receipt: StopReceipt, index: number): Phase => {
  if (receipt.changes[index]) return { kind: "reveal", id: `${receipt.id}.change.${index}`, index }
  const nodeId = receipt.option.kind === "fight" ? receipt.option.nodeId : receipt.chestRecruit
  if (receipt.offer && nodeId) return { kind: "offer", id: `${receipt.id}.offer`, nodeId }
  return afterOffer(trip)
}

const afterOffer = (trip: Journey): Phase =>
  trip.step === trip.plan.stops.length ? { kind: "summary", id: `${trip.id}.end` } : { kind: "choice" }

export type JourneyKey = Pick<Journey, "id" | "partnerId" | "nodeId" | "revision" | "step">
export const matchesJourney = (trip: Journey, key: JourneyKey) =>
  trip.id === key.id &&
  trip.revision === key.revision &&
  trip.step === key.step &&
  trip.partnerId === key.partnerId &&
  trip.nodeId === key.nodeId

export const reserveUnavailable = (owner: JourneyOwner) => {
  const trial = owner.reserve?.partner.xp.completion?.trial
  return Boolean(owner.reserve?.trip || trial === "queued" || trial === "retry")
}

const validRecruit = (owner: JourneyOwner, trip: Journey, last: StopReceipt, nodeId: string) => {
  if (last.option.kind === "fight") return last.outcome === "player" && last.option.nodeId === nodeId
  // The clear itself can evolve the opener before placement. Old offers used the original pool.
  const opener = DIGIMON_CATALOG.byId.get(last.nodeId)
  const reserveId = owner.reserve?.partner.currentNodeId
  return (
    !!opener &&
    (last.changes.at(-1)?.to ?? last.nodeId) === owner.currentNodeId &&
    (!last.chestPool ||
      ((last.chestPool.version === 2 || last.chestPool.version === 3 || last.chestPool.version === CHEST_VERSION) &&
        last.chestPool.reserveId === reserveId)) &&
    trip.combat === 3 &&
    last.option.kind === "reward" &&
    last.chestRecruit === nodeId &&
    last.applied === 0 &&
    trip.step === trip.plan.stops.length &&
    chestCandidates(trip.visit.regionId, opener, reserveId, last.chestPool?.version ?? 1).some(
      (node) => node.id === nodeId,
    )
  )
}

/** Confirm the slot against the same team revision and archive only its previous occupant. */
export const acceptRecruit = (
  owner: JourneyOwner,
  trip: Journey,
  offerId: string,
  slot: TeamSlot,
  newId: string,
  now: number,
): JourneyOwner | null => {
  const { phase } = trip
  const last = trip.history.at(-1)
  const previous = slot === "principal" ? owner : owner.reserve?.partner
  if (
    trip.paused ||
    phase.kind !== "offer" ||
    phase.id !== offerId ||
    !last?.offer ||
    phase.id !== last.id + ".offer" ||
    !validRecruit(owner, trip, last, phase.nodeId) ||
    (slot !== "principal" && slot !== "reserve") ||
    (slot === "reserve" && reserveUnavailable(owner)) ||
    trip.partnerId !== owner.partnerId ||
    trip.nodeId !== owner.currentNodeId ||
    !newId ||
    owner.partnerId === newId ||
    owner.reserve?.partner.partnerId === newId ||
    owner.retiredPartners.some((p) => p.partnerId === newId) ||
    (previous && previous.events.length > 256)
  )
    return null
  const createdAt = new Date(now).toISOString()
  const recruit = tickPartner(
    {
      partnerId: newId,
      currentNodeId: phase.nodeId,
      createdAt,
      events: [{ currentNodeId: phase.nodeId, createdAt }],
      rules: 2,
      routes: freshRoutes(),
      revision: 0,
      adventureReadyAt: 0,
      xp: { lastTickAt: now, gauge: 0, passiveUsed: 0, held: 0, excess: 0, mastery: 0, combatVictories: 0 },
    },
    now,
  )
  const meta = {
    teamRevision: owner.teamRevision + 1,
    retiredPartners: previous
      ? [
          ...owner.retiredPartners,
          archivePartner(
            previous,
            new Date(Math.max(now, Date.parse(previous.events.at(-1)?.createdAt ?? previous.createdAt))).toISOString(),
          ),
        ]
      : owner.retiredPartners,
  }
  if (slot === "reserve")
    return { ...owner, ...tickPartner(owner, now), ...meta, reserve: { partner: recruit, pausedAt: now } }
  return {
    ...recruit,
    ...meta,
    worldVisit: owner.worldVisit,
    bossVictories: owner.bossVictories,
    socialCredits: owner.socialCredits,
    ...(owner.reserve ? { reserve: owner.reserve } : {}),
  }
}

export const advanceJourney = (
  state: TravelState,
  key: JourneyKey,
  command: JourneyCommand,
  now: number,
  random: () => number,
): TravelState | null => {
  const { trip, partner } = state
  const { phase } = trip
  if (!matchesJourney(trip, key) || partner.partnerId !== trip.partnerId || partner.currentNodeId !== trip.nodeId)
    return null
  const update = (change: Partial<Journey>): TravelState => ({
    ...state,
    trip: { ...trip, ...change, revision: trip.revision + 1 },
  })
  if (command.kind === "resume") {
    if (trip.effects.lives === 0 && phase.kind !== "summary")
      return update({ paused: false, phase: { kind: "summary", id: trip.id + ".defeat", reason: "defeat" } })
    return trip.paused ? update({ paused: false }) : null
  }
  if (trip.paused || trip.effects.lives === 0) return null
  if (command.kind === "pause") return update({ paused: true })
  if (command.kind === "retreat")
    return phase.kind === "choice"
      ? update({
          phase: { kind: "summary", id: `${trip.id}.return` },
          effects: trip.effects.lives === undefined ? initialEffects(false) : trip.effects,
        })
      : null
  if (command.kind === "choose") {
    const selected = choices(state, now)[command.option]
    if (
      !selected ||
      fullShelter(selected.option, trip.effects) ||
      selected.price?.win !== command.price?.win ||
      selected.price?.loss !== command.price?.loss
    )
      return null
    if (selected.option.kind !== "fight") return settle(state, selected.option, now, random)
    if (!selected.price) return null
    const player = formOf(partner).combatStats
    const rival = enemy(selected.option)
    const playback = interactive(trip.combat)
      ? {
          duel: {
            state: startDuel(
              player,
              rival.combatStats,
              Math.floor(random() * 4294967296),
              trip.combat === 3 ? tacticsFor(rival) : undefined,
              duelBonus(partner.currentNodeId, rival.id, trip.area, trainingBonus(partner.training, now)),
            ),
            history: [],
            auto: false,
          },
        }
      : { plan: planCombat(player, rival.combatStats, random), completedShots: 0 }
    const settled = tickPartner(partner, now)
    return {
      ...update({
        phase: {
          kind: "battle",
          id: attemptId(trip.id, trip.step, trip.history),
          fight: selected.option,
          ...playback,
          quote: selected.price,
          balance: balance(settled),
          spendable: spendableXP(settled.xp),
          passive: settled.xp.gauge - partner.xp.gauge,
          intro: false,
        },
      }),
      partner: settled,
    }
  }
  if (!("id" in command) || phase.kind === "choice" || phase.id !== command.id) return null
  if (phase.kind === "battle") {
    if (command.kind === "intro") return phase.intro ? state : update({ phase: { ...phase, intro: true } })
    if ("duel" in phase) {
      const { duel } = phase
      const { state: before, pending } = duel
      const save = (change: Partial<RoundState>) => update({ phase: { ...phase, duel: { ...duel, ...change } } })
      const finish = (outcome: BattleOutcome) => settle(state, phase.fight, now, random, { ...phase, outcome })
      if (command.kind === "skip") return finish(finishDuel(pending?.exchange.next ?? before))
      if (!phase.intro) return null
      if (command.kind === "auto") return typeof command.enabled === "boolean" ? save({ auto: command.enabled }) : null
      if (
        command.kind === "order" &&
        !pending &&
        command.round === before.round &&
        duel.auto === (command.order === "auto")
      ) {
        const exchange = playRound(before, command.order)
        return exchange ? save({ pending: { exchange, cursor: 0 } }) : null
      }
      if (command.kind === "played" && pending && command.round === before.round && command.cursor === pending.cursor) {
        const { exchange, cursor } = pending
        if (cursor + 1 < exchange.strikes.length) return save({ pending: { exchange, cursor: cursor + 1 } })
        if (exchange.next.outcome) return finish(exchange.next.outcome)
        return save({
          state: exchange.next,
          history: [...duel.history, exchange.orders.player],
          pending: undefined,
          last: exchange,
        })
      }
      return null
    }
    if (command.kind === "checkpoint" && phase.intro) {
      if (command.shots === phase.completedShots) return state
      if (command.shots !== phase.completedShots + 1 || command.shots > phase.plan.shots.length) return null
      return update({ phase: { ...phase, completedShots: command.shots } })
    }
    if (command.kind === "skip" || (command.kind === "finish" && phase.completedShots === phase.plan.shots.length))
      return settle(state, phase.fight, now, random, { ...phase, outcome: phase.plan.outcome })
    return null
  }
  if (
    command.kind === "frame" &&
    phase.kind === "reveal" &&
    Number.isSafeInteger(command.tick) &&
    command.tick >= (phase.tick ?? 0) &&
    command.tick < 60
  )
    return update({ phase: { ...phase, tick: command.tick } })
  const receipt = trip.history.at(-1)
  if (command.kind === "ack" && receipt && (phase.kind === "result" || phase.kind === "reveal"))
    return update({ phase: afterPresentation(trip, receipt, phase.kind === "result" ? 0 : phase.index + 1) })
  if (command.kind === "decline" && phase.kind === "offer") return update({ phase: afterOffer(trip) })
  return null
}
