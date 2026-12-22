import type { BattleOutcome } from "./combat.ts"
import type { CombatOdds } from "./combat-odds.ts"

export type TripEffects = Readonly<{ shield: boolean; boostRemaining: 0 | 1 | 2 }>
export type TripBalance = Readonly<{ startingXP: number; spentGoals: number; balance: number; spendable: number }>
export type BattlePrice = Readonly<{ win: number; loss: number; mean: number }>

export const battlePrice = (odds: CombatOdds, boss = false): BattlePrice => {
  const risk = Math.max(0, Math.min(1, (0.9 - odds.win) / 0.65))
  const loss = Math.round(3 + 6 * risk)
  const target = 4 + 6 * risk + (boss ? 4 : 0)
  const win = Math.max(4, Math.min(boss ? 90 : 70, Math.round((target + odds.loss * loss) / Math.max(0.01, odds.win))))
  return { win, loss, mean: odds.win * win - odds.loss * loss }
}

export const quoteEncounter = (base: BattlePrice, effects: TripEffects, progress: TripBalance) => {
  const floor = Math.max(0, progress.startingXP - 12)
  const available = Math.max(0, progress.spentGoals + progress.balance - floor)
  return {
    base,
    win: effects.boostRemaining ? Math.round(base.win * 1.5) : base.win,
    loss: effects.shield ? 0 : Math.min(base.loss, available, progress.spendable),
  }
}
export type EncounterQuote = ReturnType<typeof quoteEncounter>
export const resolveEncounter = (quote: EncounterQuote, effects: TripEffects, outcome: BattleOutcome) => {
  const consumedShield = effects.shield && outcome === "opponent"
  const remaining: TripEffects = {
    shield: effects.shield && !consumedShield,
    boostRemaining: effects.boostRemaining === 2 ? 1 : 0,
  }
  const delta = outcome === "player" ? quote.win : outcome === "opponent" && quote.loss ? -quote.loss : 0
  return { delta, effects: remaining, consumedShield }
}
