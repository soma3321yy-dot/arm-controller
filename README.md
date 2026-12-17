# AirAim — Mobile FPS Controller

AirAim turns an Android phone into a wireless, landscape-first virtual FPS controller for browser FPS games running in Google Chrome on a MacBook over the same local Wi-Fi network.

The frontend is a **100% static React + TypeScript + Vite PWA** that runs completely free on GitHub Pages, Cloudflare Pages, Netlify, or Vercel—with no Google Cloud, Cloud Run, Firebase, or backend API required.

## Repository Structure

- `src/` — Static React + TypeScript controller & customizable HUD layout editor (`dist/` after `npm run build`)
- `public/` — PWA `manifest.json`, PNG/SVG icons, `_redirects`, `_headers`
- `mac-helper/` — Separate local Python WebSocket bridge (`airaim_mac_bridge.py`) that runs on your MacBook
- `.github/workflows/deploy.yml` — Automated free GitHub Pages CI/CD deployment
- `vercel.json` — Free Vercel static hosting config

## Static Hosting & Dependency Audit

- **Frontend dependencies**: Only React, Vite, Tailwind CSS, Lucide icons, TypeScript, and `vite-plugin-pwa`. Unused template packages (`@google/genai`, `express`, `dotenv`, `@types/express`) have been removed.
- **No backend required**: All controller preferences, HUD layouts, and custom profiles are stored locally in the browser (`localStorage`), and **Demo Mode** runs 100% client-side.
- **Configurable WebSocket**: The Connection Panel lets you configure any Mac IP/hostname, port (default `8765`), and `ws://` or `wss://` protocol.

## Free Static Deployment Options

### Option 1: GitHub Pages (100% Free)
1. Push this repository to GitHub (`main` branch).
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml` (tests, typecheck, `npm run build`, and deploys `dist/` to `https://<username>.github.io/<repo>/`).

### Option 2: Cloudflare Pages / Netlify / Vercel (100% Free)
1. Connect your GitHub repository in **Cloudflare Pages**, **Netlify**, or **Vercel**.
2. Use these build settings:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
3. SPA routing and PWA service worker/manifest headers are preconfigured via `vercel.json`, `public/_redirects`, and `public/_headers`.

## Installing the Android PWA (via HTTPS)

1. Open your deployed HTTPS URL (e.g., `https://<username>.github.io/AirAim/` or your Cloudflare/Netlify/Vercel URL) in **Google Chrome** on Android.
2. Tap **Install App** in AirAim's top bar (or Chrome's **⋮ → Install app**).
3. Launch **AirAim** from your home screen—it opens in **standalone** landscape mode with browser navigation bars hidden, and preserves all saved layouts and settings locally.

## Connecting to Your MacBook (Separate Local Service)

Run the standalone helper in `mac-helper/` on your MacBook on the same Wi-Fi network:

```bash
cd mac-helper
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python airaim_mac_bridge.py --port 8765
```

See [`mac-helper/README.md`](mac-helper/README.md) for macOS Accessibility permission steps and optional `wss://` TLS flags when connecting from an HTTPS-hosted PWA.

## Local Development & Verification

```bash
npm install
npm test
npm run lint
npm run build
```
