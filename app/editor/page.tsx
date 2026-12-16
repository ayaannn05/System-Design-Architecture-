import { auth } from "@clerk/nextjs/server"
import { Editor } from "@/components/editor/editor"

export default async function EditorPage() {
  await auth.protect()

  return <Editor />
}
