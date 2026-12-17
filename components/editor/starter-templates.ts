import { MarkerType } from "@xyflow/react"

import {
  NODE_COLORS,
  type CanvasNodeShape,
  type canvasEdge,
  type canvasNode,
} from "@/types/canvas"

export interface CanvasTemplate {
  id: string
  name: string
  description: string
  nodes: canvasNode[]
  edges: canvasEdge[]
}

function createTemplateNode({
  id,
  label,
  shape,
  x,
  y,
  width = 180,
  height = 100,
  color = NODE_COLORS[0],
}: {
  id: string
  label: string
  shape: CanvasNodeShape
  x: number
  y: number
  width?: number
  height?: number
  color?: canvasNode["data"]["color"]
}): canvasNode {
  return {
    id,
    type: "canvasNode",
    position: { x, y },
    width,
    height,
    style: { width, height },
    data: { label, shape, color },
  }
}

function createTemplateEdge(
  id: string,
  source: string,
  target: string,
  label = ""
): canvasEdge {
  return {
    id,
    type: "canvasEdge",
    source,
    sourceHandle: "right",
    target,
    targetHandle: "left",
    data: { label },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 16,
      height: 16,
      color: "var(--text-secondary)",
    },
  }
}

export const CANVAS_TEMPLATES: readonly CanvasTemplate[] = [
  {
    id: "microservices",
    name: "Microservices",
    description:
      "API Gateway routes traffic to isolated services, each backed by a dedicated database and connected via a shared message bus.",
    nodes: [
      createTemplateNode({
        id: "micro-client",
        label: "Clients",
        shape: "pill",
        x: 0,
        y: 180,
        color: NODE_COLORS[1],
      }),
      createTemplateNode({
        id: "micro-gateway",
        label: "API Gateway",
        shape: "hexagon",
        x: 260,
        y: 180,
        width: 160,
        height: 100,
        color: NODE_COLORS[2],
      }),
      createTemplateNode({
        id: "micro-orders",
        label: "Orders",
        shape: "rectangle",
        x: 500,
        y: 40,
        color: NODE_COLORS[6],
      }),
      createTemplateNode({
        id: "micro-payments",
        label: "Payments",
        shape: "rectangle",
        x: 500,
        y: 180,
        color: NODE_COLORS[3],
      }),
      createTemplateNode({
        id: "micro-users",
        label: "Users",
        shape: "rectangle",
        x: 500,
        y: 320,
        color: NODE_COLORS[4],
      }),
      createTemplateNode({
        id: "micro-database",
        label: "Databases",
        shape: "cylinder",
        x: 800,
        y: 180,
        width: 140,
        height: 100,
        color: NODE_COLORS[7],
      }),
    ],
    edges: [
      createTemplateEdge("micro-client-gateway", "micro-client", "micro-gateway"),
      createTemplateEdge("micro-gateway-orders", "micro-gateway", "micro-orders", "Route"),
      createTemplateEdge("micro-gateway-payments", "micro-gateway", "micro-payments", "Route"),
      createTemplateEdge("micro-gateway-users", "micro-gateway", "micro-users", "Route"),
      createTemplateEdge("micro-orders-database", "micro-orders", "micro-database"),
      createTemplateEdge("micro-payments-database", "micro-payments", "micro-database"),
      createTemplateEdge("micro-users-database", "micro-users", "micro-database"),
    ],
  },
  {
    id: "cicd",
    name: "CI/CD Pipeline",
    description:
      "End-to-end delivery from source commit through build, test, containerisation, and staged deployment to production.",
    nodes: [
      createTemplateNode({
        id: "cicd-source",
        label: "Source",
        shape: "pill",
        x: 0,
        y: 180,
        color: NODE_COLORS[1],
      }),
      createTemplateNode({
        id: "cicd-build",
        label: "Build",
        shape: "rectangle",
        x: 260,
        y: 180,
        color: NODE_COLORS[2],
      }),
      createTemplateNode({
        id: "cicd-test",
        label: "Test",
        shape: "diamond",
        x: 520,
        y: 140,
        width: 180,
        height: 180,
        color: NODE_COLORS[3],
      }),
      createTemplateNode({
        id: "cicd-staging",
        label: "Staging",
        shape: "hexagon",
        x: 780,
        y: 180,
        width: 160,
        height: 100,
        color: NODE_COLORS[6],
      }),
      createTemplateNode({
        id: "cicd-production",
        label: "Production",
        shape: "cylinder",
        x: 1040,
        y: 180,
        width: 140,
        height: 100,
        color: NODE_COLORS[7],
      }),
    ],
    edges: [
      createTemplateEdge("cicd-source-build", "cicd-source", "cicd-build", "Commit"),
      createTemplateEdge("cicd-build-test", "cicd-build", "cicd-test"),
      createTemplateEdge("cicd-test-staging", "cicd-test", "cicd-staging", "Pass"),
      createTemplateEdge("cicd-staging-production", "cicd-staging", "cicd-production", "Promote"),
    ],
  },
  {
    id: "event-driven",
    name: "Event-Driven System",
    description:
      "Producers publish events to a central bus. Independent consumers handle emails, push notifications, analytics, and error queues.",
    nodes: [
      createTemplateNode({
        id: "event-api",
        label: "API",
        shape: "pill",
        x: 0,
        y: 180,
        color: NODE_COLORS[1],
      }),
      createTemplateNode({
        id: "event-publisher",
        label: "Publisher",
        shape: "rectangle",
        x: 260,
        y: 180,
        color: NODE_COLORS[2],
      }),
      createTemplateNode({
        id: "event-bus",
        label: "Event Bus",
        shape: "hexagon",
        x: 520,
        y: 180,
        width: 160,
        height: 100,
        color: NODE_COLORS[3],
      }),
      createTemplateNode({
        id: "event-worker",
        label: "Worker",
        shape: "rectangle",
        x: 760,
        y: 40,
        color: NODE_COLORS[6],
      }),
      createTemplateNode({
        id: "event-search",
        label: "Search",
        shape: "rectangle",
        x: 760,
        y: 180,
        color: NODE_COLORS[4],
      }),
      createTemplateNode({
        id: "event-store",
        label: "Event Store",
        shape: "cylinder",
        x: 760,
        y: 320,
        width: 140,
        height: 100,
        color: NODE_COLORS[7],
      }),
    ],
    edges: [
      createTemplateEdge("event-api-publisher", "event-api", "event-publisher"),
      createTemplateEdge("event-publisher-bus", "event-publisher", "event-bus", "Publish"),
      createTemplateEdge("event-bus-worker", "event-bus", "event-worker"),
      createTemplateEdge("event-bus-search", "event-bus", "event-search"),
      createTemplateEdge("event-bus-store", "event-bus", "event-store"),
    ],
  },
] as const
