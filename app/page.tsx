

import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"

async function RootRedirect(): Promise<never> {
  const { isAuthenticated } = await auth()

  if (isAuthenticated) {
    redirect("/editor")
  }

  redirect("/sign-in")
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <RootRedirect />
    </Suspense>
  )
}
