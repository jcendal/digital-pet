import { IntlModule } from "../../shared/i18n.ts"
import { migrationPath } from "../migrations.ts"

export const TRANSFER_VERSION = 4

type Fields = Record<string, unknown>
type Upgrade = { readonly from: number; readonly run: (state: Fields) => Fields }
const unsupported = () => new Error(IntlModule.translate("protocol.unsupportedSaveFormat"))

const reserveDefault = (state: Fields, key: string): Fields => {
  const reserve = state.reserve
  if (typeof reserve !== "object" || !reserve || Array.isArray(reserve) || key in reserve) return state
  return { ...state, reserve: { ...reserve, [key]: 0 } }
}

// Keep the principal's optional fields absent. Their historical defaults are
// resolved by the game. Reserve projections have always materialized both zeros.
const upgrades: readonly Upgrade[] = [
  {
    from: 1,
    run(state) {
      if (state.reserve !== undefined) throw unsupported()
      return state
    },
  },
  { from: 2, run: (state) => reserveDefault(state, "combatVictories") },
  { from: 3, run: (state) => reserveDefault(state, "adventureReadyAt") },
]

export const migrateTransfer = (source: unknown, state: Fields): Fields => {
  if (typeof source !== "number" || !Number.isSafeInteger(source) || source < 1 || source > TRANSFER_VERSION)
    throw unsupported()
  for (const slot of [state, state.reserve]) {
    if (slot && typeof slot === "object" && ("rules" in slot || "xp" in slot || "webXP" in slot || "routes" in slot))
      throw unsupported()
  }
  const reserve = state.reserve
  if (reserve && typeof reserve === "object") {
    if ("partner" in reserve || "trip" in reserve) throw unsupported()
    if (
      "adventure" in reserve &&
      reserve.adventure &&
      typeof reserve.adventure === "object" &&
      "rules" in reserve.adventure
    )
      throw unsupported()
  }
  return migrationPath(source, TRANSFER_VERSION, upgrades, 1).reduce((value, step) => step.run(value), state)
}
