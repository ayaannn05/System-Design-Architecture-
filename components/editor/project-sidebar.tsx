"use client"

import { Pencil, Plus, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import type { Project } from "@/hooks/use-project-actions"

interface ProjectSidebarProps {
  isOpen: boolean
  onClose: () => void
  onNewProject: () => void
  ownedProjects: Project[]
  sharedProjects: Project[]
  onRenameProject: (project: Project) => void
  onDeleteProject: (project: Project) => void
  onOpenProject: (project: Project) => void
}

export function ProjectSidebar({
  isOpen,
  onClose,
  onNewProject,
  ownedProjects,
  sharedProjects,
  onRenameProject,
  onDeleteProject,
  onOpenProject,
}: ProjectSidebarProps) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-x-0 bottom-0 top-14 z-30 bg-base/70 backdrop-blur-xs md:hidden"
          onClick={onClose}
          aria-label="Close project sidebar"
        />
      )}
      <aside
        aria-label="Projects"
        aria-hidden={!isOpen}
        className={cn(
          "fixed bottom-0 left-0 top-14 z-40 flex w-72 flex-col border-r border-surface-border bg-surface/95 shadow-2xl backdrop-blur-sm transition-transform duration-200 ease-out",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-surface-border px-4">
          <h2 className="text-sm font-medium text-copy-primary">Projects</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close project sidebar"
          >
            <X className="size-4" />
          </Button>
        </div>

        <Tabs defaultValue="my-projects" className="flex min-h-0 flex-1 flex-col p-3">
          <TabsList variant="line" className="grid w-full grid-cols-2">
            <TabsTrigger value="my-projects">My Projects</TabsTrigger>
            <TabsTrigger value="shared">Shared</TabsTrigger>
          </TabsList>

          <TabsContent value="my-projects" className="mt-3 flex-1 overflow-y-auto">
            {ownedProjects.length ? (
              <ul className="space-y-1">
                {ownedProjects.map((project) => (
                  <li
                    key={project.id}
                    className="group flex items-center gap-1 rounded-xl px-2 py-1.5 hover:bg-subtle"
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left text-sm text-copy-secondary"
                      onClick={() => onOpenProject(project)}
                    >
                      {project.name}
                    </button>
                    <div className="flex shrink-0 items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onRenameProject(project)}
                        aria-label={`Rename ${project.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDeleteProject(project)}
                        aria-label={`Delete ${project.name}`}
                        className="text-copy-muted hover:text-error"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-copy-muted">
                No projects yet
              </p>
            )}
          </TabsContent>

          <TabsContent value="shared" className="mt-3 flex-1 overflow-y-auto">
            {sharedProjects.length ? (
              <ul className="space-y-1">
                {sharedProjects.map((project) => (
                  <li
                    key={project.id}
                    className="rounded-xl px-2 py-2"
                  >
                    <button
                      type="button"
                      className="w-full truncate text-left text-sm text-copy-secondary"
                      onClick={() => onOpenProject(project)}
                    >
                      {project.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-copy-muted">
                No shared projects
              </p>
            )}
          </TabsContent>
        </Tabs>

        <div className="border-t border-surface-border p-3">
          <Button type="button" className="w-full" onClick={onNewProject}>
            <Plus className="size-4" />
            New Project
          </Button>
        </div>
      </aside>
    </>
  )
}
