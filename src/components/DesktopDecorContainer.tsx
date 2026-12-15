import React, { useState, useEffect, useRef } from 'react';
import { DeckId } from '../types/audio';
import {
  Sliders,
  Music,
  Maximize,
  Minimize,
  Info,
  LayoutGrid,
  Pin,
  PinOff,
  PictureInPicture2,
  Maximize2,
  Minus,
  X,
  GripHorizontal,
} from 'lucide-react';

interface WebPlayerContainerProps {
  currentDeck: DeckId;
  onDeckChange: (deck: DeckId) => void;
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onOpenAbout: () => void;
  onOpenGallery?: () => void;
  children: React.ReactNode;
}

export const DesktopDecorContainer: React.FC<WebPlayerContainerProps> = ({
  currentDeck,
  onDeckChange,
  onOpenEqualizer,
  onOpenLoader,
  onOpenAbout,
  onOpenGallery,
  children,
}) => {
  const isElectron = Boolean(typeof window !== 'undefined' && window.electronAPI?.isElectron);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isWidgetMode, setIsWidgetMode] = useState(false);
  const isDraggingRef = useRef(false);

  // Widget modundayken teyp değişirse pencere boyutunu yeni teybe göre güncelle
  useEffect(() => {
    if (isElectron && isWidgetMode) {
      window.electronAPI?.setWidgetMode(currentDeck);
    }
  }, [currentDeck, isElectron, isWidgetMode]);

  // Anti-drift custom drag handler (Electron)
  const handleStartCustomDrag = (e: React.MouseEvent) => {
    if (!isElectron || e.button !== 0) return;
    e.preventDefault();
    isDraggingRef.current = true;
    window.electronAPI?.startDrag({ x: e.clientX, y: e.clientY });

    const handleMouseMove = () => {
      if (isDraggingRef.current) {
        window.electronAPI?.dragMove();
      }
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      window.electronAPI?.endDrag();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleTogglePin = () => {
    if (!isElectron) return;
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    window.electronAPI?.pinWindow(nextPinned);
  };

  const handleEnterWidgetMode = () => {
    if (!isElectron) return;
    setIsWidgetMode(true);
    setIsPinned(true);
    window.electronAPI?.setWidgetMode(currentDeck);
  };

  const handleExitWidgetMode = () => {
    if (!isElectron) return;
    setIsWidgetMode(false);
    setIsPinned(false);
    window.electronAPI?.setDesktopMode();
  };

  // Kompakt Electron Widget Modu (Saydam, 1:1 doğal piksel boyutunda, kenarsız)
  if (isElectron && isWidgetMode) {
    return (
      <div className="w-screen h-screen bg-transparent flex items-center justify-center overflow-hidden select-none relative group">
        {/* Hover ile beliren kompakt yüzen kontrol çubuğu */}
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-950/90 border border-zinc-700/80 shadow-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 electron-no-drag">
          <button
            onMouseDown={handleStartCustomDrag}
            className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-grab active:cursor-grabbing transition-colors"
            title="Pencereyi Sürükle"
          >
            <GripHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleTogglePin}
            className={`p-1 rounded-full transition-colors cursor-pointer ${
              isPinned
                ? 'text-cyan-400 bg-cyan-950/70 hover:bg-cyan-900/70'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
            title={isPinned ? 'Üstte Sabitlemeyi Kaldır' : 'Her Zaman Üstte Tut'}
          >
            {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleExitWidgetMode}
            className="p-1 rounded-full text-zinc-300 hover:text-cyan-300 hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Masaüstü Moduna Dön"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => window.electronAPI?.minimizeWindow()}
            className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Simge Durumuna Küçült"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => window.electronAPI?.closeWindow()}
            className="p-1 rounded-full text-zinc-400 hover:text-rose-400 hover:bg-rose-950/70 transition-colors cursor-pointer"
            title="Uygulamayı Kapat"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 1:1 doğal boyutta teyp ünitesi */}
        {children}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center justify-between p-4 sm:p-6 bg-[#090a0c] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black select-none text-zinc-200 ${
        isElectron ? 'rounded-2xl border border-zinc-800/90 overflow-hidden' : ''
      }`}
    >
      {/* Üst Bar: Teyp Seçimi, Modallar ve (Electron'da) Native Pencere Kontrolleri */}
      <header
        className={`w-full max-w-5xl flex items-center justify-between px-4 py-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 shadow-2xl backdrop-blur-md ${
          isElectron ? 'electron-drag' : ''
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
          <span className="font-bold tracking-wider text-xs uppercase text-zinc-300">CompCar Studio</span>
        </div>

        {/* Teyp Listesi & Galeri */}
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

        {/* Araçlar & Native Pencere Kontrolleri */}
        <div className="flex items-center gap-1.5 electron-no-drag">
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

          {!isElectron && (
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
              title="Tam Ekran"
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            onClick={onOpenAbout}
            className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Hakkında"
          >
            <Info className="w-3.5 h-3.5" />
          </button>

          {/* Electron Native Pencere Butonları */}
          {isElectron && (
            <div className="flex items-center gap-1 pl-1.5 ml-1 border-l border-zinc-700/80">
              <button
                onClick={handleTogglePin}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isPinned
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200'
                }`}
                title={isPinned ? 'Üstte Sabitlemeyi Kaldır' : 'Her Zaman Üstte Tut'}
              >
                {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={handleEnterWidgetMode}
                className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                title="Kompakt Widget Modu"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>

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

      {/* Orta Teyp Sahnesi */}
      <main className="flex-1 w-full flex items-center justify-center py-6">
        <div className="transition-all duration-300 transform scale-100 sm:scale-105 md:scale-110">
          {children}
        </div>
      </main>

      {/* Alt Bilgi */}
      <footer className="text-[11px] text-zinc-600 font-mono tracking-wider">
        Web Audio API DSP Engine • Canlı FM & Yerel Çalma Desteği
      </footer>
    </div>
  );
};

export default DesktopDecorContainer;
