import type { MonsterFrameCatalog } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { type Duel, type Exchange, other } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { EVOLUTION_BATTLE_TICK_MS as tick } from "../constants/presentation-timing.ts"
import { sleep } from "../utils/sleep.ts"
import type { Effect } from "./duel-effects.ts"
import {
  animateImpact,
  animateShot,
  type BattleFrameListener,
  defaultBattleScene,
  postScene,
} from "./evolution-battle-artwork.ts"

export type DuelStage = readonly [MonsterFrameCatalog, string, string, number]
type Paint = (frame: Parameters<BattleFrameListener>, effects: Effect[], caption?: "blocked" | "break") => boolean
export const restingScene = (stage: DuelStage, duel: Duel, paint: BattleFrameListener) =>
  postScene(
    ...stage,
    defaultBattleScene({ playerHits: duel.fighters.player.hits, opponentHits: duel.fighters.opponent.hits }),
    paint,
  )

export const playStrike = async (
  stage: DuelStage,
  before: Duel,
  exchange: Exchange,
  cursor: number,
  paint: Paint,
  reduced: boolean,
) => {
  const { strikes, orders } = exchange
  const strike = strikes[cursor]
  if (!strike) {
    await restingScene(stage, before, async (...frame) => {
      paint(frame, [
        { guard: true, reverse: true },
        { guard: true, reverse: false },
      ])
    })
    await sleep(600)
    return
  }
  const { shooter, result } = strike
  const heavy = orders[shooter] === "heavy"
  const blocked = result === "blocked"
  const breaks = result === "break"
  const guard = orders[other(shooter)] === "guard"
  const base = { reverse: shooter === "opponent", guard, breaks, blocked }
  const shot = { shooter, hit: result === "hit" || breaks }
  const scores =
    cursor === 0 ? before.fighters : { ...before.fighters, [other(shooter)]: exchange.next.fighters[other(shooter)] }
  const hits = [scores.player.hits, scores.opponent.hits] as const
  const rest = (fx: Effect, caption?: "blocked") =>
    restingScene(stage, { ...before, fighters: scores }, async (...frame) => {
      paint(frame, [fx], caption)
    })
  let contact = -1
  if (!reduced) {
    for (let i = 0; i < (heavy ? 8 : guard ? 4 : 0); i++) {
      await rest({ ...base, rise: i, ...(heavy ? { charge: i } : {}) })
      await sleep(tick)
    }
    let index = 0
    await animateShot(...stage, shot, ...hits, async (...frame) => {
      if (blocked && contact >= 0) {
        await rest({ ...base, contact: ++contact }, "blocked")
        return
      }
      const touch = paint(frame, [
        { ...base, ...(heavy ? { travel: index++ } : {}), ...(contact >= 0 ? { contact: ++contact } : {}) },
      ])
      if (touch && contact < 0) contact = 0
    })
  }
  const caption = breaks ? "break" : blocked ? "blocked" : undefined
  if (blocked) {
    await rest({ ...base, contact: Math.max(1, contact + 1) }, "blocked")
    await sleep(500)
    return
  }
  const totals = exchange.next.fighters
  const left = shooter === "player" ? totals.player.hits : hits[0]
  const right = shooter === "opponent" ? totals.opponent.hits : hits[1]
  if (reduced) {
    await postScene(
      ...stage,
      defaultBattleScene({
        playerHits: left,
        opponentHits: right,
        lastResult: shot.hit ? "hit" : "miss",
        ...(shot.hit ? { [other(shooter) + "Pose"]: "injured" } : {}),
      }),
      async (...frame) => {
        paint(frame, guard && !breaks ? [base] : [], caption)
      },
    )
    await sleep(550)
    return
  }
  await animateImpact(...stage, shot, left, right, async (...frame) => {
    paint(frame, guard ? [{ ...base, contact: ++contact }] : [], caption)
  })
}
