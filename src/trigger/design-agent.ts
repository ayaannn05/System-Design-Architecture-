import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getLiveblocksClient } from "@/lib/liveblocks";
import { mutateFlow } from "@liveblocks/react-flow/node";
import { generateText } from "ai";
import { logger, task } from "@trigger.dev/sdk";
import { MarkerType } from "@xyflow/react";

import {
  NODE_COLORS,
  NODE_SHAPES,
  type CanvasNodeColor,
  type CanvasNodeShape,
  type canvasEdge,
  type canvasNode,
} from "@/types/canvas";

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

interface DesignAction {
  action:
    | "add_node"
    | "move_node"
    | "resize_node"
    | "update_node_data"
    | "delete_node"
    | "add_edge"
    | "delete_edge";
  [key: string]: unknown;
}

const AI_USER_ID = "ghost-ai";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeShape(value: unknown): value is CanvasNodeShape {
  return typeof value === "string" && NODE_SHAPES.some((shape) => shape === value);
}

function isNodeColor(value: unknown): value is CanvasNodeColor {
  if (!isObject(value)) {
    return false;
  }

  return NODE_COLORS.some(
    (color) =>
      color.background === value.background && color.text === value.text
  );
}

function findNodeColor(value: unknown): CanvasNodeColor {
  if (isNodeColor(value)) {
    return value;
  }
  return NODE_COLORS[0];
}

function extractActions(text: string): DesignAction[] {
  let jsonText = text.trim();
  const fenced = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    jsonText = fenced[1].trim();
  }

  const firstBracket = jsonText.indexOf("[");
  const lastBracket = jsonText.lastIndexOf("]");
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    jsonText = jsonText.slice(firstBracket, lastBracket + 1);
  }

  const parsed: unknown = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error("Gemini returned an invalid action list");
  }

  return parsed.filter(
    (item): item is DesignAction =>
      isObject(item) &&
      typeof item.action === "string" &&
      [
        "add_node",
        "move_node",
        "resize_node",
        "update_node_data",
        "delete_node",
        "add_edge",
        "delete_edge",
      ].includes(item.action)
  );
}

