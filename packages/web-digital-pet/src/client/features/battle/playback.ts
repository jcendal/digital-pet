import {
  type BattleFrameListener,
  runEvolutionBattleAnimation,
} from "@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { BATTLE_EXPERIENCE_FRACTION, battlePlanForOpponent } from "@jcendal/digital-pet-core/domain/peer-combat.ts"
import { replayDuel } from "../../../domain/battle/peer-duel.ts"
import { battleNode } from "../../../domain/battle/protocol.ts"
import type { PendingBattle } from "../../../domain/battle/saved-battle.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { checkpointBattle, finishPendingBattle } from "../../persistence/pet-store.ts"
import type { createBattleViewer } from "./viewer.ts"

type PlaybackActions = {
  readonly checkpoint: () => Promise<void>
  readonly play: ReturnType<typeof createBattleViewer>["play"]
  readonly width: number
  readonly frame: BattleFrameListener
}

/** Replay saved attacks without rerolling, then commit the reward after the complete outcome. */
export const playSavedBattle = async (battle: PendingBattle, actions: PlaybackActions): Promise<string> => {
  const plan = battle.localSide === "player" ? battle.plan : battlePlanForOpponent(battle.plan)
  const local = battleNode((battle.localSide === "player" ? battle.challenger : battle.receiver).nodeId)
  const remote = battleNode((battle.localSide === "player" ? battle.receiver : battle.challenger).nodeId)
  await actions.checkpoint()
  if (battle.version === 2) {
    const { before, final } = replayDuel(battle.seed, battle.transcript)
    if (battle.completedShots < plan.shots.length) {
      await actions.play(before, final)
      await actions.checkpoint()
      if (!(await checkpointBattle(battle.battleId, plan.shots.length)))
        throw new Error(IntlModule.translate("playback.theSavedBattleIsNoLongerPending"))
    }
  } else
    await runEvolutionBattleAnimation(
      MONSTER_FRAME_CATALOG,
      local.sprite,
      remote.sprite,
      actions.width,
      plan,
      async (artwork, hud, visual) => {
        await actions.checkpoint()
        await actions.frame(artwork, hud, visual)
      },
      {
        completedShots: battle.completedShots,
        onShotComplete: async (completedShots) => {
          await actions.checkpoint()
          if (!(await checkpointBattle(battle.battleId, completedShots)))
            throw new Error(IntlModule.translate("playback.theSavedBattleIsNoLongerPending"))
        },
      },
    )
  await actions.checkpoint()
  const finished = await finishPendingBattle(battle.battleId)
  if (!finished) throw new Error(IntlModule.translate("playback.theSavedBattleIsNoLongerPending"))
  if (plan.outcome === "draw") return IntlModule.translate("playback.drawNoExperienceAwarded")
  const winner = plan.outcome === "player" ? local : remote
  // Old saved battles already awarded the original flat prize before playback.
  const fraction = finished.creditedFraction ?? BATTLE_EXPERIENCE_FRACTION
  const reward =
    finished.points !== undefined && plan.outcome === "player"
      ? " +" + finished.points + " XP"
      : finished.rewarded
        ? IntlModule.translate("battle.reward", {
            percent: new Intl.NumberFormat(IntlModule.locale, { maximumFractionDigits: 3 }).format(fraction * 100),
          })
        : plan.outcome === "player"
          ? IntlModule.translate("playback.noExperienceAddedThisCompanionIsAtA")
          : ""
  return IntlModule.translate("playback.wins", {
    value0: IntlModule.translate(plan.outcome === "player" ? "battle.win" : "battle.lose"),
    nameEn: winner.nameEn,
    reward: reward,
  })
}
