import React from 'react';
import {
  Check,
  X,
  RotateCcw,
  Lock,
  Unlock,
  Grid,
  SlidersHorizontal,
  Layers,
} from 'lucide-react';
import type {
  HudElementId,
  HudElementLayout,
  LayoutProfile,
} from '../types/controller';
import {
  HUD_ELEMENT_IDS,
  HUD_ELEMENT_META,
  type PixelRect,
} from '../utils/hudLayout';

interface HudEditorToolbarProps {
  activeProfile: LayoutProfile;
  profiles: LayoutProfile[];
  selectedId: HudElementId;
  selectedElement: HudElementLayout;
  selectedRect: PixelRect;
  canvasSize: { width: number; height: number };
  snapToGrid: boolean;
  isLocked: boolean;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onSelectElement: (id: HudElementId) => void;
  onSwitchProfile: (profileId: string) => void;
  onOpenProfiles: () => void;
  onToggleSnap: () => void;
  onToggleLock: () => void;
  onSave: () => void;
  onCancel: () => void;
  onResetDefault: () => void;
  onUpdatePositionPx: (id: HudElementId, x: number, y: number) => void;
  onUpdateSize: (id: HudElementId, width: number, height: number) => void;
  onUpdateOpacity: (id: HudElementId, opacity: number) => void;
  onUpdateKeyBind: (id: HudElementId, keyBind: string) => void;
}

