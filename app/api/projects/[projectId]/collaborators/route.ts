import { getAccessibleProject, getCurrentClerkIdentity } from "@/lib/project-access"
import {
  enrichProjectCollaborators,
  getProjectOwnerDetails,
} from "@/lib/project-collaborators"
import { prisma } from "@/lib/prisma"

type ProjectRouteContext = {
  params: Promise<{ projectId: string }>
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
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

  const collaborators = await prisma.projectCollaborator.findMany({
    where: { projectId },
    select: { id: true, email: true },
    orderBy: { createdAt: "asc" },
  })

  return Response.json({
    owner: await getProjectOwnerDetails(project.ownerId),
    collaborators: await enrichProjectCollaborators(collaborators),
  })
}

export async function POST(request: Request, { params }: ProjectRouteContext) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { projectId } = await params
  const project = await getAccessibleProject(projectId, identity)

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  if (project.ownerId !== identity.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!isJsonObject(body) || typeof body.email !== "string") {
    return Response.json(
      { error: "Request body must include an email address" },
      { status: 400 }
    )
  }

  const email = body.email.trim().toLowerCase()

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return Response.json({ error: "Enter a valid email address" }, { status: 400 })
  }

  const existingCollaborator = await prisma.projectCollaborator.findFirst({
    where: {
      projectId,
      email: { equals: email, mode: "insensitive" },
    },
    select: { id: true },
  })

  if (existingCollaborator) {
    return Response.json(
      { error: "This person is already a collaborator" },
      { status: 409 }
    )
  }

  const result = await prisma.projectCollaborator.createMany({
    data: [{ projectId, email }],
    skipDuplicates: true,
  })

  if (result.count === 0) {
    return Response.json(
      { error: "This person is already a collaborator" },
      { status: 409 }
    )
  }

  return Response.json({ success: true }, { status: 201 })
}
