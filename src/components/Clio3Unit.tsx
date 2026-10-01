/**
 * CompCar Studio - Renault Clio 3 Unit (Update List / Tuner List)
 * Features:
 * - Split-screen architecture: Top dashboard amber dot-matrix display (RDS station & clock/temp)
 * - Bottom in-dash cassette player with authentic mechanical tape animation
 * - Clickable tape slot to load audio files
 * - Authentic OEM standby states: "NO CASSETTE", "TUNER AF", "SEARCHING"
 */

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Radio,
  Sliders,
  Power,
  RotateCw,
  Clock,
  Thermometer,
  Volume2,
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
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);
  const [isTapeLoaded, setIsTapeLoaded] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState('14:35');
  const [externalTemp, setExternalTemp] = useState('22°C');

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source === 'local') {
        setIsTapeLoaded(true);
      }
    });
    return () => unsub();
  }, []);

  // Update clock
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

  const handleNextStation = () => {
    const nextIdx = (selectedStationIndex + 1) % RADIO_STATIONS.length;
    setSelectedStationIndex(nextIdx);
    const station = RADIO_STATIONS[nextIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
  };

  const handlePrevStation = () => {
    const prevIdx = (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    setSelectedStationIndex(prevIdx);
    const station = RADIO_STATIONS[prevIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
  };

  const handleNext = () => {
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      handleNextStation();
    }
  };

  const handlePrev = () => {
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      handlePrevStation();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  return (
    <div className="w-[440px] h-[490px] flex flex-col justify-between select-none">
      {/* ========================================================= */}
      {/* 1. TOP DASHBOARD AMBER DOT-MATRIX DISPLAY (CLIO 3 COCKPIT) */}
      {/* ========================================================= */}
      <div className="w-full h-[150px] bg-gradient-to-b from-[#1b1c1e] to-[#121314] rounded-t-2xl border-2 border-zinc-700/80 p-3 shadow-xl flex flex-col justify-between relative overflow-hidden">
        {/* Amber In-Dash Hood Frame */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-700/10 via-transparent to-transparent pointer-events-none" />

        {/* Ambient Top Bar: Time, Temperature & RDS State */}
        <div className="flex items-center justify-between text-[#ff9800] border-b border-[#ff9800]/20 pb-1 z-10 font-mono text-xs">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#ff9800]" />
            <span className="font-bold tracking-wider">{currentTimeStr}</span>
          </div>

          <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.2 bg-[#ff9800]/10 rounded border border-[#ff9800]/30">
            RENAULT RDS
          </span>

          <div className="flex items-center gap-1">
            <Thermometer className="w-3.5 h-3.5 text-[#ff9800]" />
            <span className="font-bold">{externalTemp}</span>
          </div>
        </div>

        {/* Center Amber LCD Matrix Screen */}
        <div className="flex-1 my-1.5 bg-[#1a0f00] rounded border border-[#ff9800]/40 p-2 flex flex-col justify-center items-center shadow-inner relative overflow-hidden">
          {/* LCD Scanline & Sub-Pixel Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,152,0,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,152,0,0.06)_1px,transparent_1px)] bg-[size:3px_3px] pointer-events-none" />

          {isPowerOn ? (
            <div className="z-10 text-center w-full">
              {audioState.source === 'radio' ? (
                <>
                  <div className="text-2xl font-black font-mono tracking-wider text-[#ff9800] drop-shadow-[0_0_8px_rgba(255,152,0,0.7)]">
                    <MarqueeText text={currentStation?.name || 'POWER FM'} />
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-mono text-[#ffb74d] mt-0.5">
                    <span>FM {currentStation?.frequency || '100.0'} MHz</span>
                    <span className="text-[10px] px-1 bg-[#ff9800]/20 rounded">AF NEWS</span>
                    <span className="text-[10px] px-1 bg-[#ff9800]/20 rounded">TP</span>
                  </div>
                </>
              ) : audioState.source === 'local' ? (
                <>
                  <div className="text-lg font-black font-mono tracking-wider text-[#ff9800] drop-shadow-[0_0_8px_rgba(255,152,0,0.7)]">
                    <MarqueeText text={`TAPE - ${audioState.trackTitle || 'Track'}`} />
                  </div>
                  <div className="text-xs font-mono text-[#ffb74d]">
                    <MarqueeText text={`SIDE A • ${audioState.artist || 'Artist'}`} />
                  </div>
                </>
              ) : (
                // Standby
                <div className="flex flex-col items-center">
                  <div className="text-xl font-mono font-bold tracking-widest text-[#ff9800] drop-shadow-[0_0_6px_rgba(255,152,0,0.6)]">
                    TUNER LIST
                  </div>
                  <span className="text-[10px] font-mono text-[#ffb74d]/70 mt-1">
                    NO CASSETTE
                  </span>
                </div>
              )}
            </div>
          ) : (
            <span className="text-[#5d3b05] font-mono text-xs tracking-widest z-10">
              STANDBY
            </span>
          )}
        </div>

        {/* Lower Amber Status Bar */}
        <div className="flex items-center justify-between text-[10px] font-mono text-[#ffb74d] z-10">
          <span>VOL {Math.round(audioState.volume * 32)}</span>
          <span>SRC: {audioState.source.toUpperCase()}</span>
          <span>DOLBY B NR</span>
        </div>
      </div>

      {/* Spacing / Dashboard Divider */}
      <div className="h-3 bg-gradient-to-b from-zinc-900 to-zinc-950 border-x-2 border-zinc-800" />

      {/* ========================================================= */}
      {/* 2. BOTTOM IN-DASH CASSETTE / RADIO UNIT (UPDATE LIST)     */}
      {/* ========================================================= */}
      <div className="w-full h-[325px] bg-[#1a1b1d] rounded-b-2xl border-2 border-zinc-700/80 p-4 shadow-2xl flex flex-col justify-between relative">
        {/* Soft Bevel Inset */}
        <div className="absolute inset-0 rounded-b-2xl border border-white/5 pointer-events-none" />

        {/* Top Unit Logo & Mechanical Cassette Slot */}
        <div className="relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold tracking-wider text-zinc-300 font-sans">
              RENAULT
            </span>
            <span className="text-[10px] font-mono text-zinc-500 tracking-wider">
              UPDATE LIST / CASSETTE
            </span>
            <button
              onClick={() => onTogglePower && onTogglePower()}
              className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                isPowerOn
                  ? 'bg-amber-950/80 text-amber-400 border-amber-600'
                  : 'bg-zinc-800 text-zinc-500 border-zinc-700'
              }`}
              title="Aç / Kapat"
            >
              <Power className="w-2.5 h-2.5" />
            </button>
          </div>

          {/* Clickable Mechanical Cassette Slot with Realistic Spool Wheels */}
          <div
            onClick={onOpenLoader}
            className="group w-full h-24 bg-[#0d0e10] rounded-xl border-2 border-zinc-700/80 hover:border-amber-500/80 transition-all cursor-pointer p-3 flex flex-col justify-between relative overflow-hidden shadow-inner"
            title="Kaset Takmak / Müzik Yüklemek İçin Tıklayın"
          >
            {/* Cassette Mechanical Slot Window */}
            <div className="flex items-center justify-between px-6 pt-1">
              {/* Left Spool Reel */}
              <div
                className={`w-10 h-10 rounded-full border-2 border-zinc-600 bg-zinc-900 flex items-center justify-center relative shadow-md ${
                  audioState.isPlaying && audioState.source === 'local'
                    ? 'animate-spin'
                    : ''
                }`}
                style={{ animationDuration: '3s' }}
              >
                <div className="w-4 h-4 rounded-full bg-zinc-800 border border-zinc-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                </div>
                {/* Spool Teeth */}
                <div className="absolute w-1 h-3 bg-zinc-500 rounded-sm" />
                <div className="absolute w-3 h-1 bg-zinc-500 rounded-sm" />
              </div>

              {/* Tape Level Window */}
              <div className="w-24 h-7 bg-zinc-950 rounded border border-zinc-700 flex items-center justify-center overflow-hidden">
                {audioState.source === 'local' ? (
                  <div className="flex items-center gap-1 text-[9px] font-mono text-amber-400 font-bold tracking-wider">
                    <span>PLAYING TAPE</span>
                  </div>
                ) : (
                  <span className="text-[8px] font-mono text-zinc-600 group-hover:text-amber-400/80 transition-colors">
                    INSERT CASSETTE
                  </span>
                )}
              </div>

              {/* Right Spool Reel */}
              <div
                className={`w-10 h-10 rounded-full border-2 border-zinc-600 bg-zinc-900 flex items-center justify-center relative shadow-md ${
                  audioState.isPlaying && audioState.source === 'local'
                    ? 'animate-spin'
                    : ''
                }`}
                style={{ animationDuration: '3s' }}
              >
                <div className="w-4 h-4 rounded-full bg-zinc-800 border border-zinc-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                </div>
                <div className="absolute w-1 h-3 bg-zinc-500 rounded-sm" />
                <div className="absolute w-3 h-1 bg-zinc-500 rounded-sm" />
              </div>
            </div>

            {/* Tape Lip */}
            <div className="w-full h-1 bg-zinc-800 rounded-full group-hover:bg-amber-500/40 transition-colors" />
          </div>
        </div>

        {/* Center Physical OEM Button Grid (Radio Station Presets 1-6) */}
        <div className="grid grid-cols-6 gap-2 my-2">
          {[1, 2, 3, 4, 5, 6].map((presetNum, idx) => {
            const isCurrent = audioState.source === 'radio' && selectedStationIndex === idx;
            return (
              <button
                key={presetNum}
                onClick={() => {
                  if (RADIO_STATIONS[idx]) {
                    setSelectedStationIndex(idx);
                    const st = RADIO_STATIONS[idx];
                    audioEngine.playRadioStream(st.streamUrl, st.name, st.frequency);
                  }
                }}
                className={`h-8 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center shadow-sm ${
                  isCurrent
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500 shadow-[0_0_8px_rgba(255,152,0,0.3)]'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700 active:bg-zinc-900'
                }`}
              >
                {presetNum}
              </button>
            );
          })}
        </div>

        {/* Bottom Playback & Volume Control Strip */}
        <div className="flex items-center justify-between pt-1 border-t border-zinc-800">
          {/* Main Playback Tactiles */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => audioEngine.togglePlay()}
              className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow transition-all"
              title="Oynat / Duraklat"
            >
              {audioState.isPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={handlePrev}
              className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow transition-all"
              title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
            >
              <SkipBack className="w-3 h-3" />
            </button>
            <button
              onClick={handleNext}
              className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow transition-all"
              title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
            >
              <SkipForward className="w-3 h-3" />
            </button>
          </div>

          {/* Authentic Clio 3 Rotary Volume Dial */}
          <div
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const step = 0.02;
              const delta = e.deltaY < 0 ? step : -step;
              const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
              if (nextVol !== audioState.volume) {
                audioEngine.setVolume(nextVol);
                audioEngine.playDeckRotaryTick();
              }
            }}
            className="flex items-center gap-2 px-2 py-1 rounded-xl bg-zinc-900 border border-zinc-700 cursor-pointer"
            title="Sesi Ayarlamak İçin Fare Tekerini Çevirin (±2)"
          >
            <div
              className="w-7 h-7 rounded-full bg-gradient-to-tr from-zinc-800 to-zinc-700 border border-zinc-500 flex items-center justify-center relative shadow"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                transition: 'transform 0.05s ease-out',
              }}
            >
              <div className="absolute top-0.5 w-1 h-1.5 bg-amber-400 rounded-full" />
            </div>
            <span className="font-mono text-xs font-bold text-amber-400 w-12 text-center">
              VOL {Math.round(audioState.volume * 32)}
            </span>
          </div>

          {/* Equalizer & Audio Config Button */}
          <button
            onClick={onOpenEqualizer}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-xs font-mono flex items-center gap-1 shadow transition-all cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>EQ</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Clio3Unit;

