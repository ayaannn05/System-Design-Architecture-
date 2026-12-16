"use client"

import { Plus } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { useProjectDialogs } from "@/components/editor/use-project-dialogs"

export function Editor() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const projectDialogs = useProjectDialogs()

  return (
    <div className="relative min-h-screen overflow-hidden bg-base">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNewProject={projectDialogs.openCreateDialog}
        ownedProjects={projectDialogs.ownedProjects}
        sharedProjects={projectDialogs.sharedProjects}
        onRenameProject={projectDialogs.openRenameDialog}
        onDeleteProject={projectDialogs.openDeleteDialog}
      />
      <main className="flex h-screen items-center justify-center bg-base px-6 pt-14 text-center">
        <div className="flex max-w-xl flex-col items-center gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-copy-primary sm:text-3xl">
            Create a project or open an existing one
          </h1>
          <p className="text-sm text-copy-muted sm:text-base">
            Start a new architecture workspace, or choose a project from the sidebar.
          </p>
          <Button type="button" className="mt-2" onClick={projectDialogs.openCreateDialog}>
            <Plus className="size-4" />
            New Project
          </Button>
        </div>
      </main>
      <ProjectDialogs
        dialog={projectDialogs.dialog}
        projectName={projectDialogs.projectName}
        slugPreview={projectDialogs.slugPreview}
        formError={projectDialogs.formError}
        isLoading={projectDialogs.isLoading}
        selectedProjectName={projectDialogs.selectedProject?.name}
        onClose={projectDialogs.closeDialog}
        onProjectNameChange={projectDialogs.updateProjectName}
        onSave={projectDialogs.saveProject}
        onDelete={projectDialogs.deleteProject}
      />
    </div>
  )
}
