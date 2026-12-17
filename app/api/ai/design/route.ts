import { tasks } from "@trigger.dev/sdk";

import type { designAgent } from "@/src/trigger/design-agent";
import { getAccessibleProject, getCurrentClerkIdentity } from "@/lib/project-access";
import { prisma } from "@/lib/prisma";

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const identity = await getCurrentClerkIdentity();

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isJsonObject(body)) {
    return Response.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const prompt =
    typeof body.prompt === "string" ? body.prompt.trim() : "";
  const roomId =
    typeof body.roomId === "string" ? body.roomId.trim() : "";
  const projectId =
    typeof body.projectId === "string" ? body.projectId.trim() : "";

  if (!prompt || prompt.length > 4000) {
    return Response.json(
      { error: "Prompt must be a non-empty string of at most 4000 characters" },
      { status: 400 }
    );
  }

  if (!roomId || !projectId) {
    return Response.json(
      { error: "Request body must include roomId and projectId" },
      { status: 400 }
    );
  }

  if (roomId !== projectId) {
    return Response.json(
      { error: "roomId must match projectId" },
      { status: 400 }
    );
  }

  const project = await getAccessibleProject(projectId, identity);

  if (!project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!process.env.TRIGGER_SECRET_KEY) {
    return Response.json(
      { error: "Could not start the design agent: TRIGGER_SECRET_KEY is not configured" },
      { status: 500 }
    );
  }

  if (!process.env.TRIGGER_PROJECT_REF) {
    return Response.json(
      { error: "Could not start the design agent: TRIGGER_PROJECT_REF is not configured" },
      { status: 500 }
    );
  }

  let handle: { id: string };

  try {
    handle = await tasks.trigger<typeof designAgent>(
      "design-agent",
      { prompt, roomId }
    );
  } catch (error) {
    console.error("Trigger design-agent submission failed", error);
    const message =
      error instanceof Error
        ? error.message
        : "Unknown Trigger.dev error";
    return Response.json(
      { error: `Could not trigger the design agent: ${message}` },
      { status: 500 }
    );
  }

  try {
    await prisma.taskRun.create({
      data: {
        runId: handle.id,
        projectId: project.id,
        userId: identity.userId,
      },
    });

    return Response.json({ runId: handle.id }, { status: 202 });
  } catch (error) {
    console.error("TaskRun persistence failed", error);
    const message =
      error instanceof Error
        ? error.message
        : "Could not start the design agent.";
    return Response.json(
      { error: `Could not start the design agent: ${message}` },
      { status: 500 }
    );
  }
}
