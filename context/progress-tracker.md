# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Sidebar chat feed complete — validated room chat messages are shared over Liveblocks alongside the existing AI status feed

## Current Goal

- Continue with spec generation or the next prioritized feature unit.

## Completed

- 01-design-system — configured shadcn/ui and Tailwind with the Ghost AI dark theme tokens
- Installed shadcn primitives: Button, Card, Dialog, Input, Tabs, Textarea, and ScrollArea
- Added `lucide-react`
- Added reusable `lib/utils.ts` `cn()` helper
- Added Geist Sans and Geist Mono to the root layout
- 02-editor — added the fixed editor navbar, floating project sidebar, project tabs, empty states, and New Project action shell
- Confirmed the existing shadcn Dialog primitives support title, description, header, and footer patterns
- 03-auth — installed `@clerk/ui`, wrapped the app in `ClerkProvider`, added public sign-in/sign-up routes, protected `/editor`, redirected `/` by auth state, and added `UserButton` to the editor navbar
- Refined the auth pages to a 50/50 desktop layout with a token-colored brand panel and explicit Geist Sans typography
- 04-project-dailogs — added the editor home call to action, create/rename/delete dialogs, live slug preview, mock owned/shared projects, mobile sidebar backdrop, and readable, well-spaced dialog inputs; no API calls or persistence
- 05-prisma — added the Project and ProjectCollaborator models, cached Prisma client singleton for Accelerate/direct PostgreSQL connections, and applied the initial project persistence migration
- 06-project-apis — added authenticated project list/create/rename/delete routes, owner checks, and trimmed non-empty project names limited to 100 characters
- 07-wire-editor-home — replaced mock project state with server-fetched owned/shared projects, wired create/rename/delete mutations, aligned project and room IDs, validated project names, matched shared projects using verified email addresses, added workspace navigation, and streamed request-dependent data under Suspense
- 08-editor-workspace-shell — added server-side Clerk and project access checks inside a Suspense boundary for Cache Components, a reusable project-access helper, the AccessDenied state, project-aware navigation highlighting, and a polished three-panel workspace shell with a truncating two-column navbar and AI panel closed by default
- 09-share-dialog — added the screenshot-aligned share dialog with workspace-link copying and invite controls, an owner-and-collaborator access list with owner-only removal, Clerk profile enrichment for project members and owners, race-safe collaborator refreshes, and access checks across verified email addresses without adding a user table or schema changes
- 10-liveblock-setup — defined typed cursor/thinking presence and user metadata, added a cached Liveblocks server client and stable cursor colors, and implemented a Clerk-authenticated room-token endpoint that verifies project access before creating private rooms and issuing scoped session tokens
- 11-base-canvas — replaced the workspace placeholder with a typed React Flow canvas backed by Liveblocks room state, added room loading and connection-error states, and defined shared node and edge types
- 12-shape-panel — added a floating draggable shape toolbar, validated shape drag payloads, converted drop positions to React Flow coordinates, and rendered new custom canvas nodes with the default color and empty labels
- 13-node-shape — rendered rectangle, pill, and circle nodes with CSS and diamond, hexagon, and cylinder nodes with scalable SVGs; selected nodes use brighter borders, and shape drags use a matching native preview image
- 14-node-editing — added selected-node resize handles with minimum dimensions, centered double-click label editing, and shared updates through the existing Liveblocks node-change flow
- Canvas interaction fixes — node toolbar deletion uses Liveblocks' delete mutation, and shape drops center nodes on the cursor with React Flow coordinate conversion
- Node connections — added subtle connection handles on all four sides of each node; connections use the existing loose-mode React Flow setup and Liveblocks edge sync
- 15-node-color-toolbar — added a floating eight-swatch toolbar for selected nodes, with active selection rings, text-color hover glows, drag/pan guards, and Liveblocks node replace updates for background/text color pairs
- 16-edge-behavior — added a custom right-angle edge renderer with arrows, dim/rest and bright/active states, a wider interaction target, four-side subtle node handles, and EdgeLabelRenderer-based inline labels saved through collaborative edge updates
- Canvas history — added undo/redo controls and Cmd/Ctrl+Z plus Cmd/Ctrl+Y shortcuts using Liveblocks collaborative room history
- 18-starter-templates — added a three-template starter library, lightweight fixed-size diagram previews, an import dialog, navbar entry, and collaborative canvas replacement with fit-to-view behavior
- Starter template UI refinement — removed the inherited dialog width cap, fixed template description text-color/font-size collisions, and added responsive auto-fit cards with readable previews and import actions
- 19-presence-avatars-cursors — added canvas-only collaborator avatars with Clerk self rendering, five-avatar overflow, initials/photo fallbacks, live cursor presence broadcasting, and cursor overlays for remote participants
- 20-ai-sidebar-shell — separated the AI workspace into a component with Architect and Specs tabs, starter prompts, a local chat message shell, and a demo spec card
- 21-canvas-autosave — added authenticated save/load routes using private Vercel Blob snapshots, reused `Project.canvasJsonPath`, debounced canvas saves, restored snapshots only into empty rooms, surfaced storage errors, and added an explicit Save button
- 22-design-agent-api — added authenticated design trigger and token routes, a run-tracked `TaskRun` Prisma model and migration, and a minimal `design-agent` Trigger.dev task that logs the prompt and room ID without AI or canvas changes
- 23-design-agent-logic — added Gemini-based architecture actions using the specified `GOOGLE_AI_API_KEY`, server-side Liveblocks React Flow mutations for nodes and edges, allowed-shape/color validation, layout instructions, shared status events, AI presence, and visible sidebar progress/error states; `npm run build` passes
- 24-ai-presence-state — added a validated shared `ai-status-feed`, sidebar presence/status subscriptions, disabled and loading chat controls during active generation, and thinking spinners in live cursor badges; `npm run build` passes
- 25-sidebar-chat-feed — added a separate validated `ai-chat` Liveblocks feed, room-scoped chat message rendering with sender/timestamp/content, and send/error states without triggering AI tasks; restored prompt submission to the existing design-agent API after the chat-only regression

## In Progress

- None

## Next Up

- 26-ai-chat-functional

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- Add decisions that affect the system design or data model.

## Session Notes

- Clerk base keys are configured in `.env.local`; sign-in and sign-up routes use `/sign-in` and `/sign-up` without inventing additional environment variable names
- Configure `LIVEBLOCKS_SECRET_KEY` in the server environment for Liveblocks room authentication
- Configure `BLOB_READ_WRITE_TOKEN` for private Vercel Blob canvas snapshots
