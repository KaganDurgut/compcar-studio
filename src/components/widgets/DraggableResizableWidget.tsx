import React, { useRef, useState } from 'react';
import { Palette, X, GripHorizontal } from 'lucide-react';

interface DraggableResizableWidgetProps {
  title: string;
  styleLabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  opacity: number;
  zIndex: number;
  onMove: (x: number, y: number) => void;
  onResize: (width: number, height: number) => void;
  onCycleStyle: () => void;
  onOpacityChange: (opacity: number) => void;
  onClose: () => void;
  onFocus: () => void;
  extraToolbarControl?: React.ReactNode;
  children: React.ReactNode;
}

export const DraggableResizableWidget: React.FC<DraggableResizableWidgetProps> = ({
  title,
  styleLabel,
  x,
  y,
  width,
  height,
  minWidth,
  maxWidth,
  minHeight,
  maxHeight,
  opacity,
  zIndex,
  onMove,
  onResize,
  onCycleStyle,
  onOpacityChange,
  onClose,
  onFocus,
  extraToolbarControl,
  children,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('[data-resize-handle="true"]')
    ) {
      return;
    }

    e.preventDefault();
    onFocus();
    setIsDragging(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = x;
    const origY = y;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const maxX = Math.max(16, window.innerWidth - width - 12);
      const maxY = Math.max(16, window.innerHeight - height - 12);
      const nextX = Math.max(12, Math.min(maxX, Math.round(origX + dx)));
      const nextY = Math.max(12, Math.min(maxY, Math.round(origY + dy)));
      onMove(nextX, nextY);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onFocus();
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const origW = width;
    const origH = height;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const nextW = Math.max(minWidth, Math.min(maxWidth, Math.round(origW + dx)));
      const nextH = Math.max(minHeight, Math.min(maxHeight, Math.round(origH + dy)));
      onResize(nextW, nextH);
    };

    const handlePointerUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handleDragStart}
      className={`fixed pointer-events-auto group/widget select-none transition-shadow duration-200 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
        zIndex,
      }}
    >
      {/* Floating Hover Mini-Toolbar */}
      <div
        className={`absolute -top-9 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-2 py-1 rounded-xl bg-zinc-950/92 border border-zinc-700/80 shadow-2xl backdrop-blur-md whitespace-nowrap transition-all duration-200 ${
          isDragging || isResizing
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-1 pointer-events-none group-hover/widget:opacity-100 group-hover/widget:translate-y-0 group-hover/widget:pointer-events-auto'
        }`}
      >
        <span className="text-[10px] font-bold text-zinc-400 flex items-center gap-1 pr-1 border-r border-zinc-800">
          <GripHorizontal className="w-3 h-3 text-zinc-500" />
          {title}
        </span>

        {/* Style Switcher */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCycleStyle();
          }}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-zinc-800/90 hover:bg-zinc-700 text-[10px] font-medium text-cyan-300 transition-colors cursor-pointer"
          title="Stil Değiştir"
        >
          <Palette className="w-3 h-3" />
          <span>{styleLabel}</span>
        </button>

        {extraToolbarControl}

        {/* Opacity Slider */}
        <div
          className="flex items-center gap-1 px-1 border-l border-zinc-800"
          title={`Opaklık: %${Math.round(opacity * 100)}`}
        >
          <input
            type="range"
            min="35"
            max="100"
            step="5"
            value={Math.round(opacity * 100)}
            onChange={(e) => onOpacityChange(parseInt(e.target.value, 10) / 100)}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-12 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Close / Hide Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="p-0.5 rounded-md text-zinc-400 hover:text-white hover:bg-rose-600/80 transition-colors cursor-pointer"
          title="Widget'ı Gizle"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Widget Content Surface */}
      <div
        className={`w-full h-full relative rounded-xl transition-all duration-150 ${
          isDragging || isResizing
            ? 'ring-1 ring-cyan-400/60'
            : 'ring-1 ring-transparent group-hover/widget:ring-white/15'
        }`}
        style={{ opacity }}
      >
        {children}
      </div>

      {/* Bottom-Right Resize Handle */}
      <div
        data-resize-handle="true"
        onPointerDown={handleResizeStart}
        title="Boyutlandırmak için sürükleyin"
        className={`absolute -bottom-1 -right-1 w-5 h-5 z-40 cursor-se-resize flex items-end justify-end p-1 transition-opacity duration-200 ${
          isResizing ? 'opacity-100' : 'opacity-0 group-hover/widget:opacity-100'
        }`}
      >
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-cyan-400 drop-shadow">
          <path
            d="M 11 3 L 3 11 M 11 7 L 7 11"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
