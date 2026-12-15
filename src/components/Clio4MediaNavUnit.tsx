/**
 * CompCar Studio - Renault Clio 4 MediaNav Evolution Component
 * LG / Renault Double-DIN 7" Touchscreen Infotainment System (780x580).
 * - Authentic LG MediaNav 1.0 UI with Home (6-tile grid), Radio, Media, Navigation, and Settings.
 * - Bottom physical hardware bezel: Power, Home, Volume +/- (wheel + drag), Playback, USB & AUX ports.
 * - Settings screen controls real audioEngine Balance, Loudness, FM Static, and Screen Brightness.
 * - Dynamic Navigation / Trip Computer card synced to live audio source (no hardcoded static routes).
 * - Centralized station sync & power lock via audioEngine.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Music,
  Navigation,
  Disc,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Volume1,
  Compass,
  Sliders,
  FolderOpen,
  ArrowLeft,
  Power,
  Clock,
  Home,
  Phone,
  Map,
  Settings,
  Signal,
  Sun,
  Usb,
  Plus,
  Minus,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface Clio4MediaNavUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type MediaNavScreen = 'home' | 'radio' | 'media' | 'navigation' | 'settings';

export const Clio4MediaNavUnit: React.FC<Clio4MediaNavUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const initialAudio = audioEngine.getState();
  const [audioState, setAudioState] = useState<AudioEngineState>(initialAudio);

  // STARTUP LOGIC: If USB/Local audio is active, start on MEDIA; otherwise RADIO
  const [currentScreen, setCurrentScreen] = useState<MediaNavScreen>(
    initialAudio.source === 'local' ? 'media' : 'radio'
  );
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('12:00');
  const [imgError, setImgError] = useState(false);
  const [brightness, setBrightness] = useState<number>(100);
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);

  const selectedStationIndex = audioState.currentStationIndex;
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Realtime 24-hour clock
  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      setCurrentTimeStr(`${h}:${m}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  // Reset cover image error ONLY when coverArtUrl changes
  useEffect(() => {
    setImgError(false);
  }, [audioState.coverArtUrl]);

  const handleSelectStation = (index: number) => {
    if (!isPowerOn) return;
    audioEngine.selectStation(index);
  };

  const handleStepVolume = (delta: number) => {
    if (!isPowerOn) return;
    const currentVol = audioEngine.getState().volume;
    const nextVol = Math.max(0, Math.min(1, Math.round((currentVol + delta) * 100) / 100));
    if (nextVol !== currentVol) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const handleVolumeWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    handleStepVolume(e.deltaY < 0 ? 0.02 : -0.02);
  };

  const handleVolumeDragStart = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    const startVol = audioEngine.getState().volume;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      const nextVol = Math.max(0, Math.min(1, Math.round((startVol + deltaY * 0.005) * 100) / 100));
      if (nextVol !== audioEngine.getState().volume) {
        audioEngine.setVolume(nextVol);
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPowerOn || !progressBarRef.current || !audioState.duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    audioEngine.seek(percentage * audioState.duration);
  };

  const handleReturnToMedia = () => {
    if (!isPowerOn) return;
    setCurrentScreen(audioState.source === 'local' ? 'media' : 'radio');
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
    }
  };

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
    }
  };

  const triggerPhoneNotice = () => {
    setPhoneNotice('Bluetooth Hands-Free: Cihaz eşleştirmesi beklemede');
    setTimeout(() => setPhoneNotice(null), 2600);
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const progressPct = audioState.duration
    ? Math.min(100, (audioState.currentTime / audioState.duration) * 100)
    : 0;

  return (
    <div
      className="w-[780px] h-[580px] bg-[#141518] rounded-3xl border-4 border-[#25272c] shadow-[0_30px_70px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden"
      style={{
        boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.06), 0 25px 50px rgba(0,0,0,0.9)',
      }}
    >
      {/* Piano Black & Chrome Bezel Surround */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#23252b] via-[#15171b] to-[#0c0d10] pointer-events-none" />

      {/* ========================================================= */}
      {/* 1. TOP BEZEL: RENAULT DIAMOND LOGO & LG MEDIANAV BADGE    */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-3 pb-1.5 border-b border-zinc-800/90">
        <div className="flex items-center gap-2.5">
          {/* Iconic Renault Diamond Emblem */}
          <div className="w-5 h-5 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-zinc-200 fill-none stroke-current" strokeWidth="2.2">
              <polygon points="12,2 20,12 12,22 4,12" />
              <polygon points="12,6.5 16,12 12,17.5 8,12" strokeWidth="1.4" />
            </svg>
          </div>
          <span className="text-xs font-black tracking-widest text-zinc-200 font-sans">
            RENAULT
          </span>
          <span className="text-[10px] font-mono text-amber-400 font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
            MEDIA-NAV 1.0
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-zinc-500 tracking-wider">LG ELECTRONICS • 7&quot; TOUCH</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. 7-INCH LG TOUCHSCREEN DISPLAY                          */}
      {/* ========================================================= */}
      <div
        className="relative z-10 flex-1 my-2.5 bg-[#0b0f14] rounded-2xl border-2 border-zinc-700/90 shadow-inner flex flex-col overflow-hidden transition-[filter] duration-150"
        style={{ filter: isPowerOn ? `brightness(${brightness}%)` : 'none' }}
      >
        {isPowerOn ? (
          <>
            {/* LG MediaNav Top Status Bar */}
            <div className="h-11 bg-gradient-to-r from-[#161b22] via-[#1c232d] to-[#161b22] px-3 border-b border-zinc-700/80 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentScreen('home')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    currentScreen === 'home'
                      ? 'bg-amber-500 text-black shadow'
                      : 'bg-zinc-800/80 text-zinc-200 hover:bg-zinc-700'
                  }`}
                  title="Ana Menü"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Menü</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('radio')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    currentScreen === 'radio'
                      ? 'bg-cyan-500 text-black shadow'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700/80'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Radyo</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('media')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    currentScreen === 'media'
                      ? 'bg-cyan-500 text-black shadow'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700/80'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Medya</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('navigation')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    currentScreen === 'navigation'
                      ? 'bg-cyan-500 text-black shadow'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700/80'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Nav</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('settings')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    currentScreen === 'settings'
                      ? 'bg-cyan-500 text-black shadow'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700/80'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Ayarlar</span>
                </button>
              </div>

              {/* Top Right: Signal, Live Source & Clock */}
              <div className="flex items-center gap-2.5 text-xs text-zinc-300 font-mono">
                <div className="flex items-center gap-1 text-[10px]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      audioState.isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                    }`}
                  />
                  <span className="text-zinc-300">
                    {audioState.source === 'radio' ? 'FM' : audioState.source === 'local' ? 'USB' : 'BOŞTA'}
                  </span>
                </div>
                <Signal className="w-3.5 h-3.5 text-cyan-400" />
                <div className="flex items-center gap-1 text-zinc-100 font-bold bg-zinc-900/90 px-2 py-0.5 rounded border border-zinc-700/70">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>{currentTimeStr}</span>
                </div>
              </div>
            </div>

            {/* Main Touchscreen Content Body */}
            <div className="flex-1 p-4 flex flex-col justify-between bg-gradient-to-b from-[#0e141d] to-[#080b10] relative overflow-hidden">
              {/* TAB 0: HOME (ICONIC 6-TILE LG MEDIANAV GRID) */}
              {currentScreen === 'home' && (
                <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                  <div className="grid grid-cols-3 gap-3 flex-1">
                    <button
                      onClick={() => setCurrentScreen('radio')}
                      className="rounded-2xl bg-gradient-to-b from-amber-500/20 to-amber-900/20 hover:from-amber-500/30 hover:to-amber-800/30 border border-amber-500/40 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                        <Radio className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Radyo</span>
                      <span className="text-[10px] font-mono text-amber-300/80">
                        {currentStation?.frequency} MHz
                      </span>
                    </button>

                    <button
                      onClick={() => setCurrentScreen('media')}
                      className="rounded-2xl bg-gradient-to-b from-cyan-500/20 to-blue-900/20 hover:from-cyan-500/30 hover:to-blue-800/30 border border-cyan-500/40 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                        <Music className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Medya</span>
                      <span className="text-[10px] font-mono text-cyan-300/80">USB / AUX</span>
                    </button>

                    <button
                      onClick={triggerPhoneNotice}
                      className="rounded-2xl bg-gradient-to-b from-emerald-500/15 to-emerald-950/20 hover:from-emerald-500/25 hover:to-emerald-900/30 border border-emerald-500/35 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                        <Phone className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Telefon</span>
                      <span className="text-[10px] font-mono text-emerald-300/80">Bluetooth BT</span>
                    </button>

                    <button
                      onClick={() => setCurrentScreen('navigation')}
                      className="rounded-2xl bg-gradient-to-b from-sky-500/20 to-indigo-950/20 hover:from-sky-500/30 hover:to-indigo-900/30 border border-sky-500/40 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
                        <Map className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Harita</span>
                      <span className="text-[10px] font-mono text-sky-300/80">Yol Bilgisayarı</span>
                    </button>

                    <button
                      onClick={() => setCurrentScreen('navigation')}
                      className="rounded-2xl bg-gradient-to-b from-violet-500/20 to-purple-950/20 hover:from-violet-500/30 hover:to-purple-900/30 border border-violet-500/40 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-violet-300">
                        <Navigation className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Navigasyon</span>
                      <span className="text-[10px] font-mono text-violet-300/80">Bölünmüş Ekran</span>
                    </button>

                    <button
                      onClick={() => setCurrentScreen('settings')}
                      className="rounded-2xl bg-gradient-to-b from-zinc-600/25 to-zinc-900/40 hover:from-zinc-500/30 hover:to-zinc-800/50 border border-zinc-600/60 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg"
                    >
                      <div className="w-12 h-12 rounded-xl bg-zinc-700/50 border border-zinc-500/50 flex items-center justify-center text-zinc-200">
                        <Settings className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">Ayarlar</span>
                      <span className="text-[10px] font-mono text-zinc-400">Ses &amp; Ekran</span>
                    </button>
                  </div>

                  {phoneNotice && (
                    <div className="mt-2 px-3 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-xs font-mono text-center animate-fadeIn">
                      {phoneNotice}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 1: RADYO EKRANI */}
              {currentScreen === 'radio' && (
                <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                  <div className="flex items-start justify-between">
                    <div className="max-w-[430px] w-full">
                      <span className="text-xs text-cyan-400 font-mono font-bold tracking-wider">
                        FM RADYO &bull; RDS AF
                      </span>
                      <h2 className="text-3xl font-black text-white tracking-tight mt-1 truncate">
                        {currentStation?.name || 'POWER FM'}
                      </h2>
                      <p className="text-xl font-mono text-amber-400 font-bold mt-0.5">
                        {currentStation?.frequency || '100.0'} MHz
                      </p>
                      <div className="mt-1">
                        <MarqueeText
                          text={currentStation?.rdsText || 'Renault Canlı RDS Akışı'}
                          className="text-xs text-zinc-400 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => audioEngine.nextStation()}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow cursor-pointer"
                      >
                        <SkipForward className="w-4 h-4 text-cyan-400" />
                        <span>Sonraki İstasyon</span>
                      </button>
                      <button
                        onClick={() => audioEngine.prevStation()}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow cursor-pointer"
                      >
                        <SkipBack className="w-4 h-4 text-cyan-400" />
                        <span>Önceki İstasyon</span>
                      </button>
                    </div>
                  </div>

                  {/* Station Quick Preset Tiles */}
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {RADIO_STATIONS.slice(0, 8).map((st, i) => (
                      <button
                        key={st.id}
                        onClick={() => handleSelectStation(i)}
                        className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                          selectedStationIndex === i && audioState.source === 'radio'
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-md'
                            : 'bg-zinc-800/80 hover:bg-zinc-700 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-amber-400 font-semibold">
                          {st.frequency} MHz
                        </div>
                        <div className="text-xs font-bold truncate mt-0.5">{st.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: MEDYA EKRANI (USB / LOCAL AUDIO) */}
              {currentScreen === 'media' && (
                <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div className="max-w-[440px] w-full">
                      <span className="text-xs text-cyan-400 font-mono font-bold tracking-wider">
                        MEDYA &bull; USB / AUX
                      </span>
                      {audioState.source === 'local' ? (
                        <div className="mt-1">
                          <MarqueeText
                            text={audioState.trackTitle || 'Yerel Parça'}
                            className="text-2xl font-black text-white tracking-tight"
                          />
                          <MarqueeText
                            text={`${audioState.artist || 'Bilinmeyen Sanatçı'} • ${audioState.album || 'Yerel Medya'}`}
                            className="text-sm font-medium text-zinc-400 mt-1"
                          />
                        </div>
                      ) : (
                        <div>
                          <h2 className="text-2xl font-black text-white tracking-tight mt-1">
                            USB BEKLENİYOR
                          </h2>
                          <p className="text-sm font-medium text-zinc-400 mt-1">
                            Müzik dosyası yüklemek için sağdaki butona veya alt USB portuna tıklayın.
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={onOpenLoader}
                      className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>USB Dosyası Seç</span>
                    </button>
                  </div>

                  {/* Album Cover Art & Interactive Seek Bar */}
                  <div className="flex items-center gap-6 my-auto">
                    <div className="w-32 h-32 rounded-2xl bg-zinc-900 border-2 border-zinc-700 flex items-center justify-center overflow-hidden shadow-2xl shrink-0 relative">
                      {audioState.coverArtUrl && !imgError ? (
                        <img
                          src={audioState.coverArtUrl}
                          alt="Album Art"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover rounded-lg shadow-md"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 p-2 text-center">
                          <Disc
                            className={`w-12 h-12 text-cyan-400/60 mb-1 ${
                              audioState.isPlaying && audioState.source === 'local'
                                ? 'animate-[spin_8s_linear_infinite]'
                                : ''
                            }`}
                          />
                          <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider font-semibold">
                            {audioState.source === 'local' ? 'AUDIO TRACK' : 'USB DISK'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-2">
                        <span>
                          {Math.floor(audioState.currentTime / 60)}:
                          {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')}
                        </span>
                        <span>
                          {Math.floor(audioState.duration / 60)}:
                          {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                        </span>
                      </div>

                      <div
                        ref={progressBarRef}
                        onClick={handleSeekClick}
                        className="group w-full h-3 bg-zinc-800 rounded-full overflow-hidden cursor-pointer relative border border-zinc-700/60"
                        title="İleri / Geri sarmak için tıklayın"
                      >
                        <div
                          className="h-full bg-cyan-400 group-hover:bg-cyan-300 transition-all duration-100 rounded-full relative"
                          style={{ width: `${progressPct}%` }}
                        >
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: NAVİGASYON / DİNAMİK YOL BİLGİSAYARI & BÖLÜNMÜŞ MEDYA KARTI */}
              {currentScreen === 'navigation' && (
                <div className="flex-1 flex flex-col justify-between relative animate-fadeIn">
                  {/* Dynamic Radar / Vector Grid Background */}
                  <div className="absolute inset-0 bg-[#0b131e] rounded-xl border border-zinc-700/80 overflow-hidden flex items-center justify-center pointer-events-none">
                    <div className="w-[120%] h-[120%] opacity-25 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] bg-[size:16px_16px]" />
                    <Compass
                      className={`w-44 h-44 text-cyan-500/10 absolute ${
                        audioState.isPlaying ? 'animate-[spin_24s_linear_infinite]' : ''
                      }`}
                    />
                  </div>

                  {/* Top Split Trip Computer & Live Audio Telemetry */}
                  <div className="relative z-10 grid grid-cols-2 gap-3">
                    <div className="bg-zinc-900/90 backdrop-blur-md p-3.5 rounded-xl border border-zinc-700/80">
                      <div className="text-[10px] font-mono text-amber-400 font-bold tracking-wider uppercase">
                        Yol Bilgisayarı • Canlı Durum
                      </div>
                      <div className="text-base font-black text-white mt-1 truncate">
                        {audioState.source === 'radio'
                          ? `${currentStation?.city || 'TR'} FM YAYIN AĞI`
                          : audioState.source === 'local'
                          ? 'YEREL MEDYA SÜRÜŞ MODU'
                          : 'BEKLEME MODU'}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 mt-1">
                        DSP: {audioState.currentPreset} &bull; VOL %{Math.round(audioState.volume * 100)}
                      </div>
                    </div>

                    <div className="bg-zinc-900/90 backdrop-blur-md p-3.5 rounded-xl border border-zinc-700/80 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400">
                        <span>SİSTEM SAATİ</span>
                        <span>{audioState.isPlaying ? 'AKTİF AKIŞ' : 'DURAKLATILDI'}</span>
                      </div>
                      <div className="text-2xl font-mono font-black text-white tracking-wider">
                        {currentTimeStr}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">
                        {audioState.source === 'radio'
                          ? `${currentStation?.frequency} MHz • ${currentStation?.genre}`
                          : audioState.source === 'local'
                          ? `${audioState.artist} • ${audioState.album}`
                          : 'Kaynak seçilmedi'}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Split Media-Navigation Live Progress & Return Button */}
                  <div className="relative z-10 bg-zinc-900/95 backdrop-blur-md p-4 rounded-xl border border-cyan-500/50 shadow-xl flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold tracking-wider">
                          {audioState.source === 'radio'
                            ? 'Canlı Radyo Yayını'
                            : audioState.source === 'local'
                            ? 'Çalan Parça'
                            : 'OEM Bekleme'}
                        </span>
                        <div className="mt-0.5">
                          <MarqueeText
                            text={
                              audioState.source === 'radio'
                                ? `${currentStation?.name || 'FM'} (${currentStation?.frequency} MHz)`
                                : audioState.source === 'local'
                                ? `${audioState.trackTitle} — ${audioState.artist}`
                                : 'Aktif yayın bulunmuyor'
                            }
                            className="text-sm font-bold text-white"
                          />
                        </div>
                      </div>

                      <button
                        onClick={handleReturnToMedia}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs flex items-center gap-1.5 shadow-lg transition-transform active:scale-95 shrink-0 cursor-pointer"
                        title="Çalan yayını kesmeden medya/radyo ekranına geri dön"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>MEDYAYA DÖN</span>
                      </button>
                    </div>

                    {/* Live Progress Bar inside Nav Split Card */}
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          audioState.source === 'radio' && audioState.isPlaying
                            ? 'bg-amber-400 w-full animate-pulse'
                            : 'bg-cyan-400'
                        }`}
                        style={
                          audioState.source === 'local' ? { width: `${progressPct}%` } : undefined
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: AYARLAR (SETTINGS — LIVE AUDIO ENGINE & BRIGHTNESS CONTROLS) */}
              {currentScreen === 'settings' && (
                <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <div>
                      <span className="text-xs font-mono font-bold text-amber-400 tracking-wider">
                        SİSTEM AYARLARI
                      </span>
                      <h3 className="text-base font-black text-white">Ses &amp; Ekran Yapılandırması</h3>
                    </div>
                    <button
                      onClick={onOpenEqualizer}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>7-Bant EQ Aç</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 my-auto">
                    {/* Balance L/R Slider */}
                    <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-300 font-bold">Balans (L / R)</span>
                        <span className="text-cyan-400 font-bold">
                          {Math.abs(audioState.balance) < 0.05
                            ? 'ORTA'
                            : audioState.balance < 0
                            ? `SOL ${Math.round(Math.abs(audioState.balance) * 100)}%`
                            : `SAĞ ${Math.round(audioState.balance * 100)}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-1"
                        max="1"
                        step="0.05"
                        value={audioState.balance}
                        onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                      />
                    </div>

                    {/* Screen Brightness Slider */}
                    <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-300 font-bold flex items-center gap-1.5">
                          <Sun className="w-3.5 h-3.5 text-amber-400" />
                          Ekran Parlaklığı
                        </span>
                        <span className="text-amber-400 font-bold">%{brightness}</span>
                      </div>
                      <input
                        type="range"
                        min="50"
                        max="100"
                        step="5"
                        value={brightness}
                        onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                        className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
                      />
                    </div>

                    {/* Loudness Toggle */}
                    <button
                      onClick={() => audioEngine.setLoudness(!audioState.loudness)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        audioState.loudness
                          ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                          : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-left">
                        <div className="text-xs font-bold">Loudness (ISO)</div>
                        <div className="text-[10px] text-zinc-400">Düşük seste bas/tiz dengesi</div>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          audioState.loudness
                            ? 'bg-cyan-500 text-black'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {audioState.loudness ? 'AÇIK' : 'KAPALI'}
                      </span>
                    </button>

                    {/* FM Static Noise Effect Toggle */}
                    <button
                      onClick={() => audioEngine.setFmStatic(!audioState.fmStaticEnabled)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        audioState.fmStaticEnabled
                          ? 'bg-amber-500/15 border-amber-500/60 text-white'
                          : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-left">
                        <div className="text-xs font-bold">FM Parazit Efekti</div>
                        <div className="text-[10px] text-zinc-400">Analog radyo hışırtısı</div>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          audioState.fmStaticEnabled
                            ? 'bg-amber-500 text-black'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {audioState.fmStaticEnabled ? 'AÇIK' : 'KAPALI'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Power OFF Standby Clock */
          <div className="flex-1 flex flex-col items-center justify-center bg-[#060709] gap-1">
            <span className="text-3xl font-mono font-light text-zinc-700 tracking-widest">
              {currentTimeStr}
            </span>
            <span className="text-[10px] font-mono text-zinc-800 tracking-widest">
              -- MEDIANAV STANDBY --
            </span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. BOTTOM HARDWARE BEZEL: POWER, +/- VOL, PLAY, USB & AUX */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-1 border-t border-zinc-800/90">
        {/* Left: Physical Power + Volume +/- Buttons (also wheel/drag capable) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onTogglePower && onTogglePower()}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
              isPowerOn
                ? 'bg-amber-950/80 text-amber-400 border-amber-500/70 shadow-[0_0_8px_rgba(245,158,11,0.35)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-700'
            }`}
            title="Güç (Aç / Kapat)"
          >
            <Power className="w-3.5 h-3.5" />
          </button>

          <div
            onWheel={handleVolumeWheel}
            onMouseDown={handleVolumeDragStart}
            className="flex items-center gap-1 bg-zinc-900 px-1.5 py-1 rounded-xl border border-zinc-700 cursor-ns-resize"
            title="Ses Ayarı: +/- Tıkla, Tekerlek Çevir veya Yukarı/Aşağı Sürükle"
          >
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleStepVolume(-0.05)}
              className="w-6 h-6 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              title="Sesi Azalt"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex items-center gap-1 px-1.5 min-w-[54px] justify-center">
              {audioState.volume === 0 ? (
                <Volume1 className="w-3.5 h-3.5 text-zinc-500" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span className="text-[11px] font-mono text-zinc-200 font-bold">
                {Math.round(audioState.volume * 31)}
              </span>
            </div>
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleStepVolume(0.05)}
              className="w-6 h-6 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              title="Sesi Artır"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center: Playback Tactiles */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handlePrev}
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => isPowerOn && audioEngine.togglePlay()}
            className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-300 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Authentic LG MediaNav Front USB Port + 3.5mm AUX Jack */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => isPowerOn && onOpenLoader()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-zinc-700 hover:border-cyan-500/60 text-zinc-300 text-[10px] font-mono transition-colors cursor-pointer"
            title="Ön USB Girişi — Müzik Yükle"
          >
            <Usb className="w-3.5 h-3.5 text-cyan-400" />
            <span>USB</span>
          </button>

          <button
            onClick={() => isPowerOn && onOpenLoader()}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-zinc-700 text-zinc-400 text-[10px] font-mono cursor-pointer"
            title="3.5mm AUX Girişi"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-black border-2 border-zinc-500 inline-block" />
            <span>AUX</span>
          </button>

          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[10px] font-mono font-bold flex items-center gap-1 shadow cursor-pointer"
            title="7-Bant DSP Ekolayzer"
          >
            <Sliders className="w-3 h-3 text-amber-400" />
            <span>EQ</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Clio4MediaNavUnit;
