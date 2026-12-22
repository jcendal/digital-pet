import { runEvolutionBattleAnimation } from "@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts"
import { EVOLUTION_FRAMES, REVEAL_FRAME } from "@jcendal/digital-pet-animation/themes/evolution-field.ts"
import { sleep } from "@jcendal/digital-pet-animation/utils/sleep.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { buildSidebarPresentation } from "@jcendal/digital-pet-webviews/sidebar/sidebar-presenter.ts"
import { settingsFor } from "../../../domain/pet/models.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { checkpointReveal, checkpointTrial, readProgressScene } from "../../persistence/progress-store.ts"
import { PresentationCancelled } from "./foreground-evolution.ts"

export type Deliver = (data: unknown) => void
export const showFighter = (pet: LocalPetState, id: string, deliver: Deliver, opponent?: string) => {
  const presentation = buildSidebarPresentation(
    {
      currentNodeId: id,
      gauge: pet.currentNodeId === id ? pet.gauge : pet.webXP?.currentNodeId === id ? pet.webXP.xp.gauge : 0,
      isTerminal: false,
      frozen: false,
      isSetOverride: false,
      trainerTotalTokens: 0,
      pendingEvolutionTargetId: null,
      battleOpponentNodeId: opponent ?? null,
    },
    settingsFor(pet),
  )
  deliver({
    ...presentation.payload,
    ...(pet.webXP ? { growthLabel: "XP" } : {}),
    ...(opponent ? { opponentName: DIGIMON_CATALOG.byId.get(opponent)?.nameEn ?? "" } : {}),
  })
}
export const playReveal = async (
  pet: LocalPetState,
  from: string,
  to: string,
  deliver: Deliver,
  check: () => Promise<void>,
  start = 0,
  save?: (tick: number) => Promise<boolean>,
) => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const frames = reduced
    ? start >= REVEAL_FRAME
      ? [REVEAL_FRAME]
      : [0, REVEAL_FRAME]
    : Array.from({ length: EVOLUTION_FRAMES - start }, (_, i) => i + start)
  for (const tick of frames) {
    await check()
    const before = tick < REVEAL_FRAME
    const nodeId = before ? from : to
    if (tick === frames[0] || tick === REVEAL_FRAME) {
      showFighter(pet, nodeId, deliver)
      deliver({
        type: "presentation-state",
        state: before ? { phase: "evolving", fromNodeId: from } : { phase: "evolved", fromNodeId: from, toNodeId: to },
      })
    }
    deliver({
      type: "animation-frame",
      artwork: "",
      visual: {
        kind: "web-reveal",
        tick,
        nodeId,
        pose: before ? "walk_1" : "happy",
        ...(before && pet.originEggId ? { origin: pet.originEggId } : {}),
      },
    })
    if (save && tick % 6 === 0 && !(await save(tick))) throw new PresentationCancelled()
    await sleep(reduced ? (before ? 350 : 1200) : 70)
  }
}
export const playProgress = async (pet: LocalPetState, width: number, deliver: Deliver, check: () => Promise<void>) => {
  const scene = await readProgressScene()
  if (!scene) return
  if (scene.kind === "reveal") {
    const { reveal } = scene
    const change = reveal.changes[reveal.index]
    if (!change) throw new PresentationCancelled()
    await playReveal(pet, change.from, change.to, deliver, check, reveal.tick, (t) => checkpointReveal(reveal, t))
    await check()
    await checkpointReveal(reveal, null)
    return
  }
  const { trial } = scene
  const player = DIGIMON_CATALOG.byId.get(pet.currentNodeId)
  const opponent = DIGIMON_CATALOG.byId.get(trial.opponent)
  if (!player || !opponent) throw new PresentationCancelled()
  showFighter(pet, player.id, deliver, opponent.id)
  deliver({
    type: "presentation-state",
    state: { phase: "battle", fromNodeId: player.id, opponentNodeId: opponent.id },
  })
  await runEvolutionBattleAnimation(
    MONSTER_FRAME_CATALOG,
    player.sprite,
    opponent.sprite,
    width,
    trial.plan,
    async (artwork, hud, visual) => {
      await check()
      deliver({ type: "animation-frame", artwork, hud, visual })
    },
    {
      completedShots: trial.shots,
      onShotComplete: async (shots) => {
        await check()
        if (!(await checkpointTrial(trial, shots))) throw new PresentationCancelled()
      },
    },
  )
  await check()
  await checkpointTrial(trial, null)
}
