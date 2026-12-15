/**
 * CompCar Studio - Mercedes-Benz Audio 10 CD (Becker BE 6021 OEM — W203 / W210 / W208)
 * Authentic OEM Single-DIN Tuner / CD Player (780x260):
 * - Matte black OEM textured housing with right-side large Becker volume/power rotary knob.
 * - Characteristic Mercedes amber/orange (#FF9E1B) dot-matrix monospace LCD (zero spectrum analyzer).
 * - Dynamic preset mapping: 1–8 select real stations from RADIO_STATIONS, 9 = SCAN, 0 = MUTE.
 * - Real FM1 / FM2 / AM band switching shown on LCD.
 * - EJECT exits CD/USB back to Radio; dedicated CD/LOAD & clickable slot open the loader.
 * - Stale-closure-free drag + wheel rotary encoder & strict power lock.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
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
      if (s.volume > 0 && isMuted) {
        setIsMuted(false);
      }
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
    const currentVol = audioEngine.getState().volume;
    if (currentVol > 0) {
      preMuteVolRef.current = currentVol;
      setIsMuted(true);
      audioEngine.setVolume(0);
    } else {
      setIsMuted(false);
      audioEngine.setVolume(preMuteVolRef.current || 0.35);
    }
    audioEngine.playDeckRotaryTick();
  };

  /**
   * 1–8: Direct station presets from RADIO_STATIONS
   * 9 (idx 8): SCAN (next station)
   * 0 (idx 9): MUTE toggle
   */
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

  const handleCycleBand = () => {
    if (!isPowerOn) return;
    const nextBand: BeckerBand =
      activeBand === 'FM1' ? 'FM2' : activeBand === 'FM2' ? 'AM' : 'FM1';
    setActiveBand(nextBand);
    audioEngine.selectStation(selectedStationIndex);
  };

  const handleEject = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      audioEngine.selectStation(selectedStationIndex);
    } else {
      audioEngine.playDeckRotaryTick();
    }
  };

  // Stale-closure-free Volume Drag + Click-to-Power on right Becker rotary knob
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

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const displayFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)} kHz`
      : `${currentStation?.frequency || '100.0'} MHz`;

  const trackNumStr = (currentTrackIndex + 1).toString().padStart(2, '0');
  const totalCountStr = totalTracks > 0 ? totalTracks.toString() : '1';
  const dynamicCdTrackText = `TR ${trackNumStr} / ${totalCountStr}`;

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#1a1b1d] via-[#131416] to-[#0b0c0d] rounded-2xl border-4 border-[#2b2c30] shadow-[0_25px_65px_rgba(0,0,0,0.95)] p-3.5 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.06), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Matte OEM Mercedes Textured Plastic Finish */}
      <div className="absolute inset-0 bg-[radial-gradient(#26272b_1px,transparent_1px)] [background-size:5px_5px] opacity-40 pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP BAR: MERCEDES-BENZ BECKER BE 6021 & CD SLOT           */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 border-b border-zinc-800/90 pb-1.5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full border border-zinc-500 bg-gradient-to-b from-zinc-700 to-zinc-900 flex items-center justify-center shadow-inner">
            <span className="text-[10px] text-zinc-200 font-serif font-black">&lowast;</span>
          </div>
          <span className="text-xs font-black tracking-widest text-zinc-200 font-mono">
            Mercedes-Benz
          </span>
          <span className="text-[10px] tracking-wider text-zinc-500 font-mono">
            AUDIO 10 CD &bull; BE 6021
          </span>
        </div>

        {/* Clickable Horizontal CD Loading Slot */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="w-72 h-3 bg-zinc-950 rounded-full border border-zinc-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-[#FF9E1B]/80 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-20 h-0.5 bg-zinc-800 rounded group-hover:bg-[#FF9E1B] group-hover:shadow-[0_0_8px_rgba(255,158,27,0.8)] transition-all" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleEject}
            className="text-[10px] font-mono px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-[#FF9E1B] hover:border-[#FF9E1B]/60 transition-colors cursor-pointer"
            title="CD Çıkar (Radyoya Dön)"
          >
            &#x23CF; EJECT
          </button>
          <button
            onClick={() => onTogglePower && onTogglePower()}
            className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
              isPowerOn
                ? 'bg-[#331d00] text-[#FF9E1B] border-[#FF9E1B]/70 shadow-[0_0_8px_rgba(255,158,27,0.45)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç / Kapat)"
          >
            <Power className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER: LEFT TACTILE BANK + AMBER LCD + RIGHT BECKER KNOB */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-3 my-auto">
        {/* Left Two-Row Becker Tactile Key Bank */}
        <div className="grid grid-cols-2 gap-1.5 w-[108px] shrink-0">
          <button
            onClick={handleCycleBand}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-[#FF9E1B] text-[10px] font-mono font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="Bant Değiştir (FM1 / FM2 / AM)"
          >
            <Radio className="w-3 h-3" />
            <span>{activeBand}</span>
          </button>

          <button
            onClick={() => isPowerOn && onOpenLoader()}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 hover:text-[#FF9E1B] text-[10px] font-mono font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="CD / USB Yükle"
          >
            <Disc className="w-3 h-3 text-[#FF9E1B]" />
            <span>CD</span>
          </button>

          <button
            onClick={handlePrev}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 hover:text-white flex items-center justify-center cursor-pointer"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleNext}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 hover:text-white flex items-center justify-center cursor-pointer"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => isPowerOn && audioEngine.togglePlay()}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-[#FF9E1B] flex items-center justify-center cursor-pointer"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="h-8 rounded bg-zinc-800/95 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 hover:text-[#FF9E1B] text-[10px] font-mono font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="TONE / DSP Ekolayzer"
          >
            <Sliders className="w-3 h-3 text-[#FF9E1B]" />
            <span>TONE</span>
          </button>
        </div>

        {/* Pure Becker Amber/Orange (#FF9E1B) Dot-Matrix Monospace LCD */}
        <div className="flex-1 h-[142px] rounded-lg bg-[#140b02] border-2 border-[#4d2d06] relative px-3.5 py-2.5 overflow-hidden shadow-[inset_0_2px_12px_rgba(0,0,0,0.95)] flex flex-col justify-between">
          {/* Characteristic Dot-Matrix Sub-Pixel Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,158,27,0.14)_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Top LCD Status Row */}
              <div className="relative z-10 flex items-center justify-between border-b border-[#FF9E1B]/25 pb-1 text-[10px] font-mono text-[#FF9E1B] font-bold tracking-wider">
                <div className="flex items-center gap-3">
                  <span className="bg-[#FF9E1B]/15 px-1.5 rounded border border-[#FF9E1B]/40">
                    {audioState.source === 'local' ? 'CD' : activeBand}
                  </span>
                  <span className="opacity-85">RDS &bull; TP &bull; AF</span>
                  {isMuted && (
                    <span className="bg-[#FF9E1B] text-black px-1 rounded font-black">MUTE</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="opacity-80">EQ: {audioState.currentPreset}</span>
                  <span>VOL {Math.round(audioState.volume * 32)}</span>
                </div>
              </div>

              {/* Center Main Pure Becker Display */}
              <div className="relative z-10 flex items-center justify-between flex-1 py-1">
                {audioState.source === 'radio' ? (
                  <div className="w-full flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-mono font-black text-[#FF9E1B] drop-shadow-[0_0_10px_rgba(255,158,27,0.65)] tracking-tight">
                          {displayFreq}
                        </span>
                      </div>
                      <div className="text-sm font-mono font-bold text-[#ffb954] mt-0.5">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-[10px] font-mono text-[#FF9E1B]/75 mt-0.5">
                        <MarqueeText text={currentStation?.rdsText || 'BECKER RDS TRAFFIC PROGRAM'} />
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end justify-center font-mono shrink-0">
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#FF9E1B]/15 border border-[#FF9E1B]/40 text-[#FF9E1B] font-bold">
                        STEREO
                      </span>
                      <span className="text-[9px] text-[#FF9E1B]/70 mt-1">
                        MEM P{selectedStationIndex + 1}
                      </span>
                    </div>
                  </div>
                ) : audioState.source === 'local' ? (
                  <div className="w-full flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-2xl font-mono font-black text-[#FF9E1B] drop-shadow-[0_0_8px_rgba(255,158,27,0.6)]">
                        {dynamicCdTrackText}
                      </div>
                      <div className="text-sm font-mono font-bold text-[#ffb954] mt-0.5">
                        <MarqueeText text={audioState.trackTitle || 'Audio Track'} />
                      </div>
                      <div className="text-[10px] font-mono text-[#FF9E1B]/75 mt-0.5">
                        <MarqueeText text={audioState.artist || 'Compact Disc Digital Audio'} />
                      </div>
                    </div>

                    <div className="text-right font-mono shrink-0">
                      <div className="text-sm font-bold text-[#FF9E1B]">
                        {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] text-[#FF9E1B]/70 mt-0.5">
                        TOTAL {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex items-center justify-center">
                    <div className="text-center font-mono">
                      <div className="text-2xl font-black text-[#FF9E1B] tracking-widest drop-shadow-[0_0_10px_rgba(255,158,27,0.65)]">
                        NO DISC
                      </div>
                      <span className="text-[11px] text-[#FF9E1B]/70 mt-1 block">
                        INSERT CD OR PRESS [{activeBand}]
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Preset Legend synced to RADIO_STATIONS */}
              <div className="relative z-10 flex items-center justify-between text-[8.5px] font-mono text-[#FF9E1B]/75 border-t border-[#FF9E1B]/25 pt-1 overflow-hidden">
                {RADIO_STATIONS.slice(0, 8).map((st, idx) => (
                  <span
                    key={st.id}
                    className={
                      selectedStationIndex === idx && audioState.source === 'radio'
                        ? 'text-black bg-[#FF9E1B] px-1 rounded font-bold'
                        : ''
                    }
                  >
                    {idx + 1}:{st.logoText.slice(0, 4)}
                  </span>
                ))}
                <span>9:SCAN</span>
                <span className={isMuted ? 'text-black bg-[#FF9E1B] px-1 rounded font-bold' : ''}>
                  0:MUTE
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <span className="text-[11px] font-mono text-[#523007] font-bold tracking-widest">
                -- AUDIO 10 STANDBY --
              </span>
            </div>
          )}
        </div>

        {/* Right Side: Signature Large Becker Volume / Power Rotary Potentiometer */}
        <div className="flex flex-col items-center gap-1 w-[96px] shrink-0">
          <div
            onMouseDown={handleVolumeKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-800 border-2 border-zinc-500 shadow-[0_6px_16px_rgba(0,0,0,0.9)] cursor-ns-resize hover:border-[#FF9E1B] transition-colors relative flex items-center justify-center group"
            title="Sürükle / Tekerlek: Ses Ayarı | Tıkla: Aç / Kapat"
          >
            <div className="absolute inset-1.5 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-11 h-11 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center shadow-inner">
              {isMuted || audioState.volume === 0 ? (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FF9E1B] group-hover:text-[#ffb954] transition-colors" />
              )}
            </div>
            <div
              className="absolute top-1.5 w-1 h-2.5 bg-[#FF9E1B] rounded-full shadow-[0_0_6px_#FF9E1B] pointer-events-none"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
                transformOrigin: '50% 34px',
              }}
            />
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            VOL / PUSH ON
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM ROW: MERCEDES 1–8 PRESETS + 9 (SCAN) + 0 (MUTE)    */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 pt-1 border-t border-zinc-800/90">
        <div className="grid grid-cols-10 gap-1.5 flex-1">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => {
            const isStationPreset = idx < RADIO_STATIONS.length;
            const isActiveStation =
              isStationPreset && selectedStationIndex === idx && audioState.source === 'radio';
            const isActiveMute = idx === 9 && isMuted;
            const label = idx === 9 ? '0' : String(idx + 1);
            const subLabel = isStationPreset
              ? RADIO_STATIONS[idx].logoText.slice(0, 4)
              : idx === 8
              ? 'SCAN'
              : 'MUTE';

            return (
              <button
                key={idx}
                onClick={() => handleNumericKey(idx)}
                className={`h-7 rounded text-[10px] font-mono font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  isActiveStation || isActiveMute
                    ? 'bg-[#FF9E1B]/20 text-[#FF9E1B] border-[#FF9E1B]/70 shadow-[0_0_8px_rgba(255,158,27,0.35)]'
                    : 'bg-zinc-800/95 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                }`}
                title={
                  isStationPreset
                    ? `${RADIO_STATIONS[idx].name} (${RADIO_STATIONS[idx].frequency} MHz)`
                    : idx === 8
                    ? 'Sonraki İstasyon (SCAN)'
                    : 'Sesi Kapat / Aç (MUTE)'
                }
              >
                <span>{label}</span>
                <span className="text-[8px] opacity-65 hidden sm:inline">{subLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MercedesAudio10Unit;
