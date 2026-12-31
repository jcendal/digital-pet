import { presentEvolution } from "@jcendal/digital-pet-animation/sessions/evolution-presentation.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { buildSidebarPresentation } from "@jcendal/digital-pet-webviews/sidebar/sidebar-presenter.ts"
import { settingsFor } from "../../../domain/pet/models.ts"
import { pendingEvolutionKey } from "../../../domain/pet/progress.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { finishLocalEvolution, peekLocalState, readLocalState, readPendingBattle } from "../../persistence/pet-store.ts"
import { PresentationCancelled, runForegroundEvolution } from "./foreground-evolution.ts"
import { beginPresentation, endPresentation, presentationCurrent, presentationVersion } from "./presentation.ts"
import { playProgress, playReveal } from "./web-scenes.ts"

export const presentPendingEvolution = async (
  width: number,
  deliver: (message: unknown) => void,
  active: () => boolean,
  valid: () => boolean,
  updated: (resumeTrip?: string) => void,
): Promise<void> => {
  if (!active() || !valid() || !beginPresentation()) return
  const revision = presentationVersion()
  const play = async () => {
    if (await readPendingBattle()) return
    const state = await readLocalState()
    const pending = state.pendingEvolution
    const key = pendingEvolutionKey(state)
    if (!pending || !key) return
    if (state.webXP) {
      const resumeTrip = await playProgress(state, width, deliver, async () => {
        while (valid() && presentationCurrent(revision) && !active())
          await new Promise((resolve) => window.setTimeout(resolve, 100))
        const latest = await peekLocalState()
        if (!valid() || !presentationCurrent(revision) || !active() || !latest || pendingEvolutionKey(latest) !== key)
          throw new PresentationCancelled()
      })
      updated(resumeTrip)
      return
    }
    const player = DIGIMON_CATALOG.byId.get(state.currentNodeId)
    const opponent = pending.opponentNodeId ? DIGIMON_CATALOG.byId.get(pending.opponentNodeId) : null
    if (!player || (pending.opponentNodeId && !opponent))
      throw new Error(IntlModule.translate("evolution.invalidPendingBattle"))
    let committedNodeId: string | null = null
    await runForegroundEvolution({
      active,
      valid: () => presentationCurrent(revision) && valid(),
      current: async () => {
        const current = await peekLocalState()
        return Boolean(
          current &&
            (committedNodeId
              ? current.partnerId === state.partnerId && current.currentNodeId === committedNodeId
              : pendingEvolutionKey(current) === key),
        )
      },
      wait: () => new Promise((resolve) => window.setTimeout(resolve, 100)),
      present: async (checkpoint) => {
        const showState = (
          phaseState:
            | import("@jcendal/digital-pet-animation/sessions/presentation-state.ts").PresentationState
            | { phase: "evolving"; fromNodeId: string },
        ) => {
          const node = phaseState.phase === "evolved" ? DIGIMON_CATALOG.byId.get(phaseState.toNodeId) : player
          if (node) {
            const presentation = buildSidebarPresentation(
              {
                currentNodeId: node.id,
                gauge: phaseState.phase === "evolving" || (!committedNodeId && node.id === player.id) ? state.gauge : 0,
                isTerminal: false,
                frozen: false,
                isSetOverride: false,
                trainerTotalTokens: 0,
                pendingEvolutionTargetId: null,
                battleOpponentNodeId: pending.opponentNodeId,
              },
              settingsFor(state),
            )
            deliver({
              ...presentation.payload,
              ...(opponent && phaseState.phase === "battle" ? { opponentName: opponent.nameEn } : {}),
            })
          }
          deliver({ type: "presentation-state", state: phaseState })
        }
        const onArtwork: import("@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts").BattleFrameListener =
          async (artwork, hud, visual) => {
            await checkpoint()
            deliver({ type: "animation-frame", artwork, visual, ...(hud ? { hud } : {}) })
          }
        await presentEvolution(player.id, pending.targetNodeId, pending.opponentNodeId, width, {
          frameCatalog: MONSTER_FRAME_CATALOG,
          digimonCatalog: DIGIMON_CATALOG,
          onState: async (phase) => {
            await checkpoint()
            showState(phase)
          },
          onArtwork,
          reveal: (target) => playReveal(state, player.id, target, deliver, checkpoint),
          resolveTarget: async (outcome) => {
            await checkpoint()
            const won = outcome === "player"
            const result = await finishLocalEvolution(
              key,
              won,
              () => active() && valid() && presentationCurrent(revision),
            )
            if (!result.accepted || !result.currentNodeId) throw new PresentationCancelled()
            committedNodeId = result.currentNodeId
            return result.targetNodeId
          },
        })
      },
      complete: async () => {
        updated()
      },
    })
  }
  try {
    if (navigator.locks)
      await navigator.locks.request("digital-pet:evolution", { ifAvailable: true }, async (lock) => {
        if (lock) await play()
      })
    else await play()
  } catch (error) {
    if (!(error instanceof PresentationCancelled)) throw error
  } finally {
    endPresentation()
    deliver({ type: "presentation-state", state: { phase: "idle" } })
  }
}
