import React, { useState } from 'react';
import { X, Copy, Check, ShieldCheck } from 'lucide-react';

interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MAC_HELPER_SNIPPET = `import asyncio, json, websockets
from pynput.keyboard import Controller as Kb, Key
from pynput.mouse import Controller as Mouse, Button

kb, mouse = Kb(), Mouse()
KEY_MAP = {"w": "w", "a": "a", "s": "s", "d": "d", "sprint": Key.shift,
           "jump": Key.space, "crouch": "c", "reload": "r", "knife": "f",
           "grenade": "g", "slot1": "1", "slot2": "2", "interact": "e", "scoreboard": Key.tab}
SPECIAL = {"space": Key.space, "tab": Key.tab, "shift": Key.shift}
pressed_wasd = set()

async def handler(ws):
    async for raw in ws:
        msg = json.loads(raw)
        t = msg.get("type")
        if t == "ping":
            await ws.send(json.dumps({"type": "pong", "ts": msg.get("ts")}))
        elif t == "movement":
            wasd = msg.get("wasd") or {}
            for k in ("w", "a", "s", "d"):
                active = bool(wasd.get(k))
                if active and k not in pressed_wasd:
                    kb.press(k); pressed_wasd.add(k)
                elif not active and k in pressed_wasd:
                    kb.release(k); pressed_wasd.discard(k)
        elif t == "aim":
            mouse.move(msg.get("dx", 0), msg.get("dy", 0))
        elif t == "button":
            name, down, ck = msg.get("name"), bool(msg.get("pressed")), msg.get("key")
            k = (SPECIAL.get(ck.lower(), ck.lower()) if ck else KEY_MAP.get(name))
            if name == "fire" and not ck:
                mouse.press(Button.left) if down else mouse.release(Button.left)
            elif name == "aim" and not ck:
                mouse.press(Button.right) if down else mouse.release(Button.right)
            elif k is not None:
                kb.press(k) if down else kb.release(k)

async def main():
    async with websockets.serve(handler, "0.0.0.0", 8765):
        print("AirAim Mac helper listening on ws://0.0.0.0:8765")
        await asyncio.Future()

asyncio.run(main())`;

export const SetupGuideModal: React.FC<SetupGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(MAC_HELPER_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-guide-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0A1124] border border-sky-500/25 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <h2
            id="setup-guide-title"
            className="font-display text-lg font-semibold text-white"
          >
            MacBook Local Wi-Fi Setup Guide
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-300">
          <div className="flex items-start gap-2.5 rounded-xl bg-sky-950/35 border border-sky-500/25 p-3 text-xs text-sky-200">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              AirAim runs purely in your browser and never executes shell
              commands or sends control data to external servers. To translate
              WebSocket messages into real Mac keyboard and mouse input for
              Chrome FPS games, run a lightweight local helper on your MacBook.
            </span>
          </div>

          <ol className="space-y-2.5 list-decimal list-inside text-xs sm:text-sm leading-relaxed">
            <li>
              Connect your Android phone and MacBook to the{' '}
              <strong className="text-white">same Wi-Fi network</strong>.
            </li>
            <li>
              Find your MacBook local IP in{' '}
              <span className="text-slate-100 font-medium">
                System Settings → Wi-Fi → Details
              </span>{' '}
              (or run <code className="font-mono-tabular text-cyan-300">ipconfig getifaddr en0</code> in Terminal).
            </li>
            <li>
              Install <code className="font-mono-tabular text-cyan-300">websockets</code> and{' '}
              <code className="font-mono-tabular text-cyan-300">pynput</code> on your MacBook, grant Terminal{' '}
              <strong className="text-white">Accessibility</strong> permission in macOS Privacy & Security, and start the helper on port <code className="font-mono-tabular text-cyan-300">8765</code>.
            </li>
            <li>
              Open AirAim on your Android phone in landscape orientation, open{' '}
              <strong className="text-white">Connect</strong>, enter your Mac IP and port <code className="font-mono-tabular text-cyan-300">8765</code>, and tap <strong className="text-white">Connect</strong>.
            </li>
          </ol>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-300">
                Sample Python Mac Helper (airaim_mac_bridge.py)
              </span>
              <button
                type="button"
                onClick={copySnippet}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Script</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-xl bg-[#050814] border border-slate-800 p-3 text-[11px] font-mono-tabular text-cyan-200 overflow-x-auto leading-relaxed">
              {MAC_HELPER_SNIPPET}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
