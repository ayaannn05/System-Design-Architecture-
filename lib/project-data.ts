import { auth, currentUser } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"

export interface ProjectListItem {
  id: string
  name: string
  slug: string
  access: "owned" | "shared"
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

export async function getProjectLists(): Promise<{
  ownedProjects: ProjectListItem[]
  sharedProjects: ProjectListItem[]
}> {
  const { userId } = await auth()

  if (!userId) {
    return { ownedProjects: [], sharedProjects: [] }
  }

  const ownedProjects = await prisma.project.findMany({
    where: { ownerId: userId },
    orderBy: { updatedAt: "desc" },
  })

  const user = await currentUser()
  const emails =
    user?.emailAddresses
      .filter((email) => email.verification?.status === "verified")
      .map((email) => email.emailAddress.toLowerCase()) ?? []

  const sharedProjects =
    emails.length > 0
      ? await prisma.project.findMany({
          where: {
            ownerId: { not: userId },
            collaborators: {
              some: {
                email: { in: emails, mode: "insensitive" },
              },
            },
          },
          orderBy: { updatedAt: "desc" },
        })
      : []

  return {
    ownedProjects: ownedProjects.map((project) => ({
      id: project.id,
      name: project.name,
      slug: createSlug(project.name),
      access: "owned",
    })),
    sharedProjects: sharedProjects.map((project) => ({
      id: project.id,
      name: project.name,
      slug: createSlug(project.name),
      access: "shared",
    })),
  }
}
