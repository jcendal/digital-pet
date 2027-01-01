import { runAdventureBossIntro } from "@jcendal/digital-pet-animation/sequences/adventure-boss-intro.ts"
import { type DuelStage, playStrike, restingScene } from "@jcendal/digital-pet-animation/sequences/adventure-round.ts"
import { duelFrames } from "@jcendal/digital-pet-animation/sequences/duel-frames.ts"
import {
  animateBattleIntro,
  animateOutcome,
  type BattleFrameListener,
} from "@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts"
import { sleep } from "@jcendal/digital-pet-animation/utils/sleep.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { Duel, Exchange, Order } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import type { InteractiveBattle, Journey, JourneyCommand } from "../../../domain/adventure/journey.ts"
import { createDuelView, overlay } from "./duel-view.ts"
import { label } from "./route-elements.ts"
import type { Deliver } from "./web-scenes.ts"

type Host = {
  width: number
  active: () => boolean
  deliver: Deliver
  move: (trip: Journey, command: JourneyCommand) => Promise<Journey>
}
class Interrupted extends Error {}

export const playDuel = async (trip: Journey, opening: InteractiveBattle, host: Host) => {
  const { id, fight } = opening
  const player = DIGIMON_CATALOG.byId.get(trip.nodeId)
  const opponent = DIGIMON_CATALOG.byId.get(fight.nodeId)
  if (!player || !opponent) throw new Error("Missing combatant")
  const width = Math.max(44, Math.min(240, host.width))
  const frames = await duelFrames(player, opponent)
  if (!host.active()) return
  const stage: DuelStage = [frames, player.sprite, opponent.sprite, width]
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  let latest = trip
  let auto = opening.duel.auto
  let skip = false
  let wake: (() => void) | undefined
  let choice: Order | undefined
  // Serialize toggle writes with checkpoints even if Auto changes during a shot.
  let writes = Promise.resolve()
  let failure: unknown
  const queue = (command: JourneyCommand) => {
    writes = writes
      .then(async () => {
        if (!failure && latest.phase.kind === "battle") latest = await host.move(latest, command)
      })
      .catch((error: unknown) => {
        failure = error
        wake?.()
      })
  }
  const move = async (command: JourneyCommand) => {
    queue(command)
    await writes
    if (failure) throw failure
  }
  const view = createDuelView(
    player.id,
    opponent.id,
    trip.effects.lives,
    (order) => {
      if (!host.active() || skip) return
      if (order === "skip") skip = true
      else if (order === "auto") {
        auto = !auto
        view.setAuto(auto)
        queue({ kind: "auto", id, enabled: auto })
      } else if (wake && !auto && !choice) choice = order
      wake?.()
    },
    undefined,
    trip.area,
  )
  const check = () => {
    if (failure) throw failure
    if (!host.active() || skip) throw new Interrupted()
  }
  const show: BattleFrameListener = async (artwork, hud, visual) => {
    check()
    host.deliver({ type: "animation-frame", artwork, hud, visual })
  }
  const present = (bossIntro: boolean) =>
    host.deliver({
      type: "presentation-state",
      state: { phase: "battle", fromNodeId: player.id, opponentNodeId: opponent.id, bossIntro },
    })
  const cancel = () => {
    if (!host.active()) wake?.()
  }
  const observer = new MutationObserver(cancel)
  if (window.frameElement) observer.observe(window.frameElement, { attributes: true, attributeFilter: ["class"] })
  document.addEventListener("visibilitychange", cancel)
  window.addEventListener("storage", cancel)
  window.addEventListener("pagehide", cancel)
  try {
    view.setAuto(auto)
    view.enable(false, opening.duel.state.fighters.player.guards)
    view.score(opening.duel.state)
    view.status(opening.duel.state, opening.duel.last)
    if (!opening.intro) {
      await move({ kind: "intro", id })
      if (!reduced && fight.role === "boss") {
        present(true)
        await runAdventureBossIntro(frames, opponent.sprite, width, show)
      }
    }
    present(false)
    if (!opening.intro && !reduced) await animateBattleIntro(width, show)
    while (latest.phase.kind === "battle" && "duel" in latest.phase) {
      check()
      const { duel } = latest.phase
      const { state, pending } = duel
      const { round, fighters } = state
      if (duel.auto !== auto) {
        await writes
        continue
      }
      view.status(state, duel.last)
      view.score(state, pending?.exchange, pending?.cursor)
      if (!pending) {
        await restingScene(stage, state, show)
        if (!auto && !choice) {
          view.enable(true, fighters.player.guards)
          await new Promise<void>((resolve) => {
            wake = resolve
          })
          wake = undefined
          view.enable(false, fighters.player.guards)
          continue
        }
        const order = auto ? "auto" : choice
        choice = undefined
        if (!order) continue
        check()
        await move({ kind: "order", id, round, order })
        continue
      }
      const { cursor, exchange } = pending
      await presentStrike(stage, state, exchange, cursor, view, check, host.deliver, reduced, show)
      await move({ kind: "played", id, round, cursor })
    }
  } catch (error) {
    if (!(error instanceof Interrupted)) throw error
    if (skip && host.active()) await move({ kind: "skip", id })
  } finally {
    await writes
    observer.disconnect()
    document.removeEventListener("visibilitychange", cancel)
    window.removeEventListener("storage", cancel)
    window.removeEventListener("pagehide", cancel)
    view.remove()
  }
}

export const presentStrike = async (
  stage: DuelStage,
  state: Duel,
  exchange: Exchange,
  cursor: number,
  view: ReturnType<typeof createDuelView>,
  check: () => void,
  deliver: Deliver,
  reduced: boolean,
  show: BattleFrameListener,
) => {
  const { fighters } = state
  let credited = false
  await playStrike(
    stage,
    state,
    exchange,
    cursor,
    ([artwork, hud, visual], effects, caption) => {
      check()
      if (hud && !credited && (hud.caption || caption)) {
        view.score(state, exchange, cursor + 1)
        credited = true
      }
      deliver({
        type: "animation-frame",
        artwork,
        hud: caption ? { ...hud, caption: label(caption) } : hud,
        visual,
      })
      return overlay(artwork, effects)
    },
    reduced,
  )
  check()
  if (!credited) view.score(state, exchange, cursor + 1)
  if (cursor + 1 >= exchange.strikes.length) {
    view.status(state, exchange)
    const { outcome, fighters: final } = exchange.next
    if (outcome) {
      if (reduced) await sleep(450)
      else await animateOutcome(...stage, outcome, final.player.hits, final.opponent.hits, show)
    }
  } else if (!reduced) {
    await restingScene(
      stage,
      { ...state, fighters: { ...fighters, [state.first]: exchange.next.fighters[state.first] } },
      show,
    )
    await sleep(250)
  }
  check()
}
