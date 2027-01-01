import { calendar, type Drill, type TrainingAction, train } from "../../domain/adventure/training.ts"
import { usesJourneyRules } from "../../domain/pet/experience-upgrade.ts"
import { regionalBadges } from "../../domain/pet/regional-badges.ts"
import { formOf, routeDecision } from "../../domain/pet/web-experience.ts"
import { needsTrial } from "../../domain/pet/web-team.ts"
import { localMutationLocked, resultOf } from "./database.ts"
import { EFFECT_LOCK_KEY, ensureOnlineContext, onlineTransaction } from "./online-store.ts"
import { readOwner } from "./saved-owner.ts"

export type GymKey = { partnerId: string; nodeId: string; teamRevision: number; saveId: string; day: number }
export const visitGym = (
  key: Pick<GymKey, "partnerId" | "nodeId">,
  write?: { expected: GymKey; drill: Drill; action: TrainingAction },
) =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    if (
      !owner ||
      !usesJourneyRules(owner) ||
      owner.partnerId !== key.partnerId ||
      owner.currentNodeId !== key.nodeId ||
      !formOf(owner).stage ||
      needsTrial(owner) ||
      routeDecision(owner, owner.bossVictories, regionalBadges(owner)) ||
      (await localMutationLocked(store))
    )
      return null
    for (const k of ["adventure", "pending-battle", "web-reveal", EFFECT_LOCK_KEY])
      if (await resultOf(store.get(k))) return null
    const { saveId } = await ensureOnlineContext(store)
    const now = Date.now(),
      { day } = calendar(now)
    const scope = {
      partnerId: owner.partnerId,
      nodeId: owner.currentNodeId,
      teamRevision: owner.teamRevision,
      day,
      saveId,
    }
    if (!write) return { scope, training: owner.training }
    const { expected, drill, action } = write
    if (
      expected.day !== day ||
      expected.teamRevision !== owner.teamRevision ||
      expected.saveId !== saveId ||
      expected.partnerId !== scope.partnerId ||
      expected.nodeId !== scope.nodeId
    )
      return null
    const training = train(
      owner.training,
      owner.partnerId,
      drill,
      action,
      day,
      now,
      crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    )
    if (!training) return null
    store.put({ ...owner, training, revision: owner.revision + 1 }, "current")
    return { scope, training }
  })
