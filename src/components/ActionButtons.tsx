import React, { useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  ArrowUp,
  RotateCw,
  Shield,
  Sword,
  Bomb,
  Hand,
  List,
} from 'lucide-react';
import type { AdsActivationMode, ButtonName } from '../types/controller';
import { triggerHaptic } from '../utils/haptics';

export type HudActionKind =
  | 'fireLeft'
  | 'fireRight'
  | 'aim'
  | 'jump'
  | 'crouch'
  | 'reload'
  | 'knife'
  | 'grenade'
  | 'slot1'
  | 'slot2'
  | 'interact'
  | 'scoreboard';

interface SingleActionButtonProps {
  hudId: HudActionKind;
  vibrationEnabled: boolean;
  isPressedExternal: boolean;
  activationMode?: AdsActivationMode;
  keyBind?: string;
  width?: number;
  height?: number;
  onActionPressChange: (
    hudId: HudActionKind,
    buttonName: ButtonName,
    pressed: boolean,
  ) => void;
}

interface ActionButtonConfig {
  hudId: HudActionKind;
  buttonName: ButtonName;
  label: string;
  keyHint: string;
  icon: React.ReactNode;
  variant: 'fire' | 'aim' | 'utility' | 'compact';
}

export const ACTION_BUTTON_CONFIGS: Record<HudActionKind, ActionButtonConfig> = {
  fireLeft: {
    hudId: 'fireLeft',
    buttonName: 'fire',
    label: 'FIRE',
    keyHint: 'Mouse 1',
    icon: <Flame className="w-5 h-5" />,
    variant: 'fire',
  },
  fireRight: {
    hudId: 'fireRight',
    buttonName: 'fire',
    label: 'FIRE',
    keyHint: 'Mouse 1',
    icon: <Flame className="w-5 h-5" />,
    variant: 'fire',
  },
  aim: {
    hudId: 'aim',
    buttonName: 'aim',
    label: 'ADS',
    keyHint: 'Mouse 2',
    icon: <Crosshair className="w-4 h-4" />,
    variant: 'aim',
  },
  jump: {
    hudId: 'jump',
    buttonName: 'jump',
    label: 'JUMP',
    keyHint: 'Space',
    icon: <ArrowUp className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  crouch: {
    hudId: 'crouch',
    buttonName: 'crouch',
    label: 'CROUCH',
    keyHint: 'C',
    icon: <Shield className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  reload: {
    hudId: 'reload',
    buttonName: 'reload',
    label: 'RELOAD',
    keyHint: 'R',
    icon: <RotateCw className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  knife: {
    hudId: 'knife',
    buttonName: 'knife',
    label: 'KNIFE',
    keyHint: 'F',
    icon: <Sword className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  grenade: {
    hudId: 'grenade',
    buttonName: 'grenade',
    label: 'NADE',
    keyHint: 'G',
    icon: <Bomb className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  slot1: {
    hudId: 'slot1',
    buttonName: 'slot1',
    label: 'PRI',
    keyHint: '1',
    icon: null,
    variant: 'compact',
  },
  slot2: {
    hudId: 'slot2',
    buttonName: 'slot2',
    label: 'SEC',
    keyHint: '2',
    icon: null,
    variant: 'compact',
  },
  interact: {
    hudId: 'interact',
    buttonName: 'interact',
    label: 'USE',
    keyHint: 'E',
    icon: <Hand className="w-3.5 h-3.5" />,
    variant: 'utility',
  },
  scoreboard: {
    hudId: 'scoreboard',
    buttonName: 'scoreboard',
    label: 'SCORE',
    keyHint: 'Tab',
    icon: <List className="w-3 h-3" />,
    variant: 'compact',
  },
};

function formatKeyBadge(rawKey: string): string {
  const lower = rawKey.trim().toLowerCase();
  if (lower === 'mouse 1' || lower === 'mouse1' || lower === 'lmb') return 'M1';
  if (lower === 'mouse 2' || lower === 'mouse2' || lower === 'rmb') return 'M2';
  if (lower === 'space') return 'SPC';
  return rawKey.trim().toUpperCase().slice(0, 6);
}

export const SingleActionButton: React.FC<SingleActionButtonProps> = ({
  hudId,
  vibrationEnabled,
  isPressedExternal,
  activationMode = 'hold',
  keyBind,
  width,
  height,
  onActionPressChange,
}) => {
  const pointerIdsRef = useRef<Set<number>>(new Set());
  const [localPressed, setLocalPressed] = useState(false);

  const cfg = ACTION_BUTTON_CONFIGS[hudId];
  const isToggleMode = activationMode === 'toggle';
  const isPressed = isToggleMode
    ? isPressedExternal
    : localPressed || isPressedExternal;

  const press = () => {
    if (isToggleMode) {
      triggerHaptic(vibrationEnabled, 12);
      onActionPressChange(hudId, cfg.buttonName, !isPressedExternal);
      return;
    }
    setLocalPressed(true);
    triggerHaptic(vibrationEnabled, cfg.variant === 'fire' ? 18 : 10);
    onActionPressChange(hudId, cfg.buttonName, true);
  };

  const release = () => {
    if (isToggleMode) return;
    setLocalPressed(false);
    onActionPressChange(hudId, cfg.buttonName, false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdsRef.current.add(e.pointerId);
    press();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdsRef.current.has(e.pointerId)) {
      pointerIdsRef.current.delete(e.pointerId);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (pointerIdsRef.current.size === 0 && !isToggleMode) {
        release();
      }
    }
  };

  const baseStyle =
    cfg.variant === 'fire'
      ? isPressed
        ? 'bg-cyan-300 text-slate-950 border-white shadow-[0_0_28px_rgba(34,211,238,0.75)] scale-[0.96]'
        : 'bg-gradient-to-b from-blue-600/95 to-sky-600/95 text-white border-sky-300/75 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:from-blue-500 hover:to-sky-500'
      : cfg.variant === 'aim'
        ? isPressed
          ? 'bg-cyan-400 text-slate-950 border-white shadow-[0_0_22px_rgba(34,211,238,0.65)] scale-[0.96]'
          : 'bg-[#0F1E40]/95 text-cyan-200 border-cyan-400/55 shadow-[0_0_16px_rgba(6,182,212,0.2)] hover:bg-[#152854]'
        : isPressed
          ? 'bg-sky-500/35 text-white border-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.35)] scale-[0.96]'
          : cfg.variant === 'compact'
            ? 'bg-[#091022]/85 text-slate-300 border-slate-700/80 hover:border-sky-500/45 hover:bg-[#101C3A]'
            : 'bg-[#0B1328]/90 text-slate-200 border-slate-700/80 hover:border-sky-500/45 hover:bg-[#101C3A]';

  const compactSize = (width ?? 86) < 76 || (height ?? 48) < 48;
  const testId =
    hudId === 'fireLeft'
      ? 'btn-fire-left'
      : hudId === 'fireRight'
        ? 'btn-fire-right'
        : `btn-${cfg.buttonName}`;

  const shortKey = formatKeyBadge(keyBind ?? cfg.keyHint);
  const hintText =
    cfg.hudId === 'fireLeft'
      ? `${shortKey} · L`
      : cfg.hudId === 'fireRight'
        ? `${shortKey} · R`
        : isToggleMode
          ? `${shortKey} · TOG`
          : shortKey;

  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={`${cfg.label} (${hintText})`}
      aria-pressed={isPressed}
      style={
        width && height ? { width: `${width}px`, height: `${height}px` } : undefined
      }
      onPointerDown={handlePointerDown}
      onPointerMove={(e) => e.stopPropagation()}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          press();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          release();
        }
      }}
      className={`touch-surface min-h-[44px] ${
        cfg.variant === 'fire' || cfg.variant === 'aim'
          ? 'rounded-2xl'
          : 'rounded-xl'
      } border font-display font-semibold tracking-wide transition-transform duration-100 flex flex-col items-center justify-center gap-0.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${baseStyle}`}
    >
      <div className="flex items-center justify-center gap-1 px-1">
        {cfg.icon && <span className="shrink-0">{cfg.icon}</span>}
        <span
          className={`${
            cfg.variant === 'fire'
              ? 'text-sm sm:text-base font-bold tracking-wider'
              : cfg.variant === 'aim'
                ? 'text-xs sm:text-sm font-bold tracking-wider'
                : cfg.variant === 'compact'
                  ? 'text-[10px] font-bold'
                  : compactSize
                    ? 'text-[10px]'
                    : 'text-[11px] sm:text-xs'
          } whitespace-nowrap`}
        >
          {cfg.label}
        </span>
      </div>
      <span className="text-[9px] sm:text-[10px] font-mono-tabular opacity-75">
        {hintText}
      </span>
    </button>
  );
};
