import React, { useEffect, useState, useCallback } from 'react';
import { AudioTrack } from '../../types/audio';
import { AudioEngineState } from '../../audio/audioEngine';
import {
  ShowcaseWidgetsState,
  WidgetId,
  JewelCaseStyle,
  CdShelfStyle,
  VuMeterStyle,
  ClockStyle,
  CalendarStyle,
} from '../../types/widgets';
import { DraggableResizableWidget } from './DraggableResizableWidget';
import { SingleJewelCaseWidget } from './SingleJewelCaseWidget';
import { CdShelfWidget } from './CdShelfWidget';
import { VuMeterWidget } from './VuMeterWidget';
import { ClockWidget } from './ClockWidget';
import { CalendarWidget } from './CalendarWidget';
import {
  Disc3,
  Library,
  Activity,
  Clock as ClockIcon,
  Calendar as CalendarIcon,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

const WIDGETS_STORAGE_KEY = 'compcar_showcase_widgets_v1';

const JEWEL_STYLES: JewelCaseStyle[] = ['classic', 'smoked'];
const SHELF_STYLES: CdShelfStyle[] = ['wood', 'aluminum', 'glass'];
const VU_STYLES: VuMeterStyle[] = ['analog', 'led', 'spectrum'];
const CLOCK_STYLES: ClockStyle[] = ['digital', 'analog', 'retro'];
const CALENDAR_STYLES: CalendarStyle[] = ['grid', 'card'];

const STYLE_LABELS: Record<string, string> = {
  classic: 'Şeffaf',
  smoked: 'Füme',
  wood: 'Ahşap Raf',
  aluminum: 'Alüminyum',
  glass: 'Cam Raf',
  analog: 'Analog',
  led: 'LED Bar',
  spectrum: 'Spektrum',
  digital: 'OLED',
  retro: 'Amber Kokpit',
  grid: 'Aylık Izgara',
  card: 'Tarih Kartı',
};

function createDefaultWidgetsState(): ShowcaseWidgetsState {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

  return {
    jewelCase: {
      id: 'jewelCase',
      enabled: false,
      x: 36,
      y: 88,
      width: 215,
      height: 192,
      opacity: 1,
      style: 'classic',
      zIndex: 21,
    },
    cdShelf: {
      id: 'cdShelf',
      enabled: true,
      x: Math.max(24, Math.round(vw / 2 - 235)),
      y: Math.max(120, vh - 255),
      width: 470,
      height: 196,
      opacity: 1,
      style: 'wood',
      zIndex: 22,
    },
    vuMeter: {
      id: 'vuMeter',
      enabled: false,
      x: Math.max(24, vw - 336),
      y: Math.max(120, vh - 190),
      width: 300,
      height: 130,
      opacity: 0.95,
      style: 'analog',
      zIndex: 23,
    },
    clock: {
      id: 'clock',
      enabled: true,
      x: Math.max(24, vw - 246),
      y: 84,
      width: 210,
      height: 98,
      opacity: 0.95,
      style: 'retro',
      zIndex: 24,
      showSeconds: true,
    },
    calendar: {
      id: 'calendar',
      enabled: false,
      x: 36,
      y: Math.max(120, vh - 260),
      width: 228,
      height: 205,
      opacity: 0.95,
      style: 'grid',
      zIndex: 25,
    },
  };
}

function loadWidgetsState(): ShowcaseWidgetsState {
  const defaults = createDefaultWidgetsState();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = localStorage.getItem(WIDGETS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ShowcaseWidgetsState>;
    return {
      jewelCase: { ...defaults.jewelCase, ...(parsed.jewelCase || {}) },
      cdShelf: { ...defaults.cdShelf, ...(parsed.cdShelf || {}) },
      vuMeter: { ...defaults.vuMeter, ...(parsed.vuMeter || {}) },
      clock: { ...defaults.clock, ...(parsed.clock || {}) },
      calendar: { ...defaults.calendar, ...(parsed.calendar || {}) },
    };
  } catch {
    return defaults;
  }
}

interface ShowcaseWidgetLayerProps {
  isFullscreen: boolean;
  isDockForcedOpen: boolean;
  playlist: AudioTrack[];
  currentTrackIndex: number;
  audioState: AudioEngineState;
  onSelectTrackIndex: (index: number) => void;
}

export const ShowcaseWidgetLayer: React.FC<ShowcaseWidgetLayerProps> = ({
  isFullscreen,
  isDockForcedOpen,
  playlist,
  currentTrackIndex,
  audioState,
  onSelectTrackIndex,
}) => {
  const [widgets, setWidgets] = useState<ShowcaseWidgetsState>(loadWidgetsState);
  const [isBottomRevealed, setIsBottomRevealed] = useState(false);
  const [isDockHovered, setIsDockHovered] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(widgets));
    } catch {
      // Safe storage
    }
  }, [widgets]);

  // Reveal bottom Widgetlar panel when cursor approaches bottom edge in Fullscreen
  useEffect(() => {
    if (!isFullscreen) {
      setIsBottomRevealed(false);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const distFromBottom = window.innerHeight - e.clientY;
      if (distFromBottom <= 78) {
        setIsBottomRevealed(true);
      } else if (!isDockHovered && distFromBottom > 140) {
        setIsBottomRevealed(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isFullscreen, isDockHovered]);

  const bringToFront = useCallback((id: WidgetId) => {
    setWidgets((prev) => {
      const maxZ = Math.max(
        prev.jewelCase.zIndex,
        prev.cdShelf.zIndex,
        prev.vuMeter.zIndex,
        prev.clock.zIndex,
        prev.calendar.zIndex
      );
      if (prev[id].zIndex === maxZ) return prev;
      return {
        ...prev,
        [id]: { ...prev[id], zIndex: maxZ + 1 },
      };
    });
  }, []);

  const toggleWidget = useCallback((id: WidgetId) => {
    setWidgets((prev) => ({
      ...prev,
      [id]: { ...prev[id], enabled: !prev[id].enabled },
    }));
  }, []);

  const updateWidgetPosition = useCallback((id: WidgetId, x: number, y: number) => {
    setWidgets((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  }, []);

  const updateWidgetSize = useCallback((id: WidgetId, width: number, height: number) => {
    setWidgets((prev) => ({
      ...prev,
      [id]: { ...prev[id], width, height },
    }));
  }, []);

  const updateWidgetOpacity = useCallback((id: WidgetId, opacity: number) => {
    setWidgets((prev) => ({
      ...prev,
      [id]: { ...prev[id], opacity },
    }));
  }, []);

  const cycleWidgetStyle = useCallback((id: WidgetId) => {
    setWidgets((prev) => {
      if (id === 'jewelCase') {
        const idx = JEWEL_STYLES.indexOf(prev.jewelCase.style);
        const next = JEWEL_STYLES[(idx + 1) % JEWEL_STYLES.length];
        return { ...prev, jewelCase: { ...prev.jewelCase, style: next } };
      }
      if (id === 'cdShelf') {
        const idx = SHELF_STYLES.indexOf(prev.cdShelf.style);
        const next = SHELF_STYLES[(idx + 1) % SHELF_STYLES.length];
        return { ...prev, cdShelf: { ...prev.cdShelf, style: next } };
      }
      if (id === 'vuMeter') {
        const idx = VU_STYLES.indexOf(prev.vuMeter.style);
        const next = VU_STYLES[(idx + 1) % VU_STYLES.length];
        return { ...prev, vuMeter: { ...prev.vuMeter, style: next } };
      }
      if (id === 'clock') {
        const idx = CLOCK_STYLES.indexOf(prev.clock.style);
        const next = CLOCK_STYLES[(idx + 1) % CLOCK_STYLES.length];
        return { ...prev, clock: { ...prev.clock, style: next } };
      }
      const idx = CALENDAR_STYLES.indexOf(prev.calendar.style);
      const next = CALENDAR_STYLES[(idx + 1) % CALENDAR_STYLES.length];
      return { ...prev, calendar: { ...prev.calendar, style: next } };
    });
  }, []);

  const toggleClockSeconds = useCallback(() => {
    setWidgets((prev) => ({
      ...prev,
      clock: { ...prev.clock, showSeconds: !(prev.clock.showSeconds ?? true) },
    }));
  }, []);

  const resetLayout = useCallback(() => {
    const fresh = createDefaultWidgetsState();
    setWidgets((prev) => ({
      jewelCase: { ...fresh.jewelCase, enabled: prev.jewelCase.enabled },
      cdShelf: { ...fresh.cdShelf, enabled: prev.cdShelf.enabled },
      vuMeter: { ...fresh.vuMeter, enabled: prev.vuMeter.enabled },
      clock: { ...fresh.clock, enabled: prev.clock.enabled },
      calendar: { ...fresh.calendar, enabled: prev.calendar.enabled },
    }));
  }, []);

  // Only render in Fullscreen Showcase Mode
  if (!isFullscreen) return null;

  const showDock = isBottomRevealed || isDockHovered || isDockForcedOpen;

  const dockItems: Array<{
    id: WidgetId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'jewelCase', label: 'CD Kartonet', icon: <Disc3 className="w-3.5 h-3.5" /> },
    { id: 'cdShelf', label: "3'lü CD Rafı", icon: <Library className="w-3.5 h-3.5" /> },
    { id: 'vuMeter', label: 'VU Metre', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'clock', label: 'Saat', icon: <ClockIcon className="w-3.5 h-3.5" /> },
    { id: 'calendar', label: 'Takvim', icon: <CalendarIcon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
      {/* 1. SINGLE CD JEWEL CASE WIDGET */}
      {widgets.jewelCase.enabled && (
        <DraggableResizableWidget
          title="CD Kartonet"
          styleLabel={STYLE_LABELS[widgets.jewelCase.style] || widgets.jewelCase.style}
          x={widgets.jewelCase.x}
          y={widgets.jewelCase.y}
          width={widgets.jewelCase.width}
          height={widgets.jewelCase.height}
          minWidth={140}
          maxWidth={420}
          minHeight={124}
          maxHeight={380}
          opacity={widgets.jewelCase.opacity}
          zIndex={widgets.jewelCase.zIndex}
          onMove={(nx, ny) => updateWidgetPosition('jewelCase', nx, ny)}
          onResize={(nw, nh) => updateWidgetSize('jewelCase', nw, nh)}
          onCycleStyle={() => cycleWidgetStyle('jewelCase')}
          onOpacityChange={(op) => updateWidgetOpacity('jewelCase', op)}
          onClose={() => toggleWidget('jewelCase')}
          onFocus={() => bringToFront('jewelCase')}
        >
          <SingleJewelCaseWidget
            audioState={audioState}
            styleVariant={widgets.jewelCase.style}
          />
        </DraggableResizableWidget>
      )}

      {/* 2. 3-CD SHELF WIDGET */}
      {widgets.cdShelf.enabled && (
        <DraggableResizableWidget
          title="3'lü CD Rafı"
          styleLabel={STYLE_LABELS[widgets.cdShelf.style] || widgets.cdShelf.style}
          x={widgets.cdShelf.x}
          y={widgets.cdShelf.y}
          width={widgets.cdShelf.width}
          height={widgets.cdShelf.height}
          minWidth={300}
          maxWidth={780}
          minHeight={140}
          maxHeight={340}
          opacity={widgets.cdShelf.opacity}
          zIndex={widgets.cdShelf.zIndex}
          onMove={(nx, ny) => updateWidgetPosition('cdShelf', nx, ny)}
          onResize={(nw, nh) => updateWidgetSize('cdShelf', nw, nh)}
          onCycleStyle={() => cycleWidgetStyle('cdShelf')}
          onOpacityChange={(op) => updateWidgetOpacity('cdShelf', op)}
          onClose={() => toggleWidget('cdShelf')}
          onFocus={() => bringToFront('cdShelf')}
        >
          <CdShelfWidget
            playlist={playlist}
            currentTrackIndex={currentTrackIndex}
            audioState={audioState}
            styleVariant={widgets.cdShelf.style}
            onSelectTrackIndex={onSelectTrackIndex}
          />
        </DraggableResizableWidget>
      )}

      {/* 3. VU METER WIDGET */}
      {widgets.vuMeter.enabled && (
        <DraggableResizableWidget
          title="VU Metre"
          styleLabel={STYLE_LABELS[widgets.vuMeter.style] || widgets.vuMeter.style}
          x={widgets.vuMeter.x}
          y={widgets.vuMeter.y}
          width={widgets.vuMeter.width}
          height={widgets.vuMeter.height}
          minWidth={200}
          maxWidth={560}
          minHeight={96}
          maxHeight={260}
          opacity={widgets.vuMeter.opacity}
          zIndex={widgets.vuMeter.zIndex}
          onMove={(nx, ny) => updateWidgetPosition('vuMeter', nx, ny)}
          onResize={(nw, nh) => updateWidgetSize('vuMeter', nw, nh)}
          onCycleStyle={() => cycleWidgetStyle('vuMeter')}
          onOpacityChange={(op) => updateWidgetOpacity('vuMeter', op)}
          onClose={() => toggleWidget('vuMeter')}
          onFocus={() => bringToFront('vuMeter')}
        >
          <VuMeterWidget audioState={audioState} styleVariant={widgets.vuMeter.style} />
        </DraggableResizableWidget>
      )}

      {/* 4. CLOCK WIDGET */}
      {widgets.clock.enabled && (
        <DraggableResizableWidget
          title="Saat"
          styleLabel={STYLE_LABELS[widgets.clock.style] || widgets.clock.style}
          x={widgets.clock.x}
          y={widgets.clock.y}
          width={widgets.clock.width}
          height={widgets.clock.height}
          minWidth={130}
          maxWidth={360}
          minHeight={82}
          maxHeight={320}
          opacity={widgets.clock.opacity}
          zIndex={widgets.clock.zIndex}
          onMove={(nx, ny) => updateWidgetPosition('clock', nx, ny)}
          onResize={(nw, nh) => updateWidgetSize('clock', nw, nh)}
          onCycleStyle={() => cycleWidgetStyle('clock')}
          onOpacityChange={(op) => updateWidgetOpacity('clock', op)}
          onClose={() => toggleWidget('clock')}
          onFocus={() => bringToFront('clock')}
          extraToolbarControl={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleClockSeconds();
              }}
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                widgets.clock.showSeconds ?? true
                  ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Saniye Göster / Gizle"
            >
              Sn
            </button>
          }
        >
          <ClockWidget
            styleVariant={widgets.clock.style}
            showSeconds={widgets.clock.showSeconds ?? true}
          />
        </DraggableResizableWidget>
      )}

      {/* 5. CALENDAR WIDGET */}
      {widgets.calendar.enabled && (
        <DraggableResizableWidget
          title="Takvim"
          styleLabel={STYLE_LABELS[widgets.calendar.style] || widgets.calendar.style}
          x={widgets.calendar.x}
          y={widgets.calendar.y}
          width={widgets.calendar.width}
          height={widgets.calendar.height}
          minWidth={155}
          maxWidth={360}
          minHeight={135}
          maxHeight={320}
          opacity={widgets.calendar.opacity}
          zIndex={widgets.calendar.zIndex}
          onMove={(nx, ny) => updateWidgetPosition('calendar', nx, ny)}
          onResize={(nw, nh) => updateWidgetSize('calendar', nw, nh)}
          onCycleStyle={() => cycleWidgetStyle('calendar')}
          onOpacityChange={(op) => updateWidgetOpacity('calendar', op)}
          onClose={() => toggleWidget('calendar')}
          onFocus={() => bringToFront('calendar')}
        >
          <CalendarWidget styleVariant={widgets.calendar.style} />
        </DraggableResizableWidget>
      )}

      {/* ========================================================= */}
      {/* FLOATING FULLSCREEN WIDGETS MANAGER DOCK (BOTTOM EDGE)    */}
      {/* ========================================================= */}
      <div
        onMouseEnter={() => setIsDockHovered(true)}
        onMouseLeave={() => setIsDockHovered(false)}
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
          showDock
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-8 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-zinc-950/90 border border-zinc-700/80 shadow-[0_20px_50px_rgba(0,0,0,0.92)] backdrop-blur-xl">
          <div className="flex items-center gap-1.5 pr-2 mr-1 border-r border-zinc-800 text-[11px] font-bold text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Widgetlar</span>
          </div>

          {dockItems.map((item) => {
            const active = widgets[item.id].enabled;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleWidget(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                    : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                }`}
              >
                <span className={active ? 'text-cyan-300' : 'text-zinc-500'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={resetLayout}
            className="ml-1 p-1.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors cursor-pointer"
            title="Widget Pozisyon ve Boyutlarını Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
