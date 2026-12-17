import type {
  AimPayload,
  ButtonName,
  ButtonPayload,
  MovementPayload,
  WasdState,
} from '../types/controller';

export interface NormalizedStickResult {
  x: number;
  y: number;
  thumbX: number;
  thumbY: number;
  magnitude: number;
  wasd: WasdState;
}

export interface ConnectionValidationResult {
  valid: boolean;
  url: string | null;
  error: string | null;
  mixedContentWarning: boolean;
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Maps normalized X/Y (-1..+1) movement to WASD booleans.
 * Screen-aligned convention: y < 0 is forward (W), y > 0 is backward (S),
 * x < 0 is strafe left (A), x > 0 is strafe right (D).
 */
export function mapMovementToWasd(
  x: number,
  y: number,
  threshold = 0.28,
): WasdState {
  return {
    w: y <= -threshold,
    s: y >= threshold,
    a: x <= -threshold,
    d: x >= threshold,
  };
}

/**
 * Returns true when the left joystick is pushed past 90% forward (negative Y).
 */
export function shouldAutoSprint(y: number, forwardThreshold = 0.9): boolean {
  return -y > forwardThreshold;
}

/**
 * Normalizes raw pointer offsets relative to joystick center into [-1, +1]
 * with radial clamping and deadzone compensation.
 */
export function normalizeJoystickVector(
  rawDx: number,
  rawDy: number,
  maxRadius: number,
  deadzone = 0.12,
): NormalizedStickResult {
  if (maxRadius <= 0) {
    return {
      x: 0,
      y: 0,
      thumbX: 0,
      thumbY: 0,
      magnitude: 0,
      wasd: { w: false, a: false, s: false, d: false },
    };
  }

  const dist = Math.hypot(rawDx, rawDy);
  if (dist === 0) {
    return {
      x: 0,
      y: 0,
      thumbX: 0,
      thumbY: 0,
      magnitude: 0,
      wasd: { w: false, a: false, s: false, d: false },
    };
  }

  const clampedDist = Math.min(dist, maxRadius);
  const scale = clampedDist / dist;
  const thumbX = rawDx * scale;
  const thumbY = rawDy * scale;

  const rawMag = clampedDist / maxRadius;
  const safeDeadzone = Math.max(0, Math.min(0.45, deadzone));

  if (rawMag <= safeDeadzone) {
    return {
      x: 0,
      y: 0,
      thumbX,
      thumbY,
      magnitude: 0,
      wasd: { w: false, a: false, s: false, d: false },
    };
  }

  const rescaledMag = (rawMag - safeDeadzone) / (1 - safeDeadzone);
  const dirX = rawDx / dist;
  const dirY = rawDy / dist;

  const x = roundTo(dirX * rescaledMag, 3);
  const y = roundTo(dirY * rescaledMag, 3);

  return {
    x,
    y,
    thumbX,
    thumbY,
    magnitude: roundTo(rescaledMag, 3),
    wasd: mapMovementToWasd(x, y),
  };
}

/**
 * Computes relative FPS camera aiming deltas from consecutive touch coordinates.
 * Applies sensitivity multiplier and filters sub-pixel noise without cursor anchoring.
 */
export function computeAimDelta(
  deltaPxX: number,
  deltaPxY: number,
  sensitivity: number,
  maxDeltaPerEvent = 160,
): { dx: number; dy: number } {
  const safeSens = Math.max(0.1, Math.min(5, sensitivity));
  const scaledX = deltaPxX * safeSens;
  const scaledY = deltaPxY * safeSens;

  const clamp = (v: number) =>
    Math.max(-maxDeltaPerEvent, Math.min(maxDeltaPerEvent, v));

  const dx = Math.abs(scaledX) < 0.2 ? 0 : roundTo(clamp(scaledX), 2);
  const dy = Math.abs(scaledY) < 0.2 ? 0 : roundTo(clamp(scaledY), 2);

  return { dx, dy };
}

/**
 * Validates Mac IP/hostname and WebSocket port and builds the ws:// URL.
 */
export function validateConnectionConfig(
  hostInput: string,
  portInput: string,
  pageProtocol = 'http:',
  wsProtocol: 'ws' | 'wss' = 'ws',
): ConnectionValidationResult {
  let effectiveProtocol: 'ws' | 'wss' = wsProtocol;
  let host = hostInput.trim();
  const portText = portInput.trim();

  if (host.startsWith('wss://')) {
    effectiveProtocol = 'wss';
    host = host.slice(6);
  } else if (host.startsWith('ws://')) {
    effectiveProtocol = 'ws';
    host = host.slice(5);
  }

  if (!host) {
    return {
      valid: false,
      url: null,
      error: 'Enter your MacBook local IP address or hostname.',
      mixedContentWarning: false,
    };
  }

  if (/\s/.test(host) || host.includes('://')) {
    return {
      valid: false,
      url: null,
      error: 'Enter only the IP or hostname (for example, 192.168.1.24).',
      mixedContentWarning: false,
    };
  }

  const ipv4Match = /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
  if (ipv4Match) {
    const octets = host.split('.').map(Number);
    if (octets.some((n) => n < 0 || n > 255)) {
      return {
        valid: false,
        url: null,
        error: 'IPv4 octets must be between 0 and 255.',
        mixedContentWarning: false,
      };
    }
  } else {
    const hostnameValid = /^[a-zA-Z0-9.-]+$/.test(host);
    if (!hostnameValid) {
      return {
        valid: false,
        url: null,
        error: 'Host contains unsupported characters.',
        mixedContentWarning: false,
      };
    }
  }

  if (!/^\d+$/.test(portText)) {
    return {
      valid: false,
      url: null,
      error: 'Port must be a number between 1 and 65535.',
      mixedContentWarning: false,
    };
  }

  const portNum = Number(portText);
  if (portNum < 1 || portNum > 65535) {
    return {
      valid: false,
      url: null,
      error: 'Port must be between 1 and 65535.',
      mixedContentWarning: false,
    };
  }

  const isLocalhost = host === 'localhost' || host === '127.0.0.1';
  const mixedContentWarning =
    pageProtocol === 'https:' && effectiveProtocol === 'ws' && !isLocalhost;

  return {
    valid: true,
    url: `${effectiveProtocol}://${host}:${portNum}`,
    error: null,
    mixedContentWarning,
  };
}

export function buildMovementMessage(
  x: number,
  y: number,
  wasd?: WasdState,
): MovementPayload {
  return wasd ? { type: 'movement', x, y, wasd } : { type: 'movement', x, y };
}

export function buildAimMessage(dx: number, dy: number): AimPayload {
  return { type: 'aim', dx, dy };
}

export function buildButtonMessage(
  name: ButtonName,
  pressed: boolean,
  key?: string,
): ButtonPayload {
  return key ? { type: 'button', name, pressed, key } : { type: 'button', name, pressed };
}
