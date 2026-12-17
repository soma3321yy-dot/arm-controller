export function triggerHaptic(enabled: boolean, durationMs = 12): void {
  if (!enabled || typeof navigator === 'undefined') {
    return;
  }
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore unsupported environments
    }
  }
}
