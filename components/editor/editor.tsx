"use client"

import { Bot, Plus, Sparkles } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectShareDialog } from "@/components/editor/project-share-dialog"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { CanvasEditor } from "@/components/editor/canvas-editor"
import { useProjectActions } from "@/hooks/use-project-actions"
import { cn } from "@/lib/utils"
import type { ProjectListItem } from "@/lib/project-data"

interface EditorProps {
  ownedProjects: ProjectListItem[]
  sharedProjects: ProjectListItem[]
  activeProjectId?: string
  activeProjectName?: string
  activeProjectOwner?: boolean
}

export function Editor({
  ownedProjects,
  sharedProjects,
  activeProjectId,
  activeProjectName,
  activeProjectOwner = false,
}: EditorProps) {
  const router = useRouter()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false)
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false)
  const projectActions = useProjectActions({
    ownedProjects,
    sharedProjects,
    activeProjectId,
  })

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-base",
        activeProjectName
          ? "flex h-dvh min-h-[32rem] flex-col"
          : "min-h-screen"
      )}
    >
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
        projectName={activeProjectName}
        isAiSidebarOpen={isAiSidebarOpen}
        onToggleAiSidebar={() =>
          setIsAiSidebarOpen((open) => !open)
        }
        workspace={Boolean(activeProjectName)}
        onShare={() => setIsShareDialogOpen(true)}
      />
      {activeProjectName && activeProjectId ? (
        <div
          className={cn(
            "relative grid min-h-0 flex-1 gap-3 p-3",
            isSidebarOpen && isAiSidebarOpen
              ? "lg:grid-cols-[18rem_minmax(0,1fr)_20rem]"
              : isSidebarOpen
                ? "lg:grid-cols-[18rem_minmax(0,1fr)]"
                : isAiSidebarOpen
                  ? "lg:grid-cols-[minmax(0,1fr)_20rem]"
                  : "lg:grid-cols-1"
          )}
        >
          <ProjectSidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            onNewProject={projectActions.openCreateDialog}
            ownedProjects={projectActions.ownedProjects}
            sharedProjects={projectActions.sharedProjects}
            onRenameProject={projectActions.openRenameDialog}
            onDeleteProject={projectActions.openDeleteDialog}
            onOpenProject={(project) => router.push(`/editor/${project.id}`)}
            activeProjectId={activeProjectId}
            workspace
          />
          <main className="workspace-canvas relative flex min-h-0 min-w-0 overflow-hidden rounded-2xl border border-surface-border">
            <CanvasEditor roomId={activeProjectId} />
          </main>
          {isAiSidebarOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 bg-base/70 backdrop-blur-xs lg:hidden"
                onClick={() => setIsAiSidebarOpen(false)}
                aria-label="Close AI Copilot panel"
              />
              <aside
                aria-label="AI Copilot"
                className="absolute inset-y-0 right-0 z-40 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface shadow-2xl lg:relative lg:inset-auto lg:z-auto lg:w-auto lg:shadow-none"
              >
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-surface-border px-4">
                  <div>
                    <h2 className="text-sm font-medium text-copy-primary">
                      AI Copilot
                    </h2>
                    <p className="text-xs text-copy-muted">Placeholder panel</p>
                  </div>
                  <Sparkles className="size-4 text-ai-text" />
                </div>
                <div className="flex min-h-0 flex-1 flex-col justify-between gap-5 p-4">
                  <div className="flex items-start gap-3 rounded-2xl border border-surface-border bg-elevated/70 p-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ai/15 text-ai-text">
                      <Bot className="size-4" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-medium text-copy-primary">
                        Chat surface pending
                      </h3>
                      <p className="text-xs leading-5 text-copy-muted">
                        The panel is ready for AI chat. Messaging and
                        generation are not part of this workspace shell.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-dashed border-border-subtle bg-base/60 p-4">
                    <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-copy-faint">
                      Future hooks
                    </p>
                    <p className="text-sm leading-6 text-copy-muted">
                      Prompt composer, run status, and architecture guidance
                      will attach to this sidebar.
                    </p>
                  </div>
                </div>
              </aside>
            </>
          )}
        </div>
      ) : (
        <>
          <ProjectSidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            onNewProject={projectActions.openCreateDialog}
            ownedProjects={projectActions.ownedProjects}
            sharedProjects={projectActions.sharedProjects}
            onRenameProject={projectActions.openRenameDialog}
            onDeleteProject={projectActions.openDeleteDialog}
            onOpenProject={(project) => router.push(`/editor/${project.id}`)}
            activeProjectId={activeProjectId}
          />
          <main className="flex h-screen items-center justify-center bg-base px-6 pt-14 text-center">
            <div className="flex max-w-xl flex-col items-center gap-4">
              <h1 className="text-2xl font-semibold tracking-tight text-copy-primary sm:text-3xl">
                Create a project or open an existing one
              </h1>
              <p className="text-sm text-copy-muted sm:text-base">
                Start a new architecture workspace, or choose a project from the sidebar.
              </p>
              <Button
                type="button"
                className="mt-2"
                onClick={projectActions.openCreateDialog}
              >
                <Plus className="size-4" />
                New Project
              </Button>
            </div>
          </main>
        </>
      )}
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
      {activeProjectId && (
        <ProjectShareDialog
          projectId={activeProjectId}
          isOwner={activeProjectOwner}
          open={isShareDialogOpen}
          onOpenChange={setIsShareDialogOpen}
        />
      )}
    </div>
  )
}
