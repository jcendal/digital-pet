import { protectedFromLoss, type TripEffects } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { fullShelter } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import type { TeamSlot } from "@jcendal/digital-pet-core/domain/partner-team.ts"
import type { AdventureArea } from "../../../domain/adventure/area.ts"
import { type choices, reserveUnavailable, type StopReceipt } from "../../../domain/adventure/journey.ts"
import type { JourneyOwner } from "../../../domain/pet/experience-upgrade.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { markAttribute } from "./area-view.ts"
import { action, element, label, nameOf, portrait } from "./route-elements.ts"
import { heart } from "./route-lives.ts"
import { signed, stopName } from "./route-map.ts"

type Choice = ReturnType<typeof choices>[number]
export const choiceButton = (
  { option, odds, price, automatic, bonus }: Choice,
  i: number,
  run: () => void,
  effects: TripEffects,
  area?: AdventureArea,
) => {
  const button = action("choose-" + i, "", run)
  button.classList.add("route-choice")
  const name = stopName(option)
  const title = element("span", name, "route-name")
  if (name.length > 12) title.classList.add("route-long")
  const attribute = area && option.kind === "fight" ? markAttribute(title, option.nodeId) : undefined
  button.append(title)
  if (odds && price) {
    const percent = Math.round(odds.win * 100)
    const chance = element("span", label(automatic ? "autoChance" : "chance"), "route-odds")
    chance.append(element("b", percent + "%"))
    const bar = element("span", "", "route-odds-bar")
    bar.style.setProperty("--chance", percent + "%")
    const xp = element("span", "", "route-price")
    const lifeCost = effects.lives !== undefined && effects.lives > 0
    const loss = lifeCost ? label("lifeCost") : protectedFromLoss(effects) ? label("protected") : signed(-price.loss)
    const cost = element("b", lifeCost ? "−1" : loss, lifeCost || price.loss ? "route-loss" : "")
    if (lifeCost) cost.append(heart(true))
    if (price.loss && lifeCost) {
      const amounts = element("span", "", "route-amounts")
      amounts.append(
        element("b", "+" + price.win, "route-gain"),
        " / ",
        element("b", "−" + price.loss, "route-loss"),
        " XP",
      )
      xp.append(amounts, cost)
    } else xp.append(element("b", signed(price.win), "route-gain"), cost)
    button.append(chance, bar, xp)
    button.setAttribute(
      "aria-label",
      [
        attribute ? name + " · " + attribute : name,
        label("probability") + (automatic ? " (" + label("auto") + ")" : "") + " " + percent + "%",
        label("won") + " " + signed(price.win),
        label("lost") + " " + loss + (lifeCost && price.loss ? " " + signed(-price.loss) : ""),
      ].join(", "),
    )
  } else if (bonus) {
    button.append(element("b", signed(bonus), "route-gain"), element("span", label("bonus")))
  } else if (option.kind === "reward") {
    button.classList.add("route-open")
    title.textContent = label("openChest")
    button.append(element("span", label("contents")))
  } else if (option.kind === "data") {
    button.append(element("b", signed(option.amount), "route-gain"), element("span", label("instant")))
  } else if (option.kind === "shield" && effects.lives !== undefined) {
    button.disabled = fullShelter(option, effects)
    if (button.disabled) button.append(element("span", label("lifeFull")))
    else button.append(element("b", label("lifeGain"), "route-gain"), element("span", label("lifeCap")))
  } else button.append(element("span", label(option.kind === "boost" ? "charge" : "protect")))
  if (!odds) button.setAttribute("aria-label", Array.from(button.children, (child) => child.textContent).join(", "))
  return button
}

export const receipt = (last: StopReceipt, withLives: boolean) => {
  const result = element("div", "", "route-receipt")
  if (last.chestRecruit) {
    result.append(element("span", label("reward")), element("b", nameOf(last.chestRecruit)))
    return result
  }
  if (withLives && (last.shieldUsed || last.option.kind === "shield")) {
    result.append(
      element("span", label(last.shieldUsed ? "lost" : "shield")),
      element("b", label(last.shieldUsed ? "lifeCost" : "lifeGain"), last.shieldUsed ? "route-loss" : "route-gain"),
    )
    return result
  }
  const title = last.shieldUsed
    ? "used"
    : last.outcome === "player"
      ? "won"
      : last.outcome === "opponent"
        ? "lost"
        : last.outcome === "draw"
          ? "draw"
          : last.option.kind
  const effect =
    last.option.kind === "shield"
      ? label("guard")
      : last.option.kind === "boost"
        ? label("multiplier") + " XP"
        : signed(last.applied)
  result.append(
    element("span", label(title)),
    element("b", effect, last.applied < 0 ? "route-loss" : last.applied > 0 ? "route-gain" : ""),
  )
  if (last.star) result.append(element("span", "★ " + label("star")))
  return result
}

export const showRecruit = (
  note: HTMLElement,
  buttons: HTMLElement,
  owner: JourneyOwner,
  nodeId: string,
  last: StopReceipt,
  decline: () => void,
  accept: (slot: TeamSlot) => void,
) => {
  const name = nameOf(nodeId)
  const candidate = element("div", "", "route-candidate")
  candidate.append(portrait(nodeId), element("strong", name))
  const prompt = element("span", label("invite"))
  note.replaceChildren(candidate, prompt)
  if (last.option.kind === "fight") note.prepend(receipt(last, false))
  const choose = () => {
    prompt.textContent = label("chooseSlot")
    const slots = element("div", "", "route-slots")
    const cancel = action("cancel", label("cancel"), () => {
      slots.remove()
      prompt.textContent = label("invite")
      offer()
      buttons.querySelector("button")?.focus({ preventScroll: true })
    })
    for (const slot of ["principal", "reserve"] as const) {
      const target = slot === "principal" ? owner : owner.reserve?.partner
      const unavailable = slot === "reserve" && reserveUnavailable(owner)
      const button = action(slot, "", () => {
        slots.remove()
        prompt.textContent = target
          ? IntlModule.translate("route.replace", { name: nameOf(target.currentNodeId), slot: label(slot) })
          : label("addReserve")
        const back = action("cancel", label("cancel"), choose)
        buttons.replaceChildren(
          back,
          action("confirm", label("confirm"), () => accept(slot), true),
        )
        back.focus({ preventScroll: true })
      })
      button.disabled = unavailable
      const text = element("span", label(slot))
      text.append(element("b", unavailable ? label("busy") : target ? nameOf(target.currentNodeId) : label("empty")))
      button.append(target ? portrait(target.currentNodeId) : element("b", "+"), text)
      slots.append(button)
    }
    buttons.before(slots)
    buttons.replaceChildren(cancel)
    slots.querySelector("button")?.focus({ preventScroll: true })
  }
  const offer = () => {
    buttons.replaceChildren(
      action("decline", label("decline"), decline),
      action("recruit", label("offer"), choose, true),
    )
  }
  offer()
}
