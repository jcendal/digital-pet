// Reviewed pairs only. Unary device references cannot determine the other parent.
export const ORIGINAL_FUSIONS = [
  { parents: ["4-038", "4-116"], result: "5-105", exclusive: true }, // Paildramon
  { parents: ["4-004", "4-005"], result: "5-120", exclusive: true }, // Shakkoumon
  { parents: ["4-007", "4-047"], result: "5-123", exclusive: true }, // Silphymon
  { parents: ["6-015", "6-041"], result: "7-018", exclusive: true }, // GraceNovamon
  { parents: ["6-143", "6-091"], result: "7-032", exclusive: true }, // Omegamon
  { parents: ["6-028", "6-038"], result: "7-033", exclusive: true }, // Omegamon Alter-S
] as const

export const FUSIONS = [
  ...ORIGINAL_FUSIONS,
  { parents: ["6-030", "6-133"], result: "7-014", exclusive: true }, // Examon
  { parents: ["6-031", "6-044"], result: "7-037", exclusive: true }, // RagnaLordmon
  { parents: ["6-021", "6-039"], result: "7-008", exclusive: true }, // Chaosmon
  { parents: ["6-002", "6-104"], result: "7-001", exclusive: true }, // Alphamon Ouryuken
] as const

export const fusionFor = (primary: string) => {
  const recipe = FUSIONS.find(({ parents }) => parents.some((id) => id === primary))
  if (!recipe) return undefined
  const [left, right] = recipe.parents
  return { ...recipe, other: primary === left ? right : left }
}

export const fusionThreshold = (goal: number) => Math.ceil((goal * 4) / 5)
export const fusionOnly = (id: string) => FUSIONS.some((pair) => pair.exclusive && pair.result === id)
