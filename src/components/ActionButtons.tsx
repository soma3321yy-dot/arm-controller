import React, { useRef, useState } from 'react';
import { Crosshair, Flame, ArrowUp, RotateCw, Shield, Zap } from 'lucide-react';
import type { ButtonName } from '../types/controller';
import { triggerHaptic } from '../utils/haptics';

interface ActionButtonsProps {
  vibrationEnabled: boolean;
  handedness: 'right' | 'left';
  compact?: boolean;
  portraitGrid?: boolean;
  activeButtons: Record<ButtonName, boolean>;
  onButtonChange: (name: ButtonName, pressed: boolean) => void;
}

interface SingleActionButtonProps {
  name: ButtonName;
  vibrationEnabled: boolean;
  isPressedExternal: boolean;
  width?: number;
  height?: number;
  onButtonChange: (name: ButtonName, pressed: boolean) => void;
}

interface ActionButtonConfig {
  name: ButtonName;
  label: string;
  keyHint: string;
  icon: React.ReactNode;
  variant: 'primary' | 'aim' | 'utility';
}

export const ACTION_BUTTON_CONFIGS: Record<ButtonName, ActionButtonConfig> = {
  fire: {
    name: 'fire',
    label: 'FIRE',
    keyHint: 'LMB',
    icon: <Flame className="w-5 h-5" />,
    variant: 'primary',
  },
  aim: {
    name: 'aim',
    label: 'AIM',
    keyHint: 'RMB',
    icon: <Crosshair className="w-4 h-4" />,
    variant: 'aim',
  },
  jump: {
    name: 'jump',
    label: 'JUMP',
    keyHint: 'SPC',
    icon: <ArrowUp className="w-4 h-4" />,
    variant: 'utility',
  },
  reload: {
    name: 'reload',
    label: 'RELOAD',
    keyHint: 'R',
    icon: <RotateCw className="w-4 h-4" />,
    variant: 'utility',
  },
  crouch: {
    name: 'crouch',
    label: 'CROUCH',
    keyHint: 'C',
    icon: <Shield className="w-4 h-4" />,
    variant: 'utility',
  },
  sprint: {
    name: 'sprint',
    label: 'SPRINT',
    keyHint: 'SHF',
    icon: <Zap className="w-4 h-4" />,
    variant: 'utility',
  },
};

const BUTTONS: ActionButtonConfig[] = [
  ACTION_BUTTON_CONFIGS.fire,
  ACTION_BUTTON_CONFIGS.aim,
  ACTION_BUTTON_CONFIGS.jump,
  ACTION_BUTTON_CONFIGS.reload,
  ACTION_BUTTON_CONFIGS.crouch,
  ACTION_BUTTON_CONFIGS.sprint,
];

