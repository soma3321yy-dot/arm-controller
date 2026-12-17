import React, { useState } from 'react';
import { X, Copy, Trash2, Pencil, Check, Layers, Lock } from 'lucide-react';
import type { LayoutProfile } from '../types/controller';

interface LayoutProfilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: LayoutProfile[];
  activeProfileId: string;
  onSwitch: (profileId: string) => void;
  onDuplicate: (sourceId: string, name?: string) => void;
  onRename: (profileId: string, nextName: string) => void;
  onDelete: (profileId: string) => void;
  onEnterEditMode: () => void;
}

export const LayoutProfilesModal: React.FC<LayoutProfilesModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  onSwitch,
  onDuplicate,
  onRename,
  onDelete,
  onEnterEditMode,
}) => {
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  if (!isOpen) return null;

  const startRename = (profile: LayoutProfile) => {
    setEditingNameId(profile.id);
    setDraftName(profile.name);
  };

  const commitRename = (profileId: string) => {
    if (draftName.trim()) {
      onRename(profileId, draftName.trim());
    }
    setEditingNameId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profiles-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0A1124] border border-sky-500/25 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-sky-400" />
            <h2
              id="profiles-modal-title"
              className="font-display text-lg font-semibold text-white"
            >
              HUD Layout Profiles
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close layout profiles"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Switch between Default, Compact, and Custom layouts, or duplicate any
          profile to build your own claw or thumb setup.
        </p>

        <div className="mt-3 space-y-2">
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfileId;
            const isRenaming = editingNameId === profile.id;

            return (
              <div
                key={profile.id}
                data-testid={`profile-row-${profile.id}`}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? 'bg-sky-950/45 border-cyan-400/60'
                    : 'bg-[#060B18] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label="Rename layout profile"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(profile.id);
                          if (e.key === 'Escape') setEditingNameId(null);
                        }}
                        autoFocus
                        maxLength={32}
                        className="h-8 w-full max-w-[200px] rounded-lg bg-[#050814] border border-cyan-400 px-2.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Confirm profile name"
                        onClick={() => commitRename(profile.id)}
                        className="min-h-[32px] min-w-[32px] rounded-lg bg-cyan-500 text-slate-950 flex items-center justify-center"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSwitch(profile.id)}
                        className="text-left min-w-0"
                      >
                        <div className="text-sm font-semibold text-white truncate">
                          {profile.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular">
                          {profile.builtIn ? 'Preset' : 'Custom'} ·{' '}
                          {profile.elements.leftJoystick.width}px stick ·{' '}
                          {isActive ? 'Active' : 'Tap to activate'}
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSwitch(profile.id)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                    >
                      Use
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`Duplicate ${profile.name}`}
                    title="Duplicate profile"
                    onClick={() => onDuplicate(profile.id)}
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-700 bg-[#0B1226] hover:bg-slate-800 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  {!profile.builtIn ? (
                    <>
                      <button
                        type="button"
                        aria-label={`Rename ${profile.name}`}
                        title="Rename profile"
                        onClick={() => startRename(profile)}
                        className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-700 bg-[#0B1226] hover:bg-slate-800 text-slate-300 flex items-center justify-center transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${profile.name}`}
                        title="Delete profile"
                        onClick={() => onDelete(profile.id)}
                        className="min-h-[34px] min-w-[34px] rounded-lg border border-rose-500/35 bg-rose-950/30 hover:bg-rose-900/40 text-rose-300 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <span
                      title="Built-in preset"
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-600"
                    >
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterEditMode();
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/40 text-cyan-200 text-xs font-semibold transition-colors"
          >
            Edit Active Layout
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
