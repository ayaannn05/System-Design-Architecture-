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
  activeProjectId?: string
  workspace?: boolean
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
  activeProjectId,
  workspace = false,
}: ProjectSidebarProps) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          className={cn(
            "fixed z-30 bg-base/70 backdrop-blur-xs",
            workspace
              ? "inset-0 lg:hidden"
              : "inset-x-0 bottom-0 top-14 md:hidden"
          )}
          onClick={onClose}
          aria-label="Close project sidebar"
        />
      )}
      {(!workspace || isOpen) && (
        <aside
          aria-label="Projects"
          aria-hidden={workspace ? undefined : !isOpen}
          className={cn(
            "flex min-h-0 flex-col",
            workspace
              ? "absolute inset-y-0 left-0 z-40 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-surface-border bg-surface shadow-2xl lg:relative lg:inset-auto lg:z-auto lg:w-auto lg:shadow-none"
              : "fixed bottom-0 left-0 top-14 z-40 w-72 border-r border-surface-border bg-surface/95 shadow-2xl backdrop-blur-sm transition-transform duration-200 ease-out",
            !workspace && (isOpen ? "translate-x-0" : "-translate-x-full")
          )}
        >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-surface-border px-4">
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

        <Tabs
          defaultValue="my-projects"
          className="flex min-h-0 flex-1 flex-col p-3"
        >
          <TabsList
            variant={workspace ? "default" : "line"}
            className={cn(
              "grid w-full grid-cols-2",
              workspace && "rounded-xl bg-subtle p-1"
            )}
          >
            <TabsTrigger
              value="my-projects"
              className={cn(
                workspace &&
                  "h-7 rounded-lg text-xs text-copy-muted data-active:bg-base data-active:text-copy-primary data-active:shadow-sm"
              )}
            >
              My Projects
            </TabsTrigger>
            <TabsTrigger
              value="shared"
              className={cn(
                workspace &&
                  "h-7 rounded-lg text-xs text-copy-muted data-active:bg-base data-active:text-copy-primary data-active:shadow-sm"
              )}
            >
              Shared
            </TabsTrigger>
          </TabsList>

          <TabsContent value="my-projects" className="mt-3 flex-1 overflow-y-auto">
            {ownedProjects.length ? (
              <ul className="space-y-1">
                {ownedProjects.map((project) => (
                  <li
                    key={project.id}
                    className={cn(
                      "group flex items-center gap-1 rounded-xl px-2 py-1.5 hover:bg-subtle",
                      activeProjectId === project.id && "bg-accent-dim"
                    )}
                  >
                    <button
                      type="button"
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-2 truncate text-left text-sm text-copy-secondary",
                        activeProjectId === project.id && "text-brand"
                      )}
                      onClick={() => onOpenProject(project)}
                    >
                      {workspace && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 shrink-0 rounded-full bg-transparent",
                            activeProjectId === project.id && "bg-brand"
                          )}
                        />
                      )}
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
                    className={cn(
                      "rounded-xl px-2 py-2 hover:bg-subtle",
                      activeProjectId === project.id && "bg-accent-dim"
                    )}
                  >
                    <button
                      type="button"
                      className={cn(
                        "flex w-full min-w-0 items-center gap-2 truncate text-left text-sm text-copy-secondary",
                        activeProjectId === project.id && "text-brand"
                      )}
                      onClick={() => onOpenProject(project)}
                    >
                      {workspace && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 shrink-0 rounded-full bg-transparent",
                            activeProjectId === project.id && "bg-brand"
                          )}
                        />
                      )}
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
      )}
    </>
  )
}
