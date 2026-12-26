import {
  advanceLandscape,
  LANDSCAPE_MOTION_KEY,
  landscapeDirection,
  landscapeMotionEnabled,
  type SceneMotion,
} from "../../../shared/scene-motion.ts"
import { webAsset } from "../../platform/assets.ts"

export const initPartnerScenery = (stepDuration: number) => {
  const arena = document.querySelector<HTMLElement>(".arena")!
  const artwork = document.querySelector<SVGSVGElement>("#artwork")!
  const pet = document.getElementById("pet-partner")!
  let step: Animation[] = []
  const stopStep = () => {
    for (const animation of step) animation.cancel()
    step = []
  }
  const scenery = document.createElement("div")
  scenery.className = "world-scenery"
  scenery.setAttribute("aria-hidden", "true")
  const track = document.createElement("div")
  track.className = "world-scenery-track"
  const tiles = Array.from({ length: 4 }, () => {
    const tile = document.createElement("img")
    tile.alt = ""
    tile.draggable = false
    track.append(tile)
    return tile
  })
  scenery.append(track)
  arena.prepend(scenery)
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let preference = localStorage.getItem(LANDSCAPE_MOTION_KEY)
  const enabled = () => landscapeMotionEnabled(preference, reducedMotion.matches)
  window.addEventListener("storage", (event) => {
    if (event.key === LANDSCAPE_MOTION_KEY || event.key === null)
      preference = localStorage.getItem(LANDSCAPE_MOTION_KEY)
  })
  let adventureSpeed = false
  let previous: SceneMotion | undefined
  let direction: -1 | 0 | 1 = 0
  let offset = 0
  let width = arena.clientWidth
  let requested: number | undefined
  let lastTime = 0
  let lastMotionAt = 0
  let locationId = ""

  const paint = () => {
    track.style.transform = `translateX(${offset}px)`
  }
  new ResizeObserver(() => {
    stopStep()
    const nextWidth = arena.clientWidth
    if (width > 0 && nextWidth > 0) offset *= nextWidth / width
    width = nextWidth
    paint()
  }).observe(arena)

  const visible = () => !document.hidden && window.frameElement?.getAttribute("aria-hidden") !== "true"
  const animate = (now: number) => {
    requested = undefined
    if (!enabled() || !visible() || !direction || now - lastMotionAt > 1300) return
    offset = advanceLandscape(offset, direction, now - lastTime, width, adventureSpeed ? 60 : 3)
    lastTime = now
    paint()
    requested = requestAnimationFrame(animate)
  }
  const setLocation = (next: string) => {
    if (locationId === next) return
    stopStep()
    locationId = next
    offset = 0
    previous = undefined
    direction = 0
    for (const tile of tiles) tile.src = webAsset(`/regions/${next}/scene.svg`)
    paint()
  }
  setLocation(arena.dataset.locationId ?? "dragon-eye-lake")

  return {
    setLocation,
    stopStep,
    update(motion: SceneMotion | undefined) {
      if (!motion) {
        stopStep()
        previous = undefined
        direction = 0
        return
      }
      adventureSpeed = motion.adventuring === true
      direction = landscapeDirection(previous, motion)
      // The renderer has already placed the new pose. Slide it and its hit area
      // from the previous column without advancing the simulation or polling storage.
      if (direction && previous && !adventureSpeed && !reducedMotion.matches && visible()) {
        const delta = previous.offset - motion.offset
        const scale = artwork.getScreenCTM()?.a
        if (scale && Math.abs(delta) === 1) {
          step = [artwork, pet].map((element) =>
            element.animate([{ translate: `${delta * scale}px 0` }, { translate: "0px 0" }], stepDuration),
          )
        }
      }
      previous = motion
      lastMotionAt = performance.now()
      if (direction && requested === undefined && enabled() && visible()) {
        lastTime = lastMotionAt
        requested = requestAnimationFrame(animate)
      }
    },
  }
}
