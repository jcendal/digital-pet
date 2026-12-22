/** Each entry advances exactly one revision. Validate the entire chain before touching storage. */
export const migrationPath = <T extends { readonly from: number }>(
  source: number,
  target: number,
  steps: readonly T[],
  first = 0,
): readonly T[] => {
  if (
    !Number.isSafeInteger(source) ||
    !Number.isSafeInteger(target) ||
    !Number.isSafeInteger(first) ||
    first < 0 ||
    source < first ||
    source > target ||
    first + steps.length !== target ||
    steps.some((step, index) => step.from !== first + index)
  )
    throw new Error("Invalid migration path")
  return steps.slice(source - first)
}
