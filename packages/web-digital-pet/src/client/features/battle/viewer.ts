import type { BattleFrameHud } from "@jcendal/digital-pet-animation/sequences/evolution-battle-artwork.ts"
import type { ArtworkSnapshot } from "@jcendal/digital-pet-animation/themes/artwork-snapshot.ts"
import type { Duel, Exchange, Order } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { buildSidebarPresentation } from "@jcendal/digital-pet-webviews/sidebar/sidebar-presenter.ts"
import { battleNode } from "../../../domain/battle/protocol.ts"
import type { PendingBattle } from "../../../domain/battle/saved-battle.ts"
import { settingsFor } from "../../../domain/pet/models.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { readLocalState } from "../../persistence/pet-store.ts"
import { browserSaveSelected } from "../../platform/save-source.ts"
import type { createPeerDuel } from "../partner/peer-duel.ts"

/** The shell owns playback; the pet frame owns rendering and suspends its idle refreshes. */
export const createBattleViewer = (
  battle: Pick<PendingBattle, "battleId" | "localSide" | "challenger" | "receiver">,
) => {
  const frame = document.querySelector<HTMLIFrameElement>('iframe[data-page="sidebar"]')
  type View = Awaited<ReturnType<typeof createPeerDuel>>
  type Bridge = {
    presentBattle: (id: string, message: unknown) => void
    openDuel: (
      id: string,
      player: string,
      opponent: string,
      receiver: boolean,
      width: number,
      submit: (order: Order | "exit") => void,
    ) => Promise<View>
  }
  const bridge = () => (frame?.contentWindow as (Window & { digitalPetBridge?: Bridge }) | null)?.digitalPetBridge
  let view: View | undefined
  let closed = false
  const send = (message: unknown) => bridge()?.presentBattle(battle.battleId, message)
  const receiver = battle.localSide === "opponent"
  const local = battleNode((receiver ? battle.receiver : battle.challenger).nodeId)
  const remote = battleNode((receiver ? battle.challenger : battle.receiver).nodeId)
  const open = async (width: number, submit: (order: Order | "exit") => void) => {
    const client = bridge()
    if (closed || !client) throw new Error(IntlModule.translate("controller.battleCancelled"))
    view = await client.openDuel(battle.battleId, local.id, remote.id, receiver, width, submit)
    if (closed) {
      view.remove()
      throw new Error(IntlModule.translate("controller.battleCancelled"))
    }
    return view
  }
  return {
    get active(): boolean {
      return Boolean(
        frame?.classList.contains("active") &&
          !document.hidden &&
          !document.querySelector("dialog[open]") &&
          browserSaveSelected(),
      )
    },
    get width(): number {
      const arena = frame?.contentDocument?.querySelector<HTMLElement>(".arena")
      const pixelSize = arena ? Number.parseFloat(getComputedStyle(arena).getPropertyValue("--artwork-pixel-size")) : 6
      return Math.max(36, Math.min(120, Math.floor((arena?.clientWidth ?? 240) / (pixelSize || 6))))
    },
    async show(): Promise<void> {
      for (const dialog of Array.from(document.querySelectorAll<HTMLDialogElement>(".web-dialog[open]"))) dialog.close()
      window.dispatchEvent(new CustomEvent("digital-pet:navigate", { detail: "/" }))
      if (!frame) throw new Error(IntlModule.translate("controller.missingBattleControl", { id: "sidebar" }))
      if (frame.contentDocument?.readyState !== "complete")
        await new Promise<void>((resolve) => frame.addEventListener("load", () => resolve(), { once: true }))
      const state = await readLocalState()
      if (closed) return
      const presentation = buildSidebarPresentation(
        {
          currentNodeId: local.id,
          gauge: state.gauge,
          isTerminal: state.isTerminal,
          frozen: false,
          isSetOverride: false,
          trainerTotalTokens: 0,
          pendingEvolutionTargetId: null,
          battleOpponentNodeId: null,
        },
        settingsFor(state),
      )
      send({ ...presentation.payload, opponentName: remote.nameEn })
      send({ type: "presentation-state", state: { phase: "battle", fromNodeId: local.id, opponentNodeId: remote.id } })
    },
    async begin(state: Duel, submit: (order: Order | "exit") => void) {
      await (await open(this.width, submit)).begin(state)
    },
    async play(state: Duel, exchange: Exchange) {
      await (view ?? (await open(this.width, () => {}))).play(state, exchange)
    },
    frame(artwork: string, hud?: BattleFrameHud, visual?: ArtworkSnapshot): void {
      send({ type: "animation-frame", artwork, visual, ...(hud ? { hud } : {}) })
    },
    settling() {
      view?.settling()
    },
    finish(): void {
      closed = true
      view?.remove()
      send({ type: "presentation-state", state: { phase: "idle" } })
    },
  }
}
