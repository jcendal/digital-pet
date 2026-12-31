import type { AdventureStore } from "@jcendal/digital-pet-core/application/ports/adventure-store.ts"
import { isEggFamilyId } from "@jcendal/digital-pet-core/data/egg-families.ts"
import { adventureBusy, parseAdventure } from "@jcendal/digital-pet-core/domain/adventure.ts"
import { limitAdventureReadyAt } from "@jcendal/digital-pet-core/domain/adventure-pacing.ts"
import { fusionFor } from "@jcendal/digital-pet-core/domain/fusion.ts"
import type { TeamCommand, TeamCommandOutcome } from "@jcendal/digital-pet-core/domain/partner-team.ts"
import { DEFAULT_WORLD_VISIT, isWorldVisit } from "@jcendal/digital-pet-fields/application/world.ts"
import { discoveredEggFamilies } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import { creditedBattleFraction, rewardArenaWinner } from "../../domain/battle/arena.ts"
import { replayDuel } from "../../domain/battle/peer-duel.ts"
import { type AgreedBattle, type PendingBattle, parsePendingBattle } from "../../domain/battle/saved-battle.ts"
import { upgradeExperience } from "../../domain/pet/experience-upgrade.ts"
import {
  advanceLocalPet,
  beginNewPartner,
  cleanLocalPoop,
  completeLocalEvolution,
  consumeLocalFood,
  type ExperienceLevel,
  experienceThresholds,
  type LocalPetState,
  pendingEvolutionKey,
  petLocalEgg,
  replaceLocalPartner,
} from "../../domain/pet/progress.ts"
import { regionalBadges } from "../../domain/pet/regional-badges.ts"
import { checkLegacyTrip, checkSavedProgress } from "../../domain/pet/saved-progress.ts"
import { applyLocalTeamCommand } from "../../domain/pet/team.ts"
import { routeDecision, tickPartner } from "../../domain/pet/web-experience.ts"
import { changeTeam, needsTrial, teamView } from "../../domain/pet/web-team.ts"
import { journeySnapshot } from "../../domain/transfer/journey-reader.ts"
import {
  MAX_BACKUP_BYTES,
  type PortableSave,
  parsePortableSave,
  TRANSFER_VERSION,
} from "../../domain/transfer/protocol.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { assertNoExchange, completed, localMutationLocked, openDatabase, resultOf } from "./database.ts"
import { readJourneySave, usesJourneyRules, writeJourneySave } from "./journey-store.ts"
import {
  assertContext,
  EFFECT_LOCK_KEY,
  ensureOnlineContext,
  type OnlineContext,
  onlineTransaction,
  rotateSaveIdentity,
} from "./online-store.ts"
import { awardSocial, blockedProgress, browserView, care, storedView } from "./progress-store.ts"
import { readOwner, type Stored } from "./saved-owner.ts"

const STORE_NAME = "pet"
const STATE_KEY = "current"
const DEVICE_KEY = "device-code"
const BACKUP_KEY = "previous-save"
const PAIRED_KEY = "paired-device"
const PENDING_BATTLE_KEY = "pending-battle"
const ADVENTURE_KEY = "adventure"
const LEGACY_ADVENTURE_READY_KEY = "adventure-ready-at"
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

/** Consume the old save-wide timer once, assigning it only to its current owner. */
const readStoredPartner = async (store: IDBObjectStore): Promise<LocalPetState | undefined> => {
  const state = await readOwner(store)
  if (!state) return undefined
  if (usesJourneyRules(state)) return undefined
  if (await localMutationLocked(store)) return state
  const legacy = await resultOf<number | undefined>(store.get(LEGACY_ADVENTURE_READY_KEY))
  return consumeClock(store, state, legacy)
}

