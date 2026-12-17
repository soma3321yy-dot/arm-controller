import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FINE_ADJUST_SENSITIVITY_FACTOR,
  isAnyLockActive,
  isMovementStickActive,
  shouldBlockMainLookInput,
} from './sniperLock';

const IDLE_WASD = { w: false, a: false, s: false, d: false };
const MOVING_W = { w: true, a: false, s: false, d: false };
const MOVING_D = { w: false, a: false, s: false, d: true };

test('isMovementStickActive detects any active WASD direction', () => {
  assert.equal(isMovementStickActive(IDLE_WASD), false);
  assert.equal(isMovementStickActive(MOVING_W), true);
  assert.equal(isMovementStickActive(MOVING_D), true);
});

test('Sniper Lock ignores main look while WASD is active and allows look when idle', () => {
  const sniperOnly = { sniperLockEnabled: true, hardLockEnabled: false };
  assert.equal(shouldBlockMainLookInput(sniperOnly, IDLE_WASD), false);
  assert.equal(shouldBlockMainLookInput(sniperOnly, MOVING_W), true);
  assert.equal(shouldBlockMainLookInput(sniperOnly, MOVING_D), true);
});

test('Hard Lock blocks main look completely even when movement stick is idle', () => {
  const hardOnly = { sniperLockEnabled: false, hardLockEnabled: true };
  assert.equal(shouldBlockMainLookInput(hardOnly, IDLE_WASD), true);
  assert.equal(shouldBlockMainLookInput(hardOnly, MOVING_W), true);

  const bothLocks = { sniperLockEnabled: true, hardLockEnabled: true };
  assert.equal(shouldBlockMainLookInput(bothLocks, IDLE_WASD), true);
});

test('Main look is unblocked when both locks are OFF', () => {
  const unlocked = { sniperLockEnabled: false, hardLockEnabled: false };
  assert.equal(shouldBlockMainLookInput(unlocked, IDLE_WASD), false);
  assert.equal(shouldBlockMainLookInput(unlocked, MOVING_W), false);
  assert.equal(isAnyLockActive(unlocked), false);
  assert.equal(FINE_ADJUST_SENSITIVITY_FACTOR, 0.1);
});
