import { escapeHtml } from "@jcendal/digital-pet-webviews/shared/escape-html.ts"
import { IntlModule } from "../../shared/i18n.ts"

const copy = (key: string) => `<span data-i18n="web:${key}">${escapeHtml(IntlModule.translate(key))}</span>`

export const battleMarkup = /* html */ `
<details id="social-code-battle">
  <summary data-i18n="web:social.codeBattle">${escapeHtml(IntlModule.translate("social.codeBattle"))}</summary>
  <div id="battle-code-controls" class="battle-details-body" hidden>
    <div class="battle-code-option">
      <label for="battle-own-code">${copy("battleUi.share")}</label>
      <div class="battle-code-control"><output id="battle-own-code" aria-live="polite"></output><button id="battle-copy" type="button" disabled>${copy("battleMarkup.copy")}</button></div>
    </div>
    <div class="battle-code-option">
      <label for="battle-target">${copy("battleUi.join")}</label>
      <div class="battle-code-control"><input id="battle-target" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" placeholder="000000"><button id="battle-request" class="primary-action" type="button" disabled>${copy("battleMarkup.challenge")}</button></div>
    </div>
    <p id="battle-status" class="connection-status" role="status" aria-live="polite"></p>
  </div>
  <div id="battle-code-login" class="battle-code-login" hidden>
    <p><span id="battle-login-message" data-i18n="web:battleUi.signIn">${escapeHtml(IntlModule.translate("battleUi.signIn"))}</span></p>
    <button id="battle-login" type="button"><span id="battle-login-label" data-i18n="web:battleUi.connect">${escapeHtml(IntlModule.translate("battleUi.connect"))}</span></button>
  </div>
</details>
<details id="social-battle-rules">
  <summary data-i18n="web:social.battleRules">${escapeHtml(IntlModule.translate("social.battleRules"))}</summary>
  <div class="battle-details-body battle-rules">
    <section><h3>${copy("battleUi.requirements")}</h3><ul><li>${copy("battleUi.keepOpen")}</li><li>${copy("battleUi.hatched")}</li><li>${copy("battleUi.orders")}</li></ul></section>
    <section><h3>${copy("battleUi.victory")}</h3><p>${copy("route.social")}</p></section>
    <ul class="battle-rule-notes"><li>${copy("battleUi.draw")}</li><li>${copy("route.trial")}</li></ul>
  </div>
</details>`

export const battleDialogMarkup = /* html */ `
<dialog id="battle-dialog" class="web-dialog" aria-labelledby="battle-title">
  <header class="dialog-head"><h2 id="battle-title"></h2><form method="dialog"><button class="dialog-close" data-i18n-aria-label="web:battleMarkup.closeBattle" aria-label="${escapeHtml(IntlModule.translate("battleMarkup.closeBattle"))}">✕</button></form></header>
  <div class="dialog-body">
    <div id="battle-matchup"></div>
    <div class="battle-wait"><p id="battle-progress" role="status" hidden></p><p id="battle-incoming-text" hidden></p><span role="timer" id="battle-time" hidden></span></div>
    <div id="battle-incoming" hidden><div class="dialog-actions">
      <button id="battle-accept" class="primary-action" type="button">${copy("social.accept")}</button>
      <button id="battle-decline" type="button">${copy("social.decline")}</button>
    </div></div>
    <button id="battle-cancel" type="button">${copy("social.cancel")}</button>
  </div>
</dialog>`
