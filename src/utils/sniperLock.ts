import type { WasdState } from '../types/controller';

export interface SniperLockConfig {
  sniperLockEnabled: boolean;
  hardLockEnabled: boolean;
}

export const FINE_ADJUST_SENSITIVITY_FACTOR = 0.1; // 10% sensitivity for Fine Adjust

/**
 * Returns true when any WASD direction is currently active on the movement stick.
 */
export function isMovementStickActive(wasd: WasdState): boolean {
  return Boolean(wasd.w || wasd.a || wasd.s || wasd.d);
}

/**
 * Determines whether main free-look dx/dy deltas should be ignored:
 * - Hard Lock blocks main free-look completely regardless of movement.
 * - Sniper Lock blocks main free-look only while the movement stick has active WASD input.
 * - Fine Adjust and ADS/Fire buttons remain active and independent.
 */
export function shouldBlockMainLookInput(
  lock: SniperLockConfig,
  wasd: WasdState,
): boolean {
  if (lock.hardLockEnabled) {
    return true;
  }
  if (lock.sniperLockEnabled && isMovementStickActive(wasd)) {
    return true;
  }
  return false;
}

export function isAnyLockActive(lock: SniperLockConfig): boolean {
  return lock.sniperLockEnabled || lock.hardLockEnabled;
}
