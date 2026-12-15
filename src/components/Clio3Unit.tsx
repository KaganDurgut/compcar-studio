/**
 * CompCar Studio - Renault Clio 3 Unit (Update List — 440x490)
 * Authentic Split-Screen Renault Architecture:
 * - Top separate amber/orange (#FF6B00) segment LCD display (Affichage Déporté: frequency/track, clock, temp).
 * - Dynamic source indicator (FM STEREO / USB-FLAC / AUX-STANDBY) — zero static Dolby placeholder.
 * - Bottom compact 1-DIN Renault Update List faceplate: SRC, <<, >>, 1–6 presets, EQ,
 *   draggable/wheel rotary volume dial + tactile +/- volume buttons.
 */

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Sliders,
  Power,
  Clock,
  Thermometer,
  Plus,
  Minus,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface Clio3UnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

export const Clio3Unit: React.FC<Clio3UnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [currentTimeStr, setCurrentTimeStr] = useState('14:35');

  const selectedStationIndex = audioState.currentStationIndex;
  const isLocalLoaded = audioState.source === 'local';

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setCurrentTimeStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
    }
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
    }
  };

  const handleSourceCycle = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'radio') {
      onOpenLoader();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const handleStepVolume = (delta: number) => {
    if (!isPowerOn) return;
    const cur = audioEngine.getState().volume;
    const nextVol = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (nextVol !== cur) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const handleVolumeDragStart = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    const startVol = audioEngine.getState().volume;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      const nextVol = Math.max(
        0,
        Math.min(1, Math.round((startVol + deltaY * 0.005) * 100) / 100)
      );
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

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const dynamicFormatBadge =
    audioState.source === 'radio'
      ? 'FM STEREO'
      : audioState.source === 'local'
      ? 'USB / FLAC'
      : 'AUX / STANDBY';

  return (
    <div className="w-[440px] h-[490px] flex flex-col justify-between select-none">
      {/* ========================================================= */}
      {/* 1. TOP DASHBOARD AMBER (#FF6B00) SEGMENT LCD (AFFICHAGE)  */}
      {/* ========================================================= */}
      <div className="w-full h-[155px] bg-gradient-to-b from-[#1b1c1e] to-[#121314] rounded-t-2xl border-2 border-zinc-700/80 p-3 shadow-xl flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-700/10 via-transparent to-transparent pointer-events-none" />

        {/* Ambient Top Bar: Clock, Renault RDS & Exterior Temp */}
        <div className="flex items-center justify-between text-[#FF6B00] border-b border-[#FF6B00]/25 pb-1 z-10 font-mono text-xs">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span className="font-bold tracking-wider">{currentTimeStr}</span>
          </div>

          <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 bg-[#FF6B00]/10 rounded border border-[#FF6B00]/30">
            AFFICHAGE DÉPORTÉ
          </span>

          <div className="flex items-center gap-1">
            <Thermometer className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span className="font-bold">22°C</span>
          </div>
        </div>

        {/* Center Amber (#FF6B00) Segment LCD Screen */}
        <div className="flex-1 my-1.5 bg-[#1a0a00] rounded border border-[#FF6B00]/45 p-2 flex flex-col justify-center items-center shadow-inner relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,107,0,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,107,0,0.06)_1px,transparent_1px)] bg-[size:3px_3px] pointer-events-none" />

          {isPowerOn ? (
            <div className="z-10 text-center w-full">
              {audioState.source === 'radio' ? (
                <>
                  <div className="text-2xl font-black font-mono tracking-wider text-[#FF6B00] drop-shadow-[0_0_8px_rgba(255,107,0,0.75)]">
                    <MarqueeText text={currentStation?.name || 'POWER FM'} />
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-mono text-[#ff944d] mt-0.5">
                    <span>FM {currentStation?.frequency || '100.0'} MHz</span>
                    <span className="text-[10px] px-1 bg-[#FF6B00]/20 rounded">AF</span>
                    <span className="text-[10px] px-1 bg-[#FF6B00]/20 rounded">RDS</span>
                  </div>
                </>
              ) : isLocalLoaded ? (
                <>
                  <div className="text-lg font-black font-mono tracking-wider text-[#FF6B00] drop-shadow-[0_0_8px_rgba(255,107,0,0.75)]">
                    <MarqueeText text={audioState.trackTitle || 'Track'} />
                  </div>
                  <div className="text-xs font-mono text-[#ff944d]">
                    <MarqueeText text={`${audioState.artist || 'Artist'} • ${audioState.album || 'USB'}`} />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="text-xl font-mono font-bold tracking-widest text-[#FF6B00] drop-shadow-[0_0_6px_rgba(255,107,0,0.65)]">
                    UPDATE LIST
                  </div>
                  <span className="text-[10px] font-mono text-[#ff944d]/80 mt-1">
                    PRESS [SRC] OR PRESET 1–6
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center z-10">
              <span className="text-lg font-mono text-[#5c2700] tracking-widest">{currentTimeStr}</span>
              <span className="text-[9px] font-mono text-[#471e00] tracking-widest">STANDBY</span>
            </div>
          )}
        </div>

        {/* Dynamic Lower Amber Status Bar */}
        <div className="flex items-center justify-between text-[10px] font-mono text-[#ff944d] z-10">
          <span>VOL {Math.round(audioState.volume * 32)}</span>
          <span>EQ: {audioState.currentPreset}</span>
          <span className="font-bold text-[#FF6B00]">{dynamicFormatBadge}</span>
        </div>
      </div>

      {/* Dashboard Divider */}
      <div className="h-2.5 bg-gradient-to-b from-zinc-900 to-zinc-950 border-x-2 border-zinc-800" />

      {/* ========================================================= */}
      {/* 2. BOTTOM 1-DIN RENAULT UPDATE LIST HEAD UNIT             */}
      {/* ========================================================= */}
      <div className="w-full h-[322px] bg-[#1a1b1d] rounded-b-2xl border-2 border-zinc-700/80 p-4 shadow-2xl flex flex-col justify-between relative">
        <div className="absolute inset-0 rounded-b-2xl border border-white/5 pointer-events-none" />

        {/* Header & Media Loading Slot */}
        <div className="relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black tracking-wider text-zinc-200 font-sans">
              RENAULT
            </span>
            <span className="text-[10px] font-mono text-zinc-500 tracking-wider">
              UPDATE LIST • 4×15W
            </span>
            <button
              onClick={() => onTogglePower && onTogglePower()}
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                isPowerOn
                  ? 'bg-[#3b1800] text-[#FF6B00] border-[#FF6B00]/80 shadow-[0_0_8px_rgba(255,107,0,0.4)]'
                  : 'bg-zinc-800 text-zinc-500 border-zinc-700'
              }`}
              title="Aç / Kapat"
            >
              <Power className="w-3 h-3" />
            </button>
          </div>

          {/* Clickable Media / CD / Cassette Window */}
          <div
            onClick={() => isPowerOn && onOpenLoader()}
            className="group w-full h-[88px] bg-[#0d0e10] rounded-xl border-2 border-zinc-700/80 hover:border-[#FF6B00]/80 transition-all cursor-pointer p-2.5 flex flex-col justify-between relative overflow-hidden shadow-inner"
            title="Yerel Medya / USB Dosyası Yüklemek İçin Tıklayın"
          >
            <div className="flex items-center justify-between px-5 pt-0.5">
              {/* Left Reel */}
              <div
                className={`w-9 h-9 rounded-full border-2 border-zinc-600 bg-zinc-900 flex items-center justify-center relative shadow-md ${
                  audioState.isPlaying && isLocalLoaded ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '3s' }}
              >
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-800 border border-zinc-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                </div>
                <div className="absolute w-1 h-2.5 bg-zinc-500 rounded-sm" />
                <div className="absolute w-2.5 h-1 bg-zinc-500 rounded-sm" />
              </div>

              {/* Dynamic Loaded State Indicator */}
              <div className="w-28 h-7 bg-zinc-950 rounded border border-zinc-700 flex items-center justify-center overflow-hidden px-1.5">
                {isLocalLoaded ? (
                  <span className="text-[9px] font-mono text-[#FF6B00] font-bold tracking-wider truncate">
                    {audioState.isPlaying ? 'USB PLAYING' : 'USB PAUSED'}
                  </span>
                ) : (
                  <span className="text-[8.5px] font-mono text-zinc-500 group-hover:text-[#FF6B00] transition-colors">
                    LOAD USB / CD
                  </span>
                )}
              </div>

              {/* Right Reel */}
              <div
                className={`w-9 h-9 rounded-full border-2 border-zinc-600 bg-zinc-900 flex items-center justify-center relative shadow-md ${
                  audioState.isPlaying && isLocalLoaded ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '3s' }}
              >
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-800 border border-zinc-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                </div>
                <div className="absolute w-1 h-2.5 bg-zinc-500 rounded-sm" />
                <div className="absolute w-2.5 h-1 bg-zinc-500 rounded-sm" />
              </div>
            </div>

            <div className="w-full h-1 bg-zinc-800 rounded-full group-hover:bg-[#FF6B00]/50 transition-colors" />
          </div>
        </div>

        {/* 1–6 Preset Buttons */}
        <div className="grid grid-cols-6 gap-2 my-1.5">
          {[1, 2, 3, 4, 5, 6].map((presetNum, idx) => {
            const isCurrent = audioState.source === 'radio' && selectedStationIndex === idx;
            return (
              <button
                key={presetNum}
                onClick={() => {
                  if (!isPowerOn) return;
                  if (RADIO_STATIONS[idx]) {
                    audioEngine.selectStation(idx);
                  }
                }}
                className={`h-8 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center shadow-sm cursor-pointer ${
                  isCurrent
                    ? 'bg-[#FF6B00]/20 text-[#FF6B00] border-[#FF6B00] shadow-[0_0_8px_rgba(255,107,0,0.35)]'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                }`}
              >
                {presetNum}
              </button>
            );
          })}
        </div>

        {/* Middle Row: SRC, <<, Play/Pause, >>, EQ */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            onClick={handleSourceCycle}
            className="px-2.5 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[#FF6B00] border border-zinc-600 text-[11px] font-mono font-bold shadow cursor-pointer"
            title="Kaynak Değiştir (FM / USB)"
          >
            SRC
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
              title={isLocalLoaded ? 'Önceki Parça' : 'Önceki İstasyon'}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => isPowerOn && audioEngine.togglePlay()}
              className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[#FF6B00] border border-[#FF6B00]/50 flex items-center justify-center shadow cursor-pointer"
              title="Oynat / Duraklat"
            >
              {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleNext}
              className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
              title={isLocalLoaded ? 'Sonraki Parça' : 'Sonraki İstasyon'}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="px-2.5 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-xs font-mono flex items-center gap-1 shadow cursor-pointer"
            title="Ekolayzer"
          >
            <Sliders className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>EQ</span>
          </button>
        </div>

        {/* Bottom Volume Strip: Draggable/Wheel Rotary + Tactile +/- Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
          <button
            onClick={() => handleStepVolume(-0.05)}
            className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
            title="Sesi Azalt (-)"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <div
            onMouseDown={handleVolumeDragStart}
            onWheel={(e) => {
              if (!isPowerOn) return;
              e.preventDefault();
              e.stopPropagation();
              handleStepVolume(e.deltaY < 0 ? 0.02 : -0.02);
            }}
            className="flex items-center gap-2.5 px-3 py-1 rounded-xl bg-zinc-900 border border-zinc-700 cursor-ns-resize"
            title="Sesi Ayarlamak İçin Yukarı/Aşağı Sürükleyin veya Tekerleği Çevirin"
          >
            <div
              className="w-7 h-7 rounded-full bg-gradient-to-tr from-zinc-800 to-zinc-700 border border-zinc-500 flex items-center justify-center relative shadow"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                transition: 'transform 0.05s ease-out',
              }}
            >
              <div className="absolute top-0.5 w-1 h-1.5 bg-[#FF6B00] rounded-full" />
            </div>
            <span className="font-mono text-xs font-bold text-[#FF6B00] w-14 text-center">
              VOL {Math.round(audioState.volume * 32)}
            </span>
          </div>

          <button
            onClick={() => handleStepVolume(0.05)}
            className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
            title="Sesi Artır (+)"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Clio3Unit;
