import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  Crosshair,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AimPipeline, type AimPipelineConfig } from '../utils/aimPipeline';
import { FINE_ADJUST_SENSITIVITY_FACTOR } from '../utils/sniperLock';
import { triggerHaptic } from '../utils/haptics';

interface SniperLockClusterProps {
  width: number;
  height: number;
  sniperLockEnabled: boolean;
  hardLockEnabled: boolean;
  vibrationEnabled: boolean;
  onToggleSniperLock: () => void;
  onToggleHardLock: () => void;
}

export const SniperLockCluster: React.FC<SniperLockClusterProps> = ({
  width,
  height,
  sniperLockEnabled,
  hardLockEnabled,
  vibrationEnabled,
  onToggleSniperLock,
  onToggleHardLock,
}) => {
  return (
    <div
      style={{ width: `${width}px`, height: `${height}px` }}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className="touch-surface flex items-stretch gap-1.5 select-none"
    >
      <button
        type="button"
        data-testid="btn-sniper-lock"
        aria-pressed={sniperLockEnabled}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerHaptic(vibrationEnabled, 12);
          onToggleSniperLock();
        }}
        className={`flex-1 min-h-[44px] px-2 rounded-xl border font-display text-[11px] font-bold tracking-wide flex flex-col items-center justify-center gap-0.5 transition-colors ${
          sniperLockEnabled
            ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
            : 'bg-[#0B1328]/90 text-slate-200 border-slate-700/80 hover:border-amber-400/50 hover:bg-[#101C3A]'
        }`}
      >
        <div className="flex items-center gap-1">
          {sniperLockEnabled ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Unlock className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          )}
          <span className="whitespace-nowrap">SNIPER</span>
        </div>
        <span className="text-[9px] font-mono-tabular opacity-75">
          {sniperLockEnabled ? 'LOCK ON' : 'MOVE LOCK'}
        </span>
      </button>

      <button
        type="button"
        data-testid="btn-hard-lock"
        aria-pressed={hardLockEnabled}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerHaptic(vibrationEnabled, 14);
          onToggleHardLock();
        }}
        className={`flex-1 min-h-[44px] px-2 rounded-xl border font-display text-[11px] font-bold tracking-wide flex flex-col items-center justify-center gap-0.5 transition-colors ${
          hardLockEnabled
            ? 'bg-rose-500 text-white border-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.6)]'
            : 'bg-[#0B1328]/90 text-slate-200 border-slate-700/80 hover:border-rose-400/50 hover:bg-[#101C3A]'
        }`}
      >
        <div className="flex items-center gap-1">
          <Lock
            className={`w-3.5 h-3.5 shrink-0 ${
              hardLockEnabled ? 'text-white' : 'text-rose-400'
            }`}
          />
          <span className="whitespace-nowrap">HARD</span>
        </div>
        <span className="text-[9px] font-mono-tabular opacity-75">
          {hardLockEnabled ? 'FULL LOCK' : 'FINE ONLY'}
        </span>
      </button>
    </div>
  );
};

interface FineAdjustPanelProps {
  baseSensitivity: number;
  adsMultiplier: number;
  isAdsActive: boolean;
  hardLockEnabled: boolean;
  vibrationEnabled: boolean;
  onFineAim: (dx: number, dy: number) => void;
}

const TICK_MS = 1000 / 60;

