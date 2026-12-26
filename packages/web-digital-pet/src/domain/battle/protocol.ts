import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import {
  canOrder,
  type Duel,
  type Exchange,
  type Order,
  resolveRound,
  startDuel,
} from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import type { BattlePlan } from "@jcendal/digital-pet-core/domain/combat.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { isOrder, type Round, replayDuel, rollSeed, type Transcript } from "./peer-duel.ts"

export type Fighter = { readonly partnerId: string; readonly nodeId: string }
export const battleNode = (nodeId: string) => {
  const node = DIGIMON_CATALOG.byId.get(nodeId)
  if (!node || node.stage === 0) throw new Error(IntlModule.translate("protocol.aBattleNeedsAHatchedDigimonFromThe"))
  return node
}
export type BattleMessage =
  | { type: "request" | "accept"; version: 2; battleId: string; fighter: Fighter; commitment: string }
  | { type: "reveal"; version: 2; battleId: string; secret: string }
  | { type: "lock"; version: 2; battleId: string; round: number; commitment: string }
  | { type: "order"; version: 2; battleId: string; round: number; order: Order; nonce: string }
  | { type: "ready"; version: 2; battleId: string; digest: string }
  | { type: "cancel"; version: 2; battleId: string }

const hex = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)
const id = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9-]{36}$/.test(value)
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

export const parseFighter = (value: unknown): Fighter => {
  if (
    !record(value) ||
    typeof value.partnerId !== "string" ||
    value.partnerId.length < 1 ||
    value.partnerId.length > 100 ||
    typeof value.nodeId !== "string" ||
    !DIGIMON_CATALOG.byId.get(value.nodeId)?.stage
  )
    throw new Error(IntlModule.translate("protocol.aBattleNeedsAHatchedDigimonFromThe"))
  return { partnerId: value.partnerId, nodeId: value.nodeId }
}

export const parseBattleMessage = (value: unknown): BattleMessage => {
  if (!record(value) || JSON.stringify(value).length > 2048 || value.version !== 2 || !id(value.battleId))
    throw new Error(IntlModule.translate("protocol.unsupportedBattleMessage"))
  const common = { version: 2 as const, battleId: value.battleId }
  if ((value.type === "request" || value.type === "accept") && hex(value.commitment))
    return { ...common, type: value.type, fighter: parseFighter(value.fighter), commitment: value.commitment }
  if (value.type === "reveal" && hex(value.secret)) return { ...common, type: value.type, secret: value.secret }
  if (typeof value.round === "number" && Number.isSafeInteger(value.round) && value.round > 0) {
    if (value.type === "lock" && hex(value.commitment))
      return { ...common, type: value.type, round: value.round, commitment: value.commitment }
    if (value.type === "order" && hex(value.nonce) && isOrder(value.order))
      return { ...common, type: value.type, round: value.round, order: value.order, nonce: value.nonce }
  }
  if (value.type === "ready" && hex(value.digest)) return { ...common, type: value.type, digest: value.digest }
  if (value.type === "cancel") return { ...common, type: value.type }
  throw new Error(IntlModule.translate("protocol.invalidBattleMessage"))
}

type Dependencies = {
  readonly started: (battleId: string, challenger: Fighter, receiver: Fighter, duel: Duel) => Promise<void>
  readonly played: (before: Duel, exchange: Exchange) => Promise<void>
  readonly prepared?: (
    battleId: string,
    challenger: Fighter,
    receiver: Fighter,
    plan: BattlePlan,
    seed: string,
    transcript: Transcript,
    digest: string,
  ) => Promise<void>
  readonly hash: (text: string) => Promise<string>
  readonly send: (message: BattleMessage) => void
  readonly requested: (fighter: Fighter) => void | Promise<void>
  readonly agreed: (
    battleId: string,
    challenger: Fighter,
    receiver: Fighter,
    plan: BattlePlan,
    seed: string,
  ) => Promise<void>
}

