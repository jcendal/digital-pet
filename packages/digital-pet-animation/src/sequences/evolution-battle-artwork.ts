import type { MonsterFrameCatalog, MonsterFrameName } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import type { BattleOutcome, BattlePlan, BattleShot, BattleSide } from "@jcendal/digital-pet-core/domain/combat.ts"
import {
  BATTLE_GAP_COLUMNS,
  BATTLE_SCORE_HIT_PIP,
  BATTLE_SCORE_MISS_PIP,
  EVOLUTION_BATTLE_HITS_TO_WIN,
} from "../constants/evolution-battle.ts"
import { MONSTER_FRAME_COLUMNS, MONSTER_FRAME_ROWS } from "../constants/monster-artwork.ts"
import {
  EVOLUTION_BATTLE_IMPACT_MS,
  EVOLUTION_BATTLE_INTRO_MS,
  EVOLUTION_BATTLE_OUTCOME_MS,
  EVOLUTION_BATTLE_PAUSE_MS,
  EVOLUTION_BATTLE_TICK_MS,
  EVOLUTION_BATTLE_TRAVEL_MS,
} from "../constants/presentation-timing.ts"
import { catalogs, IntlModule } from "../i18n.ts"
import { mirrorMonsterFrame } from "../idle/monster-artwork-mirror.ts"
import type { ArtworkSnapshot } from "../themes/artwork-snapshot.ts"
import { sleep } from "../utils/sleep.ts"
import { attackArtworkForSprite } from "./attack-artwork.ts"

/** FIGlet-style BATTLE banner. */
export const BATTLE_FIGLET_LINES = Object.freeze(catalogs.en["battle.intro"].split("\n"))

// The BATTLE banner is sprite artwork and stays in English in every locale.
export const buildBattleIntroTextLines = (): readonly string[] => BATTLE_FIGLET_LINES

/** Block-style flame sprite matching Digimon ASCII art. */
export const FIREBALL_LINES = Object.freeze([" ▄▀▄ ", "▄█▀▀█", " ▀▀▀ "])

const FIREBALL_ROWS = FIREBALL_LINES.length
const FIREBALL_COLUMNS = FIREBALL_LINES[0]?.length ?? 0
const FIREBALL_START_ROW = Math.floor((MONSTER_FRAME_ROWS - FIREBALL_ROWS) / 2)

const IMPACT_LINES = Object.freeze([" ▄█▄ ", " █▀█ ", " ▀▀▀ "])
const IMPACT_ROWS = IMPACT_LINES.length
const IMPACT_START_ROW = FIREBALL_START_ROW

export type EvolutionBattleShooter = BattleSide
export type EvolutionBattleOutcome = BattleOutcome
export type BattleSpritePose = "attack" | "injured" | "happy" | "idle"
export type EvolutionBattleResultLabel = "hit" | "miss" | null

/** Scores and caption accompanying the shared frame; frontends choose their HUD style. */
export type BattleFrameHud = {
  readonly playerHits: number
  readonly opponentHits: number
  readonly hitsToWin: number
  readonly caption: string | null
  readonly gapStartColumn: number
  readonly gapColumns: number
  readonly scoreRow: number
  readonly captionRow: number
}

export type BattleFrameListener = (artwork: string, hud?: BattleFrameHud, visual?: ArtworkSnapshot) => Promise<void>

export type EvolutionBattleShot = BattleShot

export type EvolutionBattleScene = {
  readonly shooter: EvolutionBattleShooter | null
  readonly progress: number
  readonly playerPose: BattleSpritePose
  readonly opponentPose: BattleSpritePose
  readonly playerInjuredAlt: boolean
  readonly opponentInjuredAlt: boolean
  readonly playerHits: number
  readonly opponentHits: number
  readonly lastResult: EvolutionBattleResultLabel
  readonly outcomeLabel: string | null
}

const poseToFrame = (pose: BattleSpritePose, injuredAlt: boolean): MonsterFrameName => {
  switch (pose) {
    case "attack":
      return "attack"
    case "injured":
      return injuredAlt ? "injured_2" : "injured_1"
    case "happy":
      return "happy"
    default:
      return "walk_1"
  }
}

