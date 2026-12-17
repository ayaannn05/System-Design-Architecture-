"use client"

import {
  ClientSideSuspense,
  useCanRedo,
  useCanUndo,
  useErrorListener,
  useRedo,
  useUndo,
  useMyPresence,
  useOthers,
  useEventListener,
} from "@liveblocks/react/suspense"
import { useUser, UserButton } from "@clerk/nextjs"
import {
  BaseEdge,
  Background,
  BackgroundVariant,
  ConnectionMode,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  MiniMap,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getSmoothStepPath,
  useReactFlow,
  useViewport,
  type EdgeProps,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  type NodeProps,
} from "@xyflow/react"
import {
  Circle,
  Cylinder,
  Diamond,
  Hexagon,
  LoaderCircle,
  Pill,
  RectangleHorizontal,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react"
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react"
import { useLiveblocksFlow } from "@liveblocks/react-flow"

import {
  NODE_COLORS,
  NODE_SHAPES,
  type CanvasNodeShape,
  type canvasEdge,
  type canvasNode,
} from "@/types/canvas"
import { isCanvasSnapshot } from "@/lib/canvas-snapshot"
import {
  useCanvasAutosave,
  type CanvasSaveStatus,
} from "@/hooks/use-canvas-autosave"
import type { CanvasTemplate } from "@/components/editor/starter-templates"
import { isAiStatusFeedPayload } from "@/types/tasks"

interface CanvasEditorProps {
  roomId: string
  onSaveStatusChange: (status: CanvasSaveStatus) => void
  onSaveErrorChange: (message: string | null) => void
  onRegisterSave: (saveNow: (() => void) | null) => void
  templateImportRequest?: {
    template: CanvasTemplate
    requestId: number
  } | null
  onAiStatusChange: (status: {
    status: "started" | "processing" | "complete" | "error"
    message: string
  } | null) => void
}

interface ShapeDefinition {
  shape: CanvasNodeShape
  width: number
  height: number
  icon: typeof RectangleHorizontal
}

const SHAPE_DEFINITIONS: readonly ShapeDefinition[] = [
  { shape: "rectangle", width: 180, height: 100, icon: RectangleHorizontal },
  { shape: "diamond", width: 180, height: 180, icon: Diamond },
  { shape: "circle", width: 120, height: 120, icon: Circle },
  { shape: "pill", width: 180, height: 84, icon: Pill },
  { shape: "cylinder", width: 140, height: 100, icon: Cylinder },
  { shape: "hexagon", width: 160, height: 100, icon: Hexagon },
]

const NODE_TYPES = {
  canvasNode: CanvasNode,
}

const EDGE_TYPES = {
  canvasEdge: CanvasEdge,
}

const CanvasNodeChangesContext =
  createContext<OnNodesChange<canvasNode> | null>(null)

const CanvasEdgeChangesContext =
  createContext<OnEdgesChange<canvasEdge> | null>(null)

const CanvasNodeDeleteContext =
  createContext<((nodeId: string) => void) | null>(null)

function CollaboratorAvatar({
  name,
  avatarUrl,
  cursorColor,
}: {
  name: string
  avatarUrl: string
  cursorColor: string
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?"

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-elevated bg-subtle text-xs font-semibold text-copy-primary ring-1 ring-border-subtle"
      style={{ borderColor: cursorColor }}
    >
      {avatarUrl && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt=""
          className="size-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials
      )}
    </span>
  )
}

