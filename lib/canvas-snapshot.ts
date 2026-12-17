import {
  NODE_COLORS,
  NODE_SHAPES,
  type canvasEdge,
  type canvasNode,
} from "@/types/canvas"

export interface CanvasSnapshot {
  nodes: canvasNode[]
  edges: canvasEdge[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isCanvasNode(value: unknown): value is canvasNode {
  if (!isRecord(value) || !isRecord(value.position) || !isRecord(value.data)) {
    return false
  }

  const { color, label, shape } = value.data
  const isKnownColor =
    isRecord(color) &&
    NODE_COLORS.some(
      (nodeColor) =>
        nodeColor.background === color.background &&
        nodeColor.text === color.text
    )

  return (
    typeof value.id === "string" &&
    value.type === "canvasNode" &&
    typeof value.position.x === "number" &&
    Number.isFinite(value.position.x) &&
    typeof value.position.y === "number" &&
    Number.isFinite(value.position.y) &&
    typeof label === "string" &&
    typeof shape === "string" &&
    NODE_SHAPES.includes(shape as (typeof NODE_SHAPES)[number]) &&
    isKnownColor
  )
}

function isCanvasEdge(value: unknown): value is canvasEdge {
  if (!isRecord(value)) {
    return false
  }

  const edgeData = value.data

  return (
    typeof value.id === "string" &&
    value.type === "canvasEdge" &&
    typeof value.source === "string" &&
    typeof value.target === "string" &&
    (edgeData === undefined ||
      (isRecord(edgeData) && typeof edgeData.label === "string"))
  )
}

export function isCanvasSnapshot(value: unknown): value is CanvasSnapshot {
  return (
    isRecord(value) &&
    Array.isArray(value.nodes) &&
    value.nodes.every(isCanvasNode) &&
    Array.isArray(value.edges) &&
    value.edges.every(isCanvasEdge)
  )
}
