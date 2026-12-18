import React, { useEffect, useRef, useState } from 'react';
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

const HOVER_HIDE_DELAY_MS = 260;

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
  const [isHovered, setIsHovered] = useState(false);
  const [isToolbarInteracting, setIsToolbarInteracting] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHideTimer();
  }, []);

  const handleMouseEnter = () => {
    clearHideTimer();
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setIsHovered(false);
      hideTimerRef.current = null;
    }, HOVER_HIDE_DELAY_MS);
  };

  const handleToolbarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    clearHideTimer();
    onFocus();
    setIsToolbarInteracting(true);

    const endInteraction = () => {
      setIsToolbarInteracting(false);
      window.removeEventListener('pointerup', endInteraction);
      window.removeEventListener('pointercancel', endInteraction);
    };

    window.addEventListener('pointerup', endInteraction);
    window.addEventListener('pointercancel', endInteraction);
  };

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('[data-widget-toolbar="true"]') ||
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

  const isToolbarVisible = isHovered || isDragging || isResizing || isToolbarInteracting;

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerDown={handleDragStart}
      className={`fixed pointer-events-auto group/widget select-none transition-shadow duration-200 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
        zIndex: isToolbarVisible ? zIndex + 10 : zIndex,
      }}
    >
      {/* Floating Hover Mini-Toolbar with Invisible Hover Bridge (pb-2.5) */}
      <div
        data-widget-toolbar="true"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onPointerDown={handleToolbarPointerDown}
        className={`absolute bottom-full left-1/2 -translate-x-1/2 pb-2.5 z-50 transition-all duration-200 ${
          isToolbarVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-1 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950/95 border border-zinc-700/85 shadow-2xl backdrop-blur-md whitespace-nowrap cursor-default">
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
            className="flex items-center gap-1.5 px-1.5 border-l border-zinc-800"
            title={`Opaklık: %${Math.round(opacity * 100)}`}
          >
            <input
              type="range"
              min="35"
              max="100"
              step="5"
              value={Math.round(opacity * 100)}
              onChange={(e) => onOpacityChange(parseInt(e.target.value, 10) / 100)}
              className="w-14 h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <span className="text-[9px] font-mono text-zinc-400 w-7 text-right">
              %{Math.round(opacity * 100)}
            </span>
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
      </div>

      {/* Widget Content Surface */}
      <div
        className={`w-full h-full relative rounded-xl transition-all duration-150 ${
          isDragging || isResizing
            ? 'ring-1 ring-cyan-400/60'
            : isToolbarVisible
              ? 'ring-1 ring-white/15'
              : 'ring-1 ring-transparent'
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
        className={`absolute -bottom-1 -right-1 w-5 h-5 z-50 cursor-se-resize flex items-end justify-end p-1 transition-opacity duration-200 ${
          isResizing || isToolbarVisible ? 'opacity-100' : 'opacity-0'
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
