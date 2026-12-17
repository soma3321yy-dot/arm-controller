import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAimMessage,
  buildButtonMessage,
  buildMovementMessage,
  computeAimDelta,
  mapMovementToWasd,
  normalizeJoystickVector,
  shouldAutoSprint,
  validateConnectionConfig,
} from './controllerMath';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  sanitizePreferences,
  savePreferences,
} from './preferences';

test('normalizeJoystickVector returns neutral at center and inside deadzone', () => {
  const center = normalizeJoystickVector(0, 0, 50, 0.12);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);
  assert.equal(center.magnitude, 0);
  assert.deepEqual(center.wasd, { w: false, a: false, s: false, d: false });

  const insideDeadzone = normalizeJoystickVector(4, -3, 50, 0.12); // dist=5 => mag=0.10 <= 0.12
  assert.equal(insideDeadzone.x, 0);
  assert.equal(insideDeadzone.y, 0);
});

test('normalizeJoystickVector clamps to unit circle and maps WASD forward-right', () => {
  const result = normalizeJoystickVector(60, -80, 50, 0.1);
  assert.ok(result.magnitude <= 1);
  assert.ok(result.x > 0.5 && result.x <= 1);
  assert.ok(result.y < -0.5 && result.y >= -1);
  assert.equal(result.wasd.w, true);
  assert.equal(result.wasd.d, true);
  assert.equal(result.wasd.s, false);
  assert.equal(result.wasd.a, false);
});

test('mapMovementToWasd handles cardinal and diagonal directions', () => {
  assert.deepEqual(mapMovementToWasd(0, -0.8), { w: true, a: false, s: false, d: false });
  assert.deepEqual(mapMovementToWasd(-0.7, 0.7), { w: false, a: true, s: true, d: false });
  assert.deepEqual(mapMovementToWasd(0.1, -0.1), { w: false, a: false, s: false, d: false });
});

test('shouldAutoSprint triggers only when left stick is pushed past 90% forward', () => {
  assert.equal(shouldAutoSprint(0), false);
  assert.equal(shouldAutoSprint(-0.89), false);
  assert.equal(shouldAutoSprint(-0.9), false);
  assert.equal(shouldAutoSprint(-0.91), true);
  assert.equal(shouldAutoSprint(-1.0), true);
  assert.equal(shouldAutoSprint(0.95), false);
});

test('computeAimDelta scales by sensitivity and filters micro-noise', () => {
  assert.deepEqual(computeAimDelta(0.05, -0.05, 1.0), { dx: 0, dy: 0 });
  assert.deepEqual(computeAimDelta(10, -4, 1.5), { dx: 15, dy: -6 });
  const clamped = computeAimDelta(500, -500, 2.0, 120);
  assert.deepEqual(clamped, { dx: 120, dy: -120 });
});

test('validateConnectionConfig validates IPv4, hostnames, ports, and mixed-content', () => {
  const badIp = validateConnectionConfig('999.168.1.1', '8765', 'http:');
  assert.equal(badIp.valid, false);

  const badPort = validateConnectionConfig('192.168.1.15', '70000', 'http:');
  assert.equal(badPort.valid, false);

  const emptyHost = validateConnectionConfig('   ', '8765', 'http:');
  assert.equal(emptyHost.valid, false);

  const validLan = validateConnectionConfig('192.168.1.42', '8765', 'http:');
  assert.equal(validLan.valid, true);
  assert.equal(validLan.url, 'ws://192.168.1.42:8765');
  assert.equal(validLan.mixedContentWarning, false);

  const validHttps = validateConnectionConfig('192.168.1.42', '8765', 'https:');
  assert.equal(validHttps.valid, true);
  assert.equal(validHttps.mixedContentWarning, true);

  const validWss = validateConnectionConfig('192.168.1.42', '8765', 'https:', 'wss');
  assert.equal(validWss.valid, true);
  assert.equal(validWss.url, 'wss://192.168.1.42:8765');
  assert.equal(validWss.mixedContentWarning, false);
});

test('protocol builders produce exact expected JSON shapes', () => {
  assert.deepEqual(buildMovementMessage(0.5, -0.8), {
    type: 'movement',
    x: 0.5,
    y: -0.8,
  });
  assert.deepEqual(buildAimMessage(12, -4), {
    type: 'aim',
    dx: 12,
    dy: -4,
  });
  assert.deepEqual(buildButtonMessage('fire', true), {
    type: 'button',
    name: 'fire',
    pressed: true,
  });
  assert.deepEqual(buildButtonMessage('fire', false), {
    type: 'button',
    name: 'fire',
    pressed: false,
  });
});

test('preferences load, sanitize, and persist in storage', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  assert.deepEqual(loadPreferences(mockStorage), DEFAULT_PREFERENCES);
  assert.equal(DEFAULT_PREFERENCES.adsMode, 'toggle');

  const dirty = sanitizePreferences({
    joystickSize: 999,
    aimSensitivity: 0.1,
    aimCurveStrength: 8,
    adsSensitivityMultiplier: 0.05,
    adsMode: 'hold',
    fireSensitivityReductionEnabled: false,
    fireSensitivityMultiplier: 0.1,
    aimSmoothing: 140,
    aimDeadzone: 10,
    autoFireWhileAds: true,
    handedness: 'left',
    vibrationEnabled: false,
  });
  assert.equal(dirty.joystickSize, 176);
  assert.equal(dirty.aimSensitivity, 0.4);
  assert.equal(dirty.aimCurveStrength, 2.5);
  assert.equal(dirty.adsSensitivityMultiplier, 0.2);
  assert.equal(dirty.adsMode, 'hold');
  assert.equal(dirty.fireSensitivityReductionEnabled, false);
  assert.equal(dirty.fireSensitivityMultiplier, 0.3);
  assert.equal(dirty.aimSmoothing, 100);
  assert.equal(dirty.aimDeadzone, 2.5);
  assert.equal(dirty.autoFireWhileAds, true);
  assert.equal(dirty.handedness, 'left');
  assert.equal(dirty.vibrationEnabled, false);

  savePreferences(dirty, mockStorage);
  const loaded = loadPreferences(mockStorage);
  assert.equal(loaded.handedness, 'left');
  assert.equal(loaded.joystickSize, 176);
  assert.equal(loaded.adsMode, 'hold');
  assert.equal(loaded.fireSensitivityReductionEnabled, false);
  assert.equal(loaded.autoFireWhileAds, true);
});