export function CanvasEditor({
  roomId,
  onSaveStatusChange,
  onSaveErrorChange,
  onRegisterSave,
  templateImportRequest,
  onAiStatusChange,
}: CanvasEditorProps) {
  return (
    <CanvasRoom>
      <ClientSideSuspense fallback={<CanvasLoading />}>
        <CanvasFlow
          roomId={roomId}
          onSaveStatusChange={onSaveStatusChange}
          onSaveErrorChange={onSaveErrorChange}
          onRegisterSave={onRegisterSave}
          templateImportRequest={templateImportRequest}
          onAiStatusChange={onAiStatusChange}
        />
      </ClientSideSuspense>
    </CanvasRoom>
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

function CanvasFlow({
  roomId,
  onSaveStatusChange,
  onSaveErrorChange,
  onRegisterSave,
  templateImportRequest,
  onAiStatusChange,
}: {
  roomId: string
  onSaveStatusChange: (status: CanvasSaveStatus) => void
  onSaveErrorChange: (message: string | null) => void
  onRegisterSave: (saveNow: (() => void) | null) => void
  templateImportRequest?: {
    template: CanvasTemplate
    requestId: number
  } | null
  onAiStatusChange: (status: {
    status: "started" | "processing" | "complete" | "error"
    message: string
  } | null) => void
}) {
  return (
    <ReactFlowProvider>
      <CanvasFlowContent
        roomId={roomId}
        onSaveStatusChange={onSaveStatusChange}
        onSaveErrorChange={onSaveErrorChange}
        onRegisterSave={onRegisterSave}
        templateImportRequest={templateImportRequest}
        onAiStatusChange={onAiStatusChange}
      />
    </ReactFlowProvider>
  )
}

function CanvasFlowContent({
  roomId,
  onSaveStatusChange,
  onSaveErrorChange,
  onRegisterSave,
  templateImportRequest,
  onAiStatusChange,
}: {
  roomId: string
  onSaveStatusChange: (status: CanvasSaveStatus) => void
  onSaveErrorChange: (message: string | null) => void
  onRegisterSave: (saveNow: (() => void) | null) => void
  templateImportRequest?: {
    template: CanvasTemplate
    requestId: number
  } | null
  onAiStatusChange: (status: {
    status: "started" | "processing" | "complete" | "error"
    message: string
  } | null) => void
}) {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onDelete,
  } = useLiveblocksFlow<canvasNode, canvasEdge>({
    suspense: true,
    nodes: { initial: [] },
    edges: { initial: [] },
  })
  const { screenToFlowPosition, fitView } =
    useReactFlow<canvasNode, canvasEdge>()
  const viewport = useViewport()
  const undo = useUndo()
  const redo = useRedo()
  const canUndo = useCanUndo()
  const canRedo = useCanRedo()
  const nodeCounter = useRef(0)
  const lastTemplateRequestId = useRef<number | null>(null)
  const { user } = useUser()
  const [, updateMyPresence] = useMyPresence()
  const others = useOthers()
  const collaborators = others.filter((other) => other.id !== user?.id)
  useEventListener(({ event }) => {
    if (
      typeof event === "object"
      && event !== null
      && "type" in event
      && event.type === "ai-status-feed"
      && isAiStatusFeedPayload(event)
      && event.status
    ) {
      onAiStatusChange({
        status: event.status,
        message: event.text ?? "",
      })
      return
    }

    if (
      typeof event === "object"
      && event !== null
      && "type" in event
      && event.type === "design-status"
      && "status" in event
      && "message" in event
    ) {
      onAiStatusChange({
        status: event.status as "started" | "processing" | "complete" | "error",
        message: String(event.message),
      })
    }
  })
  const [canvasReady, setCanvasReady] = useState(false)
  const [canvasLoadError, setCanvasLoadError] = useState<string | null>(null)
  const autosave = useCanvasAutosave({
    projectId: roomId,
    nodes,
    edges,
    enabled:
      (canvasReady || nodes.length > 0 || edges.length > 0) &&
      canvasLoadError === null,
  })
  const deleteNode = useCallback(
    (nodeId: string) => {
      const node = nodes.find((item) => item.id === nodeId)
      if (!node) {
        return
      }

      const connectedEdges = edges.filter(
        (edge) => edge.source === nodeId || edge.target === nodeId
      )
      onDelete({ nodes: [node], edges: connectedEdges })
    },
    [edges, nodes, onDelete]
  )

  useEffect(() => {
    let cancelled = false

    if (nodes.length > 0 || edges.length > 0) {
      return () => {
        cancelled = true
      }
    }

    const loadSavedCanvas = async () => {
      const response = await fetch(`/api/projects/${roomId}/canvas`, {
        cache: "no-store",
      })

      let responseBody: unknown
      try {
        responseBody = await response.json()
      } catch {
        throw new Error(`Canvas load failed (${response.status})`)
      }

      if (!response.ok) {
        const message =
          typeof responseBody === "object" &&
          responseBody !== null &&
          "error" in responseBody &&
          typeof responseBody.error === "string"
            ? responseBody.error
            : `Canvas load failed (${response.status})`
        throw new Error(message)
      }

      if (
        typeof responseBody !== "object" ||
        responseBody === null ||
        !("canvas" in responseBody)
      ) {
        throw new Error("Canvas response has an invalid format")
      }

      const savedCanvas = responseBody.canvas
      if (savedCanvas !== null && !isCanvasSnapshot(savedCanvas)) {
        throw new Error("Saved canvas has an invalid format")
      }

      if (cancelled) {
        return
      }

      if (isCanvasSnapshot(savedCanvas)) {
        if (savedCanvas.nodes.length > 0) {
          onNodesChange(
            savedCanvas.nodes.map((item) => ({ type: "add", item }))
          )
        }
        if (savedCanvas.edges.length > 0) {
          onEdgesChange(
            savedCanvas.edges.map((item) => ({ type: "add", item }))
          )
        }
      }

      setCanvasLoadError(null)
      setCanvasReady(true)
    }

    void loadSavedCanvas().catch((error: unknown) => {
      if (!cancelled) {
        setCanvasLoadError(
          error instanceof Error
            ? error.message
            : "Saved canvas could not be loaded"
        )
      }
    })

    return () => {
      cancelled = true
    }
  }, [edges, nodes, onEdgesChange, onNodesChange, roomId])

  useEffect(() => {
    onRegisterSave(autosave.saveNow)
    return () => onRegisterSave(null)
  }, [autosave.saveNow, onRegisterSave])

  useEffect(() => {
    onSaveStatusChange(canvasLoadError ? "error" : autosave.status)
  }, [autosave.status, canvasLoadError, onSaveStatusChange])

  useEffect(() => {
    onSaveErrorChange(canvasLoadError ?? autosave.errorMessage)
  }, [autosave.errorMessage, canvasLoadError, onSaveErrorChange])

  useEffect(() => {
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }

      const isModifierPressed = event.metaKey || event.ctrlKey
      if (!isModifierPressed) {
        return
      }

      const key = event.key.toLowerCase()
      if (key === "z") {
        event.preventDefault()
        if (event.shiftKey) {
          if (canRedo) {
            redo()
          }
        } else if (canUndo) {
          undo()
        }
      } else if (key === "y" && canRedo) {
        event.preventDefault()
        redo()
      }
    }

    window.addEventListener("keydown", handleHistoryShortcut)
    return () => window.removeEventListener("keydown", handleHistoryShortcut)
  }, [canRedo, canUndo, redo, undo])

  useEffect(() => {
    if (
      !templateImportRequest
      || lastTemplateRequestId.current === templateImportRequest.requestId
    ) {
      return
    }
    lastTemplateRequestId.current = templateImportRequest.requestId

    const { template } = templateImportRequest

    if (nodes.length > 0) {
      onNodesChange(
        nodes.map((node) => ({
          type: "remove",
          id: node.id,
        }))
      )
    }
    if (edges.length > 0) {
      onEdgesChange(
        edges.map((edge) => ({
          type: "remove",
          id: edge.id,
        }))
      )
    }

    const templateNodes = template.nodes.map((node) => ({
      ...node,
      position: { ...node.position },
      style: node.style ? { ...node.style } : undefined,
      data: {
        ...node.data,
        color: { ...node.data.color },
      },
    }))
    const templateEdges = template.edges.map((edge) => ({
      ...edge,
      data: edge.data ? { ...edge.data } : undefined,
      markerEnd: edge.markerEnd
        ? typeof edge.markerEnd === "object"
          ? { ...edge.markerEnd }
          : edge.markerEnd
        : undefined,
    }))

    if (templateNodes.length > 0) {
      onNodesChange(
        templateNodes.map((item) => ({
          type: "add",
          item,
        }))
      )
    }
    if (templateEdges.length > 0) {
      onEdgesChange(
        templateEdges.map((item) => ({
          type: "add",
          item,
        }))
      )
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        void fitView({
          padding: 0.2,
          duration: 300,
          maxZoom: 1,
        })
      })
    })
  }, [
    edges,
    fitView,
    nodes,
    onEdgesChange,
    onNodesChange,
    templateImportRequest,
  ])

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()

    const payload = event.dataTransfer.getData("application/x-ghost-shape")
      || event.dataTransfer.getData("text/plain")

    if (!payload) {
      return
    }

    let shapePayload: unknown
    try {
      shapePayload = JSON.parse(payload)
    } catch {
      return
    }

    if (
      typeof shapePayload !== "object"
      || shapePayload === null
      || !("shape" in shapePayload)
      || !("width" in shapePayload)
      || !("height" in shapePayload)
    ) {
      return
    }

    const { shape, width, height } = shapePayload as {
      shape: unknown
      width: unknown
      height: unknown
    }

    if (
      typeof shape !== "string"
      || !NODE_SHAPES.includes(shape as CanvasNodeShape)
      || typeof width !== "number"
      || typeof height !== "number"
      || width <= 0
      || height <= 0
    ) {
      return
    }

    const typedShape = shape as CanvasNodeShape
    const cursorPosition = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    })
    const position = {
      x: cursorPosition.x - width / 2,
      y: cursorPosition.y - height / 2,
    }

    nodeCounter.current += 1
    const newNode: canvasNode = {
      id: `${typedShape}-${Date.now()}-${nodeCounter.current}`,
      type: "canvasNode",
      position,
      width,
      height,
      style: { width, height },
      data: {
        label: "",
        color: NODE_COLORS[0],
        shape: typedShape,
      },
    }

    onNodesChange([{ type: "add", item: newNode }])
  }

  const handleShapeDragStart = (
    event: DragEvent<HTMLButtonElement>,
    definition: ShapeDefinition
  ) => {
    const payload = JSON.stringify({
      shape: definition.shape,
      width: definition.width,
      height: definition.height,
    })
    event.dataTransfer.setData("application/x-ghost-shape", payload)
    event.dataTransfer.setData("text/plain", payload)
    event.dataTransfer.effectAllowed = "move"

    const preview = event.currentTarget.ownerDocument.getElementById(
      `shape-drag-preview-${definition.shape}`
    )
    if (preview) {
      event.dataTransfer.setDragImage(
        preview,
        definition.width / 2,
        definition.height / 2
      )
    }
  }

  const handleConnect: OnConnect = (connection) => {
    if (!connection.source || !connection.target) {
      return
    }

    const edgeId = `${connection.source}-${connection.sourceHandle ?? "none"}-${connection.target}-${connection.targetHandle ?? "none"}-${Date.now()}`
    const newEdge: canvasEdge = {
      id: edgeId,
      type: "canvasEdge",
      source: connection.source,
      sourceHandle: connection.sourceHandle,
      target: connection.target,
      targetHandle: connection.targetHandle,
      data: { label: "" },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 16,
        height: 16,
        color: "var(--text-secondary)",
      },
    }

    onEdgesChange([{ type: "add", item: newEdge }])
  }

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const cursor = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    })
    updateMyPresence({ cursor })
  }

  const handleMouseLeave = () => {
    updateMyPresence({ cursor: null })
  }

  return (
    <div
      className="relative h-full w-full"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <CanvasNodeDeleteContext.Provider value={deleteNode}>
      <CanvasNodeChangesContext.Provider value={onNodesChange}>
        <CanvasEdgeChangesContext.Provider value={onEdgesChange}>
        {canvasLoadError && (
          <div
            role="alert"
            className="absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-xl border border-state-error/40 bg-elevated px-3 py-2 text-xs text-copy-primary shadow-lg"
          >
            {canvasLoadError}. Autosave is paused.
          </div>
        )}
        <ReactFlow<canvasNode, canvasEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onDelete={onDelete}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          connectionMode={ConnectionMode.Loose}
          fitView
        >
          <Panel position="top-left" className="!m-4">
            <div
              aria-label="Canvas history"
              role="toolbar"
              className="nodrag nopan flex items-center gap-1 rounded-2xl border border-surface-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-sm"
            >
              <button
                type="button"
                className="nodrag nopan flex size-9 items-center justify-center rounded-xl text-copy-secondary transition-colors hover:bg-subtle hover:text-copy-primary disabled:pointer-events-none disabled:opacity-40"
                disabled={!canUndo}
                onClick={undo}
                aria-label="Undo"
                title="Undo (Cmd+Z)"
              >
                <Undo2 className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="nodrag nopan flex size-9 items-center justify-center rounded-xl text-copy-secondary transition-colors hover:bg-subtle hover:text-copy-primary disabled:pointer-events-none disabled:opacity-40"
                disabled={!canRedo}
                onClick={redo}
                aria-label="Redo"
                title="Redo (Cmd+Y)"
              >
                <Redo2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </Panel>
          <MiniMap />
          <Background variant={BackgroundVariant.Dots} />
          <Panel position="bottom-center" className="!m-4">
            <div
              aria-label="Shape panel"
              className="flex items-center gap-1 rounded-2xl border border-surface-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-sm"
            >
              {SHAPE_DEFINITIONS.map((definition) => {
                const Icon = definition.icon
                return (
                  <button
                    key={definition.shape}
                    type="button"
                    draggable
                    onDragStart={(event) =>
                      handleShapeDragStart(event, definition)
                    }
                    className="flex size-10 cursor-grab items-center justify-center rounded-xl text-copy-secondary transition-colors hover:bg-subtle hover:text-brand active:cursor-grabbing"
                    aria-label={`Drag ${definition.shape} onto canvas`}
                    title={definition.shape}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          </Panel>
        </ReactFlow>
        </CanvasEdgeChangesContext.Provider>
      </CanvasNodeChangesContext.Provider>
      </CanvasNodeDeleteContext.Provider>
      {collaborators.length > 0 && (
        <div
          aria-label="Active collaborators"
          className="pointer-events-none absolute right-4 top-4 z-20 flex items-center rounded-2xl border border-surface-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-sm"
        >
          <div className="flex items-center">
            {collaborators.slice(0, 5).map((other) => {
              const name = other.info?.displayName || "Collaborator"
              return (
                <span key={other.id} className="-ml-2 first:ml-0">
                  <CollaboratorAvatar
                    name={name}
                    avatarUrl={other.info?.avatarUrl || ""}
                    cursorColor={other.info?.cursorColor || "var(--accent-primary)"}
                  />
                </span>
              )
            })}
            {collaborators.length > 5 && (
              <span
                aria-label={`${collaborators.length - 5} more collaborators`}
                className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-elevated bg-subtle text-[0.65rem] font-semibold text-copy-secondary ring-1 ring-border-subtle"
              >
                +{collaborators.length - 5}
              </span>
            )}
          </div>
          <span
            aria-hidden="true"
            className="mx-2 h-6 w-px bg-border-subtle"
          />
          <div className="pointer-events-auto [&_[data-clerk-avatar-box]]:size-8">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-8",
                },
              }}
            />
          </div>
        </div>
      )}
      {!collaborators.length && (
        <div className="absolute right-4 top-4 z-20 rounded-2xl border border-surface-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-sm">
          <UserButton
            appearance={{
              elements: {
                avatarBox: "size-8",
              },
            }}
          />
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        {others
          .filter((other) => other.id !== user?.id)
          .map((other) => {
            const cursor = other.presence.cursor
            if (!cursor) {
              return null
            }

            const name = other.info?.displayName || "Collaborator"
            const color =
              other.info?.cursorColor || "var(--accent-primary)"
            const left = cursor.x * viewport.zoom + viewport.x
            const top = cursor.y * viewport.zoom + viewport.y

            return (
              <div
                key={other.id}
                className="absolute"
                style={{ left, top }}
              >
                <svg
                  width="16"
                  height="20"
                  viewBox="0 0 16 20"
                  fill="none"
                  className="drop-shadow-sm"
                  aria-hidden="true"
                  style={{ color }}
                >
                  <path
                    d="M1.5 1.5L13.5 10.5L7.5 11.5L4.5 17.5L1.5 1.5Z"
                    fill="currentColor"
                    stroke="var(--bg-elevated)"
                    strokeWidth="1"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  className="absolute left-3 top-4 flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.65rem] font-semibold leading-4 text-white shadow-sm"
                  style={{ backgroundColor: color }}
                >
                  {name}
                  {other.presence.thinking === true && (
                    <LoaderCircle
                      className="size-3 animate-spin"
                      aria-label={`${name} is thinking`}
                    />
                  )}
                </span>
              </div>
            )
          })}
      </div>
      {SHAPE_DEFINITIONS.map((definition) => (
        <div
          key={definition.shape}
          id={`shape-drag-preview-${definition.shape}`}
          aria-hidden="true"
          className="pointer-events-none fixed -left-[10000px] top-0"
          style={{ width: definition.width, height: definition.height }}
        >
          <CanvasNodeShapeVisual
            shape={definition.shape}
            color={NODE_COLORS[0]}
            selected={false}
            label=""
          />
        </div>
      ))}
    </div>
  )
}

function CanvasNode({ id, data, selected }: NodeProps<canvasNode>) {
  const onNodesChange = useContext(CanvasNodeChangesContext)
  const deleteNode = useContext(CanvasNodeDeleteContext)
  const { getNode } = useReactFlow<canvasNode, canvasEdge>()
  const labelInputRef = useRef<HTMLTextAreaElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [draftLabel, setDraftLabel] = useState(data.label)

  if (!onNodesChange) {
    throw new Error("Canvas node changes must be provided by CanvasFlowContent")
  }
  if (!deleteNode) {
    throw new Error("Canvas node deletion must be provided by CanvasFlowContent")
  }

  useEffect(() => {
    if (isEditing) {
      labelInputRef.current?.focus()
    }
  }, [isEditing])

  const handleLabelChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const label = event.currentTarget.value
    setDraftLabel(label)

    const node = getNode(id)
    if (!node) {
      return
    }

    onNodesChange([
      {
        type: "replace",
        id,
        item: {
          ...node,
          data: { ...node.data, label },
        },
      },
    ])
  }

  const handleLabelDoubleClick = () => {
    setDraftLabel(data.label)
    setIsEditing(true)
  }

  const handleLabelKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setIsEditing(false)
    }
  }

  const handleColorChange = (color: canvasNode["data"]["color"]) => {
    const node = getNode(id)
    if (!node) {
      return
    }

    onNodesChange([
      {
        type: "replace",
        id,
        item: {
          ...node,
          data: { ...node.data, color },
        },
      },
    ])
  }

  return (
    <>
      <NodeToolbar
        isVisible={selected}
        position={Position.Top}
        offset={12}
        className="nodrag nopan"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div
          aria-label="Node colors and actions"
          role="toolbar"
          className="nodrag nopan flex items-center gap-1.5 rounded-2xl border border-surface-border bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-sm"
          onPointerDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {NODE_COLORS.map((color) => {
            const isActive =
              data.color.background === color.background
              && data.color.text === color.text

            return (
              <button
                key={color.background}
                type="button"
                className="nodrag nopan size-7 rounded-full border-2 transition-[box-shadow,transform,border-color] duration-150 hover:scale-105 hover:shadow-[0_0_8px_var(--swatch-glow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70"
                style={{
                  backgroundColor: color.background,
                  borderColor: isActive ? color.text : "var(--border-subtle)",
                  boxShadow: isActive
                    ? `0 0 0 2px ${color.text}, 0 0 10px ${color.text}`
                    : undefined,
                  "--swatch-glow": color.text,
                } as CSSProperties}
                aria-label={`Set node color to ${color.background}`}
                aria-pressed={isActive}
                title={`${color.background} / ${color.text}`}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  handleColorChange(color)
                }}
                onDoubleClick={(event) => event.stopPropagation()}
              />
            )
          })}
          <span
            aria-hidden="true"
            className="mx-0.5 h-6 w-px bg-border-subtle"
          />
          <button
            type="button"
            className="nodrag nopan flex size-7 items-center justify-center rounded-full text-state-error transition-colors hover:bg-state-error/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-error/70"
            aria-label="Delete shape"
            title="Delete shape"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              deleteNode(id)
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </NodeToolbar>
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={60}
        color="var(--border-subtle)"
        handleStyle={{
          width: 8,
          height: 8,
          borderRadius: 3,
          border: "1px solid var(--border-subtle)",
          backgroundColor: "var(--bg-elevated)",
        }}
        lineStyle={{ borderWidth: 1 }}
      />
      <div className="group relative h-full w-full">
        <CanvasNodeShapeVisual
          shape={data.shape}
          color={data.color}
          selected={selected}
          label=""
        />
        {isEditing ? (
          <textarea
            ref={labelInputRef}
            className="nodrag nopan absolute inset-x-3 inset-y-2 z-10 h-[calc(100%-1rem)] w-[calc(100%-1.5rem)] resize-none overflow-auto rounded-md border border-brand/60 bg-base/70 px-2 py-1 text-center text-sm leading-5 text-copy-primary outline-none"
            aria-label="Edit node label"
            placeholder="Double-click to edit"
            value={draftLabel}
            onChange={handleLabelChange}
            onBlur={() => setIsEditing(false)}
            onKeyDown={handleLabelKeyDown}
            onDoubleClick={(event) => event.stopPropagation()}
          />
        ) : (
          <button
            type="button"
            className="nodrag nopan absolute inset-x-3 inset-y-2 z-10 flex items-center justify-center overflow-hidden bg-transparent px-2 text-center text-sm"
            style={{ color: data.label ? data.color.text : undefined }}
            aria-label={
              data.label ? `Node label: ${data.label}` : "Edit node label"
            }
            onDoubleClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              handleLabelDoubleClick()
            }}
          >
            {data.label ? (
              <span className="max-w-full truncate">{data.label}</span>
            ) : (
              <span className="text-copy-muted">Double-click to edit</span>
            )}
          </button>
        )}
        <Handle
          id="top"
          type="source"
          position={Position.Top}
          className="!size-2.5 !border-2 !border-elevated !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="right"
          type="source"
          position={Position.Right}
          className="!size-2.5 !border-2 !border-elevated !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="bottom"
          type="source"
          position={Position.Bottom}
          className="!size-2.5 !border-2 !border-elevated !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="left"
          type="source"
          position={Position.Left}
          className="!size-2.5 !border-2 !border-elevated !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
      </div>
    </>
  )
}

