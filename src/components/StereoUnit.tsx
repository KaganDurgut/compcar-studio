/**
 * CompCar Studio - Pioneer DEH-P88RS Component (Reference Series — 780x260)
 * Authentic 2006 Audiophile Retro Hi-Fi Head Unit:
 * - Brushed black anodized aluminum faceplate with symmetrical silver Dual Rotary Commanders.
 * - Pure White / Ice-Blue high-contrast Organic EL (OEL) Matrix Display.
 * - Real 3 DISP visual modes:
 *   1. SPECTRUM: 16-Band OEL Matrix Spectrum Analyzer + Track/Station info
 *   2. LEVEL: Dual-Channel L/R Digital/Analog VU Level Meters (balance-weighted)
 *   3. CLOCK: Large OEL Digital Clock (HH:MM:SS) + RDS / Bitrate Format readout
 * - Live L/R Balance status bar, matching [TUNER] standby prompt, stale-closure-free rotary drag.
 * - Right Rotary Commander: wheel/drag for Prev/Next track or station, click for Play/Pause.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Disc,
  Radio,
  Sliders,
  Power,
  Play,
  Pause,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface PioneerUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

export const PioneerUnit: React.FC<PioneerUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [illumination, setIllumination] = useState<'white' | 'blue'>('white');
  const [displayMode, setDisplayMode] = useState<'spectrum' | 'level' | 'clock'>('spectrum');
  const [clockStr, setClockStr] = useState<string>('12:00:00');
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(16).fill(0));

  const selectedStationIndex = audioState.currentStationIndex;
  const isRotatingRef = useRef(false);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  // Realtime HH:MM:SS clock for OEL Clock mode
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClockStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(
          d.getSeconds()
        ).padStart(2, '0')}`
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Update OEL matrix visualizer bins via requestAnimationFrame
  useEffect(() => {
    let animId: number;
    const updateSpectrum = () => {
      if (audioState.isPlaying && isPowerOn) {
        setVisualizerBins(audioEngine.getVisualizerData(16));
      } else {
        setVisualizerBins(new Array(16).fill(0));
      }
      animId = requestAnimationFrame(updateSpectrum);
    };
    animId = requestAnimationFrame(updateSpectrum);
    return () => cancelAnimationFrame(animId);
  }, [audioState.isPlaying, isPowerOn]);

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

  // Left Silver Rotary Commander: Stale-closure-free vertical drag + wheel for Volume
  const handleLeftRotaryMouseDown = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    isRotatingRef.current = true;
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
      isRotatingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleLeftRotaryWheel = (e: React.WheelEvent) => {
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

  // Right Silver Rotary Commander: Wheel/Drag for Prev/Next, Clean Click for Play/Pause
  const handleRightRotaryMouseDown = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    let stepped = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (!stepped && Math.abs(deltaY) > 22) {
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

  const handleRightRotaryWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.deltaY < 0) handleNext();
    else handlePrev();
  };

  // Dual Illumination Palette (Pure White / Ice-Blue OEL)
  const isWhite = illumination === 'white';
  const oelDotActive = isWhite
    ? 'bg-zinc-100 shadow-[0_0_6px_#ffffff]'
    : 'bg-sky-300 shadow-[0_0_6px_#38bdf8]';
  const oelDotInactive = isWhite ? 'bg-zinc-900/70' : 'bg-sky-950/60';
  const oelTextColor = isWhite ? 'text-white' : 'text-sky-300';
  const oelSubText = isWhite ? 'text-zinc-400' : 'text-sky-400/75';
  const oelBgTint = isWhite ? 'bg-[#07090d]' : 'bg-[#030b16]';
  const oelBorder = isWhite ? 'border-zinc-700/70' : 'border-sky-800/50';

  // Compute Dual-Channel L/R VU levels weighted by stereo balance
  const avgEnergy =
    visualizerBins.reduce((acc, v) => acc + v, 0) / Math.max(1, visualizerBins.length);
  const leftWeight = audioState.balance <= 0 ? 1 : Math.max(0.15, 1 - audioState.balance);
  const rightWeight = audioState.balance >= 0 ? 1 : Math.max(0.15, 1 + audioState.balance);
  const leftVuLevel = Math.min(1, avgEnergy * 1.45 * leftWeight);
  const rightVuLevel = Math.min(1, avgEnergy * 1.45 * rightWeight);

  const balanceLabel =
    Math.abs(audioState.balance) < 0.05
      ? 'L/R CENTER'
      : audioState.balance < 0
      ? `L ${Math.round(Math.abs(audioState.balance) * 100)}%`
      : `R ${Math.round(audioState.balance * 100)}%`;

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#17181c] via-[#0f1013] to-[#08090b] rounded-2xl border-4 border-[#2b2d34] shadow-[0_25px_60px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.12), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Brushed Black Anodized Aluminum Horizontal Grain Overlay */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px)',
        }}
      />

      {/* ========================================================= */}
      {/* TOP SECTION: MOTORIZED CD SLOT & REFERENCE SERIES BADGE   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-0.5 border-b border-zinc-800/90 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black tracking-widest text-zinc-200 font-mono">
            Pioneer
          </span>
          <span className="text-[10px] tracking-wider text-zinc-500 font-mono">
            DEH-P88RS &bull; REFERENCE SERIES
          </span>
        </div>

        {/* Motorized CD Loading Slot */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="w-72 h-3 bg-zinc-950 rounded-full border border-zinc-700/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-sky-400/70 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-16 h-0.5 bg-zinc-800 rounded group-hover:bg-sky-300 group-hover:shadow-[0_0_8px_rgba(56,189,248,0.85)] transition-all" />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => isPowerOn && setIllumination(isWhite ? 'blue' : 'white')}
            className="text-[10px] font-mono px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title="OEL Rengini Değiştir (Saf Beyaz / Buz Mavisi)"
          >
            OEL: {isWhite ? 'WHITE' : 'ICE'}
          </button>

          <button
            onClick={() => onTogglePower && onTogglePower()}
            className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
              isPowerOn
                ? 'bg-sky-950/80 text-sky-300 border-sky-500/60 shadow-[0_0_8px_rgba(56,189,248,0.45)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç / Kapat)"
          >
            <Power className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER: SYMMETRICAL SILVER ROTARY COMMANDERS & OEL SCREEN */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        {/* Left Silver Rotary Commander (Volume) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onMouseDown={handleLeftRotaryMouseDown}
            onWheel={handleLeftRotaryWheel}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-400 border-2 border-zinc-300/90 shadow-[0_6px_16px_rgba(0,0,0,0.85)] cursor-ns-resize relative flex items-center justify-center group"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: isRotatingRef.current ? 'none' : 'transform 0.08s ease-out',
            }}
            title="Sesi Ayarlamak İçin Yukarı/Aşağı Sürükleyin veya Tekerleği Çevirin"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-700/40 pointer-events-none" />
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-zinc-300 via-zinc-100 to-zinc-400 border border-zinc-400 flex items-center justify-center shadow-inner">
              <Volume2 className="w-4 h-4 text-zinc-800" />
            </div>
            <div className="absolute top-1.5 w-1 h-2.5 bg-sky-500 rounded-full shadow-[0_0_6px_#38bdf8] pointer-events-none" />
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            VOL / M.C.
          </span>
        </div>

        {/* High-Contrast Organic EL (OEL) Matrix Display */}
        <div
          className={`flex-1 h-[146px] rounded-lg ${oelBgTint} border-2 ${oelBorder} relative p-3 overflow-hidden shadow-inner flex flex-col justify-between`}
        >
          {isPowerOn ? (
            <>
              {/* Top OEL Screen Header Bar */}
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold tracking-widest ${oelTextColor}`}>
                    {audioState.source === 'radio'
                      ? 'TUNER 1'
                      : audioState.source === 'local'
                      ? 'COMPACT DISC'
                      : 'STANDBY'}
                  </span>
                  {audioState.soundRetriever && (
                    <span className="text-[9px] px-1 rounded bg-sky-950/80 text-sky-300 font-mono border border-sky-700/40">
                      S.RTRV
                    </span>
                  )}
                  {audioState.subBassBoost && (
                    <span className="text-[9px] px-1 rounded bg-sky-950/80 text-sky-300 font-mono border border-sky-700/40">
                      55Hz
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono ${oelSubText}`}>
                    DSP: {audioState.currentPreset}
                  </span>
                  <button
                    onClick={() =>
                      setDisplayMode(
                        displayMode === 'spectrum'
                          ? 'level'
                          : displayMode === 'level'
                          ? 'clock'
                          : 'spectrum'
                      )
                    }
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded border border-zinc-700/80 hover:border-sky-400 transition-colors cursor-pointer ${oelTextColor}`}
                    title="Ekran Modunu Değiştir (SPECTRUM / LEVEL VU / CLOCK)"
                  >
                    DISP: {displayMode.toUpperCase()}
                  </button>
                </div>
              </div>

              {/* Main OEL Body: 3 Distinct Visual Modes */}
              {displayMode === 'clock' ? (
                /* MODE 3: LARGE DIGITAL CLOCK + RDS / BITRATE FORMAT INFO */
                <div className="flex items-center justify-between flex-1 py-1 px-2">
                  <div>
                    <div
                      className={`text-4xl font-mono font-black tracking-widest ${oelTextColor} drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]`}
                    >
                      {clockStr}
                    </div>
                    <div className={`text-[10px] font-mono mt-1 ${oelSubText}`}>
                      {audioState.source === 'radio'
                        ? `FM STEREO RDS • ${currentStation?.frequency} MHz ${currentStation?.name}`
                        : audioState.source === 'local'
                        ? `24-BIT BURR-BROWN DAC • ${audioState.trackTitle}`
                        : 'PRESS [TUNER] FOR FM RADIO'}
                    </div>
                  </div>
                  <div className="text-right font-mono flex flex-col items-end gap-1">
                    <span className={`text-[10px] px-2 py-0.5 rounded border ${oelBorder} ${oelTextColor} font-bold`}>
                      {audioState.source === 'local' ? 'FLAC / PCM 1411kbps' : 'RDS 192kbps'}
                    </span>
                    <span className={`text-[9px] ${oelSubText}`}>
                      {audioState.isPlaying ? 'PLAYING' : 'PAUSED'}
                    </span>
                  </div>
                </div>
              ) : (
                /* MODE 1 (SPECTRUM) & MODE 2 (DUAL L/R VU LEVEL METER) */
                <div className="flex items-center justify-between flex-1 py-1">
                  {/* Left Side: Track / Tuner Info */}
                  <div className="flex-1 pr-3 max-w-[255px]">
                    {audioState.source === 'radio' ? (
                      <>
                        <div className="flex items-baseline gap-2">
                          <span className={`text-2xl font-mono font-black tracking-tight ${oelTextColor}`}>
                            {currentStation?.frequency || '100.0'}
                          </span>
                          <span className="text-xs font-mono text-zinc-400">MHz FM</span>
                        </div>
                        <div className={`text-xs font-mono font-bold mt-0.5 ${oelTextColor}`}>
                          <MarqueeText text={currentStation?.name || 'POWER FM'} />
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          <MarqueeText
                            text={`RDS: ${currentStation?.rdsText || 'LIVE BROADCAST'}`}
                          />
                        </div>
                      </>
                    ) : audioState.source === 'local' ? (
                      <>
                        <div className={`text-sm font-mono font-bold ${oelTextColor}`}>
                          <MarqueeText text={audioState.trackTitle || 'Track Title'} />
                        </div>
                        <div className="text-xs font-mono text-zinc-300">
                          <MarqueeText text={audioState.artist || 'Artist Name'} />
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 mt-1">
                          TR-{Math.floor(audioState.currentTime / 60)}:
                          {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                          {Math.floor(audioState.duration / 60)}:
                          {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col justify-center">
                        <div className={`text-xl font-mono font-black tracking-widest ${oelTextColor}`}>
                          NO DISC
                        </div>
                        <p className="text-[10px] font-mono text-zinc-500 mt-1">
                          PRESS [TUNER] FOR FM RADIO
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Right Side: Spectrum OR Dual-Channel L/R VU Level Meter */}
                  {displayMode === 'spectrum' ? (
                    <div className="w-[205px] h-[76px] flex items-end justify-between gap-[3px] bg-black/50 p-1.5 rounded border border-zinc-800/80">
                      {visualizerBins.map((binValue, bandIdx) => {
                        const totalSegments = 10;
                        const activeSegments = Math.round(binValue * totalSegments);
                        return (
                          <div key={bandIdx} className="flex-1 flex flex-col justify-end gap-[2px] h-full">
                            {Array.from({ length: totalSegments }).map((_, segIdx) => {
                              const isLit = segIdx < activeSegments;
                              return (
                                <div
                                  key={segIdx}
                                  className={`w-full h-[5px] rounded-[1px] transition-all duration-75 ${
                                    isLit ? oelDotActive : oelDotInactive
                                  }`}
                                />
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* MODE 2: DUAL-CHANNEL L/R VU LEVEL METER */
                    <div className="w-[205px] h-[76px] flex flex-col justify-center gap-2 bg-black/50 px-2.5 py-2 rounded border border-zinc-800/80 font-mono">
                      <div className="flex items-center justify-between text-[8px] text-zinc-500">
                        <span>-20dB</span>
                        <span>-6dB</span>
                        <span>0dB</span>
                        <span className="text-rose-400">PEAK</span>
                      </div>

                      {/* Left Channel VU Bar */}
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9px] font-bold w-3 ${oelTextColor}`}>L</span>
                        <div className="flex-1 grid grid-cols-14 gap-[2px] h-3">
                          {Array.from({ length: 14 }).map((_, segIdx) => {
                            const lit = segIdx < Math.round(leftVuLevel * 14);
                            const isPeak = segIdx >= 11;
                            return (
                              <div
                                key={segIdx}
                                className={`h-full rounded-[1px] transition-all duration-75 ${
                                  lit
                                    ? isPeak
                                      ? 'bg-rose-400 shadow-[0_0_6px_#fb7185]'
                                      : oelDotActive
                                    : oelDotInactive
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Channel VU Bar */}
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9px] font-bold w-3 ${oelTextColor}`}>R</span>
                        <div className="flex-1 grid grid-cols-14 gap-[2px] h-3">
                          {Array.from({ length: 14 }).map((_, segIdx) => {
                            const lit = segIdx < Math.round(rightVuLevel * 14);
                            const isPeak = segIdx >= 11;
                            return (
                              <div
                                key={segIdx}
                                className={`h-full rounded-[1px] transition-all duration-75 ${
                                  lit
                                    ? isPeak
                                      ? 'bg-rose-400 shadow-[0_0_6px_#fb7185]'
                                      : oelDotActive
                                    : oelDotInactive
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom OEL Status Ticker (Live Balance L/R) */}
              <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400 border-t border-zinc-800/80 pt-1">
                <span>VOL {Math.round(audioState.volume * 62)}</span>
                <span>EQ: {audioState.currentPreset}</span>
                <span>HI-VOLT PREOUT 5V</span>
                <span className={oelTextColor}>{balanceLabel}</span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-1">
              <span className="text-lg font-mono text-zinc-700 tracking-widest">
                {clockStr.slice(0, 5)}
              </span>
              <span className="text-[10px] font-mono text-zinc-800 tracking-widest">
                -- PIONEER STANDBY --
              </span>
            </div>
          )}
        </div>

        {/* Right Silver Rotary Commander (Wheel/Drag: Prev/Next, Click: Play/Pause) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onMouseDown={handleRightRotaryMouseDown}
            onWheel={handleRightRotaryWheel}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-400 border-2 border-zinc-300/90 shadow-[0_6px_16px_rgba(0,0,0,0.85)] cursor-pointer hover:border-white transition-colors relative flex items-center justify-center group"
            title="Tıkla: Oynat / Duraklat | Tekerlek / Sürükle: Önceki / Sonraki"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-700/40 pointer-events-none" />
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-zinc-300 via-zinc-100 to-zinc-400 border border-zinc-400 flex items-center justify-center shadow-inner">
              {audioState.isPlaying ? (
                <Pause className="w-4 h-4 text-zinc-800" />
              ) : (
                <Play className="w-4 h-4 text-zinc-800" />
              )}
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            TUNE / PLAY
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SECTION: TACTILE MECHANICAL OEM BUTTONS            */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1 border-t border-zinc-800/90">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => isPowerOn && audioEngine.togglePlay()}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-200 hover:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrev}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-200 hover:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-200 hover:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => isPowerOn && audioEngine.selectStation(selectedStationIndex)}
            className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 hover:text-white text-[10px] font-mono flex items-center gap-1 shadow-sm transition-all cursor-pointer"
          >
            <Radio className="w-3 h-3 text-sky-400" />
            <span>TUNER</span>
          </button>

          <button
            onClick={() => isPowerOn && onOpenLoader()}
            className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 hover:text-white text-[10px] font-mono flex items-center gap-1 shadow-sm transition-all cursor-pointer"
          >
            <Disc className="w-3 h-3 text-sky-400" />
            <span>CD / USB</span>
          </button>
        </div>

        <button
          onClick={() => isPowerOn && onOpenEqualizer()}
          className="px-3 py-1 rounded bg-gradient-to-r from-sky-900 to-indigo-900 hover:from-sky-800 hover:to-indigo-800 border border-sky-500/50 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-[0_2px_8px_rgba(56,189,248,0.3)] transition-all cursor-pointer"
        >
          <Sliders className="w-3 h-3" />
          <span>AUDIO / EQ</span>
        </button>
      </div>
    </div>
  );
};

export default PioneerUnit;