export const FineAdjustPanel: React.FC<FineAdjustPanelProps> = ({
  baseSensitivity,
  adsMultiplier,
  isAdsActive,
  hardLockEnabled,
  vibrationEnabled,
  onFineAim,
}) => {
  const pointerIdRef = useRef<number | null>(null);
  const lastSampleRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const pipelineRef = useRef<AimPipeline>(new AimPipeline());
  const onFineAimRef = useRef(onFineAim);
  onFineAimRef.current = onFineAim;

  const [isDragging, setIsDragging] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);
  const prevSliderRef = useRef(0);

  const fineConfigRef = useRef<AimPipelineConfig>({
    baseSensitivity: baseSensitivity * FINE_ADJUST_SENSITIVITY_FACTOR,
    curveStrength: 0, // Linear 10% micro precision
    adsMultiplier,
    smoothingPercent: 15,
    deadzonePx: 0,
    isAds: isAdsActive,
  });
  fineConfigRef.current = {
    baseSensitivity: baseSensitivity * FINE_ADJUST_SENSITIVITY_FACTOR,
    curveStrength: 0,
    adsMultiplier,
    smoothingPercent: 15,
    deadzonePx: 0,
    isAds: isAdsActive,
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const tick = pipelineRef.current.flushTick(fineConfigRef.current);
      if (tick.dx !== 0 || tick.dy !== 0) {
        onFineAimRef.current(tick.dx, tick.dy);
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    lastSampleRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    setIsDragging(true);
    triggerHaptic(vibrationEnabled, 6);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId || !lastSampleRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    const rawDx = e.clientX - lastSampleRef.current.x;
    const rawDy = e.clientY - lastSampleRef.current.y;
    const dtMs = now - lastSampleRef.current.time;
    lastSampleRef.current = { x: e.clientX, y: e.clientY, time: now };
    pipelineRef.current.pushPointerDelta(
      rawDx,
      rawDy,
      dtMs,
      fineConfigRef.current,
    );
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    lastSampleRef.current = null;
    setIsDragging(false);
  };

  const nudge = (dx: number, dy: number) => {
    triggerHaptic(vibrationEnabled, 6);
    onFineAimRef.current(dx, dy);
  };

  const handleSliderChange = (nextVal: number) => {
    const stepDx = nextVal - prevSliderRef.current;
    prevSliderRef.current = nextVal;
    setSliderValue(nextVal);
    if (stepDx !== 0) {
      onFineAimRef.current(stepDx, 0);
    }
  };

  const resetSlider = () => {
    prevSliderRef.current = 0;
    setSliderValue(0);
  };

  return (
    <div
      data-testid="fine-adjust-panel"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className={`touch-surface absolute right-2 sm:right-3 bottom-[58px] z-25 w-[200px] sm:w-[206px] rounded-2xl border backdrop-blur-md p-1.5 flex flex-col gap-1 shadow-2xl ${
        hardLockEnabled
          ? 'bg-[#170914]/92 border-rose-400/60'
          : 'bg-[#081226]/92 border-amber-400/50'
      }`}
    >
      <div className="flex items-center justify-between text-[10px] font-mono-tabular px-0.5">
        <span
          className={`flex items-center gap-1 font-display font-bold tracking-wider ${
            hardLockEnabled ? 'text-rose-200' : 'text-amber-200'
          }`}
        >
          <Crosshair className="w-3 h-3" />
          <span>FINE ADJUST · 10%</span>
        </span>
        <span className="text-[9px] text-slate-400">
          {hardLockEnabled ? 'ONLY INPUT' : 'ACTIVE'}
        </span>
      </div>

      {/* 10% Sensitivity Micro-Correction Touch Pad */}
      <div
        data-testid="fine-adjust-pad"
        role="application"
        aria-label="Fine adjust 10 percent sensitivity touch pad"
        onPointerDown={handlePadDown}
        onPointerMove={handlePadMove}
        onPointerUp={handlePadUp}
        onPointerCancel={handlePadUp}
        className={`h-9 w-full rounded-xl border flex items-center justify-center text-[10px] font-mono-tabular transition-colors touch-surface ${
          isDragging
            ? 'bg-cyan-500/20 border-cyan-300 text-cyan-100'
            : 'bg-[#050B18]/90 border-sky-500/30 text-slate-400'
        }`}
      >
        DRAG FOR 10% MICRO-AIM
      </div>

      {/* Micro-Nudge Buttons + Fine Horizontal Scrub Slider */}
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          data-testid="fine-nudge-left"
          aria-label="Nudge aim left 1px"
          onClick={() => nudge(-1, 0)}
          className="w-8 h-6 rounded-lg bg-[#0D1833] hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          data-testid="fine-nudge-up"
          aria-label="Nudge aim up 1px"
          onClick={() => nudge(0, -1)}
          className="w-8 h-6 rounded-lg bg-[#0D1833] hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          data-testid="fine-nudge-down"
          aria-label="Nudge aim down 1px"
          onClick={() => nudge(0, 1)}
          className="w-8 h-6 rounded-lg bg-[#0D1833] hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          data-testid="fine-nudge-right"
          aria-label="Nudge aim right 1px"
          onClick={() => nudge(1, 0)}
          className="w-8 h-6 rounded-lg bg-[#0D1833] hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2 px-0.5">
        <span className="text-[9px] font-mono-tabular text-slate-400 shrink-0">
          PAN
        </span>
        <input
          type="range"
          data-testid="fine-adjust-slider"
          aria-label="Fine adjust horizontal nudge slider"
          min={-12}
          max={12}
          step={1}
          value={sliderValue}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          onPointerUp={resetSlider}
          onTouchEnd={resetSlider}
          onPointerCancel={resetSlider}
          className="w-full accent-amber-400 cursor-pointer"
        />
      </div>
    </div>
  );
};
