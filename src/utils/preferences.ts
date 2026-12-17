import type { ControllerPreferences } from '../types/controller';

export const PREFERENCES_STORAGE_KEY = 'airaim.preferences.v2';

export const DEFAULT_PREFERENCES: ControllerPreferences = {
  joystickSize: 136,
  aimSensitivity: 1.4,
  aimCurveStrength: 1.0,
  adsSensitivityMultiplier: 0.65,
  adsMode: 'toggle',
  fireSensitivityReductionEnabled: true,
  fireSensitivityMultiplier: 0.75,
  aimSmoothing: 35,
  aimDeadzone: 0.3,
  autoFireWhileAds: false,
  handedness: 'right',
  vibrationEnabled: true,
  wasdMapping: true,
  deadzone: 0.12,
  autoReconnect: true,
  macIp: '192.168.1.100',
  macPort: '8765',
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, value));
}

export function sanitizePreferences(
  raw: Partial<ControllerPreferences> | null | undefined,
): ControllerPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }

  return {
    joystickSize: Math.round(
      clampNumber(raw.joystickSize, 108, 176, DEFAULT_PREFERENCES.joystickSize),
    ),
    aimSensitivity:
      Math.round(
        clampNumber(raw.aimSensitivity, 0.4, 3.0, DEFAULT_PREFERENCES.aimSensitivity) *
          10,
      ) / 10,
    aimCurveStrength:
      Math.round(
        clampNumber(
          raw.aimCurveStrength,
          0.0,
          2.5,
          DEFAULT_PREFERENCES.aimCurveStrength,
        ) * 10,
      ) / 10,
    adsSensitivityMultiplier:
      Math.round(
        clampNumber(
          raw.adsSensitivityMultiplier,
          0.2,
          1.5,
          DEFAULT_PREFERENCES.adsSensitivityMultiplier,
        ) * 100,
      ) / 100,
    adsMode: raw.adsMode === 'hold' ? 'hold' : 'toggle',
    fireSensitivityReductionEnabled:
      typeof raw.fireSensitivityReductionEnabled === 'boolean'
        ? raw.fireSensitivityReductionEnabled
        : DEFAULT_PREFERENCES.fireSensitivityReductionEnabled,
    fireSensitivityMultiplier:
      Math.round(
        clampNumber(
          raw.fireSensitivityMultiplier,
          0.3,
          1.0,
          DEFAULT_PREFERENCES.fireSensitivityMultiplier,
        ) * 100,
      ) / 100,
    aimSmoothing: Math.round(
      clampNumber(raw.aimSmoothing, 0, 100, DEFAULT_PREFERENCES.aimSmoothing),
    ),
    aimDeadzone:
      Math.round(
        clampNumber(raw.aimDeadzone, 0.0, 2.5, DEFAULT_PREFERENCES.aimDeadzone) * 10,
      ) / 10,
    autoFireWhileAds:
      typeof raw.autoFireWhileAds === 'boolean'
        ? raw.autoFireWhileAds
        : DEFAULT_PREFERENCES.autoFireWhileAds,
    handedness: raw.handedness === 'left' ? 'left' : 'right',
    vibrationEnabled:
      typeof raw.vibrationEnabled === 'boolean'
        ? raw.vibrationEnabled
        : DEFAULT_PREFERENCES.vibrationEnabled,
    wasdMapping:
      typeof raw.wasdMapping === 'boolean'
        ? raw.wasdMapping
        : DEFAULT_PREFERENCES.wasdMapping,
    deadzone:
      Math.round(
        clampNumber(raw.deadzone, 0.05, 0.3, DEFAULT_PREFERENCES.deadzone) * 100,
      ) / 100,
    autoReconnect:
      typeof raw.autoReconnect === 'boolean'
        ? raw.autoReconnect
        : DEFAULT_PREFERENCES.autoReconnect,
    macIp:
      typeof raw.macIp === 'string'
        ? raw.macIp.slice(0, 64)
        : DEFAULT_PREFERENCES.macIp,
    macPort:
      typeof raw.macPort === 'string'
        ? raw.macPort.slice(0, 8)
        : DEFAULT_PREFERENCES.macPort,
  };
}

export function loadPreferences(
  storage: Pick<Storage, 'getItem'> | null | undefined =
    typeof window !== 'undefined' ? window.localStorage : null,
): ControllerPreferences {
  if (!storage) {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const serialized = storage.getItem(PREFERENCES_STORAGE_KEY);
    if (!serialized) {
      return { ...DEFAULT_PREFERENCES };
    }
    const parsed = JSON.parse(serialized) as Partial<ControllerPreferences>;
    return sanitizePreferences(parsed);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(
  prefs: ControllerPreferences,
  storage: Pick<Storage, 'setItem'> | null | undefined =
    typeof window !== 'undefined' ? window.localStorage : null,
): void {
  if (!storage) {
    return;
  }

  try {
    const sanitized = sanitizePreferences(prefs);
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
