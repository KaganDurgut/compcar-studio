/**
 * CompCar Studio - BMW Business CD Component (E46 3-Series / E39 5-Series)
 * Iconic Single-DIN CD Receiver (Alpine / Blaupunkt OEM — 780x260):
 * - Authentic 605nm BMW orange-red (#FF4D00 / #FF5500) night illumination on LCD & buttons.
 * - Matte anthracite OEM dashboard housing with horizontal CD loading slot.
 * - Left rotary encoder: clean click toggles power, drag up/down or wheel adjusts volume.
 * - Right rotary encoder: wheel/drag or click navigates tracks/stations.
 * - BAND cycles FM1 / FM2 / AM with distinct memory banks & frequency formatting.
 * - MODE switches cleanly between Radio and Local Media (CD/USB), displaying live "TR 01 / CD".
 */

import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Radio,
  Sliders,
  Power,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Disc,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface BmwBusinessUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type BmwBand = 'FM1' | 'FM2' | 'AM';

export const BmwBusinessUnit: React.FC<BmwBusinessUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeBand, setActiveBand] = useState<BmwBand>('FM1');
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(12).fill(0));

  const selectedStationIndex = audioState.currentStationIndex;
  const isCdActive = audioState.source === 'local';

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  // Update 605nm BMW orange-red dot-matrix spectrum
  useEffect(() => {
    let animId: number;
    const updateSpectrum = () => {
      if (audioState.isPlaying && isPowerOn) {
        setVisualizerBins(audioEngine.getVisualizerData(12));
      } else {
        setVisualizerBins(new Array(12).fill(0));
      }
      animId = requestAnimationFrame(updateSpectrum);
    };
    animId = requestAnimationFrame(updateSpectrum);
    return () => cancelAnimationFrame(animId);
  }, [audioState.isPlaying, isPowerOn]);

  // Preset bank index offset per band (FM1: 0..5, FM2: 2..7, AM: 0..5 with kHz display)
  const bandOffset = activeBand === 'FM2' ? 2 : 0;
  const getPresetStationIndex = (slot: number) =>
    (slot + bandOffset) % RADIO_STATIONS.length;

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

  const handleSelectPreset = (slot: number) => {
    if (!isPowerOn) return;
    audioEngine.selectStation(getPresetStationIndex(slot));
  };

  const handleToggleMode = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'radio') {
      onOpenLoader();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const handleCycleBand = () => {
    if (!isPowerOn) return;
    const nextBand: BmwBand =
      activeBand === 'FM1' ? 'FM2' : activeBand === 'FM2' ? 'AM' : 'FM1';
    setActiveBand(nextBand);
    const nextOffset = nextBand === 'FM2' ? 2 : 0;
    audioEngine.selectStation(nextOffset % RADIO_STATIONS.length);
  };

  // Left Rotary Encoder: Clean click toggles Power, vertical drag adjusts Volume (no stale closure)
  const handleVolumeKnobMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startVol = audioEngine.getState().volume;
    let dragged = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (Math.abs(deltaY) > 4) {
        dragged = true;
      }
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

  // Right Rotary Encoder: Wheel/Drag for Prev/Next, Click for Next
  const handleTuneWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.deltaY < 0) handleNext();
    else handlePrev();
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const formattedFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)}`
      : currentStation?.frequency || '100.0';
  const freqUnit = activeBand === 'AM' ? 'kHz AM' : 'MHz FM';

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#1a1b1f] via-[#121317] to-[#0a0b0d] rounded-2xl border-4 border-[#27282e] shadow-[0_25px_65px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.07), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Matte Anthracite OEM Dashboard Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:8px_8px] opacity-30 pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP SECTION: BMW BUSINESS CD BADGE & HORIZONTAL CD SLOT   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-0.5 border-b border-zinc-800/90 pb-1.5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full border border-zinc-500 bg-gradient-to-br from-blue-600 via-white to-blue-600 flex items-center justify-center shadow-inner">
            <div className="w-3.5 h-3.5 rounded-full bg-zinc-900 flex items-center justify-center">
              <span className="text-[7px] font-black text-white font-mono">BMW</span>
            </div>
          </div>
          <span className="text-xs font-black tracking-widest text-zinc-200 font-mono">
            BMW BUSINESS CD
          </span>
        </div>

        {/* Clickable Horizontal CD Slot */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="w-80 h-3 bg-zinc-950 rounded-full border border-zinc-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-[#FF5500]/80 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-20 h-0.5 bg-zinc-800 rounded group-hover:bg-[#FF5500] group-hover:shadow-[0_0_8px_rgba(255,85,0,0.85)] transition-all" />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-zinc-500">ALPINE / E46 OEM</span>
          <button
            onClick={() => onTogglePower && onTogglePower()}
            className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
              isPowerOn
                ? 'bg-[#3b1200] text-[#FF5500] border-[#FF5500]/80 shadow-[0_0_8px_rgba(255,77,0,0.55)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç / Kapat)"
          >
            <Power className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER SECTION: DUAL ROTARY ENCODERS & 605nm BMW LCD      */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        {/* Left Rotary Encoder (Click: Power, Drag/Wheel: Volume) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onMouseDown={handleVolumeKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-[72px] h-[72px] rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-800 border-2 border-zinc-600 shadow-[0_4px_14px_rgba(0,0,0,0.9)] cursor-ns-resize hover:border-[#FF5500] transition-colors relative flex items-center justify-center group"
            title="Sürükle / Tekerlek: Ses | Tıkla: Aç / Kapat"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center shadow-inner">
              <Volume2 className="w-4 h-4 text-[#FF5500] group-hover:text-[#ff7733] transition-colors" />
            </div>
            <div
              className="absolute top-1 w-1 h-2 bg-[#FF4D00] rounded-full shadow-[0_0_6px_#FF4D00] pointer-events-none"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
                transformOrigin: '50% 32px',
              }}
            />
          </div>
          <span className="text-[9px] font-mono text-[#FF5500]/80 tracking-wider">
            VOL / PUSH ON
          </span>
        </div>

        {/* BMW 605nm Orange-Red (#FF4D00 / #FF5500) Backlit Dot-Matrix LCD */}
        <div className="flex-1 h-[142px] rounded-lg bg-[#160600] border-2 border-[#4f1800] relative p-3 overflow-hidden shadow-[inset_0_2px_12px_rgba(0,0,0,0.95)] flex flex-col justify-between">
          {/* 605nm Dot-Matrix Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,77,0,0.14)_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Top 605nm Status Bar */}
              <div className="relative z-10 flex items-center justify-between border-b border-[#FF4D00]/30 pb-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-mono font-black text-[#FF5500] tracking-wider bg-[#FF4D00]/15 px-1.5 rounded border border-[#FF4D00]/40">
                    {isCdActive ? 'TR 01 / CD' : activeBand}
                  </span>
                  <span className="text-[10px] font-mono text-[#FF5500]/80">
                    TP &bull; RDS
                  </span>
                  {audioState.soundRetriever && (
                    <span className="text-[9px] px-1 rounded bg-[#3b1200] text-[#ff884d] font-mono border border-[#FF4D00]/40">
                      S.RTRV
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-[#FF5500]">
                  <span>EQ: {audioState.currentPreset}</span>
                  <span>VOL %{Math.round(audioState.volume * 100)}</span>
                </div>
              </div>

              {/* Main 605nm Info Body */}
              <div className="relative z-10 flex items-center justify-between flex-1 py-1">
                <div className="flex-1 pr-3 max-w-[290px]">
                  {audioState.source === 'radio' ? (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-mono font-black text-[#FF5500] drop-shadow-[0_0_10px_rgba(255,77,0,0.75)]">
                          {formattedFreq}
                        </span>
                        <span className="text-xs font-mono text-[#ff7a33] font-bold">
                          {freqUnit}
                        </span>
                      </div>
                      <div className="text-xs font-mono font-bold text-[#ff8547] mt-0.5">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-[10px] font-mono text-[#FF5500]/75">
                        <MarqueeText text={currentStation?.rdsText || 'BMW Business RDS'} />
                      </div>
                    </>
                  ) : isCdActive ? (
                    <>
                      <div className="text-sm font-mono font-bold text-[#FF5500] drop-shadow-[0_0_8px_rgba(255,77,0,0.65)]">
                        <MarqueeText text={`CD • ${audioState.trackTitle || 'Track Title'}`} />
                      </div>
                      <div className="text-xs font-mono text-[#ff8547]">
                        <MarqueeText text={audioState.artist || 'Artist Name'} />
                      </div>
                      <div className="text-[10px] font-mono text-[#FF5500]/80 mt-1">
                        TR 01 / CD &bull; {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                        {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col justify-center">
                      <div className="text-xl font-mono font-black text-[#FF5500] tracking-widest drop-shadow-[0_0_10px_rgba(255,77,0,0.7)]">
                        NO DISC
                      </div>
                      <p className="text-[10px] font-mono text-[#FF5500]/70 mt-1">
                        PRESS [MODE] OR [{activeBand}]
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: 12-Band 605nm BMW Orange-Red Spectrum Visualizer */}
                <div className="w-[175px] h-[70px] flex items-end justify-between gap-[3px] bg-black/65 p-1.5 rounded border border-[#FF4D00]/35">
                  {visualizerBins.map((binValue, bandIdx) => {
                    const totalDots = 8;
                    const activeDots = Math.round(binValue * totalDots);
                    return (
                      <div key={bandIdx} className="flex-1 flex flex-col justify-end gap-[2px] h-full">
                        {Array.from({ length: totalDots }).map((_, dotIdx) => {
                          const isLit = dotIdx < activeDots;
                          return (
                            <div
                              key={dotIdx}
                              className={`w-full h-[6px] rounded-[1px] transition-all duration-75 ${
                                isLit
                                  ? 'bg-[#FF5500] shadow-[0_0_6px_#FF4D00]'
                                  : 'bg-[#2e0e00]/60'
                              }`}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Band-Aware Preset Memory Indicators (1–6) */}
              <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-[#FF5500]/75 border-t border-[#FF4D00]/30 pt-1">
                {[0, 1, 2, 3, 4, 5].map((slot) => {
                  const stIdx = getPresetStationIndex(slot);
                  const st = RADIO_STATIONS[stIdx];
                  const isCurrent = selectedStationIndex === stIdx && audioState.source === 'radio';
                  const slotFreq =
                    activeBand === 'AM'
                      ? `${Math.round(parseFloat(st?.frequency || '100') * 10)}`
                      : st?.frequency || 'FM';
                  return (
                    <span
                      key={slot}
                      className={
                        isCurrent
                          ? 'text-black font-black bg-[#FF5500] px-1 rounded'
                          : ''
                      }
                    >
                      [{slot + 1}] {slotFreq}
                    </span>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <span className="text-[11px] font-mono text-[#4d1800] tracking-widest font-bold">
                -- BMW BUSINESS OFF --
              </span>
            </div>
          )}
        </div>

        {/* Right Rotary Encoder (Tune / Sel) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={handleNext}
            onWheel={handleTuneWheel}
            className="w-[72px] h-[72px] rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-800 border-2 border-zinc-600 shadow-[0_4px_14px_rgba(0,0,0,0.9)] cursor-pointer hover:border-[#FF5500] transition-colors relative flex items-center justify-center group"
            title="Tekerlek: Önceki/Sonraki | Tıkla: Sonraki"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center shadow-inner">
              <SkipForward className="w-4 h-4 text-[#FF5500] group-hover:text-[#ff7733] transition-colors" />
            </div>
          </div>
          <span className="text-[9px] font-mono text-[#FF5500]/80 tracking-wider">
            TUNE / SEL
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SECTION: 605nm BACKLIT PLAYBACK, 1–6, TONE, MODE   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1 border-t border-zinc-800/90">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => isPowerOn && audioEngine.togglePlay()}
            className="w-8 h-7 rounded bg-zinc-900 hover:bg-zinc-800 text-[#FF5500] border border-[#FF4D00]/40 flex items-center justify-center shadow transition-all cursor-pointer"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrev}
            className="w-8 h-7 rounded bg-zinc-900 hover:bg-zinc-800 text-[#ff7a33] hover:text-[#FF5500] border border-zinc-700 flex items-center justify-center shadow transition-all cursor-pointer"
            title={isCdActive ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-7 rounded bg-zinc-900 hover:bg-zinc-800 text-[#ff7a33] hover:text-[#FF5500] border border-zinc-700 flex items-center justify-center shadow transition-all cursor-pointer"
            title={isCdActive ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3 h-3" />
          </button>
        </div>

        {/* 1–6 Station Preset Buttons with 605nm Backlight */}
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3, 4, 5].map((slot) => {
            const stIdx = getPresetStationIndex(slot);
            const isActive = selectedStationIndex === stIdx && audioState.source === 'radio';
            return (
              <button
                key={slot}
                onClick={() => handleSelectPreset(slot)}
                className={`w-7 h-7 rounded text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FF4D00]/25 text-[#FF5500] border-[#FF5500] shadow-[0_0_8px_rgba(255,77,0,0.45)]'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-[#ff7a33]/80 border-zinc-700'
                }`}
              >
                {slot + 1}
              </button>
            );
          })}
        </div>

        {/* Function Keys: TONE, MODE, BAND */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#FF4D00]/40 text-[#FF5500] text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all cursor-pointer"
            title="TONE (Ses / EQ Ayarları)"
          >
            <Sliders className="w-3 h-3" />
            <span>TONE</span>
          </button>

          <button
            onClick={handleToggleMode}
            className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-[#FF5500] text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all cursor-pointer"
            title="MODE (Radyo / CD Geçişi)"
          >
            {isCdActive ? (
              <Radio className="w-3 h-3 text-[#FF5500]" />
            ) : (
              <Disc className="w-3 h-3 text-[#FF5500]" />
            )}
            <span>MODE</span>
          </button>

          <button
            onClick={handleCycleBand}
            className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-[#FF4D00]/50 text-[#FF5500] text-[10px] font-mono font-bold shadow transition-all cursor-pointer"
            title="Frekans Bandı Değiştir (FM1 / FM2 / AM)"
          >
            {activeBand}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BmwBusinessUnit;
