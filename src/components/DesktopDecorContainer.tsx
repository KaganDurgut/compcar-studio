import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DeckId, AudioTrack } from '../types/audio';
import { AudioEngineState } from '../audio/audioEngine';
import { SUPPORTED_DECKS } from '../data/constants';
import {
  saveCustomWallpaper,
  loadCustomWallpaper,
  clearCustomWallpaper,
} from '../utils/wallpaperStorage';
import { ShowcaseWidgetLayer } from './widgets/ShowcaseWidgetLayer';
import {
  Sliders,
  Music,
  Maximize,
  Minimize,
  Info,
  LayoutGrid,
  Minus,
  X,
  Image as ImageIcon,
  Sun,
  Upload,
  Trash2,
  Check,
  ZoomIn,
  RotateCcw,
  Sparkles,
  GripHorizontal,
} from 'lucide-react';

export type BackgroundThemeId = 'oled' | 'ambient' | 'carbon' | 'wood' | 'rainy' | 'custom';

const BG_THEME_KEY = 'compcar_bg_theme';
const BG_BRIGHTNESS_KEY = 'compcar_bg_brightness';
const DECK_SCALES_KEY = 'compcar_deck_scales_v1';

const MIN_DECK_SCALE = 65;
const MAX_DECK_SCALE = 115;

