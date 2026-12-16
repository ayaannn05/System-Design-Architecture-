import { Suspense } from "react"
import { redirect } from "next/navigation"

import { AccessDenied } from "@/components/editor/access-denied"
import { Editor } from "@/components/editor/editor"
import {
  getAccessibleProject,
  getCurrentClerkIdentity,
} from "@/lib/project-access"
import { getProjectLists } from "@/lib/project-data"

interface EditorWorkspacePageProps {
  params: Promise<{ roomId: string }>
}

export default function EditorWorkspacePage({
  params,
}: EditorWorkspacePageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-base" aria-label="Loading workspace" />
      }
    >
      <WorkspaceEditor params={params} />
    </Suspense>
  )
}

async function WorkspaceEditor({ params }: EditorWorkspacePageProps) {
  const identity = await getCurrentClerkIdentity()

  if (!identity) {
    redirect("/sign-in")
  }

  const { roomId } = await params
  const [project, projectLists] = await Promise.all([
    getAccessibleProject(roomId, identity),
    getProjectLists(),
  ])

  if (!project) {
    return <AccessDenied />
  }

  return (
    <Editor
      ownedProjects={projectLists.ownedProjects}
      sharedProjects={projectLists.sharedProjects}
      activeProjectId={project.id}
      activeProjectName={project.name}
      activeProjectOwner={project.ownerId === identity.userId}
    />
  )
}
