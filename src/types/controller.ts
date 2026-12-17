export type ButtonName =
  | 'fire'
  | 'aim'
  | 'jump'
  | 'crouch'
  | 'reload'
  | 'knife'
  | 'grenade'
  | 'slot1'
  | 'slot2'
  | 'interact'
  | 'scoreboard'
  | 'sprint';

export type HudElementId =
  | 'leftJoystick'
  | 'freeLookPad'
  | 'fireLeft'
  | 'fireRight'
  | 'aim'
  | 'sniperLock'
  | 'jump'
  | 'crouch'
  | 'reload'
  | 'knife'
  | 'grenade'
  | 'slot1'
  | 'slot2'
  | 'interact'
  | 'scoreboard';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type Handedness = 'right' | 'left';
export type AdsActivationMode = 'hold' | 'toggle';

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
  key?: string;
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
  aimSensitivity: number; // Base look sensitivity (0.4 - 3.0)
  aimCurveStrength: number; // Velocity curve strength (0.0 - 2.5)
  adsSensitivityMultiplier: number; // ADS multiplier (0.20 - 1.50)
  adsMode: AdsActivationMode; // Hold or Toggle ADS activation
  fireSensitivityReductionEnabled: boolean; // Reduce look sensitivity while firing (ADS only)
  fireSensitivityMultiplier: number; // Multiplier applied while firing during ADS (0.30 - 1.00)
  aimSmoothing: number; // EMA smoothing 0 - 100 (%)
  aimDeadzone: number; // Look jitter dead-zone in px (0.0 - 2.5)
  autoFireWhileAds: boolean; // Automatically fire while ADS is held
  handedness: Handedness;
  vibrationEnabled: boolean;
  wasdMapping: boolean;
  deadzone: number; // Left stick deadzone (0.05 - 0.30)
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
  kind: 'joystick' | 'lookpad' | 'button';
  /** Normalized X position (0 = left safe edge, 1 = right safe edge) */
  xNorm: number;
  /** Normalized Y position (0 = top safe edge, 1 = bottom safe edge) */
  yNorm: number;
  width: number;
  height: number;
  opacity: number; // 0.25 - 1.0
  /** Editable keyboard/mouse binding label (e.g. "Space", "F", "Tab", "Mouse 1") */
  keyBind?: string;
  /** When true for freeLookPad, automatically occupies the full free-look half of canvas */
  fillHalfScreen?: boolean;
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
