# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- 07-wire-editor-home — editor home project APIs are wired

## Current Goal

- Prepare for canvas behavior and persistence feature units.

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

## In Progress

- None

## Next Up

- Implement canvas behavior and persistence feature units from the feature specifications

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- Add decisions that affect the system design or data model.

## Session Notes

- Clerk base keys are configured in `.env.local`; sign-in and sign-up routes use `/sign-in` and `/sign-up` without inventing additional environment variable names
