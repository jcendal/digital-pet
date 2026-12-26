import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { adventureBusy } from "@jcendal/digital-pet-core/domain/adventure.ts"
import { arenaEligible } from "../../../domain/battle/arena.ts"
import { BattleNegotiation, battleNode, type Fighter } from "../../../domain/battle/protocol.ts"
import type { PendingBattle } from "../../../domain/battle/saved-battle.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { readArenaFighter } from "../../persistence/arena-store.ts"
import { type OnlineContext, readOnlineContext } from "../../persistence/online-store.ts"
import { readAdventureState, readLocalState, readPendingBattle } from "../../persistence/pet-store.ts"
import { currentOnlineSession, onlineConfigured, onlineContext } from "../../platform/online-api.ts"
import { browserSaveSelected, refreshBrowserViews } from "../../platform/save-source.ts"
import type { BrowserPairingControls } from "../pairing/controller.ts"
import { matchup } from "../social/matchup.ts"
import { prepareOnlineBattle, recoverOnlineBattle, releaseDuel, reserveDuel } from "./online-agreement.ts"
import { playSavedBattle } from "./playback.ts"
import { BattleTransport, battleCodeOf, validBattleCode } from "./transport.ts"
import { createBattleViewer } from "./viewer.ts"

const element = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id)
  if (!found) throw new Error(IntlModule.translate("controller.missingBattleControl", { id: id }))
  return found as T
}
const randomSecret = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("")
const hash = async (text: string): Promise<string> =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")

