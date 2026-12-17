"use client"

import {
  Bot,
  Download,
  FileText,
  LoaderCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react"
import {
  useBroadcastEvent,
  useEventListener,
  useMyPresence,
  useOthers,
} from "@liveblocks/react"
import { useUser } from "@clerk/nextjs"
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  aiChatMessageSchema,
  isAiStatusFeedPayload,
  type AiChatMessagePayload,
} from "@/types/tasks"

interface AiSidebarProps {
  onClose: () => void
  projectId: string
  aiStatus: {
    status: "started" | "processing" | "complete" | "error"
    message: string
  } | null
}

const STARTER_PROMPTS = [
  "Design an e-commerce backend",
  "Create a chat app architecture",
  "Build a CI/CD pipeline",
] as const

export function AiSidebar({ onClose, projectId, aiStatus }: AiSidebarProps) {
  const [chatMessages, setChatMessages] = useState<AiChatMessagePayload[]>([])
  const [draft, setDraft] = useState("")
  const [chatSendError, setChatSendError] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [latestFeedMessage, setLatestFeedMessage] = useState<{
    text?: string
    status?: "started" | "processing" | "complete" | "error"
  } | null>(null)
  const [myPresence, updateMyPresence] = useMyPresence()
  const others = useOthers()
  const broadcast = useBroadcastEvent()
  const { user } = useUser()

  useEventListener(({ event }) => {
    if (
      typeof event === "object"
      && event !== null
      && "type" in event
      && event.type === "ai-chat"
    ) {
      const result = aiChatMessageSchema.safeParse(event)
      if (result.success) {
        setChatMessages((currentMessages) => {
          const isDuplicate = currentMessages.some((message) =>
            message.sender === result.data.sender
            && message.role === result.data.role
            && message.content === result.data.content
            && message.timestamp === result.data.timestamp
          )
          if (isDuplicate) {
            return currentMessages
          }
          return [...currentMessages, result.data].sort(
            (left, right) => left.timestamp - right.timestamp
          )
        })
      }
      return
    }

    if (
      typeof event === "object"
      && event !== null
      && "type" in event
      && event.type === "ai-status-feed"
      && isAiStatusFeedPayload(event)
    ) {
      setLatestFeedMessage({
        text: event.text,
        status: event.status,
      })
    }
  })

  useEffect(() => {
    if (
      latestFeedMessage?.status === "complete"
      || latestFeedMessage?.status === "error"
    ) {
      updateMyPresence({ thinking: false })
    }
  }, [latestFeedMessage, updateMyPresence])

  const participantThinking = others.some(
    (other) => other.presence.thinking === true
  )
  const generationActive =
    myPresence.thinking === true
    || participantThinking
    || aiStatus?.status === "started"
    || aiStatus?.status === "processing"
  const sharedStatusMessage =
    latestFeedMessage?.text
    ?? aiStatus?.message
    ?? null

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = "72px"
    const nextHeight = Math.min(textarea.scrollHeight, 160)
    textarea.style.height = `${Math.max(nextHeight, 72)}px`
  }, [draft])

  const submitMessage = (message = draft) => {
    if (generationActive) {
      return
    }

    const trimmedMessage = message.trim()
    if (!trimmedMessage) {
      return
    }

    const sender =
      user?.fullName
      || user?.primaryEmailAddress?.emailAddress
      || "Collaborator"
    const parsedMessage = aiChatMessageSchema.safeParse({
      sender,
      role: "user",
      content: trimmedMessage,
      timestamp: Date.now(),
    })

    if (!parsedMessage.success) {
      setChatSendError("Could not send chat message.")
      return
    }

    try {
      broadcast({
        type: "ai-chat",
        ...parsedMessage.data,
      })
      setChatMessages((currentMessages) => [
        ...currentMessages,
        parsedMessage.data,
      ].sort((left, right) => left.timestamp - right.timestamp))
      setChatSendError(null)
    } catch {
      setChatSendError("Could not send chat message.")
      return
    }

    updateMyPresence({ thinking: true })
    broadcast({
      type: "ai-status-feed",
      status: "started",
      text: "Ghost AI is working...",
    })

    setDraft("")
    void fetch("/api/ai/design", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: trimmedMessage,
        roomId: projectId,
        projectId,
      }),
    })
      .then(async (response) => {
        if (!response.ok) {
          let error = "Ghost AI could not start."
          try {
            const body: unknown = await response.json()
            if (
              typeof body === "object"
              && body !== null
              && "error" in body
              && typeof body.error === "string"
            ) {
              error = body.error
            }
          } catch {
            // Keep the HTTP fallback.
          }
          throw new Error(error)
        }
      })
      .catch((error: unknown) => {
        updateMyPresence({ thinking: false })
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Ghost AI could not start."
        setChatSendError(errorMessage)
        broadcast({
          type: "ai-status-feed",
          status: "error",
          text: errorMessage,
        })
      })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      submitMessage()
    }
  }

  return (
    <aside
      aria-label="AI Workspace"
      className="absolute inset-y-0 right-0 z-40 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-surface-border bg-base/95 shadow-2xl transition-transform duration-300 ease-out lg:relative lg:inset-auto lg:z-auto lg:w-auto lg:shadow-none"
    >
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-surface-border px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-ai-text">
            <Bot className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-medium text-copy-primary">
              AI Workspace
            </h2>
            <p className="truncate text-xs text-copy-muted">
              Collaborate with Ghost AI
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close AI Workspace"
        >
          <X className="size-4" />
        </Button>
      </header>

      {sharedStatusMessage && (
        <div
          role="status"
          className={
            latestFeedMessage?.status === "error"
              || aiStatus?.status === "error"
              ? "mx-3 mt-3 rounded-xl border border-state-error/40 bg-state-error/10 px-3 py-2 text-xs text-state-error"
              : latestFeedMessage?.status === "complete"
                || aiStatus?.status === "complete"
                ? "mx-3 mt-3 rounded-xl border border-state-success/40 bg-state-success/10 px-3 py-2 text-xs text-state-success"
                : "mx-3 mt-3 rounded-xl border border-surface-border bg-accent-dim px-3 py-2 text-xs text-ai-text"
          }
        >
          <span className="flex items-center gap-2">
            {(generationActive
              || latestFeedMessage?.status === "started"
              || latestFeedMessage?.status === "processing"
              || aiStatus?.status === "started"
              || aiStatus?.status === "processing") && (
              <LoaderCircle
                className="size-3 shrink-0 animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{sharedStatusMessage}</span>
          </span>
        </div>
      )}

      <Tabs
        defaultValue="architect"
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList
          variant="default"
          className="mx-3 mt-3 grid h-9 w-[calc(100%-1.5rem)] grid-cols-2 rounded-xl bg-subtle p-1"
        >
          <TabsTrigger
            value="architect"
            className="h-7 rounded-lg text-xs text-copy-muted data-active:bg-accent-dim data-active:text-brand"
          >
            AI Architect
          </TabsTrigger>
          <TabsTrigger
            value="specs"
            className="h-7 rounded-lg text-xs text-copy-muted data-active:bg-accent-dim data-active:text-brand"
          >
            Specs
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="architect"
          className="flex min-h-0 flex-1 flex-col outline-none"
        >
          <ScrollArea className="min-h-0 flex-1 px-3 py-4">
            {chatMessages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center px-3 py-8 text-center">
                <span className="mb-3 flex size-11 items-center justify-center rounded-2xl border border-surface-border bg-elevated text-ai-text">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-medium text-copy-primary">
                  Start a room chat
                </h3>
                <p className="mt-1 max-w-[15rem] text-xs leading-5 text-copy-muted">
                  Share an update or coordinate the architecture with collaborators.
                </p>
                <div className="mt-4 flex w-full flex-col items-start gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => submitMessage(prompt)}
                      disabled={generationActive}
                      className="w-full rounded-full bg-subtle px-3 py-2 text-left text-xs text-ai-text transition-colors hover:bg-elevated"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {chatMessages.map((message) => (
                  <div
                    key={`${message.timestamp}-${message.sender}-${message.content}`}
                    className={message.role === "user"
                      ? "ml-auto max-w-[85%] rounded-2xl border-2 border-brand/50 bg-accent-dim px-3 py-2 text-sm text-copy-primary"
                      : "mr-auto max-w-[85%] rounded-2xl border border-surface-border bg-elevated px-3 py-2 text-sm text-ai-text"}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 text-[0.65rem] text-copy-muted">
                      <span className="truncate font-medium">{message.sender}</span>
                      <time
                        dateTime={new Date(message.timestamp).toISOString()}
                        className="shrink-0"
                      >
                        {new Intl.DateTimeFormat(undefined, {
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(message.timestamp)}
                      </time>
                    </div>
                    <p className="break-words">{message.content}</p>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="shrink-0 border-t border-surface-border p-3">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message the room..."
                aria-label="Message the room"
                disabled={generationActive}
                className="max-h-40 min-h-[72px] resize-none rounded-2xl border-surface-border bg-elevated/70 pr-12 pb-3 text-copy-primary caret-copy-primary placeholder:text-copy-muted"
                style={{ height: "72px" }}
              />
              <Button
                type="button"
                size="icon"
                onClick={() => submitMessage()}
                disabled={!draft.trim() || generationActive}
                aria-label="Send message"
                className="absolute right-2 bottom-2 size-8 rounded-xl bg-ai text-white hover:bg-ai/90"
              >
                {generationActive ? (
                  <LoaderCircle className="size-4 animate-spin" aria-label="Ghost AI is working" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </div>
            {chatSendError && (
              <p role="alert" className="mt-2 text-xs text-state-error">
                {chatSendError}
              </p>
            )}
          </div>
        </TabsContent>

        <TabsContent
          value="specs"
          className="flex min-h-0 flex-1 flex-col px-3 py-4"
        >
          <Button
            type="button"
            className="h-9 w-full rounded-xl bg-ai text-white hover:bg-ai/90"
          >
            <Sparkles className="size-4" />
            Generate Spec
          </Button>

          <div className="mt-4 rounded-2xl border border-surface-border bg-elevated p-3">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-subtle text-ai-text">
                <FileText className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-medium text-copy-primary">
                  Architecture Spec
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-copy-muted">
                  System components, service boundaries, data flows, and
                  operational considerations.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="mt-3 w-full"
            >
              <Download className="size-4" />
              Download
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </aside>
  )
}