const frameLines = (
  catalog: MonsterFrameCatalog,
  sprite: string,
  facing: "left" | "right",
  pose: BattleSpritePose,
  injuredAlt: boolean,
): string[] => {
  const frameName = poseToFrame(pose, injuredAlt)
  const frame = catalog.get(sprite, frameName) ?? catalog.get(sprite, "walk_1")
  if (frame === undefined) return Array.from({ length: MONSTER_FRAME_ROWS }, () => " ".repeat(MONSTER_FRAME_COLUMNS))
  if (facing === "right") {
    const mirrored = mirrorMonsterFrame(frame)
    if (mirrored.kind === "mirrored") return mirrored.frame.content.split("\n")
  }
  return frame.content.split("\n")
}

const padRow = (row: string, width: number): string => row.padEnd(width, " ").slice(0, width)

const overlayAt = (base: string, overlay: string, startColumn: number): string => {
  const result = base.split("")
  for (let index = 0; index < overlay.length; index += 1) {
    const column = startColumn + index
    if (column < 0 || column >= result.length) continue
    const character = overlay[index]
    if (character !== undefined && character !== " ") result[column] = character
  }
  return result.join("")
}

const centerText = (width: number, text: string): string => {
  const start = Math.max(0, Math.floor((width - text.length) / 2))
  return `${" ".repeat(start)}${text}`.padEnd(width, " ").slice(0, width)
}

export const buildBattleScorePips = (hits: number, total: number = EVOLUTION_BATTLE_HITS_TO_WIN): string =>
  Array.from({ length: total }, (_, index) => (index < hits ? BATTLE_SCORE_HIT_PIP : BATTLE_SCORE_MISS_PIP)).join("")

export const buildBattleScoreRow = (
  playerHits: number,
  opponentHits: number,
  width: number = BATTLE_GAP_COLUMNS,
): string => {
  const playerPips = buildBattleScorePips(playerHits)
  const opponentPips = buildBattleScorePips(opponentHits)
  const spacer = Math.max(1, width - playerPips.length - opponentPips.length)
  return `${playerPips}${" ".repeat(spacer)}${opponentPips}`.padEnd(width, " ").slice(0, width)
}

const mirrorFireballLine = (line: string): string => Array.from(line).reverse().join("")

const fireballLinesForShooter = (shooter: EvolutionBattleShooter, sprite: string): readonly string[] =>
  attackArtworkForSprite(sprite, shooter === "player" ? "right" : "left") ??
  (shooter === "opponent" ? FIREBALL_LINES.map(mirrorFireballLine) : FIREBALL_LINES)

const fireballColumn = (shooter: EvolutionBattleShooter, progress: number, width: number): number => {
  const travel = BATTLE_GAP_COLUMNS - width
  const clamped = Math.max(0, Math.min(1, progress))
  if (shooter === "player") return Math.round(clamped * travel)
  return Math.round((1 - clamped) * travel)
}

const impactColumn = (shooter: EvolutionBattleShooter): number => {
  if (shooter === "player") return BATTLE_GAP_COLUMNS - (IMPACT_LINES[0]?.length ?? 0)
  return 0
}

const renderFireballInGap = (
  gapRows: string[],
  shooter: EvolutionBattleShooter,
  progress: number,
  sprite: string,
): void => {
  const fireballLines = fireballLinesForShooter(shooter, sprite)
  const startColumn = fireballColumn(shooter, progress, fireballLines[0]?.length ?? FIREBALL_COLUMNS)
  const startRow = Math.floor((MONSTER_FRAME_ROWS - fireballLines.length) / 2)
  for (let rowIndex = 0; rowIndex < fireballLines.length; rowIndex += 1) {
    const gapRow = startRow + rowIndex
    const fireballLine = fireballLines[rowIndex] ?? ""
    gapRows[gapRow] = overlayAt(gapRows[gapRow] ?? "", fireballLine, startColumn)
  }
}