export type BrowserBattleControls = BrowserPairingControls & {
  updatePresence(online: ReadonlySet<string>, friends: ReadonlyMap<string, string>): void
  challengeFriend(accountId: string, local: string, remote: string | null): void
}
export const initBrowserBattles = async (otherBusy: () => boolean): Promise<BrowserBattleControls> => {
  const button = element<HTMLButtonElement>("battle-button")
  const dialog = element<HTMLDialogElement>("battle-dialog")
  const ownCode = element("battle-own-code")
  const input = element<HTMLInputElement>("battle-target")
  const request = element<HTMLButtonElement>("battle-request")
  const accept = element<HTMLButtonElement>("battle-accept")
  const decline = element<HTMLButtonElement>("battle-decline")
  const incoming = element("battle-incoming")
  let localAccount = (await readOnlineContext()).accountId
  let enabled = browserSaveSelected()
  let ready = false
  let pending: PendingBattle | undefined = await readPendingBattle()
  type Playback = { release?: () => void; viewer?: ReturnType<typeof createBattleViewer> }
  let playback: Playback | undefined
  type Session = {
    connection: import("../../platform/online-connection.ts").OnlineConnection
    viewer?: ReturnType<typeof createBattleViewer>
    negotiation: BattleNegotiation
    context?: OnlineContext
    local?: LocalPetState
    queue: Promise<void>
    timer?: number
    friend?: string
    offlineTimer?: number
    reconnectTimer?: number
    release?: () => void
    agreed: boolean
    accepted: boolean
  }
  let session: Session | undefined
  let friendNames: ReadonlyMap<string, string> = new Map()
  const note = (message: string): void => {
    element("battle-status").textContent = message
    if (dialog.open && incoming.hidden) {
      element("battle-progress").hidden = !message
      element("battle-progress").textContent = message
    }
  }
  const update = (): void => {
    const active = currentOnlineSession()
    const signedOut = onlineConfigured() && !active
    const needsLink = onlineConfigured() && Boolean(active && active.accountId !== localAccount)
    element("battle-code-controls").hidden = signedOut || needsLink
    element("battle-code-login").hidden = !signedOut && !needsLink
    for (const [id, key] of [
      ["battle-login-message", needsLink ? "battleUi.linkFirst" : "battleUi.signIn"],
      ["battle-login-label", needsLink ? "online.continue" : "battleUi.connect"],
    ] as const) {
      const label = element(id)
      label.dataset.i18n = `web:${key}`
      label.textContent = IntlModule.translate(key)
    }
    button.disabled = false
    button.title = enabled
      ? IntlModule.translate("social.title")
      : IntlModule.translate("controller.chooseThisBrowserInOptionsToBattle")
    request.disabled = !enabled || !ready || Boolean(session || playback || pending)
    element<HTMLButtonElement>("battle-copy").disabled = !enabled || !ready
    if (!onlineConfigured()) {
      input.disabled = true
      ownCode.textContent = IntlModule.translate("social.offline")
    }
  }
  const timer = element("battle-time")
  const cancelButton = element("battle-cancel")
  const prompt = element("battle-incoming-text")
  let countdown: number | undefined
  const stopCountdown = () => {
    window.clearInterval(countdown)
    timer.hidden = true
  }
  const waitFor = (current: Session, duration: number, reason: string) => {
    window.clearTimeout(current.timer)
    stopCountdown()
    const until = Date.now() + duration
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000))
      timer.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    }
    current.timer = window.setTimeout(() => {
      if (session === current) cancel(IntlModule.translate(reason))
    }, duration)
    tick()
    timer.hidden = false
    countdown = window.setInterval(tick, 1000)
  }
  const open = (title: string, question = false): void => {
    element("battle-title").textContent = IntlModule.translate(title)
    prompt.hidden = incoming.hidden = !question
    element("battle-progress").hidden = question
    cancelButton.hidden = question
    if (!dialog.open) dialog.showModal()
    button.setAttribute("aria-expanded", "true")
  }
  const reset = (): void => {
    stopCountdown()
    const previous = session
    session = undefined
    window.clearTimeout(previous?.timer)
    window.clearTimeout(previous?.offlineTimer)
    window.clearTimeout(previous?.reconnectTimer)
    if (dialog.open) dialog.close()
    element("battle-matchup").replaceChildren()
    element("battle-progress").hidden = true
    previous?.release?.()
    previous?.viewer?.finish()
    previous?.connection.close()
    incoming.hidden = true
    accept.disabled = false
    update()
    if (previous && !previous.context) refreshBrowserViews()
    if (previous?.context)
      void releaseDuel(previous.connection.channel)
        .catch(() => {})
        .then(() => {
          refreshBrowserViews()
          window.dispatchEvent(new Event("digital-pet:battle-recover"))
        })
  }
  const stopPlayback = (): void => {
    const previous = playback
    playback = undefined
    previous?.viewer?.finish()
    previous?.release?.()
  }
  const notice = document.createElement("div")
  notice.id = "battle-interrupted"
  notice.hidden = true
  notice.setAttribute("role", "status")
  document.body.append(notice)
  let noticeTimer: number | undefined
  const interrupt = (message: string) => {
    const visible = session?.viewer?.active || dialog.open
    if (dialog.open) dialog.close()
    reset()
    note(message)
    if (visible) {
      window.clearTimeout(noticeTimer)
      notice.textContent = message
      notice.hidden = false
      noticeTimer = window.setTimeout(() => {
        notice.hidden = true
      }, 5000)
    }
  }
  const notifyCancellation = (): void => {
    if (!session?.connection.open || session.agreed) return
    try {
      session.negotiation.cancel()
    } catch {
      // The channel may already be closing. Still release local reservations.
    }
  }
  const cancel = (message: string): void => {
    notifyCancellation()
    interrupt(message)
  }
  const enqueue = (current: Session, action: () => Promise<void>): Promise<void> => {
    current.queue = current.queue
      .then(async () => {
        if (session === current) await action()
      })
      .catch((error: unknown) => {
        if (session !== current) return
        cancel(error instanceof Error ? error.message : IntlModule.translate("controller.theBattleCouldNotBeCompleted"))
      })
    return current.queue
  }
  const reservePresentation = async (current: { release?: () => void }): Promise<void> => {
    if (!current.release && navigator.locks) {
      const hold = new Promise<void>((resolve) => {
        current.release = resolve
      })
      await new Promise<void>((resolve, reject) => {
        void navigator.locks
          .request("digital-pet:evolution", { ifAvailable: true }, async (lock) => {
            if (!lock) return reject(new Error(IntlModule.translate("controller.yourCompanionIsBusyInAnotherViewOr")))
            resolve()
            await hold
          })
          .catch(reject)
      })
    }
  }
  const resume = async (owner = session?.agreed ? session : undefined): Promise<void> => {
    if (playback || !enabled || !browserSaveSelected() || document.hidden || (!owner && session)) return
    const current: Playback = owner?.release ? { release: owner.release } : {}
    if (owner) {
      if (owner.viewer) current.viewer = owner.viewer
      delete owner.viewer
      delete owner.release
    }
    playback = current
    update()
    const checkpoint = async (): Promise<void> => {
      while (
        playback === current &&
        enabled &&
        browserSaveSelected() &&
        (document.hidden || (current.viewer && !current.viewer.active))
      )
        await new Promise((resolve) => window.setTimeout(resolve, 100))
      if (playback !== current || !enabled || !browserSaveSelected())
        throw new Error(IntlModule.translate("controller.battlePlaybackPaused"))
    }
    try {
      if (otherBusy()) throw new Error(IntlModule.translate("controller.finishYourDeviceTransferToResumeTheSaved"))
      await reservePresentation(current)
      await checkpoint()
      const saved = await readPendingBattle()
      await checkpoint()
      pending = saved
      if (!saved) return
      incoming.hidden = true
      if (dialog.open) dialog.close()
      if (!current.viewer) {
        current.viewer = createBattleViewer(saved)
        await current.viewer.show()
      }
      await checkpoint()
      note(
        saved.completedShots > 0
          ? IntlModule.translate("controller.resumingSavedBattle")
          : owner
            ? IntlModule.translate("controller.battleStarted")
            : IntlModule.translate("controller.resumingSavedBattle"),
      )
      const result = await playSavedBattle(saved, {
        checkpoint,
        width: current.viewer.width,
        play: current.viewer.play.bind(current.viewer),
        frame: async (artwork, hud, visual) => current.viewer?.frame(artwork, hud, visual),
      })
      // The complete outcome has been shown and its pending entry has been cleared.
      pending = undefined
      if (playback === current) note(result)
      refreshBrowserViews()
    } catch (error) {
      if (playback === current)
        note(
          error instanceof Error
            ? IntlModule.translate("controller.reopenBattleToContinue", { message: error.message })
            : IntlModule.translate("controller.couldNotResumeTheSavedBattle"),
        )
    } finally {
      if (playback === current) stopPlayback()
      if (owner && session === owner) reset()
      update()
    }
  }
  const prepare = async (current: Session): Promise<Fighter> => {
    current.context = await onlineContext()
    if (!enabled || !browserSaveSelected() || otherBusy())
      throw new Error(IntlModule.translate("controller.finishYourDeviceTransferFirst"))
    if (await readPendingBattle()) throw new Error(IntlModule.translate("controller.finishTheSavedBattleFirst"))
    const adventure = await readAdventureState()
    if (adventureBusy(adventure)) throw new Error(IntlModule.translate("adventure.finishFirst"))
    if (session !== current) throw new Error("social.busy")
    await reservePresentation(current)
    const team = await readLocalState()
    const state = await readArenaFighter(team)
    if (session !== current || !enabled || !browserSaveSelected())
      throw new Error(IntlModule.translate("controller.battleCancelled"))
    if (!DIGIMON_CATALOG.byId.get(state.currentNodeId)?.stage)
      throw new Error(IntlModule.translate("controller.waitForYourEggToHatchBeforeBattling"))
    if (state.pendingEvolution)
      throw new Error(IntlModule.translate("controller.finishYourCompanionSEvolutionBeforeBattling"))
    const selected = team.reserve?.partnerId === state.partnerId ? team.reserve : team
    if (!arenaEligible(selected)) throw new Error(IntlModule.translate("social.noArenaEligible"))
    current.local = state
    return { partnerId: state.partnerId, nodeId: state.currentNodeId }
  }

  function bind(
    connection: import("../../platform/online-connection.ts").OnlineConnection,
    challenger: boolean,
    friend?: string,
  ): void {
    if (session || playback || pending || !enabled || otherBusy()) {
      connection.close()
      return
    }
    const deadline = (ms: number) => {
      window.clearTimeout(current.timer)
      current.timer = window.setTimeout(() => {
        if (session === current) cancel(IntlModule.translate("battleUi.turnLost"))
      }, ms)
    }
    const nextTurn = async () => {
      if (session !== current || !current.context || !current.local) throw new Error("social.busy")
      // Startup and animation are separate from the 20 seconds available for a choice.
      deadline(40_000)
      await reserveDuel(connection.channel, current.context, current.local)
      if (session !== current) throw new Error("social.busy")
    }
    const current: Session = {
      connection,
      ...(friend ? { friend } : {}),
      queue: Promise.resolve(),
      agreed: false,
      accepted: false,
      negotiation: new BattleNegotiation(challenger, randomSecret(), {
        hash,
        send: (message) => {
          if (session !== current) return
          if (message.type === "lock") deadline(33_000)
          if (message.type === "order") deadline(13_000)
          connection.send(message)
        },
        requested: async (fighter) => {
          const local = await readArenaFighter()
          if (session !== current) return
          element("battle-matchup").innerHTML = matchup(local.currentNodeId, fighter.nodeId)
          const alias = friend && friendNames.get(friend)
          prompt.textContent = alias
            ? IntlModule.translate("battleUi.from", { alias })
            : IntlModule.translate("controller.challengesYourCompanion", {
                nameEn: battleNode(fighter.nodeId).nameEn,
                value1: battleCodeOf(connection),
              })
          open("battleUi.incoming", true)
          accept.disabled = !ready
          note(IntlModule.translate("controller.aPlayerWantsToBattleAcceptToUse"))
          decline.focus()
        },
        started: async (battleId, challengerFighter, receiver, state) => {
          notice.hidden = true
          stopCountdown()
          current.accepted = true
          open("battleUi.starting")
          note(IntlModule.translate("controller.preparingTheBattle"))
          await nextTurn()
          incoming.hidden = true
          const viewer = createBattleViewer({
            battleId,
            challenger: challengerFighter,
            receiver,
            localSide: challenger ? "player" : "opponent",
          })
          current.viewer = viewer
          await viewer.show()
          note(IntlModule.translate("controller.battleStarted"))
          await viewer.begin(state, (order) => {
            if (order === "exit") {
              if (session === current && !current.agreed) cancel(IntlModule.translate("controller.battleCancelled2"))
            } else void enqueue(current, () => current.negotiation.choose(order, randomSecret()))
          })
        },
        played: async (before, exchange) => {
          await nextTurn()
          await current.viewer?.play(before, exchange)
        },
        prepared: async (battleId, challengerFighter, receiver, plan, seed, transcript, digest) => {
          if (!current.local || !current.context) throw new Error("social.busy")
          current.viewer?.settling()
          window.clearTimeout(current.timer)
          current.timer = window.setTimeout(() => {
            if (session === current) cancel(IntlModule.translate("connection.battleTimedOut"))
          }, 30_000)
          await prepareOnlineBattle(
            connection.channel,
            {
              version: 2,
              transcript,
              battleId,
              challenger: challengerFighter,
              receiver,
              plan,
              seed,
              localSide: challenger ? "player" : "opponent",
            },
            current.local,
            current.context,
            digest,
          )
        },
        agreed: async (_battleId, _challengerFighter, _receiver, _plan, _seed) => {
          if (session !== current || !current.local || !enabled || !browserSaveSelected()) return
          current.agreed = true
          window.clearTimeout(current.timer)
          if (await recoverOnlineBattle()) throw new Error("online.working")
          pending = await readPendingBattle()
          if (session !== current) return
          if (!pending) {
            reset()
            note(IntlModule.translate("controller.thisBattleWasAlreadyCompleted"))
            return
          }
          void resume(current)
        },
      }),
    }
    session = current
    notice.hidden = true
    incoming.hidden = true
    element("battle-matchup").replaceChildren()
    element("battle-progress").hidden = true
    update()
    waitFor(current, 20_000, "connection.battleTimedOut")
    if (challenger) {
      open("battleUi.connecting")
      note(IntlModule.translate("controller.contactingTheOtherPlayer"))
    }
    connection.on("open", () => {
      if (session !== current) return
      waitFor(current, 120_000, "controller.battleRequestTimedOutKeepBothAppsOpen")
      if (!challenger) return
      enqueue(current, async () => {
        const fighter = await prepare(current)
        if (!friend) element("battle-matchup").innerHTML = matchup(fighter.nodeId, null)
        await current.negotiation.start(crypto.randomUUID(), fighter)
        if (session !== current) return
        open("battleUi.sent")
        note(IntlModule.translate("controller.waitingForTheOtherPlayerToAccept"))
      })
    })
    connection.on("data", (data) => enqueue(current, () => current.negotiation.receive(data)))
    connection.on("close", () => {
      if (session === current && !current.agreed) {
        interrupt(IntlModule.translate("controller.theOtherPlayerDisconnectedNoRewardAwarded"))
      }
    })
    connection.on("error", (error) => {
      if (session === current && !current.agreed)
        cancel(
          IntlModule.translate(
            ["endpoint-offline", "peer-offline", "resume-timeout", "channel-expired", "not-friends"].includes(
              error.message,
            )
              ? "battleUi.offline"
              : "connection.battleTimedOut",
          ),
        )
    })
  }

  const waitForReconnect = (current: Session) =>
    window.setTimeout(() => {
      if (session === current && !current.accepted && !current.agreed) cancel(IntlModule.translate("battleUi.offline"))
    }, 5000)
  const transport = new BattleTransport({
    ready: (code) => {
      ready = true
      if (session) {
        window.clearTimeout(session.reconnectTimer)
        delete session.reconnectTimer
      }
      if (dialog.open && !incoming.hidden) {
        accept.disabled = false
        element("battle-progress").hidden = true
        prompt.hidden = false
      }
      ownCode.textContent = code
      update()
      if (session?.accepted && dialog.open) note(IntlModule.translate("controller.preparingTheBattle"))
      if (session && dialog.open && !session.accepted && incoming.hidden)
        note(
          IntlModule.translate(
            session.connection.open
              ? "controller.waitingForTheOtherPlayerToAccept"
              : "controller.contactingTheOtherPlayer",
          ),
        )
      if (!session && !playback && !pending) note("")
    },
    incoming: (connection, friend) => bind(connection, false, friend),
    disconnected: () => {
      ready = false
      if (session?.friend && !session.accepted && session.reconnectTimer === undefined)
        session.reconnectTimer = waitForReconnect(session)
      if (dialog.open && !incoming.hidden) {
        accept.disabled = true
        prompt.hidden = true
        element("battle-progress").textContent = IntlModule.translate("controller.reconnectingToTheBattleService")
        element("battle-progress").hidden = false
      }
      ownCode.textContent = IntlModule.translate("battleMarkup.connecting")
      update()
      if (dialog.open || (!session && !playback && !pending))
        note(IntlModule.translate("controller.reconnectingToTheBattleService"))
    },
    error: (message) => {
      ready = transport.connected
      update()
      if (!session?.agreed && !pending && !playback)
        cancel(IntlModule.translate("controller.couldNotConnect", { message: message }))
    },
  })
  element("battle-login").addEventListener("click", () => {
    if (currentOnlineSession()) window.dispatchEvent(new Event("digital-pet:account-connect"))
    else element<HTMLDialogElement>("online-migration").showModal()
  })
  const refreshAccount = (): void => {
    void readOnlineContext().then((context) => {
      localAccount = context.accountId
      update()
    })
  }
  window.addEventListener("digital-pet:account-changed", refreshAccount)
  window.addEventListener("digital-pet:save-updated", refreshAccount)
  input.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text").trim()
    if (!text || validBattleCode(text)) return
    event.preventDefault()
    input.value = ""
    note(IntlModule.translate("controller.enterASixDigitBattleCode"))
  })
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") request.click()
  })
  request.addEventListener("click", () => {
    const target = input.value.trim()
    if (!validBattleCode(target)) return note(IntlModule.translate("controller.enterASixDigitBattleCode"))
    if (target === transport.code) return note(IntlModule.translate("controller.enterTheOtherPlayerSCode"))
    if (otherBusy()) return note(IntlModule.translate("controller.finishTheCurrentDeviceTransferFirst"))
    try {
      bind(transport.connect(target), true)
    } catch (error) {
      note(error instanceof Error ? error.message : IntlModule.translate("controller.couldNotConnect2"))
    }
  })
  accept.addEventListener("click", () => {
    const current = session
    if (!current || accept.disabled || incoming.hidden || !ready) return
    accept.disabled = true
    current.accepted = true
    open("battleUi.starting")
    note(IntlModule.translate("controller.preparingTheBattle"))
    waitFor(current, 20_000, "connection.battleTimedOut")
    enqueue(current, async () => {
      const fighter = await prepare(current)
      await current.negotiation.accept(fighter)
    })
  })
  cancelButton.addEventListener("click", () => cancel(IntlModule.translate("controller.battleCancelled2")))
  decline.addEventListener("click", () => cancel(IntlModule.translate("controller.battleDeclined")))
  element("battle-copy").addEventListener("click", () => {
    if (ready)
      void navigator.clipboard.writeText(transport.code).then(
        () => note(IntlModule.translate("controller.battleCodeCopied")),
        () => note(IntlModule.translate("controller.couldNotCopyTheBattleCode")),
      )
  })
  dialog.addEventListener("close", () => {
    button.setAttribute("aria-expanded", "false")
    if (!dialog.open && session && !session.viewer && !session.agreed && !playback) {
      cancel(IntlModule.translate("controller.battleCancelled2"))
      refreshBrowserViews()
    }
  })
  // Notify the peer before OnlineWire's bubbling pagehide handler closes the socket.
  window.addEventListener(
    "pagehide",
    () => {
      stopPlayback()
      notifyCancellation()
      reset()
      transport.stop()
      ready = false
      update()
    },
    { capture: true },
  )
  let recovering = false
  const reconnect = (): void => {
    if (!recovering && !session) {
      recovering = true
      void recoverOnlineBattle()
        .then(async () => {
          pending = await readPendingBattle()
          if (pending) void resume()
        })
        .catch(() => {})
        .finally(() => {
          recovering = false
        })
    }
    transport.resume()
    if (pending && !playback) void resume()
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      if (!session && dialog.open) dialog.close()
      reconnect()
    }
  })
  window.addEventListener("online", reconnect)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) reconnect()
  })
  window.addEventListener("digital-pet:online-battle", reconnect)
  window.addEventListener("digital-pet:online-ready", reconnect)
  window.addEventListener("digital-pet:battle-recover", reconnect)
  if (!onlineConfigured() && !pending) note(IntlModule.translate("online.unconfigured"))
  reconnect()
  update()
  if (pending && enabled) void resume()
  return {
    updatePresence(online, friends) {
      friendNames = friends
      const current = session
      if (!current?.friend || current.accepted || !current.connection.open) return
      if (online.has(current.friend)) {
        window.clearTimeout(current.offlineTimer)
        delete current.offlineTimer
      } else if (current.offlineTimer === undefined) {
        // A brief socket handover may put the recipient offline between two pushes.
        current.offlineTimer = waitForReconnect(current)
      }
    },
    challengeFriend(accountId, local, remote) {
      if (!enabled || !ready || session || playback || pending || otherBusy()) throw new Error("social.busy")
      bind(transport.connect("", accountId), true, accountId)
      element("battle-matchup").innerHTML = matchup(local, remote)
    },
    get busy() {
      return Boolean(session || playback || pending)
    },
    setBrowserEnabled(value) {
      enabled = value
      if (!value) {
        stopPlayback()
        if (session) cancel(IntlModule.translate("controller.chooseThisBrowserToBattleWithYourCompanion"))
      }
      if (!value && dialog.open) dialog.close()
      update()
      if (value && pending) void resume()
    },
  }
}
