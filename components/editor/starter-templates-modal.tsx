"use client"

import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CANVAS_TEMPLATES,
  type CanvasTemplate,
} from "@/components/editor/starter-templates"
import type { canvasNode } from "@/types/canvas"

interface StarterTemplatesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (template: CanvasTemplate) => void
}

interface PreviewNodeBounds {
  node: canvasNode
  left: number
  top: number
  width: number
  height: number
  centerX: number
  centerY: number
}

interface TemplatePreviewProps {
  template: CanvasTemplate
}

const PREVIEW_WIDTH = 400
const PREVIEW_HEIGHT = 260
const PREVIEW_PADDING = 28

function PreviewShape({ bounds }: { bounds: PreviewNodeBounds }) {
  const { node, left, top, width, height } = bounds
  const fill = node.data.color.background
  const stroke = "var(--border-subtle)"
  const shape = node.data.shape

  return (
    <g>
      {shape === "diamond" ? (
        <polygon
          points={`${left + width / 2},${top + 2} ${left + width - 2},${top + height / 2} ${left + width / 2},${top + height - 2} ${left + 2},${top + height / 2}`}
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
        />
      ) : shape === "hexagon" ? (
        <polygon
          points={`${left + width * 0.22},${top + 2} ${left + width * 0.78},${top + 2} ${left + width - 2},${top + height / 2} ${left + width * 0.78},${top + height - 2} ${left + width * 0.22},${top + height - 2} ${left + 2},${top + height / 2}`}
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
        />
      ) : shape === "cylinder" ? (
        <>
          <path
            d={`M${left + 2} ${top + height * 0.18} C${left + 2} ${top + height * 0.03} ${left + width - 2} ${top + height * 0.03} ${left + width - 2} ${top + height * 0.18} V${top + height * 0.82} C${left + width - 2} ${top + height * 0.97} ${left + 2} ${top + height * 0.97} ${left + 2} ${top + height * 0.82} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
          <ellipse
            cx={left + width / 2}
            cy={top + height * 0.18}
            rx={width / 2 - 2}
            ry={height * 0.1}
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
        </>
      ) : (
        <rect
          x={left + 1}
          y={top + 1}
          width={Math.max(width - 2, 1)}
          height={Math.max(height - 2, 1)}
          rx={
            shape === "circle"
              ? Math.min(width, height) / 2
              : shape === "pill"
                ? height / 2
                : 10
          }
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
        />
      )}
      <text
        x={bounds.centerX}
        y={bounds.centerY}
        fill={node.data.color.text}
        fontSize="10"
        fontWeight="500"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {node.data.label}
      </text>
    </g>
  )
}

function TemplatePreview({ template }: TemplatePreviewProps) {
  const nodeBounds = template.nodes.map((node) => {
    const width = node.width ?? 180
    const height = node.height ?? 100
    return {
      node,
      left: node.position.x,
      top: node.position.y,
      right: node.position.x + width,
      bottom: node.position.y + height,
      width,
      height,
    }
  })

  const minX = Math.min(...nodeBounds.map((bound) => bound.left))
  const minY = Math.min(...nodeBounds.map((bound) => bound.top))
  const maxX = Math.max(...nodeBounds.map((bound) => bound.right))
  const maxY = Math.max(...nodeBounds.map((bound) => bound.bottom))
  const scale = Math.min(
    (PREVIEW_WIDTH - PREVIEW_PADDING * 2) / Math.max(maxX - minX, 1),
    (PREVIEW_HEIGHT - PREVIEW_PADDING * 2) / Math.max(maxY - minY, 1)
  )
  const contentWidth = (maxX - minX) * scale
  const contentHeight = (maxY - minY) * scale
  const offsetX = (PREVIEW_WIDTH - contentWidth) / 2
  const offsetY = (PREVIEW_HEIGHT - contentHeight) / 2

  const boundsById = new Map(
    nodeBounds.map(({ node, left, top, width, height }) => [
      node.id,
      {
        node,
        left: (left - minX) * scale + offsetX,
        top: (top - minY) * scale + offsetY,
        width: width * scale,
        height: height * scale,
        centerX: (left - minX + width / 2) * scale + offsetX,
        centerY: (top - minY + height / 2) * scale + offsetY,
      },
    ])
  )

  return (
    <div
      className="aspect-[20/13] w-full overflow-hidden rounded-t-2xl bg-base"
      role="img"
      aria-label={`${template.name} diagram preview`}
    >
      <svg
        aria-hidden="true"
        className="size-full"
        viewBox={`0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {template.edges.map((edge) => {
          const source = boundsById.get(edge.source)
          const target = boundsById.get(edge.target)
          if (!source || !target) {
            return null
          }

          return (
            <line
              key={edge.id}
              x1={source.centerX}
              y1={source.centerY}
              x2={target.centerX}
              y2={target.centerY}
              stroke="var(--text-faint)"
              strokeWidth="1.5"
            />
          )
        })}
        {Array.from(boundsById.values()).map((bounds) => (
          <PreviewShape key={bounds.node.id} bounds={bounds} />
        ))}
      </svg>
    </div>
  )
}

export function StarterTemplatesModal({
  open,
  onOpenChange,
  onImport,
}: StarterTemplatesModalProps) {
  const handleImport = (template: CanvasTemplate) => {
    onImport(template)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[96dvh] w-[92vw] sm:max-w-[83rem] gap-0 overflow-hidden rounded-3xl border border-surface-border bg-elevated p-0 shadow-2xl [&_[data-slot=dialog-close]]:top-6 [&_[data-slot=dialog-close]]:right-6 [&_[data-slot=dialog-close]]:size-12 [&_[data-slot=dialog-close]]:rounded-full [&_[data-slot=dialog-close]]:border [&_[data-slot=dialog-close]]:border-surface-border [&_[data-slot=dialog-close]]:text-copy-muted [&_[data-slot=dialog-close]_svg]:size-5">
        <DialogHeader className="px-6 pt-6 pr-16 sm:px-9 sm:pt-8">
          <DialogTitle className="text-2xl font-semibold tracking-tight text-copy-primary sm:text-4xl">
            Import Template
          </DialogTitle>
          <DialogDescription className="max-w-5xl text-sm leading-6 text-copy-muted sm:text-lg sm:leading-8">
            Choose a starter template to pre-populate your canvas. Any existing
            nodes will be replaced — use{" "}
            <kbd className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 font-mono text-sm text-copy-secondary">
              ⌘Z
            </kbd>{" "}
            to undo.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[min(80vh,38rem)] min-h-0 px-6 pb-6 sm:px-9 sm:pb-9">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-5 pt-5">
            {CANVAS_TEMPLATES.map((template) => (
              <article
                key={template.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface"
              >
                <TemplatePreview template={template} />
                <div className="flex flex-1 flex-col gap-3 border-t border-surface-border p-5 sm:p-6">
                  <h3 className="text-base font-semibold leading-6 text-copy-primary sm:text-xl">
                    {template.name}
                  </h3>
                  <p className="flex-1 text-sm leading-6 text-copy-muted sm:text-lg sm:leading-[1.9rem]">
                    {template.description}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleImport(template)}
                    className="mt-1 h-12 w-full gap-2 rounded-xl border-border-subtle text-[1rem] font-medium text-copy-primary hover:border-brand/50 hover:bg-subtle sm:h-14"
                  >
                    <Download className="size-5" />
                    Import
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
