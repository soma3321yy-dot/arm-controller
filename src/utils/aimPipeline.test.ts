import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AimPipeline,
  computeVelocityGain,
  smoothingPercentToAlpha,
  type AimPipelineConfig,
} from './aimPipeline';

const BASE_CONFIG: AimPipelineConfig = {
  baseSensitivity: 1.0,
  curveStrength: 1.0,
  adsMultiplier: 0.5,
  smoothingPercent: 0,
  deadzonePx: 0.4,
  isAds: false,
};

test('computeVelocityGain is monotonic: slow finger uses lower gain, fast flick ramps up', () => {
  const slow = computeVelocityGain(0.1, 1.2);
  const medium = computeVelocityGain(0.85, 1.2);
  const fast = computeVelocityGain(3.2, 1.2);

  assert.ok(slow < medium, `expected slow (${slow}) < medium (${medium})`);
  assert.ok(medium < fast, `expected medium (${medium}) < fast (${fast})`);
  assert.ok(slow < 1.0, 'slow movement uses precision reduction');
  assert.ok(fast > 1.5, 'fast movement ramps above baseline');

  // Linear when curveStrength === 0
  assert.equal(computeVelocityGain(0.1, 0), 1);
  assert.equal(computeVelocityGain(3.5, 0), 1);
});

test('AimPipeline filters small finger jitter inside deadzone', () => {
  const pipe = new AimPipeline();
  pipe.pushPointerDelta(0.2, -0.2, 16, BASE_CONFIG); // dist ~ 0.28 <= 0.4
  const tick = pipe.flushTick(BASE_CONFIG);
  assert.equal(tick.dx, 0);
  assert.equal(tick.dy, 0);
});

test('AimPipeline preserves fractional remainders across slow ticks without rounding away small moves', () => {
  const pipe = new AimPipeline();
  const cfg: AimPipelineConfig = {
    baseSensitivity: 1.0,
    curveStrength: 0,
    adsMultiplier: 1.0,
    smoothingPercent: 0,
    deadzonePx: 0,
    isAds: false,
  };

  let totalEmittedX = 0;
  // 10 slow ticks of 0.35 px each = 3.50 px total
  for (let i = 0; i < 10; i++) {
    pipe.pushPointerDelta(0.35, 0, 16.67, cfg);
    const out = pipe.flushTick(cfg);
    totalEmittedX += out.dx;
  }

  // Must emit 3 whole pixels and retain 0.5 px remainder instead of 0 total!
  assert.equal(totalEmittedX, 3);
  const rem = pipe.getRemainder();
  assert.ok(Math.abs(rem.x - 0.5) < 0.001, `expected ~0.5 remainder, got ${rem.x}`);
});

test('AimPipeline accumulates multiple pointer events per 60Hz tick into a single combined flush', () => {
  const pipe = new AimPipeline();
  const cfg: AimPipelineConfig = {
    baseSensitivity: 1.0,
    curveStrength: 0,
    adsMultiplier: 0.5,
    smoothingPercent: 0,
    deadzonePx: 0,
    isAds: false,
  };

  pipe.pushPointerDelta(3.4, -1.2, 8, cfg);
  pipe.pushPointerDelta(2.8, -0.9, 8, cfg);
  const singleTick = pipe.flushTick(cfg);

  assert.equal(singleTick.dx, 6);
  assert.equal(singleTick.dy, -2);
});

test('AimPipeline applies ADS sensitivity multiplier when ADS is active', () => {
  const hipPipe = new AimPipeline();
  const adsPipe = new AimPipeline();

  const hipCfg: AimPipelineConfig = { ...BASE_CONFIG, curveStrength: 0, deadzonePx: 0, isAds: false };
  const adsCfg: AimPipelineConfig = { ...BASE_CONFIG, curveStrength: 0, deadzonePx: 0, isAds: true };

  hipPipe.pushPointerDelta(20, -10, 16, hipCfg);
  adsPipe.pushPointerDelta(20, -10, 16, adsCfg);

  const hipOut = hipPipe.flushTick(hipCfg);
  const adsOut = adsPipe.flushTick(adsCfg);

  assert.equal(hipOut.dx, 20);
  assert.equal(adsOut.dx, 10);
  assert.equal(hipOut.dy, -10);
  assert.equal(adsOut.dy, -5);
});

test('AimPipeline EMA smoothing spreads spike over ticks and conserves total movement', () => {
  const pipe = new AimPipeline();
  const cfg: AimPipelineConfig = {
    baseSensitivity: 1.0,
    curveStrength: 0,
    adsMultiplier: 1.0,
    smoothingPercent: 70,
    deadzonePx: 0,
    isAds: false,
  };

  assert.ok(smoothingPercentToAlpha(0) === 1);
  assert.ok(smoothingPercentToAlpha(100) < 0.2);

  pipe.pushPointerDelta(25, 0, 16, cfg);
  const firstTick = pipe.flushTick(cfg);
  assert.ok(firstTick.dx < 25, 'first tick should be damped by EMA');
  assert.ok(firstTick.dx > 0, 'first tick should still respond immediately');

  let sumX = firstTick.dx;
  for (let i = 0; i < 40; i++) {
    const out = pipe.flushTick(cfg);
    sumX += out.dx;
  }

  assert.equal(sumX + Math.round(pipe.getRemainder().x), 25);
});

test('AimPipeline applies fire sensitivity reduction ONLY while ADS is active, never while hip-firing', () => {
  const hipIdle = new AimPipeline();
  const hipFiring = new AimPipeline();
  const adsFiringReduced = new AimPipeline();
  const adsFiringDisabled = new AimPipeline();

  const shared = {
    baseSensitivity: 1.0,
    curveStrength: 0,
    adsMultiplier: 0.8,
    smoothingPercent: 0,
    deadzonePx: 0,
    fireSensitivityMultiplier: 0.5,
  };

  // Hip look (not firing) vs Hip firing -> identical (no reduction when hip-firing)
  hipIdle.pushPointerDelta(20, -10, 16, {
    ...shared,
    isAds: false,
    isFiring: false,
    fireSensitivityReductionEnabled: true,
  });
  hipFiring.pushPointerDelta(20, -10, 16, {
    ...shared,
    isAds: false,
    isFiring: true,
    fireSensitivityReductionEnabled: true,
  });

  const hipIdleOut = hipIdle.flushTick({ ...shared, isAds: false });
  const hipFireOut = hipFiring.flushTick({ ...shared, isAds: false });
  assert.equal(hipIdleOut.dx, 20);
  assert.equal(hipFireOut.dx, 20);
  assert.equal(hipFireOut.dy, -10);

  // ADS firing with toggle enabled -> 20 * 0.8 * 0.5 = 8
  adsFiringReduced.pushPointerDelta(20, -10, 16, {
    ...shared,
    isAds: true,
    isFiring: true,
    fireSensitivityReductionEnabled: true,
  });
  const adsReducedOut = adsFiringReduced.flushTick({ ...shared, isAds: true });
  assert.equal(adsReducedOut.dx, 8);
  assert.equal(adsReducedOut.dy, -4);

  // ADS firing with toggle disabled -> 20 * 0.8 = 16
  adsFiringDisabled.pushPointerDelta(20, -10, 16, {
    ...shared,
    isAds: true,
    isFiring: true,
    fireSensitivityReductionEnabled: false,
  });
  const adsUnreducedOut = adsFiringDisabled.flushTick({ ...shared, isAds: true });
  assert.equal(adsUnreducedOut.dx, 16);
  assert.equal(adsUnreducedOut.dy, -8);
});
