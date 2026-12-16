"use client"

import { Plus } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { useProjectActions } from "@/hooks/use-project-actions"
import type { ProjectListItem } from "@/lib/project-data"

interface EditorProps {
  ownedProjects: ProjectListItem[]
  sharedProjects: ProjectListItem[]
  activeProjectId?: string
}

export function Editor({
  ownedProjects,
  sharedProjects,
  activeProjectId,
}: EditorProps) {
  const router = useRouter()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const projectActions = useProjectActions({
    ownedProjects,
    sharedProjects,
    activeProjectId,
  })

  return (
    <div className="relative min-h-screen overflow-hidden bg-base">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNewProject={projectActions.openCreateDialog}
        ownedProjects={projectActions.ownedProjects}
        sharedProjects={projectActions.sharedProjects}
        onRenameProject={projectActions.openRenameDialog}
        onDeleteProject={projectActions.openDeleteDialog}
        onOpenProject={(project) => router.push(`/editor/${project.id}`)}
      />
      <main className="flex h-screen items-center justify-center bg-base px-6 pt-14 text-center">
        <div className="flex max-w-xl flex-col items-center gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-copy-primary sm:text-3xl">
            Create a project or open an existing one
          </h1>
          <p className="text-sm text-copy-muted sm:text-base">
            Start a new architecture workspace, or choose a project from the sidebar.
          </p>
          <Button type="button" className="mt-2" onClick={projectActions.openCreateDialog}>
            <Plus className="size-4" />
            New Project
          </Button>
        </div>
      </main>
      <ProjectDialogs
        dialog={projectActions.dialog}
        projectName={projectActions.projectName}
        slugPreview={projectActions.slugPreview}
        formError={projectActions.formError}
        isLoading={projectActions.isLoading}
        selectedProjectName={projectActions.selectedProject?.name}
        onClose={projectActions.closeDialog}
        onProjectNameChange={projectActions.updateProjectName}
        onSave={projectActions.saveProject}
        onDelete={projectActions.deleteProject}
      />
    </div>
  )
}
