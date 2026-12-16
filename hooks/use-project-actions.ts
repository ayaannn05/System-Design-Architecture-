"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import type { ProjectListItem } from "@/lib/project-data"
import { MAX_PROJECT_NAME_LENGTH } from "@/lib/project-name"

export type Project = ProjectListItem

export type ProjectDialogState =
  | { type: "create" }
  | { type: "rename"; projectId: string }
  | { type: "delete"; projectId: string }
  | null

interface UseProjectActionsOptions {
  ownedProjects: Project[]
  sharedProjects: Project[]
  activeProjectId?: string
}

function createSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function createShortSuffix() {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0].toString(36).slice(0, 6).padStart(6, "0")
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? "Something went wrong."
  } catch {
    return "Something went wrong."
  }
}

export function useProjectActions({
  ownedProjects,
  sharedProjects,
  activeProjectId,
}: UseProjectActionsOptions) {
  const router = useRouter()
  const [dialog, setDialog] = useState<ProjectDialogState>(null)
  const [projectName, setProjectName] = useState("")
  const [formError, setFormError] = useState("")
  const [roomSuffix, setRoomSuffix] = useState("")
  const [isLoading, startTransition] = useTransition()

  const projects = [...ownedProjects, ...sharedProjects]
  const selectedProject =
    dialog && dialog.type !== "create"
      ? projects.find((project) => project.id === dialog.projectId)
      : undefined

  function openCreateDialog() {
    setProjectName("")
    setRoomSuffix(createShortSuffix())
    setFormError("")
    setDialog({ type: "create" })
  }

  function openRenameDialog(project: Project) {
    setProjectName(project.name)
    setFormError("")
    setDialog({ type: "rename", projectId: project.id })
  }

  function openDeleteDialog(project: Project) {
    setFormError("")
    setDialog({ type: "delete", projectId: project.id })
  }

  function closeDialog() {
    setDialog(null)
    setFormError("")
  }

  function updateProjectName(name: string) {
    setProjectName(name)
    setFormError("")
  }

  function saveProject() {
    if (!dialog || dialog.type === "delete") return

    const name = projectName.trim()
    if (!name) {
      setFormError("Project name is required.")
      return
    }

    if (name.length > MAX_PROJECT_NAME_LENGTH) {
      setFormError(
        `Project name must be at most ${MAX_PROJECT_NAME_LENGTH} characters.`
      )
      return
    }

    if (dialog.type === "create" && !createSlug(name)) {
      setFormError("Enter a name that includes letters or numbers.")
      return
    }

    startTransition(async () => {
      try {
        if (dialog.type === "create") {
          const roomId = `${createSlug(name)}-${roomSuffix}`
          const response = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: roomId, name }),
          })

          if (!response.ok) {
            setFormError(await readError(response))
            return
          }

          const body = (await response.json()) as {
            project: { id: string }
          }
          setDialog(null)
          setFormError("")
          router.push(`/editor/${body.project.id}`)
        } else {
          const response = await fetch(`/api/projects/${dialog.projectId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          })

          if (!response.ok) {
            setFormError(await readError(response))
            return
          }

          setDialog(null)
          setFormError("")
          router.refresh()
        }
      } catch {
        setFormError("Something went wrong.")
      }
    })
  }

  function deleteProject() {
    if (!dialog || dialog.type !== "delete") return

    startTransition(async () => {
      try {
        const response = await fetch(`/api/projects/${dialog.projectId}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          setFormError(await readError(response))
          return
        }

        setDialog(null)
        setFormError("")

        if (activeProjectId === dialog.projectId) {
          router.push("/editor")
        } else {
          router.refresh()
        }
      } catch {
        setFormError("Something went wrong.")
      }
    })
  }

  const roomId = roomSuffix
    ? `${createSlug(projectName)}-${roomSuffix}`.replace(/^-/, "")
    : ""

  return {
    dialog,
    formError,
    isLoading,
    ownedProjects,
    projectName,
    selectedProject,
    sharedProjects,
    slugPreview: roomId,
    closeDialog,
    deleteProject,
    openCreateDialog,
    openDeleteDialog,
    openRenameDialog,
    saveProject,
    updateProjectName,
  }
}
