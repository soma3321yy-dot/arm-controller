import React, { useEffect, useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { computeAimDelta } from '../utils/controllerMath';
import { triggerHaptic } from '../utils/haptics';

interface RightJoystickProps {
  size: number;
  sensitivity: number;
  vibrationEnabled: boolean;
  demoMode: boolean;
  embedLabel?: boolean;
  onAim: (dx: number, dy: number) => void;
}

export const RightJoystick: React.FC<RightJoystickProps> = ({
  size,
  sensitivity,
  vibrationEnabled,
  demoMode,
  embedLabel = false,
  onAim,
}) => {
  const activePointerId = useRef<number | null>(null);
  const lastClientRef = useRef<{ x: number; y: number } | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onAimRef = useRef(onAim);
  onAimRef.current = onAim;

  const [isEngaged, setIsEngaged] = useState(false);
  const [reticleOffset, setReticleOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [lastDelta, setLastDelta] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });

  const maxVisualOffset = Math.round(size * 0.28);
  const puckSize = Math.round(size * 0.36);

  // Demo mode animated camera sweep when user isn't dragging the aim pad
  useEffect(() => {
    if (!demoMode || isEngaged) {
      return;
    }

    let rafId = 0;
    let lastTick = performance.now();
    const startTime = lastTick;

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = now - lastTick;

      if (dt >= 32) {
        lastTick = now;
        const rawDx = Math.cos(elapsed * 1.7) * 5.2;
        const rawDy = Math.sin(elapsed * 2.3) * 2.4;
        const scaled = computeAimDelta(rawDx, rawDy, sensitivity);

        setLastDelta(scaled);
        setReticleOffset({
          x: Math.max(-maxVisualOffset, Math.min(maxVisualOffset, scaled.dx * 2.2)),
          y: Math.max(-maxVisualOffset, Math.min(maxVisualOffset, scaled.dy * 2.2)),
        });

        if (scaled.dx !== 0 || scaled.dy !== 0) {
          onAimRef.current(scaled.dx, scaled.dy);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (activePointerId.current === null) {
        setReticleOffset({ x: 0, y: 0 });
        setLastDelta({ dx: 0, dy: 0 });
      }
    };
  }, [demoMode, isEngaged, sensitivity, maxVisualOffset]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const scheduleReticleCenter = () => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = setTimeout(() => {
      setReticleOffset({ x: 0, y: 0 });
      setLastDelta({ dx: 0, dy: 0 });
    }, 90);
  };

  const resetAimPad = () => {
    activePointerId.current = null;
    lastClientRef.current = null;
    setIsEngaged(false);
    setReticleOffset({ x: 0, y: 0 });
    setLastDelta({ dx: 0, dy: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    lastClientRef.current = { x: e.clientX, y: e.clientY };
    setIsEngaged(true);
    triggerHaptic(vibrationEnabled, 8);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId || !lastClientRef.current) {
      return;
    }
    e.preventDefault();

    const rawDeltaX = e.clientX - lastClientRef.current.x;
    const rawDeltaY = e.clientY - lastClientRef.current.y;
    lastClientRef.current = { x: e.clientX, y: e.clientY };

    const { dx, dy } = computeAimDelta(rawDeltaX, rawDeltaY, sensitivity);
    if (dx === 0 && dy === 0) {
      return;
    }

    setLastDelta({ dx, dy });
    // Visual pulse indicator deflects proportionally to instantaneous drag velocity
    setReticleOffset({
      x: Math.max(-maxVisualOffset, Math.min(maxVisualOffset, rawDeltaX * 2.2)),
      y: Math.max(-maxVisualOffset, Math.min(maxVisualOffset, rawDeltaY * 2.2)),
    });
    scheduleReticleCenter();
    onAimRef.current(dx, dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetAimPad();
  };

  return (
    <div className="flex flex-col items-center gap-2 touch-surface">
      {!embedLabel && (
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono-tabular">
          <span className="font-display font-semibold tracking-wide text-slate-300">
            AIM
          </span>
          <span>
            Δ {lastDelta.dx > 0 ? `+${lastDelta.dx}` : lastDelta.dx},{' '}
            {lastDelta.dy > 0 ? `+${lastDelta.dy}` : lastDelta.dy}
          </span>
        </div>
      )}

      <div
        data-testid="right-joystick"
        role="application"
        aria-label="Relative FPS camera aim pad"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={() => {
          if (activePointerId.current !== null) {
            resetAimPad();
          }
        }}
        style={{ width: size, height: size }}
        className={`relative rounded-2xl touch-surface flex items-center justify-center overflow-hidden transition-colors duration-150 ${
          isEngaged
            ? 'bg-[#0D1936]/90 border-2 border-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.22)]'
            : demoMode
              ? 'bg-[#0A1329]/85 border border-cyan-400/50'
              : 'bg-[#091022]/85 border border-sky-500/25'
        }`}
      >
        {/* Subtle tactical reticle grid */}
        <div
          className="pointer-events-none absolute rounded-full border border-dashed border-cyan-400/20"
          style={{ width: size * 0.72, height: size * 0.72 }}
        />
        <div className="pointer-events-none absolute inset-x-3 h-px bg-cyan-400/10" />
        <div className="pointer-events-none absolute inset-y-3 w-px bg-cyan-400/10" />

        {/* Dynamic velocity reticle */}
        <div
          data-testid="right-joystick-reticle"
          style={{
            width: puckSize,
            height: puckSize,
            transform: `translate3d(${reticleOffset.x}px, ${reticleOffset.y}px, 0)`,
            transition: isEngaged
              ? 'transform 60ms linear'
              : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className={`pointer-events-none rounded-full flex items-center justify-center border ${
            isEngaged
              ? 'bg-cyan-500/25 border-cyan-300 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
              : demoMode
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-slate-800/70 border-sky-400/30 text-sky-300/75'
          }`}
        >
          <Crosshair className="w-5 h-5" />
        </div>

        <span className="pointer-events-none absolute bottom-1.5 text-[10px] font-mono-tabular text-slate-400">
          {sensitivity.toFixed(1)}x
        </span>
      </div>
    </div>
  );
};
