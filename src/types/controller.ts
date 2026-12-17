export type ButtonName = 'fire' | 'jump' | 'reload' | 'crouch' | 'sprint' | 'aim';

export type HudElementId =
  | 'leftJoystick'
  | 'rightJoystick'
  | 'fire'
  | 'aim'
  | 'jump'
  | 'reload'
  | 'crouch'
  | 'sprint';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type Handedness = 'right' | 'left';

export interface WasdState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
}

export interface MovementPayload {
  type: 'movement';
  x: number;
  y: number;
  wasd?: WasdState;
}

export interface AimPayload {
  type: 'aim';
  dx: number;
  dy: number;
}

export interface ButtonPayload {
  type: 'button';
  name: ButtonName;
  pressed: boolean;
}

export interface HeartbeatPingPayload {
  type: 'ping';
  ts: number;
}

export type ControllerMessage =
  | MovementPayload
  | AimPayload
  | ButtonPayload
  | HeartbeatPingPayload;

export interface ControllerPreferences {
  joystickSize: number; // Base diameter in px (108 - 176)
  aimSensitivity: number; // Multiplier (0.4 - 3.0)
  handedness: Handedness;
  vibrationEnabled: boolean;
  wasdMapping: boolean;
  deadzone: number; // 0.05 - 0.30
  autoReconnect: boolean;
  macIp: string;
  macPort: string;
}

export interface ConnectionState {
  status: ConnectionStatus;
  url: string | null;
  latencyMs: number | null;
  errorMessage: string | null;
  reconnectAttempt: number;
  lastHeartbeatAt: number | null;
}

export interface HudElementLayout {
  id: HudElementId;
  label: string;
  kind: 'joystick' | 'button';
  /** Normalized X position (0 = left safe edge, 1 = right safe edge) */
  xNorm: number;
  /** Normalized Y position (0 = top safe edge, 1 = bottom safe edge) */
  yNorm: number;
  width: number;
  height: number;
  opacity: number; // 0.25 - 1.0
}

export type BuiltInPresetKey = 'default' | 'compact' | 'custom';

export interface LayoutProfile {
  id: string;
  name: string;
  builtIn: boolean;
  presetKey?: BuiltInPresetKey;
  elements: Record<HudElementId, HudElementLayout>;
}

export interface LayoutStoreState {
  activeProfileId: string;
  isLocked: boolean;
  snapToGrid: boolean;
  profiles: LayoutProfile[];
}