const renderImpactInGap = (gapRows: string[], shooter: EvolutionBattleShooter): void => {
  const startColumn = impactColumn(shooter)
  for (let rowIndex = 0; rowIndex < IMPACT_ROWS; rowIndex += 1) {
    const gapRow = IMPACT_START_ROW + rowIndex
    const impactLine = IMPACT_LINES[rowIndex] ?? ""
    gapRows[gapRow] = overlayAt(gapRows[gapRow] ?? "", impactLine, startColumn)
  }
}

const renderHudInGap = (gapRows: string[], scene: EvolutionBattleScene): void => {
  gapRows[0] = buildBattleScoreRow(scene.playerHits, scene.opponentHits)
  if (scene.outcomeLabel !== null) {
    gapRows[MONSTER_FRAME_ROWS - 1] = centerText(BATTLE_GAP_COLUMNS, scene.outcomeLabel)
  } else if (scene.lastResult !== null) {
    gapRows[MONSTER_FRAME_ROWS - 1] = centerText(
      BATTLE_GAP_COLUMNS,
      scene.lastResult === "hit"
        ? IntlModule.translate("evolutionBattleArtwork.hit")
        : IntlModule.translate("evolutionBattleArtwork.miss"),
    )
  }
}

export const defaultBattleScene = (overrides: Partial<EvolutionBattleScene> = {}): EvolutionBattleScene => ({
  shooter: null,
  progress: 0,
  playerPose: "attack",
  opponentPose: "attack",
  playerInjuredAlt: false,
  opponentInjuredAlt: false,
  playerHits: 0,
  opponentHits: 0,
  lastResult: null,
  outcomeLabel: null,
  ...overrides,
})

const buildBattleIntroLines = (tick: number): string[] => {
  const textLines = buildBattleIntroTextLines()
  const visible = tick % 2 === 0
  return visible ? [...textLines] : textLines.map((line) => " ".repeat(line.length))
}

const padIntroRows = (rows: string[], viewportWidth: number): string[] => {
  const width = rows[0]?.length ?? 0
  const horizontalPadding = Math.max(0, Math.floor((viewportWidth - width) / 2))
  const pad = " ".repeat(horizontalPadding)
  return rows.map((row) => `${pad}${row}`)
}

export const renderBattleIntroArtwork = (viewportWidth: number, _progress: number, tick = 0): string => {
  const lines = buildBattleIntroLines(tick)
  return padIntroRows(lines, viewportWidth).join("\n")
}

export const renderEvolutionBattleArtwork = (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  scene: EvolutionBattleScene,
  viewportWidth: number,
): string => {
  const playerLines = frameLines(catalog, playerSprite, "right", scene.playerPose, scene.playerInjuredAlt)
  const opponentLines = frameLines(catalog, opponentSprite, "left", scene.opponentPose, scene.opponentInjuredAlt)

  const gapRows = Array.from({ length: MONSTER_FRAME_ROWS }, () => " ".repeat(BATTLE_GAP_COLUMNS))
  renderHudInGap(gapRows, scene)

  if (scene.shooter !== null) {
    renderFireballInGap(
      gapRows,
      scene.shooter,
      scene.progress,
      scene.shooter === "player" ? playerSprite : opponentSprite,
    )
  }
  if (scene.lastResult === "hit" && scene.shooter !== null) {
    renderImpactInGap(gapRows, scene.shooter)
  }

  const battleWidth = MONSTER_FRAME_COLUMNS + BATTLE_GAP_COLUMNS + MONSTER_FRAME_COLUMNS
  const rows = Array.from({ length: MONSTER_FRAME_ROWS }, (_, rowIndex) => {
    const left = padRow(playerLines[rowIndex] ?? "", MONSTER_FRAME_COLUMNS)
    const gap = gapRows[rowIndex] ?? " ".repeat(BATTLE_GAP_COLUMNS)
    const right = padRow(opponentLines[rowIndex] ?? "", MONSTER_FRAME_COLUMNS)
    return `${left}${gap}${right}`
  })

  const padding = Math.max(Math.floor((viewportWidth - battleWidth) / 2), 0)
  return rows.map((row) => `${" ".repeat(padding)}${row}`).join("\n")
}