const consumeClock = (store: IDBObjectStore, state: LocalPetState, legacy: number | undefined) => {
  if (legacy !== undefined && (!Number.isSafeInteger(legacy) || legacy < 0))
    throw new Error(IntlModule.translate("petStore.invalidProgress"))
  const readyAt = limitAdventureReadyAt(state.adventureReadyAt ?? legacy ?? 0, Date.now())
  const next = state.adventureReadyAt === readyAt ? state : { ...state, adventureReadyAt: readyAt }
  if (next !== state) store.put(next, STATE_KEY)
  if (legacy !== undefined) store.delete(LEGACY_ADVENTURE_READY_KEY)
  return next
}

/** Identity checks, rest clocks and adventure handoff share a single IndexedDB write. */
export const applyBrowserTeamCommand = async (
  command: TeamCommand,
  active: () => boolean = () => true,
  eggFamilyId?: string,
): Promise<TeamCommandOutcome> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const owner = await readOwner(store)
    const state = owner && usesJourneyRules(owner) ? teamView({ owner }) : await readStoredPartner(store)
    const pending = await resultOf(store.get(PENDING_BATTLE_KEY))
    const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
    const adventure = saved && saved.partnerId === state?.partnerId ? parseAdventure(saved.state) : undefined
    if (!state || !active()) {
      await done
      return { kind: "rejected", reason: "busy" }
    }
    const now = Date.now()
    if (
      eggFamilyId !== undefined &&
      (command.kind !== "place" ||
        command.partner.currentNodeId !== "0-001" ||
        !isEggFamilyId(eggFamilyId) ||
        !discoveredEggFamilies(state.bossVictories ?? []).includes(eggFamilyId))
    ) {
      await done
      return { kind: "rejected", reason: "invalid_input" }
    }
    if (owner && usesJourneyRules(owner)) {
      const save = await readJourneySave(store, owner)
      const blocked = Boolean(
        pending || (await localMutationLocked(store)) || (await blockedProgress(store)) || !active(),
      )
      const changed = changeTeam(save, command, now, blocked, eggFamilyId)
      if (changed.save) writeJourneySave(store, changed.save)
      await done
      return changed.outcome
    }
    const changed = applyLocalTeamCommand(
      state,
      command,
      crypto.randomUUID(),
      now,
      Boolean(pending || (await localMutationLocked(store)) || adventureBusy(adventure)),
    )
    if (changed.outcome.kind === "applied") {
      let next = changed.state
      if (eggFamilyId) {
        if (command.kind === "place" && command.slot === "reserve" && next.reserve)
          next = { ...next, reserve: { ...next.reserve, originEggId: eggFamilyId } }
        else next = { ...next, originEggId: eggFamilyId }
      }
      if (command.kind === "switch") {
        if (next.reserve && adventure)
          next = { ...next, reserve: { ...next.reserve, adventure: { ...adventure, lastTickAt: now } } }
        const resumed = state.reserve?.adventure
        if (resumed) store.put({ partnerId: next.partnerId, state: { ...resumed, lastTickAt: now } }, ADVENTURE_KEY)
        else store.delete(ADVENTURE_KEY)
      } else if (command.slot === "principal") store.delete(ADVENTURE_KEY)
      store.put(next, STATE_KEY)
    } else if (changed.state !== state) store.put(changed.state, STATE_KEY)
    await done
    return changed.outcome
  } finally {
    database.close()
  }
}

export const readAdventureState = async () => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readonly")
    const store = transaction.objectStore(STORE_NAME)
    const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
    const pet = await readOwner(store)
    if (usesJourneyRules(pet) || usesJourneyRules(saved?.state)) return undefined
    const adventure = saved?.partnerId === pet?.partnerId ? parseAdventure(saved?.state) : undefined
    return adventure?.nodeId === pet?.currentNodeId ? adventure : undefined
  } finally {
    database.close()
  }
}

