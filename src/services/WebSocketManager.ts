import type {
  ButtonName,
  ConnectionState,
  ControllerMessage,
  WasdState,
} from '../types/controller';
import {
  buildAimMessage,
  buildButtonMessage,
  buildMovementMessage,
} from '../utils/controllerMath';

type StateListener = (state: ConnectionState) => void;
type MessageListener = (msg: ControllerMessage) => void;

export interface WebSocketManagerOptions {
  heartbeatIntervalMs?: number;
  heartbeatTimeoutMs?: number;
  maxReconnectAttempts?: number;
}

export class WebSocketManager {
  private socket: WebSocket | null = null;
  private state: ConnectionState = {
    status: 'disconnected',
    url: null,
    latencyMs: null,
    errorMessage: null,
    reconnectAttempt: 0,
    lastHeartbeatAt: null,
  };

  private stateListeners = new Set<StateListener>();
  private txListeners = new Set<MessageListener>();

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private manualDisconnect = false;
  private autoReconnect = true;
  private lastUrl: string | null = null;
  private lastPingSentAt: number | null = null;

  private readonly heartbeatIntervalMs: number;
  private readonly heartbeatTimeoutMs: number;
  private readonly maxReconnectAttempts: number;

  constructor(options: WebSocketManagerOptions = {}) {
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 2000;
    this.heartbeatTimeoutMs = options.heartbeatTimeoutMs ?? 6500;
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? 5;
  }

  public getState(): ConnectionState {
    return { ...this.state };
  }

  public setAutoReconnect(enabled: boolean): void {
    this.autoReconnect = enabled;
    if (!enabled && this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeTransmitted(listener: MessageListener): () => void {
    this.txListeners.add(listener);
    return () => {
      this.txListeners.delete(listener);
    };
  }

  private emitState(patch: Partial<ConnectionState>): void {
    this.state = { ...this.state, ...patch };
    const snapshot = this.getState();
    this.stateListeners.forEach((listener) => listener(snapshot));
  }

  private clearTimers(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
  }

  private cleanupSocket(): void {
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      try {
        if (
          this.socket.readyState === WebSocket.OPEN ||
          this.socket.readyState === WebSocket.CONNECTING
        ) {
          this.socket.close(1000, 'Client closed');
        }
      } catch {
        // Ignore close errors
      }
      this.socket = null;
    }
  }

  public connect(url: string): void {
    this.manualDisconnect = false;
    this.lastUrl = url;
    this.clearTimers();
    this.cleanupSocket();

    this.emitState({
      status: 'connecting',
      url,
      errorMessage: null,
      latencyMs: null,
    });

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch (err) {
      const reason =
        err instanceof Error
          ? err.message
          : 'Unable to open WebSocket connection.';
      this.emitState({
        status: 'error',
        errorMessage: reason,
      });
      return;
    }

    this.socket = ws;

    this.connectTimeoutTimer = setTimeout(() => {
      if (this.socket === ws && ws.readyState === WebSocket.CONNECTING) {
        this.cleanupSocket();
        this.handleConnectionDrop(
          'Connection timed out. Verify your Mac helper is running on the same Wi-Fi.',
        );
      }
    }, 5000);

    ws.onopen = () => {
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.emitState({
        status: 'connected',
        url,
        errorMessage: null,
        reconnectAttempt: 0,
        lastHeartbeatAt: Date.now(),
      });
      this.startHeartbeat();
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as {
          type?: string;
          ts?: number;
        };
        if (parsed && parsed.type === 'pong') {
          const now = Date.now();
          const rtt =
            typeof parsed.ts === 'number'
              ? Math.max(1, now - parsed.ts)
              : this.lastPingSentAt
                ? Math.max(1, now - this.lastPingSentAt)
                : null;
          this.emitState({
            latencyMs: rtt,
            lastHeartbeatAt: now,
          });
        }
      } catch {
        // Non-JSON or unrecognized server message ignored gracefully
      }
    };

    ws.onerror = () => {
      // Browser fires onclose immediately after onerror with minimal details
      if (this.state.status === 'connecting') {
        this.emitState({
          errorMessage:
            'Could not reach Mac helper. Check IP, port, and local Wi-Fi.',
        });
      }
    };

    ws.onclose = (event) => {
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      this.socket = null;

      if (this.manualDisconnect) {
        this.emitState({
          status: 'disconnected',
          latencyMs: null,
          reconnectAttempt: 0,
          errorMessage: null,
        });
        return;
      }

      const closeReason =
        event.reason ||
        this.state.errorMessage ||
        'Connection to Mac helper closed.';
      this.handleConnectionDrop(closeReason);
    };
  }