export const designAgent = task({
  id: "design-agent",
  run: async (payload: DesignAgentPayload, { ctx }) => {
    const liveblocks = getLiveblocksClient();
    const runId = ctx.run.id;

    const publishStatus = async (
      status: AiStatusEvent["status"],
      message: string
    ) => {
      await liveblocks.broadcastEvent(payload.roomId, {
        type: "design-status",
        status,
        message,
        runId,
      } satisfies AiStatusEvent);
    };

    const setAiPresence = async (thinking: boolean, cursor = { x: 500, y: 300 }) => {
      await liveblocks.setPresence(payload.roomId, {
        userId: AI_USER_ID,
        data: {
          cursor: thinking ? cursor : null,
          thinking,
        },
        userInfo: {
          name: "Ghost AI",
          avatar: "",
          color: "#6457F9",
          displayName: "Ghost AI",
          avatarUrl: "",
          cursorColor: "#6457F9",
        },
        ttl: 120,
      });
    };

    try {
      await setAiPresence(true);
      await publishStatus("started", "Ghost AI started working on your design.");

      let snapshot: { nodes: readonly canvasNode[]; edges: readonly canvasEdge[] } =
        { nodes: [], edges: [] };

      await mutateFlow<canvasNode, canvasEdge>(
        { client: liveblocks, roomId: payload.roomId },
        (flow) => {
          snapshot = flow.toJSON();
        }
      );

      await setAiPresence(true, { x: 620, y: 360 });
      await publishStatus("processing", "Ghost AI is interpreting the architecture.");

      const googleApiKey = process.env.GOOGLE_AI_API_KEY;
      if (!googleApiKey) {
        throw new Error("GOOGLE_AI_API_KEY is not configured for the design agent.");
      }

      const result = await generateText({
        model: createGoogleGenerativeAI({ apiKey: googleApiKey })(
          "gemini-3.5-flash"
        ),
        system: `You are an architecture diagram assistant. Interpret the user's prompt and return ONLY a JSON array of canvas actions.

Allowed actions:
- {"action":"add_node","id":"node-id","position":{"x":0,"y":0},"width":180,"height":100,"label":"API Gateway","shape":"rectangle","color":{"background":"#10233D","text":"#52A8FF"}}
- {"action":"move_node","id":"node-id","position":{"x":0,"y":0}}
- {"action":"resize_node","id":"node-id","width":180,"height":100}
- {"action":"update_node_data","id":"node-id","label":"New label","shape":"pill","color":{"background":"#10233D","text":"#52A8FF"}}
- {"action":"delete_node","id":"node-id"}
- {"action":"add_edge","id":"edge-id","source":"source-node-id","target":"target-node-id","label":"HTTPS"}
- {"action":"delete_edge","id":"edge-id"}

Allowed shapes: rectangle, diamond, circle, pill, cylinder, hexagon.
Allowed colors: ${JSON.stringify(NODE_COLORS)}.
Use 180-220px separation, align nodes on a grid, keep x/y non-negative, and avoid overlapping nodes.
For a full design, create a connected, readable architecture rather than isolated nodes.
Preserve existing nodes unless the prompt asks to modify or replace them.
Do not include markdown or comments.`,
        prompt: `User prompt:\n${payload.prompt}\n\nCurrent canvas:\n${JSON.stringify(snapshot)}`,
        temperature: 0.2,
      });

      const actions = extractActions(result.text);
      if (actions.length === 0) {
        throw new Error("Gemini did not produce any supported canvas actions");
      }

      await publishStatus(
        "processing",
        `Ghost AI is applying ${actions.length} canvas update${actions.length === 1 ? "" : "s"}.`
      );

      await mutateFlow<canvasNode, canvasEdge>(
        { client: liveblocks, roomId: payload.roomId },
        (flow) => {
          for (const action of actions) {
            switch (action.action) {
              case "add_node": {
                if (typeof action.id !== "string") break;
                const position =
                  isObject(action.position) &&
                  typeof action.position.x === "number" &&
                  typeof action.position.y === "number"
                    ? {
                        x: Math.max(0, action.position.x),
                        y: Math.max(0, action.position.y),
                      }
                    : { x: 100 + flow.nodes.length * 220, y: 100 };
                const width =
                  typeof action.width === "number"
                    ? Math.max(120, Math.min(360, action.width))
                    : 180;
                const height =
                  typeof action.height === "number"
                    ? Math.max(84, Math.min(260, action.height))
                    : 100;
                const shape = isNodeShape(action.shape) ? action.shape : "rectangle";

                flow.addNode({
                  id: action.id,
                  type: "canvasNode",
                  position,
                  width,
                  height,
                  style: { width, height },
                  data: {
                    label: typeof action.label === "string" ? action.label : "",
                    shape,
                    color: findNodeColor(action.color),
                  },
                });
                break;
              }
              case "move_node": {
                if (
                  typeof action.id !== "string" ||
                  !isObject(action.position) ||
                  typeof action.position.x !== "number" ||
                  typeof action.position.y !== "number"
                ) break;
                flow.updateNode(action.id, {
                  position: {
                    x: Math.max(0, action.position.x),
                    y: Math.max(0, action.position.y),
                  },
                });
                break;
              }
              case "resize_node": {
                if (typeof action.id !== "string") break;
                const width =
                  typeof action.width === "number"
                    ? Math.max(120, Math.min(360, action.width))
                    : undefined;
                const height =
                  typeof action.height === "number"
                    ? Math.max(84, Math.min(260, action.height))
                    : undefined;
                if (width === undefined && height === undefined) break;
                flow.updateNode(action.id, (node) => ({
                  ...node,
                  width: width ?? node.width,
                  height: height ?? node.height,
                  style: {
                    ...node.style,
                    ...(width !== undefined ? { width } : {}),
                    ...(height !== undefined ? { height } : {}),
                  },
                }));
                break;
              }
              case "update_node_data": {
                if (typeof action.id !== "string") break;
                flow.updateNodeData(action.id, (data) => ({
                  ...data,
                  ...(typeof action.label === "string"
                    ? { label: action.label }
                    : {}),
                  ...(isNodeShape(action.shape) ? { shape: action.shape } : {}),
                  ...(isNodeColor(action.color)
                    ? { color: action.color }
                    : {}),
                }));
                break;
              }
              case "delete_node": {
                if (typeof action.id !== "string") break;
                const connectedEdges = flow.edges.filter(
                  (edge) => edge.source === action.id || edge.target === action.id
                );
                flow.removeEdges(connectedEdges.map((edge) => edge.id));
                flow.removeNode(action.id);
                break;
              }
              case "add_edge": {
                if (
                  typeof action.id !== "string" ||
                  typeof action.source !== "string" ||
                  typeof action.target !== "string"
                ) break;
                if (!flow.getNode(action.source) || !flow.getNode(action.target)) break;

                flow.addEdge({
                  id: action.id,
                  type: "canvasEdge",
                  source: action.source,
                  target: action.target,
                  data: {
                    label: typeof action.label === "string" ? action.label : "",
                  },
                  markerEnd: {
                    type: MarkerType.ArrowClosed,
                    width: 16,
                    height: 16,
                    color: "var(--text-secondary)",
                  },
                });
                break;
              }
              case "delete_edge": {
                if (typeof action.id === "string") {
                  flow.removeEdge(action.id);
                }
                break;
              }
            }
          }
        }
      );

      await publishStatus("complete", "Ghost AI completed the architecture update.");
      logger.info("Design agent completed", {
        roomId: payload.roomId,
        promptLength: payload.prompt.length,
        actionCount: actions.length,
      });

      return {
        roomId: payload.roomId,
        actionCount: actions.length,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Ghost AI could not update the design.";
      logger.error("Design agent failed", {
        roomId: payload.roomId,
        error: message,
      });
      await publishStatus("error", `Ghost AI encountered an error: ${message}`);
      throw error;
    } finally {
      try {
        await setAiPresence(false);
      } catch (error) {
        logger.warn("Could not clear Ghost AI presence", {
          roomId: payload.roomId,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  },
});
