import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { evolutionRoutes, PYRAMID } from "../../../domain/pet/evolution-routes.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { regionalBadges } from "../../../domain/pet/regional-badges.ts"
import { formOf, routeDecision } from "../../../domain/pet/web-experience.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { changeEvolutionRoute } from "../../persistence/progress-store.ts"
import { badgeIcon, badgeName } from "../../presentation/regional-badge.ts"
import { symbol } from "../../presentation/symbol.ts"
import { trackedRoute } from "./companion.ts"
import { action, element, portrait } from "./route-elements.ts"
import "./evolution-choice.css"

const t = (key: string) => IntlModule.translate("guide." + key)
type Intent = "retryRoute" | "drawRoute"

export const evolutionChoice = (state: LocalPetState, saveId: string) => {
  const pet = state.webXP
  if (!pet?.routes?.target || !pet.xp.completion) return
  const badges = regionalBadges(state)
  const stars = state.bossVictories ?? []
  const decision = routeDecision(pet, stars, badges)
  if (!decision || decision.ready) return
  const { seen, caption } = trackedRoute(
    state,
    evolutionRoutes(formOf(pet), pet.routes, stars, pet.originEggId, badges),
    decision.target,
  )
  const { partnerId, currentNodeId, revision } = pet
  return {
    ...decision,
    seen,
    onRoute: state.onRoute,
    expected: { partnerId, currentNodeId, revision, teamRevision: state.teamRevision ?? 0, saveId },
    caption,
    gauge: pet.xp.gauge,
  }
}

type Choice = NonNullable<ReturnType<typeof evolutionChoice>>
const objective = (c: Choice["missing"][number], seen: Choice["seen"]) => {
  const row = element("div", "", "evo-objective")
  let title = t(c.kind === "wins" ? (c.region ? "regionalWin" : "explore") : c.kind)
  let detail = c.count + " / " + c.required
  if (c.badge) {
    row.append(badgeIcon(c.badge, false))
    detail = badgeName(c.badge)
  } else if (c.boss) {
    const boss = DIGIMON_CATALOG.byId.get(c.boss)
    if (seen(c.boss)) row.append(portrait(c.boss))
    else row.append(element("span", "★", "evo-star"))
    title = t("defeat")
    detail = boss?.[IntlModule.locale === "en" ? "nameEn" : "nameJp"] ?? detail
  } else if (c.region || c.kind === "star") {
    detail = getRegion(c.region ?? PYRAMID).name
  }
  const task = element("div")
  task.append(element("small", title), element("b", detail))
  row.append(task)
  return row
}

export const renderChoice = (
  parent: Element,
  choice: Choice,
  active: () => boolean,
  changed: (intent?: Intent) => void,
) => {
  const key = JSON.stringify([choice.expected, choice.target, choice.missing, IntlModule.locale])
  const existing = parent.querySelector<HTMLElement>(".evolution-choice")
  if (existing?.dataset.key === key) return
  existing?.remove()
  const root = element("section", "", "evolution-choice")
  root.dataset.key = key
  root.setAttribute("aria-label", t("pending"))
  const title = element("div", "", "evo-heading")
  const body = element("div", "", "evo-summary")
  const buttons = element("div", "", "evo-options")
  body.setAttribute("aria-live", "polite")
  root.append(title, body, buttons)
  parent.append(root)
  const valid = () => root.isConnected && active()
  let saving = false
  const commit = async (kind: Intent) => {
    if (saving || !valid()) return
    saving = true
    for (const button of Array.from(buttons.querySelectorAll("button"))) button.disabled = true
    const saved = await changeEvolutionRoute(choice.expected, { kind, target: choice.target }, valid).catch(() => false)
    if (saved) changed(kind)
    else if (root.isConnected) {
      saving = false
      body.replaceChildren(element("span", t("stale")))
      buttons.replaceChildren(
        action("back", t("back"), () => {
          show()
          changed()
        }),
      )
    }
  }
  const show = (intent?: Intent) => {
    const keyboard = buttons.contains(document.activeElement) && buttons.matches(":has(:focus-visible)")
    const keep = intent === "retryRoute"
    const heading = element("b", t(intent ? (keep ? "keepQuestion" : "leaveQuestion") : "pending"))
    heading.prepend(symbol("flag"))
    title.replaceChildren(
      heading,
      element("small", choice.onRoute ? choice.caption : choice.gauge + " / " + choice.gauge + " XP"),
    )
    body.replaceChildren()
    if (!intent) {
      for (const condition of choice.missing) body.append(objective(condition, choice.seen))
      const maintain = action("maintain", t("maintain"), () => show("retryRoute"), true)
      maintain.append(element("small", "−" + choice.cost + " XP"))
      const evolve = action("evolve", t("digivolve"), () => show("drawRoute"))
      evolve.append(element("small", t("random")))
      buttons.replaceChildren(maintain, evolve)
    } else {
      if (keep) {
        const values = element("div", "", "evo-values")
        values.append(
          element("span", choice.gauge + " XP"),
          element("span", "→"),
          element("span", choice.after + " XP"),
        )
        const meter = element("meter")
        meter.max = choice.gauge
        meter.value = choice.after
        meter.setAttribute("aria-label", t("maintain"))
        body.append(values, meter)
      } else body.append(element("span", t("drawHint")))
      buttons.replaceChildren(
        action(
          intent,
          keep ? t("spend").replace("{xp}", String(choice.cost)) : t("digivolve"),
          () => void commit(intent),
          true,
        ),
        action("back", t("back"), () => show()),
      )
    }
    if (keyboard) buttons.querySelectorAll("button")[intent ? 1 : 0]?.focus({ preventScroll: true })
  }
  show()
}

export const renderHomeDecision = (choice: Choice | undefined, active: () => boolean, changed: () => void) => {
  const parent = document.querySelector("#content")
  if (!parent) return
  if (!choice) parent.querySelector(".evolution-choice")?.remove()
  else renderChoice(parent, choice, active, changed)
}
