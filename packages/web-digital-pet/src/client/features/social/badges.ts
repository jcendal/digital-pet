import { regionalBranches } from "../../../domain/pet/evolution-routes.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { regionalBadges } from "../../../domain/pet/regional-badges.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { badgeIcon, badgeName } from "../../presentation/regional-badge.ts"

export const renderBadges = (album: HTMLElement, pet: LocalPetState) => {
  const earned = regionalBadges(pet)
  const key = [IntlModule.locale, ...earned].join("/")
  if (album.dataset.collection === key) return
  const header = document.createElement("div")
  header.className = "social-heading"
  const heading = document.createElement("h3")
  heading.textContent = IntlModule.translate("breeding.title")
  const count = document.createElement("span")
  count.className = "social-eyebrow"
  count.textContent = `${earned.size} / ${regionalBranches.length}`
  header.append(heading, count)
  const list = document.createElement("ul")
  for (const { origin } of regionalBranches) {
    const item = document.createElement("li")
    const unlocked = earned.has(origin)
    const status = IntlModule.translate(unlocked ? "breeding.earned" : "breeding.locked")
    item.setAttribute("aria-label", badgeName(origin) + " · " + status)
    item.classList.toggle("earned", unlocked)
    item.append(badgeIcon(origin, unlocked), badgeName(origin))
    list.append(item)
  }
  const hint = document.createElement("p")
  hint.className = "social-hint"
  hint.textContent = IntlModule.translate("breeding.hint")
  album.replaceChildren(header, list, hint)
  album.dataset.collection = key
}