export const postScene = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  scene: EvolutionBattleScene,
  onFrame: BattleFrameListener,
): Promise<void> => {
  const battleWidth = MONSTER_FRAME_COLUMNS * 2 + BATTLE_GAP_COLUMNS
  await onFrame(
    renderEvolutionBattleArtwork(catalog, playerSprite, opponentSprite, scene, viewportWidth),
    {
      playerHits: scene.playerHits,
      opponentHits: scene.opponentHits,
      hitsToWin: EVOLUTION_BATTLE_HITS_TO_WIN,
      caption:
        scene.outcomeLabel ??
        (scene.lastResult === null
          ? null
          : scene.lastResult === "hit"
            ? IntlModule.translate("evolutionBattleArtwork.hit")
            : IntlModule.translate("evolutionBattleArtwork.miss")),
      gapStartColumn: Math.max(Math.floor((viewportWidth - battleWidth) / 2), 0) + MONSTER_FRAME_COLUMNS,
      gapColumns: BATTLE_GAP_COLUMNS,
      scoreRow: 0,
      captionRow: MONSTER_FRAME_ROWS - 1,
    },
    { kind: "battle", player: playerSprite, opponent: opponentSprite, width: viewportWidth, scene },
  )
}

export const animateBattleIntro = async (viewportWidth: number, onFrame: BattleFrameListener): Promise<void> => {
  const steps = Math.max(1, Math.ceil(EVOLUTION_BATTLE_INTRO_MS / EVOLUTION_BATTLE_TICK_MS))
  for (let step = 0; step <= steps; step += 1) {
    const progress = step / steps
    await onFrame(renderBattleIntroArtwork(viewportWidth, progress, step))
    if (step < steps) await sleep(EVOLUTION_BATTLE_TICK_MS)
  }
}

export const animateShot = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  shot: EvolutionBattleShot,
  playerHits: number,
  opponentHits: number,
  onFrame: BattleFrameListener,
): Promise<void> => {
  const steps = Math.max(1, Math.ceil(EVOLUTION_BATTLE_TRAVEL_MS / EVOLUTION_BATTLE_TICK_MS))
  for (let step = 0; step <= steps; step += 1) {
    const progress = step / steps
    await postScene(
      catalog,
      playerSprite,
      opponentSprite,
      viewportWidth,
      defaultBattleScene({
        shooter: shot.shooter,
        progress,
        playerHits,
        opponentHits,
        playerPose: "attack",
        opponentPose: "attack",
      }),
      onFrame,
    )
    if (step < steps) await sleep(EVOLUTION_BATTLE_TICK_MS)
  }
}

export const animateImpact = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  shot: EvolutionBattleShot,
  playerHits: number,
  opponentHits: number,
  onFrame: BattleFrameListener,
): Promise<void> => {
  const playerPose = shot.hit && shot.shooter === "opponent" ? "injured" : "attack"
  const opponentPose = shot.hit && shot.shooter === "player" ? "injured" : "attack"
  const ticks = Math.max(1, Math.ceil(EVOLUTION_BATTLE_IMPACT_MS / EVOLUTION_BATTLE_TICK_MS))

  for (let tick = 0; tick < ticks; tick += 1) {
    await postScene(
      catalog,
      playerSprite,
      opponentSprite,
      viewportWidth,
      defaultBattleScene({
        shooter: shot.shooter,
        progress: 1,
        playerHits,
        opponentHits,
        playerPose,
        opponentPose,
        playerInjuredAlt: tick % 2 === 1 && playerPose === "injured",
        opponentInjuredAlt: tick % 2 === 1 && opponentPose === "injured",
        lastResult: shot.hit ? "hit" : "miss",
      }),
      onFrame,
    )
    if (tick < ticks - 1) await sleep(EVOLUTION_BATTLE_TICK_MS)
  }
}

