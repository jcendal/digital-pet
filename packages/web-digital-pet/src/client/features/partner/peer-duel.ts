import { type DuelStage, restingScene } from "@jcendal/digital-pet-animation/sequences/adventure-round.ts"
import { duelFrames } from "@jcendal/digital-pet-animation/sequences/duel-frames.ts"
import {
  animateBattleIntro,
  type BattleFrameListener,
} from "@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts"
import {
  autoOrder,
  type Duel,
  type Exchange,
  type Order,
  other,
  type Pair,
} from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { battleNode } from "../../../domain/battle/protocol.ts"
import { presentStrike } from "./duel-controller.ts"
import { createDuelView } from "./duel-view.ts"
import type { Deliver } from "./web-scenes.ts"

const flip = <T>(pair: Pair<T>) => ({ player: pair.opponent, opponent: pair.player })
const mirror = (state: Duel): Duel => ({
  ...state,
  first: other(state.first),
  fighters: flip(state.fighters),
  chance: flip(state.chance),
  ...(state.outcome && state.outcome !== "draw" ? { outcome: other(state.outcome) } : {}),
})

// Both devices resolve in challenger order. Only the receiver's presentation is mirrored.
export async function createPeerDuel(
  playerId: string,
  opponentId: string,
  receiver: boolean,
  width: number,
  submit: (order: Order | "exit") => void,
  deliver: Deliver,
  active: () => boolean,
) {
  const player = battleNode(playerId)
  const opponent = battleNode(opponentId)
  const frames = await duelFrames(player, opponent)
  const stage: DuelStage = [frames, player.sprite, opponent.sprite, Math.max(44, width)]
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const limit = 20_000
  let deadline = 0
  let tick: number | undefined
  let auto = false
  let ready: Duel | undefined
  let automaticOrder: Order = "attack"
  const check = () => {
    if (!active()) throw new Error("Battle interrupted")
  }
  const show: BattleFrameListener = async (artwork, hud, visual) => {
    check()
    deliver({ type: "animation-frame", artwork, hud, visual })
  }
  const send = (order: Order) => {
    if (!ready || !active()) return
    window.clearInterval(tick)
    if (Date.now() >= deadline) order = "attack"
    view.enable(false, ready.fighters.player.guards)
    ready = undefined
    view.waiting()
    submit(order)
  }
  const automatic = () => {
    if (auto && ready) send(automaticOrder)
  }
  check()
  const view = createDuelView(
    playerId,
    opponentId,
    undefined,
    (order) => {
      if (order === "auto") {
        auto = !auto
        view.setAuto(auto)
        automatic()
      } else if (order !== "skip" && !auto) send(order)
    },
    () => submit("exit"),
  )
  view.setAuto(false)
  view.enable(false, 0)
  const prompt = async (canonical: Duel) => {
    const state = receiver ? mirror(canonical) : canonical
    automaticOrder = autoOrder(canonical, receiver ? "opponent" : "player")
    view.status(state)
    view.score(state)
    await restingScene(stage, state, show)
    check()
    ready = state
    deadline = Date.now() + limit
    const countdown = () => {
      if (!ready || !active()) return
      const seconds = Math.ceil((deadline - Date.now()) / 1000)
      if (seconds <= 0) send("attack")
      else view.countdown(seconds)
    }
    countdown()
    tick = window.setInterval(countdown, 200)
    view.enable(!auto, state.fighters.player.guards)
    automatic()
  }
  return {
    async begin(duel: Duel) {
      const state = receiver ? mirror(duel) : duel
      view.enable(false, state.fighters.player.guards)
      view.score(state)
      view.status(state)
      if (!reduced) await animateBattleIntro(stage[3], show)
      await prompt(duel)
    },
    async play(before: Duel, exchange: Exchange) {
      check()
      const state = receiver ? mirror(before) : before
      const local = receiver
        ? {
            orders: flip(exchange.orders),
            strikes: exchange.strikes.map((s) => ({ ...s, shooter: other(s.shooter) })),
            next: mirror(exchange.next),
          }
        : exchange
      view.status(state)
      if (local.next.outcome) view.settling()
      view.enable(false, state.fighters.player.guards)
      view.score(state, local)
      for (let i = 0; i < Math.max(1, local.strikes.length); i++)
        await presentStrike(stage, state, local, i, view, check, deliver, reduced, show)
      if (!local.next.outcome) await prompt(exchange.next)
    },
    settling: view.settling,
    remove: () => {
      window.clearInterval(tick)
      ready = undefined
      view.remove()
    },
  }
}
