"use client"

import Image from "next/image"
import {
  Check,
  Link2,
  LoaderCircle,
  Mail,
  Trash2,
  UserRound,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

interface ProjectCollaborator {
  id: string
  email: string
  name: string | null
  imageUrl: string | null
}

interface ProjectOwner {
  email: string | null
  name: string | null
  imageUrl: string | null
}

interface ProjectShareDialogProps {
  projectId: string
  isOwner: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface AccessRowProps {
  name: string | null
  email: string | null
  imageUrl: string | null
  role: "Owner" | "Collaborator"
  onRemove?: () => void
  isRemoving?: boolean
  isRemoveDisabled?: boolean
}

function isCollaborator(value: unknown): value is ProjectCollaborator {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "name" in value &&
    (typeof value.name === "string" || value.name === null) &&
    "imageUrl" in value &&
    (typeof value.imageUrl === "string" || value.imageUrl === null)
  )
}

function isProjectOwner(value: unknown): value is ProjectOwner {
  return (
    typeof value === "object" &&
    value !== null &&
    "email" in value &&
    (typeof value.email === "string" || value.email === null) &&
    "name" in value &&
    (typeof value.name === "string" || value.name === null) &&
    "imageUrl" in value &&
    (typeof value.imageUrl === "string" || value.imageUrl === null)
  )
}

function AccessRow({
  name,
  email,
  imageUrl,
  role,
  onRemove,
  isRemoving = false,
  isRemoveDisabled = false,
}: AccessRowProps) {
  const displayName = name ?? email ?? role

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border-subtle bg-surface px-4 py-3">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          width={48}
          height={48}
          unoptimized
          className="size-12 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-surface-border bg-elevated text-copy-muted">
          {name ? (
            <span aria-hidden="true" className="text-base font-medium">
              {name.charAt(0).toUpperCase()}
            </span>
          ) : (
            <UserRound className="size-5" />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <p className="truncate text-sm font-medium text-copy-primary">
            {displayName}
          </p>
          <span
            className={
              role === "Owner"
                ? "rounded-full border border-brand/30 bg-accent-dim px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-brand"
                : "rounded-full border border-border-subtle bg-elevated px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-copy-muted"
            }
          >
            {role}
          </span>
        </div>
        {email && (
          <p className="mt-1 truncate text-sm text-copy-muted">{email}</p>
        )}
      </div>
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={isRemoving || isRemoveDisabled}
          aria-label={`Remove access for ${email ?? displayName}`}
          className="shrink-0 text-error hover:bg-error/10 hover:text-error"
        >
          {isRemoving ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (
            <Trash2 className="size-5" />
          )}
        </Button>
      )}
    </div>
  )
}

async function getResponseError(response: Response) {
  const result: unknown = await response.json()

  if (
    typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error
  }

  return `Request failed (${response.status})`
}

