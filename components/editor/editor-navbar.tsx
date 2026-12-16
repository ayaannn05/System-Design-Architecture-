"use client"

import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Share2,
  Sparkles,
} from "lucide-react"
import { UserButton } from "@clerk/nextjs"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface EditorNavbarProps {
  isSidebarOpen: boolean
  onToggleSidebar: () => void
  projectName?: string
  isAiSidebarOpen?: boolean
  onToggleAiSidebar?: () => void
  workspace?: boolean
  onShare?: () => void
}

export function EditorNavbar({
  isSidebarOpen,
  onToggleSidebar,
  projectName,
  isAiSidebarOpen = false,
  onToggleAiSidebar,
  workspace = false,
  onShare,
}: EditorNavbarProps) {
  return (
    <header
      className={cn(
        "z-50 grid h-14 shrink-0 items-center border-b border-surface-border bg-surface",
        workspace
          ? "relative grid-cols-[minmax(0,1fr)_auto] px-4"
          : "fixed inset-x-0 top-0 grid-cols-[1fr_auto_1fr] px-3"
      )}
    >
      <div className="flex min-w-0 items-center justify-start">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? "Close project sidebar" : "Open project sidebar"}
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="size-5" />
          ) : (
            <PanelLeftOpen className="size-5" />
          )}
        </Button>
        {workspace && projectName && (
          <div className="min-w-0 pl-2">
            <h1 className="truncate text-sm font-medium leading-5 text-copy-primary">
              {projectName}
            </h1>
            <p className="text-xs leading-4 text-copy-muted">Workspace</p>
          </div>
        )}
      </div>

      {!workspace && (
        <div className="min-w-0 px-3 text-center">
          {projectName && (
            <h1 className="truncate text-sm font-medium text-copy-primary">
              {projectName}
            </h1>
          )}
        </div>
      )}
      <div className="flex items-center justify-end gap-1">
        {projectName && (
          <>
            {onShare && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onShare}
                className="text-copy-muted"
              >
                <Share2 className="size-4" />
                Share
              </Button>
            )}
            {onToggleAiSidebar && (
              <Button
                type="button"
                variant={isAiSidebarOpen ? "secondary" : "ghost"}
                size={workspace ? "sm" : "icon"}
                onClick={onToggleAiSidebar}
                aria-label={isAiSidebarOpen ? "Close AI sidebar" : "Open AI sidebar"}
                aria-expanded={isAiSidebarOpen}
                className={cn(
                  workspace &&
                    isAiSidebarOpen &&
                    "bg-brand text-primary-foreground hover:bg-brand/90",
                  workspace && !isAiSidebarOpen && "text-copy-muted"
                )}
              >
                <Sparkles className="size-4" />
                {workspace ? "AI" : isAiSidebarOpen ? (
                  <PanelRightClose className="size-5" />
                ) : (
                  <PanelRightOpen className="size-5" />
                )}
              </Button>
            )}
          </>
        )}
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-8",
            },
          }}
        />
      </div>
    </header>
  )
}
