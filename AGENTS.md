# VYRON AI project guide

VYRON AI is a static React and Vite PWA. Vite produces the deployable site in `dist`. Netlify uses the checked-in `netlify.toml`; the same output can be hosted by Vercel or Cloudflare Pages. Use Node.js 22 or newer and npm with the committed lockfile.

- `src/App.jsx` contains the app shell, welcome view, chat history, settings, and install instructions. Hash navigation preserves the mounted conversation when the user opens another view.
- `src/botpress.js` fetches the supplied public Botpress Webchat configuration and mounts `VdkEdgeWebchat` in embed mode. Keep the SDK adapter here. Use the published runtime’s mount callback for the welcome portal and chat controls. The supplied runtime is independently hosted, so recheck the callback shape and scoped widget styles if the embed version changes.
- Botpress owns the message transcript, session identity, and conversation history. The app reads history through the same Webchat client and does not duplicate transcripts. Theme settings are scoped to the open app session.
- `src/styles.css` contains Tailwind’s import, theme tokens, responsive workspace styles, and overrides scoped to the embedded chat. Keep keyboard navigation, reduced-motion support, and narrow screen layouts when changing it.
- `src/useInstall.js` handles the browser install prompt and manual guidance. `manifest.json` is the source for the web app manifest. `src/sw.js` precaches static app files and serves the cached shell for offline navigation. Leave external Botpress requests outside the service worker’s caching routes.
- `public/img/` holds the static welcome artwork and install icons. The welcome art uses Netlify Image CDN on the default Netlify domain and has a local WebP fallback on other hosts or offline.

Keep deployment-specific settings out of the frontend unless they are public. Never add provider credentials to the client bundle.
