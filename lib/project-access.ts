import { auth, currentUser } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"

export interface ClerkIdentity {
  userId: string
  primaryEmail: string | null
  emails: string[]
  displayName: string
  avatarUrl: string
}

export interface AccessibleProject {
  id: string
  name: string
  ownerId: string
}

export async function getCurrentClerkIdentity(): Promise<ClerkIdentity | null> {
  const { userId } = await auth()

  if (!userId) {
    return null
  }

  const user = await currentUser()
  const verifiedEmails =
    user?.emailAddresses
      .filter((email) => email.verification?.status === "verified")
      .map((email) => email.emailAddress) ?? []
  const primaryEmail =
    user?.primaryEmailAddress?.verification?.status === "verified"
      ? user.primaryEmailAddress.emailAddress
      : verifiedEmails[0] ?? null
  const emails = [
    ...(primaryEmail ? [primaryEmail] : []),
    ...verifiedEmails,
  ].map((email) => email.trim().toLowerCase())
  const displayName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    primaryEmail ||
    userId

  return {
    userId,
    primaryEmail: primaryEmail?.trim().toLowerCase() ?? null,
    emails: [...new Set(emails)],
    displayName,
    avatarUrl: user?.imageUrl ?? "",
  }
}

export async function getAccessibleProject(
  projectId: string,
  identity: ClerkIdentity
): Promise<AccessibleProject | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      ownerId: true,
      collaborators: {
        select: { email: true },
      },
    },
  })

  if (!project) {
    return null
  }

  if (project.ownerId === identity.userId) {
    return {
      id: project.id,
      name: project.name,
      ownerId: project.ownerId,
    }
  }

  if (identity.emails.length === 0) {
    return null
  }

  const identityEmails = new Set(identity.emails)
  const hasCollaboratorAccess = project.collaborators.some(
    (collaborator) => identityEmails.has(collaborator.email.trim().toLowerCase())
  )

  if (!hasCollaboratorAccess) {
    return null
  }

  return {
    id: project.id,
    name: project.name,
    ownerId: project.ownerId,
  }
}
