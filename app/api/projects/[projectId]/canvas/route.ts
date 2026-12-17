import { get, put } from "@vercel/blob"

import {
  getAccessibleProject,
  getCurrentClerkIdentity,
} from "@/lib/project-access"
import { isCanvasSnapshot } from "@/lib/canvas-snapshot"
import { prisma } from "@/lib/prisma"

type ProjectRouteContext = {
  params: Promise<{ projectId: string }>
}

export async function GET(_request: Request, { params }: ProjectRouteContext) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { projectId } = await params
  const project = await getAccessibleProject(projectId, identity)

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  const projectRecord = await prisma.project.findUnique({
    where: { id: projectId },
    select: { canvasJsonPath: true },
  })

  if (!projectRecord) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  if (!projectRecord.canvasJsonPath) {
    return Response.json({ canvas: null })
  }

  let savedBlob: Awaited<ReturnType<typeof get>>

  try {
    savedBlob = await get(projectRecord.canvasJsonPath, {
      access: "private",
      useCache: false,
    })
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Canvas storage could not be reached",
      },
      { status: 502 }
    )
  }

  if (!savedBlob || savedBlob.statusCode !== 200) {
    return Response.json(
      { error: "Saved canvas could not be found" },
      { status: 502 }
    )
  }

  let canvas: unknown

  try {
    canvas = await new Response(savedBlob.stream).json()
  } catch {
    return Response.json(
      { error: "Saved canvas contains invalid JSON" },
      { status: 502 }
    )
  }

  if (!isCanvasSnapshot(canvas)) {
    return Response.json(
      { error: "Saved canvas has an invalid format" },
      { status: 502 }
    )
  }

  return Response.json({ canvas })
}

export async function PUT(request: Request, { params }: ProjectRouteContext) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { projectId } = await params
  const project = await getAccessibleProject(projectId, identity)

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  let canvas: unknown

  try {
    canvas = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!isCanvasSnapshot(canvas)) {
    return Response.json(
      { error: "Canvas must include valid node and edge arrays" },
      { status: 400 }
    )
  }

  let blob: Awaited<ReturnType<typeof put>>

  try {
    blob = await put(
      `canvas/${projectId}.json`,
      JSON.stringify(canvas),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }
    )
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Canvas storage upload failed",
      },
      { status: 502 }
    )
  }

  const result = await prisma.project.updateMany({
    where: { id: projectId },
    data: { canvasJsonPath: blob.url },
  })

  if (result.count === 0) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  return Response.json({ saved: true })
}