export const browserAdventureStore: AdventureStore = {
  async nextReadyAt() {
    const database = await openDatabase()
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite")
      const done = completed(transaction)
      const store = transaction.objectStore(STORE_NAME)
      const state = await readStoredPartner(store)
      const readyAt = state?.adventureReadyAt ?? 0
      await done
      return readyAt
    } finally {
      database.close()
    }
  },
  async updateAdventure(change) {
    const database = await openDatabase()
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite")
      const done = completed(transaction)
      const store = transaction.objectStore(STORE_NAME)
      const state = await readStoredPartner(store)
      const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
      const battle = await resultOf(store.get(PENDING_BATTLE_KEY))
      if (!state || (await localMutationLocked(store))) {
        await done
        return undefined
      }
      const adventure = saved?.partnerId === state.partnerId ? parseAdventure(saved.state) : undefined
      const next = change({
        partner: {
          ...state,
          generation: 0,
          retiredAt: null,
          pendingEvolutionTargetId: state.pendingEvolution?.targetNodeId ?? null,
          battleOpponentNodeId: state.pendingEvolution?.opponentNodeId ?? null,
        },
        adventure,
        readyAt: state.adventureReadyAt ?? 0,
        blocked: Boolean(battle || state.pendingEvolution),
        thresholds: experienceThresholds(state.experienceLevel),
        regionId: state.worldVisit?.regionId ?? DEFAULT_WORLD_VISIT.regionId,
        hygiene: state.hygiene,
      })
      if (next) {
        const victory = next.bossVictory
        let rewardedState =
          victory &&
          !state.bossVictories?.some((saved) => saved.regionId === victory.regionId && saved.nodeId === victory.nodeId)
            ? { ...state, bossVictories: [...(state.bossVictories ?? []), victory] }
            : state
        if (next.combatVictory)
          rewardedState = {
            ...rewardedState,
            combatVictories: Math.min(1_000_000, (rewardedState.combatVictories ?? 0) + 1),
          }
        if (next.readyAt !== undefined) rewardedState = { ...rewardedState, adventureReadyAt: next.readyAt }
        if (rewardedState !== state) store.put(rewardedState, STATE_KEY)
        if (next.adventure !== adventure)
          store.put({ partnerId: state.partnerId, state: next.adventure }, ADVENTURE_KEY)
        if (next.replacement) {
          store.delete(ADVENTURE_KEY)
          const input = next.replacement
          store.put(
            replaceLocalPartner(
              rewardedState,
              crypto.randomUUID(),
              Date.parse(input.createdAt),
              input.currentNodeId,
              input.isTerminal,
            ),
            STATE_KEY,
          )
        }
        const progress = next.progression
        if (progress) {
          const now = Date.now()
          store.put(
            {
              ...rewardedState,
              gauge: progress.gauge,
              isTerminal: progress.isTerminal,
              ...(progress.pendingEvolutionTargetId || progress.battleOpponentNodeId
                ? {
                    pendingEvolution: {
                      targetNodeId: progress.pendingEvolutionTargetId,
                      opponentNodeId: progress.battleOpponentNodeId,
                      readyAt: now,
                    },
                  }
                : {}),
            },
            STATE_KEY,
          )
        }
      }
      await done
      return next?.adventure
    } finally {
      database.close()
    }
  },
}

