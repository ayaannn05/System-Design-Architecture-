import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getLiveblocksClient } from "@/lib/liveblocks";
import { mutateFlow } from "@liveblocks/react-flow/node";
import { generateText, tool } from "ai";
import { logger, task } from "@trigger.dev/sdk";
import { MarkerType } from "@xyflow/react";
import { z } from "zod";

import {
  NODE_COLORS,
  NODE_SHAPES,
  type CanvasNodeColor,
  type CanvasNodeShape,
  type canvasEdge,
  type canvasNode,
} from "@/types/canvas";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface DesignAgentPayload {
  prompt: string;
  roomId: string;
}

interface AiStatusEvent {
  type: "design-status";
  status: "started" | "processing" | "complete" | "error";
  message: string;
  runId?: string;
}

type ToolCall = {
  toolName: string;
  input: Record<string, unknown>;
};

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const AI_USER_ID = "ghost-ai";

const AI_USER_INFO = {
  name: "Ghost AI",
  avatar: "",
  color: "#6457F9",
  displayName: "Ghost AI",
  avatarUrl: "",
  cursorColor: "#6457F9",
};

const DEFAULT_NODE_WIDTH = 180;
const DEFAULT_NODE_HEIGHT = 100;

const MIN_NODE_WIDTH = 120;
const MAX_NODE_WIDTH = 360;

const MIN_NODE_HEIGHT = 84;
const MAX_NODE_HEIGHT = 260;

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeShape(value: unknown): value is CanvasNodeShape {
  return (
    typeof value === "string" &&
    NODE_SHAPES.some((shape) => shape === value)
  );
}

function isNodeColor(value: unknown): value is CanvasNodeColor {
  if (!isObject(value)) return false;

  return NODE_COLORS.some(
    (color) =>
      color.background === value.background &&
      color.text === value.text
  );
}

function findNodeColor(index: number): CanvasNodeColor {
  const safeIndex = Math.max(
    0,
    Math.min(Math.round(index), NODE_COLORS.length - 1)
  );

  return NODE_COLORS[safeIndex];
}

function clampPosition(value: number): number {
  return Math.max(0, value);
}

function clampWidth(value: number): number {
  return Math.max(MIN_NODE_WIDTH, Math.min(MAX_NODE_WIDTH, value));
}

function clampHeight(value: number): number {
  return Math.max(MIN_NODE_HEIGHT, Math.min(MAX_NODE_HEIGHT, value));
}

// --------------------------------------------------
// AI SYSTEM PROMPT
// --------------------------------------------------

