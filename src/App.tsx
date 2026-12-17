import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Wifi,
  WifiOff,
  Settings,
  HelpCircle,
  Play,
  Square,
  Maximize2,
  Minimize2,
  Smartphone,
  Gamepad2,
  Sliders,
  Lock,
  Unlock,
  Layers,
  Crosshair,
} from 'lucide-react';
import type {
  ButtonName,
  ConnectionState,
  ControllerMessage,
  ControllerPreferences,
  HudElementId,
  HudElementLayout,
  LayoutStoreState,
  WasdState,
} from './types/controller';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
} from './utils/preferences';
import {
  buildAimMessage,
  buildButtonMessage,
  buildMovementMessage,
} from './utils/controllerMath';
import {
  clampPixelPositionToNorm,
  cloneElements,
  computeSnappedPosition,
  createPresetElements,
  deleteProfile,
  duplicateProfile,
  getActiveProfile,
  HUD_ELEMENT_IDS,
  HUD_ELEMENT_META,
  loadLayoutStore,
  mirrorElementsHorizontally,
  renameProfile,
  resetProfileToPreset,
  resizeElementWithBounds,
  resolveElementPixelRect,
  saveLayoutStore,
  saveProfileElements,
  switchProfile,
  type AlignmentGuides,
  type PixelRect,
} from './utils/hudLayout';
import { WebSocketManager } from './services/WebSocketManager';
import { LeftJoystick } from './components/LeftJoystick';
import { FreeLookPad } from './components/RightJoystick';
import {
  SingleActionButton,
  type HudActionKind,
} from './components/ActionButtons';
import { ConnectionPanel } from './components/ConnectionPanel';
import { ControllerSettings } from './components/ControllerSettings';
import { SetupGuideModal } from './components/SetupGuideModal';
import { HudElementWrapper } from './components/HudElementWrapper';
import { HudEditorToolbar } from './components/HudEditorToolbar';
import { LayoutProfilesModal } from './components/LayoutProfilesModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  FineAdjustPanel,
  SniperLockCluster,
} from './components/SniperLockControls';
import {
  isAnyLockActive,
  shouldBlockMainLookInput,
} from './utils/sniperLock';

const INITIAL_BUTTONS: Record<ButtonName, boolean> = {
  fire: false,
  aim: false,
  jump: false,
  crouch: false,
  reload: false,
  knife: false,
  grenade: false,
  slot1: false,
  slot2: false,
  interact: false,
  scoreboard: false,
  sprint: false,
};

const INITIAL_WASD: WasdState = { w: false, a: false, s: false, d: false };

