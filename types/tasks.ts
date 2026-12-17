import { z } from "zod"

export interface AiStatusFeedPayload {
  text?: string
  status?: "started" | "processing" | "complete" | "error"
}

export const aiChatMessageSchema = z.object({
  sender: z.string().trim().min(1),
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1),
  timestamp: z.number().finite().nonnegative(),
})

export type AiChatMessagePayload = z.infer<typeof aiChatMessageSchema>

export function isAiStatusFeedPayload(
  value: unknown
): value is AiStatusFeedPayload {
  if (typeof value !== "object" || value === null) {
    return false
  }

  if ("text" in value && value.text !== undefined && typeof value.text !== "string") {
    return false
  }

  if (
    "status" in value
    && value.status !== undefined
    && value.status !== "started"
    && value.status !== "processing"
    && value.status !== "complete"
    && value.status !== "error"
  ) {
    return false
  }

  return true
}
