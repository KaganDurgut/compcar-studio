/**
 * CompCar Studio - Volkswagen RCD 310 Facelift OEM Component (756x450)
 * Photorealistic Factory Hardware Redesign:
 * - Authentic VW 2-DIN slightly trapezoidal satin-matte charcoal chassis with rounded corners (SVG viewBox 0 0 756 450).
 * - Upper glossy piano-black recessed fascia with [SOUND] | metallic-lipped CD slot | [EJECT] and deeply beveled 3D LCD hood.
 * - Factory high-contrast negative black-and-white dot-matrix LCD (with MENU toggle to classic VW Blue LCD):
 *   3-row layout separated by crisp 2px horizontal rules: [FM1 / icon], [◁ STATION ▷], and 6 softkey labels with active underline.
 * - Directly beneath LCD: 6 slim matte-ABS softkeys with white horizontal dash indicators.
 * - Chrome-framed center block of 4 main keys [ RADIO | MEDIA | TP | MENU ].
 * - Lower matte zone: dual polished chrome-ringed rotary knobs (Left: Power/Volume, Right: Tune/Browse) flanking
 *   sleek separated rocker pills [ ◁ SEEK/TRACK ▷ ] and [ ◁ FOLDER ▷ ].
 */

import React, { useState, useEffect } from 'react';
import { FolderOpen, Power, VolumeX, Volume2 } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface VwPoloUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