export default function App() {
  const wsRef = useRef<WebSocketManager | null>(null);
  if (!wsRef.current) {
    wsRef.current = new WebSocketManager();
  }

  const canvasRef = useRef<HTMLElement | null>(null);
  const fireSourcesRef = useRef<Set<string>>(new Set());
  const fireStateRef = useRef<boolean>(false);

  const [preferences, setPreferences] = useState<ControllerPreferences>(() =>
    loadPreferences(),
  );
  const [layoutStore, setLayoutStore] = useState<LayoutStoreState>(() =>
    loadLayoutStore(),
  );
  const [connectionState, setConnectionState] = useState<ConnectionState>(() =>
    wsRef.current!.getState(),
  );
  const [demoMode, setDemoMode] = useState(false);
  const [sniperLockEnabled, setSniperLockEnabled] = useState(false);
  const [hardLockEnabled, setHardLockEnabled] = useState(false);
  const sniperLockRef = useRef(false);
  sniperLockRef.current = sniperLockEnabled;
  const hardLockRef = useRef(false);
  hardLockRef.current = hardLockEnabled;
  const wasdRef = useRef<WasdState>(INITIAL_WASD);

  // Modals & Editor state
  const [isConnectionOpen, setIsConnectionOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isProfilesOpen, setIsProfilesOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [editMode, setEditMode] = useState(false);
  const [draftElements, setDraftElements] = useState<Record<
    HudElementId,
    HudElementLayout
  > | null>(null);
  const [selectedElementId, setSelectedElementId] =
    useState<HudElementId>('fireRight');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [activeGuides, setActiveGuides] = useState<AlignmentGuides>({
    vertical: [],
    horizontal: [],
  });

  // Live telemetry preview state
  const [movementState, setMovementState] = useState<{
    x: number;
    y: number;
    wasd: WasdState;
  }>({ x: 0, y: 0, wasd: INITIAL_WASD });
  const [aimState, setAimState] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [activeButtons, setActiveButtons] =
    useState<Record<ButtonName, boolean>>(INITIAL_BUTTONS);
  const [lastPacket, setLastPacket] = useState<ControllerMessage | null>(null);

  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });
  const [canvasSize, setCanvasSize] = useState<{
    width: number;
    height: number;
  }>({
    width:
      typeof window !== 'undefined' ? Math.max(300, window.innerWidth - 16) : 960,
    height:
      typeof window !== 'undefined' ? Math.max(240, window.innerHeight - 100) : 600,
  });

  // Subscribe to WebSocketManager state and clean up on unmount
  useEffect(() => {
    const manager = wsRef.current!;
    manager.setAutoReconnect(preferences.autoReconnect);
    const unsub = manager.subscribe((next) => {
      setConnectionState(next);
      if (next.status === 'connected') {
        setDemoMode(false);
      }
    });
    return () => {
      unsub();
      manager.destroy();
    };
  }, []);

  useEffect(() => {
    wsRef.current?.setAutoReconnect(preferences.autoReconnect);
  }, [preferences.autoReconnect]);

  // Persist preferences & layout store locally whenever changed
  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveLayoutStore(layoutStore);
  }, [layoutStore]);

  // Track viewport and safe HUD canvas dimensions
  useEffect(() => {
    const checkViewport = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
        });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editMode, demoMode, connectionState.status]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const activeProfile = useMemo(
    () => getActiveProfile(layoutStore),
    [layoutStore],
  );

  const displayedElements =
    editMode && draftElements ? draftElements : activeProfile.elements;

  const resolvedRects = useMemo(() => {
    const out = {} as Record<HudElementId, PixelRect>;
    for (const id of HUD_ELEMENT_IDS) {
      out[id] = resolveElementPixelRect(
        displayedElements[id],
        canvasSize.width,
        canvasSize.height,
      );
    }
    return out;
  }, [displayedElements, canvasSize.width, canvasSize.height]);

  const updatePreferences = useCallback(
    (patch: Partial<ControllerPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        if (
          typeof patch.joystickSize === 'number' &&
          patch.joystickSize !== prev.joystickSize
        ) {
          setLayoutStore((store) => {
            const prof = getActiveProfile(store);
            const updated = cloneElements(prof.elements);
            updated.leftJoystick.width = patch.joystickSize!;
            updated.leftJoystick.height = patch.joystickSize!;
            return saveProfileElements(store, prof.id, updated);
          });
        }
        if (patch.handedness && patch.handedness !== prev.handedness) {
          setLayoutStore((store) => {
            const prof = getActiveProfile(store);
            return saveProfileElements(
              store,
              prof.id,
              mirrorElementsHorizontally(prof.elements),
            );
          });
        }
        return next;
      });
    },
    [],
  );

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  const handleMove = useCallback(
    (x: number, y: number, wasd: WasdState) => {
      wasdRef.current = wasd;
      setMovementState({ x, y, wasd });
      const payload = buildMovementMessage(
        x,
        y,
        preferences.wasdMapping ? wasd : undefined,
      );
      setLastPacket(payload);

      if (wsRef.current?.isConnected()) {
        wsRef.current.sendMovement(
          x,
          y,
          preferences.wasdMapping ? wasd : undefined,
        );
      }
    },
    [preferences.wasdMapping],
  );

  const commitAimDelta = useCallback((dx: number, dy: number) => {
    setAimState({ dx, dy });
    const payload = buildAimMessage(dx, dy);
    setLastPacket(payload);

    if (wsRef.current?.isConnected()) {
      wsRef.current.sendAim(dx, dy);
    }
  }, []);

  const handleMainAim = useCallback(
    (dx: number, dy: number) => {
      if (
        shouldBlockMainLookInput(
          {
            sniperLockEnabled: sniperLockRef.current,
            hardLockEnabled: hardLockRef.current,
          },
          wasdRef.current,
        )
      ) {
        return;
      }
      commitAimDelta(dx, dy);
    },
    [commitAimDelta],
  );

  const handleFineAim = useCallback(
    (dx: number, dy: number) => {
      commitAimDelta(dx, dy);
    },
    [commitAimDelta],
  );

  const handleButtonChange = useCallback(
    (name: ButtonName, pressed: boolean, keyOverride?: string) => {
      setActiveButtons((prev) => ({ ...prev, [name]: pressed }));
      const payload = buildButtonMessage(name, pressed, keyOverride);
      setLastPacket(payload);

      if (wsRef.current?.isConnected()) {
        wsRef.current.sendButton(name, pressed, keyOverride);
      }
    },
    [],
  );

  const syncFireSource = useCallback(
    (sourceId: string, pressed: boolean, keyOverride?: string) => {
      if (pressed) {
        fireSourcesRef.current.add(sourceId);
      } else {
        fireSourcesRef.current.delete(sourceId);
      }
      const nextFire = fireSourcesRef.current.size > 0;
      if (nextFire !== fireStateRef.current) {
        fireStateRef.current = nextFire;
        handleButtonChange('fire', nextFire, keyOverride);
      }
    },
    [handleButtonChange],
  );

  const handleAdsChange = useCallback(
    (ads: boolean, keyOverride?: string) => {
      handleButtonChange('aim', ads, keyOverride);
      if (preferences.autoFireWhileAds) {
        syncFireSource('adsAutoFire', ads);
      }
    },
    [handleButtonChange, preferences.autoFireWhileAds, syncFireSource],
  );

  const handleActionPressChange = useCallback(
    (hudId: HudActionKind, buttonName: ButtonName, pressed: boolean) => {
      const configuredKey = displayedElements[hudId]?.keyBind?.trim();
      const defaultKey = HUD_ELEMENT_META[hudId]?.defaultKeyBind;
      const keyOverride =
        configuredKey && defaultKey && configuredKey !== defaultKey
          ? configuredKey
          : undefined;

      if (buttonName === 'fire') {
        syncFireSource(hudId, pressed, keyOverride);
        return;
      }
      if (buttonName === 'aim') {
        handleAdsChange(pressed, keyOverride);
        return;
      }
      handleButtonChange(buttonName, pressed, keyOverride);
    },
    [displayedElements, handleAdsChange, handleButtonChange, syncFireSource],
  );

  const handleSprintChange = useCallback(
    (sprinting: boolean) => {
      handleButtonChange('sprint', sprinting);
    },
    [handleButtonChange],
  );

  // Sync auto-fire source if toggle changes while ADS is active
  useEffect(() => {
    syncFireSource('adsAutoFire', preferences.autoFireWhileAds && activeButtons.aim);
  }, [preferences.autoFireWhileAds, activeButtons.aim, syncFireSource]);

  // Ensure switching ADS back to Hold mode clears any latched Toggle ADS state
  useEffect(() => {
    if (preferences.adsMode === 'hold' && activeButtons.aim) {
      handleAdsChange(false);
    }
  }, [preferences.adsMode]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in embedded previews
    }
  };

  const toggleDemoMode = () => {
    setDemoMode((prev) => {
      const next = !prev;
      if (next && wsRef.current?.isConnected()) {
        wsRef.current.disconnect();
      }
      if (!next) {
        wasdRef.current = INITIAL_WASD;
        setMovementState({ x: 0, y: 0, wasd: INITIAL_WASD });
        setAimState({ dx: 0, dy: 0 });
      }
      return next;
    });
  };

  // HUD Editor Actions
  const enterEditMode = () => {
    if (layoutStore.isLocked) {
      return;
    }
    setDraftElements(cloneElements(activeProfile.elements));
    setSelectedElementId('fireRight');
    setActiveGuides({ vertical: [], horizontal: [] });
    setEditMode(true);
  };

  const handleSaveLayout = () => {
    if (draftElements) {
      setLayoutStore((prev) =>
        saveProfileElements(prev, activeProfile.id, draftElements),
      );
    }
    setActiveGuides({ vertical: [], horizontal: [] });
    setEditMode(false);
    setDraftElements(null);
    setInspectorOpen(false);
  };

  const handleCancelLayout = () => {
    setActiveGuides({ vertical: [], horizontal: [] });
    setEditMode(false);
    setDraftElements(null);
    setInspectorOpen(false);
  };

  const handleResetLayout = () => {
    const presetKey = activeProfile.presetKey ?? 'default';
    const fresh = createPresetElements(presetKey);
    if (editMode) {
      setDraftElements(fresh);
    } else {
      setLayoutStore((prev) => resetProfileToPreset(prev, activeProfile.id));
    }
  };

  const handleToggleLock = () => {
    setLayoutStore((prev) => {
      const nextLocked = !prev.isLocked;
      let nextStore = { ...prev, isLocked: nextLocked };
      if (nextLocked && editMode && draftElements) {
        nextStore = saveProfileElements(nextStore, activeProfile.id, draftElements);
      }
      return nextStore;
    });
    if (!layoutStore.isLocked && editMode) {
      setEditMode(false);
      setDraftElements(null);
      setInspectorOpen(false);
      setActiveGuides({ vertical: [], horizontal: [] });
    }
  };

  const handleDragMove = useCallback(
    (id: HudElementId, rawX: number, rawY: number) => {
      setDraftElements((prev) => {
        if (!prev) return prev;
        const rect = resolveElementPixelRect(
          prev[id],
          canvasSize.width,
          canvasSize.height,
        );
        const allRects = {} as Record<HudElementId, PixelRect>;
        for (const k of HUD_ELEMENT_IDS) {
          allRects[k] = resolveElementPixelRect(
            prev[k],
            canvasSize.width,
            canvasSize.height,
          );
        }

        const snapped = computeSnappedPosition(
          id,
          rawX,
          rawY,
          rect.width,
          rect.height,
          allRects,
          canvasSize.width,
          canvasSize.height,
          { snapToGrid: layoutStore.snapToGrid },
        );

        setActiveGuides(snapped.guides);
        return {
          ...prev,
          [id]: {
            ...prev[id],
            fillHalfScreen: id === 'freeLookPad' ? false : prev[id].fillHalfScreen,
            xNorm: snapped.xNorm,
            yNorm: snapped.yNorm,
          },
        };
      });
    },
    [canvasSize.width, canvasSize.height, layoutStore.snapToGrid],
  );

  const handleResizeMove = useCallback(
    (id: HudElementId, nextWidth: number, nextHeight: number) => {
      setDraftElements((prev) => {
        if (!prev) return prev;
        const resized = resizeElementWithBounds(
          prev[id],
          nextWidth,
          nextHeight,
          canvasSize.width,
          canvasSize.height,
        );
        return { ...prev, [id]: resized };
      });
    },
    [canvasSize.width, canvasSize.height],
  );

  const handleInspectorPositionPx = useCallback(
    (id: HudElementId, x: number, y: number) => {
      setDraftElements((prev) => {
        if (!prev) return prev;
        const rect = resolveElementPixelRect(
          prev[id],
          canvasSize.width,
          canvasSize.height,
        );
        const clamped = clampPixelPositionToNorm(
          x,
          y,
          rect.width,
          rect.height,
          canvasSize.width,
          canvasSize.height,
        );
        return {
          ...prev,
          [id]: {
            ...prev[id],
            fillHalfScreen: id === 'freeLookPad' ? false : prev[id].fillHalfScreen,
            xNorm: clamped.xNorm,
            yNorm: clamped.yNorm,
          },
        };
      });
    },
    [canvasSize.width, canvasSize.height],
  );

  const handleInspectorOpacity = useCallback(
    (id: HudElementId, opacity: number) => {
      setDraftElements((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [id]: {
            ...prev[id],
            opacity: Math.max(0.25, Math.min(1, opacity)),
          },
        };
      });
    },
    [],
  );

  const handleInspectorKeyBind = useCallback(
    (id: HudElementId, keyBind: string) => {
      setDraftElements((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [id]: {
            ...prev[id],
            keyBind: keyBind.slice(0, 16),
          },
        };
      });
    },
    [],
  );

  const handleSwitchProfile = (profileId: string) => {
    setLayoutStore((prev) => {
      const next = switchProfile(prev, profileId);
      if (editMode) {
        const nextProf = getActiveProfile(next);
        setDraftElements(cloneElements(nextProf.elements));
      }
      return next;
    });
  };

  const handleDuplicateProfile = (sourceId: string, name?: string) => {
    setLayoutStore((prev) => {
      const { store } = duplicateProfile(prev, sourceId, name);
      if (editMode) {
        const nextProf = getActiveProfile(store);
        setDraftElements(cloneElements(nextProf.elements));
      }
      return store;
    });
  };

  const isConnected = connectionState.status === 'connected';
  const isConnecting =
    connectionState.status === 'connecting' ||
    connectionState.status === 'reconnecting';
  const isDisconnected = !isConnected && !demoMode;

  const isPortrait = viewport.width < 768 && viewport.height > viewport.width;
  const isShortLandscape = !isPortrait && viewport.height <= 480;
  const isMainLookBlocked = shouldBlockMainLookInput(
    { sniperLockEnabled, hardLockEnabled },
    movementState.wasd,
  );
  const anyLockActive = isAnyLockActive({ sniperLockEnabled, hardLockEnabled });

  const renderElementContent = (id: HudElementId) => {
    const rect = resolvedRects[id];
    if (id === 'leftJoystick') {
      return (
        <LeftJoystick
          size={rect.width}
          deadzone={preferences.deadzone}
          wasdMapping={preferences.wasdMapping}
          vibrationEnabled={preferences.vibrationEnabled}
          demoMode={demoMode}
          embedLabel
          onMove={handleMove}
          onSprintChange={handleSprintChange}
        />
      );
    }
    if (id === 'freeLookPad') {
      return (
        <FreeLookPad
          width={rect.width}
          height={rect.height}
          sensitivity={preferences.aimSensitivity}
          curveStrength={preferences.aimCurveStrength}
          adsMultiplier={preferences.adsSensitivityMultiplier}
          fireSensitivityReductionEnabled={
            preferences.fireSensitivityReductionEnabled
          }
          fireSensitivityMultiplier={preferences.fireSensitivityMultiplier}
          smoothing={preferences.aimSmoothing}
          deadzonePx={preferences.aimDeadzone}
          vibrationEnabled={preferences.vibrationEnabled}
          demoMode={demoMode}
          isAdsActive={activeButtons.aim}
          isFiring={activeButtons.fire}
          sniperLockEnabled={sniperLockEnabled}
          hardLockEnabled={hardLockEnabled}
          isMainLookBlocked={isMainLookBlocked}
          onAim={handleMainAim}
        />
      );
    }
    if (id === 'sniperLock') {
      return (
        <SniperLockCluster
          width={rect.width}
          height={rect.height}
          sniperLockEnabled={sniperLockEnabled}
          hardLockEnabled={hardLockEnabled}
          vibrationEnabled={preferences.vibrationEnabled}
          onToggleSniperLock={() => setSniperLockEnabled((v) => !v)}
          onToggleHardLock={() => setHardLockEnabled((v) => !v)}
        />
      );
    }
    const buttonKey: ButtonName =
      id === 'fireLeft' || id === 'fireRight' ? 'fire' : id;
    return (
      <SingleActionButton
        hudId={id}
        vibrationEnabled={preferences.vibrationEnabled}
        isPressedExternal={Boolean(activeButtons[buttonKey])}
        activationMode={
          id === 'aim'
            ? preferences.adsMode
            : id === 'crouch'
              ? 'toggle'
              : 'hold'
        }
        keyBind={displayedElements[id].keyBind}
        width={rect.width}
        height={rect.height}
        onActionPressChange={handleActionPressChange}
      />
    );
  };

  return (
    <div
      data-testid="airaim-cockpit"
      data-mode={isConnected ? 'connected' : demoMode ? 'demo' : 'disconnected'}
      data-editing={editMode ? 'true' : 'false'}
      data-locked={layoutStore.isLocked ? 'true' : 'false'}
      data-sniper-lock={sniperLockEnabled ? 'true' : 'false'}
      data-hard-lock={hardLockEnabled ? 'true' : 'false'}
      className="relative h-dvh w-screen overflow-hidden bg-[#050814] text-slate-100 flex flex-col justify-between select-none"
    >
      {/* Subtle tactical horizon vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.14),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(6,182,212,0.08),transparent_60%)]"
      />

      {/* Compact Top Utility Strip */}
      <header className="relative z-30 flex items-center justify-between gap-2 px-2.5 sm:px-5 h-11 sm:h-12 border-b border-sky-500/15 bg-[#070C1D]/90 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            AirAim
          </span>

          {/* Explicit status indicator */}
          <button
            type="button"
            data-testid="status-trigger"
            onClick={() => setIsConnectionOpen(true)}
            aria-label={
              isConnected
                ? 'Connected to Mac helper'
                : demoMode
                  ? 'Demo Mode active'
                  : isConnecting
                    ? 'Connecting to Mac helper'
                    : 'Disconnected'
            }
            className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap min-w-0 ${
              isConnected
                ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                : demoMode
                  ? 'bg-cyan-950/60 border-cyan-400/50 text-cyan-200'
                  : isConnecting
                    ? 'bg-amber-950/60 border-amber-500/45 text-amber-200'
                    : 'bg-rose-950/60 border-rose-500/45 text-rose-200'
            }`}
          >
            {isConnected ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : demoMode ? (
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden md:inline truncate">
              {isConnected
                ? `Connected${connectionState.latencyMs !== null ? ` · ${connectionState.latencyMs} ms` : ''}`
                : demoMode
                  ? 'Demo Mode'
                  : isConnecting
                    ? 'Connecting...'
                    : 'Disconnected'}
            </span>
            <span className="md:hidden truncate">
              {isConnected
                ? `${connectionState.latencyMs ?? '--'}ms`
                : demoMode
                  ? 'Demo'
                  : isConnecting
                    ? 'Link'
                    : 'Offline'}
            </span>
          </button>
        </div>

        {/* Right utility actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="demo-mode-toggle"
            aria-pressed={demoMode}
            onClick={toggleDemoMode}
            className={`min-h-[34px] px-2 sm:px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              demoMode
                ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                : 'bg-[#0D1630] text-cyan-200 border-cyan-500/35 hover:bg-[#132044]'
            }`}
          >
            {demoMode ? (
              <Square className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">
              {demoMode ? 'Stop Demo' : 'Demo Mode'}
            </span>
            <span className="lg:hidden">{demoMode ? 'Stop' : 'Demo'}</span>
          </button>

          {/* Edit Layout & Lock Layout controls */}
          {!editMode && (
            <>
              <button
                type="button"
                data-testid="edit-layout-btn"
                disabled={layoutStore.isLocked}
                onClick={enterEditMode}
                title={
                  layoutStore.isLocked
                    ? 'Unlock layout first to edit HUD'
                    : 'Customize HUD layout'
                }
                className="min-h-[34px] px-2 sm:px-2.5 py-1 rounded-lg border border-sky-500/35 bg-[#0D1630] hover:bg-[#132044] disabled:opacity-45 disabled:cursor-not-allowed text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden md:inline">EDIT LAYOUT</span>
                <span className="md:hidden">Edit</span>
              </button>

              <button
                type="button"
                data-testid="header-lock-btn"
                aria-pressed={layoutStore.isLocked}
                aria-label={
                  layoutStore.isLocked ? 'Unlock HUD layout' : 'Lock HUD layout'
                }
                title={
                  layoutStore.isLocked
                    ? 'Layout locked (tap to unlock)'
                    : 'Lock layout'
                }
                onClick={handleToggleLock}
                className={`min-h-[34px] min-w-[34px] px-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 transition-colors shrink-0 ${
                  layoutStore.isLocked
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'border-slate-700/80 bg-[#0B1226] hover:bg-slate-800 text-slate-300'
                }`}
              >
                {layoutStore.isLocked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                <span className="hidden xl:inline">
                  {layoutStore.isLocked ? 'LOCKED' : 'Lock'}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            data-testid="open-profiles-btn"
            aria-label="Open layout profiles"
            onClick={() => setIsProfilesOpen(true)}
            className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-slate-700/80 bg-[#0B1226] hover:bg-slate-800 text-slate-300 flex items-center justify-center gap-1 text-xs transition-colors shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{activeProfile.name}</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            data-testid="open-connection-btn"
            onClick={() => setIsConnectionOpen(true)}
            className="min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {isConnected ? 'Link' : 'Connect'}
          </button>

          <button
            type="button"
            data-testid="open-guide-btn"
            aria-label="Open Mac setup guide"
            onClick={() => setIsGuideOpen(true)}
            className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-slate-700/80 bg-[#0B1226] hover:bg-slate-800 text-slate-300 flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden xl:inline">Setup</span>
          </button>

          <button
            type="button"
            data-testid="open-settings-btn"
            aria-label="Open controller settings"
            onClick={() => setIsSettingsOpen(true)}
            className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-slate-700/80 bg-[#0B1226] hover:bg-slate-800 text-slate-300 flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden xl:inline">Settings</span>
          </button>

          <button
            type="button"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            onClick={toggleFullscreen}
            className="hidden sm:flex min-h-[34px] min-w-[34px] rounded-lg border border-slate-700/80 bg-[#0B1226] hover:bg-slate-800 text-slate-300 items-center justify-center transition-colors shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Edit Mode Floating Toolbar & Inspector */}
      {editMode && draftElements && (
        <HudEditorToolbar
          activeProfile={activeProfile}
          profiles={layoutStore.profiles}
          selectedId={selectedElementId}
          selectedElement={draftElements[selectedElementId]}
          selectedRect={resolvedRects[selectedElementId]}
          canvasSize={canvasSize}
          snapToGrid={layoutStore.snapToGrid}
          isLocked={layoutStore.isLocked}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
          onSelectElement={setSelectedElementId}
          onSwitchProfile={handleSwitchProfile}
          onOpenProfiles={() => setIsProfilesOpen(true)}
          onToggleSnap={() =>
            setLayoutStore((prev) => ({
              ...prev,
              snapToGrid: !prev.snapToGrid,
            }))
          }
          onToggleLock={handleToggleLock}
          onSave={handleSaveLayout}
          onCancel={handleCancelLayout}
          onResetDefault={handleResetLayout}
          onUpdatePositionPx={handleInspectorPositionPx}
          onUpdateSize={handleResizeMove}
          onUpdateOpacity={handleInspectorOpacity}
          onUpdateKeyBind={handleInspectorKeyBind}
        />
      )}

      {/* Main Controller Cockpit */}
      <main className="relative z-10 flex-1 flex flex-col px-2 sm:px-4 py-1.5 sm:py-2 overflow-hidden">
        {/* Compact Status / Orientation Alert Row */}
        {!editMode && (
          <div className="flex flex-col items-center gap-1 shrink-0 pb-1">
            {isPortrait && (
              <div className="w-full max-w-md rounded-xl bg-sky-950/60 border border-sky-400/35 px-3 py-1 text-xs text-sky-200 flex items-center justify-center gap-2">
                <Smartphone className="w-4 h-4 rotate-90 shrink-0 text-sky-300" />
                <span>
                  Rotate your phone to landscape for two-thumb claw FPS play.
                </span>
              </div>
            )}

            {isDisconnected && (
              <div
                data-testid="disconnected-banner"
                className={`w-full max-w-2xl rounded-xl bg-rose-950/45 border border-rose-500/40 px-3 ${
                  isShortLandscape ? 'py-1' : 'py-1.5'
                } flex items-center justify-between gap-2 text-xs`}
              >
                <div className="flex items-center gap-2 text-rose-200 min-w-0">
                  <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="truncate">
                    {connectionState.errorMessage
                      ? connectionState.errorMessage
                      : 'Not connected to a Mac helper. Input stays local until connected.'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsConnectionOpen(true)}
                    className="px-2.5 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 font-medium transition-colors whitespace-nowrap"
                  >
                    Connect Mac
                  </button>
                  <button
                    type="button"
                    onClick={toggleDemoMode}
                    className="px-2.5 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 font-medium transition-colors whitespace-nowrap"
                  >
                    Try Demo
                  </button>
                </div>
              </div>
            )}

            {demoMode && (
              <div
                data-testid="demo-mode-banner"
                className="w-full max-w-2xl rounded-xl bg-cyan-950/40 border border-cyan-400/40 px-3 py-1 flex items-center justify-between gap-2 text-xs text-cyan-100"
              >
                <span className="truncate">
                  Demo Mode active — 60Hz free-look & auto-sprint preview (no
                  Mac helper connected).
                </span>
                <button
                  type="button"
                  onClick={toggleDemoMode}
                  className="px-2 py-0.5 rounded bg-cyan-400/20 hover:bg-cyan-400/30 text-cyan-200 font-medium shrink-0"
                >
                  Exit
                </button>
              </div>
            )}
          </div>
        )}

        {/* Freeform Safe Controller Canvas */}
        <section
          ref={canvasRef}
          data-testid="hud-safe-canvas"
          aria-label="Virtual FPS controller surface"
          className={`relative flex-1 w-full overflow-hidden touch-surface rounded-2xl ${
            editMode ? 'border border-cyan-400/35 bg-[#060C1E]/60' : ''
          }`}
        >
          {/* Visual Editing Grid */}
          {editMode && (
            <div
              data-testid="hud-edit-grid"
              aria-hidden="true"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(56, 189, 248, 0.11) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.11) 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
              className="pointer-events-none absolute inset-0"
            />
          )}

          {/* Alignment Guides */}
          {editMode &&
            activeGuides.vertical.map((vx) => (
              <div
                key={`vg-${vx}`}
                aria-hidden="true"
                style={{ left: `${vx}px` }}
                className="pointer-events-none absolute inset-y-0 w-px bg-cyan-400/80 shadow-[0_0_8px_rgba(34,211,238,0.8)] z-20"
              />
            ))}
          {editMode &&
            activeGuides.horizontal.map((hy) => (
              <div
                key={`hg-${hy}`}
                aria-hidden="true"
                style={{ top: `${hy}px` }}
                className="pointer-events-none absolute inset-x-0 h-px bg-cyan-400/80 shadow-[0_0_8px_rgba(34,211,238,0.8)] z-20"
              />
            ))}

          {/* Center Tactical Telemetry Preview & ADS Active Indicator */}
          {!editMode && (
            <div className="pointer-events-none absolute inset-x-0 top-20 sm:top-2 flex flex-col items-center gap-1.5 px-3 z-20">
              <div className="w-full max-w-[250px] sm:max-w-[285px] rounded-2xl bg-[#091022]/80 border border-sky-500/20 px-3 py-1.5 backdrop-blur-sm">
                <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800/80 pb-1 mb-1">
                  <span className="font-display font-semibold tracking-wide text-slate-300 truncate">
                    {isConnected
                      ? 'LIVE STREAM'
                      : demoMode
                        ? 'DEMO PREVIEW'
                        : 'INPUT PREVIEW'}
                  </span>
                  <span className="font-mono-tabular text-cyan-300 shrink-0 ml-2">
                    {preferences.aimSensitivity.toFixed(1)}x · C
                    {preferences.aimCurveStrength.toFixed(1)} · S
                    {preferences.aimSmoothing}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="grid grid-cols-3 gap-0.5 text-[10px] font-mono-tabular font-bold">
                      <span />
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          movementState.wasd.w
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800/80 text-slate-500'
                        }`}
                      >
                        W
                      </span>
                      <span />
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          movementState.wasd.a
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800/80 text-slate-500'
                        }`}
                      >
                        A
                      </span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          movementState.wasd.s
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800/80 text-slate-500'
                        }`}
                      >
                        S
                      </span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          movementState.wasd.d
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800/80 text-slate-500'
                        }`}
                      >
                        D
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center text-[10px] sm:text-[11px] font-mono-tabular">
                    <span className="text-slate-400">
                      M{' '}
                      <span className="text-slate-100">
                        {movementState.x.toFixed(1)},{movementState.y.toFixed(1)}
                      </span>
                    </span>
                    <span className="text-slate-400">
                      A{' '}
                      <span className="text-cyan-300">
                        {aimState.dx},{aimState.dy}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-col justify-center items-end text-[10px] sm:text-[11px] font-mono-tabular">
                    <span className="text-slate-400">ACTIVE</span>
                    <span className="text-sky-300 truncate max-w-[82px]">
                      {(Object.keys(activeButtons) as ButtonName[])
                        .filter((k) => activeButtons[k])
                        .map((k) => k.toUpperCase())
                        .join(' ') || 'NONE'}
                    </span>
                  </div>
                </div>

                <div
                  data-testid="packet-preview"
                  className="mt-1 pt-1 border-t border-slate-800/80 text-[10px] font-mono-tabular text-slate-400 truncate"
                >
                  {lastPacket
                    ? JSON.stringify(lastPacket)
                    : '{"type":"idle","status":"ready"}'}
                </div>
              </div>

              {activeButtons.aim && (
                <div
                  data-testid="ads-active-indicator"
                  role="status"
                  aria-live="polite"
                  className="px-3 py-1 rounded-xl bg-cyan-400/95 border border-white/80 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.55)] flex items-center gap-1.5 text-[11px] font-display font-bold tracking-wider"
                >
                  <Crosshair className="w-3.5 h-3.5 shrink-0" />
                  <span>ADS ACTIVE</span>
                  <span className="font-mono-tabular text-[10px] font-semibold opacity-80">
                    · RMB HELD ({preferences.adsMode === 'toggle' ? 'TOGGLE' : 'HOLD'})
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Independently Positioned & Draggable/Resizable Controller Elements */}
          {HUD_ELEMENT_IDS.map((id) => (
            <HudElementWrapper
              key={id}
              element={displayedElements[id]}
              rect={resolvedRects[id]}
              editMode={editMode}
              isLocked={layoutStore.isLocked}
              isSelected={selectedElementId === id}
              onSelect={setSelectedElementId}
              onDragStart={setSelectedElementId}
              onDragMove={handleDragMove}
              onDragEnd={() => setActiveGuides({ vertical: [], horizontal: [] })}
              onResizeMove={handleResizeMove}
            >
              {renderElementContent(id)}
            </HudElementWrapper>
          ))}

          {/* Fine Adjust 10% Precision Panel (visible whenever Sniper Lock or Hard Lock is active) */}
          {anyLockActive && !editMode && (
            <FineAdjustPanel
              baseSensitivity={preferences.aimSensitivity}
              adsMultiplier={preferences.adsSensitivityMultiplier}
              isAdsActive={activeButtons.aim}
              hardLockEnabled={hardLockEnabled}
              vibrationEnabled={preferences.vibrationEnabled}
              onFineAim={handleFineAim}
            />
          )}
        </section>
      </main>

      {/* Modals */}
      <ConnectionPanel
        isOpen={isConnectionOpen}
        onClose={() => setIsConnectionOpen(false)}
        macIp={preferences.macIp}
        macPort={preferences.macPort}
        autoReconnect={preferences.autoReconnect}
        connectionState={connectionState}
        demoMode={demoMode}
        onIpChange={(macIp) => updatePreferences({ macIp })}
        onPortChange={(macPort) => updatePreferences({ macPort })}
        onAutoReconnectChange={(autoReconnect) =>
          updatePreferences({ autoReconnect })
        }
        onConnect={(url) => wsRef.current?.connect(url)}
        onDisconnect={() => wsRef.current?.disconnect()}
        onReconnect={() => wsRef.current?.reconnect()}
      />

      <ControllerSettings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onUpdate={updatePreferences}
        onReset={resetPreferences}
      />

      <LayoutProfilesModal
        isOpen={isProfilesOpen}
        onClose={() => setIsProfilesOpen(false)}
        profiles={layoutStore.profiles}
        activeProfileId={layoutStore.activeProfileId}
        onSwitch={handleSwitchProfile}
        onDuplicate={handleDuplicateProfile}
        onRename={(profileId, nextName) =>
          setLayoutStore((prev) => renameProfile(prev, profileId, nextName))
        }
        onDelete={(profileId) =>
          setLayoutStore((prev) => deleteProfile(prev, profileId))
        }
        onEnterEditMode={enterEditMode}
      />

      <SetupGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}