export const SingleActionButton: React.FC<SingleActionButtonProps> = ({
  name,
  vibrationEnabled,
  isPressedExternal,
  width,
  height,
  onButtonChange,
}) => {
  const pointerIdsRef = useRef<Set<number>>(new Set());
  const [localPressed, setLocalPressed] = useState(false);

  const cfg = ACTION_BUTTON_CONFIGS[name];
  const isPressed = localPressed || isPressedExternal;

  const press = () => {
    setLocalPressed(true);
    triggerHaptic(vibrationEnabled, name === 'fire' ? 18 : 10);
    onButtonChange(name, true);
  };

  const release = () => {
    setLocalPressed(false);
    onButtonChange(name, false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdsRef.current.add(e.pointerId);
    press();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (pointerIdsRef.current.has(e.pointerId)) {
      pointerIdsRef.current.delete(e.pointerId);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (pointerIdsRef.current.size === 0) {
        release();
      }
    }
  };

  const baseStyle =
    cfg.variant === 'primary'
      ? isPressed
        ? 'bg-sky-400 text-slate-950 border-cyan-200 shadow-[0_0_24px_rgba(56,189,248,0.65)] scale-[0.96]'
        : 'bg-gradient-to-b from-blue-600 to-sky-600 text-white border-sky-400/70 shadow-[0_0_16px_rgba(37,99,235,0.35)] hover:from-blue-500 hover:to-sky-500'
      : cfg.variant === 'aim'
        ? isPressed
          ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.5)] scale-[0.96]'
          : 'bg-[#0F1B38] text-cyan-200 border-cyan-400/45 hover:bg-[#15254A]'
        : isPressed
          ? 'bg-sky-500/30 text-white border-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.35)] scale-[0.96]'
          : 'bg-[#0B1328]/95 text-slate-200 border-slate-700/80 hover:border-sky-500/45 hover:bg-[#101C3A]';

  const compactSize = (width ?? 86) < 76 || (height ?? 48) < 48;

  return (
    <button
      type="button"
      data-testid={`btn-${cfg.name}`}
      aria-label={`${cfg.label} action`}
      aria-pressed={isPressed}
      style={
        width && height ? { width: `${width}px`, height: `${height}px` } : undefined
      }
      onPointerDown={handlePointerDown}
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
      className={`touch-surface min-h-[44px] rounded-xl border font-display font-semibold tracking-wide transition-transform duration-100 flex flex-col items-center justify-center gap-0.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${baseStyle}`}
    >
      <div className="flex items-center gap-1">
        {cfg.icon}
        <span
          className={`${compactSize ? 'text-[11px]' : 'text-xs sm:text-sm'} whitespace-nowrap`}
        >
          {cfg.label}
        </span>
      </div>
      <span className="text-[10px] font-mono-tabular opacity-65">
        {cfg.keyHint}
      </span>
    </button>
  );
};

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  vibrationEnabled,
  handedness,
  compact = false,
  portraitGrid = false,
  activeButtons,
  onButtonChange,
}) => {
  const fireBtn = BUTTONS[0];
  const aimBtn = BUTTONS[1];
  const utilityButtons = BUTTONS.slice(2);

  if (portraitGrid) {
    return (
      <div className="touch-surface w-full grid grid-cols-3 gap-2">
        <SingleActionButton
          name={fireBtn.name}
          vibrationEnabled={vibrationEnabled}
          isPressedExternal={Boolean(activeButtons[fireBtn.name])}
          onButtonChange={onButtonChange}
        />
        <SingleActionButton
          name={aimBtn.name}
          vibrationEnabled={vibrationEnabled}
          isPressedExternal={Boolean(activeButtons[aimBtn.name])}
          onButtonChange={onButtonChange}
        />
        {utilityButtons.map((btn) => (
          <SingleActionButton
            key={btn.name}
            name={btn.name}
            vibrationEnabled={vibrationEnabled}
            isPressedExternal={Boolean(activeButtons[btn.name])}
            onButtonChange={onButtonChange}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`touch-surface flex flex-col ${compact ? 'gap-1.5' : 'gap-2'} ${
        handedness === 'left' ? 'items-start' : 'items-end'
      }`}
    >
      <div
        className={`flex items-stretch ${compact ? 'gap-1.5' : 'gap-2'} ${
          handedness === 'left' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <SingleActionButton
          name={aimBtn.name}
          vibrationEnabled={vibrationEnabled}
          isPressedExternal={Boolean(activeButtons[aimBtn.name])}
          width={compact ? 68 : 76}
          height={compact ? 46 : 54}
          onButtonChange={onButtonChange}
        />
        <SingleActionButton
          name={fireBtn.name}
          vibrationEnabled={vibrationEnabled}
          isPressedExternal={Boolean(activeButtons[fireBtn.name])}
          width={compact ? 88 : 104}
          height={compact ? 48 : 58}
          onButtonChange={onButtonChange}
        />
      </div>

      <div className={`grid grid-cols-2 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {utilityButtons.map((btn) => (
          <SingleActionButton
            key={btn.name}
            name={btn.name}
            vibrationEnabled={vibrationEnabled}
            isPressedExternal={Boolean(activeButtons[btn.name])}
            width={compact ? 76 : 84}
            height={compact ? 44 : 48}
            onButtonChange={onButtonChange}
          />
        ))}
      </div>
    </div>
  );
};
