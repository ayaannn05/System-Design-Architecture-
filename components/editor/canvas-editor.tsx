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
  Handle,
  MiniMap,
  NodeResizer,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type OnNodesChange,
  type NodeProps,
} from "@xyflow/react"
import {
  Circle,
  Cylinder,
  Diamond,
  Hexagon,
  Pill,
  RectangleHorizontal,
} from "lucide-react"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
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

interface CanvasEditorProps {
  roomId: string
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

const CanvasNodeChangesContext =
  createContext<OnNodesChange<canvasNode> | null>(null)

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
  return (
    <ReactFlowProvider>
      <CanvasFlowContent />
    </ReactFlowProvider>
  )
}

function CanvasFlowContent() {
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
  const { screenToFlowPosition } = useReactFlow<canvasNode, canvasEdge>()
  const nodeCounter = useRef(0)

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
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    })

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

  return (
    <div
      className="h-full w-full"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <CanvasNodeChangesContext.Provider value={onNodesChange}>
        <ReactFlow<canvasNode, canvasEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDelete={onDelete}
          connectionMode={ConnectionMode.Loose}
          fitView
        >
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
      </CanvasNodeChangesContext.Provider>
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
  const { getNode } = useReactFlow<canvasNode, canvasEdge>()
  const labelInputRef = useRef<HTMLTextAreaElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [draftLabel, setDraftLabel] = useState(data.label)

  if (!onNodesChange) {
    throw new Error("Canvas node changes must be provided by CanvasFlowContent")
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

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setIsEditing(false)
    }
  }

  return (
    <>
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
          className="!size-2 !border-2 !border-copy-primary !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="right"
          type="source"
          position={Position.Right}
          className="!size-2 !border-2 !border-copy-primary !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="bottom"
          type="source"
          position={Position.Bottom}
          className="!size-2 !border-2 !border-copy-primary !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
        <Handle
          id="left"
          type="source"
          position={Position.Left}
          className="!size-2 !border-2 !border-copy-primary !bg-copy-primary opacity-0 transition-opacity group-hover:opacity-100"
        />
      </div>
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