export const HudEditorToolbar: React.FC<HudEditorToolbarProps> = ({
  activeProfile,
  profiles,
  selectedId,
  selectedElement,
  selectedRect,
  canvasSize,
  snapToGrid,
  isLocked,
  inspectorOpen,
  onToggleInspector,
  onSelectElement,
  onSwitchProfile,
  onOpenProfiles,
  onToggleSnap,
  onToggleLock,
  onSave,
  onCancel,
  onResetDefault,
  onUpdatePositionPx,
  onUpdateSize,
  onUpdateOpacity,
  onUpdateKeyBind,
}) => {
  const maxX = Math.max(0, canvasSize.width - selectedRect.width);
  const maxY = Math.max(0, canvasSize.height - selectedRect.height);
  const isRemappableButton =
    selectedElement.kind === 'button' && selectedId !== 'sniperLock';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-12 sm:top-13 z-40 flex flex-col items-center px-2 sm:px-4 pt-1.5 gap-2">
      {/* Main Editor Action Strip */}
      <div
        data-testid="hud-editor-toolbar"
        className="pointer-events-auto w-full max-w-5xl rounded-xl bg-[#070E24]/95 border border-cyan-400/40 shadow-2xl backdrop-blur-md px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
      >
        {/* Left: Profile Switcher & Snap */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <span className="font-display text-xs font-bold tracking-wide text-cyan-300 whitespace-nowrap">
            EDIT LAYOUT
          </span>

          <select
            aria-label="Active layout profile"
            value={activeProfile.id}
            onChange={(e) => onSwitchProfile(e.target.value)}
            className="h-8 rounded-lg bg-[#050814] border border-slate-700 px-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenProfiles}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-700 bg-[#0B142E] hover:bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Profiles</span>
          </button>

          <button
            type="button"
            onClick={onToggleSnap}
            aria-pressed={snapToGrid}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
              snapToGrid
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-[#0B142E] border-slate-700 text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Grid Snap</span>
          </button>

          <button
            type="button"
            data-testid="toggle-inspector-btn"
            aria-pressed={inspectorOpen}
            onClick={onToggleInspector}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
              inspectorOpen
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                : 'bg-[#0B142E] border-slate-700 text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize / Keys</span>
          </button>

          {isRemappableButton && (
            <div className="flex items-center gap-1 bg-[#050814] border border-cyan-500/35 rounded-lg px-2 h-8">
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {HUD_ELEMENT_META[selectedId].label.split(' ')[0]} Key:
              </span>
              <input
                type="text"
                data-testid="toolbar-keybind-input"
                aria-label="Selected button key binding"
                maxLength={16}
                value={selectedElement.keyBind ?? ''}
                onChange={(e) => onUpdateKeyBind(selectedId, e.target.value)}
                className="w-16 bg-transparent text-xs font-mono-tabular font-semibold text-cyan-300 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Right: Reset, Lock, Cancel, Save */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="editor-lock-btn"
            onClick={onToggleLock}
            aria-pressed={isLocked}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
              isLocked
                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                : 'bg-[#0B142E] border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {isLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            <span>{isLocked ? 'UNLOCK' : 'LOCK LAYOUT'}</span>
          </button>

          <button
            type="button"
            data-testid="editor-reset-btn"
            onClick={onResetDefault}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-700 bg-[#0B142E] hover:bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET DEFAULT</span>
          </button>

          <button
            type="button"
            data-testid="editor-cancel-btn"
            onClick={onCancel}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/50 text-rose-200 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>CANCEL</span>
          </button>

          <button
            type="button"
            data-testid="editor-save-btn"
            onClick={onSave}
            className="min-h-[32px] px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shadow"
          >
            <Check className="w-3.5 h-3.5" />
            <span>SAVE LAYOUT</span>
          </button>
        </div>
      </div>

      {/* Collapsible Precision Element Inspector */}
      {inspectorOpen && (
        <div
          data-testid="hud-inspector"
          className="pointer-events-auto w-full max-w-2xl rounded-xl bg-[#070E24]/95 border border-sky-500/35 shadow-2xl backdrop-blur-md p-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <label htmlFor="hud-element-select" className="text-slate-400">
                Selected:
              </label>
              <select
                id="hud-element-select"
                value={selectedId}
                onChange={(e) => onSelectElement(e.target.value as HudElementId)}
                className="h-7 rounded-lg bg-[#050814] border border-cyan-500/40 px-2 text-xs font-semibold text-cyan-200 focus:outline-none"
              >
                {HUD_ELEMENT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {HUD_ELEMENT_META[id].label}
                  </option>
                ))}
              </select>
            </div>
            <span className="font-mono-tabular text-slate-400">
              Safe Bounds: {canvasSize.width} × {canvasSize.height}px
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {/* Position X */}
            <div>
              <label
                htmlFor="inspector-pos-x"
                className="flex justify-between text-[11px] text-slate-300 mb-1"
              >
                <span>Pos X</span>
                <span className="font-mono-tabular text-cyan-300">
                  {selectedRect.x}px
                </span>
              </label>
              <input
                id="inspector-pos-x"
                type="range"
                min={0}
                max={Math.max(1, maxX)}
                value={selectedRect.x}
                onChange={(e) =>
                  onUpdatePositionPx(
                    selectedId,
                    Number(e.target.value),
                    selectedRect.y,
                  )
                }
                className="w-full accent-cyan-400"
              />
            </div>

            {/* Position Y */}
            <div>
              <label
                htmlFor="inspector-pos-y"
                className="flex justify-between text-[11px] text-slate-300 mb-1"
              >
                <span>Pos Y</span>
                <span className="font-mono-tabular text-cyan-300">
                  {selectedRect.y}px
                </span>
              </label>
              <input
                id="inspector-pos-y"
                type="range"
                min={0}
                max={Math.max(1, maxY)}
                value={selectedRect.y}
                onChange={(e) =>
                  onUpdatePositionPx(
                    selectedId,
                    selectedRect.x,
                    Number(e.target.value),
                  )
                }
                className="w-full accent-cyan-400"
              />
            </div>

            {/* Width or Joystick Size */}
            <div>
              <label
                htmlFor="inspector-width"
                className="flex justify-between text-[11px] text-slate-300 mb-1"
              >
                <span>
                  {selectedElement.kind === 'joystick'
                    ? 'Joystick Size'
                    : 'Width'}
                </span>
                <span className="font-mono-tabular text-cyan-300">
                  {selectedRect.width}px
                </span>
              </label>
              <input
                id="inspector-width"
                type="range"
                min={
                  selectedElement.kind === 'joystick'
                    ? 92
                    : selectedElement.kind === 'lookpad'
                      ? 140
                      : 56
                }
                max={
                  selectedElement.kind === 'lookpad'
                    ? Math.max(200, Math.floor(canvasSize.width * 0.65))
                    : 200
                }
                value={selectedRect.width}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateSize(
                    selectedId,
                    val,
                    selectedElement.kind === 'joystick'
                      ? val
                      : selectedRect.height,
                  );
                }}
                className="w-full accent-sky-400"
              />
            </div>

            {/* Height or Button Scale */}
            {selectedElement.kind === 'joystick' ? (
              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Aspect
                </span>
                <div className="h-6 flex items-center text-[11px] font-mono-tabular text-slate-300">
                  1:1 Square ({selectedRect.width}×{selectedRect.height})
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="inspector-height"
                  className="flex justify-between text-[11px] text-slate-300 mb-1"
                >
                  <span>
                    {selectedElement.kind === 'lookpad'
                      ? 'Height (Look Area)'
                      : 'Height (Button)'}
                  </span>
                  <span className="font-mono-tabular text-cyan-300">
                    {selectedRect.height}px
                  </span>
                </label>
                <input
                  id="inspector-height"
                  type="range"
                  min={selectedElement.kind === 'lookpad' ? 120 : 44}
                  max={
                    selectedElement.kind === 'lookpad'
                      ? Math.max(160, canvasSize.height)
                      : 140
                  }
                  value={selectedRect.height}
                  onChange={(e) =>
                    onUpdateSize(
                      selectedId,
                      selectedRect.width,
                      Number(e.target.value),
                    )
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            )}

            {/* Opacity */}
            <div>
              <label
                htmlFor="inspector-opacity"
                className="flex justify-between text-[11px] text-slate-300 mb-1"
              >
                <span>Opacity</span>
                <span className="font-mono-tabular text-cyan-300">
                  {Math.round(selectedElement.opacity * 100)}%
                </span>
              </label>
              <input
                id="inspector-opacity"
                type="range"
                min={25}
                max={100}
                value={Math.round(selectedElement.opacity * 100)}
                onChange={(e) =>
                  onUpdateOpacity(selectedId, Number(e.target.value) / 100)
                }
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          {isRemappableButton && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="inspector-keybind-input"
                  className="text-[11px] font-medium text-slate-300"
                >
                  Key Binding:
                </label>
                <input
                  id="inspector-keybind-input"
                  data-testid="inspector-keybind-input"
                  type="text"
                  maxLength={16}
                  value={selectedElement.keyBind ?? ''}
                  onChange={(e) => onUpdateKeyBind(selectedId, e.target.value)}
                  placeholder="Key (e.g. F, Tab)"
                  className="h-7 w-28 rounded-lg bg-[#050814] border border-cyan-500/40 px-2 text-xs font-mono-tabular font-semibold text-cyan-200 focus:border-cyan-300 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {['Space', 'C', 'R', 'F', 'G', 'E', '1', '2', 'Tab', 'Q', 'V', 'Mouse 1', 'Mouse 2'].map(
                  (presetKey) => (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => onUpdateKeyBind(selectedId, presetKey)}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular transition-colors ${
                        selectedElement.keyBind === presetKey
                          ? 'bg-cyan-400 text-slate-950 border-white font-bold'
                          : 'bg-[#050814] border-slate-700 text-slate-300 hover:border-cyan-400/50'
                      }`}
                    >
                      {presetKey}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
