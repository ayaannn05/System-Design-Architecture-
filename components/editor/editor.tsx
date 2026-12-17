"use client"

import { Plus } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { LiveblocksProvider, RoomProvider } from "@liveblocks/react/suspense"

import { Button } from "@/components/ui/button"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectShareDialog } from "@/components/editor/project-share-dialog"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { CanvasEditor } from "@/components/editor/canvas-editor"
import { StarterTemplatesModal } from "@/components/editor/starter-templates-modal"
import { AiSidebar } from "@/components/editor/ai-sidebar"
import type { CanvasTemplate } from "@/components/editor/starter-templates"
import { useProjectActions } from "@/hooks/use-project-actions"
import type { CanvasSaveStatus } from "@/hooks/use-canvas-autosave"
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
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false)
  const [canvasSaveStatus, setCanvasSaveStatus] =
    useState<CanvasSaveStatus>("saved")
  const [canvasSaveError, setCanvasSaveError] = useState<string | null>(null)
  const [aiStatus, setAiStatus] = useState<{
    status: "started" | "processing" | "complete" | "error"
    message: string
  } | null>(null)
  const canvasSaveRef = useRef<(() => void) | null>(null)
  const [templateImportRequest, setTemplateImportRequest] = useState<{
    template: CanvasTemplate
    requestId: number
  } | null>(null)
  const registerCanvasSave = useCallback(
    (saveNow: (() => void) | null) => {
      canvasSaveRef.current = saveNow
    },
    []
  )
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
        onOpenTemplates={() => setIsTemplatesModalOpen(true)}
        canvasSaveStatus={canvasSaveStatus}
        canvasSaveError={canvasSaveError}
        onSaveCanvas={() => canvasSaveRef.current?.()}
      />
      {activeProjectName && activeProjectId ? (
        <LiveblocksProvider authEndpoint="/api/liveblocks-auth">
          <RoomProvider
            id={activeProjectId}
            initialPresence={{ cursor: null, thinking: false }}
          >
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
            <CanvasEditor
              key={activeProjectId}
              roomId={activeProjectId}
              onSaveStatusChange={setCanvasSaveStatus}
              onSaveErrorChange={setCanvasSaveError}
              onRegisterSave={registerCanvasSave}
              templateImportRequest={templateImportRequest}
              onAiStatusChange={setAiStatus}
            />
          </main>
          {isAiSidebarOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 bg-base/70 backdrop-blur-xs lg:hidden"
                onClick={() => setIsAiSidebarOpen(false)}
                aria-label="Close AI Copilot panel"
              />
              <AiSidebar
                projectId={activeProjectId}
                aiStatus={aiStatus}
                onClose={() => setIsAiSidebarOpen(false)}
              />
            </>
          )}
            </div>
          </RoomProvider>
        </LiveblocksProvider>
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
        <>
          <ProjectShareDialog
            projectId={activeProjectId}
            isOwner={activeProjectOwner}
            open={isShareDialogOpen}
            onOpenChange={setIsShareDialogOpen}
          />
          <StarterTemplatesModal
            open={isTemplatesModalOpen}
            onOpenChange={setIsTemplatesModalOpen}
            onImport={(template) =>
              setTemplateImportRequest({
                template,
                requestId: Date.now(),
              })
            }
          />
        </>
      )}
    </div>
  )
}
