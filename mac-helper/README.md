# AirAim MacBook WebSocket Helper

This folder is a **separate local service** that runs on your MacBook over your local Wi-Fi network. It receives JSON controller packets from the AirAim web app / Android PWA and translates them into macOS keyboard (`WASD`, `Space`, `R`, `C`, `Shift`) and mouse (`move`, left/right click) events for FPS games running in Google Chrome.

It is **never** deployed to static web hosting and does not require Google Cloud or any external server.

## 1. Install Dependencies

```bash
cd mac-helper
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## 2. Grant macOS Accessibility Permission

Go to **System Settings → Privacy & Security → Accessibility** and enable your Terminal app (Terminal, iTerm2, or VS Code) so `pynput` can inject keyboard and mouse events.

## 3. Find Your MacBook Local IP

```bash
ipconfig getifaddr en0
```

## 4. Run the Helper

Standard LAN mode (`ws://`):
```bash
python airaim_mac_bridge.py --port 8765
```

Optional TLS mode (`wss://`) when connecting from an **HTTPS-hosted** static site / Android PWA:
```bash
python airaim_mac_bridge.py --port 8765 --cert /path/to/cert.pem --key /path/to/key.pem
```
(You can generate a trusted local cert with `mkcert` or terminate TLS via Caddy / Tailscale / Cloudflare Tunnel.)
