import { escapeHtml } from "@jcendal/digital-pet-webviews/shared/escape-html.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { battleDialogMarkup, battleMarkup } from "./battle-markup.ts"

const text = (key: string) => escapeHtml(IntlModule.translate(`social.${key}`))
const label = (key: string) => `data-i18n="web:social.${key}"`
const button = (id: string, key: string, cls = "") =>
  `<button id="${id}" type="button" class="${cls}" ${label(key)}>${text(key)}</button>`
export const socialMarkup = (): string => `<section id="social-view" class="device social-device" hidden>
  <header class="masthead"><p class="brand">DIGITAL MONSTER</p><h1 id="social-page-name" ${label("title")}>${text("title")}</h1></header>
  <div class="screen social-screen"><div id="social-tabs" class="dex-tabs" role="tablist" aria-label="${text("title")}" data-i18n-aria-label="web:social.title">${["arena", "friends", "activity"].map((key, i) => `<button id="social-tab-${key}" type="button" role="tab" data-social-tab="${key}" aria-controls="social-${key}" aria-selected="${i === 0}"><span ${label(key)}>${text(key)}</span>${key === "activity" ? ' <span id="social-count">0</span>' : ""}</button>`).join("")}</div>
  <div class="social-scroll"><p id="social-status" class="social-hint" role="status" aria-live="polite"></p>
  <section id="social-arena" role="tabpanel" aria-labelledby="social-tab-arena"><div class="social-heading"><h2 id="social-arena-title" ${label("yourCompanion")}>${text("yourCompanion")}</h2><span id="social-arena-status" class="social-eyebrow" role="status"></span></div><div class="social-hero"><div id="social-current"></div>${button("social-choose-team", "chooseTeam", "social-small-button")}</div><div id="social-arena-friends"></div>${battleMarkup}</section>
  <section id="social-friends" role="tabpanel" aria-labelledby="social-tab-friends" hidden><div class="social-heading"><h2><span ${label("friends")}>${text("friends")}</span> <span id="social-friend-count">00</span></h2><button id="social-add" type="button" aria-haspopup="dialog" aria-controls="friend-dialog" class="social-small-button primary-action">+ <span ${label("add")}>${text("add")}</span></button></div><div id="social-friend-list"></div><div class="social-friends-help"><p id="social-no-friends" class="social-hint" ${label("noFriends")}>${text("noFriends")}</p></div></section>
  <section id="social-activity" role="tabpanel" aria-labelledby="social-tab-activity" hidden><div id="social-inbox"></div><h2 id="social-log-heading" class="social-log-heading" ${label("movements")}>${text("movements")}</h2><div id="social-log"></div></section>
  <section id="social-profile" aria-labelledby="social-profile-heading" hidden><div class="social-heading"><h2 id="social-profile-heading" ${label("yourProfile")}>${text("yourProfile")}</h2><span class="social-eyebrow" ${label("player")}>${text("player")}</span></div><div id="social-profile-companion" class="social-profile-hero"></div><div id="regional-badges"></div><form id="social-alias-form"><label for="social-alias" ${label("alias")}>${text("alias")}</label><input id="social-alias" autocomplete="nickname" minlength="3" maxlength="16" pattern="[a-zA-Z0-9]{3,16}" required><p class="social-hint" ${label("aliasHint")}>${text("aliasHint")}</p><p class="social-hint" ${label("aliasRule")}>${text("aliasRule")}</p><button type="submit" class="primary-action" ${label("saveAlias")}>${text("saveAlias")}</button></form><button id="profile-friends" type="button" class="social-text-action"><span ${label("viewFriends")}>${text("viewFriends")}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 7h10M9 3l4 5-4 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></section>
  <p id="social-network-status" class="social-hint" role="status" hidden></p></div></div><footer class="footer"><span>VPET · <span id="social-footer-label" ${label("connectionFooter")}>${text("connectionFooter")}</span></span><span class="case-dots" aria-hidden="true">▪▪▪</span></footer>
</section>
${battleDialogMarkup}
<dialog id="friend-dialog" class="web-dialog" aria-labelledby="friend-title">
  <header class="dialog-head"><h2 id="friend-title" ${label("addFriend")}>${text("addFriend")}</h2><form method="dialog"><button class="dialog-close" data-i18n-aria-label="web:social.close" aria-label="${text("close")}">✕</button></form></header>
  <div class="dialog-body">
    <div class="friend-share">
      <span class="social-eyebrow"><span id="social-own-alias"></span> · <span ${label("yourCode")}>${text("yourCode")}</span></span>
      <output class="social-own-code"></output>
      <div class="friend-actions">${button("friends-copy-code", "copyCode")}${button("friends-copy-invite", "copyLink")}</div>
      <p id="friend-copy-status" class="social-hint" role="status"></p>
    </div>
    <form id="social-add-form">
      <label for="social-target" ${label("friendCode")}>${text("friendCode")}</label>
      <input id="social-target" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="1024" placeholder="XXXX-XXXX-XXXX-XXXX" required aria-describedby="social-add-status">
      <button id="social-connect" type="submit" class="primary-action" ${label("search")}>${text("search")}</button>
      <p id="social-add-status" class="social-hint" role="status"></p>
    </form>
  </div>
</dialog>
<dialog id="social-dialog" class="web-dialog" aria-labelledby="social-dialog-title"><header class="dialog-head"><div><p id="social-dialog-context" class="social-eyebrow" hidden></p><h2 id="social-dialog-title"></h2></div><form method="dialog"><button class="dialog-close" data-i18n-aria-label="web:social.close" aria-label="${text("close")}">✕</button></form></header><div id="social-dialog-body" class="dialog-body"></div><p id="social-dialog-status" class="social-hint" role="status"></p></dialog>
<dialog id="social-playback" class="web-dialog" aria-labelledby="social-playback-title"><div class="dialog-body"><h2 id="social-playback-title"></h2><div id="social-exchange-scene"></div><p id="social-exchange-status" role="status"></p><div class="social-exchange-actions"><div id="social-exchange-result" hidden>${button("social-exchange-done", "done", "primary-action")}${button("social-exchange-history", "history")}</div></div></div></dialog>`
