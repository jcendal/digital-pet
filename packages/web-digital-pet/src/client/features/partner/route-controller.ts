import { runAdventureBattleSession } from "@jcendal/digital-pet-animation/sessions/adventure-battle-session.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import { type AdventureArea, drawAreas } from "../../../domain/adventure/area.ts"
import { completedStops, type Journey, type JourneyCommand } from "../../../domain/adventure/journey.ts"
import { drawTrip, type TripPreview } from "../../../domain/adventure/preview.ts"
import { trainingBonus } from "../../../domain/adventure/training.ts"
import type { JourneySave } from "../../../domain/pet/experience-upgrade.ts"
import { teamView } from "../../../domain/pet/web-team.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { currentJourney, requestJourney } from "../../persistence/journey-store.ts"
import { readOnlineContext } from "../../persistence/online-store.ts"
import { areaPicker } from "./area-view.ts"
import { playDuel } from "./duel-controller.ts"
import { evolutionChoice, renderChoice } from "./evolution-choice.ts"
import { beginPresentation, endPresentation, presentationCurrent, presentationVersion } from "./presentation.ts"
import { action, element, label, nameOf } from "./route-elements.ts"
import { positionRoute, routeMap, signed, stopName } from "./route-map.ts"
import { choiceButton, receipt, showRecruit } from "./route-panel.ts"
import { type Deliver, playReveal, showFighter } from "./web-scenes.ts"

type Host = { width: number; active: () => boolean; deliver: Deliver; changed: () => void }
// Going back to the partner and reopening the map must not reshuffle it.
let draft:
  | { key: string; preview: TripPreview; areas: readonly [AdventureArea, AdventureArea]; area: AdventureArea }
  | undefined
let panel: HTMLElement | undefined
let releaseMap: (() => void) | undefined
let playing = false
let pending = false
export const routePlaying = () => playing
export const closeRoute = () => {
  releaseMap?.()
  releaseMap = undefined
  panel?.remove()
  panel = undefined
}
const identity = ({ owner, trip }: JourneySave) =>
  JSON.stringify([
    owner.partnerId,
    owner.teamRevision,
    owner.revision,
    owner.worldVisit.locationId,
    trip?.id,
    trip?.revision,
  ])
