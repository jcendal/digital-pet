import type { DigimonNode } from "./digimon-node.ts"

export type Tactics = Readonly<{
  skill: "simple" | "normal" | "smart"
  style: "offensive" | "balanced" | "defensive"
}>
type Resources = Readonly<{ guards: number; aim: number }>
export const AUTO_TACTICS: Tactics = { skill: "normal", style: "balanced" }

// Stable by species. The stage determines experience independently of temperament.
export const tacticsFor = ({ stage, id }: Pick<DigimonNode, "stage" | "id">): Tactics => {
  const index = Number(id.split("-")[1]) % 3
  return {
    skill: stage <= 2 ? "simple" : stage <= 4 ? "normal" : "smart",
    style: index === 1 ? "offensive" : index === 2 ? "defensive" : "balanced",
  }
}

const tendencies = {
  offensive: { guard: 0.055, heavy: 0.14 },
  balanced: { guard: 0.11, heavy: 0.075 },
  defensive: { guard: 0.17, heavy: 0.045 },
}

// Only public information from completed rounds enters this function. The
// remaining probability belongs to a normal attack, including unusable guards.
export const orderRates = (
  profile: Tactics,
  self: Resources,
  rival: Resources,
  chance: number,
  counter: number,
  lastHeavy: boolean,
) => {
  const { skill, style } = profile
  let { guard, heavy } = tendencies[style]
  if (skill === "simple") return { guard: self.guards ? guard * 1.32 : 0, heavy: heavy * 1.9 }
  if (rival.aim) {
    guard += 0.09 * rival.aim
    heavy *= 0.55
  }
  if (self.aim) {
    guard *= 0.28
    heavy *= 0.65
  }
  if (rival.guards === 1) heavy *= 0.8
  if (skill === "smart") {
    // A dangerous incoming shot is worth blocking. A repeated heavy punishes
    // that choice. Keep a chance to surprise even against a predictable player.
    const threat = counter - chance
    guard *= lastHeavy ? 0.32 : 1.05 + 1.25 * threat + 0.5 * counter
    heavy *= lastHeavy ? 1.35 : 0.7 + 1.35 * (1 - chance)
    if (rival.aim) {
      guard *= 0.5
      heavy += 0.045
    }
    if (!self.guards) heavy *= 1.45
    if (!rival.guards) guard *= 0.35
    guard = Math.min(0.21, guard)
  }
  return { guard: self.guards ? guard : 0, heavy: rival.guards ? heavy : 0 }
}
