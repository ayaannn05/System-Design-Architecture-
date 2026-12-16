import { getAccessibleProject, getCurrentClerkIdentity } from "@/lib/project-access"
import { prisma } from "@/lib/prisma"

type CollaboratorRouteContext = {
  params: Promise<{ projectId: string; collaboratorId: string }>
}

export async function DELETE(
  _request: Request,
  { params }: CollaboratorRouteContext
) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { projectId, collaboratorId } = await params
  const project = await getAccessibleProject(projectId, identity)

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 })
  }

  if (project.ownerId !== identity.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const result = await prisma.projectCollaborator.deleteMany({
    where: { id: collaboratorId, projectId },
  })

  if (result.count === 0) {
    return Response.json({ error: "Collaborator not found" }, { status: 404 })
  }

  return Response.json({ success: true })
}
