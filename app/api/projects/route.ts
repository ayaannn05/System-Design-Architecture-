import { auth } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"
import { MAX_PROJECT_NAME_LENGTH, normalizeProjectName } from "@/lib/project-name"

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function GET() {
  const { userId } = await auth()

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const projects = await prisma.project.findMany({
    where: { ownerId: userId },
  })

  return Response.json({ projects })
}

export async function POST(request: Request) {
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

  const name = normalizeProjectName(
    body.name === undefined ? "Untitled Project" : body.name
  )

  if (name === null) {
    return Response.json(
      {
        error: `Project name must be a non-empty string of at most ${MAX_PROJECT_NAME_LENGTH} characters`,
      },
      { status: 400 }
    )
  }

  const id =
    typeof body.id === "string" ? body.id.trim().toLowerCase() : null

  if (
    !id ||
    id.length > 120 ||
    !/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(id)
  ) {
    return Response.json(
      { error: "Invalid project room ID" },
      { status: 400 }
    )
  }

  const project = await prisma.project.create({
    data: {
      id,
      ownerId: userId,
      name,
    },
  })

  return Response.json({ project }, { status: 201 })
}