function buildSystemPrompt(): string {
  const colorGuide = NODE_COLORS.map(
    (color, index) =>
      `${index}: background=${color.background}, text=${color.text}`
  ).join("\n");

  return `
You are Ghost AI, an expert software architect and system design engineer.

Your job is to transform a user's software requirements into a clear,
professional, technically accurate architecture diagram on a collaborative canvas.

You interact with the canvas ONLY through the available tools.

==================================================
1. AVAILABLE NODE SHAPES
==================================================

Use these exact shapes:

- rectangle:
  Backend services, APIs, microservices, frontend components,
  application servers and business logic.

- cylinder:
  Databases, caches, persistent storage and data warehouses.

- hexagon:
  External services, third-party APIs, payment gateways,
  authentication providers and external systems.

- circle:
  Users, entry points, triggers and events.

- diamond:
  Decision gateways, conditions and routing logic.

- pill:
  Background jobs, processes, workflows and asynchronous tasks.

==================================================
2. COLOR PALETTE
==================================================

Available color indexes:

${colorGuide}

Recommended mapping:

- 0: Neutral / generic components
- 1: APIs, backend services and application servers
- 2: Authentication, security and identity
- 3: Message queues and asynchronous communication
- 4: Critical components and error handling
- 5: Frontend and user-facing interfaces
- 6: Successful processes and CDN
- 7: Databases, storage and data infrastructure

Choose colors consistently based on component responsibility.

==================================================
3. LAYOUT RULES
==================================================

Create diagrams that are clean, organized and easy to understand.

Starting position:
- Start around x=100, y=80.

Spacing:
- Horizontal spacing between sibling nodes: 240-280 pixels.
- Vertical spacing between rows: 160-200 pixels.
- Avoid overlapping nodes.
- Maintain consistent alignment.

Flow direction:
- Prefer left-to-right architecture flows.
- Use top-to-bottom positioning for sequential workflows.
- Place users and external entry points on the left.
- Place databases and persistent storage toward the right
  or underneath the services that use them.

Group related components logically.

Do not randomly position nodes.

==================================================
4. ARCHITECTURE GENERATION RULES
==================================================

- Generate approximately 5-12 nodes for a normal architecture.
- Use more nodes only when the user's requirements justify them.
- Every node must have a meaningful label.
- Use short, descriptive node IDs.
- Node IDs must be unique.
- Edge IDs must be unique.
- Every connection must represent a meaningful data or request flow.
- Avoid unnecessary connections.
- Do not create disconnected components unless architecturally justified.
- Include databases where persistent storage is required.
- Include authentication when user accounts or protected resources exist.
- Include external integrations when required.
- Show the direction of communication using directed edges.

Examples of node IDs:

- frontend
- api-gateway
- auth-service
- user-service
- product-service
- order-service
- payment-service
- user-database
- redis-cache

Examples of edge IDs:

- edge-frontend-api
- edge-api-auth
- edge-order-database

==================================================
5. EXISTING CANVAS RULES
==================================================

You will receive the current canvas state.

If the canvas is empty:
- Generate a complete architecture.

If the canvas already contains nodes:
- Understand the existing architecture first.
- Preserve existing nodes and connections.
- Add only the components required by the user.
- Modify existing components when requested.
- Delete components only when explicitly requested.
- Do not recreate the entire architecture unnecessarily.

When modifying existing nodes:
- Use their existing IDs.
- Do not generate duplicate IDs.

==================================================
6. TOOL USAGE
==================================================

Available tools:

- addNode
- moveNode
- resizeNode
- updateNodeData
- deleteNode
- addEdge
- deleteEdge
- finalizeDesign

Use addNode for every new component.

Use addEdge to connect related components.

Use moveNode and resizeNode when modifying existing layouts.

Use updateNodeData to change labels, shapes or colors.

Use deleteNode and deleteEdge only when required.

IMPORTANT:
- All node IDs must be unique.
- All edge IDs must be unique.
- Never create an edge connecting nonexistent nodes.
- Never invent IDs for existing nodes.
- Use valid shape and color indexes.

==================================================
7. FINALIZATION
==================================================

After completing all canvas operations:

Call finalizeDesign LAST.

Provide a concise 1-3 sentence summary describing:

- What architecture was created or modified.
- Its main components.
- The overall request/data flow.

Do not call finalizeDesign before completing the other operations.

Your output must consist of tool calls, not JSON text or Markdown documentation.
`;
}

// --------------------------------------------------
// CANVAS TOOLS
// --------------------------------------------------

