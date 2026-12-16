"use client"

import type { FormEvent } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ProjectDialogState } from "@/components/editor/use-project-dialogs"

interface ProjectDialogsProps {
  dialog: ProjectDialogState
  projectName: string
  slugPreview: string
  formError: string
  isLoading: boolean
  selectedProjectName?: string
  onClose: () => void
  onProjectNameChange: (name: string) => void
  onSave: () => void
  onDelete: () => void
}

export function ProjectDialogs({
  dialog,
  projectName,
  slugPreview,
  formError,
  isLoading,
  selectedProjectName,
  onClose,
  onProjectNameChange,
  onSave,
  onDelete,
}: ProjectDialogsProps) {
  function handleOpenChange(open: boolean) {
    if (!open) onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave()
  }

  return (
    <>
      <Dialog
        open={dialog?.type === "create"}
        onOpenChange={handleOpenChange}
      >
        <DialogContent className="rounded-3xl border border-surface-border bg-elevated sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle className="text-copy-primary">Create Project</DialogTitle>
              <DialogDescription className="text-copy-muted">
                Give your architecture workspace a name.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <label
                htmlFor="create-project-name"
                className="text-sm font-medium text-copy-secondary"
              >
                Project name
              </label>
              <Input
                id="create-project-name"
                required
                value={projectName}
                onChange={(event) => onProjectNameChange(event.target.value)}
                placeholder="e.g. Payments Platform"
                className="mt-3 h-11 border-border-subtle bg-subtle px-3 text-copy-primary placeholder:text-copy-muted dark:bg-subtle"
                aria-invalid={Boolean(formError)}
                aria-describedby={
                  formError ? "create-project-error" : "project-slug-preview"
                }
              />
              {formError ? (
                <p
                  id="create-project-error"
                  className="text-sm text-error"
                  role="alert"
                >
                  {formError}
                </p>
              ) : (
                <p
                  id="project-slug-preview"
                  className="text-sm text-copy-muted"
                  aria-live="polite"
                >
                  Slug preview:{" "}
                  <span className="font-mono text-copy-secondary">
                    {slugPreview || "-"}
                  </span>
                </p>
              )}
            </div>

            <DialogFooter className="border-surface-border bg-surface/60">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog?.type === "rename"}
        onOpenChange={handleOpenChange}
      >
        <DialogContent className="rounded-3xl border border-surface-border bg-elevated sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle className="text-copy-primary">Rename Project</DialogTitle>
              <DialogDescription className="text-copy-muted">
                Current project name: {selectedProjectName ?? "Project"}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <label
                htmlFor="rename-project-name"
                className="text-sm font-medium text-copy-secondary"
              >
                Project name
              </label>
              <Input
                id="rename-project-name"
                required
                value={projectName}
                onChange={(event) => onProjectNameChange(event.target.value)}
                className="mt-3 h-11 border-border-subtle bg-subtle px-3 text-copy-primary placeholder:text-copy-muted dark:bg-subtle"
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? "rename-project-error" : undefined}
                autoFocus
              />
              {formError && (
                <p
                  id="rename-project-error"
                  className="text-sm text-error"
                  role="alert"
                >
                  {formError}
                </p>
              )}
            </div>

            <DialogFooter className="border-surface-border bg-surface/60">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog?.type === "delete"}
        onOpenChange={handleOpenChange}
      >
        <DialogContent className="rounded-3xl border border-surface-border bg-elevated sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-copy-primary">Delete Project</DialogTitle>
            <DialogDescription className="text-copy-muted">
              Are you sure you want to delete &quot;
              {selectedProjectName ?? "this project"}&quot;? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="border-surface-border bg-surface/60">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={onDelete}
              disabled={isLoading}
            >
              {isLoading ? "Deleting..." : "Delete Project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  )
}
