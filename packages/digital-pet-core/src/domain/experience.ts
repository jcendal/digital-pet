import type { BattleOutcome } from "./combat.ts"
import type { DigimonCatalog, DigimonNode } from "./digimon-node.ts"
import { pickEvolutionTarget } from "./evolution-battle.ts"
import { availableEvolutionTargets } from "./evolution-options.ts"
import type { DigimonStage } from "./stage.ts"

export type ExperiencePolicy = Readonly<{
  goals: Readonly<Record<DigimonStage, number>>
  ticks: Readonly<Record<DigimonStage, number>>
  intervalMs: number
}>
export type ExperienceSource = "food" | "clean" | "stroke" | "data" | "adventure" | "social" | "carry"
type Completion = Readonly<{ source: ExperienceSource; trial: "none" | "queued" | "retry" | "won" }>
export type ExperienceLedger = Readonly<{
  gauge: number
  lastTickAt: number
  passiveUsed: number
  combatVictories: number
  excess: number
  // Surplus from a failed trial cannot pay future losses.
  held: number
  mastery: number
  completion?: Completion
}>
export type FormChange = Readonly<{ from: string; to: string; goal: number; carried: number }>

export const settleClock = (
  state: ExperienceLedger,
  stage: DigimonStage,
  policy: ExperiencePolicy,
  now: number,
): ExperienceLedger => {
  const due = Math.floor((now - state.lastTickAt) / policy.intervalMs)
  if (due <= 0) return state
  const goal = policy.goals[stage]
  const allowance = Math.floor(goal / 5) - state.passiveUsed
  const credit = Math.max(
    0,
    Math.min(allowance, Math.floor((goal * 99) / 100) - state.gauge, Math.min(due, goal) * policy.ticks[stage]),
  )
  return {
    ...state,
    gauge: state.gauge + credit,
    passiveUsed: state.passiveUsed + credit,
    lastTickAt: state.lastTickAt + due * policy.intervalMs,
  }
}

export const spendableXP = (ledger: ExperienceLedger) => (ledger.completion ? ledger.excess : ledger.gauge)

export const debitXP = (state: ExperienceLedger, amount: number): ExperienceLedger => {
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > spendableXP(state)) throw new Error("Invalid XP debit")
  return state.completion ? { ...state, excess: state.excess - amount } : { ...state, gauge: state.gauge - amount }
}

// Check each normal predicate at its lower bound. Missing a requirement today is not a terminal form.
export const hasNormalBranch = (node: DigimonNode): boolean =>
  node.evolutionRoutes
    ? node.evolutionRoutes.some(
        (route) =>
          route.kind === "normal" &&
          (route.requirements
            ? route.requirements.some(
                (rule) =>
                  (rule.careMask & 15) !== 0 && (rule.maxVictories === null || rule.minVictories <= rule.maxVictories),
              )
            : (route.careMask & 15) !== 0),
      )
    : node.nextEvolutions.length > 0

export type ProgressContext = Readonly<{
  catalog: DigimonCatalog
  policy: ExperiencePolicy
  now: number
  poops: number
  random: () => number
  canEvolve?: (node: DigimonNode, first: boolean) => boolean
  eligibleTargets?: (node: DigimonNode, first: boolean) => readonly string[] | undefined
}>
export type ProgressResult = Readonly<{ ledger: ExperienceLedger; changes: readonly FormChange[]; spentGoals: number }>

