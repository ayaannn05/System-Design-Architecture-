declare global {
  interface Liveblocks {
    Presence: {
      cursor: { x: number; y: number } | null
      thinking: boolean
    };

    Storage: Record<string, never>

    UserMeta: {
      id: string
      info: {
        displayName: string
        avatarUrl: string
        cursorColor: string
      }
    }

    RoomEvent:
      | {
          type: "design-status"
          status: "started" | "processing" | "complete" | "error"
          message: string
          runId?: string
        }
    ThreadMetadata: Record<string, never>
    RoomInfo: Record<string, never>
  }
}

export {};
