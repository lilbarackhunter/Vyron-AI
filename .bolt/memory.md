# Project memory

## Product intent & audience

- **VYRON AI** — chat-assistant PWA wrapping an externally hosted Botpress webchat; Botpress owns transcripts, sessions, history. Static app only; deployed to Netlify.
- Stack: React 19, Vite 6, Tailwind CSS 4, lucide-react icons; Node 22+ (`.nvmrc`). Structure: `src/main.jsx` → `src/App.jsx` (welcome, chat, history, settings), `src/botpress.js`, `src/useInstall.js`, `src/sw.js`, `src/styles.css`.
- **Phase 1A (auth foundation) is complete.** Next: Tasks page (create/complete/delete) on the new `tasks` table, then a Botpress bridge so the agent can add tasks from chat.
- "Assign to others" explicitly deferred to a later phase — Phase 1 is individual task management only.

## Brand personality & voice

- Assistant-branded, AI-first identity; exact voice/copy still undocumented. Auth screen deliberately styled to match existing app look.

## Visual design & UX direction

- Tailwind 4 utilities + theme tokens (dark/light aware); auth screen and sign-out row built on existing tokens — no UI redesign introduced.
- App shell destinations: Welcome, Chat, History, Settings (Tasks page will slot in as new destination). Sign-in is an entry gate in front of the existing app, not a redesign.
- PWA UX first-class: install prompt, offline static caching; history/settings degrade gracefully without the agent.

## Decisions, constraints & rationale

- `vyron-ai-source.zip` stays at project root as backup — never delete. Zip's lockfile is canonical; audit shows 4 moderate advisories, lockfile intentionally untouched.
- **Auth (Phase 1A, shipped):**
  - Supabase email/password auth; email confirmation off so accounts sign in immediately; sessions persist across reloads.
  - New deps/files: `@supabase/supabase-js`; `src/lib/supabase.js` (single shared client); `src/auth.js` (`useAuth` hook: session bootstrap, sign-up/in/out). Env vars `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` already present; anon key is public-by-design, no secrets in browser source.
  - `App.jsx` wraps app in auth gate; Settings shows signed-in email + Sign out. Botpress, install, chat/history/settings UI untouched.
- **Database:** Supabase project was empty; `tasks` table created via migration — `user_id` (defaults `auth.uid()`), `title`, `notes`, `status`, `priority`, `due_at`, `completed_at`, timestamps; indexes `(user_id, status)`, `(user_id, due_at)`; RLS on with four owner-only policies, ownership/audit-field tamper check, no anonymous access, grants to `authenticated` only. Verified live.
- **Botpress constraints:** pure client-side embed (`VdkEdgeWebchat`, hardcoded public host + bot ID); only `interfaceControls` available; Botpress anonymous sessions are not a valid ownership anchor. Tasks fully decoupled from Botpress runtime so tasks work when the agent is down; optional link via `botpress_conversation_id`.
- Agreed later phases: 1b Botpress tool via JWT-verified Supabase edge function (never parse chat text in browser for task intent); 2 reminders via `pg_cron` + scheduled edge function + web push through existing service worker; 3 recurring/automation in server-side functions only. Server is source of truth from day one; offline write-queue later.
- No unnecessary UI changes; minimal scoped diffs expected by the user.

## Open questions & assumptions

- Manual test of sign-up → reload persistence → sign out → sign in not yet done in a browser.
- Whether the 4 moderate audit advisories should be addressed remains unresolved.
- Exact brand voice, colors, typography, spacing still undocumented.
- Scope of Settings screen and history reset behaviour verified only by file names.
- Any secrets in Botpress config/source must move to secure storage — audit not yet done.