import argparse
import asyncio
import json
import ssl
import websockets
from pynput.keyboard import Controller as Kb, Key
from pynput.mouse import Controller as Mouse, Button

kb = Kb()
mouse = Mouse()

KEY_MAP = {
    "w": "w",
    "a": "a",
    "s": "s",
    "d": "d",
    "jump": Key.space,
    "crouch": "c",
    "reload": "r",
    "knife": "f",
    "grenade": "g",
    "slot1": "1",
    "slot2": "2",
    "interact": "e",
    "scoreboard": Key.tab,
    "sprint": Key.shift,
}

SPECIAL_KEY_ALIASES = {
    "space": Key.space,
    "tab": Key.tab,
    "shift": Key.shift,
    "ctrl": Key.ctrl,
    "control": Key.ctrl,
    "alt": Key.alt,
    "esc": Key.esc,
    "escape": Key.esc,
    "enter": Key.enter,
    "return": Key.enter,
}

pressed_wasd = set()
pressed_buttons = set()


def resolve_custom_target(custom_key: str | None, default_name: str):
    if custom_key:
        norm = custom_key.strip().lower()
        if norm in ("mouse 1", "mouse1", "lmb"):
            return ("mouse", Button.left)
        if norm in ("mouse 2", "mouse2", "rmb"):
            return ("mouse", Button.right)
        if norm in SPECIAL_KEY_ALIASES:
            return ("key", SPECIAL_KEY_ALIASES[norm])
        if len(norm) == 1:
            return ("key", norm)
    if default_name == "fire":
        return ("mouse", Button.left)
    if default_name == "aim":
        return ("mouse", Button.right)
    if default_name in KEY_MAP:
        return ("key", KEY_MAP[default_name])
    return None


def release_all_inputs() -> None:
    for key_char in list(pressed_wasd):
        try:
            kb.release(key_char)
        except Exception:
            pass
    pressed_wasd.clear()

    for kind, target in list(pressed_buttons.values()):
        try:
            if kind == "mouse":
                mouse.release(target)
            else:
                kb.release(target)
        except Exception:
            pass
    pressed_buttons.clear()


async def handle_client(ws) -> None:
    global pressed_buttons
    pressed_buttons = {}
    remote = getattr(ws, "remote_address", ("unknown", 0))
    print(f"[AirAim] Controller connected from {remote[0]}:{remote[1]}")
    aim_rem_x = 0.0
    aim_rem_y = 0.0
    try:
        async for raw in ws:
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = msg.get("type")

            if msg_type == "ping":
                await ws.send(json.dumps({"type": "pong", "ts": msg.get("ts")}))

            elif msg_type == "movement":
                wasd = msg.get("wasd")
                if wasd is None:
                    x = float(msg.get("x", 0))
                    y = float(msg.get("y", 0))
                    wasd = {
                        "w": y <= -0.28,
                        "s": y >= 0.28,
                        "a": x <= -0.28,
                        "d": x >= 0.28,
                    }
                for k in ("w", "a", "s", "d"):
                    active = bool(wasd.get(k))
                    if active and k not in pressed_wasd:
                        kb.press(k)
                        pressed_wasd.add(k)
                    elif not active and k in pressed_wasd:
                        kb.release(k)
                        pressed_wasd.discard(k)

            elif msg_type == "aim":
                dx = float(msg.get("dx", 0))
                dy = float(msg.get("dy", 0))
                aim_rem_x += dx
                aim_rem_y += dy
                move_x = int(aim_rem_x)
                move_y = int(aim_rem_y)
                aim_rem_x -= move_x
                aim_rem_y -= move_y
                if move_x != 0 or move_y != 0:
                    mouse.move(move_x, move_y)

            elif msg_type == "button":
                name = str(msg.get("name", ""))
                pressed = bool(msg.get("pressed"))
                custom_key = msg.get("key")
                resolved = resolve_custom_target(custom_key, name)
                if resolved is not None:
                    kind, target = resolved
                    if pressed:
                        if kind == "mouse":
                            mouse.press(target)
                        else:
                            kb.press(target)
                        pressed_buttons[name] = (kind, target)
                    else:
                        active_target = pressed_buttons.pop(name, (kind, target))
                        if active_target[0] == "mouse":
                            mouse.release(active_target[1])
                        else:
                            kb.release(active_target[1])
    finally:
        release_all_inputs()
        print(f"[AirAim] Controller disconnected ({remote[0]}:{remote[1]})")


async def main() -> None:
    parser = argparse.ArgumentParser(description="AirAim MacBook Local WebSocket Helper")
    parser.add_argument("--host", default="0.0.0.0", help="Bind address (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8765, help="WebSocket port (default: 8765)")
    parser.add_argument("--cert", default=None, help="Optional TLS certificate PEM path for wss://")
    parser.add_argument("--key", default=None, help="Optional TLS private key PEM path for wss://")
    args = parser.parse_args()

    ssl_context = None
    scheme = "ws"
    if args.cert and args.key:
        ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ssl_context.load_cert_chain(certfile=args.cert, keyfile=args.key)
        scheme = "wss"

    async with websockets.serve(handle_client, args.host, args.port, ssl=ssl_context):
        print(f"AirAim Mac helper listening on {scheme}://{args.host}:{args.port}")
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        release_all_inputs()
        print("\n[AirAim] Mac helper stopped.")
