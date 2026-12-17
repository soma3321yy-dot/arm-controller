import React, { useRef } from 'react';
import { Move, Scaling } from 'lucide-react';
import type { HudElementId, HudElementLayout } from '../types/controller';
import type { PixelRect } from '../utils/hudLayout';

interface HudElementWrapperProps {
  element: HudElementLayout;
  rect: PixelRect;
  editMode: boolean;
  isLocked: boolean;
  isSelected: boolean;
  onSelect: (id: HudElementId) => void;
  onDragStart: (id: HudElementId) => void;
  onDragMove: (id: HudElementId, rawX: number, rawY: number) => void;
  onDragEnd: () => void;
  onResizeMove: (id: HudElementId, nextWidth: number, nextHeight: number) => void;
  children: React.ReactNode;
}

export const HudElementWrapper: React.FC<HudElementWrapperProps> = ({
  element,
  rect,
  editMode,
  isLocked,
  isSelected,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onResizeMove,
  children,
}) => {
  const dragOriginRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startRectX: number;
    startRectY: number;
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  const canEdit = editMode && !isLocked;

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    // Ignore if initiated from resize handle
    if ((e.target as HTMLElement).dataset.resizeHandle === 'true') {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRectX: rect.x,
      startRectY: rect.y,
    };
    onSelect(element.id);
    onDragStart(element.id);
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canEdit || !dragOriginRef.current) return;
    if (dragOriginRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const dx = e.clientX - dragOriginRef.current.startClientX;
    const dy = e.clientY - dragOriginRef.current.startClientY;
    onDragMove(
      element.id,
      dragOriginRef.current.startRectX + dx,
      dragOriginRef.current.startRectY + dy,
    );
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current || dragOriginRef.current.pointerId !== e.pointerId) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragOriginRef.current = null;
    onDragEnd();
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeOriginRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
    };
    onSelect(element.id);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!canEdit || !resizeOriginRef.current) return;
    if (resizeOriginRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const dx = e.clientX - resizeOriginRef.current.startClientX;
    const dy = e.clientY - resizeOriginRef.current.startClientY;
    onResizeMove(
      element.id,
      resizeOriginRef.current.startWidth + dx,
      resizeOriginRef.current.startHeight + dy,
    );
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (
      !resizeOriginRef.current ||
      resizeOriginRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resizeOriginRef.current = null;
  };

  return (
    <div
      data-testid={`hud-item-${element.id}`}
      style={{
        transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        opacity: editMode ? Math.max(0.4, element.opacity) : element.opacity,
      }}
      onPointerDown={handleDragPointerDown}
      onPointerMove={handleDragPointerMove}
      onPointerUp={handleDragPointerUp}
      onPointerCancel={handleDragPointerUp}
      className={`absolute top-0 left-0 touch-surface ${
        canEdit
          ? 'cursor-grab active:cursor-grabbing z-30'
          : element.kind === 'lookpad'
            ? 'z-10'
            : 'z-20'
      }`}
    >
      {/* Inner controller widget: disabled during Edit Mode so drags move the element */}
      <div
        className={`w-full h-full flex items-center justify-center ${
          canEdit ? 'pointer-events-none' : ''
        }`}
      >
        {children}
      </div>

      {/* Edit Mode selection frame, label badge, and corner resize handle */}
      {canEdit && (
        <div
          className={`pointer-events-none absolute -inset-1 rounded-2xl border-2 transition-colors ${
            isSelected
              ? 'border-cyan-400 bg-cyan-400/10 shadow-[0_0_18px_rgba(34,211,238,0.28)]'
              : 'border-sky-400/45 border-dashed hover:border-sky-300'
          }`}
        >
          {/* Element tag & drag hint */}
          <div className="pointer-events-none absolute -top-5 left-0 flex items-center gap-1 rounded bg-[#0A132B]/95 border border-sky-400/40 px-1.5 py-0.5 text-[10px] font-mono-tabular text-cyan-200 whitespace-nowrap shadow">
            <Move className="w-2.5 h-2.5 text-cyan-400" />
            <span>{element.label}</span>
          </div>

          {/* Bottom-right corner resize handle */}
          <button
            type="button"
            data-resize-handle="true"
            data-testid={`resize-handle-${element.id}`}
            aria-label={`Resize ${element.label}`}
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handleResizePointerUp}
            onPointerCancel={handleResizePointerUp}
            className="pointer-events-auto absolute -bottom-2.5 -right-2.5 w-7 h-7 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 border-2 border-[#050814] flex items-center justify-center shadow-lg cursor-nwse-resize touch-surface"
          >
            <Scaling className="w-3.5 h-3.5 pointer-events-none" />
          </button>
        </div>
      )}
    </div>
  );
};