/** Serialize calls. Both sides commit their randomness before either reveals it. */
export class BattleNegotiation {
  private phase: "idle" | "waiting" | "requested" | "committed" | "playing" | "planned" | "agreed" | "closed" = "idle"
  private battleId = ""
  private own: Fighter | undefined
  private remote: Fighter | undefined
  private remoteCommitment = ""
  private digest = ""
  private plan: BattlePlan | undefined
  private seed = ""
  private duel?: Duel
  private rounds: Round[] = []
  private choice: { order: Order; nonce: string } | undefined
  private lock = ""

  constructor(
    readonly challenger: boolean,
    private readonly secret: string,
    private readonly dependencies: Dependencies,
  ) {
    if (!hex(secret)) throw new Error(IntlModule.translate("protocol.invalidBattleRandomness"))
  }

  private commitment(fighter: Fighter, secret: string, challenger: boolean): Promise<string> {
    return this.dependencies.hash(JSON.stringify([2, this.battleId, challenger, fighter, secret]))
  }

  async start(battleId: string, fighter: Fighter): Promise<void> {
    if (!this.challenger || this.phase !== "idle" || !id(battleId))
      throw new Error(IntlModule.translate("protocol.battleAlreadyStarted"))
    this.battleId = battleId
    this.own = parseFighter(fighter)
    const commitment = await this.commitment(this.own, this.secret, true)
    this.phase = "waiting"
    this.dependencies.send({ type: "request", version: 2, battleId, fighter: this.own, commitment })
  }

  async accept(fighter: Fighter): Promise<void> {
    if (this.challenger || this.phase !== "requested")
      throw new Error(IntlModule.translate("protocol.noBattleToAccept"))
    this.own = parseFighter(fighter)
    const commitment = await this.commitment(this.own, this.secret, false)
    this.phase = "committed"
    this.dependencies.send({ type: "accept", version: 2, battleId: this.battleId, fighter: this.own, commitment })
  }

  private orderHash(round: number, challenger: boolean, order: Order, nonce: string) {
    return this.dependencies.hash(JSON.stringify([2, this.battleId, round, challenger, order, nonce]))
  }

  async choose(order: Order, nonce: string): Promise<void> {
    if (
      this.phase !== "playing" ||
      !this.duel ||
      this.choice ||
      !hex(nonce) ||
      !canOrder(this.duel, this.challenger ? "player" : "opponent", order)
    )
      throw new Error(IntlModule.translate("protocol.unexpectedBattleMessage"))
    const round = this.duel.round
    const commitment = await this.orderHash(round, this.challenger, order, nonce)
    this.choice = { order, nonce }
    this.dependencies.send({ type: "lock", version: 2, battleId: this.battleId, round, commitment })
    this.revealChoice(round)
  }

  private revealChoice(round: number) {
    if (this.choice && this.lock)
      this.dependencies.send({ type: "order", version: 2, battleId: this.battleId, round, ...this.choice })
  }

  cancel(): void {
    if (this.battleId && this.phase !== "closed" && this.phase !== "agreed")
      this.dependencies.send({ type: "cancel", version: 2, battleId: this.battleId })
    this.phase = "closed"
  }