const animatePause = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  playerHits: number,
  opponentHits: number,
  onFrame: BattleFrameListener,
): Promise<void> => {
  await postScene(
    catalog,
    playerSprite,
    opponentSprite,
    viewportWidth,
    defaultBattleScene({
      playerHits,
      opponentHits,
      playerPose: "attack",
      opponentPose: "attack",
    }),
    onFrame,
  )
  await sleep(EVOLUTION_BATTLE_PAUSE_MS)
}

export const animateOutcome = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  outcome: EvolutionBattleOutcome,
  playerHits: number,
  opponentHits: number,
  onFrame: BattleFrameListener,
): Promise<void> => {
  const ticks = Math.max(1, Math.ceil(EVOLUTION_BATTLE_OUTCOME_MS / EVOLUTION_BATTLE_TICK_MS))
  const playerWon = outcome === "player"
  const winnerPose: BattleSpritePose = "happy"
  const loserPose: BattleSpritePose = "injured"

  for (let tick = 0; tick < ticks; tick += 1) {
    const loserBlink = tick % 2 === 1 ? "injured" : loserPose
    await postScene(
      catalog,
      playerSprite,
      opponentSprite,
      viewportWidth,
      defaultBattleScene({
        playerHits,
        opponentHits,
        playerPose: outcome === "draw" ? "idle" : playerWon ? winnerPose : loserBlink,
        opponentPose: outcome === "draw" ? "idle" : playerWon ? loserBlink : winnerPose,
        playerInjuredAlt: !playerWon && tick % 2 === 1,
        opponentInjuredAlt: playerWon && tick % 2 === 1,
        outcomeLabel:
          outcome === "draw"
            ? IntlModule.translate("evolutionBattleArtwork.draw")
            : playerWon
              ? IntlModule.translate("evolutionBattleArtwork.win")
              : IntlModule.translate("evolutionBattleArtwork.lose"),
      }),
      onFrame,
    )
    if (tick < ticks - 1) await sleep(EVOLUTION_BATTLE_TICK_MS)
  }
}

export const runEvolutionBattleAnimation = async (
  catalog: MonsterFrameCatalog,
  playerSprite: string,
  opponentSprite: string,
  viewportWidth: number,
  plan: BattlePlan,
  onFrame: BattleFrameListener,
  playback: {
    readonly completedShots?: number
    readonly onShotComplete?: (completedShots: number) => Promise<void>
  } = {},
): Promise<EvolutionBattleOutcome> => {
  const completedShots = playback.completedShots ?? 0
  if (!Number.isInteger(completedShots) || completedShots < 0 || completedShots > plan.shots.length)
    throw new Error(IntlModule.translate("evolutionBattleArtwork.invalidBattlePlaybackCheckpoint"))
  if (completedShots === 0) await animateBattleIntro(viewportWidth, onFrame)

  const { shots, outcome } = plan
  let playerHits = shots.slice(0, completedShots).filter((shot) => shot.shooter === "player" && shot.hit).length
  let opponentHits = shots.slice(0, completedShots).filter((shot) => shot.shooter === "opponent" && shot.hit).length

  for (let index = completedShots; index < shots.length; index += 1) {
    const shot = shots[index]
    if (shot === undefined) continue

    await animateShot(catalog, playerSprite, opponentSprite, viewportWidth, shot, playerHits, opponentHits, onFrame)
    if (shot.hit) {
      if (shot.shooter === "player") playerHits += 1
      else opponentHits += 1
    }
    await animateImpact(catalog, playerSprite, opponentSprite, viewportWidth, shot, playerHits, opponentHits, onFrame)
    await playback.onShotComplete?.(index + 1)

    const battleOver = playerHits >= EVOLUTION_BATTLE_HITS_TO_WIN || opponentHits >= EVOLUTION_BATTLE_HITS_TO_WIN
    const isLastShot = index === shots.length - 1
    if (!battleOver && !isLastShot) {
      await animatePause(catalog, playerSprite, opponentSprite, viewportWidth, playerHits, opponentHits, onFrame)
    }
    if (battleOver) break
  }

  await animateOutcome(catalog, playerSprite, opponentSprite, viewportWidth, outcome, playerHits, opponentHits, onFrame)
  return outcome
}
