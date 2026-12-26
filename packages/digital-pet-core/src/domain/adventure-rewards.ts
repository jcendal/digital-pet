import type { BattleOutcome } from "./combat.ts"
import type { CombatOdds } from "./combat-odds.ts"

export type Lives = 0 | 1 | 2
export type TripEffects = Readonly<
  { boostRemaining: 0 | 1 | 2 } & ({ shield: boolean; lives?: never } | { lives: Lives; shield?: never })
>

// A saved single shield identifies a pre-lives adventure. Its defeats always advance.
export const defeatResult = (effects: TripEffects, finale: boolean, legacyReceipt = false) => {
  if (effects.lives === undefined) return "advance"
  if (effects.lives <= (legacyReceipt ? 0 : 1)) return "defeat"
  return finale ? "retry" : "advance"
}

export const initialEffects = (withLives: boolean): TripEffects =>
  withLives ? { lives: 1, boostRemaining: 0 } : { shield: false, boostRemaining: 0 }

export const protectedFromLoss = (effects: TripEffects, legacyReceipt = false) =>
  effects.lives === undefined ? effects.shield : effects.lives > (legacyReceipt ? 0 : 1)

export const takeSupply = (effects: TripEffects, kind: "data" | "shield" | "boost" | "reward"): TripEffects => {
  if (kind === "data" || kind === "reward") return effects
  if (kind === "boost") return { ...effects, boostRemaining: 2 }
  if (effects.lives === undefined) return { ...effects, shield: true }
  return { ...effects, lives: effects.lives === 0 ? 1 : 2 }
}

export const afterFight = (effects: TripEffects, lost: boolean): TripEffects => {
  const boostRemaining = effects.boostRemaining === 2 ? 1 : 0
  if (effects.lives === undefined) return { shield: effects.shield && !lost, boostRemaining }
  return { lives: lost ? (effects.lives === 2 ? 1 : 0) : effects.lives, boostRemaining }
}
export type TripBalance = Readonly<{ startingXP: number; spentGoals: number; balance: number; spendable: number }>
export type BattlePrice = Readonly<{ win: number; loss: number; mean: number }>

export const battlePrice = (odds: CombatOdds, boss = false): BattlePrice => {
  const risk = Math.max(0, Math.min(1, (0.9 - odds.win) / 0.65))
  const loss = Math.round(3 + 6 * risk)
  const target = 4 + 6 * risk + (boss ? 4 : 0)
  const win = Math.max(4, Math.min(boss ? 90 : 70, Math.round((target + odds.loss * loss) / Math.max(0.01, odds.win))))
  return { win, loss, mean: odds.win * win - odds.loss * loss }
}

export const quoteEncounter = (
  base: BattlePrice,
  effects: TripEffects,
  progress: TripBalance,
  legacyReceipt = false,
) => {
  const floor = Math.max(0, progress.startingXP - 12)
  const available = Math.max(0, progress.spentGoals + progress.balance - floor)
  return {
    base,
    win: effects.boostRemaining ? Math.round(base.win * 1.5) : base.win,
    loss: protectedFromLoss(effects, legacyReceipt) ? 0 : Math.min(base.loss, available, progress.spendable),
  }
}
export type EncounterQuote = ReturnType<typeof quoteEncounter>
export const resolveEncounter = (
  quote: EncounterQuote,
  effects: TripEffects,
  outcome: BattleOutcome,
  legacyReceipt = false,
) => {
  const consumedShield = protectedFromLoss(effects, legacyReceipt) && outcome === "opponent"
  const remaining = afterFight(effects, outcome === "opponent")
  const delta = outcome === "player" ? quote.win : outcome === "opponent" && quote.loss ? -quote.loss : 0
  return { delta, effects: remaining, consumedShield }
}
