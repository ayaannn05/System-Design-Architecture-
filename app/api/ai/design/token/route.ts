import { auth } from "@trigger.dev/sdk";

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

  const runId =
    typeof body.runId === "string" ? body.runId.trim() : "";

  if (!runId) {
    return Response.json(
      { error: "Request body must include runId" },
      { status: 400 }
    );
  }

  const taskRun = await prisma.taskRun.findUnique({
    where: { runId },
  });

  if (!taskRun || taskRun.userId !== identity.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const project = await getAccessibleProject(taskRun.projectId, identity);

  if (!project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const token = await auth.createPublicToken({
    scopes: {
      read: {
        runs: [runId],
      },
    },
    expirationTime: "1h",
  });

  return Response.json({ token });
}
