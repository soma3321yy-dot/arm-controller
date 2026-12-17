import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import type { ControllerPreferences, Handedness } from '../types/controller';

interface ControllerSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: ControllerPreferences;
  onUpdate: (patch: Partial<ControllerPreferences>) => void;
  onReset: () => void;
}

export const ControllerSettings: React.FC<ControllerSettingsProps> = ({
  isOpen,
  onClose,
  preferences,
  onUpdate,
  onReset,
}) => {
  if (!isOpen) return null;

  const setHandedness = (handedness: Handedness) => {
    onUpdate({ handedness });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-panel-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0A1124] border border-sky-500/25 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <h2
            id="settings-panel-title"
            className="font-display text-lg font-semibold text-white"
          >
            Controller Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close controller settings"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Joystick Size */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="joystick-size-slider"
                className="text-sm font-medium text-slate-200"
              >
                Joystick Size
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.joystickSize} px
              </span>
            </div>
            <input
              id="joystick-size-slider"
              type="range"
              min={108}
              max={176}
              step={4}
              value={preferences.joystickSize}
              onChange={(e) =>
                onUpdate({ joystickSize: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer"
            />
            <div className="mt-1.5 flex items-center gap-2">
              {[
                { label: 'Compact', value: 116 },
                { label: 'Standard', value: 136 },
                { label: 'Large', value: 164 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onUpdate({ joystickSize: preset.value })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    preferences.joystickSize === preset.value
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Aim Sensitivity */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="aim-sensitivity-slider"
                className="text-sm font-medium text-slate-200"
              >
                Aim Sensitivity
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.aimSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="aim-sensitivity-slider"
              type="range"
              min={0.4}
              max={3.0}
              step={0.1}
              value={preferences.aimSensitivity}
              onChange={(e) =>
                onUpdate({ aimSensitivity: Number(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Stick Deadzone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="deadzone-slider"
                className="text-sm font-medium text-slate-200"
              >
                Movement Deadzone
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {Math.round(preferences.deadzone * 100)}%
              </span>
            </div>
            <input
              id="deadzone-slider"
              type="range"
              min={0.05}
              max={0.3}
              step={0.01}
              value={preferences.deadzone}
              onChange={(e) => onUpdate({ deadzone: Number(e.target.value) })}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          {/* Handedness */}
          <div>
            <span className="block text-sm font-medium text-slate-200 mb-2">
              Controller Layout
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#050814] border border-slate-800">
              <button
                type="button"
                onClick={() => setHandedness('right')}
                aria-pressed={preferences.handedness === 'right'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  preferences.handedness === 'right'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Right-Handed (Standard)
              </button>
              <button
                type="button"
                onClick={() => setHandedness('left')}
                aria-pressed={preferences.handedness === 'left'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  preferences.handedness === 'left'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Left-Handed (Swapped)
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 pt-1">
            <label className="flex items-center justify-between rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">
                  Vibration Feedback
                </div>
                <div className="text-xs text-slate-400">
                  Tactile pulse on touch controls where supported
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.vibrationEnabled}
                onChange={(e) =>
                  onUpdate({ vibrationEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-sky-400"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">
                  WASD Key Mapping
                </div>
                <div className="text-xs text-slate-400">
                  Show & include WASD direction state with movement vectors
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.wasdMapping}
                onChange={(e) => onUpdate({ wasdMapping: e.target.checked })}
                className="w-4 h-4 accent-sky-400"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onReset}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