/** Save agreement and recoverable playback before the first frame; XP waits for the outcome. */
export const settleBattle = async (
  battle: AgreedBattle,
  expected: LocalPetState,
  context?: OnlineContext,
): Promise<PendingBattle | undefined> => {
  const prepared = parsePendingBattle({
    ...battle,
    completedShots: battle.version === 2 ? replayDuel(battle.seed, battle.transcript).before.attempts : 0,
    rewarded: false,
    agreedAt: Date.now(),
    rewardTarget: {
      partnerId: expected.partnerId,
      currentNodeId: expected.currentNodeId,
      experienceLevel: expected.experienceLevel ?? "high",
    },
  })
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    await assertNoExchange(store, Boolean(context))
    if (context) await assertContext(store, context)
    const key = `battle:${battle.battleId}`
    const receipt = await resultOf(store.get(key))
    const storedPending = await resultOf(store.get(PENDING_BATTLE_KEY))
    const pending = storedPending === undefined ? undefined : parsePendingBattle(storedPending)
    const adventure = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
    const trip = adventure?.partnerId === expected.partnerId ? parseAdventure(adventure?.state) : undefined
    const owner = await readOwner(store)
    if (owner && usesJourneyRules(owner) && !receipt) {
      const fighter = owner.partnerId === expected.partnerId ? owner : owner.reserve?.partner
      if (
        !fighter ||
        fighter.partnerId !== expected.partnerId ||
        fighter.currentNodeId !== expected.currentNodeId ||
        needsTrial(fighter) ||
        (await blockedProgress(store)) ||
        (fighter === owner ? adventure : owner.reserve?.trip)
      )
        throw new Error(IntlModule.translate("social.busy"))
    }
    if (adventureBusy(trip)) throw new Error(IntlModule.translate("adventure.finishFirst"))
    if (pending && pending.battleId !== battle.battleId)
      throw new Error(IntlModule.translate("controller.finishTheSavedBattleFirst"))
    const won = battle.plan.outcome === battle.localSide
    let saved = pending
    if (!receipt) {
      store.put({ won, settledAt: Date.now() }, key)
      saved = prepared
      store.put(saved, PENDING_BATTLE_KEY)
    }
    await done
    return saved
  } finally {
    database.close()
  }
}

export const readPendingBattle = async (): Promise<PendingBattle | undefined> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readonly")
    const value = await resultOf(transaction.objectStore(STORE_NAME).get(PENDING_BATTLE_KEY))
    return value === undefined ? undefined : parsePendingBattle(value)
  } finally {
    database.close()
  }
}

const updatePendingBattle = async (
  battleId: string,
  change: (pending: PendingBattle) => PendingBattle | undefined,
): Promise<boolean> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const value = await resultOf(store.get(PENDING_BATTLE_KEY))
    const pending = value === undefined ? undefined : parsePendingBattle(value)
    if (!pending || pending.battleId !== battleId) {
      await done
      return false
    }
    const next = change(pending)
    if (next) store.put(next, PENDING_BATTLE_KEY)
    else store.delete(PENDING_BATTLE_KEY)
    await done
    return true
  } finally {
    database.close()
  }
}

export const checkpointBattle = (battleId: string, completedShots: number): Promise<boolean> =>
  updatePendingBattle(battleId, (pending) => {
    if (!Number.isInteger(completedShots) || completedShots < 0 || completedShots > pending.plan.shots.length)
      throw new Error(IntlModule.translate("petStore.invalidBattlePlaybackCheckpoint"))
    return { ...pending, completedShots: Math.max(pending.completedShots, completedShots) }
  })

/** Award XP, record completion and clear playback atomically after the outcome was shown. */
export const finishPendingBattle = async (
  battleId: string,
): Promise<
  { readonly rewarded: boolean; readonly points?: number; readonly creditedFraction?: number } | undefined
> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const value = await resultOf(store.get(PENDING_BATTLE_KEY))
    const pending = value === undefined ? undefined : parsePendingBattle(value)
    if (!pending || pending.battleId !== battleId) {
      await done
      return undefined
    }
    if (pending.completedShots !== pending.plan.shots.length)
      throw new Error(IntlModule.translate("petStore.theSavedBattleIsNotFinished"))
    const receiptKey = `battle:${battleId}`
    const receipt = await resultOf<{ won: boolean; settledAt: number; completedAt?: number } | undefined>(
      store.get(receiptKey),
    )
    const state = await readStoredPartner(store)
    const won = pending.plan.outcome === pending.localSide
    const opponent = pending.localSide === "player" ? pending.receiver : pending.challenger
    const owner = await readOwner(store)
    if (owner && usesJourneyRules(owner)) {
      const now = Date.now()
      const points =
        won && !pending.rewarded && pending.rewardTarget && receipt?.completedAt === undefined
          ? await awardSocial(store, owner, pending.rewardTarget, opponent.nodeId, now)
          : 0
      const rewarded = pending.rewarded || points > 0
      store.put(
        { won, settledAt: receipt?.settledAt ?? pending.agreedAt, rewarded, points, completedAt: now },
        receiptKey,
      )
      store.delete(PENDING_BATTLE_KEY)
      await done
      return { rewarded, points }
    }
    const next =
      state && won && !pending.rewarded && pending.rewardTarget && receipt?.completedAt === undefined
        ? rewardArenaWinner(state, pending.rewardTarget, opponent.nodeId, Date.now())
        : state
    const creditedFraction =
      state && next && next !== state && pending.rewardTarget
        ? creditedBattleFraction(state, next, pending.rewardTarget.partnerId)
        : 0
    const rewarded = pending.rewarded || creditedFraction > 0
    if (next !== state) store.put(next, STATE_KEY)
    store.put({ won, settledAt: receipt?.settledAt ?? pending.agreedAt, rewarded, completedAt: Date.now() }, receiptKey)
    store.delete(PENDING_BATTLE_KEY)
    await done
    return creditedFraction > 0 ? { rewarded, creditedFraction } : { rewarded }
  } finally {
    database.close()
  }
}

const initialState = (now: number): LocalPetState => {
  const createdAt = new Date(now).toISOString()
  return {
    partnerId: crypto.randomUUID(),
    createdAt,
    currentNodeId: "0-001",
    originEggId: "starter",
    gauge: 0,
    isTerminal: false,
    lastTickAt: now,
    events: [{ currentNodeId: "0-001", createdAt }],
  }
}

const readProgress = async (store: IDBObjectStore): Promise<LocalPetState> => {
  const now = Date.now()
  const original = await readOwner(store)
  const locked = Boolean(
    (await localMutationLocked(store)) ||
      (await resultOf(store.get(EFFECT_LOCK_KEY))) ||
      (await resultOf(store.get(PENDING_BATTLE_KEY))),
  )
  if (original && usesJourneyRules(original)) {
    const save = await readJourneySave(store, original)
    // A companion may have earned a shared star or badge while this partner was resting.
    if (
      !locked &&
      original.routes?.target &&
      original.xp.completion &&
      (!save.trip || (save.trip.paused && save.trip.phase.kind === "choice"))
    ) {
      const decision = routeDecision(original, original.bossVictories, regionalBadges(original))
      if (decision?.ready && (await care(store, original, { kind: "evolve", target: decision.target }, () => true))) {
        const updated = await readOwner(store)
        if (!updated || !usesJourneyRules(updated)) throw new Error("Missing evolution")
        return browserView(store, updated)
      }
    }
    const next = locked || save.trip?.phase.kind === "battle" ? original : tickPartner(original, now)
    const owner = next === original ? original : { ...original, ...next }
    if (owner !== original) store.put(owner, STATE_KEY)
    return browserView(store, owner)
  }
  if (locked && original) return original
  const legacy = await resultOf<number | undefined>(store.get(LEGACY_ADVENTURE_READY_KEY))
  const state = original ? consumeClock(store, original, legacy) : initialState(now)
  const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
  if (saved !== undefined) checkLegacyTrip(saved?.state)
  const trip = saved?.partnerId === state.partnerId ? parseAdventure(saved.state) : undefined
  if (saved && !trip) throw new Error(IntlModule.translate("petStore.invalidProgress"))
  const result = upgradeExperience({ owner: state, ...(trip ? { trip } : {}) }, now, locked)
  if (result.kind === "ready") {
    if (original && !(await resultOf(store.get("migration:before-v4")))) {
      const previous = await resultOf(store.get(BACKUP_KEY))
      const previousAdventure = await resultOf(store.get(backupAdventure))
      store.add({ owner: original, previous, previousAdventure, adventure: saved, legacy }, "migration:before-v4")
    }
    writeJourneySave(store, result.save)
    if (original) {
      const written = await readOwner(store)
      if (!written || JSON.stringify(written) !== JSON.stringify(result.save.owner))
        throw new Error(IntlModule.translate("petStore.upgradeFailed"))
    }
    return teamView(result.save)
  }
  const settled = locked ? state : advanceLocalPet(state, now)
  if (settled !== original) store.put(settled, STATE_KEY)
  return settled
}
export const readLocalState = () => onlineTransaction(readProgress)
export const readSidebarState = () =>
  onlineTransaction(async (store) => {
    const state = await readProgress(store)
    const saveId =
      state.webXP?.routes?.target && state.webXP.xp.completion ? (await ensureOnlineContext(store)).saveId : undefined
    return { state, saveId }
  })
