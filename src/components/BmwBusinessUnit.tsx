/**
 * CompCar Studio - BMW Business CD Component (E46 3-Series / E39 5-Series)
 * Iconic Single-DIN CD Receiver (Blaupunkt / Alpine OEM):
 * - Signature deep amber/orange dot-matrix LCD display
 * - Left knurled rotary volume/power knob, Right rotary tune/track selection knob
 * - Horizontal CD slot with click-to-load audio functionality
 * - Authentic TONE (EQ/DSP), MODE (Radio/CD), BAND, and 1-6 memory station preset keys
 * - Live amber spectrum & track info scrolling with MarqueeText
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Disc,
  Radio,
  Sliders,
  FolderOpen,
  Power,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Music,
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

export const BmwBusinessUnit: React.FC<BmwBusinessUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);
  const [activeBand, setActiveBand] = useState<'FM1' | 'FM2' | 'AM'>('FM1');
  const [isCdActive, setIsCdActive] = useState(false);

  // 12-Band Amber Visualizer Bins
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(12).fill(0));

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      setIsCdActive(s.source === 'local');
    });
    return () => unsub();
  }, []);

  // Update amber dot-matrix spectrum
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

  const handleSelectPreset = (index: number) => {
    setSelectedStationIndex(index);
    const station = RADIO_STATIONS[index % RADIO_STATIONS.length];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    setIsCdActive(false);
  };

  const handleToggleMode = () => {
    if (audioState.source === 'radio') {
      onOpenLoader();
    } else {
      const station = RADIO_STATIONS[selectedStationIndex];
      audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    }
  };

  const handleTogglePower = () => {
    if (onTogglePower) {
      onTogglePower();
    }
  };

  // Rotary Knob Mouse Wheel: ±2% step
  const handleVolumeWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = 0.02;
    const delta = e.deltaY < 0 ? step : -step;
    const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
    if (nextVol !== audioState.volume) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#18181b] via-[#111113] to-[#09090b] rounded-2xl border-4 border-[#27272a] shadow-[0_25px_65px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Matte Black Dashboard Texture Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:8px_8px] opacity-25 pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP SECTION: CD SLOT & BMW BUSINESS CD LOGO               */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-1 border-b border-zinc-800/80 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full border border-zinc-600 bg-gradient-to-br from-blue-600 via-white to-blue-600 flex items-center justify-center shadow-inner">
            <div className="w-4 h-4 rounded-full bg-zinc-900 flex items-center justify-center">
              <span className="text-[7px] font-black text-white font-mono">M</span>
            </div>
          </div>
          <span className="text-xs font-black tracking-widest text-zinc-200 font-mono">
            BMW BUSINESS CD
          </span>
        </div>

        {/* Clickable Horizontal CD Slot */}
        <div
          onClick={onOpenLoader}
          className="w-80 h-3 bg-zinc-950 rounded-full border border-zinc-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-amber-500/80 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-20 h-0.5 bg-zinc-800 rounded group-hover:bg-amber-500 group-hover:shadow-[0_0_8px_rgba(245,158,11,0.8)] transition-all" />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-zinc-500">BLAUPUNKT OEM</span>
          <button
            onClick={handleTogglePower}
            className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
              isPowerOn
                ? 'bg-amber-950/80 text-amber-400 border-amber-600 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç/Kapat)"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER SECTION: DUAL ROTARY ENCODERS & AMBER MATRIX LCD   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        {/* Left Rotary Knob (Volume / Power) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onWheel={handleVolumeWheel}
            onClick={handleTogglePower}
            className="w-18 h-18 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-700 to-zinc-900 border-2 border-zinc-600 shadow-[0_4px_12px_rgba(0,0,0,0.85)] cursor-pointer hover:border-amber-400 transition-colors relative flex items-center justify-center group"
            title="Sesi Açıp Kısmak İçin Tekerleği Çevirin, Aç/Kapa İçin Tıklayın"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-inner">
              <Volume2 className="w-4 h-4 text-amber-400 group-hover:text-amber-300 transition-colors" />
            </div>
            {/* Volume indicator tick */}
            <div
              className="absolute top-1 w-1 h-2 bg-amber-400 rounded-full shadow-[0_0_5px_#f59e0b] pointer-events-none"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
                transformOrigin: '50% 32px',
              }}
            />
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            VOL / PUSH ON
          </span>
        </div>

        {/* BMW Signature Amber Dot-Matrix LCD Display */}
        <div className="flex-1 h-[142px] rounded-lg bg-[#140b02] border-2 border-amber-950/60 relative p-3 overflow-hidden shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)] flex flex-col justify-between">
          {/* Amber Dot-Matrix Grid Overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#f59e0b20_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Top Amber Status Bar */}
              <div className="relative z-10 flex items-center justify-between border-b border-amber-900/40 pb-1">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono font-bold text-amber-500 tracking-wider">
                    {audioState.source === 'local' ? 'CD 01' : activeBand}
                  </span>
                  <span className="text-[10px] font-mono text-amber-400/80">
                    TP &bull; RDS
                  </span>
                  {audioState.soundRetriever && (
                    <span className="text-[9px] px-1 rounded bg-amber-950 text-amber-300 font-mono border border-amber-700/40">
                      S.RTRV
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-amber-500">
                  <span>EQ: {audioState.currentPreset}</span>
                  <span>VOL %{Math.round(audioState.volume * 100)}</span>
                </div>
              </div>

              {/* Main Dot-Matrix Info Body */}
              <div className="relative z-10 flex items-center justify-between flex-1 py-1">
                {/* Left: Station Frequency or Track Name */}
                <div className="flex-1 pr-4 max-w-[280px]">
                  {audioState.source === 'radio' ? (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-mono font-black text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]">
                          {currentStation?.frequency || '100.0'}
                        </span>
                        <span className="text-xs font-mono text-amber-500 font-bold">MHz</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-amber-300 mt-0.5">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-[10px] font-mono text-amber-500/80">
                        <MarqueeText text={currentStation?.rdsText || 'BMW Business RDS'} />
                      </div>
                    </>
                  ) : audioState.source === 'local' ? (
                    <>
                      <div className="text-sm font-mono font-bold text-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]">
                        <MarqueeText text={audioState.trackTitle || 'Track Title'} />
                      </div>
                      <div className="text-xs font-mono text-amber-500">
                        <MarqueeText text={audioState.artist || 'Artist Name'} />
                      </div>
                      <div className="text-[10px] font-mono text-amber-600 mt-1">
                        TR-{Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                        {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col justify-center">
                      <div className="text-xl font-mono font-black text-amber-400 tracking-widest drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]">
                        NO DISC
                      </div>
                      <p className="text-[10px] font-mono text-amber-600 mt-1">
                        PRESS [MODE] FOR FM TUNER
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: 12-Band Amber Dot-Matrix Spectrum Visualizer */}
                <div className="w-[180px] h-[72px] flex items-end justify-between gap-[3px] bg-black/60 p-1.5 rounded border border-amber-900/40">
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
                                  ? 'bg-amber-400 shadow-[0_0_5px_#f59e0b]'
                                  : 'bg-amber-950/40'
                              }`}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Amber Preset Memory Indicators (1-6) */}
              <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-amber-600 border-t border-amber-900/40 pt-1">
                {[1, 2, 3, 4, 5, 6].map((pNum, idx) => (
                  <span
                    key={pNum}
                    className={`${
                      selectedStationIndex === idx && audioState.source === 'radio'
                        ? 'text-amber-300 font-bold bg-amber-950/80 px-1 rounded border border-amber-700/50'
                        : ''
                    }`}
                  >
                    [{pNum}] {RADIO_STATIONS[idx]?.frequency || 'FM'}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <span className="text-[11px] font-mono text-amber-950 tracking-widest font-bold">
                -- BMW DISABLED --
              </span>
            </div>
          )}
        </div>

        {/* Right Rotary Knob (Tune / Sel) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={handleNext}
            className="w-18 h-18 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-700 to-zinc-900 border-2 border-zinc-600 shadow-[0_4px_12px_rgba(0,0,0,0.85)] cursor-pointer hover:border-amber-400 transition-colors relative flex items-center justify-center group"
            title="Sonraki İstasyon / Parça Arama"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-inner">
              <SkipForward className="w-4 h-4 text-amber-400 group-hover:text-amber-300 transition-colors" />
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            TUNE / SEL
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SECTION: TONE, MODE, BAND & 1-6 MEMORY BUTTONS     */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1 border-t border-zinc-800/80">
        {/* Controls: Play/Pause, Prev, Next */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => audioEngine.togglePlay()}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-zinc-700 flex items-center justify-center shadow transition-all"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrev}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 flex items-center justify-center shadow transition-all"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 flex items-center justify-center shadow transition-all"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3 h-3" />
          </button>
        </div>

        {/* 1 - 6 Station Preset Buttons */}
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPreset(idx)}
              className={`w-7 h-7 rounded text-[11px] font-mono font-bold border transition-all ${
                selectedStationIndex === idx && audioState.source === 'radio'
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/60 shadow-[0_0_6px_rgba(245,158,11,0.4)]'
                  : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 border-zinc-700'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        {/* Function Keys: TONE, MODE, BAND */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenEqualizer}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-amber-400 text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all"
            title="TONE (Ses / EQ Ayarları)"
          >
            <Sliders className="w-3 h-3" />
            <span>TONE</span>
          </button>

          <button
            onClick={handleToggleMode}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all"
            title="MODE (Radio / CD Geçişi)"
          >
            <Radio className="w-3 h-3 text-amber-400" />
            <span>MODE</span>
          </button>

          <button
            onClick={() =>
              setActiveBand(activeBand === 'FM1' ? 'FM2' : activeBand === 'FM2' ? 'AM' : 'FM1')
            }
            className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-400 text-[10px] font-mono font-bold shadow transition-all cursor-pointer"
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

