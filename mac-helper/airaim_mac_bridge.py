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
    "reload": "r",
    "crouch": "c",
    "sprint": Key.shift,
}

pressed_wasd = set()
pressed_buttons = set()


def release_all_inputs() -> None:
    for key_char in list(pressed_wasd):
        try:
            kb.release(key_char)
        except Exception:
            pass
    pressed_wasd.clear()

    for btn_name in list(pressed_buttons):
        try:
            if btn_name == "fire":
                mouse.release(Button.left)
            elif btn_name == "aim":
                mouse.release(Button.right)
            elif btn_name in KEY_MAP:
                kb.release(KEY_MAP[btn_name])
        except Exception:
            pass
    pressed_buttons.clear()


async def handle_client(ws) -> None:
    remote = getattr(ws, "remote_address", ("unknown", 0))
    print(f"[AirAim] Controller connected from {remote[0]}:{remote[1]}")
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
                if dx != 0 or dy != 0:
                    mouse.move(dx, dy)

            elif msg_type == "button":
                name = msg.get("name")
                pressed = bool(msg.get("pressed"))
                if name == "fire":
                    if pressed:
                        mouse.press(Button.left)
                        pressed_buttons.add("fire")
                    else:
                        mouse.release(Button.left)
                        pressed_buttons.discard("fire")
                elif name == "aim":
                    if pressed:
                        mouse.press(Button.right)
                        pressed_buttons.add("aim")
                    else:
                        mouse.release(Button.right)
                        pressed_buttons.discard("aim")
                elif name in KEY_MAP:
                    key_obj = KEY_MAP[name]
                    if pressed:
                        kb.press(key_obj)
                        pressed_buttons.add(name)
                    else:
                        kb.release(key_obj)
                        pressed_buttons.discard(name)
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
