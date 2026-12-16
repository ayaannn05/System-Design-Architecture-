import { auth } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"
import { MAX_PROJECT_NAME_LENGTH, normalizeProjectName } from "@/lib/project-name"

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

type ProjectRouteContext = {
  params: Promise<{ projectId: string }>
}

export async function PATCH(request: Request, { params }: ProjectRouteContext) {
  const { userId } = await auth()

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!isJsonObject(body)) {
    return Response.json({ error: "Request body must be an object" }, { status: 400 })
  }

  const name = normalizeProjectName(body.name)

  if (name === null) {
    return Response.json(
      {
        error: `Project name must be a non-empty string of at most ${MAX_PROJECT_NAME_LENGTH} characters`,
      },
      { status: 400 }
    )
  }

  const { projectId } = await params
  const existingProject = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  })

  if (!existingProject) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  if (existingProject.ownerId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const result = await prisma.project.updateMany({
    where: { id: projectId, ownerId: userId },
    data: { name },
  })

  if (result.count === 0) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
  })

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  return Response.json({ project })
}

export async function DELETE(
  _request: Request,
  { params }: ProjectRouteContext
) {
  const { userId } = await auth()

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { projectId } = await params
  const existingProject = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  })

  if (!existingProject) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  if (existingProject.ownerId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const result = await prisma.project.deleteMany({
    where: { id: projectId, ownerId: userId },
  })

  if (result.count === 0) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  return Response.json({ success: true })
}
