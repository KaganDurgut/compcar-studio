/**
 * CompCar Studio - Mercedes-Benz Audio 10 (Becker BE 3100 Factory OEM — 800x240)
 * Photorealistic Factory 1-DIN Hardware Redesign:
 * - Authentic 3-column matte-black Becker architecture: Left curved petal wing + Center cassette/LCD bay + Right curved petal wing (SVG viewBox 0 0 800 240).
 * - Center upper cassette door with 3-pointed Mercedes-Benz star logo, serif "Mercedes-Benz audio 10", Dolby B NR badge,
 *   left mechanical eject plunger button, and dual warm amber upper flap LED glows.
 * - Center lower warm yellow-amber (#FFB000) backlit recessed LCD with crisp black 7/14-segment characters,
 *   inverted TP badge, faint unlit ghost segments, and left ambient sensor dot.
 * - Left curved wing: [SC | △ | AS], amber-dot Volume/Power rotary + [|< | >|], [♪P | ▽ | Mute].
 * - Right curved wing: [1·2 | CC | ↩], amber-dot Tune/Browse rotary + [CD | AM], [RDS | FM | PTY].
 */

import React, { useState, useEffect, useRef } from 'react';
import { VolumeX } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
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
  const [rdsEnabled, setRdsEnabled] = useState(true);
  const [tpEnabled, setTpEnabled] = useState(true);
  const [rightKnobAngle, setRightKnobAngle] = useState(40);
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
    setRightKnobAngle((a) => a + 28);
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
    setRightKnobAngle((a) => a - 28);
    if (audioState.source === 'bt') {
      mediaBridge.prev();
    } else if (audioState.source === 'local') {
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

  const handleEject = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'local') {
      audioEngine.selectStation(selectedStationIndex);
    } else {
      onOpenLoader();
    }
  };

  // Left Rotary: ON / VOL (Click = Power, Drag/Wheel = Volume)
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

  // Right Rotary: TUNE / SEEK (Drag/Wheel = Prev/Next, Click = Play/Pause)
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
  const isFlacTrack =
    audioState.source === 'local' &&
    (audioState.trackTitle.toLowerCase().includes('.flac') ||
      audioState.album.toLowerCase().includes('flac'));

  const displayFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)} KHZ`
      : `${currentStation?.frequency || '100.0'} MHZ`;

  const trackNumStr = (currentTrackIndex + 1).toString().padStart(2, '0');
  const totalCountStr = totalTracks > 0 ? totalTracks.toString().padStart(2, '0') : '01';

  const formatTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(
      Math.floor(safe % 60)
    ).padStart(2, '0')}`;
  };

  const amberKeyText = (highlighted = false) =>
    !isPowerOn
      ? 'text-zinc-600/70'
      : highlighted
      ? 'text-[#ffbe73] drop-shadow-[0_0_6px_rgba(255,155,40,0.9)]'
      : 'text-[#ff9c59] hover:text-[#ffbe73] drop-shadow-[0_0_4px_rgba(255,130,40,0.65)]';

  return (
    <div className="w-[800px] min-w-[800px] max-w-[800px] h-[240px] relative select-none font-sans">
      {/* ===================================================================== */}
      {/* MERCEDES-BENZ AUDIO 10 3-COLUMN CURVED-WING BECKER 1-DIN SVG          */}
      {/* ===================================================================== */}
      <svg
        viewBox="0 0 800 240"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_24px_48px_rgba(0,0,0,0.92)]"
        aria-hidden="true"
      >
        <defs>
          {/* Matte Black Becker OEM Plastic */}
          <linearGradient id="mbBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#26282c" />
            <stop offset="12%" stopColor="#1b1c20" />
            <stop offset="85%" stopColor="#141518" />
            <stop offset="100%" stopColor="#0d0e10" />
          </linearGradient>

          {/* Subtle Raised Wing Key Gradient */}
          <linearGradient id="mbWingGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#232529" />
            <stop offset="48%" stopColor="#191b1f" />
            <stop offset="100%" stopColor="#121316" />
          </linearGradient>

          {/* Cassette Bay Inset */}
          <linearGradient id="mbCassetteBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0f1013" />
            <stop offset="50%" stopColor="#191b1f" />
            <stop offset="100%" stopColor="#111215" />
          </linearGradient>

          {/* Fine Becker Matte Texture */}
          <pattern id="mbGrain" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="rgba(255,255,255,0.022)" />
            <rect x="2" y="2" width="1" height="1" fill="rgba(0,0,0,0.09)" />
          </pattern>
        </defs>

        {/* Outer 1-DIN Faceplate Shell */}
        <path
          d="M 14,6 L 786,6 C 793,6 796,10 795,18 L 785,222 C 784,230 779,234 771,234 L 29,234 C 21,234 16,230 15,222 L 5,18 C 4,10 7,6 14,6 Z"
          fill="url(#mbBodyGrad)"
          stroke="#32343a"
          strokeWidth="1.4"
        />
        <path
          d="M 14,6 L 786,6 C 793,6 796,10 795,18 L 785,222 C 784,230 779,234 771,234 L 29,234 C 21,234 16,230 15,222 L 5,18 C 4,10 7,6 14,6 Z"
          fill="url(#mbGrain)"
        />

        {/* Top Specular Edge */}
        <line x1="16" y1="8" x2="784" y2="8" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

        {/* 3-Column Vertical Deep Seams (Left Wing | Center Bay | Right Wing) */}
        <line x1="214" y1="7" x2="220" y2="233" stroke="#050608" strokeWidth="3.5" />
        <line x1="586" y1="7" x2="580" y2="233" stroke="#050608" strokeWidth="3.5" />

        {/* Horizontal Divider in Center Column (Cassette Bay vs LCD Bay) */}
        <line x1="217" y1="112" x2="583" y2="112" stroke="#050608" strokeWidth="3" />

        {/* ================================================================ */}
        {/* LEFT CURVED WING: RADIAL PETAL SEAMS AROUND ROTARY (cx=110,124)  */}
        {/* ================================================================ */}
        <g stroke="#060709" strokeWidth="2.8" fill="none">
          {/* Top-left curved seam separating SC and △ */}
          <path d="M 86,8 C 85,54 74,78 46,96 L 10,96" />
          {/* Top-right curved seam separating △ and AS */}
          <path d="M 134,8 C 135,54 148,78 176,96 L 216,96" />
          {/* Bottom-left curved seam separating ♪P and ▽ */}
          <path d="M 16,152 L 46,152 C 74,170 86,192 92,233" />
          {/* Bottom-right curved seam separating ▽ and Mute */}
          <path d="M 218,152 L 176,152 C 148,170 136,192 132,233" />
        </g>

        {/* Left Rotary Circular Well */}
        <circle
          cx="110"
          cy="124"
          r="46"
          fill="#090a0c"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />

        {/* ================================================================ */}
        {/* RIGHT CURVED WING: RADIAL PETAL SEAMS AROUND ROTARY (cx=690,124) */}
        {/* ================================================================ */}
        <g stroke="#060709" strokeWidth="2.8" fill="none">
          {/* Top-left curved seam separating 1·2 and CC */}
          <path d="M 666,8 C 665,54 652,78 624,96 L 584,96" />
          {/* Top-right curved seam separating CC and ↩ */}
          <path d="M 714,8 C 715,54 726,78 754,96 L 790,96" />
          {/* Bottom-left curved seam separating RDS and FM */}
          <path d="M 582,152 L 624,152 C 652,170 664,192 668,233" />
          {/* Bottom-right curved seam separating FM and PTY */}
          <path d="M 784,152 L 754,152 C 726,170 714,192 708,233" />
        </g>

        {/* Right Rotary Circular Well */}
        <circle
          cx="690"
          cy="124"
          r="46"
          fill="#090a0c"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />

        {/* Center Cassette Bay Recessed Frame */}
        <rect
          x="228"
          y="22"
          width="344"
          height="80"
          rx="4"
          fill="url(#mbCassetteBg)"
          stroke="#07080a"
          strokeWidth="2.5"
        />
        {/* Inner Cassette Flap Opening */}
        <rect
          x="266"
          y="34"
          width="274"
          height="56"
          rx="3"
          fill="#16181c"
          stroke="#090a0c"
          strokeWidth="2"
        />

        {/* Ambient Sensor Pinhole Left of LCD (visible in OEM photo) */}
        <circle cx="250" cy="171" r="4" fill="#3a322d" stroke="#0c0d0f" strokeWidth="1.2" />
      </svg>

      {/* ===================================================================== */}
      {/* CENTER UPPER: CASSETTE DOOR ("Mercedes-Benz audio 10") + EJECT BUTTON */}
      {/* ===================================================================== */}

      {/* Mechanical Round Eject Plunger Button (bottom-left of cassette bay) */}
      <button
        onClick={handleEject}
        className="absolute z-20 rounded-full bg-[radial-gradient(circle_at_35%_30%,#2d3036_0%,#141619_65%,#0a0b0d_100%)] border border-black shadow-[0_2px_5px_rgba(0,0,0,0.9),inset_0_1px_1px_rgba(255,255,255,0.16)] cursor-pointer active:scale-95 transition-transform"
        style={{ left: '29.2%', top: '31.5%', width: '24px', height: '24px' }}
        title="Kaset / CD Çıkar veya Dosya Yükle"
      />

      {/* Cassette Flap with Mercedes-Benz Star, Serif Branding & Dual Amber Top LEDs */}
      <div
        onClick={() => isPowerOn && onOpenLoader()}
        className="absolute z-10 cursor-pointer flex flex-col justify-between px-3 py-1.5 group"
        style={{ left: '33.3%', top: '14.5%', width: '34.2%', height: '23.0%' }}
        title="Medya / FLAC Dosyası Yükle"
      >
        {/* Subtle Warm Amber Dual Top Slit Glow Inside Cassette Slot */}
        <div className="flex items-center justify-center gap-12 -mt-2">
          <span
            className={`w-9 h-[2.5px] rounded-full transition-opacity ${
              isPowerOn
                ? 'bg-[#ff7315] opacity-80 shadow-[0_0_8px_#ff6600]'
                : 'opacity-0'
            }`}
          />
          <span
            className={`w-9 h-[2.5px] rounded-full transition-opacity ${
              isPowerOn
                ? 'bg-[#ff7315] opacity-80 shadow-[0_0_8px_#ff6600]'
                : 'opacity-0'
            }`}
          />
        </div>

        {/* Dolby B NR Micro Badge Top-Right */}
        <div className="flex justify-end -mt-0.5">
          <span className="text-[6.5px] font-mono tracking-wider text-zinc-300/80 border border-zinc-400/50 px-1 py-[0.5px] leading-none">
            &#x25E8;&#x25E7; DOLBY B NR
          </span>
        </div>

        {/* Iconic 3-Pointed Star + "Mercedes-Benz" Serif Logo */}
        <div className="flex items-center justify-center gap-2.5 -mt-1">
          <svg
            viewBox="0 0 32 32"
            className="w-[26px] h-[26px] text-zinc-200/90 shrink-0"
            aria-hidden="true"
          >
            <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M 16,3 L 18.2,14.8 L 28,22.5 L 16,17.8 L 4,22.5 L 13.8,14.8 Z"
              fill="currentColor"
            />
          </svg>
          <span className="font-serif text-[17px] tracking-[0.02em] text-zinc-100/95 leading-none">
            Mercedes-Benz
          </span>
        </div>

        {/* Italic "audio 10" Signature Bottom-Right */}
        <div className="flex justify-end pr-2 -mb-0.5">
          <span className="font-serif italic text-[12px] text-zinc-300/90 tracking-wide leading-none">
            audio 10
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* CENTER LOWER: WARM YELLOW-AMBER (#FFB000) 7/14-SEGMENT LCD            */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 rounded-[7px] border-[3px] border-[#0a0b0d] px-3 py-1.5 flex flex-col justify-between overflow-hidden transition-all duration-300"
        style={{
          left: '34.5%',
          top: '51.5%',
          width: '29.8%',
          height: '36.2%',
          background: isPowerOn
            ? 'linear-gradient(180deg, #ffba1a 0%, #ffb000 52%, #f09c00 100%)'
            : 'linear-gradient(180deg, #211808 0%, #161005 100%)',
          boxShadow: isPowerOn
            ? 'inset 0 2px 10px rgba(90,45,0,0.45), 0 0 18px rgba(255,176,0,0.22)'
            : 'inset 0 2px 10px rgba(0,0,0,0.9)',
        }}
      >
        {/* Faint Unlit Ghost 14-Segment Traces */}
        <div
          className={`absolute inset-0 pointer-events-none flex flex-col justify-between px-3 py-1.5 font-mono select-none ${
            isPowerOn ? 'text-[#1c1000]/[0.07]' : 'text-[#ffb000]/[0.04]'
          }`}
        >
          <div className="flex justify-between text-[13px] tracking-widest">
            <span>FM8</span>
            <span>ST</span>
            <span>TP</span>
          </div>
          <div className="text-[24px] tracking-[0.18em] leading-none">88888888</div>
        </div>

        {isPowerOn ? (
          <>
            {/* LCD Top Status Row: FM1 | ST | [TP] */}
            <div className="relative z-10 flex items-center justify-between font-mono text-[#160c00] leading-none">
              <span className="text-[13px] font-black tracking-[0.12em]">
                {audioState.source === 'local'
                  ? isFlacTrack
                    ? 'FLAC'
                    : 'CD'
                  : audioState.source === 'bt'
                  ? 'BT'
                  : activeBand}
              </span>

              <div className="flex items-center gap-2 text-[10px] font-black tracking-wider">
                {isMuted ? (
                  <span className="px-1 bg-[#160c00] text-[#FFB000]">MUTE</span>
                ) : (
                  <>
                    <span>
                      {audioState.source === 'radio'
                        ? audioState.radioStatus === 'connecting'
                          ? 'WAIT'
                          : audioState.radioStatus === 'error'
                          ? 'ERR'
                          : audioState.isPlaying
                          ? 'LIVE'
                          : 'ST'
                        : audioState.isPlaying
                        ? 'ST'
                        : 'PAU'}
                    </span>
                    <span className="opacity-75">V{Math.round(audioState.volume * 32)}</span>
                  </>
                )}
              </div>

              <span
                className={`px-1.5 py-[1px] text-[11px] font-black tracking-wider leading-none rounded-[1px] ${
                  tpEnabled ? 'bg-[#160c00] text-[#FFB000]' : 'opacity-20 text-[#160c00]'
                }`}
              >
                TP
              </span>
            </div>

            {/* LCD Main Large Black 7/14-Segment Character Line */}
            <div className="relative z-10 flex items-baseline justify-between gap-2 font-mono text-[#140a00] leading-none pb-0.5">
              {audioState.source === 'radio' ? (
                <div className="w-full text-[23px] font-black tracking-[0.12em] uppercase">
                  <MarqueeText
                    text={rdsEnabled ? currentStation?.name || 'WDR 5' : displayFreq}
                  />
                </div>
              ) : audioState.source === 'bt' ? (
                <div className="w-full flex items-baseline justify-between gap-1.5">
                  <div className="flex-1 text-[17px] font-black tracking-[0.06em] uppercase min-w-0">
                    <MarqueeText
                      text={
                        audioState.btConnected
                          ? `${audioState.trackTitle || 'BT STREAM'} - ${audioState.artist || ''}`
                          : 'BT SPOTIFY / YT'
                      }
                    />
                  </div>
                  <span className="text-[11px] font-black shrink-0">
                    {audioState.btConnected ? formatTime(audioState.currentTime) : 'AUX'}
                  </span>
                </div>
              ) : audioState.source === 'local' ? (
                <div className="w-full flex items-baseline justify-between gap-1.5">
                  <div className="flex-1 text-[18px] font-black tracking-[0.08em] uppercase min-w-0">
                    <MarqueeText
                      text={`TR${trackNumStr} ${audioState.trackTitle || 'TRACK'}`}
                    />
                  </div>
                  <span className="text-[12px] font-black shrink-0">
                    {formatTime(audioState.currentTime)}
                  </span>
                </div>
              ) : (
                <div className="w-full text-[20px] font-black tracking-[0.14em] uppercase">
                  NO TAPE {totalCountStr !== '01' ? `(${totalCountStr})` : ''}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="relative z-10 flex-1 flex items-center justify-center font-mono text-[11px] tracking-[0.22em] text-[#593c0a]/60">
            AUDIO 10 OFF
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* LEFT CURVED WING BUTTONS + AMBER-DOT VOLUME/POWER ROTARY              */}
      {/* ===================================================================== */}

      {/* Top-Left: SC */}
      <button
        onClick={handleNext}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '1.8%', top: '10%', width: '7.5%', height: '24%' }}
        title="İstasyon Tara (SC)"
      >
        SC
      </button>

      {/* Top-Center: △ */}
      <button
        onClick={handleNext}
        className={`absolute z-10 flex items-center justify-center text-[14px] font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '10.4%', top: '7%', width: '6.8%', height: '22%' }}
        title="Sonraki İstasyon / Parça (△)"
      >
        △
      </button>

      {/* Top-Right: AS */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          audioEngine.selectStation(selectedStationIndex);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '18.2%', top: '10%', width: '7.5%', height: '24%' }}
        title="Auto-Store / İstasyon Yenile (AS)"
      >
        AS
      </button>

      {/* Middle-Left: |< */}
      <button
        onClick={handlePrev}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-mono font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '2.2%', top: '42%', width: '5.6%', height: '20%' }}
        title="Önceki Parça / İstasyon (|<)"
      >
        |◁
      </button>

      {/* Middle-Right: >| */}
      <button
        onClick={handleNext}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-mono font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '19.8%', top: '42%', width: '5.6%', height: '20%' }}
        title="Sonraki Parça / İstasyon (>|)"
      >
        ▷|
      </button>

      {/* Bottom-Left: ♪ (Tone / Equalizer) */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          audioEngine.playDeckRotaryTick();
          onOpenEqualizer();
        }}
        className={`absolute z-10 flex items-center justify-center text-[13px] font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '3.0%', top: '68%', width: '7.5%', height: '24%' }}
        title="TONE / DSP Ekolayzer (♪)"
      >
        ♪P
      </button>

      {/* Bottom-Center: ▽ */}
      <button
        onClick={handlePrev}
        className={`absolute z-10 flex items-center justify-center text-[14px] font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '11.0%', top: '72%', width: '6.6%', height: '22%' }}
        title="Önceki İstasyon / Parça (▽)"
      >
        ▽
      </button>

      {/* Bottom-Right: Mute */}
      <button
        onClick={handleToggleMute}
        className={`absolute z-10 flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          isMuted
        )}`}
        style={{ left: '18.6%', top: '68%', width: '7.5%', height: '24%' }}
        title="Sustur (MUTE)"
      >
        <VolumeX className="w-4 h-4" strokeWidth={2.2} />
      </button>

      {/* Left Rotary Knob (ON / VOL) with Signature Glowing Amber Dot */}
      <div
        onMouseDown={handleLeftKnobMouseDown}
        onWheel={handleVolumeWheel}
        className="absolute z-20 rounded-full cursor-ns-resize flex items-center justify-center group"
        style={{
          left: '13.75%',
          top: '51.6%',
          width: '74px',
          height: '74px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Tıkla: Güç (ON/OFF) | Sürükle / Tekerlek: Ses (VOL)"
      >
        <div
          className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_28%,#2f3238_0%,#191b1f_58%,#0d0e11_100%)] border-2 border-[#08090b] shadow-[0_8px_16px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,255,255,0.12)] relative group-active:scale-[0.97] transition-transform"
          style={{
            transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
            transition: 'transform 0.05s ease-out',
          }}
        >
          {/* Glowing Amber Position Dot (matches OEM photo) */}
          <div
            className={`absolute top-[22%] left-1/2 -translate-x-1/2 w-[9px] h-[9px] rounded-full transition-all ${
              isPowerOn
                ? 'bg-[#ff8a1f] shadow-[0_0_8px_#ff7b00,inset_0_1px_2px_#ffe0b2]'
                : 'bg-[#2a231c]'
            }`}
          />
        </div>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT CURVED WING BUTTONS + AMBER-DOT TUNE/BROWSE ROTARY              */}
      {/* ===================================================================== */}

      {/* Top-Left: 1·2 (FM1 / FM2) */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          const nextBand: BeckerBand = activeBand === 'FM1' ? 'FM2' : 'FM1';
          setActiveBand(nextBand);
          audioEngine.selectStation(nextBand === 'FM2' ? 2 : 0);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          activeBand === 'FM2'
        )}`}
        style={{ left: '74.3%', top: '10%', width: '7.5%', height: '24%' }}
        title="FM1 / FM2 Bant Geçişi (1·2)"
      >
        1&middot;2
      </button>

      {/* Top-Center: CC (Cassette / Local USB-FLAC Loader) */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          audioEngine.playDeckRotaryTick();
          onOpenLoader();
        }}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          audioState.source === 'local'
        )}`}
        style={{ left: '82.6%', top: '7%', width: '6.8%', height: '22%' }}
        title="Kaset / Yerel Dosya Yükle (CC)"
      >
        CC
      </button>

      {/* Top-Right: ↩ (Reverse / Eject) */}
      <button
        onClick={handleEject}
        className={`absolute z-10 flex items-center justify-center text-[14px] font-bold cursor-pointer active:scale-95 transition-transform ${amberKeyText()}`}
        style={{ left: '90.6%', top: '10%', width: '7.5%', height: '24%' }}
        title="Kaset Çevir / Kaynak Değiştir (↩)"
      >
        ↩
      </button>

      {/* Middle-Left: CD / BT AUDIO */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          audioEngine.playDeckRotaryTick();
          if (audioState.source === 'bt') {
            audioEngine.selectStation(selectedStationIndex);
          } else {
            audioEngine.enterBtMode();
          }
        }}
        className={`absolute z-10 flex items-center justify-center text-[11.5px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          audioState.source === 'local' || audioState.source === 'bt'
        )}`}
        style={{ left: '74.2%', top: '42%', width: '5.8%', height: '20%' }}
        title="BT AUDIO (Spotify / YouTube Music) / Radyo Geçişi"
      >
        CD
      </button>

      {/* Middle-Right: AM */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          setActiveBand('AM');
          audioEngine.selectStation(selectedStationIndex);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[11.5px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          activeBand === 'AM' && audioState.source === 'radio'
        )}`}
        style={{ left: '92.0%', top: '42%', width: '5.8%', height: '20%' }}
        title="AM Radyo Bandı"
      >
        AM
      </button>

      {/* Bottom-Left: RDS */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          setRdsEnabled((v) => !v);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[11px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          rdsEnabled
        )}`}
        style={{ left: '73.8%', top: '68%', width: '7.5%', height: '24%' }}
        title="RDS İstasyon Adı / Frekans"
      >
        RDS
      </button>

      {/* Bottom-Center: FM */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          setActiveBand((b) => (b === 'AM' ? 'FM1' : b));
          audioEngine.selectStation(selectedStationIndex);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[12px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          activeBand !== 'AM' && audioState.source === 'radio'
        )}`}
        style={{ left: '82.2%', top: '72%', width: '6.8%', height: '22%' }}
        title="FM Radyo Bandı"
      >
        FM
      </button>

      {/* Bottom-Right: PTY */}
      <button
        onClick={() => {
          if (!isPowerOn) return;
          setTpEnabled((v) => !v);
          audioEngine.playDeckRotaryTick();
        }}
        className={`absolute z-10 flex items-center justify-center text-[11px] font-sans font-bold tracking-wider cursor-pointer active:scale-95 transition-transform ${amberKeyText(
          tpEnabled
        )}`}
        style={{ left: '89.8%', top: '68%', width: '7.5%', height: '24%' }}
        title="Program Türü / TP (PTY)"
      >
        PTY
      </button>

      {/* Right Rotary Knob (TUNE / SEEK / PLAY) with Signature Glowing Amber Dot */}
      <div
        onMouseDown={handleRightKnobMouseDown}
        onWheel={handleRightKnobWheel}
        className="absolute z-20 rounded-full cursor-pointer flex items-center justify-center group"
        style={{
          left: '86.25%',
          top: '51.6%',
          width: '74px',
          height: '74px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
      >
        <div
          className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_28%,#2f3238_0%,#191b1f_58%,#0d0e11_100%)] border-2 border-[#08090b] shadow-[0_8px_16px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,255,255,0.12)] relative group-active:scale-[0.97] transition-transform"
          style={{
            transform: `rotate(${rightKnobAngle}deg)`,
            transition: 'transform 0.12s ease-out',
          }}
        >
          {/* Glowing Yellow-Amber Position Dot (matches OEM photo) */}
          <div
            className={`absolute bottom-[22%] left-1/2 -translate-x-1/2 w-[9px] h-[9px] rounded-full transition-all ${
              isPowerOn
                ? 'bg-[#ffbe3b] shadow-[0_0_8px_#ffaa00,inset_0_1px_2px_#fff3c4]'
                : 'bg-[#2a231c]'
            }`}
          />
        </div>
      </div>
    </div>
  );
};

export default MercedesAudio10Unit;
