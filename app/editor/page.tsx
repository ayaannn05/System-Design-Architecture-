import { auth } from "@clerk/nextjs/server"
import { Editor } from "@/components/editor/editor"
import { getProjectLists } from "@/lib/project-data"

export default async function EditorPage() {
  await auth.protect()
  const { ownedProjects, sharedProjects } = await getProjectLists()

  return (
    <Editor
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
    />
  )
}
