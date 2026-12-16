import type { ReactNode } from "react"
import { FileText, Network, Sparkles } from "lucide-react"

interface AuthLayoutProps {
  children: ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen bg-base font-sans lg:grid-cols-2">
      <aside className="hidden min-h-screen flex-col border-r border-surface-border bg-surface px-8 py-8 md:px-12 lg:flex">
        <div className="flex items-center gap-3">
          <span className="size-6 rounded-md bg-brand" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight text-copy-primary">
            Ghost AI
          </span>
        </div>

        <div className="flex flex-1 items-center">
          <div className="max-w-lg">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-copy-primary">
              Design systems at the speed of thought.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-copy-muted">
              Describe your architecture in plain English. Ghost AI maps it to a
              shared canvas your whole team can refine in real time.
            </p>

            <ul className="mt-10 space-y-6">
              <li className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-accent-dim text-brand">
                  <Sparkles className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-copy-secondary">
                    AI architecture generation
                  </p>
                  <p className="mt-1 text-xs leading-5 text-copy-muted">
                    Turn a system description into a clear, editable design.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-accent-dim text-brand">
                  <Network className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-copy-secondary">
                    Real-time collaboration
                  </p>
                  <p className="mt-1 text-xs leading-5 text-copy-muted">
                    Refine shared architecture diagrams with your team.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-accent-dim text-brand">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-copy-secondary">
                    Instant spec generation
                  </p>
                  <p className="mt-1 text-xs leading-5 text-copy-muted">
                    Export a technical spec directly from your canvas.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <p className="text-xs text-copy-faint">
          © Ghost AI. All rights reserved.
        </p>
      </aside>
      <section className="flex min-h-screen items-center justify-center bg-base px-5 py-8">
        {children}
      </section>
    </main>
  )
}
