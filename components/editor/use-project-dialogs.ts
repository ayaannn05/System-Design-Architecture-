"use client"

import { useState, useTransition } from "react"

export interface Project {
  id: string
  name: string
  slug: string
  access: "owned" | "shared"
}

export type ProjectDialogState =
  | { type: "create" }
  | { type: "rename"; projectId: string }
  | { type: "delete"; projectId: string }
  | null

const MOCK_PROJECTS: Project[] = [
  {
    id: "owned-project-1",
    name: "System Design Workspace",
    slug: "system-design-workspace",
    access: "owned",
  },
  {
    id: "shared-project-1",
    name: "Team Platform",
    slug: "team-platform",
    access: "shared",
  },
]

function createSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function useProjectDialogs() {
  const [projects, setProjects] = useState(MOCK_PROJECTS)
  const [dialog, setDialog] = useState<ProjectDialogState>(null)
  const [projectName, setProjectName] = useState("")
  const [formError, setFormError] = useState("")
  const [isLoading, startTransition] = useTransition()

  const ownedProjects = projects.filter((project) => project.access === "owned")
  const sharedProjects = projects.filter((project) => project.access === "shared")
  const selectedProject =
    dialog && dialog.type !== "create"
      ? projects.find((project) => project.id === dialog.projectId)
      : undefined

  function openCreateDialog() {
    setProjectName("")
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

    const slug = createSlug(name)
    if (!slug) {
      setFormError("Enter a name that includes letters or numbers.")
      return
    }

    startTransition(() => {
      if (dialog.type === "create") {
        setProjects((currentProjects) => [
          ...currentProjects,
          {
            id: crypto.randomUUID(),
            name,
            slug,
            access: "owned",
          },
        ])
      } else {
        setProjects((currentProjects) =>
          currentProjects.map((project) =>
            project.id === dialog.projectId && project.access === "owned"
              ? { ...project, name, slug }
              : project
          )
        )
      }

      setDialog(null)
      setFormError("")
    })
  }

  function deleteProject() {
    if (!dialog || dialog.type !== "delete") return

    startTransition(() => {
      setProjects((currentProjects) =>
        currentProjects.filter(
          (project) =>
            project.id !== dialog.projectId || project.access !== "owned"
        )
      )
      setDialog(null)
    })
  }

  return {
    dialog,
    formError,
    isLoading,
    ownedProjects,
    projectName,
    selectedProject,
    sharedProjects,
    slugPreview: createSlug(projectName),
    closeDialog,
    deleteProject,
    openCreateDialog,
    openDeleteDialog,
    openRenameDialog,
    saveProject,
    updateProjectName,
  }
}
