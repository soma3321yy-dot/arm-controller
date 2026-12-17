import type {
  BuiltInPresetKey,
  HudElementId,
  HudElementLayout,
  LayoutProfile,
  LayoutStoreState,
} from '../types/controller';

export const LAYOUT_STORAGE_KEY = 'airaim.layouts.v1';

export const HUD_ELEMENT_IDS: HudElementId[] = [
  'leftJoystick',
  'rightJoystick',
  'fire',
  'aim',
  'jump',
  'reload',
  'crouch',
  'sprint',
];

export const HUD_ELEMENT_META: Record<
  HudElementId,
  { label: string; kind: 'joystick' | 'button' }
> = {
  leftJoystick: { label: 'Left Joystick', kind: 'joystick' },
  rightJoystick: { label: 'Right Joystick', kind: 'joystick' },
  fire: { label: 'FIRE', kind: 'button' },
  aim: { label: 'AIM', kind: 'button' },
  jump: { label: 'JUMP', kind: 'button' },
  reload: { label: 'RELOAD', kind: 'button' },
  crouch: { label: 'CROUCH', kind: 'button' },
  sprint: { label: 'SPRINT', kind: 'button' },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundTo(value: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

export function createDefaultElements(): Record<HudElementId, HudElementLayout> {
  return {
    leftJoystick: {
      id: 'leftJoystick',
      label: 'Left Joystick',
      kind: 'joystick',
      xNorm: 0.02,
      yNorm: 0.96,
      width: 136,
      height: 136,
      opacity: 0.95,
    },
    rightJoystick: {
      id: 'rightJoystick',
      label: 'Right Joystick',
      kind: 'joystick',
      xNorm: 0.72,
      yNorm: 0.96,
      width: 136,
      height: 136,
      opacity: 0.95,
    },
    fire: {
      id: 'fire',
      label: 'FIRE',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.5,
      width: 104,
      height: 58,
      opacity: 0.98,
    },
    aim: {
      id: 'aim',
      label: 'AIM',
      kind: 'button',
      xNorm: 0.85,
      yNorm: 0.5,
      width: 78,
      height: 54,
      opacity: 0.95,
    },
    jump: {
      id: 'jump',
      label: 'JUMP',
      kind: 'button',
      xNorm: 0.87,
      yNorm: 0.75,
      width: 82,
      height: 48,
      opacity: 0.92,
    },
    reload: {
      id: 'reload',
      label: 'RELOAD',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.75,
      width: 86,
      height: 48,
      opacity: 0.92,
    },
    crouch: {
      id: 'crouch',
      label: 'CROUCH',
      kind: 'button',
      xNorm: 0.87,
      yNorm: 0.98,
      width: 86,
      height: 48,
      opacity: 0.92,
    },
    sprint: {
      id: 'sprint',
      label: 'SPRINT',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.98,
      width: 86,
      height: 48,
      opacity: 0.92,
    },
  };
}

export function createCompactElements(): Record<HudElementId, HudElementLayout> {
  return {
    leftJoystick: {
      id: 'leftJoystick',
      label: 'Left Joystick',
      kind: 'joystick',
      xNorm: 0.01,
      yNorm: 0.98,
      width: 112,
      height: 112,
      opacity: 0.92,
    },
    rightJoystick: {
      id: 'rightJoystick',
      label: 'Right Joystick',
      kind: 'joystick',
      xNorm: 0.74,
      yNorm: 0.98,
      width: 112,
      height: 112,
      opacity: 0.92,
    },
    fire: {
      id: 'fire',
      label: 'FIRE',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.52,
      width: 88,
      height: 50,
      opacity: 0.96,
    },
    aim: {
      id: 'aim',
      label: 'AIM',
      kind: 'button',
      xNorm: 0.87,
      yNorm: 0.52,
      width: 68,
      height: 46,
      opacity: 0.92,
    },
    jump: {
      id: 'jump',
      label: 'JUMP',
      kind: 'button',
      xNorm: 0.88,
      yNorm: 0.76,
      width: 72,
      height: 44,
      opacity: 0.9,
    },
    reload: {
      id: 'reload',
      label: 'RELOAD',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.76,
      width: 74,
      height: 44,
      opacity: 0.9,
    },
    crouch: {
      id: 'crouch',
      label: 'CROUCH',
      kind: 'button',
      xNorm: 0.88,
      yNorm: 0.99,
      width: 74,
      height: 44,
      opacity: 0.9,
    },
    sprint: {
      id: 'sprint',
      label: 'SPRINT',
      kind: 'button',
      xNorm: 0.99,
      yNorm: 0.99,
      width: 74,
      height: 44,
      opacity: 0.9,
    },
  };
}

export function createPresetElements(
  presetKey: BuiltInPresetKey = 'default',
): Record<HudElementId, HudElementLayout> {
  if (presetKey === 'compact') {
    return createCompactElements();
  }
  return createDefaultElements();
}

export function cloneElements(
  elements: Record<HudElementId, HudElementLayout>,
): Record<HudElementId, HudElementLayout> {
  const copy = {} as Record<HudElementId, HudElementLayout>;
  for (const id of HUD_ELEMENT_IDS) {
    copy[id] = { ...elements[id] };
  }
  return copy;
}

export function createInitialLayoutStore(): LayoutStoreState {
  return {
    activeProfileId: 'default',
    isLocked: false,
    snapToGrid: true,
    profiles: [
      {
        id: 'default',
        name: 'Default Layout',
        builtIn: true,
        presetKey: 'default',
        elements: createDefaultElements(),
      },
      {
        id: 'compact',
        name: 'Compact Layout',
        builtIn: true,
        presetKey: 'compact',
        elements: createCompactElements(),
      },
      {
        id: 'custom',
        name: 'Custom Layout',
        builtIn: false,
        presetKey: 'custom',
        elements: createDefaultElements(),
      },
    ],
  };
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Resolves a normalized HUD element into pixel coordinates guaranteed to remain
 * inside [0, canvasW] x [0, canvasH]. Automatically scales down slightly only if
 * a viewport is smaller than the element itself.
 */
export function resolveElementPixelRect(
  el: HudElementLayout,
  canvasW: number,
  canvasH: number,
): PixelRect {
  const safeCanvasW = Math.max(120, canvasW);
  const safeCanvasH = Math.max(120, canvasH);

  let width = el.width;
  let height = el.height;

  // Ensure even very narrow portrait phones never clip an oversized joystick/button
  if (el.kind === 'joystick') {
    const maxDim = Math.min(safeCanvasW * 0.44, safeCanvasH * 0.56);
    if (width > maxDim) {
      const clampedDim = Math.max(88, Math.floor(maxDim));
      width = clampedDim;
      height = clampedDim;
    }
  } else {
    width = Math.min(width, Math.max(54, Math.floor(safeCanvasW * 0.45)));
    height = Math.min(height, Math.max(44, Math.floor(safeCanvasH * 0.4)));
  }

  const maxX = Math.max(0, safeCanvasW - width);
  const maxY = Math.max(0, safeCanvasH - height);

  return {
    x: Math.round(clamp(el.xNorm, 0, 1) * maxX),
    y: Math.round(clamp(el.yNorm, 0, 1) * maxY),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Clamps raw pixel top-left coordinates to the safe canvas bounds and returns
 * updated normalized coordinates.
 */
export function clampPixelPositionToNorm(
  pxX: number,
  pxY: number,
  width: number,
  height: number,
  canvasW: number,
  canvasH: number,
): { x: number; y: number; xNorm: number; yNorm: number } {
  const maxX = Math.max(0, canvasW - width);
  const maxY = Math.max(0, canvasH - height);

  const x = Math.round(clamp(pxX, 0, maxX));
  const y = Math.round(clamp(pxY, 0, maxY));

  return {
    x,
    y,
    xNorm: maxX > 0 ? roundTo(x / maxX, 4) : 0,
    yNorm: maxY > 0 ? roundTo(y / maxY, 4) : 0,
  };
}

export interface AlignmentGuides {
  vertical: number[];
  horizontal: number[];
}

export function computeSnappedPosition(
  activeId: HudElementId,
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  allRects: Record<HudElementId, PixelRect>,
  canvasW: number,
  canvasH: number,
  options: { snapToGrid: boolean; gridSize?: number; snapThreshold?: number } = {
    snapToGrid: true,
  },
): {
  x: number;
  y: number;
  xNorm: number;
  yNorm: number;
  guides: AlignmentGuides;
} {
  const gridSize = options.gridSize ?? 16;
  const threshold = options.snapThreshold ?? 7;

  let nextX = rawX;
  let nextY = rawY;
  const vertical: number[] = [];
  const horizontal: number[] = [];

  if (options.snapToGrid) {
    nextX = Math.round(nextX / gridSize) * gridSize;
    nextY = Math.round(nextY / gridSize) * gridSize;
  }

  // Canvas center alignment
  const canvasCenterX = canvasW / 2;
  const canvasCenterY = canvasH / 2;
  if (Math.abs(rawX + width / 2 - canvasCenterX) <= threshold) {
    nextX = canvasCenterX - width / 2;
    vertical.push(Math.round(canvasCenterX));
  }
  if (Math.abs(rawY + height / 2 - canvasCenterY) <= threshold) {
    nextY = canvasCenterY - height / 2;
    horizontal.push(Math.round(canvasCenterY));
  }

  // Sibling edges & centerlines
  for (const id of HUD_ELEMENT_IDS) {
    if (id === activeId) continue;
    const other = allRects[id];
    if (!other) continue;

    // Left edge, center, right edge
    if (Math.abs(rawX - other.x) <= threshold) {
      nextX = other.x;
      vertical.push(other.x);
    } else if (
      Math.abs(rawX + width / 2 - (other.x + other.width / 2)) <= threshold
    ) {
      nextX = other.x + other.width / 2 - width / 2;
      vertical.push(Math.round(other.x + other.width / 2));
    } else if (Math.abs(rawX + width - (other.x + other.width)) <= threshold) {
      nextX = other.x + other.width - width;
      vertical.push(other.x + other.width);
    }

    // Top edge, center, bottom edge
    if (Math.abs(rawY - other.y) <= threshold) {
      nextY = other.y;
      horizontal.push(other.y);
    } else if (
      Math.abs(rawY + height / 2 - (other.y + other.height / 2)) <= threshold
    ) {
      nextY = other.y + other.height / 2 - height / 2;
      horizontal.push(Math.round(other.y + other.height / 2));
    } else if (
      Math.abs(rawY + height - (other.y + other.height)) <= threshold
    ) {
      nextY = other.y + other.height - height;
      horizontal.push(other.y + other.height);
    }
  }

  const clamped = clampPixelPositionToNorm(
    nextX,
    nextY,
    width,
    height,
    canvasW,
    canvasH,
  );

  return {
    ...clamped,
    guides: {
      vertical: Array.from(new Set(vertical)),
      horizontal: Array.from(new Set(horizontal)),
    },
  };
}

export function resizeElementWithBounds(
  el: HudElementLayout,
  desiredWidth: number,
  desiredHeight: number,
  canvasW: number,
  canvasH: number,
): HudElementLayout {
  if (el.kind === 'joystick') {
    const maxDim = Math.max(96, Math.min(200, Math.floor(Math.min(canvasW, canvasH) * 0.65)));
    const nextSize = Math.round(clamp(desiredWidth, 92, maxDim));
    return {
      ...el,
      width: nextSize,
      height: nextSize,
    };
  }

  const maxW = Math.max(60, Math.min(220, Math.floor(canvasW * 0.45)));
  const maxH = Math.max(44, Math.min(160, Math.floor(canvasH * 0.4)));
  return {
    ...el,
    width: Math.round(clamp(desiredWidth, 56, maxW)),
    height: Math.round(clamp(desiredHeight, 44, maxH)),
  };
}

export function mirrorElementsHorizontally(
  elements: Record<HudElementId, HudElementLayout>,
): Record<HudElementId, HudElementLayout> {
  const mirrored = cloneElements(elements);
  for (const id of HUD_ELEMENT_IDS) {
    mirrored[id].xNorm = roundTo(1 - clamp(mirrored[id].xNorm, 0, 1), 4);
  }
  return mirrored;
}

export function getActiveProfile(store: LayoutStoreState): LayoutProfile {
  return (
    store.profiles.find((p) => p.id === store.activeProfileId) ??
    store.profiles[0]
  );
}

export function switchProfile(
  store: LayoutStoreState,
  profileId: string,
): LayoutStoreState {
  if (!store.profiles.some((p) => p.id === profileId)) {
    return store;
  }
  return {
    ...store,
    activeProfileId: profileId,
  };
}

export function saveProfileElements(
  store: LayoutStoreState,
  profileId: string,
  elements: Record<HudElementId, HudElementLayout>,
): LayoutStoreState {
  return {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === profileId ? { ...p, elements: cloneElements(elements) } : p,
    ),
  };
}

export function resetProfileToPreset(
  store: LayoutStoreState,
  profileId: string,
): LayoutStoreState {
  return {
    ...store,
    profiles: store.profiles.map((p) => {
      if (p.id !== profileId) return p;
      const preset = p.presetKey ?? 'default';
      return {
        ...p,
        elements: createPresetElements(preset),
      };
    }),
  };
}

export function duplicateProfile(
  store: LayoutStoreState,
  sourceId: string,
  customName?: string,
): { store: LayoutStoreState; createdId: string | null } {
  const source = store.profiles.find((p) => p.id === sourceId);
  if (!source) {
    return { store, createdId: null };
  }

  const baseName = (customName ?? `${source.name} Copy`).trim() || 'Custom Copy';
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const newProfile: LayoutProfile = {
    id,
    name: baseName.slice(0, 32),
    builtIn: false,
    presetKey: source.presetKey ?? 'custom',
    elements: cloneElements(source.elements),
  };

  return {
    createdId: id,
    store: {
      ...store,
      activeProfileId: id,
      profiles: [...store.profiles, newProfile],
    },
  };
}

export function renameProfile(
  store: LayoutStoreState,
  profileId: string,
  nextName: string,
): LayoutStoreState {
  const trimmed = nextName.trim().slice(0, 32);
  if (!trimmed) return store;

  return {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === profileId && !p.builtIn ? { ...p, name: trimmed } : p,
    ),
  };
}

export function deleteProfile(
  store: LayoutStoreState,
  profileId: string,
): LayoutStoreState {
  const target = store.profiles.find((p) => p.id === profileId);
  if (!target || target.builtIn) {
    return store;
  }

  const remaining = store.profiles.filter((p) => p.id !== profileId);
  if (remaining.length === 0) {
    return store;
  }

  const nextActiveId =
    store.activeProfileId === profileId ? remaining[0].id : store.activeProfileId;

  return {
    ...store,
    activeProfileId: nextActiveId,
    profiles: remaining,
  };
}

function sanitizeElement(
  id: HudElementId,
  raw: Partial<HudElementLayout> | undefined,
  fallback: HudElementLayout,
): HudElementLayout {
  if (!raw || typeof raw !== 'object') return { ...fallback };

  const kind = HUD_ELEMENT_META[id].kind;
  const width =
    typeof raw.width === 'number' && !Number.isNaN(raw.width)
      ? Math.round(clamp(raw.width, kind === 'joystick' ? 92 : 56, 220))
      : fallback.width;
  const height =
    kind === 'joystick'
      ? width
      : typeof raw.height === 'number' && !Number.isNaN(raw.height)
        ? Math.round(clamp(raw.height, 44, 160))
        : fallback.height;

  return {
    id,
    label: HUD_ELEMENT_META[id].label,
    kind,
    xNorm:
      typeof raw.xNorm === 'number' && !Number.isNaN(raw.xNorm)
        ? roundTo(clamp(raw.xNorm, 0, 1), 4)
        : fallback.xNorm,
    yNorm:
      typeof raw.yNorm === 'number' && !Number.isNaN(raw.yNorm)
        ? roundTo(clamp(raw.yNorm, 0, 1), 4)
        : fallback.yNorm,
    width,
    height,
    opacity:
      typeof raw.opacity === 'number' && !Number.isNaN(raw.opacity)
        ? roundTo(clamp(raw.opacity, 0.25, 1), 2)
        : fallback.opacity,
  };
}

export function sanitizeLayoutStore(
  raw: Partial<LayoutStoreState> | null | undefined,
): LayoutStoreState {
  const initial = createInitialLayoutStore();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.profiles)) {
    return initial;
  }

  const defaults = createDefaultElements();
  const sanitizedProfiles: LayoutProfile[] = [];

  for (const p of raw.profiles) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string') continue;
    const isBuiltIn = p.id === 'default' || p.id === 'compact';
    const presetKey: BuiltInPresetKey =
      p.id === 'compact' || p.presetKey === 'compact'
        ? 'compact'
        : p.id === 'custom' || p.presetKey === 'custom'
          ? 'custom'
          : 'default';
    const baseElements = createPresetElements(presetKey);
    const nextElements = {} as Record<HudElementId, HudElementLayout>;

    for (const id of HUD_ELEMENT_IDS) {
      nextElements[id] = sanitizeElement(
        id,
        p.elements?.[id],
        baseElements[id] ?? defaults[id],
      );
    }

    sanitizedProfiles.push({
      id: p.id,
      name:
        typeof p.name === 'string' && p.name.trim()
          ? p.name.trim().slice(0, 32)
          : 'Layout',
      builtIn: isBuiltIn,
      presetKey,
      elements: nextElements,
    });
  }

  // Ensure built-in profiles always exist
  for (const reqId of ['default', 'compact', 'custom'] as const) {
    if (!sanitizedProfiles.some((p) => p.id === reqId)) {
      const fallback = initial.profiles.find((p) => p.id === reqId)!;
      sanitizedProfiles.unshift(fallback);
    }
  }

  const activeProfileId = sanitizedProfiles.some(
    (p) => p.id === raw.activeProfileId,
  )
    ? (raw.activeProfileId as string)
    : 'default';

  return {
    activeProfileId,
    isLocked: typeof raw.isLocked === 'boolean' ? raw.isLocked : false,
    snapToGrid: typeof raw.snapToGrid === 'boolean' ? raw.snapToGrid : true,
    profiles: sanitizedProfiles,
  };
}

export function loadLayoutStore(
  storage: Pick<Storage, 'getItem'> | null | undefined =
    typeof window !== 'undefined' ? window.localStorage : null,
): LayoutStoreState {
  if (!storage) return createInitialLayoutStore();
  try {
    const raw = storage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return createInitialLayoutStore();
    return sanitizeLayoutStore(JSON.parse(raw) as Partial<LayoutStoreState>);
  } catch {
    return createInitialLayoutStore();
  }
}

export function saveLayoutStore(
  store: LayoutStoreState,
  storage: Pick<Storage, 'setItem'> | null | undefined =
    typeof window !== 'undefined' ? window.localStorage : null,
): void {
  if (!storage) return;
  try {
    storage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(sanitizeLayoutStore(store)));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
