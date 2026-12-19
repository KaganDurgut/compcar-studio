/**
 * CompCar Studio - Renault Clio 4 MediaNav Evolution (Phase 2 OEM Console)
 * True Factory Console Hardware Architecture:
 * - Outer thick satin-silver/chrome shield frame with curved piano-black (#08090B) inner fascia.
 * - Top-center dual physical switch block: Hazard Warning (△ red) & Central Door Lock (🔒).
 * - NO top/bottom hardware button bars:
 *   - Left edge: small recessed sensor/microphone ring ONLY.
 *   - Right edge: chrome-ringed Rotary Volume/Power knob + vertical USB Type-A (with activity LED) & 3.5mm AUX port block.
 * - Authentic LG MediaNav Evolution Touchscreen:
 *   - Top-left Night/Day brightness button (🌙), top-right live clock.
 *   - Iconic 2x3 Home Grid in exact Evolution colors:
 *     Radyo (#008B9E), Medya (#8E24AA), Telefon (#1976D2), Driving Eco² (#7CB342), Nav (#C62828), Ayarlar (#D9820B).
 *   - Authentic bottom LG tab bar (Home | Source/List/Audio | Back) on sub-screens.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Music,
  Phone,
  Leaf,
  Navigation,
  Settings,
  Home,
  ArrowLeft,
  Power,
  Moon,
  Sun,
  Disc,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Sliders,
  FolderOpen,
  Lock,
  Unlock,
  Compass,
  Bluetooth,
  ExternalLink,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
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

type EvolutionScreen = 'home' | 'radio' | 'media' | 'phone' | 'eco' | 'navigation' | 'settings';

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
  const [currentScreen, setCurrentScreen] = useState<EvolutionScreen>('home');
  const [prevScreen, setPrevScreen] = useState<EvolutionScreen>('home');
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('12:00');
  const [imgError, setImgError] = useState(false);
  const [brightness, setBrightness] = useState<number>(100);
  const [isHazardOn, setIsHazardOn] = useState(false);
  const [isDoorsLocked, setIsDoorsLocked] = useState(false);

  const selectedStationIndex = audioState.currentStationIndex;
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setCurrentTimeStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    updateClock();
    const id = setInterval(updateClock, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let lastSource = audioEngine.getState().source;
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source !== lastSource) {
        if (s.source === 'radio') setCurrentScreen('radio');
        else if (s.source === 'bt') setCurrentScreen('phone');
        else if (s.source === 'local') setCurrentScreen('media');
        lastSource = s.source;
      }
    });
    return () => unsub();
  }, []);

  // Reset image error ONLY when coverArtUrl changes
  useEffect(() => {
    setImgError(false);
  }, [audioState.coverArtUrl]);

  const goScreen = (next: EvolutionScreen) => {
    if (!isPowerOn) return;
    if (next !== currentScreen) {
      setPrevScreen(currentScreen);
      setCurrentScreen(next);
    }
  };

  const handleBack = () => {
    if (!isPowerOn) return;
    setCurrentScreen(prevScreen === currentScreen ? 'home' : prevScreen);
  };

  const handleCycleDayNight = () => {
    if (!isPowerOn) return;
    setBrightness((b) => (b >= 95 ? 70 : b >= 65 ? 45 : 100));
    audioEngine.playDeckRotaryTick();
  };

  // Right-side Chrome-Ringed Rotary Volume / Power Knob
  const handleVolumeKnobMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startVol = audioEngine.getState().volume;
    let dragged = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (Math.abs(deltaY) > 4) dragged = true;
      if (dragged && isPowerOn) {
        const nextVol = Math.max(
          0,
          Math.min(1, Math.round((startVol + deltaY * 0.005) * 100) / 100)
        );
        if (nextVol !== audioEngine.getState().volume) {
          audioEngine.setVolume(nextVol);
        }
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (!dragged && onTogglePower) {
        onTogglePower();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleVolumeWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    const cur = audioEngine.getState().volume;
    const delta = e.deltaY < 0 ? 0.02 : -0.02;
    const nextVol = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (nextVol !== cur) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPowerOn || !progressBarRef.current || !audioState.duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioEngine.seek(pct * audioState.duration);
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'bt') {
      mediaBridge.prev();
    } else if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
    }
  };

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'bt') {
      mediaBridge.next();
    } else if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const progressPct = audioState.duration
    ? Math.min(100, (audioState.currentTime / audioState.duration) * 100)
    : 0;

  return (
    /* Outer Thick Satin-Silver / Chrome Shield Surround */
    <div
      className="w-[780px] h-[540px] p-[9px] select-none font-sans relative shadow-[0_32px_80px_rgba(0,0,0,0.96)]"
      style={{
        borderRadius: '38px 38px 54px 54px / 28px 28px 46px 46px',
        background:
          'linear-gradient(155deg, #d6dae0 0%, #9ea4ae 28%, #6d737d 55%, #b6bcc6 82%, #7c828d 100%)',
      }}
    >
      {/* Inner Curved Piano-Black (#08090B) Console Shield Fascia */}
      <div
        className="w-full h-full bg-[#08090B] flex flex-col justify-between px-4 py-3 relative overflow-hidden border border-black"
        style={{
          borderRadius: '30px 30px 46px 46px / 22px 22px 38px 38px',
          boxShadow: 'inset 0 2px 10px rgba(255,255,255,0.12), inset 0 -6px 16px rgba(0,0,0,0.95)',
        }}
      >
        {/* Piano-Black Glossy Glass Reflection */}
        <div className="absolute inset-0 bg-[linear-gradient(122deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.015)_32%,transparent_52%,transparent_100%)] pointer-events-none" />

        {/* ========================================================= */}
        {/* TOP-CENTER DUAL SWITCH BLOCK: HAZARD (△) & DOOR LOCK (🔒) */}
        {/* ========================================================= */}
        <div className="relative z-10 flex items-center justify-center pb-2">
          <div className="h-[28px] w-[142px] rounded-full bg-gradient-to-b from-[#1f2228] to-[#111317] border border-zinc-700/90 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_3px_8px_rgba(0,0,0,0.85)] grid grid-cols-2 divide-x divide-black overflow-hidden">
            {/* Hazard Flasher (Red Triangle) */}
            <button
              onClick={() => setIsHazardOn((v) => !v)}
              className={`flex items-center justify-center cursor-pointer transition-colors ${
                isHazardOn ? 'bg-red-950/80' : 'hover:bg-zinc-800/70'
              }`}
              title="Dörtlü Flaşör"
            >
              <span
                className={`text-sm leading-none ${
                  isHazardOn
                    ? 'text-red-500 animate-pulse drop-shadow-[0_0_8px_#ef4444]'
                    : 'text-red-500/80'
                }`}
              >
                △
              </span>
            </button>

            {/* Central Door Lock */}
            <button
              onClick={() => setIsDoorsLocked((v) => !v)}
              className={`flex items-center justify-center cursor-pointer transition-colors ${
                isDoorsLocked ? 'bg-amber-950/70 text-amber-400' : 'text-zinc-400 hover:bg-zinc-800/70'
              }`}
              title="Merkezi Kilit"
            >
              {isDoorsLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MAIN CONSOLE BODY: LEFT SENSOR | 7" TOUCHSCREEN | RIGHT HW */}
        {/* ========================================================= */}
        <div className="relative z-10 flex-1 flex items-center justify-between gap-3.5 min-h-0 pb-2">
          {/* LEFT EDGE: Small Recessed Sensor / Microphone Ring ONLY */}
          <div className="w-[34px] flex flex-col items-center justify-center shrink-0">
            <div
              className="w-5 h-5 rounded-full bg-[#0c0d10] border border-zinc-700/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] flex items-center justify-center"
              title="Ortam Işık Sensörü / Mikrofon"
            >
              <div className="w-2 h-2 rounded-full bg-zinc-900 border border-zinc-600/50" />
            </div>
          </div>

          {/* CENTER: 7-INCH LG MEDIANAV EVOLUTION TOUCHSCREEN */}
          <div
            className="flex-1 h-full bg-[#0a0c10] rounded-xl border-[3px] border-[#1f2229] shadow-[inset_0_2px_16px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden transition-[filter] duration-150"
            style={{ filter: isPowerOn ? `brightness(${brightness}%)` : 'none' }}
          >
            {isPowerOn ? (
              <>
                {/* Screen Top Bar: Left Night/Day Moon Icon | Right Live Clock */}
                <div className="h-9 px-3 bg-gradient-to-b from-[#1e222b] to-[#12151b] border-b border-zinc-700/70 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCycleDayNight}
                      className="w-6 h-6 rounded-md bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-600/80 flex items-center justify-center text-amber-300 cursor-pointer"
                      title={`Ekran Parlaklığı (%${brightness}) — Gece/Gündüz Değiştir`}
                    >
                      {brightness <= 50 ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    </button>
                    <span className="text-[11px] font-mono font-bold text-zinc-300 tracking-wider">
                      {currentScreen === 'home'
                        ? 'MEDIANAV EVOLUTION'
                        : currentScreen === 'radio'
                        ? 'RADYO'
                        : currentScreen === 'media'
                        ? 'MEDYA'
                        : currentScreen === 'phone'
                        ? 'TELEFON'
                        : currentScreen === 'eco'
                        ? 'DRIVING ECO²'
                        : currentScreen === 'navigation'
                        ? 'NAVİGASYON'
                        : 'AYARLAR'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs font-mono">
                    <span className="text-[10px] text-zinc-400">
                      VOL {Math.round(audioState.volume * 31)}
                    </span>
                    <span className="font-bold text-white">{currentTimeStr}</span>
                  </div>
                </div>

                {/* Screen Main Body */}
                <div className="flex-1 p-3.5 bg-gradient-to-b from-[#12151c] via-[#0b0e14] to-[#07090d] flex flex-col justify-between overflow-hidden">
                  {/* HOME: ICONIC 2x3 EVOLUTION COLORED TILES */}
                  {currentScreen === 'home' && (
                    <div className="flex-1 grid grid-cols-3 grid-rows-2 gap-3 animate-fadeIn">
                      <button
                        onClick={() => {
                          goScreen('radio');
                          if (isPowerOn && audioState.source !== 'radio') {
                            audioEngine.selectStation(selectedStationIndex);
                          }
                        }}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(0,180,204,0.88) 0%, #008B9E 52%, #005866 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Radio className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Radyo
                        </span>
                      </button>

                      <button
                        onClick={() => goScreen('media')}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(171,71,188,0.9) 0%, #8E24AA 52%, #5A126E 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Music className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Medya
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          goScreen('phone');
                          audioEngine.enterBtMode();
                        }}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(66,165,245,0.88) 0%, #1976D2 52%, #0D4782 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Phone className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Telefon / BT
                        </span>
                      </button>

                      <button
                        onClick={() => goScreen('eco')}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(156,204,101,0.9) 0%, #7CB342 52%, #4B7023 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Leaf className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Driving Eco²
                        </span>
                      </button>

                      <button
                        onClick={() => goScreen('navigation')}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(239,83,80,0.88) 0%, #C62828 52%, #7F1515 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Navigation className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Nav
                        </span>
                      </button>

                      <button
                        onClick={() => goScreen('settings')}
                        className="rounded-xl border border-white/25 flex flex-col items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer relative overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(245,176,65,0.9) 0%, #D9820B 52%, #8A5004 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_48%)] pointer-events-none" />
                        <Settings className="w-9 h-9 text-white drop-shadow" />
                        <span className="text-sm font-black text-white tracking-wide drop-shadow">
                          Ayarlar
                        </span>
                      </button>
                    </div>
                  )}

                  {/* RADYO SCREEN */}
                  {currentScreen === 'radio' && (
                    <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-[#00bcd4] tracking-wider">
                              FM RDS
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                                audioState.radioStatus === 'live'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : audioState.radioStatus === 'connecting'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                                  : audioState.radioStatus === 'error'
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                              }`}
                            >
                              {audioState.radioStatus === 'live'
                                ? audioState.radioUsingFallback
                                  ? 'CANLI (Yedek)'
                                  : 'CANLI'
                                : audioState.radioStatus === 'connecting'
                                ? 'Bağlanıyor...'
                                : audioState.radioStatus === 'error'
                                ? 'Yayın Hatası'
                                : 'HAZIR'}
                            </span>
                          </div>
                          <div className="text-3xl font-black text-white mt-0.5 truncate">
                            {currentStation?.name}
                          </div>
                          <div className="text-lg font-mono font-bold text-[#26c6da]">
                            {currentStation?.frequency} MHz
                          </div>
                          <MarqueeText
                            text={currentStation?.rdsText || 'Renault RDS'}
                            className="text-[11px] font-mono text-zinc-400 mt-1"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => audioEngine.prevStation()}
                            className="w-9 h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => audioEngine.togglePlay()}
                            className="w-10 h-9 rounded-lg bg-[#008B9E] hover:bg-[#00a5bb] text-white flex items-center justify-center cursor-pointer"
                          >
                            {audioState.isPlaying ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => audioEngine.nextStation()}
                            className="w-9 h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {RADIO_STATIONS.slice(0, 8).map((st, idx) => (
                          <button
                            key={st.id}
                            onClick={() => audioEngine.selectStation(idx)}
                            className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                              selectedStationIndex === idx && audioState.source === 'radio'
                                ? 'bg-[#008B9E]/35 border-[#26c6da] text-white'
                                : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                            }`}
                          >
                            <div className="text-[9.5px] font-mono text-[#26c6da] font-bold">
                              {st.frequency}
                            </div>
                            <div className="text-[11px] font-bold truncate">{st.name}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MEDYA SCREEN */}
                  {currentScreen === 'media' && (
                    <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                      <div className="flex items-center gap-4 my-auto">
                        <div className="w-28 h-28 rounded-xl bg-zinc-900 border-2 border-[#8E24AA]/60 flex items-center justify-center overflow-hidden shadow-2xl shrink-0">
                          {audioState.coverArtUrl && !imgError ? (
                            <img
                              src={audioState.coverArtUrl}
                              alt="Album Art"
                              onError={() => setImgError(true)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2a0c33] to-zinc-950">
                              <Disc
                                className={`w-11 h-11 text-[#ce93d8] ${
                                  audioState.isPlaying && audioState.source === 'local'
                                    ? 'animate-[spin_8s_linear_infinite]'
                                    : ''
                                }`}
                              />
                              <span className="text-[8.5px] font-mono text-zinc-400 mt-1">
                                USB / FLAC
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          {audioState.source === 'local' || audioState.source === 'bt' ? (
                            <>
                              <MarqueeText
                                text={
                                  audioState.trackTitle ||
                                  (audioState.source === 'bt' ? 'BT Audio Bekleniyor' : 'Yerel Parça')
                                }
                                className="text-xl font-black text-white"
                              />
                              <MarqueeText
                                text={
                                  audioState.source === 'bt'
                                    ? `${audioState.artist || 'Spotify / YT Music'} • ${mediaBridge.getProviderLabel(
                                        audioState.btProvider,
                                        audioState.btAppName
                                      )}`
                                    : `${audioState.artist || 'Sanatçı'} • ${audioState.album || 'Albüm'}`
                                }
                                className="text-xs text-[#ce93d8] mt-1"
                              />
                            </>
                          ) : (
                            <>
                              <div className="text-lg font-black text-white">USB BEKLENİYOR</div>
                              <p className="text-xs text-zinc-400 mt-1">
                                Sağdaki USB portuna veya aşağıdaki Liste butonuna tıklayın.
                              </p>
                            </>
                          )}

                          {/* Interactive Seek Bar */}
                          <div className="mt-3">
                            <div className="flex justify-between text-[10px] font-mono text-zinc-400 mb-1">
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
                              className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden cursor-pointer border border-zinc-700"
                            >
                              <div
                                className="h-full bg-[#ab47bc] transition-all duration-100 rounded-full"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mt-3">
                            <button
                              onClick={handlePrev}
                              className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                            >
                              <SkipBack className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => audioEngine.togglePlay()}
                              className="w-10 h-8 rounded-lg bg-[#8E24AA] hover:bg-[#a02cc0] text-white flex items-center justify-center cursor-pointer"
                            >
                              {audioState.isPlaying ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={handleNext}
                              className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                            >
                              <SkipForward className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={onOpenLoader}
                              className="ml-auto px-3 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-[#8E24AA]/60 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5 text-[#ce93d8]" />
                              <span>Liste / USB</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TELEFON / BLUETOOTH AUDIO STREAMING SCREEN */}
                  {currentScreen === 'phone' && (
                    <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                      {audioState.btConnected ? (
                        <div className="flex items-center gap-4 my-auto">
                          <div className="w-28 h-28 rounded-xl bg-zinc-900 border-2 border-[#1976D2]/70 flex items-center justify-center overflow-hidden shadow-2xl shrink-0">
                            {audioState.coverArtUrl && !imgError ? (
                              <img
                                src={audioState.coverArtUrl}
                                alt="Album Art"
                                onError={() => setImgError(true)}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Bluetooth className="w-11 h-11 text-[#42a5f5]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="px-2 py-0.5 rounded bg-[#1976D2]/25 border border-[#42a5f5]/50 text-[10px] font-mono font-bold text-[#90caf9]">
                                {mediaBridge.getProviderLabel(
                                  audioState.btProvider,
                                  audioState.btAppName
                                )}
                              </span>
                              <span className="text-[10px] font-mono text-emerald-400">
                                {audioState.isPlaying ? '● OYNATILIYOR' : 'DURAKLATILDI'}
                              </span>
                            </div>
                            <MarqueeText
                              text={audioState.trackTitle || 'BT Stream'}
                              className="text-xl font-black text-white"
                            />
                            <MarqueeText
                              text={`${audioState.artist || ''} ${
                                audioState.album ? `• ${audioState.album}` : ''
                              }`}
                              className="text-xs text-[#90caf9] mt-0.5"
                            />
                            <div className="flex items-center gap-2 mt-3">
                              <button
                                onClick={() => mediaBridge.prev()}
                                className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                              >
                                <SkipBack className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => mediaBridge.togglePlay()}
                                className="w-11 h-8 rounded-lg bg-[#1976D2] hover:bg-[#1e88e5] text-white flex items-center justify-center cursor-pointer"
                              >
                                {audioState.isPlaying ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => mediaBridge.next()}
                                className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white flex items-center justify-center cursor-pointer"
                              >
                                <SkipForward className="w-4 h-4" />
                              </button>
                              <div className="ml-auto text-[10px] font-mono text-zinc-400">
                                {Math.floor(audioState.currentTime / 60)}:
                                {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                                {Math.floor(audioState.duration / 60)}:
                                {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center gap-2.5 text-center">
                          <div className="w-14 h-14 rounded-2xl bg-[#1976D2]/25 border border-[#42a5f5]/50 flex items-center justify-center text-[#42a5f5]">
                            <Bluetooth className="w-7 h-7" />
                          </div>
                          <div className="text-base font-black text-white">
                            Spotify veya YouTube Music açık değil
                          </div>
                          <p className="text-xs text-zinc-400 max-w-sm">
                            {audioState.btStatusMessage ||
                              'Canlı şarkı adı, albüm kapağı ve direksiyon/teyp kontrolü için Spotify veya YouTube Music uygulamasını başlatın.'}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <button
                              onClick={() => void mediaBridge.openProvider('spotify')}
                              className="px-3 py-1.5 rounded-lg bg-[#1DB954]/20 hover:bg-[#1DB954]/30 border border-[#1DB954]/50 text-[#4ade80] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Spotify Başlat</span>
                            </button>
                            <button
                              onClick={() => void mediaBridge.openProvider('ytmusic')}
                              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>YouTube Music Başlat</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DRIVING ECO² SCREEN */}
                  {currentScreen === 'eco' && (
                    <div className="flex-1 flex flex-col justify-between animate-fadeIn">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                        <div className="flex items-center gap-2">
                          <Leaf className="w-5 h-5 text-[#7CB342]" />
                          <span className="text-sm font-black text-white">
                            Driving Eco² • Ses &amp; Sürüş Özeti
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#7CB342]/20 text-[#aed581] border border-[#7CB342]/50">
                          ECO SKOR: 92 / 100
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 my-auto">
                        <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-[#aed581]">SES ÇIKIŞI</div>
                          <div className="text-lg font-mono font-black text-white mt-1">
                            %{Math.round(audioState.volume * 100)}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-0.5">
                            DSP: {audioState.currentPreset}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-[#aed581]">AKTİF KAYNAK</div>
                          <div className="text-sm font-bold text-white mt-1 truncate">
                            {audioState.source === 'radio'
                              ? currentStation?.name
                              : audioState.source === 'local'
                              ? audioState.trackTitle
                              : 'Bekleme'}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-0.5">
                            {audioState.isPlaying ? 'Aktif Akış' : 'Duraklatıldı'}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-[#aed581]">LOUDNESS / EQ</div>
                          <div className="text-sm font-bold text-white mt-1">
                            {audioState.loudness ? 'ISO AÇIK' : 'STANDART'}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-0.5">
                            Sub-Bass: {audioState.subBassBoost ? 'ON' : 'OFF'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* NAV SCREEN */}
                  {currentScreen === 'navigation' && (
                    <div className="flex-1 flex flex-col justify-between relative animate-fadeIn">
                      <div className="absolute inset-0 bg-[#0d141f] rounded-lg border border-zinc-800 flex items-center justify-center pointer-events-none overflow-hidden">
                        <div className="w-[120%] h-[120%] opacity-20 bg-[radial-gradient(#ef5350_1px,transparent_1px)] bg-[size:16px_16px]" />
                        <Compass
                          className={`w-36 h-36 text-[#ef5350]/15 ${
                            audioState.isPlaying ? 'animate-[spin_24s_linear_infinite]' : ''
                          }`}
                        />
                      </div>

                      <div className="relative z-10 p-3 rounded-xl bg-zinc-900/90 border border-zinc-700 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-mono text-[#ef5350] font-bold">
                            NAVİGASYON • BÖLÜNMÜŞ MEDYA
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            {audioState.source === 'radio'
                              ? `${currentStation?.name} (${currentStation?.frequency} MHz)`
                              : audioState.source === 'local'
                              ? `${audioState.trackTitle} — ${audioState.artist}`
                              : 'Aktif yayın yok'}
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            goScreen(audioState.source === 'local' ? 'media' : 'radio')
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#C62828] hover:bg-[#d32f2f] text-white text-xs font-bold cursor-pointer"
                        >
                          Medyaya Dön
                        </button>
                      </div>

                      <div className="relative z-10 w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            audioState.source === 'radio' && audioState.isPlaying
                              ? 'bg-[#ef5350] w-full animate-pulse'
                              : 'bg-[#ef5350]'
                          }`}
                          style={
                            audioState.source === 'local' ? { width: `${progressPct}%` } : undefined
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* AYARLAR SCREEN */}
                  {currentScreen === 'settings' && (
                    <div className="flex-1 grid grid-cols-2 gap-2.5 my-auto animate-fadeIn">
                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-zinc-300 font-bold">Balans (L/R)</span>
                          <span className="text-[#f5b041]">
                            {Math.abs(audioState.balance) < 0.05
                              ? 'ORTA'
                              : audioState.balance < 0
                              ? `L ${Math.round(Math.abs(audioState.balance) * 100)}%`
                              : `R ${Math.round(audioState.balance * 100)}%`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="-1"
                          max="1"
                          step="0.05"
                          value={audioState.balance}
                          onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
                          className="w-full h-1.5 bg-zinc-700 rounded cursor-pointer accent-[#D9820B]"
                        />
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-zinc-300 font-bold">Ekran Parlaklığı</span>
                          <span className="text-[#f5b041]">%{brightness}</span>
                        </div>
                        <input
                          type="range"
                          min="45"
                          max="100"
                          step="5"
                          value={brightness}
                          onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                          className="w-full h-1.5 bg-zinc-700 rounded cursor-pointer accent-[#D9820B]"
                        />
                      </div>

                      <button
                        onClick={() => audioEngine.setLoudness(!audioState.loudness)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                          audioState.loudness
                            ? 'bg-[#D9820B]/20 border-[#D9820B] text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <span>Loudness</span>
                        <span className="font-mono text-[10px]">
                          {audioState.loudness ? 'AÇIK' : 'KAPALI'}
                        </span>
                      </button>

                      <button
                        onClick={() => audioEngine.setFmStatic(!audioState.fmStaticEnabled)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                          audioState.fmStaticEnabled
                            ? 'bg-[#D9820B]/20 border-[#D9820B] text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <span>FM Parazit Efekti</span>
                        <span className="font-mono text-[10px]">
                          {audioState.fmStaticEnabled ? 'AÇIK' : 'KAPALI'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Iconic LG Bottom Tab Bar (Visible on all sub-screens) */}
                {currentScreen !== 'home' && (
                  <div className="h-10 px-2 bg-gradient-to-t from-[#0d1015] to-[#1a1f28] border-t border-zinc-700/80 flex items-center justify-between gap-2 shrink-0">
                    <button
                      onClick={() => goScreen('home')}
                      className="px-3 h-7 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5 text-amber-400" />
                      <span>Ana Menü</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          goScreen('radio');
                          if (isPowerOn && audioState.source !== 'radio') {
                            audioEngine.selectStation(selectedStationIndex);
                          }
                        }}
                        className="px-2.5 h-7 rounded-md bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10px] font-bold cursor-pointer"
                      >
                        Radyo
                      </button>
                      <button
                        onClick={() => goScreen('media')}
                        className="px-2.5 h-7 rounded-md bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10px] font-bold cursor-pointer"
                      >
                        Medya
                      </button>
                      <button
                        onClick={() => {
                          goScreen('phone');
                          audioEngine.enterBtMode();
                        }}
                        className="px-2.5 h-7 rounded-md bg-[#1976D2]/30 hover:bg-[#1976D2]/45 border border-[#42a5f5]/50 text-[#90caf9] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Bluetooth className="w-3 h-3" />
                        <span>BT Audio</span>
                      </button>
                      <button
                        onClick={onOpenEqualizer}
                        className="px-2.5 h-7 rounded-md bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-amber-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Sliders className="w-3 h-3" />
                        <span>Ses / EQ</span>
                      </button>
                    </div>

                    <button
                      onClick={handleBack}
                      className="px-3 h-7 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Geri</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center bg-[#040507] gap-1">
                <span className="text-3xl font-mono font-light text-zinc-700 tracking-widest">
                  {currentTimeStr}
                </span>
                <span className="text-[10px] font-mono text-zinc-800 tracking-widest">
                  RENAULT MEDIANAV
                </span>
              </div>
            )}
          </div>

          {/* RIGHT EDGE: Chrome-Ringed Rotary Volume/Power + Vertical USB & 3.5mm AUX Block */}
          <div className="w-[74px] flex flex-col items-center justify-center gap-6 shrink-0">
            {/* Chrome-Ringed Rotary Volume / Power Knob */}
            <div className="flex flex-col items-center gap-1">
              <div
                onMouseDown={handleVolumeKnobMouseDown}
                onWheel={handleVolumeWheel}
                className="w-[58px] h-[58px] rounded-full p-[3px] bg-gradient-to-b from-zinc-200 via-zinc-500 to-zinc-800 shadow-[0_6px_16px_rgba(0,0,0,0.95)] cursor-ns-resize flex items-center justify-center"
                style={{
                  transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                  transition: 'transform 0.05s ease-out',
                }}
                title="Sürükle / Tekerlek: Ses | Tıkla: Güç (Aç / Kapat)"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#23262d] to-[#111317] flex items-center justify-center relative">
                  <Power
                    className={`w-4 h-4 ${
                      isPowerOn
                        ? 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                        : 'text-zinc-600'
                    }`}
                  />
                  <div className="absolute top-1 w-1 h-1.5 bg-zinc-200 rounded-full pointer-events-none" />
                </div>
              </div>
              <span className="text-[8px] font-mono text-zinc-500 tracking-widest">VOL</span>
            </div>

            {/* Vertical Single Recessed Port Module: USB Type-A (top) + 3.5mm AUX (bottom) */}
            <div className="w-[46px] py-3 rounded-xl bg-[#050608] border border-zinc-800 shadow-[inset_0_3px_8px_rgba(0,0,0,0.98)] flex flex-col items-center gap-3.5">
              {/* USB Type-A Port with Activity LED */}
              <button
                onClick={() => isPowerOn && onOpenLoader()}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title="USB Type-A — Yerel Dosya / Klasör Yükle"
              >
                <div className="flex items-center gap-1">
                  <div className="w-[14px] h-[28px] rounded-[2px] bg-[#14161a] border border-zinc-500 group-hover:border-cyan-400 flex items-center justify-end pr-[2px] shadow-inner transition-colors">
                    <div className="w-[4px] h-[20px] bg-zinc-700 group-hover:bg-cyan-400/70 rounded-[1px]" />
                  </div>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      audioState.source === 'local' && isPowerOn
                        ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                        : 'bg-zinc-800'
                    }`}
                  />
                </div>
                <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-zinc-300">
                  USB
                </span>
              </button>

              {/* 3.5mm AUX Jack */}
              <button
                onClick={() => isPowerOn && onOpenLoader()}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title="3.5mm AUX Girişi"
              >
                <div className="w-5 h-5 rounded-full bg-zinc-800 border-2 border-zinc-500 group-hover:border-zinc-300 flex items-center justify-center shadow-inner">
                  <div className="w-2.5 h-2.5 rounded-full bg-black" />
                </div>
                <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-zinc-300">
                  AUX
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Clio4MediaNavUnit;
