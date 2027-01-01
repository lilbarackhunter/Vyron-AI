# Project memory

## Product intent & audience

- **VYRON AI** — a chat-assistant PWA wrapping an externally hosted Botpress AI webchat. No own backend beyond the static app; Botpress owns transcripts, session identity, and history.
- Built as installable PWA (offline static-asset caching via custom service worker) with Netlify deploy config.
- Stack: React 19, Vite 6, Tailwind CSS 4, PWA plugin, lucide-react icons; Node 22+ (`.nvmrc`).
- Structure: `index.html` → `src/main.jsx` → `src/App.jsx` (welcome screen, chat, history, settings); `src/botpress.js` (chat embed), `src/useInstall.js` (install prompt), `src/sw.js`, `src/styles.css`.
- A Supabase project is connected but has **no tables yet** — empty slate.
- **Phase 1 feature now in progress: Task Management.** User prioritises reliability, security, scalability. Read-only investigation done; no files modified yet.

## Brand personality & voice

- Assistant-branded, AI-first identity ("VYRON AI"); actual UI copy/voice not yet documented in detail.

## Visual design & UX direction

- Tailwind 4 utilities + lucide-react icons. App shell has four destinations: Welcome, Chat, History, Settings — a Tasks page would slot in as a new sidebar destination.
- PWA UX is first-class: install prompt handling, offline static caching; history/settings already degrade gracefully without the agent.
- No confirmed colors, typography, or spacing details yet.

## Decisions, constraints & rationale

- Source was extracted from `vyron-ai-source.zip` into project root; the zip stays at root as a backup — never delete it.
- Committed lockfile from the zip replaced the auto-generated one (zip's version is what the project was built/tested with). Production build verified clean on Node 22+.
- `npm audit`: 4 moderate advisories, none high/critical; lockfile intentionally untouched — user expects minimal, scoped changes; no unrelated modifications.
- **Botpress integration findings:** pure client-side embed of `VdkEdgeWebchat` (hardcoded public host + bot ID in `botpress.js`); app control limited to `interfaceControls` (setDraft, focus, switchConversation, newConversation, setTheme) plus reading conversation metadata for history. No webhook/message interception/server hook exists. Identity is anonymous per-browser Botpress session — not durable, not a valid ownership anchor for user data.
- **No existing task/todo/reminder logic and no local persistence** (no localStorage/IndexedDB) anywhere in the source.
- **Recommended plan (agreed direction pending user confirmation):**
  1. Phase 1a: Supabase email/password auth + `tasks` table (`user_id`, `title`, `notes`, `status`, `priority`, `due_at`, `completed_at`, `botpress_conversation_id`, timestamps) with deny-by-default RLS on `auth.uid()`, indexes on `(user_id, status)` and `(user_id, due_at)`; direct client↔Supabase CRUD for the Tasks UI.
  2. Phase 1b: Supabase edge function as a Botpress tool — JWT-verified, validated inputs, generic errors — so the agent mutates real task data. Never parse chat text in the browser for task intent (no auth/transactional guarantees).
  3. Phase 2: reminders via Postgres cron + scheduled edge function + web push through the existing service worker (browser timers unreliable for a PWA). `due_at` schema in place from day one.
  4. Phase 3: automated workflows (recurring tasks, state-change hooks) in scheduled edge functions, never in the client.
- "Assign to others" deferred unless required — changes RLS from owner-only to membership-based policies.
- Tasks UI must be fully independent of the Botpress runtime so tasks remain usable when the agent is down. Tasks decoupled from Botpress sessions; optional link via `botpress_conversation_id`.
- Server is the source of truth from day one; offline write-queue is a later enhancement only.

## Open questions & assumptions

- **Blocking user decision:** app currently has no sign-in; confirm email/password auth is acceptable before building Phase 1a.
- Does "assign tasks to other people" need to be in Phase 1, or can it be deferred?
- If any secrets exist in Botpress config or source, they must move to secure storage — not yet audited.
- Whether the 4 moderate audit advisories should be addressed is still unresolved.
- Scope of the Settings screen and history reset behaviour verified only by file names.
- Exact visual design (colors, fonts, spacing) and brand voice still undocumented.