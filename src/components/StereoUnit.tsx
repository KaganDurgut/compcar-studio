/**
 * CompCar Studio - Pioneer DEH-P88RS Reference Series (800x238)
 * Photorealistic Factory Audiophile Hardware Redesign:
 * - Thick matte-satin black outer DIN trim bezel framing horizontal brushed silver aluminum top & bottom rails
 *   (Top: "DEH-P88RS" left, embossed italic "Pioneer" wordmark center, "⏏ OPEN" + micro metallic button top-right;
 *    Bottom: clean uncluttered brushed aluminum rail).
 * - Symmetrical giant radial spun-aluminum Rotary Commanders (4-quadrant metallic sheen + concentric lathe ring +
 *   pure white LED light halos) flanked by flush curved-cutout brushed aluminum wing paddles:
 *   Left: [EQ] / [TA·NEWS] | Right: [ESC/BAND] / [DISP/SCRL].
 * - Deep piano-black glass center with pure white (#FFFFFF) pixel OEL display & 3 DISP modes:
 *   1. Iconic Pioneer open-C circular disc/level graphic + ♪ track/station title + large elapsed time
 *   2. 16-band pure white OEL spectrum analyzer + track info
 *   3. Large OEL digital clock + FLAC/bitrate & DSP status
 */

import React, { useState, useEffect, useRef } from 'react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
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
  const [displayMode, setDisplayMode] = useState<'disc' | 'spectrum' | 'clock'>('disc');
  const [clockStr, setClockStr] = useState<string>('12:00:00');
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(16).fill(0));
  const [rightKnobAngle, setRightKnobAngle] = useState(0);

  const selectedStationIndex = audioState.currentStationIndex;
  const isRotatingRef = useRef(false);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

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
    setRightKnobAngle((a) => a + 24);
    if (audioState.source === 'bt') {
      mediaBridge.next();
    } else if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
    }
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    setRightKnobAngle((a) => a - 24);
    if (audioState.source === 'bt') {
      mediaBridge.prev();
    } else if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
    }
  };

  // Left Radial Aluminum Rotary: Drag/Wheel for Volume, Clean Click toggles Power (SRC/OFF)
  const handleLeftRotaryMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isRotatingRef.current = true;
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
      isRotatingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (!dragged && onTogglePower) {
        onTogglePower();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleLeftRotaryWheel = (e: React.WheelEvent) => {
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

  // Right Radial Aluminum Rotary: Wheel/Drag for Prev/Next, Clean Click for Play/Pause
  const handleRightRotaryMouseDown = (e: React.MouseEvent) => {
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
        audioEngine.playDeckRotaryTick();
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

  const handleCycleDisp = () => {
    if (!isPowerOn) return;
    setDisplayMode((prev) =>
      prev === 'disc' ? 'spectrum' : prev === 'spectrum' ? 'clock' : 'disc'
    );
    audioEngine.playDeckRotaryTick();
  };

  const handleBandOrSource = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'radio') {
      audioEngine.enterBtMode();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const isFlacTrack =
    audioState.source === 'local' &&
    (audioState.trackTitle.toLowerCase().includes('.flac') ||
      audioState.album.toLowerCase().includes('flac'));

  const avgEnergy =
    visualizerBins.reduce((acc, v) => acc + v, 0) / Math.max(1, visualizerBins.length);
  const discLevelPct = Math.min(100, Math.round(avgEnergy * 135));

  const formatPioneerTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    const m = String(Math.floor(safe / 60)).padStart(2, '0');
    const s = String(Math.floor(safe % 60)).padStart(2, '0');
    return `${m}' ${s}"`;
  };

  // Authentic Horizontal Brushed Silver Aluminum Texture
  const brushedAluRailStyle: React.CSSProperties = {
    backgroundImage:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 1px, rgba(0,0,0,0.03) 1px, rgba(0,0,0,0.03) 2px), linear-gradient(90deg, #e5e8ee 0%, #c8cdd6 20%, #eef1f5 50%, #c4c9d2 80%, #e1e5ec 100%)',
  };

  const brushedAluBottomStyle: React.CSSProperties = {
    backgroundImage:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 1px, rgba(0,0,0,0.04) 1px, rgba(0,0,0,0.04) 2px), linear-gradient(180deg, #cfd4dc 0%, #9ca2ac 45%, #7f8590 100%)',
  };

  // Authentic 4-Quadrant Radial Spun-Aluminum Rotary Sheen
  const spunAluminumStyle: React.CSSProperties = {
    background:
      'conic-gradient(from 15deg, #2d313a 0deg, #8b919d 28deg, #f3f6fa 52deg, #9fa6b2 78deg, #2b2f38 115deg, #7e8591 150deg, #eef2f7 188deg, #9198a4 222deg, #2c3039 262deg, #888f9b 298deg, #f4f7fb 332deg, #2d313a 360deg)',
  };

  return (
    /* Outer Thick Matte-Satin Black 1-DIN Trim Bezel (matches OEM photo) */
    <div
      className="w-[800px] min-w-[800px] max-w-[800px] h-[238px] bg-gradient-to-b from-[#1a1c20] via-[#101114] to-[#0a0b0d] rounded-[8px] p-[11px] border border-[#2c2f36] shadow-[0_28px_65px_rgba(0,0,0,0.95)] select-none font-sans"
      style={{
        boxShadow:
          'inset 0 1px 2px rgba(255,255,255,0.14), inset 0 -2px 5px rgba(0,0,0,0.9), 0 28px 65px rgba(0,0,0,0.95)',
      }}
    >
      {/* Inner Recessed Reference Series Chassis */}
      <div className="w-full h-full rounded-[4px] overflow-hidden flex flex-col justify-between bg-[#030406] border border-[#020203] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)] relative">
        {/* ================================================================= */}
        {/* 1. TOP HORIZONTAL BRUSHED SILVER ALUMINUM RAIL                    */}
        {/* ================================================================= */}
        <div
          className="h-[31px] px-3.5 flex items-center justify-between border-b-[1.5px] border-black relative z-20"
          style={brushedAluRailStyle}
        >
          {/* Left: DEH-P88RS model print */}
          <span className="text-[9.5px] font-sans font-extrabold tracking-[0.06em] text-zinc-900/90">
            DEH-P88RS
          </span>

          {/* Center: Embossed Italic Pioneer Wordmark */}
          <span
            className="text-[18px] font-black italic tracking-[-0.02em] text-[#17191e] select-none"
            style={{
              textShadow: '0 1px 0 rgba(255,255,255,0.8), 0 -0.5px 0 rgba(0,0,0,0.45)',
            }}
          >
            Pioneer
          </span>

          {/* Right: ⏏ OPEN legend + sleek recessed metallic micro-button */}
          <div className="flex items-center gap-1.5">
            <span className="text-[8px] font-sans font-bold tracking-[0.06em] text-zinc-900/85">
              &#x23CF; OPEN
            </span>
            <button
              onClick={() => isPowerOn && onOpenLoader()}
              className="w-[28px] h-[13px] rounded-[2px] bg-gradient-to-b from-[#e6e9ef] via-[#b0b6c0] to-[#7c828d] hover:brightness-110 border border-zinc-800/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_1px_2px_rgba(0,0,0,0.65)] cursor-pointer active:translate-y-[0.5px]"
              title="Motorlu Ön Panel / CD-USB-FLAC Yükle (OPEN)"
            />
          </div>
        </div>

        {/* ================================================================= */}
        {/* 2. CENTER PIANO-BLACK GLASS + WING PADDLES + ROTARIES + WHITE OEL */}
        {/* ================================================================= */}
        <div className="flex-1 bg-gradient-to-b from-[#07080b] via-[#030406] to-[#06070a] relative flex items-center justify-between overflow-hidden">
          {/* Subtle Glossy Piano-Black Glass Reflection */}
          <div className="absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.055)_0%,transparent_34%,transparent_72%,rgba(255,255,255,0.025)_100%)] pointer-events-none" />

          {/* LEFT FLUSH BRUSHED ALUMINUM WING PADDLES ([EQ] / [TA·NEWS]) */}
          <div className="h-full w-[58px] flex flex-col justify-between relative z-10 shrink-0 border-r border-black/80">
            <button
              onClick={() => {
                if (!isPowerOn) return;
                audioEngine.playDeckRotaryTick();
                onOpenEqualizer();
              }}
              className="flex-1 w-full border-b border-black/80 pl-2 text-left text-[8.5px] font-sans font-extrabold tracking-wider text-zinc-800 hover:brightness-105 cursor-pointer active:brightness-90 transition-all"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #b8bec8 0%, #d9dde4 55%, #aeb4be 100%)',
              }}
              title="7-Bant DSP Ekolayzer (EQ)"
            >
              EQ
            </button>
            <button
              onClick={() => {
                if (!isPowerOn) return;
                audioEngine.setLoudness(!audioState.loudness);
                audioEngine.playDeckRotaryTick();
              }}
              className="flex-1 w-full pl-2 text-left text-[7.5px] font-sans font-extrabold tracking-wider text-zinc-800 leading-[1.15] hover:brightness-105 cursor-pointer active:brightness-90 transition-all"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #c6cbd3 0%, #9fa5b0 55%, #7c828d 100%)',
              }}
              title="TA / NEWS (Loudness)"
            >
              TA
              <br />
              /NEWS
            </button>
          </div>

          {/* LEFT GIANT RADIAL SPUN-ALUMINUM ROTARY + PURE WHITE LED HALO */}
          <div className="relative z-20 -ml-[26px] flex items-center gap-2 shrink-0">
            <div
              onMouseDown={handleLeftRotaryMouseDown}
              onWheel={handleLeftRotaryWheel}
              className="w-[104px] h-[104px] rounded-full p-[4px] cursor-ns-resize relative flex items-center justify-center bg-[#06070a] shadow-[0_0_0_2px_#050608]"
              title="Sürükle / Tekerlek: VOLUME | Tıkla: SRC / OFF"
            >
              {/* Pure White LED Halo Ring */}
              <div
                className="w-full h-full rounded-full p-[3.5px] flex items-center justify-center transition-all duration-300"
                style={{
                  background: isPowerOn
                    ? 'radial-gradient(circle, #ffffff 68%, #dbeafe 100%)'
                    : '#262930',
                  boxShadow: isPowerOn
                    ? '0 0 18px rgba(255,255,255,0.88), inset 0 0 6px #ffffff'
                    : 'none',
                }}
              >
                {/* Chrome Bevel + Rotating Radial Spun-Aluminum Face */}
                <div
                  className="w-full h-full rounded-full p-[2.5px] bg-gradient-to-b from-white via-zinc-400 to-zinc-700 shadow-[0_6px_14px_rgba(0,0,0,0.95)]"
                  style={{
                    transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                    transition: isRotatingRef.current ? 'none' : 'transform 0.08s ease-out',
                  }}
                >
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center relative"
                    style={spunAluminumStyle}
                  >
                    {/* Fine Concentric Lathe Groove */}
                    <div className="w-[62px] h-[62px] rounded-full border border-white/25 shadow-[inset_0_1px_4px_rgba(0,0,0,0.45)]" />
                    <div className="w-[18px] h-[18px] rounded-full border border-black/15 absolute" />
                  </div>
                </div>
              </div>
            </div>

            {/* Inner Silk-Screened Legends (VOLUME / SRC·OFF) */}
            <div className="flex flex-col justify-between h-[74px] text-[7.5px] font-sans font-bold text-zinc-300/85 tracking-[0.06em] leading-tight w-[38px]">
              <span>VOLUME</span>
              <button
                onClick={() => onTogglePower && onTogglePower()}
                className="text-left hover:text-white cursor-pointer"
                title="Güç Aç/Kapat (SRC/OFF)"
              >
                SRC/OFF
              </button>
            </div>
          </div>

          {/* CENTER: PURE BLACK GLASS MONOCHROME PURE-WHITE (#FFFFFF) OEL DISPLAY */}
          <div className="flex-1 h-[108px] mx-1 rounded-[3px] bg-[#010203] border border-zinc-800/80 shadow-[inset_0_0_22px_rgba(0,0,0,1)] px-3 py-1.5 flex flex-col justify-between relative z-10 overflow-hidden">
            {/* Ultra-Fine OEL Pixel Matrix Scanlines */}
            <div
              className="absolute inset-0 pointer-events-none opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(0,0,0,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.35) 1px, transparent 1px)',
                backgroundSize: '2px 2px',
              }}
            />

            {isPowerOn ? (
              <>
                {/* OEL Top Row: Source Badge + Track/Frequency Metadata */}
                <div className="relative z-10 flex items-center justify-between font-mono text-[10px] text-white tracking-[0.1em] leading-none">
                  <div className="flex items-center gap-2.5">
                    <span className="font-black tracking-[0.14em] border-b border-white/80 pb-[1px] drop-shadow-[0_0_5px_rgba(255,255,255,0.7)]">
                      {audioState.source === 'local'
                        ? isFlacTrack
                          ? 'FLAC'
                          : 'CD'
                        : audioState.source === 'bt'
                        ? 'BT AUDIO'
                        : audioState.source === 'radio'
                        ? 'FM1'
                        : 'OFF'}
                    </span>
                    <span className="opacity-95 text-[9.5px]">
                      {audioState.source === 'local'
                        ? `${isFlacTrack ? '24BIT' : 'MP3'} FLD01 TRK01`
                        : audioState.source === 'bt'
                        ? audioState.btConnected
                          ? mediaBridge.getProviderLabel(audioState.btProvider, audioState.btAppName)
                          : 'NO DEVICE'
                        : audioState.source === 'radio'
                        ? `STEREO  ${currentStation?.frequency} MHz${
                            audioState.radioStatus === 'connecting'
                              ? ' • WAIT'
                              : audioState.radioStatus === 'live'
                              ? ' • LIVE'
                              : audioState.radioStatus === 'error'
                              ? ' • ERR'
                              : ''
                          }`
                        : 'STANDBY'}
                    </span>
                  </div>
                  <span className="text-[9px] opacity-80">
                    V{Math.round(audioState.volume * 62)}
                  </span>
                </div>

                {/* OEL Main Body */}
                {displayMode === 'clock' ? (
                  <div className="relative z-10 flex-1 flex items-center justify-between px-1">
                    <div>
                      <div className="text-[28px] font-mono font-black text-white tracking-[0.16em] leading-none drop-shadow-[0_0_8px_rgba(255,255,255,0.75)]">
                        {clockStr}
                      </div>
                      <div className="text-[9.5px] font-mono text-zinc-300 mt-1 truncate max-w-[210px]">
                        {audioState.source === 'local' || audioState.source === 'bt'
                          ? audioState.trackTitle
                          : audioState.source === 'radio'
                          ? `${currentStation?.name} • RDS`
                          : 'PRESS [BAND] OR [OPEN]'}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[9px] text-white/85">
                      <div className="border border-white/40 px-1.5 py-0.5">
                        {audioState.source === 'local'
                          ? isFlacTrack
                            ? 'FLAC LOSSLESS'
                            : '320kbps'
                          : 'RDS / FM'}
                      </div>
                      <div className="mt-1 opacity-75">DSP: {audioState.currentPreset}</div>
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 flex-1 flex items-center justify-between gap-2 min-h-0">
                    {/* Left Track / Station Text Block with ♪ Note Icon */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      {audioState.source === 'radio' ? (
                        <>
                          <div className="flex items-center gap-1.5 text-[18px] font-mono font-black text-white tracking-[0.06em] leading-none drop-shadow-[0_0_7px_rgba(255,255,255,0.65)]">
                            <span className="text-[15px] shrink-0">♫</span>
                            <div className="min-w-0 flex-1">
                              <MarqueeText text={currentStation?.name || 'POWER FM'} />
                            </div>
                          </div>
                          <div className="text-[10px] font-mono text-white/80 mt-1.5 flex items-center justify-between gap-2">
                            <span className="truncate max-w-[145px]">
                              {currentStation?.rdsText || 'RDS STEREO'}
                            </span>
                            <span className="text-[15px] font-bold tracking-[0.08em] text-white shrink-0">
                              P0{selectedStationIndex + 1}
                            </span>
                          </div>
                        </>
                      ) : audioState.source === 'bt' ? (
                        <>
                          <div className="flex items-center gap-1.5 text-[16px] font-mono font-black text-white tracking-[0.04em] leading-none drop-shadow-[0_0_7px_rgba(255,255,255,0.65)]">
                            <span className="text-[13px] shrink-0">♫</span>
                            <div className="min-w-0 flex-1">
                              <MarqueeText
                                text={
                                  audioState.btConnected
                                    ? audioState.trackTitle || 'BT STREAM'
                                    : 'CONNECT SPOTIFY / YT'
                                }
                              />
                            </div>
                          </div>
                          <div className="text-[10px] font-mono text-white/85 mt-1.5 flex items-baseline justify-between gap-2">
                            <span className="truncate max-w-[140px]">
                              {audioState.btConnected
                                ? audioState.artist ||
                                  mediaBridge.getProviderLabel(
                                    audioState.btProvider,
                                    audioState.btAppName
                                  )
                                : 'BT READY'}
                            </span>
                            <span className="text-[14px] font-bold tracking-[0.08em] text-white shrink-0">
                              {audioState.btConnected
                                ? formatPioneerTime(audioState.currentTime)
                                : 'BT'}
                            </span>
                          </div>
                        </>
                      ) : audioState.source === 'local' ? (
                        <>
                          <div className="flex items-center gap-1.5 text-[17px] font-mono font-black text-white tracking-[0.05em] leading-none drop-shadow-[0_0_7px_rgba(255,255,255,0.65)]">
                            <span className="text-[15px] shrink-0">♫</span>
                            <div className="min-w-0 flex-1">
                              <MarqueeText text={audioState.trackTitle || 'FANTASIA.MP3'} />
                            </div>
                          </div>
                          <div className="text-[10px] font-mono text-white/85 mt-1.5 flex items-baseline justify-between gap-2">
                            <span>{isFlacTrack ? 'FLAC 960kbps' : '320kbps'}</span>
                            <span className="text-[16px] font-bold tracking-[0.08em] text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.6)]">
                              {formatPioneerTime(audioState.currentTime)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[17px] font-mono font-black text-white tracking-[0.14em] leading-none">
                            NO DISC
                          </div>
                          <div className="text-[9.5px] font-mono text-white/70 mt-1.5">
                            PRESS [BAND] OR [OPEN]
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right Graphic: Iconic Pioneer Open-C Circular Disc Graphic OR 16-Band White OEL Spectrum */}
                    {displayMode === 'disc' ? (
                      <div className="w-[62px] h-[62px] shrink-0 flex items-center justify-center relative">
                        <svg viewBox="0 0 64 64" className="w-full h-full">
                          {/* Outer Iconic Pioneer Open-C Disc Ring */}
                          <path
                            d="M 55,24 A 24,24 0 1,0 55,40"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            style={{ filter: 'drop-shadow(0 0 4px rgba(255,255,255,0.85))' }}
                          />
                          {/* Inner Horizontal Disc Arm Bar */}
                          <path
                            d="M 32,27 L 57,27 L 57,37 L 32,37 A 5,5 0 0,1 32,27 Z"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2.2"
                            style={{ filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.8))' }}
                          />
                          {/* Dynamic Audio Energy Inner Pulse Ring */}
                          <circle
                            cx="32"
                            cy="32"
                            r={Math.max(4, Math.min(18, 5 + discLevelPct * 0.13))}
                            fill="none"
                            stroke="rgba(255,255,255,0.45)"
                            strokeWidth="1.5"
                            strokeDasharray="3 2"
                          />
                        </svg>
                      </div>
                    ) : (
                      <div className="w-[118px] h-[58px] shrink-0 flex items-end justify-between gap-[2px] border border-white/20 bg-black p-1">
                        {visualizerBins.map((val, idx) => {
                          const segs = 8;
                          const lit = Math.round(val * segs);
                          return (
                            <div
                              key={idx}
                              className="flex-1 flex flex-col justify-end gap-[2px] h-full"
                            >
                              {Array.from({ length: segs }).map((_, sIdx) => (
                                <div
                                  key={sIdx}
                                  className={`w-full h-[4.5px] ${
                                    sIdx < lit
                                      ? 'bg-white shadow-[0_0_5px_#ffffff]'
                                      : 'bg-zinc-900/90'
                                  }`}
                                />
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* OEL Subtle Bottom Status Strip */}
                <div className="relative z-10 flex items-center justify-between text-[8px] font-mono text-white/65 tracking-wider leading-none">
                  <span>{audioState.soundRetriever ? 'S.RTRV' : 'DIRECT'}</span>
                  <span>{audioState.loudness ? 'LOUD' : 'FLAT'}</span>
                  <span>{audioState.currentPreset}</span>
                </div>
              </>
            ) : (
              <div className="relative z-10 flex-1 flex items-center justify-center">
                <span className="text-sm font-mono text-zinc-700 tracking-[0.22em]">
                  {clockStr.slice(0, 5)}
                </span>
              </div>
            )}
          </div>

          {/* RIGHT GIANT RADIAL SPUN-ALUMINUM ROTARY + PURE WHITE LED HALO */}
          <div className="relative z-20 -mr-[26px] flex items-center gap-2 shrink-0">
            {/* Inner Silk-Screened Legends (DISP OFF / TRK◄◄·SEEK / DISC·CH) */}
            <div className="flex flex-col justify-between h-[82px] text-[7px] font-sans font-bold text-zinc-300/85 tracking-[0.05em] leading-[1.15] text-right w-[44px]">
              <button
                onClick={handleCycleDisp}
                className="text-right hover:text-white cursor-pointer opacity-75"
                title="Ekran Modu (DISP)"
              >
                DISP OFF ◂
              </button>
              <button
                onClick={handlePrev}
                className="text-right hover:text-white cursor-pointer"
                title="Önceki Parça / İstasyon"
              >
                TRK ◄◄
                <br />
                /SEEK
              </button>
              <button
                onClick={handleNext}
                className="text-right hover:text-white cursor-pointer"
                title="Sonraki Parça / İstasyon"
              >
                DISC
                <br />
                /CH ↕
              </button>
            </div>

            <div
              onMouseDown={handleRightRotaryMouseDown}
              onWheel={handleRightRotaryWheel}
              className="w-[104px] h-[104px] rounded-full p-[4px] cursor-pointer relative flex items-center justify-center bg-[#06070a] shadow-[0_0_0_2px_#050608]"
              title="Tıkla: Oynat / Duraklat | Tekerlek / Sürükle: Önceki / Sonraki"
            >
              {/* Pure White LED Halo Ring */}
              <div
                className="w-full h-full rounded-full p-[3.5px] flex items-center justify-center transition-all duration-300"
                style={{
                  background: isPowerOn
                    ? 'radial-gradient(circle, #ffffff 68%, #dbeafe 100%)'
                    : '#262930',
                  boxShadow: isPowerOn
                    ? '0 0 18px rgba(255,255,255,0.88), inset 0 0 6px #ffffff'
                    : 'none',
                }}
              >
                {/* Chrome Bevel + Rotating Radial Spun-Aluminum Face (clean minimalist OEM cap) */}
                <div
                  className="w-full h-full rounded-full p-[2.5px] bg-gradient-to-b from-white via-zinc-400 to-zinc-700 shadow-[0_6px_14px_rgba(0,0,0,0.95)]"
                  style={{
                    transform: `rotate(${rightKnobAngle}deg)`,
                    transition: 'transform 0.12s ease-out',
                  }}
                >
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center relative"
                    style={spunAluminumStyle}
                  >
                    <div className="w-[62px] h-[62px] rounded-full border border-white/25 shadow-[inset_0_1px_4px_rgba(0,0,0,0.45)]" />
                    <div className="w-[18px] h-[18px] rounded-full border border-black/15 absolute" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT FLUSH BRUSHED ALUMINUM WING PADDLES ([ESC/BAND] / [DISP/SCRL]) */}
          <div className="h-full w-[58px] flex flex-col justify-between relative z-10 shrink-0 border-l border-black/80">
            <button
              onClick={handleBandOrSource}
              className="flex-1 w-full border-b border-black/80 pr-2 text-right text-[7.5px] font-sans font-extrabold tracking-wider text-zinc-800 leading-[1.15] hover:brightness-105 cursor-pointer active:brightness-90 transition-all"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #b8bec8 0%, #d9dde4 55%, #aeb4be 100%)',
              }}
              title="Kaynak / Radyo Bandı (ESC/BAND: FM / BT AUDIO)"
            >
              ESC
              <br />
              /BAND
            </button>
            <button
              onClick={handleCycleDisp}
              className="flex-1 w-full pr-2 text-right text-[7.5px] font-sans font-extrabold tracking-wider text-zinc-800 leading-[1.15] hover:brightness-105 cursor-pointer active:brightness-90 transition-all"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #c6cbd3 0%, #9fa5b0 55%, #7c828d 100%)',
              }}
              title="OEL Ekran Modu Değiştir (DISC / SPECTRUM / CLOCK)"
            >
              DISP
              <br />
              /SCRL
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 3. BOTTOM CLEAN BRUSHED SILVER ALUMINUM RAIL (OEM Minimalist)     */}
        {/* ================================================================= */}
        <div
          className="h-[26px] border-t-[1.5px] border-black relative z-20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
          style={brushedAluBottomStyle}
        />
      </div>
    </div>
  );
};

export default PioneerUnit;
