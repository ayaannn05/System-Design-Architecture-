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

  const handle = await tasks.trigger<typeof designAgent>(
    "design-agent",
    { prompt, roomId }
  );

  await prisma.taskRun.create({
    data: {
      runId: handle.id,
      projectId: project.id,
      userId: identity.userId,
    },
  });

  return Response.json({ runId: handle.id }, { status: 202 });
}