// Read identity and progress in the same transaction so an import cannot split them.
export const readDexState = () =>
  onlineTransaction(async (store) => {
    const { saveId } = await ensureOnlineContext(store)
    const state = await readProgress(store)
    const fusionBusy = Boolean(
      fusionFor(state.currentNodeId) &&
        ((await localMutationLocked(store)) ||
          (await blockedProgress(store)) ||
          (await resultOf(store.get(PENDING_BATTLE_KEY)))),
    )
    return { saveId, state, fusionBusy }
  })
export const peekLocalState = () => onlineTransaction(storedView)
export const exportSave = (limit = MAX_BACKUP_BYTES): Promise<PortableSave> =>
  onlineTransaction(async (store) => {
    await assertNoExchange(store)
    if ((await blockedProgress(store)) || (await resultOf(store.get(PENDING_BATTLE_KEY))))
      throw new Error(IntlModule.translate("social.busy"))
    await readProgress(store)
    const owner = await readOwner(store)
    if (!owner) throw new Error(IntlModule.translate("petStore.upgradeFailed"))
    if (usesJourneyRules(owner)) {
      const save = await readJourneySave(store, owner)
      if (needsTrial(owner) || (save.trip && save.trip.phase.kind !== "choice"))
        throw new Error(IntlModule.translate("adventure.finishFirst"))
      return parsePortableSave(journeySnapshot(save), limit)
    }
    if (await resultOf(store.get(ADVENTURE_KEY))) throw new Error(IntlModule.translate("adventure.finishFirst"))
    return parsePortableSave({ version: TRANSFER_VERSION, state: owner }, limit)
  })

const newDeviceCode = (): string => {
  const random = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(random, (value) => CODE_ALPHABET[value % CODE_ALPHABET.length]).join("")
}

export const getDeviceCode = async (): Promise<string> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const stored = (await resultOf(store.get(DEVICE_KEY))) as string | undefined
    const code = stored ?? newDeviceCode()
    if (!stored) store.put(code, DEVICE_KEY)
    await done
    return code
  } finally {
    database.close()
  }
}

export const hasPreviousSave = async (): Promise<boolean> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readonly")
    const previous = await resultOf(transaction.objectStore(STORE_NAME).get(BACKUP_KEY))
    return previous !== undefined
  } finally {
    database.close()
  }
}