const resolveThresholds = (
  initial: ExperienceLedger,
  current: DigimonNode,
  source: ExperienceSource,
  context: ProgressContext,
): ProgressResult => {
  const changes: FormChange[] = []
  let spentGoals = 0
  let ledger = initial
  let node = current
  while (ledger.gauge >= context.policy.goals[node.stage]) {
    const goal = context.policy.goals[node.stage]
    const excess = ledger.gauge - goal + ledger.excess
    if (!Number.isSafeInteger(excess + ledger.held)) throw new Error("Invalid XP surplus")
    if (!(context.canEvolve?.(node, changes.length === 0) ?? hasNormalBranch(node))) {
      // Releasing a paused threshold can return a terminal form to mastery.
      const total = ledger.gauge + ledger.excess + ledger.held
      const cycles = Math.floor(total / goal)
      spentGoals += cycles * goal
      const { completion: _completion, ...rest } = ledger
      ledger = { ...rest, gauge: total % goal, excess: 0, held: 0, mastery: ledger.mastery + cycles }
      break
    }
    const completion: Completion = ledger.completion ?? { source, trial: source === "social" ? "queued" : "none" }
    ledger = { ...ledger, gauge: goal, excess, completion }
    if (completion.trial === "queued" || completion.trial === "retry") break
    const { poops, random, catalog } = context
    const targets = context.eligibleTargets?.(node, changes.length === 0)
    if (!(targets ?? availableEvolutionTargets(node, poops, ledger.combatVictories)).length) break
    const id = pickEvolutionTarget(node, random, poops, ledger.combatVictories, targets)
    const target = catalog.byId.get(id)
    if (!target || changes.length >= catalog.nodes.length) throw new Error("Invalid evolution chain")
    const carried = excess + ledger.held
    changes.push({ from: node.id, to: id, goal, carried })
    spentGoals += goal
    node = target
    source = "carry"
    ledger = {
      gauge: carried,
      excess: 0,
      held: 0,
      mastery: 0,
      combatVictories: 0,
      passiveUsed: 0,
      lastTickAt: context.now,
    }
  }
  return { ledger, changes, spentGoals }
}

/** Resolve an explicitly confirmed alternative without fabricating a reward or a win. */
export const resolveCompletedXP = (ledger: ExperienceLedger, node: DigimonNode, context: ProgressContext) => {
  if (
    !ledger.completion ||
    ledger.gauge !== context.policy.goals[node.stage] ||
    ["queued", "retry"].includes(ledger.completion.trial)
  )
    throw new Error("Unsettled XP")
  return resolveThresholds(ledger, node, ledger.completion.source, context)
}

export const creditXP = (
  state: ExperienceLedger,
  node: DigimonNode,
  source: Exclude<ExperienceSource, "carry">,
  amount: number,
  context: ProgressContext,
): ProgressResult => {
  if (!Number.isSafeInteger(amount) || amount < 0 || !Number.isSafeInteger(state.gauge + amount))
    throw new Error("Invalid XP award")
  if (!amount) return { ledger: state, changes: [], spentGoals: 0 }
  if (state.completion?.trial === "queued" || state.completion?.trial === "retry")
    throw new Error("Pending evolution trial")
  const ledger = {
    ...state,
    gauge: state.gauge + amount,
    combatVictories: state.combatVictories + (source === "adventure" ? 1 : 0),
  }
  return resolveThresholds(ledger, node, source, context)
}

export const resolveTrial = (
  state: ExperienceLedger,
  node: DigimonNode,
  outcome: BattleOutcome,
  context: ProgressContext,
): ProgressResult => {
  if (state.completion?.trial !== "queued") throw new Error("No active trial")
  const { completion, ...rest } = state
  if (outcome === "draw")
    return { ledger: { ...rest, completion: { ...completion, trial: "retry" } }, changes: [], spentGoals: 0 }
  if (outcome === "opponent")
    return {
      ledger: {
        ...rest,
        gauge: Math.floor(context.policy.goals[node.stage] * 0.9),
        held: state.held + state.excess,
        excess: 0,
      },
      changes: [],
      spentGoals: 0,
    }
  return resolveThresholds(
    { ...rest, combatVictories: state.combatVictories + 1, completion: { ...completion, trial: "won" } },
    node,
    completion.source,
    context,
  )
}

export const retryTrial = (ledger: ExperienceLedger): ExperienceLedger =>
  ledger.completion?.trial === "retry" ? { ...ledger, completion: { ...ledger.completion, trial: "queued" } } : ledger
