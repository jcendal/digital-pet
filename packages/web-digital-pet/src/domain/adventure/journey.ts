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
  availableOptions,
  type Fight,
  fullShelter,
  type RouteOption,
  type RoutePlan,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { type BattleOutcome, type BattlePlan, planCombat } from "@jcendal/digital-pet-core/domain/combat.ts"
import { type FormChange, spendableXP } from "@jcendal/digital-pet-core/domain/experience.ts"
import { defeatedBossSlot } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import type { JourneyOwner } from "../pet/experience-upgrade.ts"
import { applyPartnerAction, formOf, tickPartner, type WebPartner } from "../pet/web-experience.ts"
import { type CombatVersion, journeyOdds, type TripPreview } from "./preview.ts"
import type { RoundState } from "./round-state.ts"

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
  offer: boolean
}>
export type Journey = Readonly<{
  rules: 2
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
  care?: readonly { beforeStep: number; beforeReceipt?: number; spentGoals: number; changes: readonly FormChange[] }[]
  history: readonly StopReceipt[]
}>
export type TravelState = Readonly<{ partner: WebPartner; trip: Journey; victories: readonly BossVictory[] }>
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
    (preview.combat !== 1 && preview.combat !== 2) ||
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
      effects: initialEffects(preview.combat === 2),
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

export const choices = ({ trip, partner }: JourneyStart, now: number) => {
  const stop = trip.plan.stops[trip.step]
  if (!stop || trip.phase.kind !== "choice" || trip.paused) return []
  const settled = tickPartner(partner, now)
  return availableOptions(stop, trip.effects).map((option) => {
    if (option.kind !== "fight") return { option, price: null, odds: null, automatic: false }
    const odds = journeyOdds(trip.combat ?? 1)(formOf(settled).combatStats, enemy(option).combatStats)
    const price = quoteEncounter(battlePrice(odds, option.role === "boss"), trip.effects, {
      startingXP: trip.startingXP,
      spentGoals: trip.spentGoals,
      balance: balance(settled),
      spendable: spendableXP(settled.xp),
    })
    return { option, price, odds, automatic: trip.combat === 2 }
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
  const delta = resolved?.delta ?? (option.kind === "data" ? option.amount : 0)
  const star =
    option.kind === "fight" &&
    option.role === "boss" &&
    outcome === "player" &&
    !defeatedBossSlot(trip.visit.regionId, trip.slot, state.victories)
  const offer = outcome === "player" && random() < ADVENTURE_POLICY.recruitmentChance
  const action =
    delta <= 0
      ? { kind: "penalty" as const, amount: Math.abs(delta) }
      : { kind: battle ? ("adventure" as const) : ("data" as const), amount: delta }
  const result = applyPartnerAction(partner, partner, action, now, random)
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
    offer,
  }
  return {
    partner: result.partner,
    victories:
      star && option.kind === "fight"
        ? [
            ...state.victories,
            { regionId: trip.visit.regionId, nodeId: option.nodeId, defeatedAt: new Date(now).toISOString() },
          ]
        : state.victories,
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
  if (receipt.offer && receipt.option.kind === "fight")
    return { kind: "offer", id: `${receipt.id}.offer`, nodeId: receipt.option.nodeId }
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

/** Separate confirmation ends this trip. Never inherit another companion's XP, cooldown or care. */
export const acceptRecruit = (
  owner: JourneyOwner,
  trip: Journey,
  offerId: string,
  newId: string,
  now: number,
): JourneyOwner | null => {
  const { phase } = trip
  const last = trip.history.at(-1)
  if (
    trip.paused ||
    phase.kind !== "offer" ||
    phase.id !== offerId ||
    !last?.offer ||
    last.option.kind !== "fight" ||
    last.option.nodeId !== phase.nodeId ||
    trip.partnerId !== owner.partnerId ||
    trip.nodeId !== owner.currentNodeId ||
    !newId ||
    owner.partnerId === newId ||
    owner.reserve?.partner.partnerId === newId ||
    owner.retiredPartners.some((p) => p.partnerId === newId) ||
    owner.events.length > 256
  )
    return null
  const createdAt = new Date(Math.max(now, Date.parse(owner.events.at(-1)?.createdAt ?? owner.createdAt))).toISOString()
  return tickPartnerWithTrainer(
    {
      partnerId: newId,
      currentNodeId: phase.nodeId,
      createdAt,
      events: [{ currentNodeId: phase.nodeId, createdAt }],
      rules: 2,
      revision: 0,
      adventureReadyAt: 0,
      xp: { lastTickAt: now, gauge: 0, passiveUsed: 0, held: 0, excess: 0, mastery: 0, combatVictories: 0 },
      worldVisit: owner.worldVisit,
      bossVictories: owner.bossVictories,
      socialCredits: owner.socialCredits,
      teamRevision: owner.teamRevision + 1,
      ...(owner.reserve ? { reserve: owner.reserve } : {}),
      retiredPartners: [
        ...owner.retiredPartners,
        { partnerId: owner.partnerId, events: owner.events, createdAt: owner.createdAt, retiredAt: createdAt },
      ],
    },
    now,
  )
}

const tickPartnerWithTrainer = (owner: JourneyOwner, now: number): JourneyOwner => ({
  ...owner,
  ...tickPartner(owner, now),
})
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
  if (command.kind === "resume") return trip.paused ? update({ paused: false }) : null
  if (trip.paused) return null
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
    const rival = enemy(selected.option).combatStats
    const playback =
      trip.combat === 2
        ? { duel: { state: startDuel(player, rival, Math.floor(random() * 4294967296)), history: [], auto: false } }
        : { plan: planCombat(player, rival, random), completedShots: 0 }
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
