# Project memory

## Product intent & audience

- **VYRON AI** — a chat-assistant web app wrapping an externally hosted Botpress AI chat widget.
- No backend of its own: AI responses, conversation history, and sessions live in the external Botpress service.
- Built as an installable PWA (offline-capable via a custom service worker) with a Netlify deploy config included.
- Runtime deps: React 19, React DOM, lucide-react (icons). Build tooling: Vite 6, Tailwind CSS 4, PWA plugin. Requires Node 22+.
- Entry point: `index.html` → `src/main.jsx` → `src/App.jsx` (app shell: welcome screen, chat, history, settings). Supporting modules: `src/botpress.js` (chat integration), `src/useInstall.js` (install prompt), `src/sw.js` (service worker).

## Brand personality & voice

- Not yet observed in detail; product name "VYRON AI" suggests an assistant-branded, AI-first identity. To be refined from actual UI copy.

## Visual design & UX direction

- Tech implies Tailwind CSS 4 utility styling with lucide-react icons.
- UI structure includes: welcome screen, chat view, conversation history, and a settings screen (per `App.jsx` composition).
- PWA UX matters: install prompt handling (`useInstall.js`) and offline support (`sw.js`) are first-class features.
- No confirmed colors, typography, or layout details yet.

## Decisions, constraints & rationale

- Project source was originally delivered only as `vyron-ai-source.zip` (plus a lockfile) at the project root — the import failed with "could not read package.json" because nothing was unpacked.
- Code inspection was done in a temp copy without modifying the working directory (user asked for inspection only, no file changes). Source is complete and well-formed: all 9 files consistent, no missing imports or config issues.
- Production build verified to succeed with zero errors on the available Node 22+.
- The only fix needed is unpacking the zip into the project root (merging the existing lockfile); no code changes are required. Awaiting user approval before unpacking.

## Open questions & assumptions

- Assumption: user wants the zip unpacked as-is next; awaiting explicit go-ahead.
- Botpress integration details (endpoint/config, any keys or credentials) not yet examined — if secrets are embedded in source, they should be moved to secure storage.
- Exact visual design (colors, fonts, spacing) and brand voice not yet documented.
- Scope of "settings" screen and how conversation history is surfaced/reset is unverified beyond file names.