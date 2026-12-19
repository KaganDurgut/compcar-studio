/**
 * CompCar Studio - Ford 6000 CD (Focus Mk2 / Fiesta Mk6 / Mondeo Factory OEM — 780x400)
 * Photorealistic 3-Section 2-DIN Hardware Implementation:
 * - Matte dark slate-anthracite ABS 2-DIN faceplate split by two crisp vertical seams into
 *   Left Wing ([CD/AUX] & [BASS/TRE / FADE/BAL]), Wide Center Block, and Right Wing ([AM/FM / CLOCK] & [TA / Phone Mute]).
 * - Top-center wide brushed silver EJECT (⏏) button above horizontal CD slot, Ford oval emblem + "6000 CD" print.
 * - Iconic recessed green-backlit (#7DA838) monochrome LCD with sharp dark olive-black 7/14-segment characters,
 *   ghost segment traces, AF/CD micro-indicators, and live clock.
 * - Center large brushed-silver VOL ON/OFF rotary with glowing Ford green LED halo ring, flanked by
 *   stacked brushed-silver preset keys [1, 2, 3] (left) and [4, 5, 6] (right), plus bottom [◁] [MENU] [▷].
 */

import React, { useState, useEffect, useRef } from 'react';
import { Phone } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface Ford6000CdUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type FordBand = 'FM1' | 'FM2' | 'AM';

