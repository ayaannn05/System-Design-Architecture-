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
      | {
          type: "ai-status-feed"
          text?: string
          status?: "started" | "processing" | "complete" | "error"
        }
      | {
          type: "ai-chat"
          sender: string
          role: "user" | "assistant"
          content: string
          timestamp: number
        }
    ThreadMetadata: Record<string, never>
    RoomInfo: Record<string, never>
  }
}

export {};
