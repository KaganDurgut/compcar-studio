/**
 * CompCar Studio - Renault Clio 3 (Update List OEM — Split 2-Piece Architecture)
 * 1. Top Cockpit Info Display (Affichage Déporté) — Preserved intact.
 * 2. Bottom 1-DIN Update List Head Unit (780x226, SVG viewBox 0 0 780 226):
 *    - Matte dark slate-anthracite Renault faceplate with 4 outer corner DIN release pinholes.
 *    - Top-left red-lit round Power (⏻) dome button above the Left 4-way circular D-pad (+, -, |◄◄, ►►|).
 *    - Center horizontal CD slot, round EJECT (⏏) button, and 3 iconic diagonal pill-shaped dual preset pods
 *      ([1/4], [2/5], [3/6]) with authentic silkscreen labels (▾ MP3, ▴ MP3, DISPLAY MP3, RANDOM).
 *    - Right EXPERT label/trigger and Right 4-way circular D-pad (SRC, MODE, ♫, i) above underlined UPDATE LIST print.
 */

import React, { useState, useEffect } from 'react';
import { Power, Music } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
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
  const isBtActive = audioState.source === 'bt';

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

  const handleCycleSource = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (audioState.source === 'radio') {
      audioEngine.enterBtMode();
    } else if (audioState.source === 'bt') {
      audioEngine.selectStation(selectedStationIndex);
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
    const nextVol = Math.max(0, Math.min(1, Math.round((cur + delta) * 100) / 100));
    if (nextVol !== cur) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const handleVolumeWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    handleStepVolume(e.deltaY < 0 ? 0.02 : -0.02);
  };

  const handleSelectPreset = (idx: number) => {
    if (!isPowerOn) return;
    if (RADIO_STATIONS[idx]) {
      audioEngine.selectStation(idx);
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];

  const diagonalPods: Array<{
    topNum: number;
    topIdx: number;
    bottomNum: number;
    bottomIdx: number;
    leftPct: string;
  }> = [
    { topNum: 1, topIdx: 0, bottomNum: 4, bottomIdx: 3, leftPct: '42.6%' },
    { topNum: 2, topIdx: 1, bottomNum: 5, bottomIdx: 4, leftPct: '53.4%' },
    { topNum: 3, topIdx: 2, bottomNum: 6, bottomIdx: 5, leftPct: '64.2%' },
  ];

  return (
    <div className="w-[780px] flex flex-col items-center gap-5 select-none font-sans">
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
                    <MarqueeText
                      text={`${currentStation?.name || 'POWER FM'}  ${currentStation?.frequency}`}
                    />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-[#ff944d] tracking-wider mt-1">
                    <MarqueeText
                      text={
                        audioState.radioStatus === 'connecting'
                          ? 'BAGLANIYOR... • ' + (currentStation?.rdsText || 'FM')
                          : audioState.radioStatus === 'error'
                          ? 'YAYIN HATASI — BASKA ISTASYON SECIN'
                          : audioState.radioStatus === 'live'
                          ? 'CANLI • ' + (currentStation?.rdsText || 'RENAULT RDS AF')
                          : currentStation?.rdsText || 'RENAULT RDS AF'
                      }
                    />
                  </div>
                </>
              ) : isBtActive ? (
                <>
                  <div className="text-[20px] font-mono font-black text-[#FF6B00] tracking-[0.06em] drop-shadow-[0_0_10px_rgba(255,107,0,0.8)] leading-none">
                    <MarqueeText
                      text={
                        audioState.btConnected
                          ? audioState.trackTitle || 'BT STREAM'
                          : 'BT: SPOTIFY / YT'
                      }
                    />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-[#ff944d] mt-1">
                    <MarqueeText
                      text={
                        audioState.btConnected
                          ? `${audioState.artist || 'BT'} • ${mediaBridge.getProviderLabel(
                              audioState.btProvider,
                              audioState.btAppName
                            )}`
                          : 'SPOTIFY VEYA YT MUSIC ACIN'
                      }
                    />
                  </div>
                </>
              ) : isLocalLoaded ? (
                <>
                  <div className="text-[20px] font-mono font-black text-[#FF6B00] tracking-[0.06em] drop-shadow-[0_0_10px_rgba(255,107,0,0.8)] leading-none">
                    <MarqueeText text={audioState.trackTitle || 'TRACK 01'} />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-[#ff944d] mt-1">
                    <MarqueeText
                      text={`${audioState.artist || 'USB'} • VOL ${Math.round(audioState.volume * 32)}`}
                    />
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
              {isLocalLoaded
                ? 'USB / CD'
                : isBtActive
                ? 'BT AUDIO'
                : audioState.source === 'radio'
                ? audioState.radioStatus === 'live'
                  ? 'FM LIVE'
                  : audioState.radioStatus === 'connecting'
                  ? 'FM ...'
                  : audioState.radioStatus === 'error'
                  ? 'FM ERR'
                  : 'FM1'
                : 'AUX'}
            </span>
            <span className="text-[10px] font-bold text-[#ff944d]">
              {isLocalLoaded
                ? 'TRACK 01'
                : isBtActive
                ? audioState.btConnected
                  ? audioState.btProvider === 'spotify'
                    ? 'SPOTIFY'
                    : audioState.btProvider === 'ytmusic'
                    ? 'YT MUSIC'
                    : 'STREAM'
                  : 'NO DEV'
                : audioState.source === 'radio'
                ? `MEM ${selectedStationIndex + 1}`
                : 'VOL ' + Math.round(audioState.volume * 32)}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. BOTTOM 1-DIN RENAULT UPDATE LIST HEAD UNIT (780x226)   */}
      {/* ========================================================= */}
      <div className="w-[780px] min-w-[780px] max-w-[780px] h-[226px] relative select-none">
        {/* Authentic Renault Slate-Charcoal 1-DIN Faceplate SVG */}
        <svg
          viewBox="0 0 780 226"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_24px_50px_rgba(0,0,0,0.92)]"
          aria-hidden="true"
        >
          <defs>
            {/* Matte Renault Dark Slate-Grey ABS */}
            <linearGradient id="clio3Body" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3e4047" />
              <stop offset="10%" stopColor="#32343a" />
              <stop offset="84%" stopColor="#2a2c31" />
              <stop offset="100%" stopColor="#212328" />
            </linearGradient>

            {/* Sculpted Raised Bezel Surround for D-Pads & Diagonal Pods */}
            <linearGradient id="clio3Bezel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#464952" />
              <stop offset="50%" stopColor="#2d2f36" />
              <stop offset="100%" stopColor="#1e2025" />
            </linearGradient>

            {/* Recessed DIN Pin Hole */}
            <radialGradient id="clio3PinHole" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6e5a47" />
              <stop offset="38%" stopColor="#1a1714" />
              <stop offset="85%" stopColor="#0a0b0d" />
              <stop offset="100%" stopColor="#222429" />
            </radialGradient>

            {/* Fine Renault Matte Plastic Grain */}
            <pattern id="clio3Grain" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="rgba(255,255,255,0.025)" />
              <rect x="2" y="2" width="1" height="1" fill="rgba(0,0,0,0.08)" />
            </pattern>
          </defs>

          {/* Outer 1-DIN Faceplate (very slightly tapered toward bottom corners) */}
          <path
            d="M 10,6 L 770,6 C 774,6 776,9 776,14 L 770,213 C 770,218 766,220 760,220 Q 390,223 20,220 C 14,220 10,218 10,213 L 4,14 C 4,9 6,6 10,6 Z"
            fill="url(#clio3Body)"
            stroke="#4b4e57"
            strokeWidth="1.2"
          />
          <path
            d="M 10,6 L 770,6 C 774,6 776,9 776,14 L 770,213 C 770,218 766,220 760,220 Q 390,223 20,220 C 14,220 10,218 10,213 L 4,14 C 4,9 6,6 10,6 Z"
            fill="url(#clio3Grain)"
          />
          {/* Subtle Top Edge Highlight */}
          <line x1="12" y1="8" x2="768" y2="8" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />

          {/* 4 Outer Corner DIN Mounting / Release Screw Holes */}
          <circle cx="38" cy="48" r="6.2" fill="url(#clio3PinHole)" stroke="#17181c" strokeWidth="1.2" />
          <circle cx="40" cy="171" r="6.2" fill="url(#clio3PinHole)" stroke="#17181c" strokeWidth="1.2" />
          <circle cx="742" cy="48" r="6.2" fill="url(#clio3PinHole)" stroke="#17181c" strokeWidth="1.2" />
          <circle cx="740" cy="171" r="6.2" fill="url(#clio3PinHole)" stroke="#17181c" strokeWidth="1.2" />

          {/* Power Button Recessed Collar */}
          <circle cx="82" cy="59" r="21" fill="url(#clio3Bezel)" stroke="#17181c" strokeWidth="1.5" />

          {/* Left D-Pad Sculpted Outer Ring */}
          <circle cx="122" cy="136" r="60" fill="url(#clio3Bezel)" stroke="#1b1d22" strokeWidth="1.6" />
          <circle cx="122" cy="136" r="52" fill="#14161a" />

          {/* EJECT Button Sculpted Outer Collar */}
          <circle cx="268" cy="126" r="27" fill="url(#clio3Bezel)" stroke="#1b1d22" strokeWidth="1.4" />
          <circle cx="268" cy="126" r="20" fill="#14161a" />

          {/* Right D-Pad Sculpted Outer Ring */}
          <circle cx="654" cy="136" r="60" fill="url(#clio3Bezel)" stroke="#1b1d22" strokeWidth="1.6" />
          <circle cx="654" cy="136" r="52" fill="#14161a" />
        </svg>

        {/* ================================================================ */}
        {/* TOP-LEFT ROUND RED POWER BUTTON (⏻)                              */}
        {/* ================================================================ */}
        <button
          onClick={() => onTogglePower && onTogglePower()}
          className="absolute z-20 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-all border border-black/70"
          style={{
            left: '10.5%',
            top: '26.1%',
            width: '32px',
            height: '32px',
            transform: 'translate(-50%, -50%)',
            background: isPowerOn
              ? 'radial-gradient(circle at 38% 30%, #f06756 0%, #cf4334 62%, #9e291d 100%)'
              : 'radial-gradient(circle at 38% 30%, #7d362e 0%, #57211b 70%, #3d1612 100%)',
            boxShadow: isPowerOn
              ? '0 0 10px rgba(235,75,55,0.55), inset 0 1px 2px rgba(255,255,255,0.35)'
              : 'inset 0 1px 2px rgba(255,255,255,0.15)',
          }}
          title="Güç (Aç / Kapat)"
        >
          <Power className="w-[17px] h-[17px] text-white" strokeWidth={2.4} />
        </button>

        {/* ================================================================ */}
        {/* TOP-CENTER HORIZONTAL CD SLOT                                    */}
        {/* ================================================================ */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="absolute z-10 bg-[#07080a] border-y border-zinc-600/45 shadow-[inset_0_4px_8px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.14)] cursor-pointer flex items-center justify-center group overflow-hidden"
          style={{
            left: '23.4%',
            top: '22.8%',
            width: '63.0%',
            height: '8.2%',
            clipPath: 'polygon(0% 0%, 100% 0%, 98.5% 100%, 1.5% 100%)',
          }}
          title="CD / MP3 / FLAC Dosyası Yükle"
        >
          <div className="w-[94%] h-[2px] bg-[#1a1c20] group-hover:bg-[#FF6B00]/75 transition-colors rounded-full" />
        </div>

        {/* ================================================================ */}
        {/* LEFT 4-WAY CIRCULAR D-PAD: [ + | - | |◄◄ | ►►| ]                 */}
        {/* ================================================================ */}
        <div
          onWheel={handleVolumeWheel}
          className="absolute z-20 rounded-full bg-[radial-gradient(circle_at_35%_28%,#43464f_0%,#2f3138_58%,#22242a_100%)] border border-zinc-500/35 shadow-[inset_0_2px_4px_rgba(255,255,255,0.16),0_4px_10px_rgba(0,0,0,0.85)] overflow-hidden"
          style={{
            left: '15.65%',
            top: '60.2%',
            width: '98px',
            height: '98px',
            transform: 'translate(-50%, -50%)',
          }}
        >
          {/* Thin Recessed Crosshair Divider (+) */}
          <div className="absolute left-1/2 top-[28%] bottom-[28%] w-[1.5px] -translate-x-1/2 bg-[#16181c] pointer-events-none" />
          <div className="absolute top-1/2 left-[28%] right-[28%] h-[1.5px] -translate-y-1/2 bg-[#16181c] pointer-events-none" />

          {/* Top: Volume + */}
          <button
            onClick={() => handleStepVolume(0.05)}
            className={`absolute top-0 left-1/2 -translate-x-1/2 w-[48px] h-[34px] flex items-center justify-center text-[18px] font-bold cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Sesi Artır (+)"
          >
            +
          </button>

          {/* Bottom: Volume - */}
          <button
            onClick={() => handleStepVolume(-0.05)}
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[48px] h-[34px] flex items-center justify-center text-[18px] font-bold cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Sesi Azalt (-)"
          >
            &minus;
          </button>

          {/* Left: Prev |◄◄ */}
          <button
            onClick={handlePrev}
            className={`absolute left-0 top-1/2 -translate-y-1/2 w-[34px] h-[48px] flex items-center justify-center text-[10px] font-mono font-bold tracking-tighter cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Önceki Parça / İstasyon"
          >
            |◀◀
          </button>

          {/* Right: Next ►►| */}
          <button
            onClick={handleNext}
            className={`absolute right-0 top-1/2 -translate-y-1/2 w-[34px] h-[48px] flex items-center justify-center text-[10px] font-mono font-bold tracking-tighter cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Sonraki Parça / İstasyon"
          >
            ▶▶|
          </button>
        </div>

        {/* ================================================================ */}
        {/* EJECT LABEL + ROUND EJECT BUTTON (⏏)                             */}
        {/* ================================================================ */}
        <div
          className="absolute z-10 text-[9px] font-bold tracking-[0.08em] text-zinc-200/90 -translate-x-1/2 pointer-events-none"
          style={{ left: '34.35%', top: '37.8%' }}
        >
          EJECT
        </div>
        <button
          onClick={handleEject}
          className={`absolute z-20 rounded-full bg-[radial-gradient(circle_at_35%_28%,#43464f_0%,#2b2d34_62%,#1e2025_100%)] border border-zinc-500/35 shadow-[inset_0_1px_2px_rgba(255,255,255,0.16),0_3px_6px_rgba(0,0,0,0.85)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${
            isPowerOn ? 'text-zinc-100 hover:text-white' : 'text-zinc-500'
          }`}
          style={{
            left: '34.35%',
            top: '55.8%',
            width: '36px',
            height: '36px',
            transform: 'translate(-50%, -50%)',
          }}
          title="CD Çıkar / Yükle (EJECT)"
        >
          <span className="text-[12px] leading-none">&#x23CF;</span>
        </button>

        {/* ================================================================ */}
        {/* 3 DIAGONAL PILL-SHAPED DUAL PRESET PODS: [1/4], [2/5], [3/6]     */}
        {/* ================================================================ */}
        <div
          className="absolute z-10 text-[8.5px] font-bold tracking-[0.06em] text-zinc-200/90 -translate-x-1/2 pointer-events-none"
          style={{ left: '45.2%', top: '37.8%' }}
        >
          ▾ MP3
        </div>
        <div
          className="absolute z-10 text-[8.5px] font-bold tracking-[0.06em] text-zinc-200/90 -translate-x-1/2 pointer-events-none"
          style={{ left: '56.0%', top: '37.8%' }}
        >
          ▴ MP3
        </div>

        {diagonalPods.map((pod) => {
          const topActive =
            isPowerOn && audioState.source === 'radio' && selectedStationIndex === pod.topIdx;
          const bottomActive =
            isPowerOn && audioState.source === 'radio' && selectedStationIndex === pod.bottomIdx;

          return (
            <div
              key={pod.topNum}
              className="absolute z-20 rounded-full p-[6px] bg-gradient-to-b from-[#454851] via-[#2c2e35] to-[#1f2126] border border-[#1a1c21] shadow-[0_4px_10px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.14)] flex flex-col gap-[3px]"
              style={{
                left: pod.leftPct,
                top: '63.8%',
                width: '46px',
                height: '104px',
                transform: 'translate(-50%, -50%) rotate(40deg)',
              }}
            >
              {/* Upper Key (1, 2, 3) */}
              <button
                onClick={() => handleSelectPreset(pod.topIdx)}
                className={`flex-1 rounded-t-full rounded-b-[4px] border border-black/75 flex items-center justify-center cursor-pointer active:brightness-90 transition-all ${
                  topActive
                    ? 'bg-gradient-to-b from-[#484b55] to-[#31333b] text-[#FF8C3A] shadow-[inset_0_0_8px_rgba(255,107,0,0.35)]'
                    : 'bg-gradient-to-b from-[#3d4048] to-[#272930] hover:from-[#474b54] text-zinc-100'
                }`}
                title={RADIO_STATIONS[pod.topIdx]?.name}
              >
                <span
                  className="text-[14px] font-sans font-semibold leading-none"
                  style={{ transform: 'rotate(-40deg)' }}
                >
                  {pod.topNum}
                </span>
              </button>

              {/* Lower Key (4, 5, 6) */}
              <button
                onClick={() => handleSelectPreset(pod.bottomIdx)}
                className={`flex-1 rounded-b-full rounded-t-[4px] border border-black/75 flex items-center justify-center cursor-pointer active:brightness-90 transition-all ${
                  bottomActive
                    ? 'bg-gradient-to-b from-[#484b55] to-[#31333b] text-[#FF8C3A] shadow-[inset_0_0_8px_rgba(255,107,0,0.35)]'
                    : 'bg-gradient-to-b from-[#3d4048] to-[#272930] hover:from-[#474b54] text-zinc-100'
                }`}
                title={RADIO_STATIONS[pod.bottomIdx]?.name}
              >
                <span
                  className="text-[14px] font-sans font-semibold leading-none"
                  style={{ transform: 'rotate(-40deg)' }}
                >
                  {pod.bottomNum}
                </span>
              </button>
            </div>
          );
        })}

        {/* Bottom Silkscreen Labels Under Diagonal Pods: DISPLAY MP3 & RANDOM */}
        <div
          className="absolute z-10 text-[8.5px] font-bold tracking-[0.06em] text-zinc-200/90 -translate-x-1/2 pointer-events-none"
          style={{ left: '50.6%', top: '87.8%' }}
        >
          DISPLAY MP3
        </div>
        <div
          className="absolute z-10 text-[8.5px] font-bold tracking-[0.06em] text-zinc-200/90 -translate-x-1/2 pointer-events-none"
          style={{ left: '61.2%', top: '87.8%' }}
        >
          RANDOM
        </div>

        {/* ================================================================ */}
        {/* EXPERT BUTTON/LABEL (LEFT OF RIGHT D-PAD)                        */}
        {/* ================================================================ */}
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenEqualizer();
          }}
          className={`absolute z-20 text-[8.5px] font-bold tracking-[0.08em] border-b border-zinc-300/80 pb-[1px] cursor-pointer hover:text-[#FF8C3A] transition-colors -translate-x-1/2 ${
            isPowerOn ? 'text-zinc-200' : 'text-zinc-500'
          }`}
          style={{ left: '72.6%', top: '59.2%' }}
          title="EXPERT Ses / Ekolayzer Ayarları"
        >
          EXPERT
        </button>

        {/* ================================================================ */}
        {/* RIGHT 4-WAY CIRCULAR D-PAD: [ SRC | MODE | ♫ | i ]               */}
        {/* ================================================================ */}
        <div
          className="absolute z-20 rounded-full bg-[radial-gradient(circle_at_35%_28%,#43464f_0%,#2f3138_58%,#22242a_100%)] border border-zinc-500/35 shadow-[inset_0_2px_4px_rgba(255,255,255,0.16),0_4px_10px_rgba(0,0,0,0.85)] overflow-hidden"
          style={{
            left: '83.85%',
            top: '60.2%',
            width: '98px',
            height: '98px',
            transform: 'translate(-50%, -50%)',
          }}
        >
          {/* Thin Recessed Crosshair Divider (+) */}
          <div className="absolute left-1/2 top-[28%] bottom-[28%] w-[1.5px] -translate-x-1/2 bg-[#16181c] pointer-events-none" />
          <div className="absolute top-1/2 left-[28%] right-[28%] h-[1.5px] -translate-y-1/2 bg-[#16181c] pointer-events-none" />

          {/* Top: SRC (Source Toggle: Radio / USB-FLAC Loader) */}
          <button
            onClick={handleCycleSource}
            className={`absolute top-0 left-1/2 -translate-x-1/2 w-[54px] h-[34px] flex items-center justify-center text-[10.5px] font-bold tracking-wider cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Kaynak Değiştir (SRC: FM Radyo / BT AUDIO - Spotify & YT Music)"
          >
            SRC
          </button>

          {/* Bottom: MODE (Play / Pause) */}
          <button
            onClick={() => {
              if (!isPowerOn) return;
              audioEngine.togglePlay();
              audioEngine.playDeckRotaryTick();
            }}
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[56px] h-[34px] flex items-center justify-center text-[10px] font-bold tracking-wider cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Oynat / Duraklat (MODE)"
          >
            MODE
          </button>

          {/* Left: ♫ (Equalizer / Audio Settings) */}
          <button
            onClick={() => {
              if (!isPowerOn) return;
              audioEngine.playDeckRotaryTick();
              onOpenEqualizer();
            }}
            className={`absolute left-0 top-1/2 -translate-y-1/2 w-[34px] h-[48px] flex items-center justify-center cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Ses / Ekolayzer (♫)"
          >
            <Music className="w-3.5 h-3.5" strokeWidth={2.2} />
          </button>

          {/* Right: i (Info / Loader) */}
          <button
            onClick={() => {
              if (!isPowerOn) return;
              audioEngine.playDeckRotaryTick();
              onOpenLoader();
            }}
            className={`absolute right-0 top-1/2 -translate-y-1/2 w-[34px] h-[48px] flex items-center justify-center text-[12px] font-serif font-bold italic cursor-pointer hover:bg-white/5 active:bg-black/25 ${
              isPowerOn ? 'text-zinc-100' : 'text-zinc-500'
            }`}
            title="Parça / Dosya Bilgisi (i)"
          >
            i
          </button>
        </div>

        {/* Bottom-Right Silkscreen Under Right D-Pad: UPDATE LIST */}
        <div
          className="absolute z-10 text-[8.5px] font-bold tracking-[0.08em] text-zinc-200/90 border-b border-zinc-300/75 pb-[1px] -translate-x-1/2 pointer-events-none"
          style={{ left: '83.85%', top: '87.4%' }}
        >
          UPDATE LIST
        </div>
      </div>
    </div>
  );
};

export default Clio3Unit;
