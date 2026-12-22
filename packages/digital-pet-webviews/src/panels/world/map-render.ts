import { getLocation, getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { LOCATIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import { WORLD_MAP_PLACES, WORLD_MAP_SIZE } from "@jcendal/digital-pet-fields/data/world-map.ts"
import { IntlModule } from "../../i18n.ts"
import { escapeHtml } from "../../shared/escape-html.ts"
import { difficultyIcon, difficultySymbols } from "./difficulty-icon.ts"
import mapClient from "./map-client.browser.js" with { type: "text" }

import { starIcon, worldRegionsMarkup } from "./world-render.ts"

// Align the pin with the path below each landmark. Coordinates are in atlas pixels.
const PIN_OFFSET_Y = 2
const pin = `<span class="map-pin" aria-hidden="true"><svg viewBox="-2 -2 12 12"><path class="map-pin-brackets" fill="currentColor" d="M-2 1v-3h3v1h-2v2zM7-2h3v3H9v-2H7zM10 7v3H7V9h2V7zM1 10h-3V7h1v2h2z"/><path fill="currentColor" d="M3 0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0V3h1V2h1V1h1z"/><path fill="var(--lcd)" d="M3 2h2v1h1v2H5v1H3V5H2V3h1z"/></svg></span>`
const arrow = `<svg viewBox="0 0 12 16" aria-hidden="true"><path fill="currentColor" d="M8 1h3v3H8v3H5v2h3v3h3v3H8v-2H5v-2H2V5h3V3h3Z"/></svg>`

export const worldMapScript = mapClient

export const worldMapMarkup = (
  atlasUri: string,
  sceneUrl = (locationId: string) => `/regions/${locationId}/scene.svg`,
  photos: readonly string[] = [],
): string => {
  const copy = (key: string) => escapeHtml(IntlModule.translate(key))
  return `<main id="world-map-view" class="device map-device" hidden>
    ${difficultySymbols}
    <header class="masthead"><p class="brand" data-i18n="webviews:panelRender.digitalMonster">${copy("panelRender.digitalMonster")}</p><h1 data-i18n="webviews:map.title">${copy("map.title")}</h1></header>
    <section class="screen" aria-label="${copy("worldRender.theDigitalWorld")}" data-i18n-aria-label="webviews:worldRender.theDigitalWorld">
      <div class="map-tabs" role="tablist" aria-label="${copy("worldRender.theDigitalWorld")}" data-i18n-aria-label="webviews:worldRender.theDigitalWorld">
        <button id="map-atlas-tab" type="button" role="tab" aria-selected="true" aria-controls="map-atlas-panel" data-i18n="webviews:map.title">${copy("map.title")}</button>
        <button id="map-regions-tab" type="button" role="tab" aria-selected="false" aria-controls="world-regions" tabindex="-1" data-i18n="webviews:worldRender.regions">${copy("worldRender.regions")}</button>
      </div>
      <section id="map-atlas-panel" class="map-atlas-panel" role="tabpanel" aria-labelledby="map-atlas-tab" tabindex="0">
      <header class="map-heading">
        <span id="map-world-label" data-i18n="webviews:map.world">${copy("map.world")}</span>
        <span id="map-progress-label" hidden data-i18n="webviews:map.clearedZones">${copy("map.clearedZones")}</span>
        <button id="map-progress" type="button" aria-pressed="false" aria-label="${copy("map.toggleProgress")}" data-i18n-aria-label="webviews:map.toggleProgress" aria-describedby="map-count">${starIcon}<span id="map-count"></span></button>
      </header>
      <div class="map-viewport"><div class="world-atlas" role="group" aria-label="${copy("map.destinations")}" data-i18n-aria-label="webviews:map.destinations">
        <img class="map-landscape" src="${escapeHtml(atlasUri)}" alt="" width="160" height="176" draggable="false">
        ${WORLD_MAP_PLACES.map((point) => {
          const place = getLocation(point.locationId)
          const level = getRegion(place.regionId).difficulty
          return `<button class="map-place" type="button" data-level="${level}" data-level-name="${copy(`world.difficulty.${level}`)}" data-map-zone="${place.id}" data-region-id="${place.regionId}" style="left:${(point.x / WORLD_MAP_SIZE.width) * 100}%;top:${((point.y + PIN_OFFSET_Y) / WORLD_MAP_SIZE.height) * 100}%" aria-label="${escapeHtml(place.name)}" aria-pressed="false" aria-haspopup="dialog" aria-controls="map-location-picker" disabled>${pin}<span class="map-boss-star" hidden role="img" aria-label="${copy("world.bossDefeated")}" data-i18n-aria-label="webviews:world.bossDefeated">${starIcon}</span></button>`
        }).join("")}
        <span id="map-traveler" aria-hidden="true" hidden><svg viewBox="0 0 12 18"><g class="map-traveler-body"><path fill="var(--ink)" d="M3 0h6v1h2v5h-1v2H9v1h2v3h1v3h-2v-2H9v3H3v-3H2v2H0v-3h1V9h2V8H2V6H1V2h2z"/><path fill="var(--lcd)" d="M3 4h6v3H3z"/><path fill="var(--lcd-edge)" d="M3 1h6v2H3zm1 9h4v4H4z"/><path fill="var(--ink)" d="M3 16h2v2H2v-1h1zm4 0h2v1h1v1H7z"/></g></svg></span>
      </div>
      </div>
      <p id="map-status" role="status" aria-live="polite"></p>
      <div class="map-controls">
        <button id="map-prev" type="button" aria-label="${copy("map.previous")}" data-i18n-aria-label="webviews:map.previous" disabled>${arrow}</button>
        <div class="map-selection" aria-live="polite" aria-atomic="true">
          <h2 id="map-location-name"></h2>
          <div class="map-tags"><span id="map-current-level" class="map-level">${difficultyIcon()}<span></span></span><span id="map-cleared" hidden>${starIcon}<span data-i18n="webviews:map.cleared">${copy("map.cleared")}</span></span></div>
        </div>
        <button id="map-next" type="button" aria-label="${copy("map.next")}" data-i18n-aria-label="webviews:map.next" disabled>${arrow}</button>
        <button id="map-choose" type="button" aria-haspopup="dialog" aria-controls="map-location-picker" data-i18n="webviews:map.chooseDestination" disabled>${copy("map.chooseDestination")}</button>
      </div>
      <dialog id="map-location-picker" class="map-location-picker" aria-labelledby="map-picker-name">
        <h2 id="map-picker-name"></h2>
        <div class="map-picker-info">
          <span id="map-picker-level" class="map-level">${difficultyIcon()}<span></span></span>
          <span class="map-risk" id="map-picker-risk" data-i18n="webviews:map.risk" hidden>${copy("map.risk")}</span>
          <span id="map-picker-cleared" hidden>${starIcon}<span data-i18n="webviews:map.cleared">${copy("map.cleared")}</span></span>
        </div>
        <p id="map-picker-title" data-i18n="webviews:map.chooseLocation">${copy("map.chooseLocation")}</p>
        ${LOCATIONS.map((place) => `<button type="button" class="map-location-option" data-map-location="${place.id}" data-region-id="${place.regionId}" data-name="${escapeHtml(place.name)}" aria-pressed="false" hidden><img class="map-option-preview" src="${escapeHtml(sceneUrl(place.id))}" alt="" width="32" height="32" draggable="false"><span class="map-option-name">${escapeHtml(place.name)}</span><svg class="map-option-direction" viewBox="0 0 8 12" aria-hidden="true"><path fill="currentColor" d="M0 0h2v2h2v2h2v2H4v2H2v2H0V8h2V6h2V4H2V2H0z"/></svg><svg class="map-option-current" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M10 1h2v3h-2v2H8v2H6v2H4V8H2V6H0V3h2v2h2v2h2V5h2V3h2z"/></svg></button>`).join("")}
        <button id="map-picker-close" type="button" aria-label="${copy("map.closeLocations")}" data-i18n-aria-label="webviews:map.closeLocations" data-i18n="webviews:team.close">${copy("team.close")}</button>
      </dialog>
      </section>
      ${worldRegionsMarkup(photos)}
    </section>
    <footer class="footer"><span data-i18n="webviews:panelRender.vpetDataArchive">${copy("panelRender.vpetDataArchive")}</span><span class="case-dots" aria-hidden="true">▪▪▪</span></footer>
  </main>
  <dialog class="web-dialog map-warning" id="map-warning" aria-labelledby="map-warning-title" aria-describedby="map-warning-message">
    <header class="dialog-head"><div><p class="dialog-eyebrow map-risk" data-i18n="webviews:map.risk">${copy("map.risk")}</p><h2 id="map-warning-title"></h2></div></header>
    <div class="dialog-body">
      <p id="map-warning-message"></p>
      <form method="dialog"><button value="cancel" autofocus data-i18n="webviews:map.cancel">${copy("map.cancel")}</button><button class="primary-action" value="travel" data-i18n="webviews:map.travel">${copy("map.travel")}</button></form>
    </div>
  </dialog>`
}
