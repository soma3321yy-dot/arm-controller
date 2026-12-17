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
          {/* Look Sensitivity */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="aim-sensitivity-slider"
                className="text-sm font-medium text-slate-200"
              >
                Look Sensitivity
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.aimSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="aim-sensitivity-slider"
              data-testid="slider-aim-sensitivity"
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

          {/* Velocity Curve Strength */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="curve-strength-slider"
                className="text-sm font-medium text-slate-200"
              >
                Velocity Curve Strength
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.aimCurveStrength === 0
                  ? 'Linear (0.0)'
                  : preferences.aimCurveStrength.toFixed(1)}
              </span>
            </div>
            <input
              id="curve-strength-slider"
              data-testid="slider-curve-strength"
              type="range"
              min={0.0}
              max={2.5}
              step={0.1}
              value={preferences.aimCurveStrength}
              onChange={(e) =>
                onUpdate({ aimCurveStrength: Number(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Slow finger motion stays low-gain for micro-aim; fast swipes ramp
              up speed.
            </p>
          </div>

          {/* ADS Sensitivity Multiplier */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="ads-multiplier-slider"
                className="text-sm font-medium text-slate-200"
              >
                ADS Sensitivity Multiplier
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.adsSensitivityMultiplier.toFixed(2)}x
              </span>
            </div>
            <input
              id="ads-multiplier-slider"
              data-testid="slider-ads-multiplier"
              type="range"
              min={0.2}
              max={1.5}
              step={0.05}
              value={preferences.adsSensitivityMultiplier}
              onChange={(e) =>
                onUpdate({ adsSensitivityMultiplier: Number(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* ADS Activation Mode */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-200">
                ADS Button Mode (Right Mouse Button)
              </span>
              <span className="text-[11px] font-mono-tabular text-cyan-300">
                {preferences.adsMode === 'toggle' ? 'Toggle (Default)' : 'Hold'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#050814] border border-slate-800">
              <button
                type="button"
                data-testid="ads-mode-toggle"
                onClick={() => onUpdate({ adsMode: 'toggle' })}
                aria-pressed={preferences.adsMode === 'toggle'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  preferences.adsMode === 'toggle'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Toggle ADS (Default)
              </button>
              <button
                type="button"
                data-testid="ads-mode-hold"
                onClick={() => onUpdate({ adsMode: 'hold' })}
                aria-pressed={preferences.adsMode === 'hold'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  preferences.adsMode === 'hold'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Hold ADS
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Toggle: tap once to hold right-click ADS, tap again to release. Hold: aims only while finger stays on ADS.
            </p>
          </div>

          {/* Fire Sensitivity Reduction (ADS Only) */}
          <div className="rounded-xl bg-[#060B18] border border-sky-500/25 p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">
                  Fire Sensitivity Reduction (ADS Only)
                </div>
                <div className="text-xs text-slate-400">
                  Reduce look speed while firing only when ADS is active; hip-fire stays full speed
                </div>
              </div>
              <input
                type="checkbox"
                data-testid="toggle-fire-sens-ads"
                checked={preferences.fireSensitivityReductionEnabled}
                onChange={(e) =>
                  onUpdate({
                    fireSensitivityReductionEnabled: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-cyan-400 shrink-0"
              />
            </label>

            {preferences.fireSensitivityReductionEnabled && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="fire-sens-multiplier-slider"
                    className="text-xs font-medium text-slate-300"
                  >
                    ADS Firing Look Scale
                  </label>
                  <span className="text-xs font-mono-tabular text-cyan-300">
                    {preferences.fireSensitivityMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="fire-sens-multiplier-slider"
                  data-testid="slider-fire-sens-multiplier"
                  type="range"
                  min={0.3}
                  max={1.0}
                  step={0.05}
                  value={preferences.fireSensitivityMultiplier}
                  onChange={(e) =>
                    onUpdate({
                      fireSensitivityMultiplier: Number(e.target.value),
                    })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* EMA Look Smoothing */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="aim-smoothing-slider"
                className="text-sm font-medium text-slate-200"
              >
                Look Smoothing (EMA)
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.aimSmoothing}%
              </span>
            </div>
            <input
              id="aim-smoothing-slider"
              data-testid="slider-aim-smoothing"
              type="range"
              min={0}
              max={100}
              step={5}
              value={preferences.aimSmoothing}
              onChange={(e) =>
                onUpdate({ aimSmoothing: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          {/* Look Jitter Deadzone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="aim-deadzone-slider"
                className="text-sm font-medium text-slate-200"
              >
                Look Jitter Deadzone
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {preferences.aimDeadzone.toFixed(1)} px
              </span>
            </div>
            <input
              id="aim-deadzone-slider"
              data-testid="slider-aim-deadzone"
              type="range"
              min={0.0}
              max={2.5}
              step={0.1}
              value={preferences.aimDeadzone}
              onChange={(e) =>
                onUpdate({ aimDeadzone: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          {/* Movement Stick Deadzone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="deadzone-slider"
                className="text-sm font-medium text-slate-200"
              >
                Movement Stick Deadzone
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {Math.round(preferences.deadzone * 100)}%
              </span>
            </div>
            <input
              id="deadzone-slider"
              data-testid="slider-move-deadzone"
              type="range"
              min={0.05}
              max={0.3}
              step={0.01}
              value={preferences.deadzone}
              onChange={(e) => onUpdate({ deadzone: Number(e.target.value) })}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          {/* Joystick Size */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="joystick-size-slider"
                className="text-sm font-medium text-slate-200"
              >
                Left Joystick Size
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
            <label className="flex items-center justify-between rounded-xl bg-[#060B18] border border-cyan-500/25 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-slate-200">
                  Auto-Fire While ADS
                </div>
                <div className="text-xs text-slate-400">
                  Automatically send FIRE while the ADS button is active
                </div>
              </div>
              <input
                type="checkbox"
                data-testid="toggle-autofire-ads"
                checked={preferences.autoFireWhileAds}
                onChange={(e) =>
                  onUpdate({ autoFireWhileAds: e.target.checked })
                }
                className="w-4 h-4 accent-cyan-400"
              />
            </label>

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