  private handleConnectionDrop(reason: string): void {
    if (
      this.autoReconnect &&
      this.lastUrl &&
      this.state.reconnectAttempt < this.maxReconnectAttempts
    ) {
      const nextAttempt = this.state.reconnectAttempt + 1;
      const delayMs = Math.min(8000, 1000 * Math.pow(1.6, nextAttempt - 1));
      this.emitState({
        status: 'reconnecting',
        latencyMs: null,
        reconnectAttempt: nextAttempt,
        errorMessage: `${reason} Retrying (${nextAttempt}/${this.maxReconnectAttempts})...`,
      });
      this.reconnectTimer = setTimeout(() => {
        if (!this.manualDisconnect && this.lastUrl) {
          this.connect(this.lastUrl);
        }
      }, delayMs);
    } else {
      this.emitState({
        status: 'error',
        latencyMs: null,
        errorMessage: reason,
      });
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
    }
    this.sendHeartbeatPing();
    this.heartbeatTimer = setInterval(() => {
      const lastBeat = this.state.lastHeartbeatAt;
      if (lastBeat && Date.now() - lastBeat > this.heartbeatTimeoutMs) {
        this.cleanupSocket();
        this.clearTimers();
        this.handleConnectionDrop('Heartbeat timed out (no pong from Mac helper).');
        return;
      }
      this.sendHeartbeatPing();
    }, this.heartbeatIntervalMs);
  }

  private sendHeartbeatPing(): void {
    const now = Date.now();
    this.lastPingSentAt = now;
    this.sendRaw({ type: 'ping', ts: now });
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.clearTimers();
    this.cleanupSocket();
    this.emitState({
      status: 'disconnected',
      latencyMs: null,
      reconnectAttempt: 0,
      errorMessage: null,
    });
  }

  public reconnect(): void {
    if (!this.lastUrl) {
      return;
    }
    this.emitState({ reconnectAttempt: 0 });
    this.connect(this.lastUrl);
  }

  public isConnected(): boolean {
    return (
      this.state.status === 'connected' &&
      this.socket !== null &&
      this.socket.readyState === WebSocket.OPEN
    );
  }

  public sendMovement(x: number, y: number, wasd?: WasdState): boolean {
    return this.sendRaw(buildMovementMessage(x, y, wasd), true);
  }

  public sendAim(dx: number, dy: number): boolean {
    return this.sendRaw(buildAimMessage(dx, dy), true);
  }

  public sendButton(name: ButtonName, pressed: boolean, key?: string): boolean {
    return this.sendRaw(buildButtonMessage(name, pressed, key), false);
  }

  private sendRaw(payload: ControllerMessage, dropIfCongested = false): boolean {
    if (!this.isConnected() || !this.socket) {
      return false;
    }
    // Drop stale high-frequency look/movement updates instead of queuing backlog
    if (dropIfCongested && this.socket.bufferedAmount > 1024) {
      return false;
    }
    try {
      this.socket.send(JSON.stringify(payload));
      this.txListeners.forEach((listener) => listener(payload));
      return true;
    } catch {
      return false;
    }
  }

  public destroy(): void {
    this.disconnect();
    this.stateListeners.clear();
    this.txListeners.clear();
  }
}
