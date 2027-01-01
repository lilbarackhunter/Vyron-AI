# VYRON AI

VYRON AI is a mobile-friendly, installable AI assistant built with React, Vite, and Tailwind CSS. It embeds the existing Botpress agent using the public webchat configuration supplied for this project. Botpress handles messages, replies, and history for the visitor’s browser session and identity. Workbox provides the service worker for the app interface.

## Use the app on Netlify

1. Open the HTTPS URL for this Netlify project and sign in if prompted. The project currently requires access to the Netlify team.
2. Type a message or choose a suggested prompt to fill the composer. Press the send button, then use **Copy** below the assistant’s reply.
3. Use **New chat** for a separate conversation. Open **Chat history** to search for and resume previous conversations from the same browser profile on the same site.
4. Open **Settings** to change the theme for the current session or see installation options.

## Install on a phone or computer

1. Open the deployed HTTPS site in your regular browser. If you opened it from a messaging app, open the link in Safari or Chrome first.
2. Select **Install app** in VYRON AI. Accept the browser prompt if it appears.
3. On iPhone or iPad, open the site in Safari, tap **Share**, then select **Add to Home Screen**. On Android, open Chrome’s menu and look for **Install app** or **Add to Home screen**. On desktop Chrome or Edge, look for the install icon in the address bar or use the browser menu.
4. Launch VYRON AI from your home screen or app launcher. After an online visit has cached the interface, it can open offline. Sending messages and retrieving history from Botpress require an internet connection.

## Deploy with a free hosting plan

You can deploy from a browser if the source is in a GitHub repository you control. GitHub’s web interface can upload the source files to a new repository. Keep the project folder structure intact and include `package-lock.json`. Choose one host below. Hosting plans have usage limits, and Botpress usage is billed or capped separately under your Botpress plan.

| Host | Steps |
| --- | --- |
| **Netlify** | Open the project already linked to this run. Netlify reads `netlify.toml` and builds from the linked repository. For a separate project, import your Git repository and deploy it. |
| **Vercel** | Import the Git repository on Vercel. Choose **Vite**, use `npm run build` as the build command and `dist` as the output directory, then select **Deploy**. Vercel’s Hobby plan is for personal, non-commercial projects. |
| **Cloudflare Pages** | Create a **Pages** project from your Git repository. Choose the Vite preset if offered, set the build command to `npm run build` and the build output directory to `dist`, then deploy. |

Open the HTTPS URL provided by your host and send a message to check the Botpress connection. There are no environment variables to configure. If you update the agent’s public embed details, replace the public host and bot identifier near the top of `src/botpress.js`. Keep private Botpress credentials out of the source code and browser configuration.

## Run locally

1. Install Node.js 22 or newer and open a terminal in this project folder.
2. Run `npm ci` to install dependencies.
3. Run `npm run dev` and open the URL printed in the terminal.
4. To try installation or offline launch locally, run `npm run build`, then `npm run preview`. Open the localhost preview URL in a supported browser. The service worker is registered by the production build.
