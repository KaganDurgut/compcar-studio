/**
 * CompCar Studio - Volkswagen Polo 6R RCD 310 / RCD 510 Component (680x540)
 * OEM Double-DIN Car Head Unit:
 * - Signature VW ruby-red button backlighting (#E51937) + high-contrast blue-white / negative B&W LCD.
 * - 3 clickable physical softkeys on each side of the wide LCD (FM, AM, MEDIA | SCAN, AS, TONE).
 * - Dual rotary encoders (Left: Power click + Volume drag/wheel; Right: Tune/Track drag/wheel + Play/Pause click).
 * - Active Prev (SkipBack) & Next (SkipForward) controls + 1–6 station presets.
 * - Authentic MEDIA check: shows "NO CD / NO USB" with direct loader button when no local track is active.
 */

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Sliders,
  Power,
  FolderOpen,
  Contrast,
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
  const [activeMode, setActiveMode] = useState<'RADIO' | 'MEDIA'>('RADIO');
  const [activeBand, setActiveBand] = useState<'FM' | 'AM'>('FM');
  const [lcdTheme, setLcdTheme] = useState<'blue' | 'bw'>('blue');
  const [asNotice, setAsNotice] = useState<string | null>(null);

  const selectedStationIndex = audioState.currentStationIndex;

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

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
      setActiveMode('RADIO');
    }
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
      setActiveMode('RADIO');
    }
  };

  const handleSelectBand = (band: 'FM' | 'AM') => {
    if (!isPowerOn) return;
    setActiveBand(band);
    setActiveMode('RADIO');
    audioEngine.selectStation(selectedStationIndex);
  };

  const handleMediaSoftkey = () => {
    if (!isPowerOn) return;
    setActiveMode('MEDIA');
    audioEngine.playDeckRotaryTick();
  };

  const handleAutoStore = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    setAsNotice('AS: 6 FM İSTASYON HAFIZAYA ALINDI');
    setTimeout(() => setAsNotice(null), 2000);
  };

  // Left Rotary Encoder: Clean click toggles Power, vertical drag / wheel adjusts Volume
  const handleLeftKnobMouseDown = (e: React.MouseEvent) => {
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
    const currentVol = audioEngine.getState().volume;
    const delta = e.deltaY < 0 ? 0.02 : -0.02;
    const nextVol = Math.max(0, Math.min(1, Math.round((currentVol + delta) * 100) / 100));
    if (nextVol !== currentVol) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  // Right Rotary Encoder: Drag/Wheel for Prev/Next, Clean click for Play/Pause
  const handleRightKnobMouseDown = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    let stepped = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (!stepped && Math.abs(deltaY) > 20) {
        stepped = true;
        if (deltaY > 0) handleNext();
        else handlePrev();
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (!stepped) {
        audioEngine.togglePlay();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleRightKnobWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.deltaY < 0) handleNext();
    else handlePrev();
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const displayFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)} kHz`
      : `${currentStation?.frequency || '100.0'} MHz`;

  const isBlueLcd = lcdTheme === 'blue';

  return (
    <div
      className="w-[680px] min-w-[680px] max-w-[680px] h-[540px] bg-[#1c1e22] rounded-2xl border-4 border-[#2b2e35] shadow-[0_25px_60px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden"
      style={{
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

      {/* ========================================================= */}
      {/* 1. TOP SECTION: VW RCD 310/510 HEADER & CD SLOT           */}
      {/* ========================================================= */}
      <div className="relative z-10">
        <div className="flex items-center justify-between px-2 mb-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-widest text-zinc-200 font-sans">
              VOLKSWAGEN
            </span>
            <span className="text-[10px] font-mono text-[#E51937] font-bold">RCD 310 / 510</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => isPowerOn && setLcdTheme(isBlueLcd ? 'bw' : 'blue')}
              className="text-[9px] font-mono text-zinc-300 hover:text-white px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 flex items-center gap-1 cursor-pointer"
              title="LCD Temasını Değiştir (Mavi-Beyaz / Negatif Siyah-Beyaz)"
            >
              <Contrast className="w-2.5 h-2.5 text-[#E51937]" />
              <span>{isBlueLcd ? 'LCD: BLUE' : 'LCD: B/W'}</span>
            </button>
            <span className="text-[9px] font-mono tracking-widest text-zinc-500 uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">
              MP3 &bull; WMA &bull; AUX
            </span>
          </div>
        </div>

        {/* Clickable Horizontal CD Slot */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="group w-full h-4 bg-zinc-950 rounded-full border border-zinc-700/80 hover:border-[#E51937]/80 transition-all cursor-pointer flex items-center justify-center relative shadow-inner overflow-hidden"
          title="CD / USB Dosyası Yükle"
        >
          <div className="w-full h-[2px] bg-zinc-800 group-hover:bg-[#E51937]/70 transition-colors" />
          <span className="absolute text-[8px] font-mono text-zinc-600 group-hover:text-zinc-200 tracking-widest uppercase transition-colors">
            INSERT CD / MP3 DISC
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. CENTER: 3 LEFT SOFTKEYS + WIDE VW LCD + 3 RIGHT SOFTKEYS */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-stretch gap-2.5 h-[250px] my-1">
        {/* Left Physical Softkeys (FM, AM, MEDIA) */}
        <div className="w-[62px] flex flex-col justify-between py-2 shrink-0">
          <button
            onClick={() => handleSelectBand('FM')}
            className={`h-14 rounded-lg font-mono text-[11px] font-bold border transition-all flex flex-col items-center justify-center cursor-pointer ${
              activeMode === 'RADIO' && activeBand === 'FM'
                ? 'bg-zinc-900 text-[#E51937] border-[#E51937] shadow-[0_0_10px_rgba(229,25,55,0.4)]'
                : 'bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/80 border-zinc-700'
            }`}
            title="FM Radyo Bandı"
          >
            <span>FM</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>

          <button
            onClick={() => handleSelectBand('AM')}
            className={`h-14 rounded-lg font-mono text-[11px] font-bold border transition-all flex flex-col items-center justify-center cursor-pointer ${
              activeMode === 'RADIO' && activeBand === 'AM'
                ? 'bg-zinc-900 text-[#E51937] border-[#E51937] shadow-[0_0_10px_rgba(229,25,55,0.4)]'
                : 'bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/80 border-zinc-700'
            }`}
            title="AM Radyo Bandı"
          >
            <span>AM</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>

          <button
            onClick={handleMediaSoftkey}
            className={`h-14 rounded-lg font-mono text-[10px] font-bold border transition-all flex flex-col items-center justify-center cursor-pointer ${
              activeMode === 'MEDIA'
                ? 'bg-zinc-900 text-[#E51937] border-[#E51937] shadow-[0_0_10px_rgba(229,25,55,0.4)]'
                : 'bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/80 border-zinc-700'
            }`}
            title="CD / USB Medya"
          >
            <span>MEDIA</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>
        </div>

        {/* Wide High-Contrast VW LCD Screen */}
        <div
          className={`flex-1 rounded-xl border-4 border-zinc-800 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)] p-3 flex flex-col justify-between relative overflow-hidden ${
            isBlueLcd ? 'bg-[#001342]' : 'bg-[#08090b]'
          }`}
        >
          {/* LCD Backlight Glow & Dot Matrix */}
          <div
            className={`absolute inset-0 pointer-events-none ${
              isBlueLcd
                ? 'bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.45)_0%,rgba(2,6,23,0.92)_100%)]'
                : 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.08)_0%,rgba(0,0,0,0.95)_100%)]'
            }`}
          />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:3px_3px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Top LCD Status Strip */}
              <div
                className={`flex items-center justify-between font-mono text-[11px] z-10 border-b pb-1 ${
                  isBlueLcd
                    ? 'text-blue-200 border-blue-500/30'
                    : 'text-zinc-200 border-zinc-700/80'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-wider">
                    {activeMode === 'RADIO' ? `${activeBand} 1` : 'CD / USB'}
                  </span>
                  <span className="text-[9px] px-1 rounded bg-white/10 border border-white/20">
                    TP
                  </span>
                  <span className="text-[9px] px-1 rounded bg-white/10 border border-white/20">
                    RDS
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-[10px]">
                  <span>VOL {Math.round(audioState.volume * 35)}</span>
                  <span>EQ: {audioState.currentPreset}</span>
                </div>
              </div>

              {/* Center LCD Content with Clickable On-Screen Softkey Labels */}
              <div className="flex-1 flex items-center justify-between z-10 py-1 gap-2">
                {/* Left On-Screen Softkey Indicators */}
                <div className="flex flex-col justify-between h-full text-[9px] font-mono text-left w-10 shrink-0">
                  <button
                    onClick={() => handleSelectBand('FM')}
                    className={`px-1 py-0.5 rounded text-left cursor-pointer ${
                      activeMode === 'RADIO' && activeBand === 'FM'
                        ? 'bg-white text-black font-black'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    FM
                  </button>
                  <button
                    onClick={() => handleSelectBand('AM')}
                    className={`px-1 py-0.5 rounded text-left cursor-pointer ${
                      activeMode === 'RADIO' && activeBand === 'AM'
                        ? 'bg-white text-black font-black'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    AM
                  </button>
                  <button
                    onClick={handleMediaSoftkey}
                    className={`px-1 py-0.5 rounded text-left cursor-pointer ${
                      activeMode === 'MEDIA'
                        ? 'bg-white text-black font-black'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    MED
                  </button>
                </div>

                {/* Center Info Block */}
                <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1">
                  {asNotice ? (
                    <div className="text-xs font-mono font-bold text-white bg-white/15 px-3 py-1.5 rounded border border-white/30">
                      {asNotice}
                    </div>
                  ) : activeMode === 'RADIO' && audioState.source === 'radio' ? (
                    <>
                      <div className="text-2xl font-black font-mono tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] w-full">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-sm font-mono text-blue-200 mt-0.5 font-semibold">
                        {displayFreq}
                      </div>
                      <div className="text-[11px] font-mono text-white/75 mt-1 w-full">
                        <MarqueeText text={currentStation?.rdsText || 'RDS RADIO BROADCAST'} />
                      </div>
                    </>
                  ) : activeMode === 'MEDIA' && audioState.source === 'local' ? (
                    <>
                      <div className="text-xl font-black font-mono tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.45)] w-full">
                        <MarqueeText text={audioState.trackTitle || 'Local Audio'} />
                      </div>
                      <div className="text-xs font-mono text-blue-200 mt-0.5 w-full">
                        <MarqueeText text={audioState.artist || 'Unknown Artist'} />
                      </div>
                      <div className="text-[11px] font-mono text-white/75 mt-1">
                        CD1 TR-{Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                        {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="text-xl font-black font-mono tracking-widest text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        NO CD / NO USB
                      </div>
                      <span className="text-[10px] font-mono text-white/70">
                        {activeMode === 'MEDIA'
                          ? 'YÜKLÜ MEDYA BULUNAMADI'
                          : 'PRESS [FM] OR LOAD MEDIA'}
                      </span>
                      <button
                        onClick={onOpenLoader}
                        className="mt-0.5 px-3 py-1 rounded bg-white/15 hover:bg-white/25 border border-white/40 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>DOSYA YÜKLE</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right On-Screen Softkey Indicators */}
                <div className="flex flex-col justify-between h-full text-[9px] font-mono text-right w-10 shrink-0">
                  <button
                    onClick={handleNext}
                    className="px-1 py-0.5 rounded text-right text-white/70 hover:text-white cursor-pointer"
                  >
                    SCAN
                  </button>
                  <button
                    onClick={handleAutoStore}
                    className="px-1 py-0.5 rounded text-right text-white/70 hover:text-white cursor-pointer"
                  >
                    AS
                  </button>
                  <button
                    onClick={onOpenEqualizer}
                    className="px-1 py-0.5 rounded text-right text-white/70 hover:text-white cursor-pointer"
                  >
                    TONE
                  </button>
                </div>
              </div>

              {/* Bottom 6 Clickable Preset Strip Inside LCD */}
              <div
                className={`grid grid-cols-6 gap-1 z-10 border-t pt-1 text-center font-mono text-[9.5px] ${
                  isBlueLcd ? 'border-blue-500/30' : 'border-zinc-700/80'
                }`}
              >
                {RADIO_STATIONS.slice(0, 6).map((st, i) => (
                  <button
                    key={st.id}
                    onClick={() => {
                      setActiveMode('RADIO');
                      audioEngine.selectStation(i);
                    }}
                    className={`truncate px-1 py-0.5 rounded cursor-pointer transition-colors ${
                      selectedStationIndex === i && activeMode === 'RADIO' && audioState.source === 'radio'
                        ? 'bg-white text-black font-black'
                        : 'text-white/75 hover:bg-white/10'
                    }`}
                  >
                    {i + 1}.{st.logoText.slice(0, 5)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center z-10">
              <span className="text-zinc-700 font-mono text-sm tracking-widest">
                -- RCD 310 SYSTEM OFF --
              </span>
            </div>
          )}
        </div>

        {/* Right Physical Softkeys (SCAN, AS, TONE) */}
        <div className="w-[62px] flex flex-col justify-between py-2 shrink-0">
          <button
            onClick={handleNext}
            className="h-14 rounded-lg font-mono text-[10px] font-bold bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/90 border border-zinc-700 hover:border-[#E51937]/70 transition-all flex flex-col items-center justify-center cursor-pointer"
            title="İstasyon / Parça Tara (SCAN)"
          >
            <span>SCAN</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>

          <button
            onClick={handleAutoStore}
            className="h-14 rounded-lg font-mono text-[11px] font-bold bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/90 border border-zinc-700 hover:border-[#E51937]/70 transition-all flex flex-col items-center justify-center cursor-pointer"
            title="Otomatik Hafıza (AS)"
          >
            <span>AS</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>

          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="h-14 rounded-lg font-mono text-[10px] font-bold bg-zinc-800/95 hover:bg-zinc-700 text-[#E51937]/90 border border-zinc-700 hover:border-[#E51937]/70 transition-all flex flex-col items-center justify-center cursor-pointer"
            title="Ses & Ekolayzer Ayarları (TONE)"
          >
            <span>TONE</span>
            <span className="w-3 h-0.5 bg-[#E51937] rounded-full mt-1 opacity-75" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BOTTOM: DUAL ROTARY KNOBS & RUBY-RED (#E51937) BUTTONS */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1.5 border-t border-zinc-800/90">
        {/* Left Large Rotary Knob (Power Click + Volume Drag/Wheel) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onMouseDown={handleLeftKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-ns-resize flex items-center justify-center relative hover:border-[#E51937] transition-colors"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: 'transform 0.05s ease-out',
            }}
            title="Sürükle / Tekerlek: Ses | Tıkla: Güç (Aç / Kapat)"
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <Power
                className={`w-4 h-4 transition-colors ${
                  isPowerOn ? 'text-[#E51937] drop-shadow-[0_0_6px_#E51937]' : 'text-zinc-500'
                }`}
              />
            </div>
            <div className="absolute top-1 w-1 h-2 bg-[#E51937] rounded-full pointer-events-none" />
          </div>
          <span className="text-[9px] font-mono text-zinc-400">
            VOL {Math.round(audioState.volume * 35)}
          </span>
        </div>

        {/* Center Ruby-Red Backlit Transport + 1–6 Preset Bank */}
        <div className="flex-1 mx-5 flex flex-col gap-2">
          {/* Top Row: Prev, Play/Pause, Next, Setup/EQ */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={handlePrev}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-[#E51937] border border-zinc-600 hover:border-[#E51937]/70 flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
              title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span>PREV</span>
            </button>

            <button
              onClick={() => isPowerOn && audioEngine.togglePlay()}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-[#E51937] border border-[#E51937]/70 shadow-[0_0_8px_rgba(229,25,55,0.25)] flex items-center justify-center gap-1 transition-all cursor-pointer"
              title="Oynat / Duraklat"
            >
              {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audioState.isPlaying ? 'PAUSE' : 'PLAY'}</span>
            </button>

            <button
              onClick={handleNext}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-[#E51937] border border-zinc-600 hover:border-[#E51937]/70 flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
              title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
            >
              <span>NEXT</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => isPowerOn && onOpenEqualizer()}
              className="h-9 rounded-lg font-mono text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-[#E51937] border border-zinc-600 flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
              title="DSP / Ekolayzer"
            >
              <Sliders className="w-3.5 h-3.5 text-[#E51937]" />
              <span>SETUP</span>
            </button>
          </div>

          {/* Bottom Row: 1–6 Ruby-Red Backlit Preset Buttons */}
          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((num, i) => (
              <button
                key={num}
                onClick={() => {
                  if (!isPowerOn) return;
                  if (RADIO_STATIONS[i]) {
                    setActiveMode('RADIO');
                    audioEngine.selectStation(i);
                  }
                }}
                className={`h-8 rounded-lg font-mono text-xs font-bold border transition-all flex items-center justify-center cursor-pointer ${
                  selectedStationIndex === i && activeMode === 'RADIO' && audioState.source === 'radio'
                    ? 'bg-zinc-900 text-[#E51937] border-[#E51937] shadow-[0_0_8px_rgba(229,25,55,0.45)]'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-[#E51937]/80 border-zinc-600'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* Right Large Rotary Knob (Menu / Frequency / Track) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onMouseDown={handleRightKnobMouseDown}
            onWheel={handleRightKnobWheel}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center group relative hover:border-[#E51937] transition-colors"
            title="Sürükle / Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              {audioState.isPlaying ? (
                <Pause className="w-4 h-4 text-[#E51937]" />
              ) : (
                <Play className="w-4 h-4 text-[#E51937]" />
              )}
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400">MENU / TUNE</span>
        </div>
      </div>
    </div>
  );
};

export default VwPoloUnit;