export const Ford6000CdUnit: React.FC<Ford6000CdUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeBand, setActiveBand] = useState<FordBand>('FM1');
  const [clockStr, setClockStr] = useState('22:34');
  const [showClock, setShowClock] = useState(true);
  const [taEnabled, setTaEnabled] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [menuNotice, setMenuNotice] = useState<string | null>(null);
  const preMuteVolRef = useRef<number>(0.35);
  const noticeTimerRef = useRef<number | null>(null);

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.volume > 0 && isMuted) setIsMuted(false);
    });
    return () => unsub();
  }, [isMuted]);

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

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const flashNotice = (msg: string) => {
    setMenuNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setMenuNotice(null), 1800);
  };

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

  const handlePhoneBtMode = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'bt') {
      audioEngine.selectStation(selectedStationIndex);
      flashNotice('FM RADIO');
    } else {
      audioEngine.enterBtMode();
      flashNotice('BT AUDIO');
    }
  };

  const handleToggleMute = () => {
    if (!isPowerOn) return;
    const cur = audioEngine.getState().volume;
    if (cur > 0) {
      preMuteVolRef.current = cur;
      setIsMuted(true);
      audioEngine.setVolume(0);
      flashNotice('PHONE MUTE');
    } else {
      setIsMuted(false);
      audioEngine.setVolume(preMuteVolRef.current || 0.35);
      flashNotice('AUDIO ON');
    }
    audioEngine.playDeckRotaryTick();
  };

  const handleEject = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'local') {
      audioEngine.selectStation(selectedStationIndex);
      flashNotice('CD EJECT');
    } else {
      onOpenLoader();
    }
  };

  const handleSelectBand = () => {
    if (!isPowerOn) return;
    const next: FordBand = activeBand === 'FM1' ? 'FM2' : activeBand === 'FM2' ? 'AM' : 'FM1';
    setActiveBand(next);
    audioEngine.selectStation(selectedStationIndex);
    audioEngine.playDeckRotaryTick();
  };

  const handleMenuPress = () => {
    if (!isPowerOn) return;
    const nextLoud = !audioState.loudness;
    audioEngine.setLoudness(nextLoud);
    audioEngine.playDeckRotaryTick();
    flashNotice(nextLoud ? 'LOUDNESS ON' : 'LOUDNESS OFF');
  };

  // Center Brushed Silver Rotary: Clean click toggles Power, drag / wheel adjusts Volume
  const handleRotaryMouseDown = (e: React.MouseEvent) => {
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
          flashNotice(`VOL ${Math.round(nextVol * 30)}`);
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

  const handleRotaryWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    const cur = audioEngine.getState().volume;
    const delta = e.deltaY < 0 ? 0.02 : -0.02;
    const nextVol = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (nextVol !== cur) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
      flashNotice(`VOL ${Math.round(nextVol * 30)}`);
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];
  const isFlacTrack =
    audioState.source === 'local' &&
    (audioState.trackTitle.toLowerCase().includes('.flac') ||
      audioState.album.toLowerCase().includes('flac'));

  const displayFreq =
    activeBand === 'AM'
      ? `${Math.round(parseFloat(currentStation?.frequency || '100') * 10)}`
      : currentStation?.frequency || '100.0';

  const formatTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(
      Math.floor(safe % 60)
    ).padStart(2, '0')}`;
  };

  // Brushed Silver Metallic Texture for EJECT, 1-6, ◁, MENU, ▷
  const silverKeyStyle: React.CSSProperties = {
    backgroundImage:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 1px, transparent 1px, transparent 2px), linear-gradient(180deg, #e7eaef 0%, #c8cdd5 48%, #aeb4bd 100%)',
  };

  const wingKeyClass = (active = false) =>
    `w-full flex-1 flex items-center justify-center text-[11px] font-sans font-semibold tracking-[0.04em] transition-all cursor-pointer active:brightness-90 ${
      !isPowerOn
        ? 'bg-gradient-to-b from-[#3f4145] to-[#2e3033] text-zinc-500'
        : active
        ? 'bg-gradient-to-b from-[#4f5257] to-[#36393d] text-[#d9f99d]'
        : 'bg-gradient-to-b from-[#4a4d52] via-[#3d4044] to-[#313337] hover:from-[#54585e] text-zinc-100'
    }`;

  return (
    <div className="w-[780px] min-w-[780px] max-w-[780px] h-[400px] relative select-none font-sans">
      {/* ===================================================================== */}
      {/* FORD 6000 CD 3-SECTION MATTE ANTHRACITE 2-DIN CHASSIS SVG             */}
      {/* ===================================================================== */}
      <svg
        viewBox="0 0 780 400"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_26px_55px_rgba(0,0,0,0.92)]"
        aria-hidden="true"
      >
        <defs>
          {/* Matte Dark Slate-Anthracite Ford OEM ABS */}
          <linearGradient id="fordBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#525458" />
            <stop offset="8%" stopColor="#45474b" />
            <stop offset="88%" stopColor="#3a3c40" />
            <stop offset="100%" stopColor="#2e3034" />
          </linearGradient>

          {/* Subtle Inner Panel Shade */}
          <linearGradient id="fordCenterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4c4e52" />
            <stop offset="50%" stopColor="#414347" />
            <stop offset="100%" stopColor="#35373b" />
          </linearGradient>

          {/* Fine Ford Matte ABS Micro-Grain */}
          <pattern id="fordGrain" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="rgba(255,255,255,0.025)" />
            <rect x="2" y="2" width="1" height="1" fill="rgba(0,0,0,0.08)" />
          </pattern>
        </defs>

        {/* Outer Protruding Rounded-Rect 2-DIN Frame */}
        <rect
          x="4"
          y="4"
          width="772"
          height="392"
          rx="6"
          fill="url(#fordBodyGrad)"
          stroke="#63666c"
          strokeWidth="1.4"
        />
        <rect x="4" y="4" width="772" height="392" rx="6" fill="url(#fordGrain)" />

        {/* Inner Main Bezel Border */}
        <rect
          x="14"
          y="16"
          width="752"
          height="360"
          rx="10"
          fill="url(#fordCenterGrad)"
          stroke="#1c1d20"
          strokeWidth="2.2"
        />

        {/* Two Crisp Vertical Seams Separating Left Wing | Center Block | Right Wing */}
        <line x1="145" y1="17" x2="145" y2="375" stroke="#18191c" strokeWidth="2.5" />
        <line x1="635" y1="17" x2="635" y2="375" stroke="#18191c" strokeWidth="2.5" />
        <line x1="147" y1="17" x2="147" y2="375" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <line x1="637" y1="17" x2="637" y2="375" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {/* Recessed CD Slot Trim Bezel */}
        <rect
          x="156"
          y="46"
          width="468"
          height="18"
          rx="3"
          fill="#2d2f33"
          stroke="#1b1c1f"
          strokeWidth="1.2"
        />

        {/* Deeply Recessed LCD Cavity Frame */}
        <rect
          x="156"
          y="96"
          width="468"
          height="58"
          rx="3"
          fill="#2b2d30"
          stroke="#191a1d"
          strokeWidth="1.6"
        />

        {/* Center Rotary Knob Recessed Circular Collar */}
        <circle
          cx="390"
          cy="224"
          r="60"
          fill="#1b1d20"
          stroke="#2c2e33"
          strokeWidth="2"
        />
      </svg>

      {/* ===================================================================== */}
      {/* TOP CENTER WIDE BRUSHED SILVER EJECT BUTTON (⏏)                       */}
      {/* ===================================================================== */}
      <button
        onClick={handleEject}
        className="absolute z-20 rounded-[2px] border-[1.5px] border-[#1d1f23] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_2px_4px_rgba(0,0,0,0.75)] flex items-center justify-center text-zinc-700 hover:brightness-105 cursor-pointer active:translate-y-[0.5px]"
        style={{
          ...silverKeyStyle,
          left: '40.6%',
          top: '4.4%',
          width: '18.8%',
          height: '5.8%',
        }}
        title="CD Çıkar / Yerel Dosya Yükle (EJECT)"
      >
        <span className="text-[12px] leading-none font-bold">&#x23CF;</span>
      </button>

      {/* ===================================================================== */}
      {/* HORIZONTAL CD SLOT + OVAL FORD LOGO & "6000 CD"                       */}
      {/* ===================================================================== */}
      <div
        onClick={() => isPowerOn && onOpenLoader()}
        className="absolute z-10 rounded-full bg-[#090a0c] border border-zinc-800 shadow-[inset_0_3px_6px_rgba(0,0,0,0.98)] cursor-pointer flex items-center justify-center group overflow-hidden"
        style={{ left: '22.8%', top: '12.6%', width: '54.4%', height: '2.6%' }}
        title="CD / USB / FLAC Dosyası Yükle"
      >
        <div className="w-[94%] h-[2px] bg-[#1b1d20] group-hover:bg-[#7DA838]/80 transition-colors" />
      </div>

      {/* Ford Oval Emblem + "6000 CD" Silkscreen */}
      <div
        className="absolute z-10 flex items-center gap-2 pointer-events-none"
        style={{ left: '22.4%', top: '17.2%' }}
      >
        <div className="px-2.5 py-[1px] rounded-full border border-zinc-200/85 bg-[#2d3035]/70 flex items-center justify-center shadow-inner">
          <span className="font-serif italic font-black text-[11px] tracking-tight text-zinc-100 leading-none">
            Ford
          </span>
        </div>
        <span className="text-[12px] font-sans font-bold tracking-[0.04em] text-zinc-100/95">
          6000 CD
        </span>
      </div>

      {/* ===================================================================== */}
      {/* ICONIC GREEN MONOCHROME LCD SCREEN (#7DA838)                          */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 rounded-[2px] border-[2.5px] border-[#1a1c1e] px-3.5 py-1 flex flex-col justify-between overflow-hidden transition-all duration-300"
        style={{
          left: '23.8%',
          top: '25.2%',
          width: '52.4%',
          height: '11.4%',
          background: isPowerOn
            ? 'linear-gradient(180deg, #86b33e 0%, #7DA838 52%, #6d942f 100%)'
            : 'linear-gradient(180deg, #2b3320 0%, #202718 100%)',
          boxShadow: isPowerOn
            ? 'inset 0 2px 10px rgba(20,35,6,0.52), 0 0 14px rgba(125,168,56,0.22)'
            : 'inset 0 2px 10px rgba(0,0,0,0.85)',
        }}
      >
        {/* Subtle LCD Pixel Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(rgba(18,28,8,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(18,28,8,0.28) 1px, transparent 1px)',
            backgroundSize: '2px 2px',
          }}
        />

        {/* Faint Unlit Ghost 7-Segment / Matrix Traces */}
        <div
          className={`absolute inset-0 pointer-events-none flex items-center justify-between px-3.5 font-mono text-[22px] tracking-[0.12em] select-none ${
            isPowerOn ? 'text-[#18240a]/[0.09]' : 'text-[#7DA838]/[0.05]'
          }`}
        >
          <span>888.8</span>
          <span>FM8--8</span>
          <span>88:88</span>
        </div>

        {isPowerOn ? (
          <div className="relative z-10 w-full h-full flex items-center justify-between gap-2 font-mono text-[#18240a]">
            {/* Left: Frequency / Track Title / Notice */}
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="text-[21px] font-bold tracking-[0.06em] leading-none">
                {menuNotice ? (
                  menuNotice
                ) : audioState.source === 'radio' ? (
                  <MarqueeText text={`${displayFreq}  ${currentStation?.name || ''}`} />
                ) : audioState.source === 'bt' ? (
                  <MarqueeText
                    text={
                      audioState.btConnected
                        ? `${audioState.trackTitle || 'BT STREAM'} - ${audioState.artist || 'BT'}`
                        : 'BT: SPOTIFY / YT'
                    }
                  />
                ) : audioState.source === 'local' ? (
                  <MarqueeText
                    text={`${audioState.trackTitle || 'TRACK 01'} - ${audioState.artist || 'CD'}`}
                  />
                ) : (
                  displayFreq
                )}
              </div>
            </div>

            {/* Middle-Right: FM1--6 / CD / FLAC + Bottom Micro-Icons (AF / CD / TA) */}
            <div className="flex flex-col items-center justify-between h-full shrink-0 px-1">
              <span className="text-[19px] font-bold tracking-[0.06em] leading-none mt-0.5">
                {isMuted
                  ? 'MUTE'
                  : audioState.source === 'bt'
                  ? audioState.btConnected
                    ? audioState.btProvider === 'spotify'
                      ? 'SPTFY'
                      : audioState.btProvider === 'ytmusic'
                      ? 'YTMUS'
                      : 'BT'
                    : 'BT--'
                  : audioState.source === 'local'
                  ? isFlacTrack
                    ? 'FLAC'
                    : 'CD 01'
                  : audioState.radioStatus === 'connecting'
                  ? 'WAIT..'
                  : audioState.radioStatus === 'error'
                  ? 'NO SIG'
                  : `${activeBand}--${selectedStationIndex + 1}`}
              </span>
              <div className="flex items-center gap-2 text-[8px] font-black tracking-wider leading-none opacity-85">
                <span>AF</span>
                <span className={audioState.source === 'local' ? 'opacity-100' : 'opacity-45'}>
                  CD
                </span>
                {taEnabled && <span>TA</span>}
              </div>
            </div>

            {/* Far-Right: Live Clock (22:34) or Elapsed Time or -: -- */}
            <div className="w-[66px] text-right text-[18px] font-bold tracking-[0.08em] leading-none shrink-0">
              {audioState.source === 'local'
                ? formatTime(audioState.currentTime)
                : showClock
                ? clockStr
                : '-:--'}
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex-1 flex items-center justify-end pr-1 font-mono text-[16px] tracking-[0.12em] text-[#4c5e35]/70">
            {clockStr}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* CENTER BRUSHED SILVER "VOL ON/OFF" ROTARY + GLOWING GREEN LED HALO    */}
      {/* ===================================================================== */}
      <div
        className="absolute z-10 text-[9.5px] font-sans font-semibold tracking-[0.04em] text-zinc-100/90 pointer-events-none"
        style={{ left: '54.4%', top: '38.6%' }}
      >
        VOL ON/OFF
      </div>

      <div
        onMouseDown={handleRotaryMouseDown}
        onWheel={handleRotaryWheel}
        className="absolute z-20 rounded-full cursor-ns-resize flex items-center justify-center group"
        style={{
          left: '50.0%',
          top: '56.0%',
          width: '110px',
          height: '110px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Tıkla: Güç (ON/OFF) | Sürükle / Tekerlek: Ses (VOL)"
      >
        {/* Glowing Ford Emerald-Green LED Halo Ring */}
        <div
          className="w-full h-full rounded-full p-[5px] flex items-center justify-center transition-all duration-300"
          style={{
            background: isPowerOn
              ? 'radial-gradient(circle, #22c55e 64%, #15803d 92%, #052e16 100%)'
              : '#25272b',
            boxShadow: isPowerOn
              ? '0 0 18px rgba(34,197,94,0.75), inset 0 0 8px rgba(134,239,172,0.85)'
              : 'none',
          }}
        >
          {/* Rotating Brushed Silver Metallic Outer Skirt */}
          <div
            className="w-full h-full rounded-full p-[6px] border border-zinc-500/80 shadow-[0_8px_18px_rgba(0,0,0,0.85)] flex items-center justify-center"
            style={{
              background:
                'conic-gradient(from 30deg, #eef1f5, #989fa9, #e1e5ec, #7b828d, #f2f5f9, #8d949e, #eef1f5)',
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: 'transform 0.05s ease-out',
            }}
          >
            {/* Inner Concave Satin-Silver Dish */}
            <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#f4f6f9_0%,#cfd4dc_42%,#9aa1ac_82%,#7e848f_100%)] border border-zinc-400/70 shadow-[inset_0_4px_12px_rgba(0,0,0,0.42)] group-active:scale-[0.98] transition-transform" />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* LEFT & RIGHT STACKED BRUSHED SILVER PRESET KEYS: [1,2,3] & [4,5,6]    */}
      {/* ===================================================================== */}
      {[
        { num: 1, idx: 0, left: '19.8%', top: '42.8%' },
        { num: 2, idx: 1, left: '19.8%', top: '58.4%' },
        { num: 3, idx: 2, left: '19.8%', top: '74.0%' },
        { num: 4, idx: 3, left: '69.0%', top: '42.8%' },
        { num: 5, idx: 4, left: '69.0%', top: '58.4%' },
        { num: 6, idx: 5, left: '69.0%', top: '74.0%' },
      ].map((btn) => {
        const isActive =
          isPowerOn && audioState.source === 'radio' && selectedStationIndex === btn.idx;
        return (
          <button
            key={btn.num}
            onClick={() => {
              if (!isPowerOn) return;
              if (RADIO_STATIONS[btn.idx]) audioEngine.selectStation(btn.idx);
            }}
            className={`absolute z-20 rounded-[3px] border-[1.5px] border-[#1d1f23] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_2px_5px_rgba(0,0,0,0.75)] flex items-center justify-center text-[15px] font-sans font-bold cursor-pointer hover:brightness-105 active:translate-y-[0.5px] transition-all ${
              isActive
                ? 'text-[#15803d] ring-1 ring-[#22c55e]/80'
                : 'text-zinc-700'
            }`}
            style={{
              ...silverKeyStyle,
              left: btn.left,
              top: btn.top,
              width: '11.2%',
              height: '9.4%',
            }}
            title={RADIO_STATIONS[btn.idx]?.name}
          >
            {btn.num}
          </button>
        );
      })}

      {/* ===================================================================== */}
      {/* BOTTOM CENTER ROW: ROUND SILVER [◁] + [MENU] + ROUND SILVER [▷]       */}
      {/* ===================================================================== */}
      <button
        onClick={handlePrev}
        className="absolute z-20 rounded-full border-[1.5px] border-[#1d1f23] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_2px_5px_rgba(0,0,0,0.8)] flex items-center justify-center text-[#166534] text-[15px] font-bold hover:brightness-105 cursor-pointer active:scale-95 transition-all"
        style={{
          ...silverKeyStyle,
          left: '35.8%',
          top: '80.1%',
          width: '38px',
          height: '38px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Önceki İstasyon / Parça"
      >
        ◁
      </button>

      <button
        onClick={handleMenuPress}
        className="absolute z-20 rounded-[4px] border-[1.5px] border-[#1d1f23] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_2px_5px_rgba(0,0,0,0.8)] flex items-center justify-center text-[#166534] text-[13px] font-sans font-bold tracking-[0.06em] hover:brightness-105 cursor-pointer active:translate-y-[0.5px] transition-all"
        style={{
          ...silverKeyStyle,
          left: '40.6%',
          top: '76.5%',
          width: '18.8%',
          height: '7.2%',
        }}
        title="MENU (Loudness Aç / Kapat)"
      >
        MENU
      </button>

      <button
        onClick={handleNext}
        className="absolute z-20 rounded-full border-[1.5px] border-[#1d1f23] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_2px_5px_rgba(0,0,0,0.8)] flex items-center justify-center text-[#166534] text-[15px] font-bold hover:brightness-105 cursor-pointer active:scale-95 transition-all"
        style={{
          ...silverKeyStyle,
          left: '64.2%',
          top: '80.1%',
          width: '38px',
          height: '38px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sonraki İstasyon / Parça"
      >
        ▷
      </button>

      {/* ===================================================================== */}
      {/* LEFT WING DARK-GREY KEYS: TOP [CD / AUX] & BOTTOM [BASS/TRE / FADE]   */}
      {/* ===================================================================== */}
      <div
        className="absolute z-20 flex flex-col bg-[#16171a] p-[2px] gap-[4px] rounded-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
        style={{ left: '2.2%', top: '4.5%', width: '16.0%', height: '21.6%' }}
      >
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenLoader();
          }}
          className={`${wingKeyClass(audioState.source === 'local')} rounded-t-[3px]`}
          title="CD / FLAC Dosya Yükle & Oynat"
        >
          CD
        </button>
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenLoader();
          }}
          className={`${wingKeyClass(false)} rounded-b-[3px]`}
          title="AUX / Yerel Medya Yükleyici"
        >
          AUX
        </button>
      </div>

      <div
        className="absolute z-20 flex flex-col bg-[#16171a] p-[2px] gap-[4px] rounded-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
        style={{ left: '2.2%', top: '71.6%', width: '16.0%', height: '21.6%' }}
      >
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenEqualizer();
          }}
          className={`${wingKeyClass(false)} rounded-t-[3px]`}
          title="BASS / TREBLE (7-Bant DSP Ekolayzer)"
        >
          BASS/TRE
        </button>
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenEqualizer();
          }}
          className={`${wingKeyClass(false)} rounded-b-[3px]`}
          title="FADE / BALANCE (Ses Ayarları)"
        >
          FADE/BAL
        </button>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT WING DARK-GREY KEYS: TOP [AM/FM / CLOCK] & BOTTOM [TA / PHONE]  */}
      {/* ===================================================================== */}
      <div
        className="absolute z-20 flex flex-col bg-[#16171a] p-[2px] gap-[4px] rounded-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
        style={{ left: '81.8%', top: '4.5%', width: '16.0%', height: '21.6%' }}
      >
        <button
          onClick={handleSelectBand}
          className={`${wingKeyClass(audioState.source === 'radio')} rounded-t-[3px]`}
          title="AM / FM1 / FM2 Bant Seçimi"
        >
          AM/FM
        </button>
        <button
          onClick={() => {
            if (!isPowerOn) return;
            setShowClock((v) => !v);
            audioEngine.playDeckRotaryTick();
          }}
          className={`${wingKeyClass(showClock)} rounded-b-[3px]`}
          title="Saat Göster / Gizle (CLOCK)"
        >
          CLOCK
        </button>
      </div>

      <div
        className="absolute z-20 flex flex-col bg-[#16171a] p-[2px] gap-[4px] rounded-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
        style={{ left: '81.8%', top: '71.6%', width: '16.0%', height: '21.6%' }}
      >
        <button
          onClick={() => {
            if (!isPowerOn) return;
            setTaEnabled((v) => !v);
            audioEngine.playDeckRotaryTick();
            flashNotice(!taEnabled ? 'TA ON' : 'TA OFF');
          }}
          className={`${wingKeyClass(taEnabled)} rounded-t-[3px]`}
          title="Traffic Announcement (TA)"
        >
          TA
        </button>
        <button
          onClick={handlePhoneBtMode}
          className={`${wingKeyClass(audioState.source === 'bt')} rounded-b-[3px]`}
          title="Bluetooth Audio (Spotify / YouTube Music)"
        >
          <Phone className="w-4 h-4 -rotate-12 fill-current" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
};

export default Ford6000CdUnit;