const backupAdventure = "previous-adventure"
const checkReplace = async (store: IDBObjectStore, expected?: OnlineContext) => {
  await assertNoExchange(store)
  if (expected) await assertContext(store, expected)
  if ((await blockedProgress(store)) || (await resultOf(store.get(PENDING_BATTLE_KEY)))) throw new Error("social.busy")
  const owner = await readOwner(store)
  if (owner && usesJourneyRules(owner)) {
    const { trip } = await readJourneySave(store, owner)
    if (needsTrial(owner) || (trip && trip.phase.kind !== "choice"))
      throw new Error(IntlModule.translate("adventure.finishFirst"))
  }
}
const swapSave = async (store: IDBObjectStore, owner: Stored, trip: unknown) => {
  checkSavedProgress(owner)
  const current = await readOwner(store)
  // Undo must retain a save-wide timer even if replacement precedes the first gameplay read.
  const previous = current && !usesJourneyRules(current) ? await readStoredPartner(store) : current
  const saved = await resultOf(store.get(ADVENTURE_KEY))
  await rotateSaveIdentity(store)
  if (previous) store.put(previous, BACKUP_KEY)
  if (saved) store.put(saved, backupAdventure)
  else store.delete(backupAdventure)
  store.put(owner, STATE_KEY)
  store.delete(LEGACY_ADVENTURE_READY_KEY)
  if (trip) store.put(trip, ADVENTURE_KEY)
  else store.delete(ADVENTURE_KEY)
}
export const replaceLocalState = (incoming: LocalPetState | PortableSave, expected?: OnlineContext): Promise<void> =>
  onlineTransaction(async (store) => {
    await checkReplace(store, expected)
    if ("version" in incoming) {
      const parsed = parsePortableSave(incoming, MAX_BACKUP_BYTES)
      const trip = "principalAdventure" in parsed ? parsed.principalAdventure : undefined
      await swapSave(store, parsed.state, trip ? { partnerId: parsed.state.partnerId, state: trip } : undefined)
    } else {
      if (incoming.webXP) throw new Error("Expected a complete save")
      await swapSave(store, incoming, undefined)
    }
  })
export const restorePreviousSave = (expected?: OnlineContext) =>
  onlineTransaction(async (store) => {
    await checkReplace(store, expected)
    const previous = await readOwner(store, BACKUP_KEY)
    if (!previous) return false
    const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(backupAdventure))
    if (usesJourneyRules(previous)) {
      await readJourneySave(store, previous, backupAdventure)
    } else if (saved !== undefined) {
      checkLegacyTrip(saved?.state)
      if (saved.partnerId !== previous.partnerId || !parseAdventure(saved.state))
        throw new Error(IntlModule.translate("petStore.invalidProgress"))
    }
    await swapSave(store, previous, saved)
    return true
  })

const changeLocalState = async (
  change: (state: LocalPetState) => LocalPetState,
  backup = false,
  care = false,
): Promise<void> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    await assertNoExchange(store)
    if (usesJourneyRules(await readOwner(store))) throw new Error(IntlModule.translate("social.busy"))
    const stored = await readStoredPartner(store)
    const state = advanceLocalPet(stored ?? initialState(Date.now()), Date.now())
    if (care) {
      const saved = await resultOf<{ partnerId: string; state: unknown } | undefined>(store.get(ADVENTURE_KEY))
      const trip = saved?.partnerId === state.partnerId ? parseAdventure(saved.state) : undefined
      if (trip?.nodeId === state.currentNodeId && trip.status === "travel" && adventureBusy(trip)) {
        await done
        return
      }
    }
    if (backup) store.put(state, BACKUP_KEY)
    store.put(change(state), STATE_KEY)
    await done
  } finally {
    database.close()
  }
}

export const setExperienceLevel = (level: ExperienceLevel): Promise<void> =>
  changeLocalState((state) => ({ ...state, experienceLevel: level }))

export const finishLocalEvolution = async (
  expectedKey: string,
  won: boolean,
  active: () => boolean,
): Promise<{ accepted: boolean; targetNodeId: string | null; currentNodeId: string | null }> => {
  let result: { accepted: boolean; targetNodeId: string | null; currentNodeId: string | null } = {
    accepted: false,
    targetNodeId: null,
    currentNodeId: null,
  }
  await changeLocalState((state) => {
    if (!active() || pendingEvolutionKey(state) !== expectedKey) return state
    const next = completeLocalEvolution(state, expectedKey, won, Date.now())
    result = {
      accepted: true,
      targetNodeId: next.currentNodeId !== state.currentNodeId ? next.currentNodeId : null,
      currentNodeId: next.currentNodeId,
    }
    return next
  })
  return result
}

export const startNewPartner = (): Promise<void> =>
  changeLocalState((state) => beginNewPartner(state, crypto.randomUUID(), Date.now()), true)

