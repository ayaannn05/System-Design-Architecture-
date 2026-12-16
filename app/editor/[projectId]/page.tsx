import { Suspense } from "react"
import { notFound } from "next/navigation"
import { auth } from "@clerk/nextjs/server"

import { Editor } from "@/components/editor/editor"
import { getProjectLists } from "@/lib/project-data"

interface EditorWorkspacePageProps {
  params: Promise<{ projectId: string }>
}

export default function EditorWorkspacePage({
  params,
}: EditorWorkspacePageProps) {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-base"
          aria-label="Loading workspace"
        />
      }
    >
      <WorkspaceEditor params={params} />
    </Suspense>
  )
}

async function WorkspaceEditor({ params }: EditorWorkspacePageProps) {
  await auth.protect()
  const { projectId } = await params
  const { ownedProjects, sharedProjects } = await getProjectLists()
  const isMember = [...ownedProjects, ...sharedProjects].some(
    (project) => project.id === projectId
  )

  if (!isMember) {
    notFound()
  }

  return (
    <Editor
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
      activeProjectId={projectId}
    />
  )
}
