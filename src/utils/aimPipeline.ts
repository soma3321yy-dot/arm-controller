export interface AimPipelineConfig {
  baseSensitivity: number; // 0.4 - 3.0
  curveStrength: number; // 0.0 - 2.5 (0 = linear)
  adsMultiplier: number; // 0.20 - 1.50
  smoothingPercent: number; // 0 - 100
  deadzonePx: number; // 0.0 - 2.5 px
  isAds: boolean;
  isFiring?: boolean;
  fireSensitivityReductionEnabled?: boolean;
  fireSensitivityMultiplier?: number; // 0.30 - 1.00, applied only when isAds && isFiring
  maxDeltaPerTick?: number;
}

export interface AimTickResult {
  dx: number;
  dy: number;
  hasPendingTail: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes velocity-based sensitivity gain:
 * - Low finger speed yields precision gain (< 1.0 when curveStrength > 0)
 * - Fast finger flicks ramp up smoothly (> 1.0)
 * - Linear 1.0 when curveStrength === 0
 */
export function computeVelocityGain(
  velocityPxPerMs: number,
  curveStrength: number,
): number {
  const safeStrength = clamp(curveStrength, 0, 2.5);
  if (safeStrength === 0 || velocityPxPerMs <= 0) {
    return 1;
  }

  // Reference comfortable medium turn speed (~13.6 px per 60 Hz frame)
  const pivotPxPerMs = 0.85;
  const ratio = Math.max(0.05, velocityPxPerMs / pivotPxPerMs);
  const maxGain = 1 + safeStrength * 1.4;
  const rawGain = Math.pow(ratio, safeStrength * 0.55);

  return clamp(rawGain, 0.35, maxGain);
}

/**
 * Maps EMA smoothing percentage (0..100) to smoothing alpha (1.0..0.12).
 * 0% -> alpha 1.0 (instant response, no smoothing)
 * 100% -> alpha 0.12 (strong exponential smoothing)
 */
export function smoothingPercentToAlpha(smoothingPercent: number): number {
  const norm = clamp(smoothingPercent, 0, 100) / 100;
  return 1 - norm * 0.88;
}

/**
 * High-precision relative look pipeline:
 * 1. Applies dead-zone jitter filter to raw pointer movement
 * 2. Applies velocity-based sensitivity curve + base & ADS multipliers
 * 3. Applies fire sensitivity reduction ONLY when ADS is also active (never during hip-fire)
 * 4. Accumulates into current 60 Hz tick bucket & runs EMA smoothing per tick
 * 5. Preserves sub-pixel fractional remainders across ticks
 */
export class AimPipeline {
  private bucketX = 0;
  private bucketY = 0;
  private emaX = 0;
  private emaY = 0;
  private remainderX = 0;
  private remainderY = 0;

  public pushPointerDelta(
    rawDx: number,
    rawDy: number,
    dtMs: number,
    config: AimPipelineConfig,
  ): void {
    const dist = Math.hypot(rawDx, rawDy);
    if (dist === 0 || !Number.isFinite(dist)) {
      return;
    }

    const deadzone = clamp(config.deadzonePx, 0, 3.0);
    if (dist <= deadzone) {
      return;
    }

    const activeDist = dist - deadzone;
    const ux = rawDx / dist;
    const uy = rawDy / dist;
    const filteredDx = ux * activeDist;
    const filteredDy = uy * activeDist;

    const safeDtMs = clamp(Number.isFinite(dtMs) ? dtMs : 16.667, 4, 80);
    const velocityPxPerMs = activeDist / safeDtMs;
    const velocityGain = computeVelocityGain(
      velocityPxPerMs,
      config.curveStrength,
    );

    const baseSens = clamp(config.baseSensitivity, 0.1, 5.0);
    const adsScale = config.isAds ? clamp(config.adsMultiplier, 0.1, 2.0) : 1.0;
    const applyFireReduction =
      Boolean(config.isAds) &&
      Boolean(config.isFiring) &&
      Boolean(config.fireSensitivityReductionEnabled);
    const fireScale = applyFireReduction
      ? clamp(config.fireSensitivityMultiplier ?? 0.75, 0.2, 1.0)
      : 1.0;
    const totalScale = baseSens * velocityGain * adsScale * fireScale;

    this.bucketX += filteredDx * totalScale;
    this.bucketY += filteredDy * totalScale;
  }

  /**
   * Flushes one fixed 60 Hz tick. Combines all accumulated pointer events in
   * this tick into one single output message while keeping fractional remainders.
   */
  public flushTick(config: AimPipelineConfig): AimTickResult {
    const alpha = smoothingPercentToAlpha(config.smoothingPercent);

    this.emaX = alpha * this.bucketX + (1 - alpha) * this.emaX;
    this.emaY = alpha * this.bucketY + (1 - alpha) * this.emaY;

    this.bucketX = 0;
    this.bucketY = 0;

    // Fold negligible EMA tail into fractional remainder once input settles
    if (Math.hypot(this.emaX, this.emaY) < 0.02) {
      this.remainderX += this.emaX;
      this.remainderY += this.emaY;
      this.emaX = 0;
      this.emaY = 0;
    }

    const totalX = this.emaX + this.remainderX;
    const totalY = this.emaY + this.remainderY;

    const maxDelta = config.maxDeltaPerTick ?? 180;
    const rawEmitX = Math.trunc(totalX);
    const rawEmitY = Math.trunc(totalY);

    const dx = clamp(rawEmitX, -maxDelta, maxDelta);
    const dy = clamp(rawEmitY, -maxDelta, maxDelta);

    // Keep exact fractional remainder that wasn't emitted this tick
    this.remainderX = totalX - dx;
    this.remainderY = totalY - dy;

    const hasPendingTail =
      Math.hypot(this.emaX, this.emaY) >= 0.02 ||
      Math.abs(this.bucketX) > 0 ||
      Math.abs(this.bucketY) > 0;

    return { dx, dy, hasPendingTail };
  }

  public reset(): void {
    this.bucketX = 0;
    this.bucketY = 0;
    this.emaX = 0;
    this.emaY = 0;
    this.remainderX = 0;
    this.remainderY = 0;
  }

  public getRemainder(): { x: number; y: number } {
    return { x: this.remainderX, y: this.remainderY };
  }
}
