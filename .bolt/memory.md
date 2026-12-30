# Project memory

## Product intent & audience

- Project: a Student Management System built with Bolt (Vite + React stack).
- User's current goal: get the complete source code into a GitHub repository, working from a mobile phone, without modifying the project.
- Likely a student/educational context (mentions a "project guide" who may need to view the repo).

## Brand personality & voice

- No explicit brand direction yet; user appreciates clear, practical, step-by-step guidance suitable for mobile use.

## Visual design & UX direction

- Built on the Bolt Vite + React template stack (see `.bolt/prompt` for tooling instructions); no custom visual decisions recorded yet.
- Project reportedly includes pages, components, and database setup files (per user description of the export scope).

## Decisions, constraints & rationale

- User works on mobile; ZIP export/download is desktop-only in Bolt, so the chosen path is Bolt's native GitHub integration (creates and pushes the repo from the app) rather than a ZIP download.
- Constraint honored: do not modify the existing project while setting up export.
- Known limitation: GitHub sync may pause on mobile; final sync completes when the project is next opened on desktop. User accepted this as fine for a one-time upload.
- Reference docs shared: Bolt support pages on GitHub integration (support.bolt.new/integrations/git) and project/backup limitations (support.bolt.new/managing-projects/rollback-backup).

## Open questions & assumptions

- Assumed the user's goal is satisfied by pushing to GitHub directly (no ZIP needed); confirm if a local ZIP is still required.
- Repository visibility (public vs. private) not yet decided; user may make it public so their project guide can view it.
- No deployment, CI, or hosting requirements expressed yet.
- No authentication or secure-storage requirements recorded so far.