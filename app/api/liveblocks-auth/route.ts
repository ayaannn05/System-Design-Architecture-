import {
  getAccessibleProject,
  getCurrentClerkIdentity,
} from "@/lib/project-access"
import { getCursorColor, getLiveblocksClient } from "@/lib/liveblocks"

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function POST(request: Request) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!isJsonObject(body) || typeof body.room !== "string" || !body.room.trim()) {
    return Response.json(
      { error: "Request body must include a project room ID" },
      { status: 400 }
    )
  }

  const roomId = body.room.trim()
  const project = await getAccessibleProject(roomId, identity)

  if (!project) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const liveblocks = getLiveblocksClient()

  await liveblocks.getOrCreateRoom(project.id, { defaultAccesses: [] })

  const session = liveblocks.prepareSession(identity.userId, {
    userInfo: {
      displayName: identity.displayName,
      avatarUrl: identity.avatarUrl,
      cursorColor: getCursorColor(identity.userId),
    },
  })

  session.allow(project.id, ["*:write"])

  const { status, body: token } = await session.authorize()

  return new Response(token, {
    status,
    headers: { "Content-Type": "application/json" },
  })
}
