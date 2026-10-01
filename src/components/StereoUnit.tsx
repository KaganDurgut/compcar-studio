/**
 * CompCar Studio - Pioneer DEH-P88RS Component
 * Authentic 2000s High-End Retro Hi-Fi Head Unit with Organic EL (OEL) Matrix Display,
 * motorized aluminum faceplate aesthetic, high-precision dual rotary knobs,
 * live spectrum analyzer bars bouncing to audio, and marquee scrolling track info.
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
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS, RadioStation } from '../data/constants';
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
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);

  // 16-Band Dynamic Visualizer Spectrum Bins
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(16).fill(0));

  // Rotary knob dragging state
  const rotaryRef = useRef<HTMLDivElement>(null);
  const isRotatingRef = useRef(false);
  const lastAngleRef = useRef(0);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  // Update matrix visualizer bins via requestAnimationFrame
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

  const handleTogglePower = () => {
    if (onTogglePower) {
      onTogglePower();
    }
  };

  // Rotary Knob Drag Interaction
  const handleRotaryMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!rotaryRef.current) return;

    isRotatingRef.current = true;
    const rect = rotaryRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    lastAngleRef.current = Math.atan2(e.clientY - centerY, e.clientX - centerX);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isRotatingRef.current) return;
      const currentAngle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX);
      let deltaAngle = currentAngle - lastAngleRef.current;

      if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
      if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;

      lastAngleRef.current = currentAngle;

      const volumeDelta = deltaAngle / (Math.PI * 2);
      const newVol = Math.max(0, Math.min(1, audioState.volume + volumeDelta));
      audioEngine.setVolume(newVol);
      audioEngine.playDeckRotaryTick();
    };

    const handleMouseUp = () => {
      isRotatingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Rotary Knob Mouse Wheel: ±2 steps (0.02 step per notch)
  const handleRotaryWheel = (e: React.WheelEvent) => {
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

  // Palette based on dual illumination preset
  const isWhite = illumination === 'white';
  const oelGlowColor = isWhite ? 'rgba(240, 246, 255, 0.9)' : 'rgba(56, 189, 248, 0.9)';
  const oelDotActive = isWhite ? 'bg-zinc-100 shadow-[0_0_6px_#ffffff]' : 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]';
  const oelDotInactive = isWhite ? 'bg-zinc-900/60' : 'bg-blue-950/60';
  const oelTextColor = isWhite ? 'text-zinc-100' : 'text-cyan-400';
  const oelBgTint = isWhite ? 'bg-[#0a0d12]' : 'bg-[#030d1a]';

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#1c1d21] via-[#121316] to-[#0a0b0d] rounded-2xl border-4 border-[#2b2d33] shadow-[0_25px_60px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.1), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Brushed Gunmetal Aluminum Faceplate Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#2d3039_1px,transparent_1px)] [background-size:12px_12px] opacity-40 pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP SECTION: MOTORIZED CD SLOT & BRAND BADGE              */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-1 border-b border-zinc-800/80 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black tracking-widest text-zinc-300 font-mono">
            Pioneer
          </span>
          <span className="text-[10px] tracking-wider text-zinc-500 font-mono">
            DEH-P88RS &bull; REFERENCE SERIES
          </span>
        </div>

        {/* Realistic Motorized CD Loading Slot */}
        <div
          onClick={onOpenLoader}
          className="w-80 h-3 bg-zinc-950 rounded-full border border-zinc-700/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-zinc-500 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-16 h-0.5 bg-zinc-800 rounded group-hover:bg-blue-400 group-hover:shadow-[0_0_8px_rgba(96,165,250,0.8)] transition-all" />
        </div>

        <div className="flex items-center gap-3">
          {/* Dual Illumination Preset Switcher */}
          <button
            onClick={() => setIllumination(isWhite ? 'blue' : 'white')}
            className="text-[10px] font-mono px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
            title="Aydınlatma Rengini Değiştir (Beyaz / Mavi OEL)"
          >
            ILLUM: {illumination.toUpperCase()}
          </button>

          {/* Power Button */}
          <button
            onClick={handleTogglePower}
            className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
              isPowerOn
                ? 'bg-red-950 text-red-400 border-red-800 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç/Kapat)"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER SECTION: DUAL ROTARY ENCODERS & OEL MATRIX DISPLAY */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        {/* Left Rotary Knob (Volume / Multi-Control) */}
        <div className="flex flex-col items-center gap-1">
          <div
            ref={rotaryRef}
            onMouseDown={handleRotaryMouseDown}
            onWheel={handleRotaryWheel}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-600 to-zinc-900 border-2 border-zinc-500/80 shadow-[0_4px_12px_rgba(0,0,0,0.8)] cursor-grab active:cursor-grabbing relative flex items-center justify-center group"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: isRotatingRef.current ? 'none' : 'transform 0.1s ease-out',
            }}
            title="Sesi Ayarlamak İçin Döndürün veya Tekerleği Çevirin"
          >
            {/* Knurled Edge Pattern */}
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-400/30 pointer-events-none" />
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 flex items-center justify-center shadow-inner">
              <Volume2 className="w-4 h-4 text-zinc-300" />
            </div>
            {/* Position Indicator Notch */}
            <div className="absolute top-1.5 w-1 h-2 bg-blue-400 rounded-full shadow-[0_0_6px_#60a5fa] pointer-events-none" />
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            VOL / M.C.
          </span>
        </div>

        {/* Pioneer Organic EL (OEL) High-Resolution Matrix Screen */}
        <div
          className={`flex-1 h-[148px] rounded-lg ${oelBgTint} border-2 border-zinc-800 relative p-3 overflow-hidden shadow-inner flex flex-col justify-between`}
        >
          {isPowerOn ? (
            <>
              {/* Top OEL Screen Header Bar */}
              <div className="flex items-center justify-between border-b border-blue-900/30 pb-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold tracking-widest ${oelTextColor}`}>
                    {audioState.source === 'radio'
                      ? 'TUNER 1'
                      : audioState.source === 'local'
                      ? 'COMPACT DISC'
                      : 'STANDBY'}
                  </span>
                  {audioState.soundRetriever && (
                    <span className="text-[9px] px-1 rounded bg-blue-950 text-blue-300 font-mono border border-blue-800/40">
                      S.RTRV
                    </span>
                  )}
                  {audioState.subBassBoost && (
                    <span className="text-[9px] px-1 rounded bg-blue-950 text-blue-300 font-mono border border-blue-800/40">
                      55Hz BASS
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono ${oelTextColor}`}>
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
                    className="text-[9px] text-zinc-400 hover:text-zinc-200 font-mono transition-colors"
                  >
                    DISP: {displayMode.toUpperCase()}
                  </button>
                </div>
              </div>

              {/* Main OEL Display Body: Track / Frequency / Spectrum */}
              <div className="flex items-center justify-between flex-1 py-1">
                {/* Left Side: Track / Tuner Info */}
                <div className="flex-1 pr-4 max-w-[260px]">
                  {audioState.source === 'radio' ? (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className={`text-2xl font-mono font-black tracking-tight ${oelTextColor}`}>
                          {RADIO_STATIONS[selectedStationIndex]?.frequency || '100.0'}
                        </span>
                        <span className="text-xs font-mono text-zinc-400">MHz FM</span>
                      </div>
                      <div className={`text-xs font-mono font-bold mt-0.5 ${oelTextColor}`}>
                        <MarqueeText
                          text={RADIO_STATIONS[selectedStationIndex]?.name || 'POWER FM'}
                        />
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400">
                        <MarqueeText
                          text={`RDS: ${RADIO_STATIONS[selectedStationIndex]?.rdsText || 'LIVE BROADCAST'}`}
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
                    // Authentic OEM Standby State
                    <div className="flex flex-col justify-center">
                      <div className={`text-xl font-mono font-black tracking-widest ${oelTextColor}`}>
                        NO DISC
                      </div>
                      <p className="text-[10px] font-mono text-zinc-500 mt-1">
                        PRESS [SRC] FOR FM TUNER
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Side: High-Resolution 16-Band OEL Matrix Visualizer */}
                <div className="w-[200px] h-[78px] flex items-end justify-between gap-[3px] bg-black/40 p-1.5 rounded border border-blue-900/30">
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
              </div>

              {/* Bottom OEL Status Ticker */}
              <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400 border-t border-blue-900/30 pt-1">
                <span>VOL {Math.round(audioState.volume * 40)}</span>
                <span>EQ: {audioState.currentPreset}</span>
                <span>PIONEER HI-VOLT PREOUT 5V</span>
                <span>L/R 0dB</span>
              </div>
            </>
          ) : (
            // Power OFF screen
            <div className="flex items-center justify-center h-full">
              <span className="text-[11px] font-mono text-zinc-700 tracking-widest">
                -- PIONEER STANDBY --
              </span>
            </div>
          )}
        </div>

        {/* Right Rotary Knob (Tune / Track Search) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={handleNext}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-600 to-zinc-900 border-2 border-zinc-500/80 shadow-[0_4px_12px_rgba(0,0,0,0.8)] cursor-pointer hover:border-zinc-300 transition-colors relative flex items-center justify-center group"
            title="Sonraki İstasyon / Parça"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-400/30 pointer-events-none" />
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 flex items-center justify-center shadow-inner">
              <SkipForward className="w-4 h-4 text-zinc-300 group-hover:text-white transition-colors" />
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            TUNE / TRACK
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SECTION: TACTILE MECHANICAL OEM BUTTONS            */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1 border-t border-zinc-800/80">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => audioEngine.togglePlay()}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-300 hover:text-white flex items-center justify-center shadow-sm transition-all"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrev}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-300 hover:text-white flex items-center justify-center shadow-sm transition-all"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 text-zinc-300 hover:text-white flex items-center justify-center shadow-sm transition-all"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3 h-3" />
          </button>
        </div>

        {/* Source & Tuning Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const station = RADIO_STATIONS[selectedStationIndex];
              audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
            }}
            className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-white text-[10px] font-mono flex items-center gap-1 shadow-sm transition-all"
          >
            <Radio className="w-3 h-3 text-blue-400" />
            <span>TUNER</span>
          </button>

          <button
            onClick={onOpenLoader}
            className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-white text-[10px] font-mono flex items-center gap-1 shadow-sm transition-all"
          >
            <Disc className="w-3 h-3 text-blue-400" />
            <span>CD / USB</span>
          </button>
        </div>

        {/* Equalizer & Audio Config Modal Trigger */}
        <button
          onClick={onOpenEqualizer}
          className="px-3 py-1 rounded bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 border border-blue-500/50 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-[0_2px_8px_rgba(59,130,246,0.3)] transition-all cursor-pointer"
        >
          <Sliders className="w-3 h-3" />
          <span>AUDIO / EQ</span>
        </button>
      </div>
    </div>
  );
};

export default PioneerUnit;