export const VwPoloUnit: React.FC<VwPoloUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const initialAudio = audioEngine.getState();
  const [audioState, setAudioState] = useState<AudioEngineState>(initialAudio);
  const [activeTab, setActiveTab] = useState<'RADIO' | 'MEDIA' | 'MENU'>(
    initialAudio.source === 'local' ? 'MEDIA' : 'RADIO'
  );
  const [activeBand, setActiveBand] = useState<'FM' | 'AM'>('FM');
  const [tpEnabled, setTpEnabled] = useState(true);
  const [lcdTheme, setLcdTheme] = useState<'bw' | 'blue'>('bw');
  const [rightKnobAngle, setRightKnobAngle] = useState(0);

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    let lastSource = audioEngine.getState().source;
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source !== lastSource) {
        if (s.source === 'local' || s.source === 'bt') {
          setActiveTab('MEDIA');
        } else if (s.source === 'radio') {
          setActiveTab('RADIO');
        }
        lastSource = s.source;
      }
    });
    return () => unsub();
  }, []);

  const handleNext = () => {
    if (!isPowerOn) return;
    setRightKnobAngle((a) => a + 24);
    if (audioState.source === 'bt') {
      mediaBridge.next();
    } else if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
      setActiveTab('RADIO');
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
      setActiveTab('RADIO');
    }
  };

  const handleEject = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'local') {
      setActiveTab('RADIO');
      audioEngine.selectStation(selectedStationIndex);
    } else {
      onOpenLoader();
    }
  };

  const handleSoftkey = (index: number) => {
    if (!isPowerOn) return;
    if (activeTab === 'MENU') {
      if (index === 0) setLcdTheme((t) => (t === 'bw' ? 'blue' : 'bw'));
      else if (index === 1) setActiveBand((b) => (b === 'FM' ? 'AM' : 'FM'));
      else if (index === 2) audioEngine.setLoudness(!audioState.loudness);
      else if (index === 3) audioEngine.setFmStatic(!audioState.fmStaticEnabled);
      else if (index === 4) onOpenEqualizer();
      else setActiveTab(audioState.source === 'local' ? 'MEDIA' : 'RADIO');
      audioEngine.playDeckRotaryTick();
      return;
    }

    if (RADIO_STATIONS[index]) {
      setActiveTab('RADIO');
      audioEngine.selectStation(index);
    }
  };

  // Left Chrome-Ringed Rotary: Clean click toggles Power, drag / wheel adjusts Volume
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

  // Right Chrome-Ringed Rotary: Drag/Wheel for Prev/Next, Clean click for Play/Pause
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
        audioEngine.playDeckRotaryTick();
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

  const isBlueLcd = lcdTheme === 'blue';
  const isFlacTrack =
    audioState.source === 'local' &&
    (audioState.trackTitle.toLowerCase().includes('.flac') ||
      audioState.album.toLowerCase().includes('flac'));

  const formatTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
  };

  const softkeyLabels =
    activeTab === 'MENU'
      ? [
          isBlueLcd ? 'B/W LCD' : 'BLUE LCD',
          `BAND:${activeBand}`,
          audioState.loudness ? 'LOUD:ON' : 'LOUD:OFF',
          audioState.fmStaticEnabled ? 'NOISE:ON' : 'NOISE:OF',
          'EQ / DSP',
          'BACK',
        ]
      : RADIO_STATIONS.slice(0, 6).map((st) => st.logoText.slice(0, 8));

  return (
    <div className="w-[756px] min-w-[756px] max-w-[756px] h-[450px] relative select-none font-sans">
      {/* ===================================================================== */}
      {/* VW RCD 310 SCULPTED 2-DIN TRAPEZOID CHASSIS & RECESSED HOOD SVG       */}
      {/* ===================================================================== */}
      <svg
        viewBox="0 0 756 450"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_26px_55px_rgba(0,0,0,0.92)]"
        aria-hidden="true"
      >
        <defs>
          {/* Outer Satin-Matte VW Anthracite ABS Plastic */}
          <linearGradient id="vwOuterBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#35373c" />
            <stop offset="10%" stopColor="#26282d" />
            <stop offset="55%" stopColor="#1c1e22" />
            <stop offset="92%" stopColor="#16171b" />
            <stop offset="100%" stopColor="#101114" />
          </linearGradient>

          {/* Upper Glossy Piano-Black Recessed Insert */}
          <linearGradient id="vwUpperGloss" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14161a" />
            <stop offset="32%" stopColor="#090a0d" />
            <stop offset="68%" stopColor="#050608" />
            <stop offset="100%" stopColor="#111317" />
          </linearGradient>

          {/* Deep LCD Bevel Hood Gradient */}
          <linearGradient id="vwHoodTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#07080a" />
            <stop offset="100%" stopColor="#1d2026" />
          </linearGradient>

          {/* Subtle Chrome / Silver Edge Accent Around 4-Button Block */}
          <linearGradient id="vwSilverTrim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#a7adb8" />
            <stop offset="50%" stopColor="#e4e8ef" />
            <stop offset="100%" stopColor="#7a808c" />
          </linearGradient>

          {/* Recessed Rotary Knob Well */}
          <radialGradient id="vwKnobWell" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#040507" />
            <stop offset="76%" stopColor="#0b0c10" />
            <stop offset="92%" stopColor="#262930" />
            <stop offset="100%" stopColor="#14161a" />
          </radialGradient>

          {/* Micro-grain pattern for matte VW ABS */}
          <pattern id="vwAbsGrain" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="rgba(255,255,255,0.025)" />
            <rect x="2" y="2" width="1" height="1" fill="rgba(0,0,0,0.08)" />
          </pattern>
        </defs>

        {/* Outer VW 2-DIN Slightly Trapezoidal Rounded Shell */}
        <path
          d="M 46,8 Q 378,2 710,8 C 736,9 749,24 749,50 L 746,386 C 745,422 722,442 686,442 L 70,442 C 34,442 11,422 10,386 L 7,50 C 7,24 20,9 46,8 Z"
          fill="url(#vwOuterBody)"
          stroke="#464952"
          strokeWidth="1.5"
        />
        <path
          d="M 46,8 Q 378,2 710,8 C 736,9 749,24 749,50 L 746,386 C 745,422 722,442 686,442 L 70,442 C 34,442 11,422 10,386 L 7,50 C 7,24 20,9 46,8 Z"
          fill="url(#vwAbsGrain)"
        />
        {/* Crisp Top Edge Rim Highlight */}
        <path
          d="M 48,10 Q 378,4 708,10"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />

        {/* Upper Glossy Piano-Black Recessed Faceplate Zone */}
        <path
          d="M 42,32 L 714,32 C 724,32 729,39 729,50 L 726,288 C 725,302 718,308 704,308 L 620,308 C 612,308 609,303 609,296 L 609,294 C 609,288 604,284 596,284 L 160,284 C 152,284 147,288 147,294 L 147,296 C 147,303 144,308 136,308 L 52,308 C 38,308 31,302 30,288 L 27,50 C 27,39 32,32 42,32 Z"
          fill="url(#vwUpperGloss)"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.1"
        />

        {/* Subtle Glossy Diagonal Reflection Across Upper Piano-Black Panel */}
        <path
          d="M 32,36 L 460,36 L 310,284 L 32,284 Z"
          fill="rgba(255,255,255,0.025)"
        />

        {/* Top CD Slot / Sound / Eject Recessed Channel */}
        <rect
          x="39"
          y="46"
          width="678"
          height="32"
          rx="8"
          fill="#060709"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />

        {/* Deeply Beveled 3D Trapezoidal LCD Shroud / Hood */}
        <path
          d="M 46,92 L 710,92 L 682,126 L 74,126 Z"
          fill="url(#vwHoodTop)"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="0.9"
        />
        {/* Left & Right Angled Miter Bevel Lines of LCD Recess */}
        <line x1="46" y1="92" x2="74" y2="126" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <line x1="710" y1="92" x2="682" y2="126" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />

        {/* Signature Bright Lower-Corner Bevel Reflections Flanking LCD Bottom */}
        <path
          d="M 74,234 L 58,250 C 56,253 58,258 64,258 L 74,258 Z"
          fill="rgba(235,240,248,0.82)"
        />
        <path
          d="M 682,234 L 698,250 C 700,253 698,258 692,258 L 682,258 Z"
          fill="rgba(235,240,248,0.82)"
        />

        {/* Bright Silver/Chrome Trim Frame Around [RADIO | MEDIA | TP | MENU] */}
        <rect
          x="148"
          y="293"
          width="460"
          height="56"
          rx="8"
          fill="#090a0d"
          stroke="url(#vwSilverTrim)"
          strokeWidth="2"
        />

        {/* Recessed Circular Wells for Left & Right Rotary Knobs */}
        <circle
          cx="80"
          cy="374"
          r="41"
          fill="url(#vwKnobWell)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />
        <circle
          cx="676"
          cy="374"
          r="41"
          fill="url(#vwKnobWell)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />

        {/* Subtle Recessed Cavities for [SEEK/TRACK] and [FOLDER] Pills */}
        <rect
          x="151"
          y="370"
          width="148"
          height="34"
          rx="7"
          fill="#07080a"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
        <rect
          x="457"
          y="370"
          width="148"
          height="34"
          rx="7"
          fill="#07080a"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
      </svg>

      {/* ===================================================================== */}
      {/* 1. TOP BAR: [SOUND] + SLIM METALLIC-LIPPED CD SLOT + [EJECT]          */}
      {/* ===================================================================== */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          audioEngine.playDeckRotaryTick();
          onOpenEqualizer();
        }}
        className={`absolute z-10 rounded-[5px] border border-zinc-600/50 bg-gradient-to-b from-[#2f3238] via-[#22252a] to-[#17191d] hover:from-[#383c44] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_4px_rgba(0,0,0,0.8)] flex items-center justify-center text-[11px] font-sans font-semibold tracking-[0.06em] transition-all cursor-pointer active:translate-y-[0.5px] ${
          isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
        }`}
        style={{ left: '5.8%', top: '11.2%', width: '13.6%', height: '5.5%' }}
        title="Ses / Ekolayzer Ayarları (SOUND)"
      >
        SOUND
      </button>

      {/* Center Slim Horizontal CD Slot with Subtle Silver Lower Edge */}
      <div
        onClick={() => isPowerOn && onOpenLoader()}
        className="absolute z-10 rounded-full bg-[#050608] border border-zinc-700/60 shadow-[inset_0_3px_6px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.28)] cursor-pointer flex items-center justify-center group overflow-hidden"
        style={{ left: '20.6%', top: '12.2%', width: '58.8%', height: '3.6%' }}
        title="CD / USB Dosyası Yükle"
      >
        <div className="w-[96%] h-[1.5px] bg-gradient-to-r from-zinc-600/30 via-zinc-300/65 to-zinc-600/30 group-hover:via-white transition-colors translate-y-[4px]" />
      </div>

      <button
        onClick={handleEject}
        className={`absolute z-10 rounded-[5px] border border-zinc-600/50 bg-gradient-to-b from-[#2f3238] via-[#22252a] to-[#17191d] hover:from-[#383c44] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_4px_rgba(0,0,0,0.8)] flex items-center justify-center text-[11px] font-sans font-semibold tracking-[0.06em] transition-all cursor-pointer active:translate-y-[0.5px] ${
          isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
        }`}
        style={{ left: '80.6%', top: '11.2%', width: '13.6%', height: '5.5%' }}
        title="CD Çıkar / Yükle (EJECT)"
      >
        EJECT
      </button>

      {/* ===================================================================== */}
      {/* 2. WIDE RECESSED VW RCD 310 NEGATIVE B/W (OR BLUE) DOT-MATRIX LCD     */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 rounded-[3px] p-[2px] bg-gradient-to-b from-zinc-300/80 via-zinc-500/70 to-zinc-400/80 shadow-[0_4px_14px_rgba(0,0,0,0.95)]"
        style={{ left: '9.8%', top: '27.8%', width: '80.4%', height: '24.6%' }}
      >
        <div
          className={`w-full h-full rounded-[2px] px-3 py-1.5 flex flex-col justify-between relative overflow-hidden transition-colors duration-300 ${
            !isPowerOn
              ? 'bg-[#101012] text-zinc-700'
              : isBlueLcd
              ? 'bg-gradient-to-b from-[#3B82F6] via-[#2B6CB0] to-[#235694] text-[#0A192F]'
              : 'bg-gradient-to-b from-[#25221d] via-[#1c1a16] to-[#171512] text-[#f5f2eb]'
          }`}
          style={{
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.65)',
          }}
        >
          {/* Fine Dot-Matrix Pixel Grid Overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: isBlueLcd
                ? 'linear-gradient(rgba(10,25,47,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(10,25,47,0.10) 1px, transparent 1px)'
                : 'linear-gradient(rgba(0,0,0,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.22) 1px, transparent 1px)',
              backgroundSize: '2px 2px',
            }}
          />

          {/* Faint Ghost Segment / Unlit Pixel Traces */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between px-4 py-1.5 opacity-[0.045] font-mono select-none">
            <div className="text-center text-[11px] tracking-widest">FM1 AM TP RDS</div>
            <div className="text-center text-[22px] tracking-[0.2em]">888.88 MHz STEREO</div>
            <div className="grid grid-cols-6 text-center text-[9px]">
              <span>88.8</span>
              <span>88.8</span>
              <span>88.8</span>
              <span>88.8</span>
              <span>88.8</span>
              <span>88.8</span>
            </div>
          </div>

          {isPowerOn ? (
            <>
              {/* Row 1: Centered Band/Mode + Far-Right Status Icon + Crisp 2px Rule */}
              <div
                className={`relative z-10 flex items-center justify-between pb-[3px] border-b-[2px] font-mono text-[12px] font-bold leading-none ${
                  isBlueLcd ? 'border-[#0A192F]/80' : 'border-[#f5f2eb]/90'
                }`}
              >
                <div className="w-24 flex items-center gap-1.5 text-[10px] opacity-85">
                  {tpEnabled && <span>TP</span>}
                  {isFlacTrack && <span>FLAC</span>}
                  {audioState.loudness && <span>LOUD</span>}
                </div>

                <span className="tracking-[0.12em] text-[13px] font-black">
                  {activeTab === 'MENU'
                    ? 'SETUP'
                    : activeTab === 'MEDIA'
                    ? audioState.source === 'bt'
                      ? 'BT AUDIO'
                      : isFlacTrack
                      ? 'FLAC / USB'
                      : 'CD / USB'
                    : `${activeBand}1${
                        audioState.source === 'radio'
                          ? audioState.radioStatus === 'live'
                            ? ' • CANLI'
                            : audioState.radioStatus === 'connecting'
                            ? ' • ...'
                            : audioState.radioStatus === 'error'
                            ? ' • ERR'
                            : ''
                          : ''
                      }`}
                </span>

                <div className="w-24 flex items-center justify-end gap-2 text-[10px]">
                  <span className="opacity-80">V{Math.round(audioState.volume * 35)}</span>
                  {audioState.volume === 0 || !audioState.isPlaying ? (
                    <VolumeX className="w-3.5 h-3.5" strokeWidth={2.2} />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                  )}
                </div>
              </div>

              {/* Row 2: [ ◁ ]  LARGE CENTER STATION / TRACK NAME  [ ▷ ] */}
              <div className="relative z-10 flex-1 flex items-center justify-between gap-2 min-h-0">
                <button
                  onClick={handlePrev}
                  className="w-8 h-full flex items-center justify-center font-mono text-[22px] leading-none cursor-pointer opacity-90 hover:opacity-100 active:scale-95 transition-transform"
                  title="Önceki"
                >
                  ◁
                </button>

                <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
                  {activeTab === 'MENU' ? (
                    <div className="text-[19px] font-mono font-bold tracking-[0.14em] leading-none">
                      RCD 310 SETUP
                    </div>
                  ) : activeTab === 'RADIO' && audioState.source === 'radio' ? (
                    <div className="w-full flex flex-col items-center">
                      <div className="text-[24px] font-mono font-bold tracking-[0.06em] leading-none w-full max-w-[460px]">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-[9.5px] font-mono tracking-wider opacity-80 mt-[2px]">
                        {displayFreq} &bull; {currentStation?.rdsText || 'RDS'}
                      </div>
                    </div>
                  ) : activeTab === 'MEDIA' && audioState.source === 'bt' ? (
                    <div className="w-full flex flex-col items-center">
                      <div className="text-[19px] font-mono font-bold tracking-[0.04em] leading-none w-full max-w-[460px]">
                        <MarqueeText
                          text={
                            audioState.btConnected
                              ? audioState.trackTitle || 'BT STREAM'
                              : 'SPOTIFY / YT MUSIC BEKLENIYOR'
                          }
                        />
                      </div>
                      <div className="text-[10px] font-mono opacity-85 mt-[2px] flex items-center gap-2 max-w-[460px] truncate">
                        <span>
                          {audioState.btConnected
                            ? audioState.artist ||
                              mediaBridge.getProviderLabel(
                                audioState.btProvider,
                                audioState.btAppName
                              )
                            : 'MEDIA TUSUYLA GECIS'}
                        </span>
                        {audioState.btConnected && (
                          <>
                            <span>&bull;</span>
                            <span>
                              {formatTime(audioState.currentTime)} /{' '}
                              {formatTime(audioState.duration)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ) : activeTab === 'MEDIA' && audioState.source === 'local' ? (
                    <div className="w-full flex flex-col items-center">
                      <div className="text-[19px] font-mono font-bold tracking-[0.04em] leading-none w-full max-w-[460px]">
                        <MarqueeText text={audioState.trackTitle || 'Local Audio'} />
                      </div>
                      <div className="text-[10px] font-mono opacity-85 mt-[2px] flex items-center gap-2 max-w-[460px] truncate">
                        <span>{audioState.artist || 'Unknown Artist'}</span>
                        <span>&bull;</span>
                        <span>
                          {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-[17px] font-mono font-bold tracking-[0.12em]">
                        NO CD / USB
                      </span>
                      <button
                        onClick={onOpenLoader}
                        className={`px-2 py-0.5 border text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer ${
                          isBlueLcd
                            ? 'border-[#0A192F] bg-[#0A192F] text-[#93C5FD]'
                            : 'border-[#f5f2eb]/85 hover:bg-[#f5f2eb]/15 text-[#f5f2eb]'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>YÜKLE</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleNext}
                  className="w-8 h-full flex items-center justify-center font-mono text-[22px] leading-none cursor-pointer opacity-90 hover:opacity-100 active:scale-95 transition-transform"
                  title="Sonraki"
                >
                  ▷
                </button>
              </div>

              {/* Row 3: Crisp 2px Rule + 6 Preset/Menu Labels with Active Underline */}
              <div
                className={`relative z-10 grid grid-cols-6 gap-1 pt-[3px] border-t-[2px] font-mono text-[10.5px] font-bold text-center leading-none ${
                  isBlueLcd ? 'border-[#0A192F]/80' : 'border-[#f5f2eb]/90'
                }`}
              >
                {softkeyLabels.map((lbl, idx) => {
                  const isActive =
                    activeTab === 'RADIO' &&
                    audioState.source === 'radio' &&
                    selectedStationIndex === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSoftkey(idx)}
                      className="flex flex-col items-center justify-center truncate cursor-pointer hover:opacity-100 opacity-95"
                    >
                      <span className="truncate max-w-full pb-[2px]">{lbl}</span>
                      <span
                        className={`h-[2px] w-[78%] transition-opacity ${
                          isActive
                            ? isBlueLcd
                              ? 'bg-[#0A192F] opacity-100'
                              : 'bg-[#f5f2eb] opacity-100'
                            : 'opacity-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="relative z-10 flex-1 flex items-center justify-center">
              <span className="text-zinc-600/70 font-mono text-xs tracking-[0.26em]">
                VOLKSWAGEN RCD 310
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. ROW A: 6 SLIM HORIZONTAL SOFTKEYS WITH WHITE DASH INDICATORS       */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 grid grid-cols-6 gap-[3px] bg-[#060709] p-[2px] rounded-[5px]"
        style={{ left: '9.8%', top: '55.4%', width: '80.4%', height: '6.2%' }}
      >
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const isLit =
            isPowerOn &&
            activeTab === 'RADIO' &&
            audioState.source === 'radio' &&
            selectedStationIndex === idx;
          return (
            <button
              key={idx}
              onClick={() => handleSoftkey(idx)}
              className="rounded-[3px] bg-gradient-to-b from-[#2f3239] via-[#21242a] to-[#16181c] hover:from-[#393d46] border border-zinc-600/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center cursor-pointer active:translate-y-[0.5px]"
              title={softkeyLabels[idx]}
            >
              <span
                className={`w-[30%] h-[2px] rounded-full transition-all ${
                  !isPowerOn
                    ? 'bg-zinc-600/60'
                    : isLit
                    ? 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.95)]'
                    : 'bg-zinc-200/80'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* 4. ROW B: CHROME-FRAMED 4 MAIN KEYS [ RADIO | MEDIA | TP | MENU ]     */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 grid grid-cols-4 gap-[2px] bg-[#090a0d] p-[2px] rounded-[6px]"
        style={{ left: '20.0%', top: '65.8%', width: '60.0%', height: '11.2%' }}
      >
        {(
          [
            {
              key: 'RADIO',
              label: 'RADIO',
              active: activeTab === 'RADIO',
              onClick: () => {
                if (!isPowerOn) return;
                setActiveTab('RADIO');
                audioEngine.selectStation(selectedStationIndex);
              },
              title: 'FM / AM Radyo',
            },
            {
              key: 'MEDIA',
              label: 'MEDIA',
              active: activeTab === 'MEDIA',
              onClick: () => {
                if (!isPowerOn) return;
                audioEngine.playDeckRotaryTick();
                if (activeTab === 'MEDIA' && audioState.source !== 'bt') {
                  audioEngine.enterBtMode();
                } else {
                  setActiveTab('MEDIA');
                  if (audioState.source !== 'local') {
                    audioEngine.enterBtMode();
                  }
                }
              },
              title: 'CD / USB / FLAC & BT AUDIO (Spotify / YT Music)',
            },
            {
              key: 'TP',
              label: 'TP',
              active: tpEnabled,
              onClick: () => {
                if (!isPowerOn) return;
                setTpEnabled((v) => !v);
                audioEngine.playDeckRotaryTick();
              },
              title: 'Traffic Program (TP)',
            },
            {
              key: 'MENU',
              label: 'MENU',
              active: activeTab === 'MENU',
              onClick: () => {
                if (!isPowerOn) return;
                audioEngine.playDeckRotaryTick();
                setActiveTab((prev) =>
                  prev === 'MENU' ? (audioState.source === 'local' ? 'MEDIA' : 'RADIO') : 'MENU'
                );
              },
              title: 'RCD 310 Ayarlar Menüsü (LCD Tema, Bant, Loudness)',
            },
          ] as const
        ).map((btn) => (
          <button
            key={btn.key}
            onClick={btn.onClick}
            className={`rounded-[4px] border font-sans text-[12px] font-semibold tracking-[0.06em] transition-all cursor-pointer active:translate-y-[0.5px] ${
              !isPowerOn
                ? 'bg-gradient-to-b from-[#25272d] to-[#17191d] text-zinc-500 border-zinc-700/40'
                : btn.active
                ? 'bg-gradient-to-b from-[#31343d] via-[#22252c] to-[#17191e] text-white border-zinc-500/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                : 'bg-gradient-to-b from-[#292c32] via-[#1f2127] to-[#15171b] hover:from-[#333740] text-zinc-200 border-zinc-700/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
            }`}
            title={btn.title}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* 5. LOWER ROW: DUAL CHROME ROTARIES + [◁ SEEK/TRACK ▷] & [◁ FOLDER ▷]  */}
      {/* ===================================================================== */}

      {/* Left Polished Chrome-Ringed Rotary Knob (Power + Volume) */}
      <div
        onMouseDown={handleLeftKnobMouseDown}
        onWheel={handleVolumeWheel}
        className="absolute z-20 rounded-full cursor-ns-resize flex items-center justify-center group"
        style={{
          left: '10.58%',
          top: '83.1%',
          width: '72px',
          height: '72px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Ses | Tıkla: Güç"
      >
        {/* Rotating Bright Polished Chrome Outer Bezel */}
        <div
          className="absolute inset-0 rounded-full p-[4px] shadow-[0_6px_14px_rgba(0,0,0,0.92),inset_0_1px_2px_rgba(255,255,255,0.85)]"
          style={{
            background:
              'conic-gradient(from 40deg, #f3f5f8, #707580, #d8dde6, #454952, #eceff5, #616670, #f3f5f8)',
            transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
            transition: 'transform 0.05s ease-out',
          }}
        >
          <div className="w-full h-full rounded-full bg-[#15171b]" />
        </div>

        {/* Stationary Matte-Black Rubberized Push Cap with Power Symbol */}
        <div className="relative z-10 w-[56px] h-[56px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#34373f_0%,#1b1d22_58%,#111216_100%)] border border-black/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] flex items-center justify-center group-active:scale-[0.97] transition-transform">
          <Power
            className={`w-[19px] h-[19px] transition-all ${
              isPowerOn
                ? 'text-zinc-100 drop-shadow-[0_0_5px_rgba(255,255,255,0.55)]'
                : 'text-zinc-600'
            }`}
            strokeWidth={2}
          />
        </div>
      </div>

      {/* Left Rocker Pill: [ ◁  SEEK/TRACK  ▷ ] */}
      <div
        className="absolute z-10 rounded-[5px] bg-gradient-to-b from-[#2f3239] via-[#21242a] to-[#16181c] border border-zinc-600/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_5px_rgba(0,0,0,0.85)] grid grid-cols-[26px_1fr_26px] items-center overflow-hidden"
        style={{ left: '20.4%', top: '83.0%', width: '18.8%', height: '6.2%' }}
      >
        <button
          onClick={handlePrev}
          className={`h-full flex items-center justify-center font-mono text-[11px] hover:bg-white/10 cursor-pointer ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
          title="Önceki Parça / İstasyon"
        >
          ◁
        </button>
        <span
          className={`text-[9.5px] font-sans font-semibold tracking-[0.04em] text-center pointer-events-none ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
        >
          SEEK/TRACK
        </span>
        <button
          onClick={handleNext}
          className={`h-full flex items-center justify-center font-mono text-[11px] hover:bg-white/10 cursor-pointer ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
          title="Sonraki Parça / İstasyon"
        >
          ▷
        </button>
      </div>

      {/* Right Rocker Pill: [ ◁  FOLDER  ▷ ] */}
      <div
        className="absolute z-10 rounded-[5px] bg-gradient-to-b from-[#2f3239] via-[#21242a] to-[#16181c] border border-zinc-600/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_5px_rgba(0,0,0,0.85)] grid grid-cols-[26px_1fr_26px] items-center overflow-hidden"
        style={{ left: '60.8%', top: '83.0%', width: '18.8%', height: '6.2%' }}
      >
        <button
          onClick={() => isPowerOn && onOpenLoader()}
          className={`h-full flex items-center justify-center font-mono text-[11px] hover:bg-white/10 cursor-pointer ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
          title="Klasör / Medya Seç"
        >
          ◁
        </button>
        <button
          onClick={() => isPowerOn && onOpenLoader()}
          className={`text-[9.5px] font-sans font-semibold tracking-[0.06em] text-center hover:text-white cursor-pointer ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
          title="Klasör / Dosya Yükle"
        >
          FOLDER
        </button>
        <button
          onClick={() => isPowerOn && onOpenLoader()}
          className={`h-full flex items-center justify-center font-mono text-[11px] hover:bg-white/10 cursor-pointer ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-600'
          }`}
          title="Klasör / Medya Seç"
        >
          ▷
        </button>
      </div>

      {/* Right Polished Chrome-Ringed Rotary Knob (Tune / Select) */}
      <div
        onMouseDown={handleRightKnobMouseDown}
        onWheel={handleRightKnobWheel}
        className="absolute z-20 rounded-full cursor-pointer flex items-center justify-center group"
        style={{
          left: '89.42%',
          top: '83.1%',
          width: '72px',
          height: '72px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
      >
        {/* Rotating Bright Polished Chrome Outer Bezel */}
        <div
          className="absolute inset-0 rounded-full p-[4px] shadow-[0_6px_14px_rgba(0,0,0,0.92),inset_0_1px_2px_rgba(255,255,255,0.85)]"
          style={{
            background:
              'conic-gradient(from 220deg, #f3f5f8, #707580, #d8dde6, #454952, #eceff5, #616670, #f3f5f8)',
            transform: `rotate(${rightKnobAngle}deg)`,
            transition: 'transform 0.12s ease-out',
          }}
        >
          <div className="w-full h-full rounded-full bg-[#15171b]" />
        </div>

        {/* Clean Matte-Black Concave Center Cap (matches OEM photo) */}
        <div className="relative z-10 w-[56px] h-[56px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#34373f_0%,#1b1d22_58%,#111216_100%)] border border-black/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] group-active:scale-[0.97] transition-transform" />
      </div>
    </div>
  );
};

export default VwPoloUnit;
