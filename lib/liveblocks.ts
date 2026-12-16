import { Liveblocks } from "@liveblocks/node"

const CURSOR_COLORS = [
  "#00C8D4",
  "#6457F9",
  "#F59E0B",
  "#EC4899",
  "#34D399",
  "#F87171",
  "#60A5FA",
  "#A78BFA",
] as const

const globalForLiveblocks = globalThis as typeof globalThis & {
  liveblocks?: Liveblocks
}

export function getLiveblocksClient(): Liveblocks {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY

  if (!secret) {
    throw new Error("LIVEBLOCKS_SECRET_KEY is not configured")
  }

  return (globalForLiveblocks.liveblocks ??= new Liveblocks({ secret }))
}

export function getCursorColor(userId: string): string {
  let hash = 0

  for (let index = 0; index < userId.length; index += 1) {
    hash = (hash * 31 + userId.charCodeAt(index)) >>> 0
  }

  return CURSOR_COLORS[hash % CURSOR_COLORS.length]
}
