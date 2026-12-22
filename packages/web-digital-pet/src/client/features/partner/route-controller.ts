import { runAdventureBattleSession } from "@jcendal/digital-pet-animation/sessions/adventure-battle-session.ts"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import type { Journey, JourneyCommand } from "../../../domain/adventure/journey.ts"
import { previewTrip, regionalSlots, type TripPreview } from "../../../domain/adventure/preview.ts"
import type { JourneySave } from "../../../domain/pet/experience-upgrade.ts"
import { teamView } from "../../../domain/pet/web-team.ts"
import { currentJourney, requestJourney } from "../../persistence/journey-store.ts"
import { readOnlineContext } from "../../persistence/online-store.ts"
import { beginPresentation, endPresentation, presentationCurrent, presentationVersion } from "./presentation.ts"
import { action, element, label, nameOf, routeMap, signed } from "./route-map.ts"
import { type Deliver, playReveal, showFighter } from "./web-scenes.ts"

type Host = { width: number; active: () => boolean; deliver: Deliver; changed: () => void }
let panel: HTMLElement | undefined
let playing = false
let pending = false
export const routePlaying = () => playing
export const closeRoute = () => {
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
export const openRoute = async (host: Host) => {
  if (pending || playing || panel || !host.active()) return
  const context = await readOnlineContext()
  const save = await currentJourney()
  if (!save || !host.active() || panel) return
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
    if (trip.paused) {
      await move(trip, { kind: "resume" })
      return render()
    }
    const phase = trip.phase
    if (phase.kind === "battle" || phase.kind === "reveal") return play(state, trip)
    const root = show(state)
    const send = (command: JourneyCommand) =>
      run(async () => {
        await move(trip, command)
        if (command.kind === "pause") {
          closeRoute()
          host.changed()
          return
        }
        await render()
      })
    const choices = routeMap(root, state.owner, trip.plan, trip, (i) => {
      const choice = choices[i]
      if (choice) void send({ kind: "choose", option: i, price: choice.price })
    })
    const note = element("p", "", "route-note")
    const buttons = element("div", "", "route-buttons")
    root.append(note, buttons)
    const last = trip.history.at(-1)
    if (phase.kind === "choice") {
      note.textContent = choices.length === 1 ? label("fight") : label("route")
      choices.forEach(({ option, odds, price }, i) => {
        const title = option.kind === "fight" ? nameOf(option.nodeId) : label(option.kind)
        const button = action(
          "choose-" + i,
          title,
          () => send({ kind: "choose", option: i, price }),
          choices.length === 1,
        )
        const detail =
          price && odds
            ? Math.round(odds.win * 100) + "%  +" + price.win + " / " + (price.loss ? "−" + price.loss : "0") + " XP"
            : option.kind === "data"
              ? signed(option.amount)
              : label(option.kind === "boost" ? "charge" : "protect")
        button.append(element("small", detail))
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
          root.querySelectorAll<HTMLButtonElement>(".route-tile").forEach((button) => {
            button.disabled = true
          })
        }),
      )
      root.append(foot)
    } else if (phase.kind === "result" && last) {
      const title = last.shieldUsed
        ? "used"
        : last.outcome === "player"
          ? "won"
          : last.outcome === "opponent"
            ? "lost"
            : last.outcome === "draw"
              ? "draw"
              : last.option.kind
      note.textContent = [label(title), signed(last.applied), last.star ? "★ " + label("star") : ""]
        .filter(Boolean)
        .join(" · ")
      buttons.append(action("ack", label("next"), () => send({ kind: "ack", id: phase.id }), true))
    } else if (phase.kind === "offer") {
      note.textContent = nameOf(phase.nodeId) + " · " + label("replace")
      buttons.append(
        action("decline", label("next"), () => send({ kind: "decline", id: phase.id }), true),
        action("recruit", label("offer"), () =>
          run(async () => {
            if (!(await requestJourney({ ...scope, kind: "recruit", key: trip, offerId: phase.id })))
              throw new Error("Stale offer")
            closeRoute()
            host.changed()
          }),
        ),
      )
    } else if (phase.kind === "summary") {
      note.textContent =
        label("end") +
        " · " +
        signed(trip.history.reduce((total, row) => total + row.applied, 0)) +
        (trip.history.some((row) => row.star) ? " ★" : "")
      buttons.append(
        action(
          "home",
          label("home"),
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
  }
  const preview = (slot: 0 | 1, mode: "boss" | "recommended") => {
    const draft = previewTrip(owner, owner.worldVisit, slot, mode, Math.random)
    if (draft.kind !== "ready") return error()
    const root = show(save)
    routeMap(root, owner, draft.plan, undefined, () => {})
    const slots = element("div", "", "route-buttons")
    for (const item of regionalSlots(owner.worldVisit.regionId, owner.bossVictories)) {
      const button = action(
        "slot-" + item.slot,
        (item.earned ? "★ " : "") + label("boss") + " " + (item.slot + 1),
        () => preview(item.slot, "recommended"),
      )
      button.setAttribute("aria-pressed", String(slot === item.slot))
      slots.append(button)
    }
    const finale = draft.plan.stops.at(-1)?.options[0]
    if (finale?.kind !== "fight") return error()
    const summary = [label(finale.role), nameOf(finale.nodeId)]
    if (draft.plan.extreme && draft.plan.finale === "boss") summary.unshift("⚠ " + label("danger"))
    root.append(slots, element("p", summary.join(" · "), "route-note"))
    if (draft.plan.finale === "guardian") root.append(action("boss", label("champion"), () => preview(slot, "boss")))
    const buttons = element("div", "", "route-buttons")
    buttons.append(
      action("back", label("back"), closeRoute),
      action("start", label("start"), () => run(() => start(draft)), true),
    )
    root.append(element("p", label("cooldown"), "route-note"), buttons)
  }
  const start = async (draft: TripPreview) => {
    if (!(await requestJourney({ ...scope, kind: "start", preview: draft }))) throw new Error("Stale preview")
    host.changed()
    await render()
  }
  if (save.trip) await run(render)
  else preview(regionalSlots(owner.worldVisit.regionId, owner.bossVictories)[0]?.slot ?? 0, "recommended")
}
