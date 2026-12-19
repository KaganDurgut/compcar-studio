/**
 * CompCar Studio - BMW Business CD (E46 Factory OEM — 810x224)
 * Photorealistic Factory 1-DIN Hardware Redesign:
 * - Authentic wide-top, inward-tapering trapezoidal matte-black soft-touch ABS 1-DIN housing (SVG viewBox 0 0 810 224).
 * - Top-left silkscreen "BMW BUSINESS CD" print above the chrome-rimmed, 605nm amber-halo rotary volume/power knob.
 * - Top-center recessed CD slot with signature dual amber-red entry guide LEDs + adjacent trapezoidal EJECT (⏏) button.
 * - Deeply recessed 2-section 605nm red-orange character LCD ([FM2 1 1LIVE TP] | [--:--]) with faint unlit ghost segments.
 * - Right angled matte-ABS dual rockers [ AM | FM ] & [ SC | MODE ].
 * - Bottom angled E46 strip: [ Clock/- | ♪ | + ], [ 1 2 ] [ 3 4 ] [ 5 6 ] [ RDS TP ], and [ ◁ | m | ▷ ].
 */

import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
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
  const [activeBand, setActiveBand] = useState<BmwBand>('FM2');
  const [clockStr, setClockStr] = useState('17:26');
  const [showClock, setShowClock] = useState(true);
  const [rdsEnabled, setRdsEnabled] = useState(true);
  const [tpEnabled, setTpEnabled] = useState(true);

  const selectedStationIndex = audioState.currentStationIndex;
  const isCdActive = audioState.source === 'local';
  const isBtActive = audioState.source === 'bt';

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

  const bandOffset = activeBand === 'FM2' ? 0 : 2;
  const getPresetStationIndex = (slot: number) =>
    (slot + bandOffset) % RADIO_STATIONS.length;

  const handleNext = () => {
    if (!isPowerOn) return;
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
    if (audioState.source === 'bt') {
      mediaBridge.prev();
    } else if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
    }
  };

  const handleSelectPreset = (slot: number) => {
    if (!isPowerOn) return;
    audioEngine.selectStation(getPresetStationIndex(slot));
  };

  const handleSelectAm = () => {
    if (!isPowerOn) return;
    setActiveBand('AM');
    audioEngine.selectStation(selectedStationIndex);
  };

  const handleSelectFm = () => {
    if (!isPowerOn) return;
    const nextFm: BmwBand = activeBand === 'FM2' ? 'FM1' : 'FM2';
    setActiveBand(nextFm);
    audioEngine.selectStation(nextFm === 'FM1' ? 2 : 0);
  };

  const handleToggleMode = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'radio') {
      audioEngine.enterBtMode();
    } else {
      audioEngine.selectStation(selectedStationIndex);
    }
  };

  const handleEject = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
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
  const isFlacTrack =
    isCdActive &&
    (audioState.trackTitle.toLowerCase().includes('.flac') ||
      audioState.album.toLowerCase().includes('flac'));

  const formattedFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)}`
      : currentStation?.frequency || '100.0';

  const formatTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(
      Math.floor(safe % 60)
    ).padStart(2, '0')}`;
  };

  const activePresetNum =
    ((selectedStationIndex - bandOffset + RADIO_STATIONS.length) % RADIO_STATIONS.length) + 1;

  const amberTextClass = isPowerOn
    ? 'text-[#ff7a38] drop-shadow-[0_0_5px_rgba(255,69,0,0.85)]'
    : 'text-zinc-600/80';

  return (
    <div className="w-[810px] min-w-[810px] max-w-[810px] h-[224px] relative select-none font-sans">
      {/* ===================================================================== */}
      {/* BMW E46 1-DIN TRAPEZOIDAL MATTE-BLACK ABS CHASSIS SVG                 */}
      {/* ===================================================================== */}
      <svg
        viewBox="0 0 810 224"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_24px_48px_rgba(0,0,0,0.92)]"
        aria-hidden="true"
      >
        <defs>
          {/* Matte Soft-Touch BMW Black ABS */}
          <linearGradient id="bmwAbsBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e2023" />
            <stop offset="16%" stopColor="#16171a" />
            <stop offset="72%" stopColor="#121316" />
            <stop offset="100%" stopColor="#0c0d0f" />
          </linearGradient>

          {/* Recessed LCD Trough */}
          <linearGradient id="bmwLcdTrough" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#07080a" />
            <stop offset="100%" stopColor="#1a1c20" />
          </linearGradient>

          {/* Fine Soft-Touch ABS Micro-Texture */}
          <pattern id="bmwAbsGrain" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="rgba(255,255,255,0.02)" />
            <rect x="2" y="2" width="1" height="1" fill="rgba(0,0,0,0.09)" />
          </pattern>
        </defs>

        {/* Bottom Subtle Rubber Mounting Feet (visible in OEM photo) */}
        <ellipse cx="152" cy="218" rx="16" ry="5" fill="#131417" stroke="#26282d" strokeWidth="1" />
        <ellipse cx="658" cy="218" rx="16" ry="5" fill="#131417" stroke="#26282d" strokeWidth="1" />

        {/* Main Trapezoidal 1-DIN Matte-Black ABS Faceplate (Wide Top -> Tapered Bottom) */}
        <path
          d="M 14,10 Q 405,3 796,10 C 802,10 805,14 804,22 L 774,200 C 772,209 766,213 756,213 Q 405,219 54,213 C 44,213 38,209 36,200 L 6,22 C 5,14 8,10 14,10 Z"
          fill="url(#bmwAbsBody)"
          stroke="#2c2e33"
          strokeWidth="1.3"
        />
        <path
          d="M 14,10 Q 405,3 796,10 C 802,10 805,14 804,22 L 774,200 C 772,209 766,213 756,213 Q 405,219 54,213 C 44,213 38,209 36,200 L 6,22 C 5,14 8,10 14,10 Z"
          fill="url(#bmwAbsGrain)"
        />

        {/* Crisp Top Edge Soft Highlight */}
        <path
          d="M 16,12 Q 405,5 794,12"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />

        {/* Recessed CD Slot Lip Hood */}
        <path
          d="M 152,44 L 542,44 L 547,68 L 146,68 Z"
          fill="#0a0b0d"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="0.9"
        />

        {/* Deeply Recessed 2-Section LCD Bezel Trough */}
        <rect
          x="196"
          y="82"
          width="414"
          height="54"
          rx="4"
          fill="url(#bmwLcdTrough)"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />

        {/* Subtle Recessed Channel Under Bottom Row Buttons */}
        <path
          d="M 206,149 L 604,149 L 609,193 L 201,193 Z"
          fill="#090a0c"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="0.8"
        />
      </svg>

      {/* ===================================================================== */}
      {/* TOP-LEFT SILKSCREEN: "BMW BUSINESS CD"                                */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 text-[9.5px] font-sans font-semibold tracking-[0.07em] text-zinc-300/85 pointer-events-none"
        style={{ left: '5.5%', top: '7.5%' }}
      >
        BMW BUSINESS CD
      </div>

      {/* ===================================================================== */}
      {/* TOP-CENTER CD SLOT WITH DUAL 605nm AMBER-RED ENTRY GUIDE LEDS         */}
      {/* ===================================================================== */}
      <div
        onClick={() => isPowerOn && onOpenLoader()}
        className="absolute z-10 rounded-[2px] bg-[#040405] border border-zinc-800/80 shadow-[inset_0_3px_6px_rgba(0,0,0,0.98)] cursor-pointer flex items-center justify-between px-3 group overflow-hidden"
        style={{ left: '19.5%', top: '21.8%', width: '47.2%', height: '6.8%' }}
        title="CD / USB / FLAC Dosyası Yükle"
      >
        {/* Left Amber-Red CD Entry Guide LED */}
        <div
          className={`w-[36px] h-[3.5px] rounded-full transition-all ${
            isPowerOn
              ? 'bg-gradient-to-r from-[#ff2a00] via-[#ff6a2b] to-[#ff2a00] shadow-[0_0_8px_#ff3300]'
              : 'bg-zinc-900'
          }`}
        />
        {/* Center Felt Slot Line */}
        <div className="flex-1 mx-4 h-[2px] bg-[#141518] group-hover:bg-[#ff3b00]/40 transition-colors" />
        {/* Right Amber-Red CD Entry Guide LED */}
        <div
          className={`w-[36px] h-[3.5px] rounded-full transition-all ${
            isPowerOn
              ? 'bg-gradient-to-r from-[#ff2a00] via-[#ff6a2b] to-[#ff2a00] shadow-[0_0_8px_#ff3300]'
              : 'bg-zinc-900'
          }`}
        />
      </div>

      {/* ===================================================================== */}
      {/* TOP-RIGHT EJECT BUTTON (⏏) NEXT TO CD SLOT                           */}
      {/* ===================================================================== */}
      <button
        onClick={handleEject}
        className={`absolute z-10 bg-gradient-to-b from-[#23252a] via-[#18191d] to-[#111215] hover:from-[#2c2f36] border border-zinc-700/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_3px_6px_rgba(0,0,0,0.85)] flex items-center justify-center cursor-pointer active:translate-y-[0.5px] transition-all ${amberTextClass}`}
        style={{
          left: '68.0%',
          top: '15.6%',
          width: '8.0%',
          height: '17.4%',
          borderRadius: '4px',
          clipPath: 'polygon(6% 0%, 92% 0%, 100% 100%, 0% 100%)',
        }}
        title="CD Çıkar / Yükle (EJECT)"
      >
        <span className="text-[11px] leading-none">&#x23CF;</span>
      </button>

      {/* ===================================================================== */}
      {/* LEFT ROTARY KNOB: 605nm AMBER HALO + CHROME RIM + MATTE BLACK CAP     */}
      {/* ===================================================================== */}
      <div
        onMouseDown={handleVolumeKnobMouseDown}
        onWheel={handleVolumeWheel}
        className="absolute z-20 rounded-full cursor-ns-resize flex items-center justify-center group"
        style={{
          left: '11.4%',
          top: '48.8%',
          width: '56px',
          height: '56px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Ses | Tıkla: Güç (Aç / Kapat)"
      >
        {/* 605nm BMW Glowing Amber-Orange Halo Ring Behind Knob */}
        <div
          className="absolute -inset-[4px] rounded-full transition-all duration-300"
          style={{
            background: isPowerOn
              ? 'radial-gradient(circle at 60% 45%, rgba(255,82,20,0.95) 56%, rgba(255,48,0,0.55) 74%, transparent 100%)'
              : 'radial-gradient(circle, #1c1d21 60%, transparent 100%)',
            boxShadow: isPowerOn
              ? '0 0 14px rgba(255,60,0,0.75), inset 0 0 5px rgba(255,100,30,0.9)'
              : 'none',
          }}
        />

        {/* Rotating Satin-Chrome Outer Ring */}
        <div
          className="relative z-10 w-[46px] h-[46px] rounded-full p-[3px] shadow-[0_6px_14px_rgba(0,0,0,0.95)] flex items-center justify-center"
          style={{
            background:
              'conic-gradient(from 45deg, #f2f4f8, #6f7580, #d6dce6, #3d414a, #eaedf4, #5c616c, #f2f4f8)',
            transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
            transition: 'transform 0.05s ease-out',
          }}
        >
          {/* Matte-Black Rubberized Center Cap */}
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#2c2e34_0%,#15161a_60%,#0c0d10_100%)] border border-black/80 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)] relative group-active:scale-[0.97] transition-transform">
            {/* Subtle Volume Position Marker */}
            <div className="absolute top-[3px] left-1/2 -translate-x-1/2 w-[2px] h-[5px] rounded-full bg-zinc-400/70" />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* RECESSED 2-SECTION 605nm RED-ORANGE LCD: [FM2 1 1LIVE TP] | [--:--]   */}
      {/* ===================================================================== */}

      {/* Left Wide 605nm LCD Section */}
      <div
        className="absolute z-10 rounded-[2px] border-[2px] border-[#07080a] overflow-hidden flex items-center px-3 transition-all duration-300"
        style={{
          left: '26.2%',
          top: '40.5%',
          width: '31.4%',
          height: '16.5%',
          background: isPowerOn
            ? 'linear-gradient(180deg, #8a1800 0%, #c42900 48%, #7d1400 100%)'
            : 'linear-gradient(180deg, #1d0804 0%, #140502 100%)',
          boxShadow: isPowerOn
            ? 'inset 0 2px 9px rgba(25,0,0,0.8), 0 0 12px rgba(255,55,0,0.28)'
            : 'inset 0 2px 8px rgba(0,0,0,0.95)',
        }}
      >
        {/* Subtle LCD Pixel / Segment Texture */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(30,0,0,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(30,0,0,0.35) 1px, transparent 1px)',
            backgroundSize: '2px 2px',
          }}
        />
        {/* Faint Ghost Unlit 14-Segment Traces */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-between px-3 font-mono text-[15px] tracking-[0.14em] text-black/20 select-none">
          <span>888</span>
          <span>88888888</span>
          <span>88</span>
        </div>

        {isPowerOn && (
          <div className="relative z-10 w-full flex items-center justify-between gap-2 font-mono text-[#ffdbb3] drop-shadow-[0_0_6px_rgba(255,150,70,0.8)]">
            {audioState.source === 'radio' ? (
              <>
                <div className="flex items-baseline gap-2 shrink-0">
                  <span className="text-[12px] font-bold tracking-wider">{activeBand}</span>
                  <span className="text-[11px] font-bold opacity-90">{activePresetNum}</span>
                </div>
                <div className="flex-1 text-center text-[15px] font-bold tracking-[0.08em] uppercase min-w-0">
                  <MarqueeText
                    text={
                      rdsEnabled
                        ? currentStation?.name || '1LIVE'
                        : `${formattedFreq} ${activeBand === 'AM' ? 'kHz' : 'MHz'}`
                    }
                  />
                </div>
                <span className="text-[12px] font-bold tracking-wider shrink-0">
                  {audioState.radioStatus === 'connecting'
                    ? '...'
                    : audioState.radioStatus === 'error'
                    ? 'ERR'
                    : tpEnabled
                    ? 'TP'
                    : ''}
                </span>
              </>
            ) : isBtActive ? (
              <>
                <span className="text-[11px] font-bold tracking-wider shrink-0">BT</span>
                <div className="flex-1 text-center text-[13px] font-bold tracking-[0.06em] uppercase min-w-0">
                  <MarqueeText
                    text={
                      audioState.btConnected
                        ? `${audioState.trackTitle || 'STREAM'} - ${audioState.artist || 'BT'}`
                        : 'BT SPOTIFY / YT'
                    }
                  />
                </div>
                <span className="text-[10px] font-bold shrink-0">
                  {audioState.btConnected ? (audioState.isPlaying ? 'ST' : 'PAU') : '--'}
                </span>
              </>
            ) : isCdActive ? (
              <>
                <span className="text-[11px] font-bold tracking-wider shrink-0">
                  {isFlacTrack ? 'FLAC' : 'CD 01'}
                </span>
                <div className="flex-1 text-center text-[14px] font-bold tracking-[0.06em] uppercase min-w-0">
                  <MarqueeText
                    text={`${audioState.trackTitle || 'TRACK 01'} - ${audioState.artist || 'CD'}`}
                  />
                </div>
                <span className="text-[10px] font-bold shrink-0">
                  {audioState.isPlaying ? 'ST' : 'PAU'}
                </span>
              </>
            ) : (
              <div className="w-full text-center text-[14px] font-bold tracking-[0.16em]">
                NO DISC &bull; {activeBand}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Compact 605nm LCD Section (Clock / Time / Volume) */}
      <div
        className="absolute z-10 rounded-[2px] border-[2px] border-[#07080a] overflow-hidden flex items-center justify-center px-2 transition-all duration-300"
        style={{
          left: '58.8%',
          top: '40.5%',
          width: '14.8%',
          height: '16.5%',
          background: isPowerOn
            ? 'linear-gradient(180deg, #8a1800 0%, #c42900 48%, #7d1400 100%)'
            : 'linear-gradient(180deg, #1d0804 0%, #140502 100%)',
          boxShadow: isPowerOn
            ? 'inset 0 2px 9px rgba(25,0,0,0.8), 0 0 12px rgba(255,55,0,0.28)'
            : 'inset 0 2px 8px rgba(0,0,0,0.95)',
        }}
      >
        {/* Faint Ghost 88:88 Segments */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center font-mono text-[15px] tracking-[0.15em] text-black/20 select-none">
          88:88
        </div>

        {isPowerOn && (
          <span className="relative z-10 font-mono text-[15px] font-bold tracking-[0.14em] text-[#ffdbb3] drop-shadow-[0_0_6px_rgba(255,150,70,0.8)]">
            {isCdActive
              ? formatTime(audioState.currentTime)
              : showClock
              ? clockStr
              : '--:--'}
          </span>
        )}
      </div>

      {/* ===================================================================== */}
      {/* RIGHT ANGLED DUAL ROCKERS: [ AM | FM ] & [ SC | MODE ]                */}
      {/* ===================================================================== */}

      {/* Top-Right Rocker: [ AM | FM ] */}
      <div
        className="absolute z-10 grid grid-cols-2 bg-[#0a0b0d] p-[1px] gap-[1px] shadow-[0_3px_6px_rgba(0,0,0,0.85)]"
        style={{
          left: '76.8%',
          top: '15.6%',
          width: '14.4%',
          height: '17.4%',
          borderRadius: '4px',
          clipPath: 'polygon(0% 0%, 92% 0%, 100% 100%, 4% 100%)',
        }}
      >
        <button
          onClick={handleSelectAm}
          className={`bg-gradient-to-b from-[#23252a] via-[#18191d] to-[#111215] hover:from-[#2c2f36] text-[10.5px] font-sans font-bold tracking-wider cursor-pointer active:brightness-90 ${
            isPowerOn && activeBand === 'AM' && audioState.source === 'radio'
              ? 'text-[#ff9c66] drop-shadow-[0_0_6px_#ff4500]'
              : amberTextClass
          }`}
        >
          AM
        </button>
        <button
          onClick={handleSelectFm}
          className={`bg-gradient-to-b from-[#23252a] via-[#18191d] to-[#111215] hover:from-[#2c2f36] text-[10.5px] font-sans font-bold tracking-wider cursor-pointer active:brightness-90 ${
            isPowerOn && activeBand !== 'AM' && audioState.source === 'radio'
              ? 'text-[#ff9c66] drop-shadow-[0_0_6px_#ff4500]'
              : amberTextClass
          }`}
        >
          FM
        </button>
      </div>

      {/* Middle-Right Rocker: [ SC | MODE ] */}
      <div
        className="absolute z-10 grid grid-cols-2 bg-[#0a0b0d] p-[1px] gap-[1px] shadow-[0_3px_6px_rgba(0,0,0,0.85)]"
        style={{
          left: '78.2%',
          top: '41.0%',
          width: '12.6%',
          height: '17.4%',
          borderRadius: '4px',
          clipPath: 'polygon(0% 0%, 100% 0%, 94% 100%, 6% 100%)',
        }}
      >
        <button
          onClick={handleNext}
          className={`bg-gradient-to-b from-[#23252a] via-[#18191d] to-[#111215] hover:from-[#2c2f36] text-[10.5px] font-sans font-bold tracking-wider cursor-pointer active:brightness-90 ${amberTextClass}`}
          title="İstasyon / Parça Tara (SC)"
        >
          SC
        </button>
        <button
          onClick={handleToggleMode}
          className={`bg-gradient-to-b from-[#23252a] via-[#18191d] to-[#111215] hover:from-[#2c2f36] text-[10px] font-sans font-bold tracking-wider cursor-pointer active:brightness-90 ${
            isPowerOn && isCdActive
              ? 'text-[#ff9c66] drop-shadow-[0_0_6px_#ff4500]'
              : amberTextClass
          }`}
          title="Radyo / BT AUDIO Geçişi (MODE)"
        >
          MODE
        </button>
      </div>

      {/* ===================================================================== */}
      {/* BOTTOM STRIP: [🕒/- | ♪ | +]  [1 2][3 4][5 6][RDS TP]  [◁ | m | ▷]   */}
      {/* ===================================================================== */}

      {/* Bottom-Left 3-Key Angled Block: [ Clock/- | ♪ | + ] */}
      <div
        className="absolute z-10 grid grid-cols-3 bg-[#08090b] p-[1.5px] gap-[1.5px] shadow-[0_3px_7px_rgba(0,0,0,0.85)]"
        style={{
          left: '10.8%',
          top: '66.5%',
          width: '13.2%',
          height: '18.2%',
          borderRadius: '4px',
          clipPath: 'polygon(0% 0%, 100% 0%, 94% 100%, 8% 100%)',
        }}
      >
        <button
          onClick={() => {
            if (!isPowerOn) return;
            setShowClock((v) => !v);
            audioEngine.playDeckRotaryTick();
          }}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex flex-col items-center justify-center cursor-pointer active:brightness-90 ${amberTextClass}`}
          title="Saat Göster / Gizle (--:--)"
        >
          <Clock className="w-3 h-3" strokeWidth={2.2} />
          <span className="text-[7px] leading-none mt-[1px]">—</span>
        </button>
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenEqualizer();
          }}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex items-center justify-center text-[13px] font-bold cursor-pointer active:brightness-90 ${amberTextClass}`}
          title="TONE / DSP Ekolayzer (♪)"
        >
          ♪
        </button>
        <button
          onClick={() => handleStepVolume(0.05)}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex items-center justify-center text-[13px] font-bold cursor-pointer active:brightness-90 ${amberTextClass}`}
          title="Sesi Artır (+)"
        >
          +
        </button>
      </div>

      {/* Bottom-Center 4 Dual-Rocker Preset Keys: [1 2] [3 4] [5 6] [RDS TP] */}
      <div
        className="absolute z-10 grid grid-cols-4 gap-[5px]"
        style={{ left: '26.2%', top: '68.0%', width: '47.4%', height: '17.4%' }}
      >
        {[
          [0, 1],
          [2, 3],
          [4, 5],
        ].map(([leftSlot, rightSlot], pairIdx) => {
          const leftIdx = getPresetStationIndex(leftSlot);
          const rightIdx = getPresetStationIndex(rightSlot);
          const leftActive =
            isPowerOn && selectedStationIndex === leftIdx && audioState.source === 'radio';
          const rightActive =
            isPowerOn && selectedStationIndex === rightIdx && audioState.source === 'radio';

          return (
            <div
              key={pairIdx}
              className="rounded-[4px] bg-gradient-to-b from-[#24262b] via-[#18191d] to-[#101114] border border-zinc-700/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_6px_rgba(0,0,0,0.85)] grid grid-cols-2 overflow-hidden"
            >
              <button
                onClick={() => handleSelectPreset(leftSlot)}
                className={`text-left pl-3 font-sans text-[11px] font-bold cursor-pointer hover:bg-white/5 active:bg-black/40 ${
                  leftActive ? 'text-[#ffaa70] drop-shadow-[0_0_6px_#ff4500]' : amberTextClass
                }`}
              >
                {leftSlot + 1}
              </button>
              <button
                onClick={() => handleSelectPreset(rightSlot)}
                className={`text-right pr-3 font-sans text-[11px] font-bold cursor-pointer hover:bg-white/5 active:bg-black/40 ${
                  rightActive ? 'text-[#ffaa70] drop-shadow-[0_0_6px_#ff4500]' : amberTextClass
                }`}
              >
                {rightSlot + 1}
              </button>
            </div>
          );
        })}

        {/* 4th Dual Rocker: [ RDS   TP ] (matches OEM photo) */}
        <div className="rounded-[4px] bg-gradient-to-b from-[#24262b] via-[#18191d] to-[#101114] border border-zinc-700/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_6px_rgba(0,0,0,0.85)] grid grid-cols-2 overflow-hidden">
          <button
            onClick={() => {
              if (!isPowerOn) return;
              setRdsEnabled((v) => !v);
              audioEngine.playDeckRotaryTick();
            }}
            className={`text-left pl-2.5 font-sans text-[10px] font-bold tracking-wider cursor-pointer hover:bg-white/5 active:bg-black/40 ${
              isPowerOn && rdsEnabled
                ? 'text-[#ffaa70] drop-shadow-[0_0_6px_#ff4500]'
                : amberTextClass
            }`}
            title="RDS İstasyon Adı / Frekans Geçişi"
          >
            RDS
          </button>
          <button
            onClick={() => {
              if (!isPowerOn) return;
              setTpEnabled((v) => !v);
              audioEngine.playDeckRotaryTick();
            }}
            className={`text-right pr-2.5 font-sans text-[10px] font-bold tracking-wider cursor-pointer hover:bg-white/5 active:bg-black/40 ${
              isPowerOn && tpEnabled
                ? 'text-[#ffaa70] drop-shadow-[0_0_6px_#ff4500]'
                : amberTextClass
            }`}
            title="Traffic Program (TP)"
          >
            TP
          </button>
        </div>
      </div>

      {/* Bottom-Right 3-Key Angled Block: [ ◁ | m | ▷ ] */}
      <div
        className="absolute z-10 grid grid-cols-3 bg-[#08090b] p-[1.5px] gap-[1.5px] shadow-[0_3px_7px_rgba(0,0,0,0.85)]"
        style={{
          left: '76.0%',
          top: '66.5%',
          width: '13.2%',
          height: '18.2%',
          borderRadius: '4px',
          clipPath: 'polygon(0% 0%, 100% 0%, 92% 100%, 6% 100%)',
        }}
      >
        <button
          onClick={handlePrev}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex items-center justify-center text-[11px] font-bold cursor-pointer active:brightness-90 ${amberTextClass}`}
          title={isCdActive ? 'Önceki Parça' : 'Önceki İstasyon'}
        >
          ◁
        </button>
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.togglePlay();
            audioEngine.playDeckRotaryTick();
          }}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex items-center justify-center text-[11px] font-sans font-bold cursor-pointer active:brightness-90 ${amberTextClass}`}
          title="Oynat / Duraklat (m)"
        >
          m
        </button>
        <button
          onClick={handleNext}
          className={`bg-gradient-to-b from-[#23252a] via-[#17181c] to-[#101114] hover:from-[#2c2f36] flex items-center justify-center text-[11px] font-bold cursor-pointer active:brightness-90 ${amberTextClass}`}
          title={isCdActive ? 'Sonraki Parça' : 'Sonraki İstasyon'}
        >
          ▷
        </button>
      </div>
    </div>
  );
};

export default BmwBusinessUnit;
