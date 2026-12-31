import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { fusionFor, fusionThreshold } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import {
  canAdoptRoutes,
  evolutionRoutes,
  freshRoutes,
  PYRAMID,
  previousRoutes,
  ROUTE_VERSION,
  regionalBranches,
} from "../../../domain/pet/evolution-routes.ts"
import { fusionBlocked } from "../../../domain/pet/fusion.ts"
import { regionalBadges } from "../../../domain/pet/regional-badges.ts"
import { routeDecision, WEB_EXPERIENCE } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { changeEvolutionRoute, commitFusion } from "../../persistence/progress-store.ts"
import { badgeIcon, badgeName } from "../../presentation/regional-badge.ts"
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

// Display order only. These immediate choices never change the draw or reveal a name.
const highlights = {
  "3-001": ["4-054", "4-135"],
  "3-022": ["4-046"],
  "3-008": ["4-014"],
  "3-029": ["4-060"],
  "3-056": ["4-127"],
  "3-058": ["4-004"],
  "3-063": ["4-047"],
  "3-073": ["4-062"],
}
const priority = (source, id) => {
  const choices = highlights[source] ?? []
  const index = choices.indexOf(id)
  return index < 0 ? choices.length : index
}
const pair = (n, total) => n + " / " + total
const amount = (c) => pair(Math.min(c.count, c.required), c.required)
const goalName = (route) => {
  if (route.conditions.length === 1) {
    const c = route.conditions[0]
    if (c.region) return getRegion(c.region).name
    if (c.kind === "wins") return t("explore")
    if (c.kind === "finales") return t("finales")
  }
  return t(route.goal)
}
const summary = (route, label) =>
  el(
    "div",
    "summary",
    sprite(route.entry),
    el("div", "lead", el("small", "", label), el("b", "", route.name)),
    el("span", "count", route.count || goalName(route)),
  )
const help = (c) =>
  ["badge", "otherWin", "hunt"].includes(c.kind)
    ? t(c.kind + "Hint")
    : c.region
      ? t("winHere")
      : c.kind === "finales"
        ? t(c.count ? "finalHint" : "finalStart")
        : t(c.kind === "wins" ? "winHint" : c.kind + "Hint")
