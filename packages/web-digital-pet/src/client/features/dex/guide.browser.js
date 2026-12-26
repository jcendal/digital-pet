import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { evolutionRoutes, freshRoutes, PYRAMID } from "../../../domain/pet/evolution-routes.ts"
import { WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { changeEvolutionRoute } from "../../persistence/progress-store.ts"
import { catalog } from "./catalog.browser.js"
import {
  action,
  button,
  combatStats,
  el,
  heading,
  hero,
  icon,
  line,
  link,
  list,
  note,
  regionTile,
  row,
  sprite,
  stageName,
  t,
  text,
  token,
} from "./elements.browser.js"
import { hatchlings } from "./hatchlings.browser.js"
import "./guide.css"

const pair = (n, total) => n + " / " + total
const amount = (c) => pair(Math.min(c.count, c.required), c.required)
const goalName = (route) => t(route.goal === "finales" ? "distinct" : route.goal)
const summary = (route, label) =>
  el(
    "div",
    "summary",
    sprite(route.entry),
    el("div", "lead", el("small", "", label), el("b", "", route.name)),
    el("span", "count", route.count || goalName(route)),
  )
const help = (c) =>
  c.kind === "finales" ? t(c.count ? "finalHint" : "finalStart") : t(c.kind === "wins" ? "winHint" : c.kind + "Hint")
const nextTask = (route) => route.conditions.find((c) => c.count < c.required)
const tasks = (route, progress, isPartner) => {
  const group = el("div")
  const objectives = route.conditions
  if (!objectives.length) return note(t("naturalHint"))
  if (objectives.length === 1) {
    const c = objectives[0]
    group.append(heading(t(c.kind === "wins" ? "explore" : c.kind), isPartner ? amount(c) : String(c.required)))
    if (c.kind === "star") group.append(regionTile(PYRAMID, c.count > 0))
    else if (isPartner) {
      for (const region of progress[c.kind].slice(0, c.required)) group.append(regionTile(region))
      if (c.kind === "finales" && c.count < c.required)
        group.append(
          el(
            "div",
            "tile",
            el("span", "token", el("span", "pending", icon("flag")), t("region")),
            el("small", "", t("missing")),
          ),
        )
    }
    if (c.count < c.required) group.append(note(help(c)))
  } else {
    group.append(
      heading(
        t("goals"),
        isPartner ? pair(objectives.filter((c) => c.count >= c.required).length, objectives.length) : "",
      ),
    )
    for (const c of objectives) {
      const done = c.count >= c.required
      const label = token(c.kind === "care" ? "heart" : "cup", t(c.kind))
      const count = done ? el("span", "ok", icon("check"), amount(c)) : isPartner ? amount(c) : String(c.required)
      group.append(el("section", "task", line(label, count), done ? null : note(help(c))))
    }
  }
  return group
}

export const createGuide = ({ navigate, refresh, active }) => {
  const original = document.querySelector(".dex>.screen")
  const screen = el("div", "screen guide")
  original.replaceWith(screen)
  const filters = { stage: "all", discovery: "all", search: "", open: false, grid: true }
  let view = "index",
    selected,
    target,
    model,
    signature,
    writing = false,
    problem = false
  const expandedEggs = new Set()
  let stack = []
  const reset = (k, id, stale = false) => {
    stack = []
    expandedEggs.clear()
    selected = id
    target = undefined
    view = k
    problem = stale
  }
  const go = (k, id = selected, next = target) => {
    stack.push({
      view,
      selected,
      target,
      scroll: screen.querySelector(".content")?.scrollTop ?? 0,
      focus: Array.from(screen.querySelectorAll("button")).indexOf(document.activeElement),
    })
    view = k
    selected = id
    target = next
    problem = false
    render()
  }
  const back = () => {
    const prev = stack.pop()
    if (prev) {
      ;({ view, selected, target } = prev)
    } else if (view === "index") return
    else view = view === "main" ? "index" : "main"
    problem = false
    render()
    if (prev) {
      screen.querySelector(".content").scrollTop = prev.scroll
      screen.querySelectorAll("button")[prev.focus]?.focus({ preventScroll: true })
    }
  }
  screen.onkeydown = (e) => {
    if (e.key === "Escape" && !writing) {
      e.preventDefault()
      back()
    }
  }
  const save = async (kind, id) => {
    if (writing || !active()) return
    writing = true
    screen.inert = true
    try {
      const { state, saveId } = model
      const expected = {
        saveId,
        partnerId: state.partnerId,
        currentNodeId: state.currentNodeId,
        revision: state.webXP.revision,
        teamRevision: state.teamRevision,
      }
      const ok = await changeEvolutionRoute(expected, { kind, target: id }, active)
      if (!ok) throw new Error("Save changed")
      if (kind === "evolve" && active()) navigate("/")
      reset("main", state.currentNodeId)
      window.parent.postMessage({ type: "digital-pet:save-changed" }, location.origin)
    } catch {
      reset("main", model.currentNodeId, true)
    } finally {
      writing = false
      screen.inert = false
      signature = undefined
      await refresh()
    }
  }
  const render = (focus = true) => {
    const { state, currentNodeId, entries } = model
    const byId = new Map(entries.map((e) => [e.id, e]))
    const entry = byId.get(selected)
    const pet = state.webXP
    const main = selected === currentNodeId
    const node = DIGIMON_CATALOG.byId.get(selected)
    const playable =
      main &&
      pet &&
      node?.stage > 0 &&
      pet.currentNodeId === currentNodeId &&
      !state.pendingEvolution &&
      !state.routeLocked
    const progress = (main && pet?.currentNodeId === selected && pet.routes) || freshRoutes()
    const legacy = playable && !pet.routes
    const full = playable && Boolean(pet.xp.completion)
    const xp = main && pet ? pair(state.gauge, WEB_EXPERIENCE.goals[node.stage]) : ""
    const routes = []
    let unknown = 0
    if (view !== "index" && entry?.discovered && node?.stage) {
      for (const route of evolutionRoutes(node, progress, state.bossVictories)) {
        const dest = byId.get(route.id)
        const name = dest?.discovered
          ? dest.name
          : ["valor", "friendship"].includes(route.goal)
            ? t(route.goal)
            : t("route") + " " + String(++unknown).padStart(2, "0")
        const count =
          route.conditions.length === 1
            ? amount(route.conditions[0])
            : route.conditions.length
              ? pair(route.conditions.filter((c) => c.count >= c.required).length, route.conditions.length)
              : ""
        routes.push({ ...route, entry: dest, name, count: main ? count : "" })
      }
    }
    const tracked = routes.find((r) => r.id === progress.target)
    const route = routes.find((r) => r.id === target)
    const extra = [...new Set(entry?.specialNextIds ?? [])].filter((id) => !routes.some((r) => r.id === id))
    const fusions = node?.evolutionRoutes?.filter((r) => r.kind === "jogress").map((r) => r.targetId) ?? []
    const archive = extra.every((id) => fusions.includes(id)) ? "archive" : "other"
    const block = el("div", "block")
    block.dataset.view = view
    if (route) block.dataset.goal = route.goal
    block.tabIndex = -1
    const panel = el("div", "content")
    const foot = el("div", "foot")
    const nav = (label, meta = "", showXP = false) => {
      const bar = el("div", "nav", button("back", back, "return", token("back", label)), el("span", "", meta))
      if (showXP && xp) bar.append(el("span", "compact-xp", xp + " XP"))
      block.append(bar)
    }
    const open = (id) => go("main", id, null)
    // Keep the frame as the caller. A tail call can lose the sender in WebKit.
    const move = () => {
      window.parent.postMessage(
        {
          type: "digital-pet:map-open",
          region: (view === "ready" ? tracked : route)?.goal === "star" ? PYRAMID : undefined,
        },
        location.origin,
      )
    }
    const mapAction = (r) =>
      state.onRoute
        ? action("continue", () => navigate("/"), "next")
        : action(r.goal === "star" ? "view" : "map", move, "map")
    const alternatives = () => go("ready")
    const showProfile = () => {
      const egg = !node.stage && [state, state.reserve].find((partner) => partner?.currentNodeId === entry.id)
      panel.append(hero(entry, entry.name, stageName(entry) + " · " + entry.id, "", egg?.originEggId))
      if (node.stage && entry.combatStats) panel.append(combatStats(entry.combatStats))
    }
    if (problem) {
      const warning = note(t("stale"))
      warning.role = "alert"
      panel.append(warning)
    }
    if (view === "index") {
      catalog(panel, model, filters, open, render, () => {
        signature = undefined
        return refresh()
      })
    } else if (view === "main") {
      nav(
        stack.length && stack.at(-1).view !== "index" ? t("back") : t("index"),
        main ? t("mine") : text("dexClient.digimonRecord"),
      )
      if (!entry?.discovered) {
        panel.append(
          hero(undefined, text("dexClient.undiscovered"), stageName(entry), ""),
          note(text("dexClient.raiseAndEvolveAPartnerToRegisterThis")),
        )
      } else {
        showProfile()
        if (!node.stage) panel.append(note(t("hatch")), hatchlings(node, state, expandedEggs))
        if (full) panel.append(action("review", alternatives, "flag"))
        if (main && state.routeLocked && routes.length) panel.append(note(t("busy")))
        if (legacy && routes.length) panel.append(note(t(full ? "legacyFull" : "legacy")))
        if (routes.length) {
          const ordered = routes.toSorted(
            (a, b) =>
              Number(b === tracked) - Number(a === tracked) ||
              Number(a.goal === "natural") - Number(b.goal === "natural") ||
              Number(b.entry?.discovered) - Number(a.entry?.discovered),
          )
          const items = ordered.map((r) =>
            row(r.entry, r.name, goalName(r), () => go("detail", selected, r.id), r.count, r === tracked),
          )
          panel.append(el("div", "", heading(t("routes"), String(routes.length).padStart(2, "0")), list(...items)))
        }
        if (extra.length) panel.append(link(archive, () => go("archive"), String(extra.length).padStart(2, "0")))
        panel.append(link("history", () => go("history")))
      }
    } else if (view === "history" || view === "archive") {
      const history = view === "history"
      nav(t("back"), t(history ? "history" : archive))
      if (history) {
        showProfile()
        panel.append(
          line(text("dexClient.generations"), String(entry.generations)),
          line(
            text("dexClient.firstRegistered"),
            entry.firstSeen ? new Date(entry.firstSeen).toLocaleDateString(IntlModule.locale) : "—",
          ),
        )
      } else panel.append(note(t("inactive")))
      const ids = history ? [...new Set(entry.previousIds)] : extra
      if (ids.length)
        panel.append(
          el(
            "div",
            "",
            heading(history ? text("dexClient.evolvesFrom") : t(archive), String(ids.length)),
            list(
              ...ids.map((id) => {
                const other = byId.get(id)
                return other?.discovered
                  ? row(other, other.name, stageName(other), () => open(id))
                  : el("div", "tile", token("lock", text("dexClient.undiscovered")))
              }),
            ),
          ),
        )
      if (history && entry.url)
        panel.append(
          button(
            "reference",
            () => window.digitalPetBridge.postMessage({ type: "dex-reference", id: entry.id, url: entry.url }),
            "btn",
            text("dexClient.openDigimonReference"),
          ),
        )
    } else if (view === "detail" && route) {
      nav(entry.name, t(route.goal === "natural" ? "route" : "special"), true)
      const following = tracked === route
      const caption = following
        ? el("span", "badge", token("flag", t("following")))
        : ["valor", "friendship"].includes(route.goal)
          ? t("bond")
          : route.goal === "star"
            ? t("team")
            : goalName(route)
      panel.append(
        hero(
          route.entry,
          route.name,
          route.entry?.discovered ? stageName(route.entry) : text("dexClient.undiscovered"),
          caption,
        ),
        tasks(route, progress, main),
      )
      if (xp) {
        const meter = el("div", "gauge", el("div"))
        meter.firstChild.style.width = Math.min(100, (100 * state.gauge) / WEB_EXPERIENCE.goals[node.stage]) + "%"
        panel.append(el("div", "xpbox", line(t("xp"), xp), meter))
      }
      if (!playable) panel.append(note(t(main ? "busy" : "inactiveForm")))
      else if (full) {
        if (route.ready) foot.append(action("now", () => go("confirm"), "check"))
        else foot.append(action("review", alternatives, "flag"))
      } else if (following) {
        if (nextTask(route) && nextTask(route).kind !== "care") foot.append(mapAction(route))
        foot.append(button("stop", () => save("stop"), "btn", t("stop")))
      } else {
        const hint = note(t("benefit"))
        hint.classList.add("benefit")
        panel.append(hint)
        foot.append(action("follow", () => (legacy || tracked ? go("switch") : save("follow", route.id)), "flag"))
        if (route.goal === "star" && !route.ready && !state.onRoute)
          foot.append(button("view", move, "btn", token("map", t("view"))))
      }
      if (route.entry?.discovered) {
        const identity = panel.querySelector(".identity")
        const targetButton = button("detail", () => open(route.id), "to-record", ...identity.childNodes, icon("next"))
        targetButton.classList.add("identity")
        targetButton.setAttribute("aria-label", t("detail") + " · " + route.name)
        identity.replaceWith(targetButton)
      }
    } else if (view === "ready" && full) {
      nav(entry.name, xp + " XP")
      if (tracked && nextTask(tracked)) {
        panel.append(el("div", "", heading(t("pending")), summary(tracked, t("goal")), note(help(nextTask(tracked)))))
        if (nextTask(tracked)?.kind !== "care") panel.append(mapAction(tracked))
      }
      panel.append(
        note(t("surplus")),
        el(
          "div",
          "",
          heading(t("now")),
          list(
            ...routes
              .filter((r) => r.ready)
              .sort((a, b) => Number(b.entry?.discovered) - Number(a.entry?.discovered))
              .map((r) => row(r.entry, r.name, t("ready"), () => go("confirm", selected, r.id))),
          ),
        ),
      )
    } else if ((view === "switch" || view === "confirm") && route) {
      const confirm = view === "confirm"
      nav(t("back"), confirm ? xp + " XP" : t("goal"))
      panel.append(heading(t(confirm ? "confirm" : legacy ? "adopt" : "switch")))
      if (tracked && tracked !== route) panel.append(list(summary(tracked, t("current")), summary(route, t("new"))))
      else panel.append(hero(route.entry, route.name, t("new"), goalName(route)))
      panel.append(note(t(confirm ? "permanent" : legacy ? "adoptHint" : "keep")))
      foot.append(
        action(
          confirm ? "evolve" : "change",
          () => save(confirm ? "evolve" : "follow", route.id),
          confirm ? "check" : "flag",
        ),
        button("cancel", back, "btn", t("cancel")),
      )
    } else {
      reset("main", currentNodeId)
      return render(focus)
    }
    block.append(panel)
    if (foot.childElementCount) block.append(foot)
    screen.replaceChildren(block)
    if (focus) block.focus({ preventScroll: true })
  }
  return {
    update(next, selection) {
      if (writing) return
      const { state } = next
      const changed =
        !model ||
        next.saveId !== model.saveId ||
        state.partnerId !== model.state.partnerId ||
        model.currentNodeId !== next.currentNodeId
      const stamp = JSON.stringify([
        next.saveId,
        state.partnerId,
        state.currentNodeId,
        state.webXP?.revision,
        state.teamRevision,
        state.gauge,
        state.onRoute,
        state.pendingEvolution,
        next.discovered,
        state.routeLocked,
        state.bossVictories,
        IntlModule.locale,
      ])
      if (!changed && !selection && stamp === signature) return
      const prev = screen.querySelector(".content")?.scrollTop ?? 0
      const input = screen.querySelector("#search")
      const searching = input === document.activeElement
      const position = input?.selectionStart
      if (selection || changed) {
        const direct =
          selection && selection !== "index" && next.entries.some((e) => e.id === selection && e.discovered)
        const keepProfile = !selection && view !== "index"
        reset(direct || keepProfile ? "main" : "index", direct ? selection : next.currentNodeId, problem && !selection)
      } else if ((view === "switch" || view === "confirm" || view === "ready") && signature !== stamp)
        reset("main", next.currentNodeId)
      model = next
      signature = stamp
      render(false)
      if (!selection && !changed) {
        screen.querySelector(".content").scrollTop = prev
        if (searching) {
          const field = screen.querySelector("#search")
          field?.focus({ preventScroll: true })
          field?.setSelectionRange(position, position)
        }
      }
    },
    dispose() {
      screen.replaceWith(original)
    },
  }
}
