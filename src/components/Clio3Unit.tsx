/**
 * CompCar Studio - Renault Clio 3 (Update List OEM — Split 2-Piece Architecture)
 * 1. Top Cockpit Info Display (Affichage Déporté):
 *    Curved matte grey-black dashboard hood housing orange-amber (#FF6B00) segment LCD:
 *    Left: Clock + 22°C | Center: Large 7-segment/dot-matrix Frequency or Track | Right: FM1 / USB / TRACK.
 * 2. Bottom 1-DIN Update List Head Unit:
 *    Matte dark grey-anthracite Renault fascia with SRC ◀, SRC ▶, large Power (⏻), stacked + / - volume keys,
 *    center horizontal CD slot, embossed 1–6 preset keys, ◀◀ / ▶▶ seek keys, and right knurled tune thumbwheel.
 */

import React, { useState, useEffect } from 'react';
import { Power, Sliders } from 'lucide-react';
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

  const handleSourcePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'radio') {
      onOpenLoader();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const handleSourceNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      audioEngine.selectStation(selectedStationIndex);
    } else {
      onOpenLoader();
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

  // Right Knurled Thumbwheel: Drag / Wheel = Prev/Next, Click = Play/Pause
  const handleThumbwheelMouseDown = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    let stepped = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (!stepped && Math.abs(deltaY) > 18) {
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

  const handleThumbwheelScroll = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.deltaY < 0) handleNext();
    else handlePrev();
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];

  return (
    <div className="w-[740px] flex flex-col items-center gap-5 select-none font-sans">
      {/* ========================================================= */}
      {/* 1. TOP COCKPIT DISPLAY HOOD (AFFICHAGE DÉPORTÉ)           */}
      {/* ========================================================= */}
      <div
        className="w-[540px] h-[116px] bg-gradient-to-b from-[#282a2f] via-[#1c1e22] to-[#131417] border-[3px] border-[#34373e] shadow-[0_22px_50px_rgba(0,0,0,0.92)] px-5 py-3 flex items-center justify-center relative overflow-hidden"
        style={{
          borderRadius: '34px 34px 16px 16px / 28px 28px 12px 12px',
          boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
        }}
      >
        {/* Amber-Orange (#FF6B00) Segment LCD Display */}
        <div className="w-full h-full rounded-lg bg-[#1d0b00] border-2 border-[#090400] shadow-[inset_0_3px_14px_rgba(0,0,0,0.98)] px-4 py-2 flex items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,107,0,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,107,0,0.06)_1px,transparent_1px)] bg-[size:3px_3px] pointer-events-none" />

          {/* Left Column: Live Clock + Exterior Temp */}
          <div className="flex flex-col justify-between h-full font-mono text-[#FF6B00] border-r border-[#FF6B00]/25 pr-3.5 relative z-10 shrink-0">
            <span className="text-lg font-black tracking-wider drop-shadow-[0_0_8px_rgba(255,107,0,0.7)] leading-none">
              {currentTimeStr}
            </span>
            <span className="text-sm font-bold text-[#ff8c3a] leading-none">22°C</span>
          </div>

          {/* Center Column: Large 7-Segment / Dot-Matrix Frequency or Track Title */}
          <div className="flex-1 flex flex-col justify-center min-w-0 relative z-10">
            {isPowerOn ? (
              audioState.source === 'radio' ? (
                <>
                  <div className="text-[24px] font-mono font-black text-[#FF6B00] tracking-[0.1em] drop-shadow-[0_0_10px_rgba(255,107,0,0.8)] leading-none truncate">
                    <MarqueeText text={`${currentStation?.name || 'POWER FM'}  ${currentStation?.frequency}`} />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-[#ff944d] tracking-wider mt-1">
                    <MarqueeText text={currentStation?.rdsText || 'RENAULT RDS AF'} />
                  </div>
                </>
              ) : isLocalLoaded ? (
                <>
                  <div className="text-[20px] font-mono font-black text-[#FF6B00] tracking-[0.06em] drop-shadow-[0_0_10px_rgba(255,107,0,0.8)] leading-none">
                    <MarqueeText text={audioState.trackTitle || 'TRACK 01'} />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-[#ff944d] mt-1">
                    <MarqueeText text={`${audioState.artist || 'USB'} • VOL ${Math.round(audioState.volume * 32)}`} />
                  </div>
                </>
              ) : (
                <div className="text-[22px] font-mono font-black text-[#FF6B00] tracking-[0.16em] drop-shadow-[0_0_8px_rgba(255,107,0,0.75)]">
                  RENAULT
                </div>
              )
            ) : (
              <span className="text-xs font-mono text-[#572400] tracking-[0.2em]">
                -- STANDBY --
              </span>
            )}
          </div>

          {/* Right Column: FM1 / USB / TRACK Status Badges */}
          <div className="flex flex-col justify-between items-end h-full font-mono text-[#FF6B00] border-l border-[#FF6B00]/25 pl-3.5 relative z-10 shrink-0">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#FF6B00]/20 border border-[#FF6B00]/45">
              {isLocalLoaded ? 'USB / CD' : audioState.source === 'radio' ? 'FM1' : 'AUX'}
            </span>
            <span className="text-[10px] font-bold text-[#ff944d]">
              {isLocalLoaded
                ? 'TRACK 01'
                : audioState.source === 'radio'
                ? `MEM ${selectedStationIndex + 1}`
                : 'VOL ' + Math.round(audioState.volume * 32)}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. BOTTOM 1-DIN RENAULT UPDATE LIST HEAD UNIT             */}
      {/* ========================================================= */}
      <div
        className="w-[740px] h-[220px] bg-gradient-to-b from-[#2b2e34] via-[#202227] to-[#17191d] rounded-xl border-[3px] border-[#383b43] shadow-[0_28px_70px_rgba(0,0,0,0.95)] px-5 py-4 flex flex-col justify-between relative overflow-hidden"
        style={{
          boxShadow:
            'inset 0 1px 2px rgba(255,255,255,0.1), inset 0 -3px 8px rgba(0,0,0,0.85), 0 26px 65px rgba(0,0,0,0.94)',
        }}
      >
        {/* Matte Dark Grey-Anthracite Renault Micro-Texture */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:5px_5px] pointer-events-none" />

        {/* TOP ROW: UPDATE LIST BRANDING + HORIZONTAL CD SLOT + EJECT */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-[0.14em] text-zinc-200">RENAULT</span>
            <span className="text-[9.5px] font-mono text-zinc-400">UPDATE LIST</span>
          </div>

          <div
            onClick={() => isPowerOn && onOpenLoader()}
            className="flex-1 max-w-[380px] h-[12px] bg-[#08090b] rounded-full border border-[#3f434d] shadow-[inset_0_2px_6px_rgba(0,0,0,0.98)] cursor-pointer hover:border-[#FF6B00]/80 flex items-center justify-center group"
            title="CD / USB Dosyası Yükle"
          >
            <div className="w-[90%] h-[2px] bg-[#1a1c20] group-hover:bg-[#FF6B00]/65 transition-colors rounded-full" />
          </div>

          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="h-6 px-2.5 rounded-[4px] bg-[#181a1e] hover:bg-[#22252b] border border-[#3e424c] text-[9.5px] font-mono font-bold text-[#FF6B00] flex items-center gap-1 cursor-pointer"
            title="Ses / Ekolayzer (EXPERT / EQ)"
          >
            <Sliders className="w-3 h-3" />
            <span>EQ</span>
          </button>
        </div>

        {/* MAIN CONTROL BODY: LEFT PWR/SRC/VOL | CENTER 1-6 & SEEK | RIGHT THUMBWHEEL */}
        <div className="relative z-10 flex items-center justify-between gap-5 flex-1 mt-2">
          {/* LEFT BLOCK: Large Power (⏻), Stacked + / - Volume, SRC ◀ / SRC ▶ */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Large Round Power Button */}
            <button
              onClick={() => onTogglePower && onTogglePower()}
              className={`w-14 h-14 rounded-full border-2 flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                isPowerOn
                  ? 'bg-gradient-to-b from-[#2f323a] to-[#191b20] border-[#FF6B00]/80 text-[#FF6B00] shadow-[0_0_12px_rgba(255,107,0,0.35)]'
                  : 'bg-[#1a1c20] border-zinc-700 text-zinc-500'
              }`}
              title="Güç (Aç / Kapat)"
            >
              <Power className="w-6 h-6" />
            </button>

            {/* Stacked + and - Volume Buttons */}
            <div className="flex flex-col gap-1.5 w-10">
              <button
                onClick={() => handleStepVolume(0.05)}
                className="h-7 rounded-[4px] bg-gradient-to-b from-[#33363e] to-[#1d1f24] hover:from-[#3d414b] border border-[#454954] font-mono text-sm font-black text-[#FF6B00] cursor-pointer shadow"
                title="Sesi Artır (+)"
              >
                +
              </button>
              <button
                onClick={() => handleStepVolume(-0.05)}
                className="h-7 rounded-[4px] bg-gradient-to-b from-[#33363e] to-[#1d1f24] hover:from-[#3d414b] border border-[#454954] font-mono text-sm font-black text-[#FF6B00] cursor-pointer shadow"
                title="Sesi Azalt (-)"
              >
                -
              </button>
            </div>

            {/* Stacked SRC ◀ and SRC ▶ Buttons */}
            <div className="flex flex-col gap-1.5 w-16">
              <button
                onClick={handleSourcePrev}
                className="h-7 rounded-[4px] bg-gradient-to-b from-[#33363e] to-[#1d1f24] hover:from-[#3d414b] border border-[#454954] font-mono text-[9.5px] font-bold text-zinc-200 hover:text-[#FF6B00] cursor-pointer shadow"
                title="Önceki Kaynak (SRC ◀)"
              >
                SRC ◀
              </button>
              <button
                onClick={handleSourceNext}
                className="h-7 rounded-[4px] bg-gradient-to-b from-[#33363e] to-[#1d1f24] hover:from-[#3d414b] border border-[#454954] font-mono text-[9.5px] font-bold text-zinc-200 hover:text-[#FF6B00] cursor-pointer shadow"
                title="Sonraki Kaynak (SRC ▶)"
              >
                SRC ▶
              </button>
            </div>
          </div>

          {/* CENTER BLOCK: Embossed 1–6 Presets + ◀◀ / Play / ▶▶ Seek Row */}
          <div className="flex-1 flex flex-col justify-center gap-2.5">
            {/* 1–6 Embossed Preset Keys */}
            <div className="grid grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 6].map((num, idx) => {
                const isActive = audioState.source === 'radio' && selectedStationIndex === idx;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (!isPowerOn) return;
                      if (RADIO_STATIONS[idx]) audioEngine.selectStation(idx);
                    }}
                    className={`h-9 rounded-[5px] font-mono text-xs font-black border shadow transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#361600] text-[#FF6B00] border-[#FF6B00] shadow-[0_0_8px_rgba(255,107,0,0.4)]'
                        : 'bg-gradient-to-b from-[#34373f] to-[#1e2025] hover:from-[#3e424c] text-zinc-200 border-[#464a55]'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            {/* Seek ◀◀ / Play-Pause / ▶▶ Row */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handlePrev}
                className="h-8 rounded-[5px] bg-gradient-to-b from-[#32353d] to-[#1d1f24] hover:from-[#3c4049] border border-[#444853] font-mono text-xs font-bold text-[#FF6B00] cursor-pointer shadow"
                title="Önceki İstasyon / Parça"
              >
                ◀◀ SEEK
              </button>
              <button
                onClick={() => isPowerOn && audioEngine.togglePlay()}
                className="h-8 rounded-[5px] bg-gradient-to-b from-[#32353d] to-[#1d1f24] hover:from-[#3c4049] border border-[#444853] font-mono text-[11px] font-bold text-zinc-200 hover:text-[#FF6B00] cursor-pointer shadow"
                title="Oynat / Duraklat"
              >
                {audioState.isPlaying ? 'II PAUSE' : '▶ PLAY'}
              </button>
              <button
                onClick={handleNext}
                className="h-8 rounded-[5px] bg-gradient-to-b from-[#32353d] to-[#1d1f24] hover:from-[#3c4049] border border-[#444853] font-mono text-xs font-bold text-[#FF6B00] cursor-pointer shadow"
                title="Sonraki İstasyon / Parça"
              >
                SEEK ▶▶
              </button>
            </div>
          </div>

          {/* RIGHT BLOCK: Knurled Vertical Menu / Tune Thumbwheel */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div
              onMouseDown={handleThumbwheelMouseDown}
              onWheel={handleThumbwheelScroll}
              className="w-10 h-[76px] rounded-lg bg-[#14161a] border-2 border-[#434752] shadow-[inset_0_2px_8px_rgba(0,0,0,0.95),0_4px_12px_rgba(0,0,0,0.8)] cursor-ns-resize flex flex-col justify-between py-1.5 px-1 overflow-hidden hover:border-[#FF6B00]/80 transition-colors"
              title="Yukarı/Aşağı Sürükle veya Tekerlek Çevir: İstasyon/Parça | Tıkla: Oynat/Duraklat"
            >
              {Array.from({ length: 9 }).map((_, i) => (
                <div
                  key={i}
                  className="w-full h-[3px] rounded-full bg-gradient-to-r from-zinc-700 via-zinc-400 to-zinc-700 opacity-75"
                />
              ))}
            </div>
            <span className="text-[8px] font-mono text-zinc-400 tracking-widest">TUNE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Clio3Unit;