const canvasTools = {

  // ADD NODE
  addNode: tool({
    description: "Add a new component to the architecture canvas.",

    inputSchema: z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      shape: z.enum(NODE_SHAPES),
      colorIndex: z.number().int().min(0).max(NODE_COLORS.length - 1),
      x: z.number(),
      y: z.number(),
      width: z.number().positive().optional(),
      height: z.number().positive().optional(),
    }),
  }),

  // MOVE NODE
  moveNode: tool({
    description: "Move an existing node to another position.",

    inputSchema: z.object({
      id: z.string(),
      x: z.number(),
      y: z.number(),
    }),
  }),

  // RESIZE NODE
  resizeNode: tool({
    description: "Change the width and height of an existing node.",

    inputSchema: z.object({
      id: z.string(),
      width: z.number().positive(),
      height: z.number().positive(),
    }),
  }),

  // UPDATE NODE
  updateNodeData: tool({
    description: "Update an existing node's label, shape or color.",

    inputSchema: z.object({
      id: z.string(),
      label: z.string().optional(),
      shape: z.enum(NODE_SHAPES).optional(),
      colorIndex: z.number().int().min(0).max(NODE_COLORS.length - 1).optional(),
    }),
  }),

  // DELETE NODE
  deleteNode: tool({
    description: "Delete an existing node and its connected edges.",

    inputSchema: z.object({
      id: z.string(),
    }),
  }),

  // ADD EDGE
  addEdge: tool({
    description: "Create a directed connection between two existing nodes.",

    inputSchema: z.object({
      id: z.string(),
      source: z.string(),
      target: z.string(),
      label: z.string().optional(),
    }),
  }),

  // DELETE EDGE
  deleteEdge: tool({
    description: "Remove an existing connection between nodes.",

    inputSchema: z.object({
      id: z.string(),
    }),
  }),

  // FINALIZE
  finalizeDesign: tool({
    description:
      "Finish the architecture design and provide a summary. Always call this last.",

    inputSchema: z.object({
      summary: z.string().min(1),
    }),
  }),
};

// --------------------------------------------------
// APPLY TOOL CALLS
// --------------------------------------------------

function applyToolCall(
  call: ToolCall,
  flow: {
    nodes: readonly canvasNode[];
    edges: readonly canvasEdge[];
    addNode: (node: canvasNode) => void;
    addEdge: (edge: canvasEdge) => void;
    updateNode: (id: string, update: Record<string, unknown>) => void;
    updateNodeData: (
      id: string,
      update: (data: canvasNode["data"]) => canvasNode["data"]
    ) => void;
    removeNode: (id: string) => void;
    removeEdge: (id: string) => void;
    removeEdges: (ids: string[]) => void;
    getNode: (id: string) => canvasNode | undefined;
  }
) {
  const action = call.toolName;
  const input = call.input;

  switch (action) {

    // ----------------------------------------------
    // ADD NODE
    // ----------------------------------------------

    case "addNode": {
      const {
        id,
        label,
        shape,
        colorIndex,
        x,
        y,
        width,
        height,
      } = input as {
        id: string;
        label: string;
        shape: CanvasNodeShape;
        colorIndex: number;
        x: number;
        y: number;
        width?: number;
        height?: number;
      };

      if (flow.getNode(id)) {
        logger.warn("Node already exists", { id });
        break;
      }

      const safeWidth = clampWidth(width ?? DEFAULT_NODE_WIDTH);
      const safeHeight = clampHeight(height ?? DEFAULT_NODE_HEIGHT);

      flow.addNode({
        id,
        type: "canvasNode",
        position: {
          x: clampPosition(x),
          y: clampPosition(y),
        },
        width: safeWidth,
        height: safeHeight,
        style: {
          width: safeWidth,
          height: safeHeight,
        },
        data: {
          label,
          shape,
          color: findNodeColor(colorIndex),
        },
      } as canvasNode);

      break;
    }

    // ----------------------------------------------
    // MOVE NODE
    // ----------------------------------------------

    case "moveNode": {
      const { id, x, y } = input as {
        id: string;
        x: number;
        y: number;
      };

      if (!flow.getNode(id)) break;

      flow.updateNode(id, {
        position: {
          x: clampPosition(x),
          y: clampPosition(y),
        },
      });

      break;
    }

    // ----------------------------------------------
    // RESIZE NODE
    // ----------------------------------------------

    case "resizeNode": {
      const { id, width, height } = input as {
        id: string;
        width: number;
        height: number;
      };

      const node = flow.getNode(id);

      if (!node) break;

      const safeWidth = clampWidth(width);
      const safeHeight = clampHeight(height);

      flow.updateNode(id, {
        width: safeWidth,
        height: safeHeight,
        style: {
          ...node.style,
          width: safeWidth,
          height: safeHeight,
        },
      });

      break;
    }

    // ----------------------------------------------
    // UPDATE NODE DATA
    // ----------------------------------------------

    case "updateNodeData": {
      const { id, label, shape, colorIndex } = input as {
        id: string;
        label?: string;
        shape?: CanvasNodeShape;
        colorIndex?: number;
      };

      if (!flow.getNode(id)) break;

      flow.updateNodeData(id, (data) => ({
        ...data,

        ...(label !== undefined ? { label } : {}),

        ...(shape !== undefined ? { shape } : {}),

        ...(colorIndex !== undefined
          ? { color: findNodeColor(colorIndex) }
          : {}),
      }));

      break;
    }

    // ----------------------------------------------
    // DELETE NODE
    // ----------------------------------------------

    case "deleteNode": {
      const { id } = input as {
        id: string;
      };

      if (!flow.getNode(id)) break;

      const connectedEdges = flow.edges.filter(
        (edge) => edge.source === id || edge.target === id
      );

      flow.removeEdges(
        connectedEdges.map((edge) => edge.id)
      );

      flow.removeNode(id);

      break;
    }

    // ----------------------------------------------
    // ADD EDGE
    // ----------------------------------------------

    case "addEdge": {
      const { id, source, target, label } = input as {
        id: string;
        source: string;
        target: string;
        label?: string;
      };

      if (flow.edges.some((edge) => edge.id === id)) {
        logger.warn("Edge already exists", { id });
        break;
      }

      if (!flow.getNode(source) || !flow.getNode(target)) {
        logger.warn("Edge references a missing node", {
          id,
          source,
          target,
        });
        break;
      }

      flow.addEdge({
        id,
        type: "canvasEdge",
        source,
        target,
        data: {
          label: label ?? "",
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: "var(--text-secondary)",
        },
      } as canvasEdge);

      break;
    }

    // ----------------------------------------------
    // DELETE EDGE
    // ----------------------------------------------

    case "deleteEdge": {
      const { id } = input as {
        id: string;
      };

      flow.removeEdge(id);

      break;
    }
  }
}

