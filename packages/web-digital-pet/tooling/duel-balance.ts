// Offline balance study. Keep the large sample out of the build and test runners.
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { type Duel, type Order, playRound, startDuel } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { type Tactics, tacticsFor } from "@jcendal/digital-pet-core/domain/adventure-tactics.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"

const seed = Number(process.argv[2] ?? 704291)
const count = Number(process.argv[3] ?? 50000)
if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(count) || count <= 0)
  throw new Error("Expected a seed and a positive number of pairs")
let state = seed
const random = () => {
  state = (state + 0x6d2b79f5) | 0
  let x = state
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}
const pick = (nodes: readonly DigimonNode[]) => {
  const node = nodes[Math.floor(random() * nodes.length)]
  if (!node) throw new Error("Missing opponents")
  return node
}
const forms = DIGIMON_CATALOG.nodes.filter((n) => n.stage)
const pools = Array.from({ length: 8 }, (_, stage) =>
  [0, 1, 2].map((delta) => forms.filter((n) => Math.min(2, Math.abs(n.stage - stage)) === delta)),
)
const pairs: { a: DigimonNode; b: DigimonNode; roll: number }[] = []
for (let i = 0; i < count; i++) {
  const a = pick(forms)
  const pool = pools[a.stage]?.[Math.floor((i % 5) / 2)]
  if (!pool || pool.length < 2) throw new Error("Incomplete stage")
  let b = pick(pool)
  while (b === a) b = pick(pool)
  const roll = Math.floor(random() * 4294967296)
  pairs.push({ a, b, roll }, { a: b, b: a, roll })
}

const strategies: Record<string, (d: Duel) => Order | "auto"> = {
  auto: () => "auto",
  normal: () => "attack",
  heavy: () => "heavy",
  pierce: ({ fighters: f }) => (f.opponent.guards ? "heavy" : "attack"),
  alternateGuard: ({ round, fighters: f }) => (round % 2 && f.player.guards ? "guard" : "attack"),
  readAim: ({ fighters: f }) =>
    f.opponent.aim && f.player.guards ? "guard" : f.opponent.guards && !f.player.aim ? "heavy" : "attack",
  doubleGuard: ({ round, fighters: f }) => (round <= 2 && f.player.guards ? "guard" : "attack"),
  alternateHeavy: ({ round, fighters: f }) => (round % 2 && f.opponent.guards ? "heavy" : "attack"),
  heavyGuard: ({ round, fighters: f }) =>
    round % 2 === 0 && f.player.guards ? "guard" : f.opponent.guards ? "heavy" : "attack",
  guardAim: ({ fighters: f }) => (f.opponent.aim && f.player.guards ? "guard" : "attack"),
  thirdHeavy: ({ round, fighters: f }) => (round % 3 === 2 && f.opponent.guards ? "heavy" : "attack"),
}
const profiles: (Tactics | "catalog" | "legacy")[] = ["legacy", "catalog"]
for (const skill of ["simple", "normal", "smart"] as const)
  for (const style of ["offensive", "balanced", "defensive"] as const) profiles.push({ skill, style })

console.log(JSON.stringify({ seed, duelsPerCell: pairs.length, forms: new Set(pairs.map((p) => p.a.id)).size }))
for (const profile of profiles) {
  const wins: Record<string, number> = {}
  let rounds = 0,
    guards = 0,
    heavy = 0,
    draws = 0,
    close = 0
  for (const [name, choose] of Object.entries(strategies)) {
    let victories = 0
    for (const { a, b, roll } of pairs) {
      const tactics = profile === "legacy" ? undefined : profile === "catalog" ? tacticsFor(b) : profile
      let duel = startDuel(a.combatStats, b.combatStats, roll, tactics)
      while (!duel.outcome) {
        const exchange = playRound(duel, choose(duel))
        if (!exchange) throw new Error("Unexpected illegal order")
        if (name === "auto") {
          rounds++
          guards += Number(exchange.orders.opponent === "guard")
          heavy += Number(exchange.orders.opponent === "heavy")
        }
        duel = exchange.next
      }
      victories += Number(duel.outcome === "player")
      if (name === "auto") {
        draws += Number(duel.outcome === "draw")
        close += Number(duel.fighters.player.hits + duel.fighters.opponent.hits === 5)
      }
    }
    wins[name] = victories
  }
  console.log(JSON.stringify({ profile, wins, auto: { rounds, guards, heavy, draws, close } }))
}
