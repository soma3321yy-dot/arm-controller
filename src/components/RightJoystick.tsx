import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Lock } from 'lucide-react';
import { AimPipeline, type AimPipelineConfig } from '../utils/aimPipeline';
import { triggerHaptic } from '../utils/haptics';

interface FreeLookPadProps {
  width: number;
  height: number;
  sensitivity: number;
  curveStrength: number;
  adsMultiplier: number;
  fireSensitivityReductionEnabled: boolean;
  fireSensitivityMultiplier: number;
  smoothing: number;
  deadzonePx: number;
  vibrationEnabled: boolean;
  demoMode: boolean;
  isAdsActive: boolean;
  isFiring: boolean;
  sniperLockEnabled?: boolean;
  hardLockEnabled?: boolean;
  isMainLookBlocked?: boolean;
  onAim: (dx: number, dy: number) => void;
}

const TICK_MS = 1000 / 60; // Fixed 60 Hz look dispatch tick

export const RightJoystick: React.FC<FreeLookPadProps> = ({
  width,
  height,
  sensitivity,
  curveStrength,
  adsMultiplier,
  fireSensitivityReductionEnabled,
  fireSensitivityMultiplier,
  smoothing,
  deadzonePx,
  vibrationEnabled,
  demoMode,
  isAdsActive,
  isFiring,
  sniperLockEnabled = false,
  hardLockEnabled = false,
  isMainLookBlocked = false,
  onAim,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pipelineRef = useRef<AimPipeline>(new AimPipeline());

  const lookPointerIdRef = useRef<number | null>(null);
  const lastLookSampleRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onAimRef = useRef(onAim);
  onAimRef.current = onAim;

  const isMainLookBlockedRef = useRef(isMainLookBlocked);
  isMainLookBlockedRef.current = isMainLookBlocked;

  useEffect(() => {
    if (isMainLookBlocked) {
      pipelineRef.current.reset();
      setLastDelta({ dx: 0, dy: 0 });
    }
  }, [isMainLookBlocked]);

  const configRef = useRef<AimPipelineConfig>({
    baseSensitivity: sensitivity,
    curveStrength,
    adsMultiplier,
    smoothingPercent: smoothing,
    deadzonePx,
    isAds: isAdsActive,
    isFiring,
    fireSensitivityReductionEnabled,
    fireSensitivityMultiplier,
  });
  configRef.current = {
    baseSensitivity: sensitivity,
    curveStrength,
    adsMultiplier,
    smoothingPercent: smoothing,
    deadzonePx,
    isAds: isAdsActive,
    isFiring,
    fireSensitivityReductionEnabled,
    fireSensitivityMultiplier,
  };

  const [isEngaged, setIsEngaged] = useState(false);
  const [reticlePos, setReticlePos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [lastDelta, setLastDelta] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });

  // Fixed 60 Hz accumulation flush loop while not in Demo idle sweep
  useEffect(() => {
    if (!isEngaged && demoMode) {
      return;
    }

    const timer = setInterval(() => {
      if (isMainLookBlockedRef.current) {
        pipelineRef.current.reset();
        return;
      }
      const tick = pipelineRef.current.flushTick(configRef.current);
      if (tick.dx !== 0 || tick.dy !== 0) {
        setLastDelta({ dx: tick.dx, dy: tick.dy });
        onAimRef.current(tick.dx, tick.dy);
      }
    }, TICK_MS);

    return () => {
      clearInterval(timer);
    };
  }, [isEngaged, demoMode]);

  // Demo Mode: animated smooth 60 Hz sweep across the free-look area when idle
  useEffect(() => {
    if (!demoMode || isEngaged) {
      return;
    }

    const startTime = performance.now();
    let lastDemoTime = startTime;
    const timer = setInterval(() => {
      if (isMainLookBlockedRef.current) {
        pipelineRef.current.reset();
        setReticlePos(null);
        setLastDelta({ dx: 0, dy: 0 });
        return;
      }

      const now = performance.now();
      const dtMs = Math.max(8, now - lastDemoTime);
      lastDemoTime = now;
      const elapsed = (now - startTime) / 1000;

      const rawDx = Math.cos(elapsed * 1.6) * 3.8;
      const rawDy = Math.sin(elapsed * 2.2) * 1.7;

      pipelineRef.current.pushPointerDelta(rawDx, rawDy, dtMs, configRef.current);
      const tick = pipelineRef.current.flushTick(configRef.current);

      const centerX =
        width * 0.5 + Math.cos(elapsed * 1.6) * Math.min(54, width * 0.22);
      const centerY =
        height * 0.5 + Math.sin(elapsed * 2.2) * Math.min(40, height * 0.2);
      setReticlePos({ x: centerX, y: centerY });

      if (tick.dx !== 0 || tick.dy !== 0) {
        setLastDelta({ dx: tick.dx, dy: tick.dy });
        onAimRef.current(tick.dx, tick.dy);
      }
    }, TICK_MS);

    return () => {
      clearInterval(timer);
      if (lookPointerIdRef.current === null) {
        setReticlePos(null);
        setLastDelta({ dx: 0, dy: 0 });
      }
    };
  }, [demoMode, isEngaged, width, height]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const updateReticleFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setReticlePos({
      x: Math.max(20, Math.min(rect.width - 20, clientX - rect.left)),
      y: Math.max(20, Math.min(rect.height - 20, clientY - rect.top)),
    });
  };

  const resetLookPointer = () => {
    lookPointerIdRef.current = null;
    lastLookSampleRef.current = null;
    setIsEngaged(false);
    setReticlePos(null);
    setLastDelta({ dx: 0, dy: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerIdRef.current = e.pointerId;
    lastLookSampleRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    setIsEngaged(true);
    updateReticleFromClient(e.clientX, e.clientY);
    triggerHaptic(vibrationEnabled, 7);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId || !lastLookSampleRef.current) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    const now = performance.now();
    if (isMainLookBlockedRef.current) {
      lastLookSampleRef.current = { x: e.clientX, y: e.clientY, time: now };
      pipelineRef.current.reset();
      updateReticleFromClient(e.clientX, e.clientY);
      return;
    }

    const rawDx = e.clientX - lastLookSampleRef.current.x;
    const rawDy = e.clientY - lastLookSampleRef.current.y;
    const dtMs = now - lastLookSampleRef.current.time;

    lastLookSampleRef.current = { x: e.clientX, y: e.clientY, time: now };
    pipelineRef.current.pushPointerDelta(rawDx, rawDy, dtMs, configRef.current);
    updateReticleFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    lookPointerIdRef.current = null;
    lastLookSampleRef.current = null;
    setIsEngaged(false);

    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = setTimeout(() => {
      if (lookPointerIdRef.current === null) {
        setReticlePos(null);
        setLastDelta({ dx: 0, dy: 0 });
      }
    }, 110);
  };

  return (
    <div
      ref={padRef}
      data-testid="free-look-area"
      data-ads={isAdsActive ? 'true' : 'false'}
      role="application"
      aria-label="Free-look touch area. Drag anywhere to look."
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={() => {
        if (lookPointerIdRef.current !== null) {
          resetLookPointer();
        }
      }}
      style={{ width, height }}
      className={`relative w-full h-full rounded-2xl touch-surface overflow-hidden transition-colors duration-150 ${
        hardLockEnabled
          ? 'bg-[#170914]/55 border-2 border-rose-400/70 shadow-[inset_0_0_28px_rgba(244,63,94,0.18)]'
          : isMainLookBlocked
            ? 'bg-[#1A1308]/55 border-2 border-amber-400/75 shadow-[inset_0_0_28px_rgba(251,191,36,0.16)]'
            : isAdsActive
              ? 'bg-[#0C1D3A]/55 border-2 border-cyan-300/75 shadow-[inset_0_0_32px_rgba(34,211,238,0.18)]'
              : isEngaged
                ? 'bg-[#0B1732]/50 border border-sky-400/60 shadow-[inset_0_0_24px_rgba(56,189,248,0.14)]'
                : demoMode
                  ? 'bg-[#091228]/45 border border-cyan-400/35'
                  : 'bg-[#081022]/35 border border-sky-500/20'
      }`}
    >
      {/* Subtle tactical free-look crosshairs & top-left bracket */}
      <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px bg-sky-400/10" />
      <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-sky-400/10" />
      <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400/30 rounded-tl" />

      {/* Center idle target reticle or active finger follower */}
      <div
        data-testid="free-look-reticle"
        style={
          reticlePos
            ? {
                left: `${reticlePos.x}px`,
                top: `${reticlePos.y}px`,
                transform: 'translate(-50%, -50%)',
              }
            : {
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
              }
        }
        className={`pointer-events-none absolute w-14 h-14 rounded-full flex items-center justify-center border transition-colors ${
          hardLockEnabled
            ? 'bg-rose-500/25 border-rose-300 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.45)]'
            : isMainLookBlocked
              ? 'bg-amber-400/25 border-amber-300 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.45)]'
              : isAdsActive
                ? 'bg-cyan-400/25 border-cyan-200 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.55)] scale-90'
                : isEngaged
                  ? 'bg-sky-500/20 border-sky-300 text-cyan-200 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                  : 'bg-[#0B142C]/55 border-sky-400/25 text-sky-300/60'
        }`}
      >
        {isMainLookBlocked ? (
          <Lock className="w-5 h-5" />
        ) : (
          <Crosshair className="w-5 h-5" />
        )}
      </div>

      {/* Unobstructed corner telemetry readout tucked below Top-Right FIRE */}
      <div className="pointer-events-none absolute top-[72px] right-3 flex flex-col items-end gap-0.5 text-[10px] font-mono-tabular">
        <div className="flex items-center gap-1.5">
          {isAdsActive && (
            <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-bold tracking-wider">
              ADS {adsMultiplier.toFixed(2)}x
            </span>
          )}
          <span className="font-display font-semibold tracking-wider text-sky-300/80">
            FREE LOOK · 60Hz
          </span>
        </div>
        {hardLockEnabled || sniperLockEnabled ? (
          <span
            data-testid="lock-status-indicator"
            className={`px-1.5 py-0.5 rounded font-bold tracking-wider flex items-center gap-1 ${
              hardLockEnabled
                ? 'bg-rose-500 text-white'
                : isMainLookBlocked
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500/20 border border-amber-400/60 text-amber-200'
            }`}
          >
            <Lock className="w-2.5 h-2.5 shrink-0" />
            <span>
              {hardLockEnabled
                ? 'HARD LOCK · FINE ONLY'
                : isMainLookBlocked
                  ? 'SNIPER LOCK · BLOCKED'
                  : 'SNIPER LOCK · ARMED'}
            </span>
          </span>
        ) : (
          <span className="text-slate-400/90">
            DRAG ANYWHERE TO AIM · Δ{' '}
            {lastDelta.dx > 0 ? `+${lastDelta.dx}` : lastDelta.dx},{' '}
            {lastDelta.dy > 0 ? `+${lastDelta.dy}` : lastDelta.dy}
          </span>
        )}
      </div>
    </div>
  );
};

export const FreeLookPad = RightJoystick;
