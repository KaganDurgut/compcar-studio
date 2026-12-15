/**
 * CompCar Studio - BMW Business CD (E46 Alpine OEM — 780x240)
 * True 1:1 Factory E46 1-DIN Hardware Layout:
 * - Matte black/anthracite OEM textured faceplate with top-center CD slot + right-adjacent EJECT button.
 * - Top-left matte black rotary knob (VOL / PUSH ON) with 605nm (#FF3B00) glowing halo ring + "BMW BUSINESS CD" print.
 * - Authentic 2-section 1-DIN dark red-orange (#2B0600 bg / #FF4500 text) character LCD (no spectrum bars).
 * - Right of LCD: 2-tier rocker block [ AM | FM ] & [ SCAN | MODE ].
 * - Bottom E46 strip: [ 🕒/- | 🎵 | + ] + 4 dual rockers [1 2] [3 4] [5 6] [- -] + [ ◁ | m | ▷ ].
 */

import React, { useState, useEffect } from 'react';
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
  const [clockStr, setClockStr] = useState('12:00');
  const [showClockOverlay, setShowClockOverlay] = useState(false);

  const selectedStationIndex = audioState.currentStationIndex;
  const isCdActive = audioState.source === 'local';

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClockStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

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
    setShowClockOverlay(false);
    audioEngine.selectStation(getPresetStationIndex(slot));
  };

  const handleSelectAm = () => {
    if (!isPowerOn) return;
    setShowClockOverlay(false);
    setActiveBand('AM');
    audioEngine.selectStation(selectedStationIndex);
  };

  const handleSelectFm = () => {
    if (!isPowerOn) return;
    setShowClockOverlay(false);
    const nextFm: BmwBand = activeBand === 'FM1' ? 'FM2' : 'FM1';
    setActiveBand(nextFm);
    audioEngine.selectStation(nextFm === 'FM2' ? 2 : 0);
  };

  const handleToggleMode = () => {
    if (!isPowerOn) return;
    setShowClockOverlay(false);
    if (audioState.source === 'radio') {
      onOpenLoader();
    } else {
      audioEngine.selectStation(selectedStationIndex);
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

  const handleStepVolume = (delta: number) => {
    if (!isPowerOn) return;
    const cur = audioEngine.getState().volume;
    const next = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (next !== cur) {
      audioEngine.setVolume(next);
      audioEngine.playDeckRotaryTick();
    }
  };

  // Left Rotary Encoder: Clean click toggles Power, vertical drag / wheel adjusts Volume
  const handleVolumeKnobMouseDown = (e: React.MouseEvent) => {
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
    handleStepVolume(e.deltaY < 0 ? 0.02 : -0.02);
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const formattedFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)}`
      : currentStation?.frequency || '100.0';

  return (
    <div
      className="w-[780px] h-[240px] bg-gradient-to-b from-[#1e1f22] via-[#151619] to-[#0f1012] rounded-xl border-[3px] border-[#292a2f] shadow-[0_28px_70px_rgba(0,0,0,0.95)] px-5 py-3.5 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow:
          'inset 0 1px 2px rgba(255,255,255,0.08), inset 0 -2px 6px rgba(0,0,0,0.85), 0 26px 60px rgba(0,0,0,0.92)',
      }}
    >
      {/* Matte Anthracite OEM Soft-Touch Plastic Grain */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.025)_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP STRIP: CENTERED BLACK CD SLOT + PHYSICAL EJECT BUTTON */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-center gap-2.5 pt-0.5">
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="w-[390px] h-[11px] bg-[#060607] rounded-full border border-[#303238] shadow-[inset_0_2px_5px_rgba(0,0,0,0.98)] cursor-pointer hover:border-[#FF3B00]/70 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yükle"
        >
          <div className="w-[360px] h-[2px] bg-[#16171a] group-hover:bg-[#FF3B00]/60 transition-colors rounded-full" />
        </div>

        {/* Physical EJECT button with triangle icon */}
        <button
          onClick={handleEject}
          className="h-[18px] px-2.5 rounded-[3px] bg-gradient-to-b from-[#25262b] to-[#17181b] hover:from-[#2e3036] hover:to-[#1d1e22] border border-[#34363d] flex items-center justify-center shadow-sm cursor-pointer active:translate-y-[0.5px]"
          title="CD Çıkar / Yükle (EJECT)"
        >
          <span className="text-[9px] text-[#FF3B00] drop-shadow-[0_0_4px_rgba(255,59,0,0.7)] leading-none">
            &#x23CF;
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* MIDDLE ROW: LEFT VOL KNOB + 2-SECTION 1-DIN LCD + ROCKERS */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-5 my-1">
        {/* Top-Left: Matte Black Single Rotary Knob with 605nm Halo + BMW BUSINESS CD print */}
        <div className="flex flex-col items-center w-[124px] shrink-0">
          <div
            onMouseDown={handleVolumeKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-[62px] h-[62px] rounded-full p-[3px] cursor-ns-resize transition-all relative flex items-center justify-center"
            style={{
              background: isPowerOn
                ? 'radial-gradient(circle, rgba(255,59,0,0.95) 62%, rgba(255,59,0,0.25) 100%)'
                : '#232429',
              boxShadow: isPowerOn
                ? '0 0 12px rgba(255,59,0,0.55), inset 0 0 4px rgba(255,59,0,0.8)'
                : 'none',
            }}
            title="Sürükle / Tekerlek: Ses | Tıkla: Güç (Aç / Kapat)"
          >
            <div className="w-full h-full rounded-full bg-gradient-to-b from-[#26272c] via-[#18191d] to-[#101114] border border-[#383a42] shadow-[inset_0_2px_4px_rgba(255,255,255,0.1),0_4px_10px_rgba(0,0,0,0.9)] flex items-center justify-center relative">
              <div className="w-[40px] h-[40px] rounded-full bg-[#141518] border border-[#2a2c32] shadow-inner" />
              <div
                className="absolute top-1.5 w-[2.5px] h-2 bg-[#FF3B00] rounded-full shadow-[0_0_5px_#FF3B00] pointer-events-none"
                style={{
                  transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
                  transformOrigin: '50% 22px',
                }}
              />
            </div>
          </div>
          <span className="mt-2 text-[9px] font-sans font-bold tracking-[0.14em] text-zinc-200/90 uppercase whitespace-nowrap">
            BMW BUSINESS CD
          </span>
        </div>

        {/* Center: Authentic 2-Section 1-DIN Red-Orange Character LCD (#2B0600 bg / #FF4500 text) */}
        <div className="flex-1 h-[84px] rounded-[5px] bg-[#2B0600] border-[3px] border-[#0a0b0d] shadow-[inset_0_3px_14px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.08)] flex overflow-hidden relative">
          {/* Subtle LCD segment grid */}
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,69,0,0.12)_1px,transparent_1px)] [background-size:3px_3px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Left Wide LCD Section */}
              <div className="flex-1 px-3.5 py-2 flex flex-col justify-between relative z-10 min-w-0">
                {showClockOverlay ? (
                  <div className="flex-1 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[#FF4500]/75 tracking-widest">
                      CLOCK
                    </span>
                    <span className="text-3xl font-mono font-bold text-[#FF4500] tracking-[0.18em] drop-shadow-[0_0_10px_rgba(255,69,0,0.75)]">
                      {clockStr}
                    </span>
                    <span className="text-[10px] font-mono text-[#FF4500]/75">
                      VOL {Math.round(audioState.volume * 32)}
                    </span>
                  </div>
                ) : audioState.source === 'radio' ? (
                  <>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[22px] font-mono font-bold text-[#FF4500] tracking-[0.08em] drop-shadow-[0_0_10px_rgba(255,69,0,0.8)] leading-none">
                        {activeBand} &nbsp;{activeBand === 'AM' ? 'AM' : 'FM'} {formattedFreq}
                      </span>
                      <span className="text-[10px] font-mono text-[#FF4500]/80">
                        VOL {Math.round(audioState.volume * 32)}
                      </span>
                    </div>
                    <div className="text-[13px] font-mono font-bold text-[#FF5719] tracking-[0.1em] uppercase drop-shadow-[0_0_6px_rgba(255,69,0,0.6)]">
                      <MarqueeText text={`${currentStation?.name || 'POWER FM'}  —  ${currentStation?.rdsText || 'RDS'}`} />
                    </div>
                  </>
                ) : isCdActive ? (
                  <>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[20px] font-mono font-bold text-[#FF4500] tracking-[0.1em] drop-shadow-[0_0_10px_rgba(255,69,0,0.8)] leading-none">
                        TR 01 &nbsp;
                        {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')}
                      </span>
                      <span className="text-[10px] font-mono text-[#FF4500]/80">
                        VOL {Math.round(audioState.volume * 32)}
                      </span>
                    </div>
                    <div className="text-[13px] font-mono font-bold text-[#FF5719] tracking-[0.08em] uppercase">
                      <MarqueeText text={`${audioState.trackTitle || 'TRACK 01'} - ${audioState.artist || 'CD'}`} />
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col justify-center">
                    <span className="text-[22px] font-mono font-bold text-[#FF4500] tracking-[0.16em] drop-shadow-[0_0_10px_rgba(255,69,0,0.8)]">
                      NO DISC
                    </span>
                    <span className="text-[10px] font-mono text-[#FF4500]/70 tracking-widest mt-0.5">
                      PRESS [FM] OR [MODE]
                    </span>
                  </div>
                )}
              </div>

              {/* Divider between Left & Right LCD Sections */}
              <div className="w-[2px] my-2 bg-[#4a1100]/80 relative z-10" />

              {/* Right Compact LCD Section (RDS / TP / Source) */}
              <div className="w-[104px] px-2.5 py-2 flex flex-col justify-between items-end font-mono relative z-10 shrink-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#FF4500] drop-shadow-[0_0_6px_rgba(255,69,0,0.7)]">
                  <span>RDS</span>
                  <span>TP</span>
                </div>
                <div className="text-[11px] font-bold text-[#FF4500] tracking-wider">
                  {isCdActive ? 'CD' : `P${selectedStationIndex + 1} ${activeBand}`}
                </div>
                <div className="text-[9px] text-[#FF4500]/75 tracking-wider">
                  {audioState.isPlaying ? 'ST' : 'PAUSE'}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-[#0f0300]/90">
              <span className="text-[13px] font-mono text-[#4a1200] tracking-[0.22em]">
                {clockStr}
              </span>
            </div>
          )}
        </div>

        {/* Right of LCD: 2-Tier Dual Rocker Block [ AM | FM ] & [ SCAN | MODE ] */}
        <div className="w-[132px] flex flex-col gap-2 shrink-0">
          {/* Top Dual Rocker: [ AM | FM ] */}
          <div className="h-[34px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-2 divide-x divide-[#0c0d0f] overflow-hidden">
            <button
              onClick={handleSelectAm}
              className={`font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer active:bg-black/40 ${
                activeBand === 'AM' && audioState.source === 'radio'
                  ? 'text-[#FF4500] drop-shadow-[0_0_6px_#FF3B00] bg-[#2a0c04]/50'
                  : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
              }`}
            >
              AM
            </button>
            <button
              onClick={handleSelectFm}
              className={`font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer active:bg-black/40 ${
                activeBand !== 'AM' && audioState.source === 'radio'
                  ? 'text-[#FF4500] drop-shadow-[0_0_6px_#FF3B00] bg-[#2a0c04]/50'
                  : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
              }`}
            >
              FM
            </button>
          </div>

          {/* Bottom Dual Rocker: [ SCAN | MODE ] */}
          <div className="h-[34px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-2 divide-x divide-[#0c0d0f] overflow-hidden">
            <button
              onClick={handleNext}
              className="font-mono text-[10px] font-bold tracking-wider text-[#FF3B00]/80 hover:text-[#FF4500] transition-colors cursor-pointer active:bg-black/40"
              title="İstasyon / Parça Tara"
            >
              SCAN
            </button>
            <button
              onClick={handleToggleMode}
              className={`font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer active:bg-black/40 ${
                isCdActive
                  ? 'text-[#FF4500] drop-shadow-[0_0_6px_#FF3B00] bg-[#2a0c04]/50'
                  : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
              }`}
              title="Radyo / CD Geçişi"
            >
              MODE
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM E46 STRIP: [🕒/- | 🎵 | +] + [1 2][3 4][5 6][- -] + [◁|m|▷] */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-3 pt-1 border-t border-[#232429]">
        {/* Left 3-Key Block: [ 🕒/- | 🎵 | + ] */}
        <div className="h-[34px] w-[124px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-3 divide-x divide-[#0c0d0f] overflow-hidden shrink-0">
          <button
            onClick={() => isPowerOn && setShowClockOverlay((v) => !v)}
            className={`font-mono text-[10px] font-bold cursor-pointer active:bg-black/40 transition-colors ${
              showClockOverlay
                ? 'text-[#FF4500] bg-[#2a0c04]/50'
                : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
            }`}
            title="Saat Göster / Gizle"
          >
            🕒/-
          </button>
          <button
            onClick={() => isPowerOn && onOpenEqualizer()}
            className="font-mono text-[12px] font-bold text-[#FF3B00] hover:text-[#ff6a33] drop-shadow-[0_0_5px_rgba(255,59,0,0.6)] cursor-pointer active:bg-black/40"
            title="TONE / DSP Ekolayzer"
          >
            ♪
          </button>
          <button
            onClick={() => handleStepVolume(0.05)}
            className="font-mono text-[12px] font-bold text-[#FF3B00]/80 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
            title="Sesi Artır (+)"
          >
            +
          </button>
        </div>

        {/* Center 4 Dual-Rocker Preset Keys: [1 2] [3 4] [5 6] [- -] */}
        <div className="flex-1 grid grid-cols-4 gap-2">
          {[
            [0, 1],
            [2, 3],
            [4, 5],
          ].map(([leftSlot, rightSlot], pairIdx) => {
            const leftIdx = getPresetStationIndex(leftSlot);
            const rightIdx = getPresetStationIndex(rightSlot);
            const leftActive = selectedStationIndex === leftIdx && audioState.source === 'radio';
            const rightActive = selectedStationIndex === rightIdx && audioState.source === 'radio';

            return (
              <div
                key={pairIdx}
                className="h-[34px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-2 overflow-hidden"
              >
                <button
                  onClick={() => handleSelectPreset(leftSlot)}
                  className={`font-mono text-[11px] font-bold text-left pl-3 transition-colors cursor-pointer active:bg-black/40 ${
                    leftActive
                      ? 'text-[#FF4500] drop-shadow-[0_0_6px_#FF3B00] bg-[#2a0c04]/45'
                      : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
                  }`}
                >
                  {leftSlot + 1}
                </button>
                <button
                  onClick={() => handleSelectPreset(rightSlot)}
                  className={`font-mono text-[11px] font-bold text-right pr-3 transition-colors cursor-pointer active:bg-black/40 ${
                    rightActive
                      ? 'text-[#FF4500] drop-shadow-[0_0_6px_#FF3B00] bg-[#2a0c04]/45'
                      : 'text-[#FF3B00]/80 hover:text-[#FF4500]'
                  }`}
                >
                  {rightSlot + 1}
                </button>
              </div>
            );
          })}

          {/* 4th Dual Rocker: [ -   - ] (Volume Down / Play-Pause) */}
          <div className="h-[34px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-2 overflow-hidden">
            <button
              onClick={() => handleStepVolume(-0.05)}
              className="font-mono text-[11px] font-bold text-left pl-3 text-[#FF3B00]/75 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
              title="Sesi Azalt"
            >
              -
            </button>
            <button
              onClick={() => isPowerOn && audioEngine.togglePlay()}
              className="font-mono text-[11px] font-bold text-right pr-3 text-[#FF3B00]/75 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
              title="Oynat / Duraklat"
            >
              -
            </button>
          </div>
        </div>

        {/* Far Right Directional Block: [ ◁ | m | ▷ ] */}
        <div className="h-[34px] w-[132px] rounded-[4px] bg-gradient-to-b from-[#23252a] to-[#141518] border border-[#32343c] shadow-[0_2px_4px_rgba(0,0,0,0.8)] grid grid-cols-3 divide-x divide-[#0c0d0f] overflow-hidden shrink-0">
          <button
            onClick={handlePrev}
            className="font-mono text-[12px] font-bold text-[#FF3B00]/85 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
            title={isCdActive ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            ◁
          </button>
          <button
            onClick={() => isPowerOn && audioEngine.togglePlay()}
            className="font-mono text-[11px] font-bold text-[#FF3B00]/85 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
            title="Oynat / Duraklat (m)"
          >
            m
          </button>
          <button
            onClick={handleNext}
            className="font-mono text-[12px] font-bold text-[#FF3B00]/85 hover:text-[#FF4500] cursor-pointer active:bg-black/40"
            title={isCdActive ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            ▷
          </button>
        </div>
      </div>
    </div>
  );
};

export default BmwBusinessUnit;
