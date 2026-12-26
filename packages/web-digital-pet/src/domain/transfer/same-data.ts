// Walk only the bounded keys of a reconstructed value. Ignore JSON field order, reject extra fields.
export const sameData = (input: unknown, expected: unknown): boolean => {
  if (input === expected) return true
  if (
    !expected ||
    !input ||
    typeof expected !== "object" ||
    typeof input !== "object" ||
    Array.isArray(expected) !== Array.isArray(input)
  )
    return false
  const keys = Object.keys(expected)
  return (
    Object.keys(input).length === keys.length &&
    keys.every((key) => Object.hasOwn(input, key) && sameData(Reflect.get(input, key), Reflect.get(expected, key)))
  )
}
