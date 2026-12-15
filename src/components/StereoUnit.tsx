/**
 * CompCar Studio - Pioneer DEH-P88RS Reference Series (780x250)
 * True 1:1 Audiophile Hardware Redesign:
 * - Outer glossy black DIN trim bezel framing brushed silver aluminum top & bottom fascia rails
 *   ("DEH-P88RS" left, embossed chrome "Pioneer" center, "⏏/OPEN" top-right) and deep piano-black center glass.
 * - Symmetrical Left & Right radial brushed aluminum Rotary Commanders (conic-gradient sheen + pure white LED halo).
 * - Outer 2-piece metallic wing paddles: [EQ] & [TA/NEWS] on left; [ESC/BAND] & [DISP/SCRL] on right.
 * - Inner silk-screened legends: VOLUME / SRC·OFF (left); TRK◄◄·SEEK / DISC·CH (right).
 * - Monochrome pure white (#F8FAFC) pixel OEL display with 3 DISP modes:
 *   1. Iconic Pioneer circular disc/level gauge + track info
 *   2. 16-band pure white OEL spectrum analyzer + track info
 *   3. Large OEL digital clock + bitrate/RDS info
 */

import React, { useState, useEffect, useRef } from 'react';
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
  const [displayMode, setDisplayMode] = useState<'disc' | 'spectrum' | 'clock'>('disc');
  const [clockStr, setClockStr] = useState<string>('12:00:00');
  const [visualizerBins, setVisualizerBins] = useState<number[]>(new Array(16).fill(0));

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
    if (audioState.source === 'radio') {
      audioEngine.nextStation();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const avgEnergy =
    visualizerBins.reduce((acc, v) => acc + v, 0) / Math.max(1, visualizerBins.length);
  const discLevelPct = Math.min(100, Math.round(avgEnergy * 135));

  const formatPioneerTime = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(Math.floor(sec % 60)).padStart(2, '0');
    return `${m}'${s}"`;
  };

  const balanceLabel =
    Math.abs(audioState.balance) < 0.05
      ? 'L/R 0'
      : audioState.balance < 0
      ? `L${Math.round(Math.abs(audioState.balance) * 15)}`
      : `R${Math.round(audioState.balance * 15)}`;

  const brushedAluStyle: React.CSSProperties = {
    backgroundImage:
      'linear-gradient(180deg, #d8dce2 0%, #aeb4bd 42%, #8c929c 65%, #bfc5ce 100%), repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 2px)',
  };

  const radialMetalStyle: React.CSSProperties = {
    background:
      'conic-gradient(from 45deg, #d4d8de, #8a9099, #eef1f5, #7d838c, #d4d8de, #8c929b, #f3f5f8, #7f858e, #d4d8de)',
  };

  return (
    /* Outer Glossy Black DIN Trim Bezel */
    <div className="w-[780px] h-[250px] bg-[#08090b] rounded-xl p-[7px] border-2 border-[#23262c] shadow-[0_30px_70px_rgba(0,0,0,0.95)] select-none font-sans">
      {/* Inner Metallic Reference Chassis */}
      <div className="w-full h-full rounded-lg overflow-hidden flex flex-col justify-between bg-[#050608] border border-[#3a3e47] relative">
        {/* ========================================================= */}
        {/* TOP BRUSHED SILVER ALUMINUM RAIL                          */}
        {/* ========================================================= */}
        <div
          className="h-[34px] px-4 flex items-center justify-between border-b border-black/80 shadow-sm relative z-10"
          style={brushedAluStyle}
        >
          <span className="text-[11px] font-mono font-black tracking-[0.12em] text-zinc-900/90">
            DEH-P88RS
          </span>

          {/* Embossed Chrome Pioneer Wordmark */}
          <span
            className="text-[17px] font-black tracking-[0.18em] text-zinc-900 select-none"
            style={{ textShadow: '0 1px 0 rgba(255,255,255,0.65)' }}
          >
            Pioneer
          </span>

          {/* Top-Right ⏏ / OPEN button */}
          <button
            onClick={() => isPowerOn && onOpenLoader()}
            className="px-2.5 py-0.5 rounded-[3px] bg-zinc-900/85 hover:bg-black text-zinc-100 text-[9.5px] font-mono font-bold tracking-wider border border-zinc-700 shadow-inner cursor-pointer transition-colors"
            title="Motorlu Ön Panel / CD-USB Yükle (OPEN)"
          >
            &#x23CF; OPEN
          </button>
        </div>

        {/* ========================================================= */}
        {/* CENTER PIANO-BLACK GLASS LAYER: DUAL ROTARIES + WHITE OEL */}
        {/* ========================================================= */}
        <div className="flex-1 bg-gradient-to-b from-[#0b0c10] via-[#040507] to-[#08090c] px-3 flex items-center justify-between gap-2 relative">
          {/* Glossy Piano-Black Glass Reflection */}
          <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.06)_0%,transparent_38%,transparent_72%,rgba(255,255,255,0.03)_100%)] pointer-events-none" />

          {/* LEFT ASSEMBLY: 2-Piece Wing Paddles + Silver Rotary + Inner Silk-Screen Labels */}
          <div className="flex items-center gap-1.5 relative z-10 shrink-0">
            {/* Left Metal Wing Paddles (EQ / TA·NEWS) */}
            <div className="flex flex-col gap-1.5 w-[44px]">
              <button
                onClick={() => isPowerOn && onOpenEqualizer()}
                className="h-[34px] rounded-l-md rounded-r-[2px] border border-zinc-500/80 text-[9px] font-mono font-black text-zinc-900 shadow cursor-pointer active:brightness-90"
                style={brushedAluStyle}
                title="7-Bant DSP Ekolayzer (EQ)"
              >
                EQ
              </button>
              <button
                onClick={() => isPowerOn && audioEngine.setLoudness(!audioState.loudness)}
                className="h-[34px] rounded-l-md rounded-r-[2px] border border-zinc-500/80 text-[8px] font-mono font-black text-zinc-900 leading-tight shadow cursor-pointer active:brightness-90"
                style={brushedAluStyle}
                title="TA / NEWS (Loudness Toggle)"
              >
                TA
                <br />
                NEWS
              </button>
            </div>

            {/* Left Giant Radial Brushed Silver Rotary with Pure White LED Halo */}
            <div
              onMouseDown={handleLeftRotaryMouseDown}
              onWheel={handleLeftRotaryWheel}
              className="w-[82px] h-[82px] rounded-full p-[3px] cursor-ns-resize relative flex items-center justify-center"
              style={{
                background: isPowerOn ? '#ffffff' : '#2a2d34',
                boxShadow: isPowerOn
                  ? '0 0 16px rgba(255,255,255,0.75), inset 0 0 4px #ffffff'
                  : 'none',
              }}
              title="Sürükle / Tekerlek: VOLUME | Tıkla: SRC / OFF"
            >
              <div
                className="w-full h-full rounded-full border border-zinc-400 shadow-[inset_0_2px_6px_rgba(255,255,255,0.6),0_6px_14px_rgba(0,0,0,0.9)] flex items-center justify-center relative"
                style={{
                  ...radialMetalStyle,
                  transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                  transition: isRotatingRef.current ? 'none' : 'transform 0.08s ease-out',
                }}
              >
                <div className="w-[50px] h-[50px] rounded-full border border-zinc-500/50 bg-gradient-to-br from-zinc-200/80 via-zinc-300/70 to-zinc-400/80 shadow-inner" />
                <div className="absolute top-1.5 w-[2.5px] h-2.5 bg-zinc-900 rounded-full pointer-events-none" />
              </div>
            </div>

            {/* Inner Silk-Screened Labels (VOLUME / SRC·OFF) */}
            <div className="flex flex-col justify-between h-[66px] text-[8px] font-mono text-zinc-400 tracking-wider leading-tight w-[42px]">
              <span>VOLUME</span>
              <button
                onClick={() => onTogglePower && onTogglePower()}
                className="text-left hover:text-white cursor-pointer"
                title="Güç Aç/Kapat"
              >
                SRC
                <br />
                /OFF
              </button>
            </div>
          </div>

          {/* CENTER: PURE BLACK GLASS MONOCHROME WHITE (#F8FAFC) OEL DISPLAY */}
          <div className="flex-1 h-[126px] rounded-[4px] bg-[#020305] border border-zinc-800/90 shadow-[inset_0_0_20px_rgba(0,0,0,1)] px-3 py-2 flex flex-col justify-between relative z-10 overflow-hidden">
            {isPowerOn ? (
              <>
                {/* OEL Top Row */}
                <div className="flex items-center justify-between text-[9.5px] font-mono text-[#F8FAFC] border-b border-white/15 pb-1">
                  <div className="flex items-center gap-2">
                    <span className="px-1 bg-[#F8FAFC] text-black font-black rounded-[1px]">
                      {audioState.source === 'local'
                        ? 'CD'
                        : audioState.source === 'radio'
                        ? 'FM1'
                        : 'OFF'}
                    </span>
                    <span className="tracking-wider opacity-90">
                      {audioState.source === 'local'
                        ? 'MP3/FLAC  TRK 01'
                        : audioState.source === 'radio'
                        ? `STEREO  ${currentStation?.frequency} MHz`
                        : 'STANDBY'}
                    </span>
                  </div>
                  <span className="text-[9px] opacity-80">
                    VOL {Math.round(audioState.volume * 62)} &bull; {balanceLabel}
                  </span>
                </div>

                {/* OEL Main Body */}
                {displayMode === 'clock' ? (
                  <div className="flex-1 flex items-center justify-between px-2">
                    <div>
                      <div className="text-3xl font-mono font-black text-[#F8FAFC] tracking-[0.16em] drop-shadow-[0_0_10px_rgba(248,250,252,0.7)]">
                        {clockStr}
                      </div>
                      <div className="text-[9.5px] font-mono text-zinc-400 mt-0.5 truncate max-w-[230px]">
                        {audioState.source === 'local'
                          ? audioState.trackTitle
                          : audioState.source === 'radio'
                          ? `${currentStation?.name} • RDS`
                          : 'PRESS [BAND] FOR FM TUNER'}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[9.5px] text-[#F8FAFC]/80">
                      <div className="border border-white/30 px-1.5 py-0.5 rounded-[2px]">
                        {audioState.source === 'local' ? 'FLAC / 320kbps' : 'RDS / 192kbps'}
                      </div>
                      <div className="mt-1 text-zinc-400">DSP: {audioState.currentPreset}</div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-between gap-2 py-1 min-w-0">
                    {/* Left Text Block */}
                    <div className="flex-1 min-w-0">
                      {audioState.source === 'radio' ? (
                        <>
                          <div className="text-[17px] font-mono font-black text-[#F8FAFC] tracking-wide drop-shadow-[0_0_8px_rgba(248,250,252,0.55)]">
                            <MarqueeText text={currentStation?.name || 'POWER FM'} />
                          </div>
                          <div className="text-[10px] font-mono text-zinc-300 mt-0.5">
                            <MarqueeText text={currentStation?.rdsText || 'RDS LIVE'} />
                          </div>
                        </>
                      ) : audioState.source === 'local' ? (
                        <>
                          <div className="text-[16px] font-mono font-black text-[#F8FAFC] tracking-wide drop-shadow-[0_0_8px_rgba(248,250,252,0.55)]">
                            <MarqueeText text={audioState.trackTitle || 'TRACK 01'} />
                          </div>
                          <div className="text-[10px] font-mono text-zinc-300 mt-0.5">
                            <MarqueeText text={audioState.artist || 'ARTIST'} />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[18px] font-mono font-black text-[#F8FAFC] tracking-[0.14em]">
                            NO DISC
                          </div>
                          <div className="text-[9.5px] font-mono text-zinc-400 mt-0.5">
                            PRESS [BAND] OR [OPEN]
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right Graphic: Iconic Pioneer Circular Disc/Level Gauge OR 16-Band White Spectrum */}
                    {displayMode === 'disc' ? (
                      <div className="w-[72px] h-[72px] shrink-0 flex items-center justify-center relative">
                        <svg viewBox="0 0 80 80" className="w-full h-full">
                          <circle
                            cx="40"
                            cy="40"
                            r="32"
                            fill="none"
                            stroke="rgba(248,250,252,0.16)"
                            strokeWidth="5"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="32"
                            fill="none"
                            stroke="#F8FAFC"
                            strokeWidth="5"
                            strokeDasharray={`${(discLevelPct / 100) * 201} 201`}
                            strokeLinecap="butt"
                            transform="rotate(-90 40 40)"
                            style={{ filter: 'drop-shadow(0 0 4px rgba(248,250,252,0.85))' }}
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="16"
                            fill="none"
                            stroke="rgba(248,250,252,0.35)"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                          />
                          <circle cx="40" cy="40" r="5" fill="#F8FAFC" />
                        </svg>
                        <span className="absolute bottom-0 text-[7.5px] font-mono text-[#F8FAFC]/80">
                          {discLevelPct}%
                        </span>
                      </div>
                    ) : (
                      <div className="w-[126px] h-[64px] shrink-0 flex items-end justify-between gap-[2px] border border-white/15 bg-black/70 p-1">
                        {visualizerBins.map((val, idx) => {
                          const segs = 8;
                          const lit = Math.round(val * segs);
                          return (
                            <div key={idx} className="flex-1 flex flex-col justify-end gap-[2px] h-full">
                              {Array.from({ length: segs }).map((_, sIdx) => (
                                <div
                                  key={sIdx}
                                  className={`w-full h-[5px] ${
                                    sIdx < lit
                                      ? 'bg-[#F8FAFC] shadow-[0_0_5px_#ffffff]'
                                      : 'bg-zinc-900'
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

                {/* OEL Bottom Row: Bitrate + Elapsed Time */}
                <div className="flex items-center justify-between text-[9px] font-mono text-[#F8FAFC]/85 border-t border-white/15 pt-1">
                  <span>
                    {audioState.source === 'local' ? 'FLAC / 320kbps' : 'FM STEREO RDS'}
                  </span>
                  <span>
                    {audioState.source === 'local'
                      ? formatPioneerTime(audioState.currentTime)
                      : `PRESET 0${selectedStationIndex + 1}`}
                  </span>
                  <span>{audioState.soundRetriever ? 'S.RTRV ON' : 'DIRECT'}</span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <span className="text-sm font-mono text-zinc-700 tracking-[0.2em]">
                  {clockStr.slice(0, 5)}
                </span>
              </div>
            )}
          </div>

          {/* RIGHT ASSEMBLY: Inner Labels + Silver Rotary + 2-Piece Wing Paddles */}
          <div className="flex items-center gap-1.5 relative z-10 shrink-0">
            {/* Inner Silk-Screened Labels (TRK ◄◄/SEEK, DISC/CH) */}
            <div className="flex flex-col justify-between h-[66px] text-[8px] font-mono text-zinc-400 tracking-wider leading-tight text-right w-[46px]">
              <button onClick={handlePrev} className="text-right hover:text-white cursor-pointer">
                TRK ◄◄
                <br />
                SEEK
              </button>
              <button onClick={handleNext} className="text-right hover:text-white cursor-pointer">
                DISC
                <br />
                /CH ►►
              </button>
            </div>

            {/* Right Giant Radial Brushed Silver Rotary with Pure White LED Halo */}
            <div
              onMouseDown={handleRightRotaryMouseDown}
              onWheel={handleRightRotaryWheel}
              className="w-[82px] h-[82px] rounded-full p-[3px] cursor-pointer relative flex items-center justify-center"
              style={{
                background: isPowerOn ? '#ffffff' : '#2a2d34',
                boxShadow: isPowerOn
                  ? '0 0 16px rgba(255,255,255,0.75), inset 0 0 4px #ffffff'
                  : 'none',
              }}
              title="Tıkla: Oynat / Duraklat | Tekerlek / Sürükle: Önceki / Sonraki"
            >
              <div
                className="w-full h-full rounded-full border border-zinc-400 shadow-[inset_0_2px_6px_rgba(255,255,255,0.6),0_6px_14px_rgba(0,0,0,0.9)] flex items-center justify-center"
                style={radialMetalStyle}
              >
                <div className="w-[50px] h-[50px] rounded-full border border-zinc-500/50 bg-gradient-to-br from-zinc-200/80 via-zinc-300/70 to-zinc-400/80 shadow-inner flex items-center justify-center text-[9px] font-mono font-black text-zinc-800">
                  {audioState.isPlaying ? 'II' : '▶'}
                </div>
              </div>
            </div>

            {/* Right Metal Wing Paddles (ESC/BAND & DISP/SCRL) */}
            <div className="flex flex-col gap-1.5 w-[44px]">
              <button
                onClick={handleBandOrSource}
                className="h-[34px] rounded-r-md rounded-l-[2px] border border-zinc-500/80 text-[8px] font-mono font-black text-zinc-900 leading-tight shadow cursor-pointer active:brightness-90"
                style={brushedAluStyle}
                title="Radyo Bandı / İstasyon (BAND)"
              >
                ESC
                <br />
                BAND
              </button>
              <button
                onClick={handleCycleDisp}
                className="h-[34px] rounded-r-md rounded-l-[2px] border border-zinc-500/80 text-[8px] font-mono font-black text-zinc-900 leading-tight shadow cursor-pointer active:brightness-90"
                title="OEL Ekran Modu Değiştir (DISC / SPECTRUM / CLOCK)"
              >
                DISP
                <br />
                SCRL
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* BOTTOM BRUSHED SILVER ALUMINUM RAIL                       */}
        {/* ========================================================= */}
        <div
          className="h-[24px] px-4 flex items-center justify-between border-t border-black/80 relative z-10 text-[9px] font-mono font-bold text-zinc-900/85 tracking-widest"
          style={brushedAluStyle}
        >
          <span>24-BIT BURR-BROWN DAC</span>
          <span>MOSFET 50W × 4 &bull; HI-VOLT PREOUT 5V</span>
          <span>AUTO-EQ / TIME ALIGNMENT</span>
        </div>
      </div>
    </div>
  );
};

export default PioneerUnit;
