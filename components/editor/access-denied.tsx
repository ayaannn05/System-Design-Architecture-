import Link from "next/link"
import { LockKeyhole } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

export function AccessDenied() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-base px-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-5">
        <div className="flex size-12 items-center justify-center rounded-2xl border border-surface-border bg-surface text-copy-muted">
          <LockKeyhole className="size-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-copy-primary">
            Access denied
          </h1>
          <p className="text-sm text-copy-muted">
            This project does not exist or you do not have permission to open it.
          </p>
        </div>
        <Link href="/editor" className={buttonVariants()}>
          Back to projects
        </Link>
      </div>
    </main>
  )
}
