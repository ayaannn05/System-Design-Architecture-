"use client"

import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useErrorListener,
} from "@liveblocks/react/suspense"
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MiniMap,
  ReactFlow,
} from "@xyflow/react"
import { useState, type ReactNode } from "react"
import { useLiveblocksFlow } from "@liveblocks/react-flow"

import type { canvasEdge, canvasNode } from "@/types/canvas"

interface CanvasEditorProps {
  roomId: string
}

export function CanvasEditor({ roomId }: CanvasEditorProps) {
  return (
    <LiveblocksProvider authEndpoint="/api/liveblocks-auth">
      <RoomProvider
        id={roomId}
        initialPresence={{ cursor: null, isThinking: false }}
      >
        <CanvasRoom>
          <ClientSideSuspense fallback={<CanvasLoading />}>
            <CanvasFlow />
          </ClientSideSuspense>
        </CanvasRoom>
      </RoomProvider>
    </LiveblocksProvider>
  )
}

function CanvasRoom({ children }: { children: ReactNode }) {
  const [hasConnectionError, setHasConnectionError] = useState(false)

  useErrorListener((error) => {
    if (error.context.type === "ROOM_CONNECTION_ERROR") {
      setHasConnectionError(true)
    }
  })

  if (hasConnectionError) {
    return (
      <div
        role="alert"
        className="flex h-full w-full items-center justify-center px-6 text-center"
      >
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-copy-primary">
            Unable to connect to the canvas
          </h2>
          <p className="text-sm text-copy-muted">
            Check your connection and refresh the page to try again.
          </p>
        </div>
      </div>
    )
  }

  return children
}

function CanvasFlow() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onDelete,
  } = useLiveblocksFlow<canvasNode, canvasEdge>({
    suspense: true,
    nodes: { initial: [] },
    edges: { initial: [] },
  })

  return (
    <ReactFlow<canvasNode, canvasEdge>
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onDelete={onDelete}
      connectionMode={ConnectionMode.Loose}
      fitView
    >
      <MiniMap />
      <Background variant={BackgroundVariant.Dots} />
    </ReactFlow>
  )
}

function CanvasLoading() {
  return (
    <div
      className="flex h-full w-full items-center justify-center text-sm text-copy-muted"
      aria-live="polite"
    >
      Connecting to canvas...
    </div>
  )
}
