import { protectedFromLoss, type TripEffects } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { fullShelter } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import type { choices, StopReceipt } from "../../../domain/adventure/journey.ts"
import { heart } from "./route-lives.ts"
import { action, element, label, signed, stopName } from "./route-map.ts"

type Choice = ReturnType<typeof choices>[number]
export const choiceButton = (
  { option, odds, price, automatic }: Choice,
  i: number,
  run: () => void,
  effects: TripEffects,
) => {
  const button = action("choose-" + i, "", run)
  button.classList.add("route-choice")
  const name = stopName(option)
  const title = element("span", name, "route-name")
  if (name.length > 12) title.classList.add("route-long")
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
    xp.append(element("b", signed(price.win), "route-gain"), cost)
    button.append(chance, bar, xp)
    button.setAttribute(
      "aria-label",
      [
        stopName(option),
        label("probability") + (automatic ? " (" + label("auto") + ")" : "") + " " + percent + "%",
        label("won") + " " + signed(price.win),
        label("lost") + " " + loss,
      ].join(", "),
    )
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
