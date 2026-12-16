export const MAX_PROJECT_NAME_LENGTH = 100

export function normalizeProjectName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }

  const name = value.trim()

  if (name.length === 0 || name.length > MAX_PROJECT_NAME_LENGTH) {
    return null
  }

  return name
}
