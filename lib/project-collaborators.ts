import { clerkClient } from "@clerk/nextjs/server"

export interface ProjectCollaboratorDetails {
  id: string
  email: string
  name: string | null
  imageUrl: string | null
}

export interface ProjectOwnerDetails {
  email: string | null
  name: string | null
  imageUrl: string | null
}

interface CollaboratorRecord {
  id: string
  email: string
}

export async function enrichProjectCollaborators(
  collaborators: CollaboratorRecord[]
): Promise<ProjectCollaboratorDetails[]> {
  const emails = [...new Set(collaborators.map(({ email }) => email.toLowerCase()))]
  const client = await clerkClient()
  const users = (
    await Promise.all(
      Array.from({ length: Math.ceil(emails.length / 100) }, (_, index) =>
        client.users.getUserList({
          emailAddress: emails.slice(index * 100, (index + 1) * 100),
        })
      )
    )
  ).flatMap(({ data }) => data)
  const usersByEmail = new Map<
    string,
    { name: string | null; imageUrl: string }
  >()

  for (const user of users) {
    const name =
      user.fullName ??
      ([user.firstName, user.lastName].filter(Boolean).join(" ") || null)

    for (const address of user.emailAddresses) {
      const email = address.emailAddress.toLowerCase()
      if (emails.includes(email)) {
        usersByEmail.set(email, { name, imageUrl: user.imageUrl })
      }
    }
  }

  return collaborators.map(({ id, email }) => {
    const profile = usersByEmail.get(email.toLowerCase())

    return {
      id,
      email,
      name: profile?.name || null,
      imageUrl: profile?.imageUrl ?? null,
    }
  })
}

export async function getProjectOwnerDetails(
  ownerId: string
): Promise<ProjectOwnerDetails> {
  const client = await clerkClient()
  const user = await client.users.getUser(ownerId)

  return {
    email:
      user.primaryEmailAddress?.emailAddress ??
      user.emailAddresses.find(
        (address) => address.verification?.status === "verified"
      )?.emailAddress ??
      user.emailAddresses[0]?.emailAddress ??
      null,
    name:
      user.fullName ??
      ([user.firstName, user.lastName].filter(Boolean).join(" ") || null),
    imageUrl: user.imageUrl,
  }
}
