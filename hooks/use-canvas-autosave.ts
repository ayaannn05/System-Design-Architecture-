"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { CanvasSnapshot } from "@/lib/canvas-snapshot"
import type { canvasEdge, canvasNode } from "@/types/canvas"

export type CanvasSaveStatus = "saving" | "saved" | "error"

interface UseCanvasAutosaveOptions {
  projectId: string
  nodes: canvasNode[]
  edges: canvasEdge[]
  enabled: boolean
}

const AUTOSAVE_DEBOUNCE_MS = 800

export function useCanvasAutosave({
  projectId,
  nodes,
  edges,
  enabled,
}: UseCanvasAutosaveOptions) {
  const snapshotRef = useRef<CanvasSnapshot>({ nodes, edges })
  const revisionRef = useRef(0)
  const savedRevisionRef = useRef(0)
  const enabledRef = useRef(enabled)
  const isSavingRef = useRef(false)
  const saveQueuedRef = useRef(false)
  const [status, setStatus] = useState<CanvasSaveStatus>("saved")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const saveLatest = useCallback(async () => {
    if (!enabledRef.current || savedRevisionRef.current >= revisionRef.current) {
      return
    }

    if (isSavingRef.current) {
      saveQueuedRef.current = true
      return
    }

    isSavingRef.current = true

    try {
      do {
        saveQueuedRef.current = false
        const revision = revisionRef.current
        const snapshot = snapshotRef.current
        setStatus("saving")
        setErrorMessage(null)

        try {
          const response = await fetch(`/api/projects/${projectId}/canvas`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(snapshot),
          })

          if (!response.ok) {
            let message = `Canvas save failed (${response.status})`
            try {
              const result: unknown = await response.json()
              if (
                typeof result === "object" &&
                result !== null &&
                "error" in result &&
                typeof result.error === "string"
              ) {
                message = result.error
              }
            } catch {
              // Keep the HTTP status as the fallback for non-JSON responses.
            }
            throw new Error(message)
          }

          savedRevisionRef.current = revision
          if (revisionRef.current === revision) {
            setStatus("saved")
          }
        } catch (error) {
          if (revisionRef.current === revision) {
            setStatus("error")
            setErrorMessage(
              error instanceof Error ? error.message : "Canvas save failed"
            )
          }
        }
      } while (saveQueuedRef.current && enabledRef.current)
    } finally {
      isSavingRef.current = false
    }
  }, [projectId])

  useEffect(() => {
    enabledRef.current = enabled

    if (!enabled) {
      return
    }

    snapshotRef.current = { nodes, edges }
    revisionRef.current += 1

    const timeoutId = window.setTimeout(() => {
      void saveLatest()
    }, AUTOSAVE_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
  }, [edges, enabled, nodes, saveLatest])

  const saveNow = useCallback(() => {
    void saveLatest()
  }, [saveLatest])

  return { status, errorMessage, saveNow }
}