export function ProjectShareDialog({
  projectId,
  isOwner,
  open,
  onOpenChange,
}: ProjectShareDialogProps) {
  const [owner, setOwner] = useState<ProjectOwner | null>(null)
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([])
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isInviting, setIsInviting] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [isCopied, setIsCopied] = useState(false)
  const loadRequestVersion = useRef(0)

  const loadCollaborators = useCallback(
    async (signal?: AbortSignal) => {
      const requestVersion = ++loadRequestVersion.current
      setIsLoading(true)
      setError("")

      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/collaborators`,
          { signal }
        )

        if (!response.ok) {
          throw new Error(await getResponseError(response))
        }

        const result: unknown = await response.json()
        if (
          typeof result !== "object" ||
          result === null ||
          !("owner" in result) ||
          !isProjectOwner(result.owner) ||
          !("collaborators" in result) ||
          !Array.isArray(result.collaborators) ||
          !result.collaborators.every(isCollaborator)
        ) {
          throw new Error("Unexpected collaborator response")
        }

        const isCurrentRequest =
          !signal?.aborted && requestVersion === loadRequestVersion.current
        if (isCurrentRequest) {
          setOwner(result.owner)
          setCollaborators(result.collaborators)
        }
        return isCurrentRequest
      } catch (loadError) {
        if (
          !signal?.aborted &&
          requestVersion === loadRequestVersion.current
        ) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load collaborators"
          )
        }
        return false
      } finally {
        if (
          !signal?.aborted &&
          requestVersion === loadRequestVersion.current
        ) {
          setIsLoading(false)
        }
      }
    },
    [projectId]
  )

  useEffect(() => {
    if (!open) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      void loadCollaborators(controller.signal)
    }, 0)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
      loadRequestVersion.current += 1
    }
  }, [open, projectId, loadCollaborators])

  useEffect(() => {
    if (!isCopied) return

    const timeout = window.setTimeout(() => setIsCopied(false), 1800)
    return () => window.clearTimeout(timeout)
  }, [isCopied])

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading || isInviting || removingId !== null) return

    setError("")
    setNotice("")
    setIsInviting(true)

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/collaborators`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      )

      if (!response.ok) {
        throw new Error(await getResponseError(response))
      }

      setEmail("")
      if (await loadCollaborators()) {
        setNotice("Collaborator added.")
      }
    } catch (inviteError) {
      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "Unable to add collaborator"
      )
    } finally {
      setIsInviting(false)
    }
  }

  async function handleRemove(collaboratorId: string) {
    if (isLoading || isInviting || removingId !== null) return

    setError("")
    setNotice("")
    setRemovingId(collaboratorId)

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/collaborators/${encodeURIComponent(collaboratorId)}`,
        { method: "DELETE" }
      )

      if (!response.ok) {
        throw new Error(await getResponseError(response))
      }

      loadRequestVersion.current += 1
      setCollaborators((current) =>
        current.filter((collaborator) => collaborator.id !== collaboratorId)
      )
      setNotice("Collaborator removed.")
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Unable to remove collaborator"
      )
    } finally {
      setRemovingId(null)
    }
  }

  async function handleCopyLink() {
    setError("")

    try {
      await navigator.clipboard.writeText(window.location.href)
      setIsCopied(true)
    } catch {
      setError("Unable to copy the project link.")
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setNotice("")
      setError("")
      setIsCopied(false)
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-hidden rounded-3xl border border-surface-border bg-elevated p-0 sm:max-w-[52rem]">
        <DialogHeader className="border-b border-surface-border px-7 py-6 pr-14">
          <DialogTitle className="text-lg font-semibold text-copy-primary">
            Share project
          </DialogTitle>
          <DialogDescription className="mt-2 text-copy-muted">
            Invite collaborators, copy the workspace link, and manage access.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto p-7">
          {isOwner && (
            <section className="flex items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface px-5 py-4">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-copy-primary">
                  Workspace link
                </h3>
                <p className="mt-1 text-sm text-copy-muted">
                  Share a direct link with teammates after you grant them access.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyLink}
                className="shrink-0 border-border-subtle bg-base text-copy-primary hover:bg-elevated"
              >
                {isCopied ? (
                  <>
                    <Check className="size-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Link2 className="size-4" />
                    Copy link
                  </>
                )}
              </Button>
            </section>
          )}

          {isOwner && (
            <form
              onSubmit={handleInvite}
              className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface p-4"
            >
              <div className="relative min-w-0 flex-1">
                <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-copy-muted" />
                <Input
                  id="collaborator-email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@company.com"
                  disabled={isInviting}
                  aria-label="Collaborator email address"
                  className="h-12 rounded-full border-border-subtle bg-elevated pl-11 text-copy-primary placeholder:text-copy-muted dark:bg-elevated"
                />
              </div>
              <Button
                type="submit"
                disabled={
                  isLoading ||
                  isInviting ||
                  removingId !== null ||
                  !email.trim()
                }
                className="h-10 shrink-0 rounded-xl bg-brand px-5 text-primary-foreground hover:bg-brand/90"
              >
                {isInviting ? "Adding..." : "Invite"}
              </Button>
            </form>
          )}

          <section aria-labelledby="people-with-access-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id="people-with-access-heading"
                className="text-sm font-medium text-copy-primary"
              >
                People with access
              </h3>
              <span className="text-sm text-copy-muted">
                {collaborators.length + (owner ? 1 : 0)} total
              </span>
            </div>

            <div className="max-h-72 space-y-3 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-copy-muted">
                  <LoaderCircle className="size-4 animate-spin" />
                  Loading people with access...
                </div>
              ) : (
                <>
                  {owner && (
                    <AccessRow
                      name={owner.name}
                      email={owner.email}
                      imageUrl={owner.imageUrl}
                      role="Owner"
                    />
                  )}
                  {collaborators.map((collaborator) => (
                    <AccessRow
                      key={collaborator.id}
                      name={collaborator.name}
                      email={collaborator.email}
                      imageUrl={collaborator.imageUrl}
                      role="Collaborator"
                      onRemove={
                        isOwner
                          ? () => handleRemove(collaborator.id)
                          : undefined
                      }
                      isRemoving={removingId === collaborator.id}
                      isRemoveDisabled={
                        isLoading || isInviting || removingId !== null
                      }
                    />
                  ))}
                  {collaborators.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-border-subtle px-4 py-5 text-center text-sm text-copy-muted">
                      No collaborators have been added yet.
                    </p>
                  )}
                </>
              )}
            </div>
          </section>

          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-success">
              {notice}
            </p>
          )}

        </div>
      </DialogContent>
    </Dialog>
  )
}