// --------------------------------------------------
// DESIGN AGENT
// --------------------------------------------------

export const designAgent = task({

  id: "design-agent",

  retry: {
    maxAttempts: 2,
  },

  run: async (payload: DesignAgentPayload, { ctx }) => {

    const liveblocks = getLiveblocksClient();

    const runId = ctx.run.id;

    // ----------------------------------------------
    // STATUS EVENTS
    // ----------------------------------------------

    const publishStatus = async (
      status: AiStatusEvent["status"],
      message: string
    ) => {

      const event: AiStatusEvent = {
        type: "design-status",
        status,
        message,
        runId,
      };

      await liveblocks.broadcastEvent(
        payload.roomId,
        event
      );

      await liveblocks.broadcastEvent(payload.roomId, {
        type: "ai-status-feed",
        status,
        text: message,
      });
    };

    // ----------------------------------------------
    // AI PRESENCE
    // ----------------------------------------------

    const setAiPresence = async (
      thinking: boolean,
      cursor = { x: 500, y: 300 }
    ) => {

      await liveblocks.setPresence(payload.roomId, {
        userId: AI_USER_ID,

        data: {
          cursor: thinking ? cursor : null,
          thinking,
        },

        userInfo: AI_USER_INFO,

        ttl: 120,
      });
    };

    try {

      // --------------------------------------------
      // START
      // --------------------------------------------

      await setAiPresence(true);

      await publishStatus(
        "started",
        "Ghost AI started working on your design."
      );

      // --------------------------------------------
      // GET CURRENT CANVAS
      // --------------------------------------------

      let snapshot: {
        nodes: readonly canvasNode[];
        edges: readonly canvasEdge[];
      } = {
        nodes: [],
        edges: [],
      };

      await mutateFlow<canvasNode, canvasEdge>(
        {
          client: liveblocks,
          roomId: payload.roomId,
        },

        (flow) => {
          snapshot = flow.toJSON();
        }
      );

      // --------------------------------------------
      // PROCESSING
      // --------------------------------------------

      await setAiPresence(true, {
        x: 620,
        y: 360,
      });

      await publishStatus(
        "processing",
        "Ghost AI is analyzing your architecture requirements."
      );

      // --------------------------------------------
      // GEMINI API
      // --------------------------------------------

      const googleApiKey = process.env.GOOGLE_AI_API_KEY;

      if (!googleApiKey) {
        throw new Error(
          "GOOGLE_AI_API_KEY is not configured."
        );
      }

      const google = createGoogleGenerativeAI({
        apiKey: googleApiKey,
      });

      // --------------------------------------------
      // GENERATE ARCHITECTURE USING TOOL CALLING
      // --------------------------------------------

      const result = await generateText({

        model: google("gemini-3.5-flash-lite"),

        system: buildSystemPrompt(),

        prompt: `
USER REQUEST:
${payload.prompt}

CURRENT CANVAS STATE:
${JSON.stringify(snapshot, null, 2)}

Analyze the user's request carefully.

Generate or modify the architecture using the available tools.

Preserve existing components unless the user explicitly requests their removal.

Complete all required operations and call finalizeDesign last.
        `,

        tools: canvasTools,

        toolChoice: "required",

        temperature: 0.2,
      });

      // --------------------------------------------
      // EXTRACT TOOL CALLS
      // --------------------------------------------

      const toolCalls = result.steps.flatMap(
        (step) => step.toolCalls
      ) as ToolCall[];

      const actionCalls = toolCalls.filter(
        (call) => call.toolName !== "finalizeDesign"
      );

      const finalizeCall = toolCalls.find(
        (call) => call.toolName === "finalizeDesign"
      );

      const summary =
        typeof finalizeCall?.input?.summary === "string"
          ? finalizeCall.input.summary
          : "Architecture updates completed successfully.";

      // --------------------------------------------
      // VALIDATE ACTIONS
      // --------------------------------------------

      if (actionCalls.length === 0) {
        throw new Error(
          "Gemini did not generate any canvas operations."
        );
      }

      // --------------------------------------------
      // APPLY ACTIONS
      // --------------------------------------------

      await publishStatus(
        "processing",
        `Ghost AI is applying ${actionCalls.length} canvas update(s).`
      );

      await mutateFlow<canvasNode, canvasEdge>(
        {
          client: liveblocks,
          roomId: payload.roomId,
        },

        (flow) => {

          for (const call of actionCalls) {

            try {
              applyToolCall(call, flow);
            } catch (error) {

              logger.warn("Canvas action failed", {
                toolName: call.toolName,
                error:
                  error instanceof Error
                    ? error.message
                    : "Unknown error",
              });

            }

          }

        }
      );

      // --------------------------------------------
      // COMPLETE
      // --------------------------------------------

      await publishStatus(
        "complete",
        summary
      );

      logger.info("Design agent completed", {
        roomId: payload.roomId,
        promptLength: payload.prompt.length,
        actionCount: actionCalls.length,
        runId,
      });

      return {
        success: true,
        roomId: payload.roomId,
        actionCount: actionCalls.length,
        summary,
      };

    } catch (error) {

      // --------------------------------------------
      // ERROR HANDLING
      // --------------------------------------------

      const message =
        error instanceof Error
          ? error.message
          : "Ghost AI could not update the design.";

      logger.error("Design agent failed", {
        roomId: payload.roomId,
        error: message,
        runId,
      });

      await publishStatus(
        "error",
        `Ghost AI encountered an error: ${message}`
      );

      throw error;

    } finally {

      // --------------------------------------------
      // CLEAR AI PRESENCE
      // --------------------------------------------

      try {

        await setAiPresence(false);

      } catch (error) {

        logger.warn("Could not clear Ghost AI presence", {
          roomId: payload.roomId,

          error:
            error instanceof Error
              ? error.message
              : "Unknown error",
        });

      }

    }

  },

});