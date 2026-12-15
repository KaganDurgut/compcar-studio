/**
 * CompCar Studio - Mercedes-Benz Audio 10 CD (Becker BE 6021 OEM — W203 / W210 / W168 — 780x250)
 * Authentic Factory Becker Single-DIN Hardware Redesign:
 * - Matte anthracite-black OEM housing, top slim CD slot + right-side physical ⏏ eject button.
 * - Symmetrical Left (ON / VOL) and Right (TUNE / SEEK) knurled rotary encoders.
 * - Center iconic Mercedes amber (#FF9500) backlit 2-line Becker dot-matrix LCD with dark brown-black (#1A0D00) text.
 * - Characteristic rounded-pill 10-key numeric keypad (1–9, 0) with amber backlit numerals (1–8 stations, 9 SCAN, 0 MUTE).
 * - Bottom physical tactile row: FM | AM | CD | ◀◀ | ▶▶ | TP/MUTE | TONE.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Power } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface MercedesAudio10UnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  currentTrackIndex?: number;
  totalTracks?: number;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type BeckerBand = 'FM1' | 'FM2' | 'AM';

export const MercedesAudio10Unit: React.FC<MercedesAudio10UnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  currentTrackIndex = 0,
  totalTracks = 0,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeBand, setActiveBand] = useState<BeckerBand>('FM1');
  const [isMuted, setIsMuted] = useState(false);
  const preMuteVolRef = useRef<number>(0.35);

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.volume > 0 && isMuted) setIsMuted(false);
    });
    return () => unsub();
  }, [isMuted]);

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

  const handleToggleMute = () => {
    if (!isPowerOn) return;
    const cur = audioEngine.getState().volume;
    if (cur > 0) {
      preMuteVolRef.current = cur;
      setIsMuted(true);
      audioEngine.setVolume(0);
    } else {
      setIsMuted(false);
      audioEngine.setVolume(preMuteVolRef.current || 0.35);
    }
    audioEngine.playDeckRotaryTick();
  };

  const handleNumericKey = (idx: number) => {
    if (!isPowerOn) return;
    if (idx < RADIO_STATIONS.length) {
      audioEngine.selectStation(idx);
    } else if (idx === 8) {
      audioEngine.nextStation();
    } else if (idx === 9) {
      handleToggleMute();
    }
  };

  const handleEject = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      audioEngine.selectStation(selectedStationIndex);
    } else {
      onOpenLoader();
    }
  };

  // Left Knurled Rotary: ON / VOL (Click = Power, Drag/Wheel = Volume)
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
    const cur = audioEngine.getState().volume;
    const delta = e.deltaY < 0 ? 0.02 : -0.02;
    const nextVol = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (nextVol !== cur) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  // Right Knurled Rotary: TUNE / SEEK (Drag/Wheel = Prev/Next, Click = Play/Pause)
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

  const trackNumStr = (currentTrackIndex + 1).toString().padStart(2, '0');
  const totalCountStr = totalTracks > 0 ? totalTracks.toString() : '1';

  return (
    <div
      className="w-[780px] h-[250px] bg-gradient-to-b from-[#1f2023] via-[#151619] to-[#0e0f11] rounded-xl border-[3px] border-[#2c2e33] shadow-[0_28px_70px_rgba(0,0,0,0.95)] px-5 py-3 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow:
          'inset 0 1px 2px rgba(255,255,255,0.08), inset 0 -3px 8px rgba(0,0,0,0.9), 0 26px 65px rgba(0,0,0,0.94)',
      }}
    >
      {/* Matte Anthracite-Black Mercedes OEM Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.025)_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP STRIP: MERCEDES AUDIO 10 + SLIM CD SLOT + ⏏ EJECT     */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-serif font-black text-zinc-300">
            Mercedes-Benz
          </span>
          <span className="text-[9px] font-mono text-zinc-500">AUDIO 10 CD &bull; BE 6021</span>
        </div>

        <div className="flex items-center gap-2">
          <div
            onClick={() => isPowerOn && onOpenLoader()}
            className="w-[340px] h-[11px] bg-[#060607] rounded-full border border-[#32343a] shadow-[inset_0_2px_5px_rgba(0,0,0,0.98)] cursor-pointer hover:border-[#FF9500]/70 flex items-center justify-center group"
            title="CD / USB Dosyası Yükle"
          >
            <div className="w-[310px] h-[2px] bg-[#18191d] group-hover:bg-[#FF9500]/60 transition-colors rounded-full" />
          </div>

          <button
            onClick={handleEject}
            className="h-[18px] px-2 rounded-[3px] bg-gradient-to-b from-[#27292e] to-[#17181c] border border-[#3a3c44] text-[9px] text-[#FF9500] hover:text-[#ffb74d] cursor-pointer shadow-sm"
            title="CD Çıkar (Radyoya Dön)"
          >
            &#x23CF;
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MIDDLE: LEFT KNURLED ROTARY + AMBER BECKER LCD + RIGHT    */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-1">
        {/* Left Symmetrical Knurled Rotary (ON / VOL) */}
        <div className="flex flex-col items-center gap-1 w-[84px] shrink-0">
          <div
            onMouseDown={handleLeftKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-[68px] h-[68px] rounded-full bg-gradient-to-tr from-[#141518] via-[#27292f] to-[#121316] border-2 border-[#3c3f48] shadow-[0_6px_16px_rgba(0,0,0,0.9)] cursor-ns-resize flex items-center justify-center relative hover:border-[#FF9500]/70 transition-colors"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
              transition: 'transform 0.05s ease-out',
            }}
            title="Tıkla: Güç (ON/OFF) | Sürükle / Tekerlek: Ses (VOL)"
          >
            <div className="absolute inset-1 rounded-full border-2 border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-[40px] h-[40px] rounded-full bg-[#101114] border border-zinc-700 flex items-center justify-center shadow-inner">
              <Power className={`w-4 h-4 ${isPowerOn ? 'text-[#FF9500]' : 'text-zinc-600'}`} />
            </div>
            <div className="absolute top-1.5 w-1 h-2 bg-[#FF9500] rounded-full pointer-events-none" />
          </div>
          <span className="text-[8.5px] font-mono text-zinc-400 tracking-wider">ON / VOL</span>
        </div>

        {/* Center: Iconic Mercedes Amber (#FF9500) Backlit 2-Line Becker Dot-Matrix LCD */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          <div
            className={`h-[82px] rounded-[6px] border-[3px] border-[#0a0b0d] px-4 py-2 flex flex-col justify-between relative overflow-hidden shadow-[inset_0_3px_14px_rgba(0,0,0,0.55)] ${
              isPowerOn
                ? 'bg-gradient-to-b from-[#FFA726] via-[#FF9500] to-[#E68200] text-[#1A0D00]'
                : 'bg-[#120b03] text-[#3d2306]'
            }`}
          >
            {/* Subtle Dot-Matrix Grid */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(26,13,0,0.12) 1px, transparent 1px)',
                backgroundSize: '3px 3px',
              }}
            />

            {isPowerOn ? (
              <>
                {/* Line 1: Band / Frequency / Track / Status */}
                <div className="relative z-10 flex items-baseline justify-between font-mono font-black border-b border-[#1A0D00]/25 pb-0.5">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="text-[10px] px-1.5 rounded-[2px] bg-[#1A0D00] text-[#FF9500]">
                      {audioState.source === 'local' ? 'CD' : activeBand}
                    </span>
                    <span className="text-[20px] tracking-[0.08em] leading-none truncate">
                      {audioState.source === 'radio'
                        ? `${displayFreq}  ${currentStation?.name || ''}`
                        : audioState.source === 'local'
                        ? `TR ${trackNumStr} / ${totalCountStr}`
                        : 'NO DISC'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] shrink-0">
                    {isMuted && (
                      <span className="px-1 bg-[#1A0D00] text-[#FF9500] rounded-[2px]">MUTE</span>
                    )}
                    <span>RDS</span>
                    <span>TP</span>
                    <span>V{Math.round(audioState.volume * 32)}</span>
                  </div>
                </div>

                {/* Line 2: Scrolling RDS / Track Title + Time */}
                <div className="relative z-10 flex items-center justify-between gap-2 font-mono font-bold text-[12px]">
                  <div className="flex-1 min-w-0">
                    <MarqueeText
                      text={
                        audioState.source === 'radio'
                          ? currentStation?.rdsText || 'BECKER RDS TRAFFIC PROGRAM'
                          : audioState.source === 'local'
                          ? `${audioState.trackTitle} — ${audioState.artist}`
                          : 'INSERT CD OR PRESS [FM]'
                      }
                    />
                  </div>
                  <span className="text-[11px] shrink-0">
                    {audioState.source === 'local'
                      ? `${Math.floor(audioState.currentTime / 60)}:${String(
                          Math.floor(audioState.currentTime % 60)
                        ).padStart(2, '0')}`
                      : `P${selectedStationIndex + 1}`}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center font-mono text-xs tracking-[0.22em]">
                -- AUDIO 10 STANDBY --
              </div>
            )}
          </div>

          {/* Characteristic Rounded-Pill 10-Key Numeric Keypad (1–9, 0) */}
          <div className="grid grid-cols-10 gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => {
              const isStation = idx < RADIO_STATIONS.length;
              const isActive =
                (isStation && audioState.source === 'radio' && selectedStationIndex === idx) ||
                (idx === 9 && isMuted);
              const digit = idx === 9 ? '0' : String(idx + 1);
              return (
                <button
                  key={idx}
                  onClick={() => handleNumericKey(idx)}
                  className={`h-[26px] rounded-full font-mono text-[11px] font-bold border transition-all cursor-pointer shadow-sm ${
                    isActive
                      ? 'bg-[#2a1804] text-[#FF9500] border-[#FF9500] shadow-[0_0_8px_rgba(255,149,0,0.45)]'
                      : 'bg-gradient-to-b from-[#26282e] to-[#16181c] hover:from-[#30333b] text-[#FF9500]/85 border-[#393c45]'
                  }`}
                  title={
                    isStation
                      ? `${RADIO_STATIONS[idx].name} (${RADIO_STATIONS[idx].frequency} MHz)`
                      : idx === 8
                      ? 'SCAN (Sonraki İstasyon)'
                      : 'MUTE (Sustur)'
                  }
                >
                  {digit}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Symmetrical Knurled Rotary (TUNE / SEEK) */}
        <div className="flex flex-col items-center gap-1 w-[84px] shrink-0">
          <div
            onMouseDown={handleRightKnobMouseDown}
            onWheel={handleRightKnobWheel}
            className="w-[68px] h-[68px] rounded-full bg-gradient-to-tr from-[#141518] via-[#27292f] to-[#121316] border-2 border-[#3c3f48] shadow-[0_6px_16px_rgba(0,0,0,0.9)] cursor-pointer flex items-center justify-center relative hover:border-[#FF9500]/70 transition-colors"
            title="Sürükle / Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
          >
            <div className="absolute inset-1 rounded-full border-2 border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-[40px] h-[40px] rounded-full bg-[#101114] border border-zinc-700 flex items-center justify-center shadow-inner text-[10px] font-mono font-bold text-[#FF9500]">
              {audioState.isPlaying ? 'II' : '▶'}
            </div>
          </div>
          <span className="text-[8.5px] font-mono text-zinc-400 tracking-wider">TUNE / SEEK</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM ROW: FM | AM | CD | ◀◀ | ▶▶ | TP / MUTE | TONE     */}
      {/* ========================================================= */}
      <div className="relative z-10 grid grid-cols-7 gap-2 pt-1 border-t border-[#25272d]">
        <button
          onClick={() => {
            if (!isPowerOn) return;
            setActiveBand((b) => (b === 'FM1' ? 'FM2' : 'FM1'));
            audioEngine.selectStation(selectedStationIndex);
          }}
          className={`h-7 rounded-[4px] font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
            activeBand !== 'AM' && audioState.source === 'radio'
              ? 'bg-[#2a1804] text-[#FF9500] border-[#FF9500]/70'
              : 'bg-gradient-to-b from-[#26282e] to-[#16181c] text-[#FF9500]/80 border-[#383b44] hover:text-[#FF9500]'
          }`}
        >
          FM
        </button>

        <button
          onClick={() => {
            if (!isPowerOn) return;
            setActiveBand('AM');
            audioEngine.selectStation(selectedStationIndex);
          }}
          className={`h-7 rounded-[4px] font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
            activeBand === 'AM' && audioState.source === 'radio'
              ? 'bg-[#2a1804] text-[#FF9500] border-[#FF9500]/70'
              : 'bg-gradient-to-b from-[#26282e] to-[#16181c] text-[#FF9500]/80 border-[#383b44] hover:text-[#FF9500]'
          }`}
        >
          AM
        </button>

        <button
          onClick={() => isPowerOn && onOpenLoader()}
          className={`h-7 rounded-[4px] font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
            audioState.source === 'local'
              ? 'bg-[#2a1804] text-[#FF9500] border-[#FF9500]/70'
              : 'bg-gradient-to-b from-[#26282e] to-[#16181c] text-[#FF9500]/80 border-[#383b44] hover:text-[#FF9500]'
          }`}
        >
          CD
        </button>

        <button
          onClick={handlePrev}
          className="h-7 rounded-[4px] bg-gradient-to-b from-[#26282e] to-[#16181c] hover:from-[#30333b] border border-[#383b44] font-mono text-[11px] font-bold text-[#FF9500] cursor-pointer"
          title="Önceki"
        >
          ◀◀
        </button>

        <button
          onClick={handleNext}
          className="h-7 rounded-[4px] bg-gradient-to-b from-[#26282e] to-[#16181c] hover:from-[#30333b] border border-[#383b44] font-mono text-[11px] font-bold text-[#FF9500] cursor-pointer"
          title="Sonraki"
        >
          ▶▶
        </button>

        <button
          onClick={handleToggleMute}
          className={`h-7 rounded-[4px] font-mono text-[9.5px] font-bold border cursor-pointer transition-colors ${
            isMuted
              ? 'bg-[#2a1804] text-[#FF9500] border-[#FF9500]'
              : 'bg-gradient-to-b from-[#26282e] to-[#16181c] text-[#FF9500]/80 border-[#383b44] hover:text-[#FF9500]'
          }`}
          title="TP / Sustur (MUTE)"
        >
          TP / MUTE
        </button>

        <button
          onClick={() => isPowerOn && onOpenEqualizer()}
          className="h-7 rounded-[4px] bg-gradient-to-b from-[#26282e] to-[#16181c] hover:from-[#30333b] border border-[#383b44] font-mono text-[10px] font-bold text-[#FF9500] cursor-pointer"
          title="TONE / DSP Ekolayzer"
        >
          TONE
        </button>
      </div>
    </div>
  );
};

export default MercedesAudio10Unit;