const nextTask = (route) => route.conditions.find((c) => c.count < c.required)
const regionalTask = (c, byId, active) => {
  const boss = c.boss && byId.get(c.boss)
  const zone = c.region && regionTile(c.region, Boolean(c.count))
  const art = c.badge
    ? badgeIcon(c.badge, Boolean(c.count))
    : boss?.discovered
      ? sprite(boss)
      : (zone?.querySelector(".zone") ?? icon("map"))
  const title = c.badge
    ? badgeName(c.badge)
    : c.boss
      ? boss?.discovered
        ? boss.name
        : DIGIMON_CATALOG.byId.get(c.boss)[IntlModule.locale === "en" ? "nameEn" : "nameJp"]
      : c.kind === "otherWin"
        ? t("otherWin")
        : getRegion(c.region).name
  const subtitle = c.badge
    ? getRegion(REGIONAL_EGG_DISCOVERIES.find((family) => family.familyId === c.badge).regionId).name
    : c.boss
      ? t("team")
      : c.kind === "otherWin"
        ? c.region
          ? getRegion(c.region).name
          : t("missing")
        : t("winWith") + " " + active
  return el(
    "div",
    "tile objective",
    el("span", "objective-art", art),
    el("span", "lead", el("b", "entry-name", title), el("small", "", subtitle)),
    c.count
      ? el("span", "ok", icon("check"), el("span", "sr", t("done")))
      : el("span", "unchecked", el("span", "sr", t("missing"))),
  )
}
const tasks = (route, progress, isPartner, byId, name) => {
  const group = el("div")
  const objectives = route.conditions
  if (["regionalWin", "hunt", "badge"].includes(route.goal)) {
    const total = objectives.filter((c) => c.count >= c.required).length
    group.append(heading(t("goals"), isPartner ? pair(total, objectives.length) : ""))
    for (const c of objectives) group.append(regionalTask(c, byId, name))
    if (route.goal === "badge") group.append(note(t("badgeHint")))
    return group
  }
  if (!objectives.length) return note(t(route.goal === "regional" ? "regionalHint" : "naturalHint"))
  if (objectives.length === 1) {
    const c = objectives[0]
    group.append(heading(t(c.kind === "wins" ? "explore" : c.kind), isPartner ? amount(c) : String(c.required)))
    if (c.kind === "star") group.append(regionTile(PYRAMID, c.count > 0))
    else if (c.region) group.append(regionTile(c.region, c.count > 0))
    else if (isPartner && c.kind !== "care") {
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
  const expandedRoutes = new Set()
  let stack = []
  const reset = (k, id, stale = false) => {
    stack = []
    expandedEggs.clear()
    expandedRoutes.clear()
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
      const ok =
        kind === "fuse"
          ? await commitFusion({ ...expected, target: id }, active)
          : await changeEvolutionRoute(expected, { kind, target: id }, active)
      if (!ok) throw new Error("Save changed")
      if ((kind === "evolve" || kind === "fuse" || (kind === "releaseFusion" && state.webXP.xp.completion)) && active())
        navigate("/")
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
    const owner = [state, state.reserve].find((item) => item?.currentNodeId === selected)
    const saved = owner?.webXP?.routes
    const adopt = owner && node && canAdoptRoutes(node, saved)
    const progress = adopt
      ? { ...freshRoutes(), ...saved, version: ROUTE_VERSION }
      : (saved ?? (owner?.webXP ? previousRoutes() : freshRoutes()))
    const legacy = playable && (!pet.routes || adopt)
    const full = playable && Boolean(pet.xp.completion)
    const xp = main && pet ? pair(state.gauge, WEB_EXPERIENCE.goals[node.stage]) : ""
    const recipe = entry?.discovered && pet && fusionFor(selected)
    const other = recipe && byId.get(recipe.other)
    const threshold = recipe && fusionThreshold(WEB_EXPERIENCE.goals[node.stage])
    const canFuse =
      recipe &&
      playable &&
      !model.fusionBusy &&
      !state.onRoute &&
      !state.reserve?.onRoute &&
      !fusionBlocked(pet, state.reserve?.webXP)
    const ready = canFuse && other?.discovered && state.gauge >= threshold
    const badges = regionalBadges(state)
    const decision = full && routeDecision(pet, state.bossVictories ?? [], badges)
    const routes = []
    let unknown = 0
    if (view !== "index" && entry?.discovered && node?.stage) {
      for (const route of evolutionRoutes(node, progress, state.bossVictories, owner?.originEggId, badges)) {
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
    const hasReady = routes.some((r) => r.ready)
    const tracked = routes.find((r) => r.id === progress.target)
    const route = routes.find((r) => r.id === target)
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
          region:
            (view === "ready" ? tracked : route)?.goal === "star"
              ? PYRAMID
              : nextTask(view === "ready" ? tracked : route)?.region,
        },
        location.origin,
      )
    }
    const mapAction = (r) =>
      r.goal === "badge"
        ? button(
            "profile",
            () => navigate("/#profile"),
            "btn",
            badgeIcon(r.conditions[0].badge, false),
            IntlModule.translate("social.profile"),
          )
        : state.onRoute
          ? action("continue", () => navigate("/"), "next")
          : action(r.goal === "star" ? "view" : "map", move, "map")
    const medal = (r) => {
      const branch = r.goal === "regional" && regionalBranches.find((b) => b.from === selected && b.to === r.id)
      if (!branch) return null
      const earned = badges.has(branch.origin)
      const mark = el("span", "token", badgeIcon(branch.origin, earned))
      const label =
        badgeName(branch.origin) + " · " + IntlModule.translate(earned ? "breeding.earned" : "breeding.locked")
      mark.title = label
      mark.append(el("span", "sr", label))
      return mark
    }
    const alternatives = () => (decision ? navigate("/") : go("ready"))
    const meter = (value) => {
      const bar = el("div", "gauge", el("div"))
      bar.firstChild.style.width = Math.min(100, (100 * value) / WEB_EXPERIENCE.goals[node.stage]) + "%"
      return bar
    }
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
        if (recipe)
          panel.append(
            button(
              "fusion",
              () => go("fusion"),
              "link fusion-link",
              token("fusion", t("fusion")),
              el(
                "span",
                "token",
                ready ? token("check", t("ready")) : progress.fusion ? t("reserved") : "80% XP",
                icon("next"),
              ),
            ),
          )
        if (!node.stage) panel.append(note(t("hatch")), hatchlings(node, state, expandedEggs))
        if (full && !progress.fusion)
          panel.append(hasReady ? action("review", alternatives, "flag") : note(t("pending")))
        if (main && state.routeLocked && routes.length) panel.append(note(t("busy")))
        if (legacy && routes.length) panel.append(note(t(full ? "legacyFull" : "legacy")))
        if (routes.length) {
          const ordered = routes.toSorted(
            (a, b) =>
              Number(b === tracked) - Number(a === tracked) ||
              Number(b.goal === "regional") - Number(a.goal === "regional") ||
              Number(a.goal === "natural") - Number(b.goal === "natural") ||
              priority(selected, a.id) - priority(selected, b.id) ||
              Number(b.entry?.discovered) - Number(a.entry?.discovered),
          )
          const items = ordered.map((r) =>
            row(r.entry, r.name, goalName(r), () => go("detail", selected, r.id), medal(r) ?? r.count, r === tracked),
          )
          const section = el(
            "div",
            "",
            heading(t("routes"), String(routes.length).padStart(2, "0")),
            list(...items.slice(0, 4)),
          )
          if (items.length > 4) {
            const summary = el("summary", "", t("other") + " · " + (items.length - 4))
            const rest = el("details", "more-routes", summary, list(...items.slice(4)))
            rest.open = expandedRoutes.has(entry.id)
            rest.ontoggle = () => {
              if (!rest.isConnected) return
              if (rest.open) expandedRoutes.add(entry.id)
              else expandedRoutes.delete(entry.id)
            }
            section.append(rest)
          }
          panel.append(section)
        }
        panel.append(link("history", () => go("history")))
      }
    } else if (recipe && (view === "fusion" || view === "fuseConfirm")) {
      const confirm = view === "fuseConfirm"
      const result = byId.get(recipe.result)
      nav(t("back"), t("fusion"))
      const parent = (form, caption) =>
        el(
          "div",
          "fusion-parent",
          el("small", "", caption),
          sprite(form),
          el("b", "", form?.discovered ? form.name : "???"),
        )
      panel.append(
        el("div", "fusion-pair", parent(entry, t("primary")), el("b", "", "+"), parent(other, "Dex")),
        el(
          "div",
          "fusion-result",
          icon("fusion"),
          result?.discovered ? sprite(result) : null,
          result?.discovered ? result.name : "???",
        ),
      )
      if (confirm && ready) {
        panel.append(heading(t("fusionQuestion")), note(t("fusionImpact")))
        if (tracked) panel.append(note(t("fusionRoute")))
        foot.append(
          action("confirmFusion", () => save("fuse", recipe.result), "check"),
          button("cancel", back, "btn", t("cancel")),
        )
      } else {
        const meter = el("div", "gauge fusion-meter", el("div"))
        meter.firstChild.style.width =
          (main ? Math.min(100, (100 * state.gauge) / WEB_EXPERIENCE.goals[node.stage]) : 0) + "%"
        panel.append(
          el(
            "div",
            "xpbox",
            line(t("xp"), main ? xp : "—"),
            meter,
            line("80% XP", main && state.gauge >= threshold ? token("check", threshold + " XP") : threshold + " XP"),
          ),
          line(t("dexPartner"), other?.discovered ? token("check", t("ready")) : token("lock", t("missing"))),
        )
        if (!other?.discovered) panel.append(note(t("fusionDex")))
        if (!canFuse) panel.append(note(t(main ? "fusionBusy" : "fusionPrimary")))
        if (ready) foot.append(action("fuse", () => go("fuseConfirm"), "fusion"))
        if (progress.fusion && playable && !model.fusionBusy) {
          panel.append(note(t(full ? "releaseHint" : "reserveHint")))
          foot.append(button("releaseFusion", () => save("releaseFusion"), "btn", t("releaseFusion")))
        } else if (
          playable &&
          !model.fusionBusy &&
          other?.discovered &&
          !full &&
          !tracked &&
          (!ready || state.onRoute || state.reserve?.onRoute)
        ) {
          panel.append(note(t("reserveHint")))
          foot.append(action("reserveFusion", () => save("reserveFusion"), "flag"))
        }
      }
    } else if (view === "history") {
      nav(t("back"), t("history"))
      showProfile()
      panel.append(
        line(text("dexClient.generations"), String(entry.generations)),
        line(
          text("dexClient.firstRegistered"),
          entry.firstSeen ? new Date(entry.firstSeen).toLocaleDateString(IntlModule.locale) : "—",
        ),
      )
      const joined = [state, state.reserve, ...(state.retiredPartners ?? [])]
        .flatMap((p) => p?.events ?? [])
        .find((e) => e.currentNodeId === entry.id && e.fusionPartner)
      if (joined) {
        const partner = byId.get(joined.fusionPartner)
        panel.append(line(t("fusion"), partner?.discovered ? partner.name : "???"))
      }
      const sources = new Set(
        DIGIMON_CATALOG.nodes
          .filter((parent) =>
            parent.stage
              ? evolutionRoutes(parent).some((r) => r.id === entry.id)
              : entry.previousIds.includes(parent.id),
          )
          .map((parent) => parent.id),
      )
      for (const branch of regionalBranches) if (branch.to === entry.id) sources.add(branch.from)
      const ids = [...sources]
      if (ids.length)
        panel.append(
          el(
            "div",
            "",
            heading(text("dexClient.evolvesFrom"), String(ids.length)),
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
      if (entry.url)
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
          route.goal === "regional" ? el("span", "token", medal(route), caption) : caption,
        ),
        tasks(route, progress, main, byId, entry.name),
      )
      if (xp) {
        panel.append(el("div", "xpbox", line(t("xp"), xp), meter(state.gauge)))
      }
      if (!playable) panel.append(note(t(main ? "busy" : "inactiveForm")))
      else if (progress.fusion) foot.append(action("fusion", () => go("fusion"), "fusion"))
      else if (full && hasReady) {
        if (route.ready && !decision) foot.append(action("now", () => go("confirm"), "check"))
        else foot.append(action("review", alternatives, "flag"))
      } else if (following) {
        if (nextTask(route) && nextTask(route).kind !== "care") foot.append(mapAction(route))
        foot.append(button("stop", () => save("stop"), "btn", t("stop")))
      } else {
        const hint = note(
          t(
            route.goal === "hunt" && !route.conditions[1].count
              ? "huntTrack"
              : route.goal === "badge" && !route.ready
                ? "badgeTrack"
                : "benefit",
          ),
        )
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
      if (!decision && tracked && nextTask(tracked)) {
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
      panel.append(note(t(confirm ? "permanent" : legacy && !saved ? "adoptHint" : "keep")))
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
        next.fusionBusy,
        state.reserve?.onRoute,
        state.reserve?.webXP?.revision,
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
      } else if (
        (view === "switch" || view === "confirm" || view === "fuseConfirm" || view === "ready") &&
        signature !== stamp
      )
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
