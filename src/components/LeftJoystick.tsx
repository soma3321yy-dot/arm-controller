import React, { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import type { WasdState } from '../types/controller';
import {
  normalizeJoystickVector,
  shouldAutoSprint,
} from '../utils/controllerMath';
import { triggerHaptic } from '../utils/haptics';

interface LeftJoystickProps {
  size: number;
  deadzone: number;
  wasdMapping: boolean;
  vibrationEnabled: boolean;
  demoMode: boolean;
  embedLabel?: boolean;
  onMove: (x: number, y: number, wasd: WasdState) => void;
  onSprintChange: (sprinting: boolean) => void;
}

const NEUTRAL_WASD: WasdState = { w: false, a: false, s: false, d: false };

export const LeftJoystick: React.FC<LeftJoystickProps> = ({
  size,
  deadzone,
  wasdMapping,
  vibrationEnabled,
  demoMode,
  embedLabel = false,
  onMove,
  onSprintChange,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lastEmittedRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sprintActiveRef = useRef<boolean>(false);

  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const onSprintChangeRef = useRef(onSprintChange);
  onSprintChangeRef.current = onSprintChange;

  const [thumbOffset, setThumbOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [vector, setVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wasd, setWasd] = useState<WasdState>(NEUTRAL_WASD);
  const [isEngaged, setIsEngaged] = useState(false);
  const [isAutoSprinting, setIsAutoSprinting] = useState(false);

  const maxRadius = Math.round(size * 0.36);
  const knobSize = Math.round(size * 0.42);

  const syncAutoSprint = (y: number) => {
    const nextSprint = shouldAutoSprint(y);
    if (nextSprint !== sprintActiveRef.current) {
      sprintActiveRef.current = nextSprint;
      setIsAutoSprinting(nextSprint);
      if (nextSprint) {
        triggerHaptic(vibrationEnabled, 12);
      }
      onSprintChangeRef.current(nextSprint);
    }
  };

  // Demo mode animated joystick sweep including occasional >90% forward sprint push
  useEffect(() => {
    if (!demoMode || isEngaged) {
      return;
    }

    let rafId = 0;
    let lastEmit = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const rawX = Math.sin(elapsed * 1.3) * maxRadius * 0.45;
      const rawY = -Math.abs(Math.cos(elapsed * 0.85)) * maxRadius * 0.98;
      const normalized = normalizeJoystickVector(rawX, rawY, maxRadius, deadzone);

      setThumbOffset({ x: normalized.thumbX, y: normalized.thumbY });
      setVector({ x: normalized.x, y: normalized.y });
      setWasd(normalized.wasd);

      if (now - lastEmit >= 32) {
        lastEmit = now;
        onMoveRef.current(normalized.x, normalized.y, normalized.wasd);
        syncAutoSprint(normalized.y);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (activePointerId.current === null) {
        setThumbOffset({ x: 0, y: 0 });
        setVector({ x: 0, y: 0 });
        setWasd(NEUTRAL_WASD);
        onMoveRef.current(0, 0, NEUTRAL_WASD);
        if (sprintActiveRef.current) {
          sprintActiveRef.current = false;
          setIsAutoSprinting(false);
          onSprintChangeRef.current(false);
        }
      }
    };
  }, [demoMode, isEngaged, maxRadius, deadzone]);

  const updateFromClientCoords = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rawDx = clientX - centerX;
    const rawDy = clientY - centerY;

    const normalized = normalizeJoystickVector(rawDx, rawDy, maxRadius, deadzone);
    setThumbOffset({ x: normalized.thumbX, y: normalized.thumbY });
    setVector({ x: normalized.x, y: normalized.y });
    setWasd(normalized.wasd);

    if (
      normalized.x !== lastEmittedRef.current.x ||
      normalized.y !== lastEmittedRef.current.y
    ) {
      lastEmittedRef.current = { x: normalized.x, y: normalized.y };
      onMoveRef.current(normalized.x, normalized.y, normalized.wasd);
    }

    syncAutoSprint(normalized.y);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setIsEngaged(false);
    setThumbOffset({ x: 0, y: 0 });
    setVector({ x: 0, y: 0 });
    setWasd(NEUTRAL_WASD);
    if (lastEmittedRef.current.x !== 0 || lastEmittedRef.current.y !== 0) {
      lastEmittedRef.current = { x: 0, y: 0 };
      onMoveRef.current(0, 0, NEUTRAL_WASD);
    }
    if (sprintActiveRef.current) {
      sprintActiveRef.current = false;
      setIsAutoSprinting(false);
      onSprintChangeRef.current(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setIsEngaged(true);
    triggerHaptic(vibrationEnabled, 10);
    updateFromClientCoords(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromClientCoords(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div className="flex flex-col items-center gap-2 touch-surface">
      {!embedLabel && (
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono-tabular">
          <span className="font-display font-semibold tracking-wide text-slate-300">
            MOVE
          </span>
          <span>
            {vector.x.toFixed(2)}, {vector.y.toFixed(2)}
          </span>
        </div>
      )}

      <div
        ref={baseRef}
        data-testid="left-joystick"
        data-sprinting={isAutoSprinting ? 'true' : 'false'}
        role="application"
        aria-label="Movement virtual joystick with auto-sprint past 90 percent forward"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={() => {
          if (activePointerId.current !== null) {
            resetStick();
          }
        }}
        style={{ width: size, height: size }}
        className={`relative rounded-full touch-surface flex items-center justify-center transition-colors duration-150 ${
          isAutoSprinting
            ? 'bg-[#0E203D]/95 border-2 border-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.4)]'
            : isEngaged
              ? 'bg-[#0D1936]/90 border-2 border-sky-400 shadow-[0_0_28px_rgba(56,189,248,0.22)]'
              : demoMode
                ? 'bg-[#0A1329]/85 border border-cyan-400/50'
                : 'bg-[#091022]/85 border border-sky-500/25'
        }`}
      >
        {/* Top >90% auto-sprint threshold arc */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-3.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 border text-[9px] font-mono-tabular font-bold tracking-wider transition-colors ${
            isAutoSprinting
              ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.75)]'
              : 'bg-[#070E20]/90 text-sky-300/75 border-sky-500/30'
          }`}
        >
          <Zap className="w-2.5 h-2.5" />
          <span>SPRINT &gt;90%</span>
        </div>

        {/* Auto-sprint zone arc line near top rim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 w-[54%] h-1.5 rounded-full transition-colors ${
            isAutoSprinting ? 'bg-cyan-300/80' : 'bg-sky-400/20'
          }`}
        />

        {/* Inner guidance ring */}
        <div
          className="pointer-events-none absolute rounded-full border border-sky-400/15"
          style={{ width: size * 0.64, height: size * 0.64 }}
        />
        {/* Crosshair ticks */}
        <div className="pointer-events-none absolute inset-x-4 h-px bg-sky-400/10" />
        <div className="pointer-events-none absolute inset-y-4 w-px bg-sky-400/10" />

        {/* WASD directional indicators */}
        {wasdMapping && (
          <>
            <span
              className={`pointer-events-none absolute top-3.5 text-[10px] font-mono-tabular font-bold transition-colors ${
                wasd.w ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              W
            </span>
            <span
              className={`pointer-events-none absolute bottom-1.5 text-[10px] font-mono-tabular font-bold transition-colors ${
                wasd.s ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              S
            </span>
            <span
              className={`pointer-events-none absolute left-2 text-[10px] font-mono-tabular font-bold transition-colors ${
                wasd.a ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              A
            </span>
            <span
              className={`pointer-events-none absolute right-2 text-[10px] font-mono-tabular font-bold transition-colors ${
                wasd.d ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              D
            </span>
          </>
        )}

        {/* Movable thumb puck */}
        <div
          data-testid="left-joystick-knob"
          style={{
            width: knobSize,
            height: knobSize,
            transform: `translate3d(${thumbOffset.x}px, ${thumbOffset.y}px, 0)`,
            transition: isEngaged
              ? 'none'
              : 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className={`pointer-events-none rounded-full flex items-center justify-center border ${
            isAutoSprinting
              ? 'bg-gradient-to-b from-cyan-300 to-sky-500 border-white shadow-[0_0_24px_rgba(34,211,238,0.7)]'
              : isEngaged
                ? 'bg-gradient-to-b from-sky-400 to-blue-600 border-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                : demoMode
                  ? 'bg-gradient-to-b from-sky-500/80 to-blue-700/80 border-cyan-300/60'
                  : 'bg-gradient-to-b from-slate-700 to-slate-800 border-sky-400/40'
          }`}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-white/80" />
        </div>
      </div>
    </div>
  );
};
