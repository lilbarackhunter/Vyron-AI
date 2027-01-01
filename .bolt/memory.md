# Project memory

## Product intent & audience

- **VYRON AI** — a chat-assistant web app wrapping an externally hosted Botpress AI chat widget.
- No backend of its own: AI responses, conversation history, and sessions live in the external Botpress service.
- Built as an installable PWA (offline-capable via a custom service worker) with a Netlify deploy config included.
- Runtime deps: React 19, React DOM, lucide-react (icons). Build tooling: Vite 6, Tailwind CSS 4, PWA plugin. Requires Node 22+ (`.nvmrc` present).
- Entry point: `index.html` → `src/main.jsx` → `src/App.jsx` (app shell: welcome screen, chat, history, settings). Supporting modules: `src/botpress.js` (chat integration), `src/useInstall.js` (install prompt), `src/sw.js` (service worker), `src/styles.css`.
- Project root now contains the full extracted source: `package.json`, `index.html`, `vite.config.js`, `manifest.json`, `netlify.toml`, `public/` (icons, welcome image), `README.md`, `AGENTS.md`.

## Brand personality & voice

- Not yet observed in detail; product name "VYRON AI" suggests an assistant-branded, AI-first identity. To be refined from actual UI copy.

## Visual design & UX direction

- Tailwind CSS 4 utility styling with lucide-react icons.
- UI structure includes: welcome screen, chat view, conversation history, and a settings screen (per `App.jsx` composition).
- PWA UX matters: install prompt handling (`useInstall.js`) and offline support (`sw.js`) are first-class features.
- No confirmed colors, typography, or layout details yet.

## Decisions, constraints & rationale

- Source was originally delivered only as `vyron-ai-source.zip` (import initially failed with "could not read package.json" because nothing was unpacked).
- The zip has now been extracted into the project root per user request, preserving directory structure; the ZIP backup is intentionally kept at root as a backup and must not be deleted.
- The auto-generated root lockfile was replaced with the project's committed lockfile from the zip (they differed; the zip's version is what the project was built/tested with).
- Dependencies installed successfully; production build verified clean with zero errors on Node 22+.
- `npm audit` reports 4 moderate advisories, no high/critical. Lockfile intentionally left untouched (user requested no unrelated changes); user may ask to address these separately later.
- User expects minimal, scoped changes — avoid unrelated modifications.

## Open questions & assumptions

- Botpress integration details (endpoint/config, any credentials) not yet examined — if secrets are embedded in source, they should be moved to secure storage.
- Exact visual design (colors, fonts, spacing) and brand voice not yet documented.
- Scope of "settings" screen and how conversation history is surfaced/reset is unverified beyond file names.
- Whether the user wants the 4 moderate audit advisories investigated is unresolved.