  async receive(input: unknown): Promise<void> {
    if (this.phase === "closed" || this.phase === "agreed") return
    const message = parseBattleMessage(input)
    if (message.type === "request" && !this.challenger && this.phase === "idle") {
      this.battleId = message.battleId
      this.remote = message.fighter
      this.remoteCommitment = message.commitment
      this.phase = "requested"
      await this.dependencies.requested(message.fighter)
      return
    }
    if (message.battleId !== this.battleId) throw new Error(IntlModule.translate("protocol.wrongBattleSession"))
    if (message.type === "cancel") throw new Error(IntlModule.translate("protocol.theBattleRequestWasCancelled"))
    if (message.type === "accept" && this.challenger && this.phase === "waiting") {
      this.remote = message.fighter
      this.remoteCommitment = message.commitment
      this.phase = "committed"
      this.dependencies.send({ type: "reveal", version: 2, battleId: this.battleId, secret: this.secret })
      return
    }
    if (message.type === "reveal" && this.phase === "committed" && this.own && this.remote) {
      if ((await this.commitment(this.remote, message.secret, !this.challenger)) !== this.remoteCommitment)
        throw new Error(IntlModule.translate("protocol.theOtherPlayerChangedTheirBattleRandomness"))
      const challenger = this.challenger ? this.own : this.remote
      const receiver = this.challenger ? this.remote : this.own
      const seed = await this.dependencies.hash(
        JSON.stringify([
          2,
          this.battleId,
          challenger,
          receiver,
          this.challenger ? this.secret : message.secret,
          this.challenger ? message.secret : this.secret,
        ]),
      )
      this.seed = seed
      this.duel = startDuel(
        battleNode(challenger.nodeId).combatStats,
        battleNode(receiver.nodeId).combatStats,
        rollSeed(seed),
      )
      this.phase = "playing"
      if (!this.challenger)
        this.dependencies.send({ type: "reveal", version: 2, battleId: this.battleId, secret: this.secret })
      await this.dependencies.started(this.battleId, challenger, receiver, this.duel)
      return
    }
    if (
      this.phase === "playing" &&
      this.own &&
      this.remote &&
      this.duel &&
      (message.type === "lock" || message.type === "order") &&
      message.round === this.duel.round
    ) {
      if (message.type === "lock") {
        if (this.lock) throw new Error(IntlModule.translate("protocol.unexpectedBattleMessage"))
        this.lock = message.commitment
        this.revealChoice(message.round)
        return
      }
      if (
        !this.choice ||
        !this.lock ||
        (await this.orderHash(message.round, !this.challenger, message.order, message.nonce)) !== this.lock
      )
        throw new Error(IntlModule.translate("protocol.invalidBattleMessage"))
      const [first, second] = this.challenger ? [this.choice, message] : [message, this.choice]
      const seed = rollSeed(
        await this.dependencies.hash(JSON.stringify([this.seed, message.round, first.nonce, second.nonce])),
      )
      const orders = { player: first.order, opponent: second.order }
      const before = { ...this.duel, seed }
      const exchange = resolveRound(before, orders)
      if (!exchange) throw new Error(IntlModule.translate("protocol.invalidBattleMessage"))
      this.choice = undefined
      this.lock = ""
      this.rounds.push({ seed, orders })
      this.duel = exchange.next
      if (!this.duel.outcome) return this.dependencies.played(before, exchange)
      const challenger = this.challenger ? this.own : this.remote
      const receiver = this.challenger ? this.remote : this.own
      const { plan, transcript } = replayDuel(this.seed, {
        stats: { player: battleNode(challenger.nodeId).combatStats, opponent: battleNode(receiver.nodeId).combatStats },
        rounds: this.rounds,
      })
      this.plan = plan
      this.digest = await this.dependencies.hash(
        JSON.stringify([2, this.battleId, challenger, receiver, plan, this.seed, transcript]),
      )
      await this.dependencies.prepared?.(this.battleId, challenger, receiver, plan, this.seed, transcript, this.digest)
      this.phase = "planned"
      this.dependencies.send({ type: "ready", version: 2, battleId: this.battleId, digest: this.digest })
      return
    }
    if (message.type === "ready" && this.phase === "planned" && this.own && this.remote && this.plan) {
      if (message.digest !== this.digest)
        throw new Error(IntlModule.translate("protocol.battleResultsDoNotMatchUpdateBothApps"))
      this.phase = "agreed"
      await this.dependencies.agreed(
        this.battleId,
        this.challenger ? this.own : this.remote,
        this.challenger ? this.remote : this.own,
        this.plan,
        this.seed,
      )
      return
    }
    throw new Error(IntlModule.translate("protocol.unexpectedBattleMessage"))
  }
}