function loadDeckScales(): Partial<Record<DeckId, number>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(DECK_SCALES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const sanitized: Partial<Record<DeckId, number>> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const num = Number(v);
      if (Number.isFinite(num)) {
        sanitized[k as DeckId] = Math.max(MIN_DECK_SCALE, Math.min(MAX_DECK_SCALE, Math.round(num)));
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

const BUILTIN_THEMES: Array<{
  id: Exclude<BackgroundThemeId, 'custom'>;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'oled',
    name: 'Saf OLED Siyah',
    desc: 'Derin sıfır yansıma (#050507)',
    swatch: '#050507',
  },
  {
    id: 'ambient',
    name: 'Gece Kokpit & Ambient',
    desc: 'Aktif teyp rengine duyarlı parıltı',
    swatch: 'radial-gradient(circle at 50% 35%, rgba(56,189,248,0.65), #07090e 75%)',
  },
  {
    id: 'carbon',
    name: 'Fırçalanmış Karbon Stüdyo',
    desc: 'Mikro dokulu koyu karbon yüzey',
    swatch: 'repeating-linear-gradient(45deg, #1b1d22 0px, #1b1d22 3px, #0e1013 3px, #0e1013 6px)',
  },
  {
    id: 'wood',
    name: 'Klasik Ahşap / Deri Konsol',
    desc: 'Sıcak koyu ceviz ve deri atmosferi',
    swatch: 'linear-gradient(135deg, #3b2314 0%, #1c100a 55%, #0c0705 100%)',
  },
  {
    id: 'rainy',
    name: 'Yağmurlu Gece / Şehir Işıkları',
    desc: 'Bokeh gece ışıkları ve cam dokusu',
    swatch:
      'radial-gradient(circle at 25% 30%, rgba(251,146,60,0.65), transparent 45%), radial-gradient(circle at 75% 65%, rgba(56,189,248,0.6), transparent 50%), #070b14',
  },
];

interface WebPlayerContainerProps {
  currentDeck: DeckId;
  onDeckChange: (deck: DeckId) => void;
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onOpenAbout: () => void;
  onOpenGallery?: () => void;
  playlist: AudioTrack[];
  currentTrackIndex: number;
  audioState: AudioEngineState;
  onSelectTrackIndex: (index: number) => void;
  children: React.ReactNode;
}

export const DesktopDecorContainer: React.FC<WebPlayerContainerProps> = ({
  currentDeck,
  onDeckChange,
  onOpenEqualizer,
  onOpenLoader,
  onOpenAbout,
  onOpenGallery,
  playlist,
  currentTrackIndex,
  audioState,
  onSelectTrackIndex,
  children,
}) => {
  const isElectron = Boolean(typeof window !== 'undefined' && window.electronAPI?.isElectron);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isHeaderRevealed, setIsHeaderRevealed] = useState(false);
  const [isWidgetDockPinned, setIsWidgetDockPinned] = useState(false);

  // Per-deck scale state (65% - 115%, persisted per DeckId)
  const [deckScales, setDeckScales] = useState<Partial<Record<DeckId, number>>>(loadDeckScales);
  const currentDeckScale = deckScales[currentDeck] ?? 100;

  const setCurrentDeckScale = useCallback(
    (nextScale: number) => {
      const clamped = Math.max(MIN_DECK_SCALE, Math.min(MAX_DECK_SCALE, Math.round(nextScale)));
      setDeckScales((prev) => ({ ...prev, [currentDeck]: clamped }));
    },
    [currentDeck]
  );

  // Persist per-deck scales to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DECK_SCALES_KEY, JSON.stringify(deckScales));
    } catch {
      // Safe storage
    }
  }, [deckScales]);

  // Background customization state (persisted)
  const [bgTheme, setBgTheme] = useState<BackgroundThemeId>(() => {
    if (typeof window === 'undefined') return 'ambient';
    const saved = localStorage.getItem(BG_THEME_KEY) as BackgroundThemeId | null;
    return saved || 'ambient';
  });

  const [bgBrightness, setBgBrightness] = useState<number>(() => {
    if (typeof window === 'undefined') return 80;
    const saved = parseInt(localStorage.getItem(BG_BRIGHTNESS_KEY) || '80', 10);
    return Number.isFinite(saved) ? Math.max(10, Math.min(100, saved)) : 80;
  });

  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);
  const [isBgPopoverOpen, setIsBgPopoverOpen] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);

  // Load persisted custom wallpaper from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadCustomWallpaper().then((url) => {
      if (!active) return;
      if (url) {
        setCustomWallpaperUrl(url);
      } else if (bgTheme === 'custom') {
        setBgTheme('ambient');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist theme & brightness to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(BG_THEME_KEY, bgTheme);
      localStorage.setItem(BG_BRIGHTNESS_KEY, String(bgBrightness));
    } catch {
      // Safe storage
    }
  }, [bgTheme, bgBrightness]);

  // Close background popover when clicking outside
  useEffect(() => {
    if (!isBgPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsBgPopoverOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isBgPopoverOpen]);

  // Unified Fullscreen toggle (Electron native or Web Fullscreen API)
  const setFullscreenMode = useCallback(
    (target: boolean) => {
      if (isElectron) {
        window.electronAPI?.setFullScreen(target);
        setIsFullscreen(target);
      } else {
        if (target && !document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (!target && document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    },
    [isElectron]
  );

  const toggleFullscreen = useCallback(() => {
    setFullscreenMode(!isFullscreen);
  }, [isFullscreen, setFullscreenMode]);

  // Sync fullscreen state from Electron main process or browser fullscreenchange event
  useEffect(() => {
    if (isElectron) {
      window.electronAPI?.isFullScreen().then((full) => setIsFullscreen(Boolean(full)));
      const unsub = window.electronAPI?.onFullScreenChange((full) => {
        setIsFullscreen(full);
        if (!full) {
          setIsHeaderRevealed(false);
          setIsWidgetDockPinned(false);
        }
      });
      return () => {
        if (unsub) unsub();
      };
    }

    const handleWebFsChange = () => {
      const full = Boolean(document.fullscreenElement);
      setIsFullscreen(full);
      if (!full) {
        setIsHeaderRevealed(false);
        setIsWidgetDockPinned(false);
      }
    };
    document.addEventListener('fullscreenchange', handleWebFsChange);
    return () => document.removeEventListener('fullscreenchange', handleWebFsChange);
  }, [isElectron]);

  // F11 toggles Fullscreen; ESC closes popover first, otherwise exits Fullscreen immediately
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (isBgPopoverOpen) {
          setIsBgPopoverOpen(false);
        } else if (isFullscreen) {
          e.preventDefault();
          setFullscreenMode(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen, isBgPopoverOpen, toggleFullscreen, setFullscreenMode]);

  // Reveal top header smoothly when mouse approaches the top edge during Fullscreen
  useEffect(() => {
    if (!isFullscreen) {
      setIsHeaderRevealed(false);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (e.clientY <= 72) {
        setIsHeaderRevealed(true);
      } else if (!isBgPopoverOpen && e.clientY > 120) {
        setIsHeaderRevealed(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isFullscreen, isBgPopoverOpen]);

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setCustomWallpaperUrl(reader.result);
        setBgTheme('custom');
        await saveCustomWallpaper(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearWallpaper = async () => {
    await clearCustomWallpaper();
    setCustomWallpaperUrl(null);
    if (bgTheme === 'custom') {
      setBgTheme('ambient');
    }
  };

  const activeDeckColor = SUPPORTED_DECKS[currentDeck]?.primaryColor || '#38bdf8';
  const showHeader = !isFullscreen || isHeaderRevealed || isBgPopoverOpen;

  // Compute dedicated background layer style (brightness slider affects ONLY this layer)
  const renderBackgroundLayer = () => {
    const brightnessFactor = bgBrightness / 100;

    if (bgTheme === 'custom' && customWallpaperUrl) {
      return (
        <div
          className="fixed inset-0 z-0 bg-cover bg-center transition-all duration-300 pointer-events-none"
          style={{
            backgroundImage: `url("${customWallpaperUrl}")`,
            filter: `brightness(${brightnessFactor})`,
          }}
        />
      );
    }

    if (bgTheme === 'oled') {
      return (
        <div
          className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-300"
          style={{
            backgroundColor: '#050507',
            opacity: 1,
          }}
        />
      );
    }

    if (bgTheme === 'ambient') {
      return (
        <div
          className="fixed inset-0 z-0 pointer-events-none transition-all duration-500"
          style={{
            backgroundColor: '#050608',
            backgroundImage: `radial-gradient(ellipse 68% 58% at 50% 48%, ${activeDeckColor}38 0%, ${activeDeckColor}12 42%, #050608 82%)`,
            filter: `brightness(${0.35 + brightnessFactor * 0.95})`,
          }}
        />
      );
    }

    if (bgTheme === 'carbon') {
      return (
        <div
          className="fixed inset-0 z-0 pointer-events-none transition-all duration-300"
          style={{
            backgroundColor: '#0b0c0f',
            backgroundImage: `
              radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.75) 75%),
              repeating-linear-gradient(45deg, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 2px, transparent 2px, transparent 6px),
              repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px)
            `,
            filter: `brightness(${0.25 + brightnessFactor * 1.15})`,
          }}
        />
      );
    }

    if (bgTheme === 'wood') {
      return (
        <div
          className="fixed inset-0 z-0 pointer-events-none transition-all duration-300"
          style={{
            backgroundColor: '#120a06',
            backgroundImage: `
              radial-gradient(ellipse at 50% 40%, rgba(168,94,42,0.28) 0%, rgba(24,13,8,0.92) 72%),
              repeating-linear-gradient(92deg, rgba(120,62,28,0.14) 0px, rgba(60,30,14,0.08) 8px, rgba(20,10,5,0.18) 18px)
            `,
            filter: `brightness(${0.25 + brightnessFactor * 1.15})`,
          }}
        />
      );
    }

    // 'rainy' — Rainy Night Windshield / City Bokeh Lights
    return (
      <div
        className="fixed inset-0 z-0 pointer-events-none transition-all duration-500 overflow-hidden"
        style={{
          backgroundColor: '#050811',
          backgroundImage: `
            radial-gradient(circle 180px at 18% 28%, rgba(251,146,60,0.34), transparent 70%),
            radial-gradient(circle 220px at 82% 24%, rgba(56,189,248,0.30), transparent 70%),
            radial-gradient(circle 160px at 74% 76%, rgba(244,63,94,0.26), transparent 70%),
            radial-gradient(circle 200px at 26% 78%, rgba(250,204,21,0.20), transparent 70%),
            repeating-linear-gradient(108deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 26px),
            linear-gradient(180deg, #060b17 0%, #090d1a 55%, #04060c 100%)
          `,
          filter: `brightness(${0.25 + brightnessFactor * 1.15})`,
        }}
      />
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between p-4 sm:p-6 bg-[#050507] select-none text-zinc-200 relative overflow-hidden">
      {/* Dedicated Decorative Background Layer (Isolated from Head Unit Brightness) */}
      {renderBackgroundLayer()}

      {/* Subtle Vignette Depth Overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.55)_100%)]" />

      {/* Hidden Custom Wallpaper Input */}
      <input
        ref={wallpaperInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleWallpaperUpload}
      />

      {/* ========================================================= */}
      {/* TOP BAR: DECK SELECTOR, BACKGROUND PICKER & WINDOW TOOLS  */}
      {/* Auto-hides in Fullscreen; glides down when cursor nears top */}
      {/* ========================================================= */}
      <header
        onMouseEnter={() => isFullscreen && setIsHeaderRevealed(true)}
        className={`relative z-30 w-full max-w-5xl flex items-center justify-between px-4 py-2.5 rounded-2xl bg-zinc-900/85 border border-zinc-800/90 shadow-2xl backdrop-blur-md transition-all duration-300 ${
          isElectron && !isFullscreen ? 'electron-drag' : ''
        } ${
          showHeader
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-6 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]"
            style={{ backgroundColor: activeDeckColor, color: activeDeckColor }}
          />
          <span className="font-bold tracking-wider text-xs uppercase text-zinc-200">
            CompCar Studio
          </span>
          {audioState.source === 'radio' && audioState.radioStatus !== 'idle' && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1.5 ${
                audioState.radioStatus === 'live'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : audioState.radioStatus === 'connecting'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              }`}
              title={
                audioState.radioUsingFallback
                  ? 'Yedek yayın akışı aktif'
                  : audioState.radioError || 'Canlı FM Akışı'
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  audioState.radioStatus === 'live'
                    ? 'bg-emerald-400'
                    : audioState.radioStatus === 'connecting'
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
                }`}
              />
              <span>
                {audioState.radioStatus === 'live'
                  ? audioState.radioUsingFallback
                    ? 'CANLI (Yedek)'
                    : 'CANLI'
                  : audioState.radioStatus === 'connecting'
                  ? 'Bağlanıyor...'
                  : 'Yayın Hatası'}
              </span>
            </span>
          )}
          {audioState.source === 'bt' && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1.5 ${
                audioState.btConnected
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  : 'bg-zinc-800/90 text-zinc-400 border-zinc-700'
              }`}
              title={audioState.btStatusMessage || 'Bluetooth Audio'}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  audioState.btConnected ? 'bg-sky-400' : 'bg-zinc-500'
                }`}
              />
              <span>
                {audioState.btConnected
                  ? audioState.btProvider === 'spotify'
                    ? 'SPOTIFY'
                    : audioState.btProvider === 'ytmusic'
                    ? 'YT MUSIC'
                    : 'BT AUDIO'
                  : 'BT BEKLENİYOR'}
              </span>
            </span>
          )}
        </div>

        {/* Deck Selector & Gallery */}
        <div className="flex items-center gap-2 electron-no-drag">
          <select
            value={currentDeck}
            onChange={(e) => onDeckChange(e.target.value as DeckId)}
            className="bg-zinc-800 text-xs text-zinc-100 border border-zinc-700 rounded-xl px-3 py-1.5 outline-none font-medium cursor-pointer hover:border-zinc-500 transition-colors"
          >
            <option value="pioneer">Pioneer DEH-P88RS</option>
            <option value="clio3">Renault Clio 3</option>
            <option value="clio4">Renault Clio 4 MediaNav</option>
            <option value="vwpolo">Volkswagen Polo RCD</option>
            <option value="fiategea">Fiat Egea Uconnect</option>
            <option value="bmwbusiness">BMW Business CD</option>
            <option value="mercedes10">Mercedes Becker Audio 10</option>
            <option value="ford6000">Ford 6000 CD</option>
          </select>

          {onOpenGallery && (
            <button
              onClick={onOpenGallery}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700/60 transition-colors cursor-pointer"
              title="Teyp Galerisi"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">Galeri</span>
            </button>
          )}
        </div>

        {/* Minimalist Window Drag Grip Handle (between Galeri & Ekolayzer) */}
        <div
          className={`flex items-center justify-center px-2 py-1 text-zinc-500/75 hover:text-zinc-300/90 transition-colors select-none ${
            isElectron && !isFullscreen ? 'electron-drag cursor-grab active:cursor-grabbing' : 'opacity-40'
          }`}
          title="Pencereyi taşımak için sürükleyin"
          aria-label="Pencere sürükleme tutamacı"
        >
          <GripHorizontal className="w-5 h-5" strokeWidth={1.75} />
        </div>

        {/* Tools: Equalizer, Tracks, Background Picker, Fullscreen, About & Electron Controls */}
        <div className="flex items-center gap-1.5 electron-no-drag relative">
          <button
            onClick={onOpenEqualizer}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700/60 transition-colors cursor-pointer"
            title="DSP / Ekolayzer"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Ekolayzer</span>
          </button>

          <button
            onClick={onOpenLoader}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700/60 transition-colors cursor-pointer"
            title="Müzik Listesi"
          >
            <Music className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Parçalar</span>
          </button>

          {/* Decorative Background Picker Trigger + Popover */}
          <div ref={popoverRef} className="relative">
            <button
              onClick={() => setIsBgPopoverOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isBgPopoverOpen
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 border-zinc-700/60'
              }`}
              title="Arka Plan & Ortam Teması"
            >
              <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Arka Plan</span>
            </button>

            {isBgPopoverOpen && (
              <div className="absolute right-0 mt-2.5 w-80 max-h-[82vh] overflow-y-auto rounded-2xl bg-zinc-950/95 border border-zinc-700/90 shadow-[0_24px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl p-4 z-50 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3">
                  <div>
                    <div className="text-xs font-bold text-white">Ortam &amp; Arka Plan</div>
                    <div className="text-[10px] text-zinc-400">
                      Vitrin atmosferini ve parlaklığını özelleştirin
                    </div>
                  </div>
                  <button
                    onClick={() => setIsBgPopoverOpen(false)}
                    className="p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Built-in Themes */}
                <div className="flex flex-col gap-1.5 mb-3">
                  {BUILTIN_THEMES.map((theme) => {
                    const isSelected = bgTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        onClick={() => setBgTheme(theme.id)}
                        className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                            : 'bg-zinc-900/80 hover:bg-zinc-800/90 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg border border-zinc-600/70 shrink-0 shadow-inner"
                          style={{ background: theme.swatch }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold truncate">{theme.name}</div>
                          <div className="text-[10px] text-zinc-400 truncate">{theme.desc}</div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Per-Deck Scale Slider (65% - 115%) */}
                <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 mb-3">
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                    <span className="text-zinc-300 flex items-center gap-1.5 font-semibold">
                      <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
                      Teyp Boyutu / Ölçek
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-cyan-400 font-bold">%{currentDeckScale}</span>
                      <button
                        type="button"
                        onClick={() => setCurrentDeckScale(100)}
                        disabled={currentDeckScale === 100}
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 border transition-colors ${
                          currentDeckScale === 100
                            ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-default'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700 cursor-pointer'
                        }`}
                        title="Ölçeği %100'e Sıfırla"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        %100 Sıfırla
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={MIN_DECK_SCALE}
                    max={MAX_DECK_SCALE}
                    step="1"
                    value={currentDeckScale}
                    onChange={(e) => setCurrentDeckScale(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                  <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 mt-1">
                    <span>%65</span>
                    <span className="truncate max-w-[140px] text-zinc-400">
                      {SUPPORTED_DECKS[currentDeck]?.name}
                    </span>
                    <span>%115</span>
                  </div>
                </div>

                {/* Background Brightness Slider (10% - 100%) */}
                <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 mb-3">
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                    <span className="text-zinc-300 flex items-center gap-1.5 font-semibold">
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      Arka Plan Parlaklığı
                    </span>
                    <span className="text-amber-400 font-bold">%{bgBrightness}</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={bgBrightness}
                    onChange={(e) => setBgBrightness(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                </div>

                {/* Custom Wallpaper Upload & Clear */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => wallpaperInputRef.current?.click()}
                    className="flex-1 py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{customWallpaperUrl ? 'Görseli Değiştir' : 'Özel Görsel Yükle'}</span>
                  </button>

                  {customWallpaperUrl && (
                    <button
                      onClick={handleClearWallpaper}
                      className="p-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 text-rose-300 transition-colors cursor-pointer"
                      title="Özel Arka Planı Kaldır / Sıfırla"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {customWallpaperUrl && (
                  <button
                    onClick={() => setBgTheme('custom')}
                    className={`mt-2 w-full py-1.5 px-2.5 rounded-lg text-[11px] font-mono border flex items-center justify-between cursor-pointer ${
                      bgTheme === 'custom'
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span>Özel Yüklenen Görsel Aktif</span>
                    {bgTheme === 'custom' && <Check className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Fullscreen Widgets Dock Toggle (Only in Fullscreen Showcase Mode) */}
          {isFullscreen && (
            <button
              onClick={() => setIsWidgetDockPinned((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isWidgetDockPinned
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 border-zinc-700/60'
              }`}
              title="Vitrin Widgetlar Panelini Göster / Gizle"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">Widgetlar</span>
            </button>
          )}

          {/* Fullscreen Showcase Toggle (Works in Both Electron & Web, F11 / ESC) */}
          <button
            onClick={toggleFullscreen}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isFullscreen
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300'
            }`}
            title={isFullscreen ? 'Tam Ekrandan Çık (ESC / F11)' : 'Tam Ekran Vitrin Modu (F11)'}
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onOpenAbout}
            className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Hakkında"
          >
            <Info className="w-3.5 h-3.5" />
          </button>

          {/* Electron Native Window Controls (Minimize, Close) */}
          {isElectron && (
            <div className="flex items-center gap-1 pl-1.5 ml-1 border-l border-zinc-700/80">
              <button
                onClick={() => window.electronAPI?.minimizeWindow()}
                className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                title="Simge Durumuna Küçült"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => window.electronAPI?.closeWindow()}
                className="p-2 rounded-xl bg-zinc-800/90 hover:bg-rose-600/80 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Kapat"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ========================================================= */}
      {/* CENTER SHOWCASE STAGE (HEAD UNIT UNAFFECTED BY BG DIMMER) */}
      {/* ========================================================= */}
      <main className="relative z-10 flex-1 w-full flex items-center justify-center py-6">
        <div
          className={`transition-all duration-300 transform ${
            isFullscreen ? 'scale-105 md:scale-110' : 'scale-100'
          }`}
        >
          <div
            className="transition-transform duration-200 ease-out will-change-transform"
            style={{
              transform: `scale(${currentDeckScale / 100})`,
              transformOrigin: 'center center',
            }}
          >
            {children}
          </div>
        </div>
      </main>

      {/* ========================================================= */}
      {/* FULLSCREEN SHOWCASE WIDGET LAYER (ONLY IN FULLSCREEN)     */}
      {/* ========================================================= */}
      <ShowcaseWidgetLayer
        isFullscreen={isFullscreen}
        isDockForcedOpen={isWidgetDockPinned}
        playlist={playlist}
        currentTrackIndex={currentTrackIndex}
        audioState={audioState}
        onSelectTrackIndex={onSelectTrackIndex}
      />

      {/* ========================================================= */}
      {/* FOOTER (HIDDEN IN FULLSCREEN SHOWCASE MODE)               */}
      {/* ========================================================= */}
      <footer
        className={`relative z-10 text-[11px] text-zinc-500 font-mono tracking-wider transition-all duration-300 ${
          isFullscreen ? 'opacity-0 translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        Web Audio API DSP Engine • Canlı FM &amp; Yerel Çalma Desteği • Tam Ekran için F11
      </footer>
    </div>
  );
};

export default DesktopDecorContainer;
