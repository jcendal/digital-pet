import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { getStageKey } from "@jcendal/digital-pet-core/data/stages.ts"
import { IntlModule as CoreIntl } from "@jcendal/digital-pet-core/i18n"
import { companionPortrait } from "@jcendal/digital-pet-webviews/shared/companion-portrait.ts"
import { escapeHtml } from "@jcendal/digital-pet-webviews/shared/escape-html.ts"
import { IntlModule } from "../../../shared/i18n.ts"

const t = (key: string) => IntlModule.translate("social." + key)
export const name = (id: string | null) => escapeHtml(DIGIMON_CATALOG.byId.get(id ?? "")?.nameEn ?? t("player"))
export const stage = (id: string | null) => {
  const node = DIGIMON_CATALOG.byId.get(id ?? "")
  return node ? escapeHtml(CoreIntl.translate(`stages.${getStageKey(node.stage)}`)) : ""
}
export const companionCard = (nodeId: string | null, label: string) =>
  `<div class="social-companion-card"><span class="social-eyebrow">${escapeHtml(label)}</span>${companionPortrait(nodeId)}<h3>${name(nodeId)}</h3><span class="social-eyebrow">${stage(nodeId)}</span></div>`
export const matchup = (local: string | null, remote: string | null, trade = false) =>
  `<div class="social-matchup">${companionCard(local, t(trade ? "yourOffer" : "yourCompanion"))}<span class="social-matchup-direction" aria-hidden="true">${trade ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 5h12l-3-3m5 9H3l3 3"/></svg>' : "VS"}</span>${companionCard(remote, t(trade ? "theirOffer" : "theirCompanion"))}</div>`