export const reconcileRoute = (save: JourneySave | undefined) => {
  if (!pending && panel?.dataset.identity && (!save || panel.dataset.identity !== identity(save))) closeRoute()
}
const show = (save?: JourneySave) => {
  closeRoute()
  panel = element("section", "", "route-panel")
  if (save) panel.dataset.identity = identity(save)
  panel.setAttribute("aria-label", label("title"))
  document.querySelector(".partner-device .screen")?.append(panel)
  return panel
}
export const openRoute = async (host: Host, resume?: string | true) => {
  if (pending || playing || panel || !host.active()) return
  const context = await readOnlineContext()
  const save = await currentJourney()
  if (!save || !host.active() || panel || (resume && (!save.trip || (resume !== true && resume !== save.trip.id))))
    return
  // A stale sidebar refresh must never resume a trip the player paused manually.
  if (
    resume === true &&
    (!save.trip?.paused || save.trip.phase.kind !== "choice" || !evolutionChoice(teamView(save), context.saveId))
  )
    return
  const { owner } = save
  const scope = { saveId: context.saveId, teamRevision: owner.teamRevision }
  const error = () => {
    const root = show()
    root.append(
      element("p", label("error")),
      action("back", label("back"), () => {
        closeRoute()
        host.changed()
      }),
    )
  }
  const run = async (task: () => Promise<void>) => {
    if (pending || !host.active()) return
    pending = true
    try {
      await task()
    } catch {
      error()
    } finally {
      pending = false
    }
  }
  const move = async (key: Journey, command: JourneyCommand) => {
    const next = await requestJourney({ ...scope, kind: "advance", key, command })
    if (!next || next === "closed") throw new Error("Route changed")
    return next.trip
  }
  let lastPosition = save.trip ? completedStops(save.trip).length : 0
  const play = async (input: JourneySave, trip: Journey) => {
    const phase = trip.phase
    if (!host.active() || !beginPresentation()) {
      closeRoute()
      return
    }
    playing = true
    const revision = presentationVersion()
    closeRoute()
    const pet = teamView(input)
    let latest = trip
    let skip = false
    const active = () => host.active() && presentationCurrent(revision)
    const skipButton = action("skip", label("skip"), () => {
      skip = true
      skipButton.disabled = true
    })
    skipButton.classList.add("route-skip")
    const animate = async () => {
      if (phase.kind === "battle") {
        const { id, fight } = phase
        showFighter(pet, trip.nodeId, host.deliver, fight.nodeId)
        if ("duel" in phase) return playDuel(trip, phase, { ...host, active, move })
        document.querySelector(".arena")?.append(skipButton)
        if (!phase.intro) latest = await move(latest, { kind: "intro", id })
        const completed = await runAdventureBattleSession(
          {
            id: trip.id,
            nodeId: trip.nodeId,
            regionId: trip.visit.regionId,
            status: "travel",
            running: true,
            elapsedMs: 0,
            lastTickAt: 0,
            nextEventAt: 0,
            sequence: trip.step,
            collected: 0,
            victories: 0,
            event: {
              kind: "battle",
              id: trip.step,
              opponentNodeId: fight.nodeId,
              rank: fight.role === "boss" && !phase.intro ? "boss" : "same",
              difficult: fight.role !== "resident",
              completedShots: phase.completedShots,
              plan: phase.plan,
            },
          },
          host.width,
          {
            catalog: DIGIMON_CATALOG,
            frames: MONSTER_FRAME_CATALOG,
            active: () => active() && !skip,
            onState: async (state) => host.deliver({ type: "presentation-state", state }),
            onFrame: async (artwork, hud, visual) => host.deliver({ type: "animation-frame", artwork, hud, visual }),
            checkpoint: async (_, shots) => {
              latest = await move(latest, { kind: "checkpoint", id, shots })
              return true
            },
            finish: async () => {
              latest = await move(latest, { kind: "finish", id })
            },
          },
        )
        if (!completed && skip && active()) latest = await move(latest, { kind: "skip", id })
      } else if (phase.kind === "reveal") {
        const change = trip.history.at(-1)?.changes[phase.index]
        if (!change) throw new Error("Unknown reveal")
        await playReveal(
          pet,
          change.from,
          change.to,
          host.deliver,
          async () => {
            if (!active()) throw new Error("Paused")
          },
          phase.tick ?? 0,
          async (tick) => {
            latest = await move(latest, { kind: "frame", id: phase.id, tick })
            return true
          },
        )
        if (active()) latest = await move(latest, { kind: "ack", id: phase.id })
      }
    }
    try {
      if (navigator.locks)
        await navigator.locks.request("digital-pet:evolution", { ifAvailable: true }, async (lock) => {
          if (!lock) throw new Error("Other view active")
          await animate()
        })
      else await animate()
    } catch (e) {
      if (active()) throw e
    } finally {
      skipButton.remove()
      playing = false
      endPresentation()
      host.deliver({ type: "presentation-state", state: { phase: "idle" } })
      host.changed()
    }
    if (active()) await render()
  }
  const render = async () => {
    const state = await currentJourney()
    const trip = state?.trip
    if (!trip || !state || !host.active()) {
      closeRoute()
      host.changed()
      return
    }
    const decision =
      trip.phase.kind === "choice" && trip.effects.lives !== 0
        ? evolutionChoice(teamView(state), scope.saveId)
        : undefined
    if (decision) {
      if (!trip.paused) {
        await move(trip, { kind: "pause" })
        return render()
      }
      const root = show(state)
      root.dataset.phase = "decision"
      routeMap(root, state.owner, trip)
      const dock = element("div", "", "route-dock")
      root.append(dock)
      renderChoice(dock, decision, host.active, (kind) => {
        if (kind === "drawRoute") {
          closeRoute()
          host.changed()
        } else
          void run(async () => {
            await render()
            host.changed()
          })
      })
      const position = completedStops(trip).length
      releaseMap = positionRoute(root, position > lastPosition ? trip.history.at(-1)?.option : undefined)
      lastPosition = position
      return
    }
    if (trip.paused || (trip.effects.lives === 0 && trip.phase.kind !== "summary")) {
      await move(trip, { kind: "resume" })
      return render()
    }
    const phase = trip.phase
    if (phase.kind === "battle" || phase.kind === "reveal") return play(state, trip)
    const last = trip.history.at(-1)
    const lives = trip.effects.lives
    const spentLife = lives !== undefined && last?.shieldUsed
    // Keep the durable result boundary. Ordinary receipts travel with the next
    // decision instead of asking the player to confirm every single stop.
    if (phase.kind === "result" && last && !last.changes.length && !spentLife) {
      await move(trip, { kind: "ack", id: phase.id })
      return render()
    }
    const root = show(state)
    root.dataset.phase = phase.kind
    const previewBonus = trainingBonus(state.owner.training, Date.now())
    const send = (command: JourneyCommand) =>
      run(async () => {
        if (
          command.kind === "choose" &&
          JSON.stringify(previewBonus) !== JSON.stringify(trainingBonus(state.owner.training, Date.now()))
        )
          return render()
        await move(trip, command)
        if (command.kind === "pause") {
          closeRoute()
          host.changed()
          return
        }
        await render()
      })
    const choices = routeMap(root, state.owner, trip, (i) => {
      const choice = choices[i]
      if (choice) void send({ kind: "choose", option: i, price: choice.price })
    })
    const note = element("div", "", "route-note")
    const buttons = element("div", "", "route-buttons")
    const dock = element("div", "", "route-dock")
    note.setAttribute("role", "status")
    note.tabIndex = -1
    dock.append(note, buttons)
    root.append(dock)
    if (phase.kind === "choice") {
      const only = choices.length === 1 ? choices[0]?.option : undefined
      note.append(
        element(
          "span",
          label(!only ? "route" : only.kind === "fight" ? "fight" : only.kind === "reward" ? "finish" : "collect"),
        ),
      )
      if (only?.kind === "fight" && only.role === "boss" && trip.plan.extreme)
        note.append(element("span", label("danger"), "route-loss"))
      else if (last && !spentLife) note.append(receipt(last, lives !== undefined))
      const nodes = root.querySelectorAll<HTMLButtonElement>(".route-row button")
      choices.forEach((choice, i) => {
        const button = choiceButton(
          choice,
          i,
          () => send({ kind: "choose", option: i, price: choice.price }),
          trip.effects,
          trip.area,
        )
        if (choice.destination) {
          const target = stopName(choice.destination)
          button.setAttribute("aria-label", button.getAttribute("aria-label") + ", " + label("next") + " · " + target)
        }
        nodes[i]?.setAttribute("aria-label", button.getAttribute("aria-label") ?? button.textContent ?? "")
        buttons.append(button)
      })
      const foot = element("footer")
      foot.append(
        action("pause", label("pause"), () => send({ kind: "pause" })),
        action("retreat", label("exit"), () => {
          note.textContent = label("retreat")
          buttons.replaceChildren(
            action("back", label("back"), () => run(render)),
            action("confirm", label("exit"), () => send({ kind: "retreat" })),
          )
          foot.remove()
          dock.classList.add("confirm-retreat")
          buttons.querySelector("button")?.focus({ preventScroll: true })
          root.querySelectorAll<HTMLButtonElement>(".route-tile").forEach((button) => {
            button.disabled = true
          })
        }),
      )
      dock.append(foot)
    } else if (phase.kind === "result" && last) {
      note.append(receipt(last, lives !== undefined))
      if (spentLife) note.append(element("span", label(last.retry ? "retryFinal" : "saved")))
      buttons.append(action("ack", label("next"), () => send({ kind: "ack", id: phase.id }), true))
    } else if (phase.kind === "offer" && last) {
      showRecruit(
        note,
        buttons,
        state.owner,
        phase.nodeId,
        last,
        () => send({ kind: "decline", id: phase.id }),
        (slot) =>
          run(async () => {
            if (!(await requestJourney({ ...scope, kind: "recruit", key: trip, offerId: phase.id, slot })))
              throw new Error("Stale offer")
            closeRoute()
            host.changed()
          }),
      )
    } else if (phase.kind === "summary") {
      const defeated = phase.reason === "defeat"
      if (defeated) {
        note.append(
          element("strong", label("over"), "route-loss"),
          element(
            "span",
            last?.option.kind === "fight" && last.outcome === "opponent"
              ? IntlModule.translate("route.outOfLives", { name: nameOf(last.option.nodeId) })
              : label("lost"),
          ),
        )
        if (last && last.applied < 0) note.append(element("b", signed(last.applied), "route-loss"))
      } else {
        if (last && trip.step === trip.plan.stops.length)
          note.append(last.chestRecruit ? element("span", label("declined")) : receipt(last, lives !== undefined))
        else note.append(element("span", label("retired")))
        const wins = trip.history.filter((row) => row.outcome === "player").length
        const losses = trip.history.filter((row) => row.outcome === "opponent").length
        note.append(element("span", label("wins") + " " + wins + " · " + label("losses") + " " + losses))
        const total = trip.history.reduce((sum, row) => sum + row.applied, 0)
        note.append(element("strong", label("end") + " · " + signed(total)))
      }
      buttons.append(
        action(
          "home",
          label(defeated ? "returnHome" : "home"),
          () =>
            run(async () => {
              if (!(await requestJourney({ ...scope, kind: "close", key: trip, summaryId: phase.id })))
                throw new Error("Stale summary")
              closeRoute()
              host.changed()
            }),
          true,
        ),
      )
    }
    const position = completedStops(trip).length
    releaseMap = positionRoute(root, position > lastPosition ? last?.option : undefined)
    lastPosition = position
    note.focus({ preventScroll: true })
  }
  if (save.trip) return run(render)
  const key = JSON.stringify([
    scope.saveId,
    owner.partnerId,
    owner.currentNodeId,
    owner.worldVisit.regionId,
    owner.adventureReadyAt,
  ])
  if (draft?.key !== key) {
    const preview = drawTrip(owner, owner.worldVisit, owner.bossVictories, Math.random, owner.reserve?.partner)
    if (preview.kind !== "ready") return error()
    const areas = drawAreas(Math.random)
    draft = { key, preview, areas, area: areas[0] }
  }
  const departure = draft
  const preview = { ...departure.preview, area: departure.area, visit: owner.worldVisit, revision: owner.revision }
  const root = show(save)
  root.dataset.phase = "departure"
  routeMap(root, owner, preview)
  const note = element("p", label("cooldown"), "route-note")
  const buttons = element("div", "", "route-buttons")
  buttons.append(
    action("back", label("back"), closeRoute),
    action(
      "start",
      label("start"),
      () =>
        run(async () => {
          if (!(await requestJourney({ ...scope, kind: "start", preview: { ...preview, area: departure.area } })))
            throw new Error("Stale preview")
          draft = undefined
          host.changed()
          await render()
        }),
      true,
    ),
  )
  root.append(areaPicker(owner.currentNodeId, departure), note, buttons)
  releaseMap = positionRoute(root)
}
