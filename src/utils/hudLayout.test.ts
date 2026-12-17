import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPixelPositionToNorm,
  computeSnappedPosition,
  createDefaultElements,
  createInitialLayoutStore,
  deleteProfile,
  duplicateProfile,
  loadLayoutStore,
  mirrorElementsHorizontally,
  renameProfile,
  resetProfileToPreset,
  resolveElementPixelRect,
  resizeElementWithBounds,
  saveLayoutStore,
  saveProfileElements,
  switchProfile,
} from './hudLayout';
import type { HudElementId } from '../types/controller';

test('resolveElementPixelRect keeps every element inside safe boundaries on all screen sizes', () => {
  const defaults = createDefaultElements();
  const viewports = [
    { w: 640, h: 320 },
    { w: 844, h: 340 },
    { w: 360, h: 680 },
    { w: 1400, h: 820 },
  ];

  for (const vp of viewports) {
    for (const key of Object.keys(defaults) as HudElementId[]) {
      const rect = resolveElementPixelRect(defaults[key], vp.w, vp.h);
      assert.ok(rect.x >= 0, `${key} x >= 0 on ${vp.w}x${vp.h}`);
      assert.ok(rect.y >= 0, `${key} y >= 0 on ${vp.w}x${vp.h}`);
      assert.ok(
        rect.x + rect.width <= vp.w,
        `${key} right <= ${vp.w} (got ${rect.x + rect.width})`,
      );
      assert.ok(
        rect.y + rect.height <= vp.h,
        `${key} bottom <= ${vp.h} (got ${rect.y + rect.height})`,
      );
    }
  }
});

test('clampPixelPositionToNorm prevents dragging outside visible safe area', () => {
  const topLeft = clampPixelPositionToNorm(-40, -25, 100, 50, 800, 400);
  assert.equal(topLeft.x, 0);
  assert.equal(topLeft.y, 0);
  assert.equal(topLeft.xNorm, 0);
  assert.equal(topLeft.yNorm, 0);

  const bottomRight = clampPixelPositionToNorm(950, 600, 100, 50, 800, 400);
  assert.equal(bottomRight.x, 700);
  assert.equal(bottomRight.y, 350);
  assert.equal(bottomRight.xNorm, 1);
  assert.equal(bottomRight.yNorm, 1);
});

test('computeSnappedPosition aligns with canvas center and sibling edges', () => {
  const defaults = createDefaultElements();
  const rects = {} as Record<HudElementId, ReturnType<typeof resolveElementPixelRect>>;
  for (const id of Object.keys(defaults) as HudElementId[]) {
    rects[id] = resolveElementPixelRect(defaults[id], 800, 400);
  }

  // Dragging 'fire' near canvas horizontal center
  const centerSnap = computeSnappedPosition(
    'fire',
    349, // 349 + 52 = 401 (within 7px of 400)
    150,
    104,
    58,
    rects,
    800,
    400,
    { snapToGrid: false, snapThreshold: 7 },
  );
  assert.equal(centerSnap.x, 348); // 400 - 104/2
  assert.ok(centerSnap.guides.vertical.includes(400));

  // Aligning 'jump' top edge with 'reload' top edge
  const reloadTop = rects.reload.y;
  const siblingSnap = computeSnappedPosition(
    'jump',
    100,
    reloadTop + 4,
    82,
    48,
    rects,
    800,
    400,
    { snapToGrid: false, snapThreshold: 7 },
  );
  assert.equal(siblingSnap.y, reloadTop);
  assert.ok(siblingSnap.guides.horizontal.includes(reloadTop));
});

test('resizeElementWithBounds enforces joystick square ratio and button min height', () => {
  const defaults = createDefaultElements();
  const resizedStick = resizeElementWithBounds(
    defaults.leftJoystick,
    160,
    120,
    800,
    400,
  );
  assert.equal(resizedStick.width, 160);
  assert.equal(resizedStick.height, 160);

  const tinyBtn = resizeElementWithBounds(defaults.fire, 20, 10, 800, 400);
  assert.ok(tinyBtn.width >= 56);
  assert.ok(tinyBtn.height >= 44);
});

test('profile CRUD supports duplicate, rename, switch, save, reset, delete, and storage persistence', () => {
  let store = createInitialLayoutStore();
  assert.equal(store.profiles.length, 3); // default, compact, custom

  // Duplicate default into custom profile
  const dup = duplicateProfile(store, 'default', 'Claw Grip');
  assert.ok(dup.createdId);
  store = dup.store;
  assert.equal(store.activeProfileId, dup.createdId);
  assert.equal(store.profiles.length, 4);

  // Rename custom profile
  store = renameProfile(store, dup.createdId!, 'Tournament Claw');
  assert.equal(
    store.profiles.find((p) => p.id === dup.createdId)?.name,
    'Tournament Claw',
  );

  // Modify and save elements
  const edited = createDefaultElements();
  edited.fire.opacity = 0.65;
  store = saveProfileElements(store, dup.createdId!, edited);
  assert.equal(
    store.profiles.find((p) => p.id === dup.createdId)?.elements.fire.opacity,
    0.65,
  );

  // Built-in default cannot be deleted
  const afterBlockedDelete = deleteProfile(store, 'default');
  assert.equal(afterBlockedDelete.profiles.length, 4);

  // Reset restores preset values
  store = resetProfileToPreset(store, dup.createdId!);
  assert.equal(
    store.profiles.find((p) => p.id === dup.createdId)?.elements.fire.opacity,
    0.98,
  );

  // Switch & persist in storage
  store = switchProfile(store, 'compact');
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  saveLayoutStore(store, mockStorage);
  const reloaded = loadLayoutStore(mockStorage);
  assert.equal(reloaded.activeProfileId, 'compact');
  assert.equal(reloaded.profiles.length, 4);

  // Delete custom profile
  const afterDelete = deleteProfile(reloaded, dup.createdId!);
  assert.equal(afterDelete.profiles.length, 3);
});

test('mirrorElementsHorizontally flips normalized X positions for handedness', () => {
  const defaults = createDefaultElements();
  const mirrored = mirrorElementsHorizontally(defaults);
  assert.equal(mirrored.leftJoystick.xNorm, 0.98);
});