export const petEgg = async (partnerId: string, interactionId: string, active: () => boolean): Promise<boolean> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    await assertNoExchange(store)
    const receiptKey = `egg:${interactionId}`
    const receipt = await resultOf(store.get(receiptKey))
    const battle = await resultOf(store.get(PENDING_BATTLE_KEY))
    const owner = await readOwner(store)
    if (owner && usesJourneyRules(owner)) {
      const accepted =
        owner.partnerId === partnerId && !receipt && !battle && (await care(store, owner, { kind: "stroke" }, active))
      if (accepted) store.put({ partnerId }, receiptKey)
      await done
      return accepted
    }
    const state = await readStoredPartner(store)
    const next = state && active() && !receipt && !battle ? petLocalEgg(state, partnerId, Date.now()) : state
    const accepted = Boolean(state && next !== state)
    if (accepted) {
      store.put(next, STATE_KEY)
      store.put({ partnerId }, receiptKey)
    }
    await done
    return accepted
  } finally {
    database.close()
  }
}

const handleCare = (
  partnerId: string,
  action: { kind: "food" } | { kind: "clean"; pile: number },
  active: () => boolean,
) =>
  onlineTransaction(async (store) => {
    await assertNoExchange(store)
    const state = await readOwner(store)
    if (!state || state.partnerId !== partnerId) return false
    if (usesJourneyRules(state)) return care(store, state, action, active)
    const saved = await resultOf<{ state: unknown } | undefined>(store.get(ADVENTURE_KEY))
    if (adventureBusy(parseAdventure(saved?.state)) || (await resultOf(store.get(PENDING_BATTLE_KEY))) || !active())
      return false
    const now = Date.now()
    const settled = advanceLocalPet(state, now)
    const next =
      action.kind === "food"
        ? consumeLocalFood(settled, partnerId, now)
        : cleanLocalPoop(settled, partnerId, action.pile, now)
    if (next !== state) store.put(next, STATE_KEY)
    return next !== settled
  })
export const cleanPoop = (partnerId: string, poopId: number, active: () => boolean) =>
  handleCare(partnerId, { kind: "clean", pile: poopId }, active)
export const consumeFood = (partnerId: string, active: () => boolean) => handleCare(partnerId, { kind: "food" }, active)

export const getPairedDevice = async (): Promise<string | null> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readonly")
    const value = await resultOf(transaction.objectStore(STORE_NAME).get(PAIRED_KEY))
    return typeof value === "string" ? value : null
  } finally {
    database.close()
  }
}

export const setPairedDevice = async (code: string | null): Promise<void> => {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite")
    const done = completed(transaction)
    const store = transaction.objectStore(STORE_NAME)
    if (code === null) store.delete(PAIRED_KEY)
    else store.put(code, PAIRED_KEY)
    await done
  } finally {
    database.close()
  }
}

export const setWorldVisit = (
  worldVisit: WorldVisit,
  expected?: Pick<LocalPetState, "partnerId" | "currentNodeId">,
): Promise<void> => {
  if (!isWorldVisit(worldVisit)) throw new Error(IntlModule.translate("petStore.unknownDestination"))
  return onlineTransaction(async (store) => {
    await assertNoExchange(store)
    const state = await readOwner(store)
    if (!state || (await blockedProgress(store))) throw new Error(IntlModule.translate("social.busy"))
    const saved = await resultOf<{ state: unknown } | undefined>(store.get(ADVENTURE_KEY))
    if (saved && (usesJourneyRules(saved.state) || parseAdventure(saved.state)?.status === "travel"))
      throw new Error(IntlModule.translate("adventure.finishFirst"))
    if (expected && (state.partnerId !== expected.partnerId || state.currentNodeId !== expected.currentNodeId))
      throw new Error(IntlModule.translate("controller.couldNotLoadYourWorldPleaseTryAgain"))
    store.put({ ...state, worldVisit }, STATE_KEY)
  })
}