function CanvasEdge({
  id,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  markerEnd,
  selected,
  data,
}: EdgeProps<canvasEdge>) {
  const onEdgesChange = useContext(CanvasEdgeChangesContext)
  const { getEdge } = useReactFlow<canvasNode, canvasEdge>()
  const [isHovered, setIsHovered] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [draftLabel, setDraftLabel] = useState(data?.label ?? "")

  useEffect(() => {
    setDraftLabel(data?.label ?? "")
  }, [data?.label])

  if (!onEdgesChange) {
    throw new Error("Canvas edge changes must be provided by CanvasFlowContent")
  }

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 0,
  })

  const isActive = selected || isHovered
  const label = data?.label?.trim() ?? ""

  const saveLabel = () => {
    const edge = getEdge(id)
    if (!edge) {
      return
    }

    onEdgesChange([
      {
        type: "replace",
        id,
        item: {
          ...edge,
          data: { ...edge.data, label: draftLabel.trim() },
        },
      },
    ])
    setIsEditing(false)
  }

  const startEditing = () => {
    setDraftLabel(label)
    setIsEditing(true)
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={20}
        className="cursor-pointer"
        style={{
          stroke: isActive ? "var(--text-primary)" : "var(--text-secondary)",
          strokeWidth: 1.5,
          strokeOpacity: isActive ? 1 : 0.68,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          transition: "stroke 150ms ease, stroke-opacity 150ms ease",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onDoubleClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          startEditing()
        }}
      />
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan absolute"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
          }}
          onPointerDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {isEditing ? (
            <input
              className="nodrag nopan rounded-full border border-brand/60 bg-elevated px-2 py-1 text-center text-xs text-copy-primary outline-none"
              style={{
                width: `${Math.min(Math.max(draftLabel.length * 8 + 24, 48), 180)}px`,
              }}
              aria-label="Edit edge label"
              value={draftLabel}
              autoFocus
              onChange={(event) => setDraftLabel(event.currentTarget.value)}
              onBlur={saveLabel}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Escape") {
                  event.preventDefault()
                  event.stopPropagation()
                  saveLabel()
                }
              }}
              onDoubleClick={(event) => event.stopPropagation()}
            />
          ) : label ? (
            <button
              type="button"
              className="nodrag nopan max-w-44 truncate rounded-full border border-surface-border bg-elevated px-2 py-1 text-xs text-copy-secondary shadow-sm"
              onDoubleClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                startEditing()
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              {label}
            </button>
          ) : isActive ? (
            <button
              type="button"
              className="nodrag nopan rounded-full border border-dashed border-border-subtle bg-elevated/80 px-2 py-1 text-[0.65rem] text-copy-faint"
              onDoubleClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                startEditing()
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              Add label
            </button>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

interface CanvasNodeShapeVisualProps {
  shape: CanvasNodeShape
  color: canvasNode["data"]["color"]
  selected: boolean
  label: string
}

function CanvasNodeShapeVisual({
  shape,
  color,
  selected,
  label,
}: CanvasNodeShapeVisualProps) {
  const borderColor = selected
    ? "var(--text-secondary)"
    : "var(--border-default)"
  const isSvgShape =
    shape === "diamond" || shape === "hexagon" || shape === "cylinder"

  if (!isSvgShape) {
    const borderRadius =
      shape === "pill" || shape === "circle" ? "rounded-full" : "rounded-lg"

    return (
      <div
        className={`flex h-full w-full items-center justify-center border text-center ${borderRadius}`}
        style={{
          background: color.background,
          color: color.text,
          borderColor,
        }}
      >
        <span className="max-w-full truncate px-3 text-sm">{label}</span>
      </div>
    )
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center text-center">
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {shape === "diamond" && (
          <polygon
            points="50,3 97,50 50,97 3,50"
            fill={color.background}
            stroke={borderColor}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {shape === "hexagon" && (
          <polygon
            points="22,3 78,3 97,50 78,97 22,97 3,50"
            fill={color.background}
            stroke={borderColor}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {shape === "cylinder" && (
          <>
            <path
              d="M5 18 C5 8 95 8 95 18 V82 C95 92 5 92 5 82 Z"
              fill={color.background}
              stroke={borderColor}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            <ellipse
              cx="50"
              cy="18"
              rx="45"
              ry="10"
              fill={color.background}
              stroke={borderColor}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>
      <span
        className="relative z-10 max-w-full truncate px-3 text-sm"
        style={{ color: color.text }}
      >
        {label}
      </span>
    </div>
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
