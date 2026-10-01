/**
 * CompCar Studio - Volkswagen Polo 6R RCD 310 Component
 * Double-DIN Car Head Unit.
 * Strict Architecture Requirements:
 * - Frame and matrix display strictly locked at 680px minimum width so it NEVER shrinks or distorts
 *   when switching between Radio and CD/Media.
 * - Deep royal blue backlit LCD matrix screen + ruby-red button backlights.
 * - Dual rotary knobs (Left: Power/Volume, Right: Tune/Track).
 * - Clickable horizontal CD slot: loads audio files/folders.
 * - Authentic OEM Standby State: "NO DISC" / "NO CDC".
 */

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Radio,
  Disc,
  Sliders,
  Power,
  Volume2,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface VwPoloUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

export const VwPoloUnit: React.FC<VwPoloUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);
  const [activeMode, setActiveMode] = useState<'RADIO' | 'MEDIA'>('RADIO');

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source === 'local') {
        setActiveMode('MEDIA');
      } else if (s.source === 'radio') {
        setActiveMode('RADIO');
      }
    });
    return () => unsub();
  }, []);

  const handleNextStation = () => {
    const nextIdx = (selectedStationIndex + 1) % RADIO_STATIONS.length;
    setSelectedStationIndex(nextIdx);
    const station = RADIO_STATIONS[nextIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    setActiveMode('RADIO');
  };

  const handlePrevStation = () => {
    const prevIdx = (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    setSelectedStationIndex(prevIdx);
    const station = RADIO_STATIONS[prevIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    setActiveMode('RADIO');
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

  const handleVolumeWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = 0.02; // ±2% step
    const delta = e.deltaY < 0 ? step : -step;
    const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
    if (nextVol !== audioState.volume) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  return (
    // STRICT LOCKED CONTAINER: 680px minimum width, 540px height to prevent shrinking
    <div
      className="w-[680px] min-w-[680px] max-w-[680px] h-[540px] bg-[#1e2024] rounded-2xl border-4 border-[#2b2e35] shadow-[0_25px_60px_rgba(0,0,0,0.95)] p-5 flex flex-col justify-between select-none relative overflow-hidden"
      style={{
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Matte OEM Dashboard Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

      {/* ========================================================= */}
      {/* 1. TOP SECTION: CLICKABLE HORIZONTAL CD SLOT & LOGOS      */}
      {/* ========================================================= */}
      <div className="relative z-10">
        <div className="flex items-center justify-between px-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tracking-widest text-zinc-300 font-sans">
              VOLKSWAGEN
            </span>
            <span className="text-[10px] font-mono text-zinc-500">RCD 310</span>
          </div>

          <span className="text-[9px] font-mono tracking-widest text-zinc-500 uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">
            MP3 &bull; WMA &bull; AUX IN
          </span>
        </div>

        {/* Clickable Horizontal CD Slot */}
        <div
          onClick={onOpenLoader}
          className="group w-full h-4 bg-zinc-950 rounded-full border border-zinc-700/80 hover:border-blue-500/80 transition-all cursor-pointer flex items-center justify-center relative shadow-inner overflow-hidden"
          title="CD Tak / Müzik Dosyası Yükle"
        >
          <div className="w-full h-[2px] bg-zinc-800 group-hover:bg-blue-500/60 transition-colors" />
          <span className="absolute text-[8px] font-mono text-zinc-600 group-hover:text-blue-300 tracking-widest uppercase transition-colors">
            INSERT CD / MP3 DISC
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. ICONIC DEEP ROYAL BLUE BACKLIT LCD MATRIX DISPLAY     */}
      {/* STRICT 680px locked inner layout, zero distortion         */}
      {/* ========================================================= */}
      <div className="relative z-10 w-full h-[230px] rounded-xl bg-[#001038] border-4 border-zinc-800 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] p-4 flex flex-col justify-between overflow-hidden">
        {/* Deep Royal Blue LCD Backlight Glow & Matrix Grid */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(30,64,175,0.45)_0%,rgba(2,6,23,0.9)_100%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:3px_3px] pointer-events-none" />

        {isPowerOn ? (
          <>
            {/* Top LCD Status Strip */}
            <div className="flex items-center justify-between text-blue-300 font-mono text-xs z-10 border-b border-blue-600/30 pb-1">
              <div className="flex items-center gap-3">
                <span className="font-bold tracking-wider">
                  {activeMode === 'RADIO' ? 'FM 1' : 'CD TRACK'}
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-950/80 border border-blue-500/40 text-blue-200">
                  TP
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-950/80 border border-blue-500/40 text-blue-200">
                  RDS
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[10px] text-blue-400 font-mono">
                  VOL {Math.round(audioState.volume * 35)}
                </span>
                <span className="text-[10px] text-blue-400 font-mono">
                  DSP: {audioState.currentPreset}
                </span>
              </div>
            </div>

            {/* Center Royal Blue Information Block */}
            <div className="flex-1 flex flex-col justify-center items-center text-center z-10 py-2">
              {activeMode === 'RADIO' && audioState.source === 'radio' ? (
                <>
                  <div className="text-3xl font-black font-mono tracking-tight text-white drop-shadow-[0_0_12px_rgba(96,165,250,0.8)] w-full max-w-[480px]">
                    <MarqueeText text={currentStation?.name || 'POWER FM'} />
                  </div>
                  <div className="text-sm font-mono text-blue-200 mt-1 font-semibold">
                    {currentStation?.frequency || '100.0'} MHz
                  </div>
                  <div className="text-xs font-mono text-blue-300/80 mt-1 w-full max-w-[460px]">
                    <MarqueeText text={currentStation?.rdsText || 'RDS RADIO BROADCAST'} />
                  </div>
                </>
              ) : activeMode === 'MEDIA' && audioState.source === 'local' ? (
                <>
                  <div className="text-2xl font-black font-mono tracking-tight text-white drop-shadow-[0_0_12px_rgba(96,165,250,0.8)] w-full max-w-[460px]">
                    <MarqueeText text={audioState.trackTitle || 'Local Audio'} />
                  </div>
                  <div className="text-sm font-mono text-blue-200 mt-1 w-full max-w-[460px]">
                    <MarqueeText text={audioState.artist || 'Unknown Artist'} />
                  </div>
                  <div className="text-xs font-mono text-blue-300/80 mt-1">
                    CD1 TR-{Math.floor(audioState.currentTime / 60)}:
                    {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                    {Math.floor(audioState.duration / 60)}:
                    {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                  </div>
                </>
              ) : (
                // Authentic Standby State
                <div className="flex flex-col items-center">
                  <div className="text-2xl font-black font-mono tracking-widest text-white drop-shadow-[0_0_10px_rgba(96,165,250,0.7)]">
                    NO DISC
                  </div>
                  <span className="text-xs font-mono text-blue-300/70 mt-1">
                    PRESS [RADIO] FOR FM STATIONS
                  </span>
                </div>
              )}
            </div>

            {/* Bottom 6 Softkey Preset Labels */}
            <div className="grid grid-cols-6 gap-1 z-10 border-t border-blue-600/30 pt-1 text-center font-mono text-[10px] text-blue-300">
              {RADIO_STATIONS.slice(0, 6).map((st, i) => (
                <div
                  key={st.id}
                  className={`truncate px-1 py-0.5 rounded ${
                    selectedStationIndex === i && activeMode === 'RADIO'
                      ? 'bg-blue-500/30 text-white font-bold'
                      : 'text-blue-300/70'
                  }`}
                >
                  {i + 1}. {st.name.split(' ')[0]}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center z-10">
            <span className="text-blue-900 font-mono text-sm tracking-widest">
              -- RCD 310 SYSTEM OFF --
            </span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. DUAL ROTARY KNOBS & RUBY-RED BACKLIT TACTILE BUTTONS   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-2">
        {/* Left Rotary Knob (Power / Volume) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={() => onTogglePower && onTogglePower()}
            onWheel={handleVolumeWheel}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center group relative hover:border-red-500 transition-colors"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: 'transform 0.05s ease-out',
            }}
            title="Tıkla: Güç (Aç/Kapat) | Tekerlek: Sesi Ayarla (±2)"
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <Power
                className={`w-4 h-4 transition-colors ${
                  isPowerOn ? 'text-red-500 drop-shadow-[0_0_6px_#ef4444]' : 'text-zinc-500'
                }`}
              />
            </div>
            {/* Notch indicator */}
            <div className="absolute top-1 w-1 h-2 bg-red-500 rounded-full pointer-events-none" />
          </div>
          <span className="text-[9px] font-mono text-zinc-400">
            VOL {Math.round(audioState.volume * 35)}
          </span>
        </div>

        {/* Center Control Panel: Mode Selection (RADIO / MEDIA / TP / MENU) */}
        <div className="flex-1 mx-6 flex flex-col gap-2">
          {/* Top Row: OEM Mode Switches with Ruby-Red Backlight */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => {
                setActiveMode('RADIO');
                const st = RADIO_STATIONS[selectedStationIndex];
                audioEngine.playRadioStream(st.streamUrl, st.name, st.frequency);
              }}
              className={`h-9 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center gap-1 shadow-sm ${
                activeMode === 'RADIO'
                  ? 'bg-zinc-900 text-red-500 border-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.35)]'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-600'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>RADIO</span>
            </button>

            <button
              onClick={() => {
                setActiveMode('MEDIA');
                onOpenLoader();
              }}
              className={`h-9 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center gap-1 shadow-sm ${
                activeMode === 'MEDIA'
                  ? 'bg-zinc-900 text-red-500 border-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.35)]'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-600'
              }`}
            >
              <Disc className="w-3.5 h-3.5" />
              <span>MEDIA</span>
            </button>

            <button
              onClick={onOpenEqualizer}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-600 flex items-center justify-center gap-1 shadow-sm transition-all"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>SETUP</span>
            </button>

            <button
              onClick={() => audioEngine.togglePlay()}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center gap-1 shadow-sm transition-all"
            >
              {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audioState.isPlaying ? 'PAUSE' : 'PLAY'}</span>
            </button>
          </div>

          {/* Bottom Row: 1-6 Radio Preset Buttons with Ruby-Red Backlights */}
          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((num, i) => (
              <button
                key={num}
                onClick={() => {
                  if (RADIO_STATIONS[i]) {
                    setSelectedStationIndex(i);
                    setActiveMode('RADIO');
                    const st = RADIO_STATIONS[i];
                    audioEngine.playRadioStream(st.streamUrl, st.name, st.frequency);
                  }
                }}
                className={`h-8 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center ${
                  selectedStationIndex === i && activeMode === 'RADIO'
                    ? 'bg-zinc-900 text-red-500 border-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-600 active:bg-zinc-900'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* Right Rotary Knob (Tune / Track Search) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={handleNext}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center group relative hover:border-blue-400 transition-colors"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon / Arama'}
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <SkipForward className="w-4 h-4 text-zinc-400 group-hover:text-blue-400 transition-colors" />
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400">TUNE / SEEK</span>
        </div>
      </div>
    </div>
  );
};

export default VwPoloUnit;

