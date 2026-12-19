/**
 * CompCar Studio - Fiat Egea / Tipo Uconnect 3" VP1 Factory OEM Component (800x440)
 * Photorealistic Factory Hardware Redesign:
 * - Sculpted curved piano-black winged fascia inside a satin-metallic dashboard bezel with chrome perimeter trim (SVG viewBox 0 0 800 440).
 * - Deeply recessed 3" Uconnect VP1 dot-matrix LCD with authentic plum-violet / warm rosy-amber backlight gradient,
 *   pixel matrix grid, faint ghost segment traces, top status bar (source, clock, BT, battery, signal), and inverted bottom softkey tabs.
 * - Left curved matte-ABS 3-button wing [RADIO | MEDIA | PHONE] & Right mirror wing [INFO | A·B·C | MENU].
 * - Dual lower-shoulder recessed rotary knobs with ribbed knurled outer rings, bright polished chrome bezels,
 *   and stationary matte center caps: Left (VOLUME / Power) & Right (TUNE SCROLL / BROWSE ENTER).
 * - Tapered contiguous 6-preset bar [ 1 | 2 | 3 🔀 | 4 🔁 | 5 | 6 ] and bottom 4-button media bar [ 🔇⏸ | ⏮ | ⏭ | ↩ ].
 */

import React, { useState, useEffect } from 'react';
import {
  Power,
  Shuffle,
  Repeat,
  VolumeX,
  Pause,
  Play,
  Rewind,
  FastForward,
  CornerDownLeft,
  Sliders,
  MonitorOff,
  FolderOpen,
  Bluetooth,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface FiatEgeaUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type EgeaScreen = 'RADIO' | 'MEDIA' | 'PHONE' | 'INFO' | 'MENU';
type PhoneTab = 'CALLS' | 'CONTACTS' | 'KEYPAD';

export const FiatEgeaUnit: React.FC<FiatEgeaUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const initialAudio = audioEngine.getState();
  const initialScreen: EgeaScreen = initialAudio.source === 'local' ? 'MEDIA' : 'RADIO';
  const [audioState, setAudioState] = useState<AudioEngineState>(initialAudio);
  const [activeScreen, setActiveScreen] = useState<EgeaScreen>(initialScreen);
  const [previousScreen, setPreviousScreen] = useState<EgeaScreen>(initialScreen);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('CONTACTS');
  const [isScreenOff, setIsScreenOff] = useState(false);
  const [clockStr, setClockStr] = useState('17:26');
  const [rightKnobAngle, setRightKnobAngle] = useState(0);

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    let lastSource = audioEngine.getState().source;
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source !== lastSource) {
        if (s.source === 'local') {
          setActiveScreen('MEDIA');
          setIsScreenOff(false);
        } else if (s.source === 'bt') {
          setActiveScreen('PHONE');
          setIsScreenOff(false);
        } else if (s.source === 'radio') {
          setActiveScreen('RADIO');
          setIsScreenOff(false);
        }
        lastSource = s.source;
      }
    });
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

  const navigateScreen = (next: EgeaScreen) => {
    if (!isPowerOn) return;
    setIsScreenOff(false);
    if (next !== activeScreen) {
      setPreviousScreen(activeScreen);
      setActiveScreen(next);
    }
    audioEngine.playDeckRotaryTick();
  };

  const handleBack = () => {
    if (!isPowerOn) return;
    audioEngine.playDeckRotaryTick();
    if (isScreenOff) {
      setIsScreenOff(false);
      return;
    }
    setActiveScreen(previousScreen);
  };

  const handleNext = () => {
    if (!isPowerOn) return;
    setRightKnobAngle((a) => a + 24);
    if (audioState.source === 'bt') {
      mediaBridge.next();
    } else if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
      setActiveScreen('RADIO');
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
      setActiveScreen('RADIO');
    }
  };

  // Left Shoulder Rotary: Clean click toggles Power, drag / wheel adjusts Volume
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

  // Right Shoulder Rotary: Wheel/Drag for Tune Scroll, Click for Browse/Enter (Play/Pause)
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

  const topSourceBadge =
    activeScreen === 'RADIO'
      ? audioState.radioStatus === 'live'
        ? 'FM LIVE'
        : audioState.radioStatus === 'connecting'
        ? 'FM ...'
        : audioState.radioStatus === 'error'
        ? 'FM ERR'
        : 'FM'
      : activeScreen === 'MEDIA'
      ? audioState.source === 'bt'
        ? 'BT AUDIO'
        : audioState.source === 'local'
        ? isFlacTrack
          ? 'FLAC'
          : 'USB'
        : 'AUX'
      : activeScreen === 'PHONE'
      ? 'BT AUDIO'
      : activeScreen === 'INFO'
      ? 'INFO'
      : 'MENU';

  const formatTime = (sec: number) => {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
  };

  const leftButtonClass = (isActive: boolean) =>
    `w-full flex-1 flex items-center justify-center text-[11px] font-sans font-bold tracking-[0.08em] transition-all cursor-pointer select-none relative active:brightness-90 ${
      !isPowerOn
        ? 'text-zinc-500/75 bg-gradient-to-b from-[#1e2026] to-[#13151a]'
        : isActive
        ? 'text-white bg-gradient-to-b from-[#2a2c34] to-[#17191f] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
        : 'text-zinc-100/95 bg-gradient-to-b from-[#1d1f25] to-[#121419] hover:from-[#262932] hover:to-[#181a20]'
    }`;

  return (
    <div className="w-[800px] min-w-[800px] max-w-[800px] h-[440px] relative select-none font-sans">
      {/* ======================================================================= */}
      {/* SCULPTED OEM CHASSIS SVG: DASHBOARD COLLAR + PIANO-BLACK WINGED FASCIA */}
      {/* ======================================================================= */}
      <svg
        viewBox="0 0 800 440"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_28px_55px_rgba(0,0,0,0.92)]"
        aria-hidden="true"
      >
        <defs>
          {/* Satin Anthracite Dashboard Surround */}
          <linearGradient id="egeaDashSurround" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#464950" />
            <stop offset="22%" stopColor="#2f3238" />
            <stop offset="52%" stopColor="#22252b" />
            <stop offset="82%" stopColor="#353840" />
            <stop offset="100%" stopColor="#1b1d22" />
          </linearGradient>

          {/* Deep Glossy Piano-Black Faceplate */}
          <linearGradient id="egeaPianoBlack" x1="12%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#1c1f26" />
            <stop offset="24%" stopColor="#0e1014" />
            <stop offset="56%" stopColor="#090a0d" />
            <stop offset="84%" stopColor="#12141a" />
            <stop offset="100%" stopColor="#07080a" />
          </linearGradient>

          {/* Diagonal Glassy Piano-Black Specular Sheen */}
          <linearGradient id="egeaGlossSheen" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.13)" />
            <stop offset="22%" stopColor="rgba(255,255,255,0.04)" />
            <stop offset="44%" stopColor="rgba(255,255,255,0)" />
            <stop offset="68%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
          </linearGradient>

          {/* Thin Satin-Chrome Perimeter Trim */}
          <linearGradient id="egeaChromeTrim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9aa0ac" />
            <stop offset="25%" stopColor="#525763" />
            <stop offset="50%" stopColor="#cfd5e0" />
            <stop offset="75%" stopColor="#4a4f5a" />
            <stop offset="100%" stopColor="#8d93a0" />
          </linearGradient>

          {/* Raised Inner Screen Island Contour Highlight */}
          <linearGradient id="egeaIslandRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
            <stop offset="35%" stopColor="rgba(255,255,255,0.10)" />
            <stop offset="75%" stopColor="rgba(255,255,255,0.05)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
          </linearGradient>

          {/* Recessed Knob Well Shadow */}
          <radialGradient id="egeaKnobWell" cx="50%" cy="45%" r="54%">
            <stop offset="0%" stopColor="#040507" />
            <stop offset="72%" stopColor="#090a0e" />
            <stop offset="90%" stopColor="#1b1e25" />
            <stop offset="100%" stopColor="#0d0f13" />
          </radialGradient>

          <clipPath id="egeaFaceplateClip">
            <path d="M 150,24 Q 400,13 650,24 C 718,28 776,148 776,260 C 776,356 716,416 626,418 Q 400,425 174,418 C 84,416 24,356 24,260 C 24,148 82,28 150,24 Z" />
          </clipPath>
        </defs>

        {/* Outer Sculpted Satin Dashboard Surround Bezel */}
        <path
          d="M 142,10 Q 400,-1 658,10 C 734,14 794,144 794,262 C 794,368 728,431 630,433 Q 400,440 170,433 C 72,431 6,368 6,262 C 6,144 66,14 142,10 Z"
          fill="url(#egeaDashSurround)"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.2"
        />

        {/* Deep Dark Recess Groove Between Dashboard Surround and Piano-Black Unit */}
        <path
          d="M 147,19 Q 400,8 653,19 C 723,23 782,146 782,261 C 782,360 720,421 628,423 Q 400,430 172,423 C 80,421 18,360 18,261 C 18,146 77,23 147,19 Z"
          fill="#050608"
        />

        {/* Main Glossy Piano-Black Winged Faceplate */}
        <path
          d="M 150,24 Q 400,13 650,24 C 718,28 776,148 776,260 C 776,356 716,416 626,418 Q 400,425 174,418 C 84,416 24,356 24,260 C 24,148 82,28 150,24 Z"
          fill="url(#egeaPianoBlack)"
          stroke="url(#egeaChromeTrim)"
          strokeWidth="1.7"
        />

        {/* Glossy Curved Reflections Inside Piano-Black Surface */}
        <g clipPath="url(#egeaFaceplateClip)">
          <path
            d="M 10,10 L 520,10 L 290,440 L 10,440 Z"
            fill="url(#egeaGlossSheen)"
          />
          {/* Subtle Lower-Right & Lower-Left Glossy Shoulder Highlights */}
          <ellipse cx="705" cy="310" rx="75" ry="95" fill="rgba(255,255,255,0.035)" />
          <ellipse cx="95" cy="310" rx="75" ry="95" fill="rgba(255,255,255,0.025)" />
          {/* Top Rim Specular Edge */}
          <path
            d="M 158,28 Q 400,17 642,28"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
        </g>

        {/* Sculpted Raised Inner Center Island (Wraps Screen & 6-Preset Bar) */}
        <path
          d="M 218,37 Q 400,32 582,37 C 600,38 609,48 608,68 L 598,258 C 596,296 591,322 578,332 Q 400,338 222,332 C 209,322 204,296 202,258 L 192,68 C 191,48 200,38 218,37 Z"
          fill="#0c0e12"
          stroke="url(#egeaIslandRim)"
          strokeWidth="1.4"
        />

        {/* Secondary Subtle Recessed Cavity Around Bottom 4-Button Media Bar */}
        <path
          d="M 234,340 Q 400,344 566,340 C 572,340 574,345 570,355 L 558,389 C 553,399 544,404 530,404 Q 400,409 270,404 C 256,404 247,399 242,389 L 230,355 C 226,345 228,340 234,340 Z"
          fill="#060709"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />

        {/* Recessed Circular Wells for Left & Right Rotary Knobs */}
        <circle
          cx="132"
          cy="297"
          r="59"
          fill="url(#egeaKnobWell)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.1"
        />
        <circle
          cx="668"
          cy="297"
          r="59"
          fill="url(#egeaKnobWell)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.1"
        />
      </svg>

      {/* ======================================================================= */}
      {/* LEFT CURVED 3-BUTTON MATTE ABS WING: [RADIO] [MEDIA] [PHONE]            */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 flex flex-col bg-[#07080b] p-[1.5px] gap-[1.5px] shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
        style={{
          left: '10.6%',
          top: '14.8%',
          width: '12.6%',
          height: '32.2%',
          borderRadius: '10px 6px 8px 18px / 14px 6px 8px 26px',
          clipPath: 'polygon(10% 0%, 100% 0%, 96% 100%, 4% 100%, 0% 52%)',
        }}
      >
        <button
          onClick={() => {
            navigateScreen('RADIO');
            if (isPowerOn) audioEngine.selectStation(selectedStationIndex);
          }}
          className={`${leftButtonClass(activeScreen === 'RADIO' && !isScreenOff)} rounded-tl-[8px] rounded-tr-[4px]`}
          title="FM Radyo"
        >
          RADIO
        </button>

        <button
          onClick={() => navigateScreen('MEDIA')}
          className={leftButtonClass(activeScreen === 'MEDIA' && !isScreenOff)}
          title="Medya / USB / AUX"
        >
          MEDIA
        </button>

        <button
          onClick={() => {
            navigateScreen('PHONE');
            if (isPowerOn) audioEngine.enterBtMode();
          }}
          className={`${leftButtonClass(activeScreen === 'PHONE' && !isScreenOff)} rounded-bl-[14px] rounded-br-[6px]`}
          title="Uconnect Bluetooth Audio (Spotify / YouTube Music)"
        >
          PHONE
        </button>
      </div>

      {/* ======================================================================= */}
      {/* RIGHT CURVED 3-BUTTON MATTE ABS WING: [INFO] [A·B·C] [MENU]             */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 flex flex-col bg-[#07080b] p-[1.5px] gap-[1.5px] shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
        style={{
          left: '76.8%',
          top: '14.8%',
          width: '12.6%',
          height: '32.2%',
          borderRadius: '6px 10px 18px 8px / 6px 14px 26px 8px',
          clipPath: 'polygon(0% 0%, 90% 0%, 100% 52%, 96% 100%, 4% 100%)',
        }}
      >
        <button
          onClick={() => navigateScreen('INFO')}
          className={`${leftButtonClass(activeScreen === 'INFO' && !isScreenOff)} rounded-tl-[4px] rounded-tr-[8px]`}
          title="Kaynak ve DSP Bilgisi (INFO)"
        >
          INFO
        </button>

        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.playDeckRotaryTick();
            onOpenLoader();
          }}
          className={leftButtonClass(false)}
          title="Müzik Dosyası / Parça Listesi (A·B·C)"
        >
          A&middot;B&middot;C
        </button>

        <button
          onClick={() => navigateScreen('MENU')}
          className={`${leftButtonClass(activeScreen === 'MENU' && !isScreenOff)} rounded-bl-[6px] rounded-br-[14px]`}
          title="Sistem & Ses Ayarları (MENU)"
        >
          MENU
        </button>
      </div>

      {/* ======================================================================= */}
      {/* RECESSED 3" DOT-MATRIX UCONNECT VP1 LCD SCREEN                          */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 rounded-[7px] bg-[#06070a] p-[5px] border border-zinc-700/45 shadow-[inset_0_5px_14px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.12)]"
        style={{
          left: '26.2%',
          top: '13.2%',
          width: '47.6%',
          height: '40.4%',
        }}
      >
        {/* Inner Recessed LCD Bezel Shadow */}
        <div
          className="w-full h-full rounded-[4px] relative overflow-hidden flex flex-col justify-between transition-all duration-300"
          style={{
            background:
              !isPowerOn || isScreenOff
                ? 'linear-gradient(180deg, #151319 0%, #100e14 100%)'
                : 'linear-gradient(102deg, #4b4263 0%, #68465d 36%, #844d5b 72%, #594462 100%)',
            boxShadow:
              !isPowerOn || isScreenOff
                ? 'inset 0 4px 14px rgba(0,0,0,0.95)'
                : 'inset 0 3px 12px rgba(18,10,22,0.72), inset 0 -2px 8px rgba(18,10,22,0.55)',
          }}
        >
          {/* Subtle Dot-Matrix Pixel Grid Overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(rgba(10,6,14,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(10,6,14,0.28) 1px, transparent 1px)',
              backgroundSize: '2px 2px',
            }}
          />

          {/* Faint Ghost Segment / Unlit Matrix Traces */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between px-3 py-2 opacity-[0.06] font-mono text-white select-none">
            <div className="flex justify-between text-[10px]">
              <span>FM1 AUX USB</span>
              <span>88:88 BT 100%</span>
            </div>
            <div className="text-center text-lg tracking-widest">888.88 MHz STEREO</div>
            <div className="grid grid-cols-3 gap-2 text-center text-[9px]">
              <span>[________]</span>
              <span>[________]</span>
              <span>[________]</span>
            </div>
          </div>

          {/* Subtle Recessed Glass Diagonal Reflection */}
          <div className="absolute inset-0 bg-[linear-gradient(122deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.02)_30%,transparent_52%)] pointer-events-none" />

          {!isPowerOn ? (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-1">
              <span className="text-xl font-mono tracking-[0.22em] text-zinc-600/75">
                {clockStr}
              </span>
              <span className="text-[9px] font-mono tracking-[0.26em] text-zinc-700/80">
                FIAT UCONNECT
              </span>
            </div>
          ) : isScreenOff ? (
            <div
              onClick={() => setIsScreenOff(false)}
              className="relative z-10 flex-1 flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <span className="text-lg font-mono tracking-[0.2em] text-zinc-500">{clockStr}</span>
              <span className="text-[9px] font-mono text-zinc-600">
                EKRAN KAPALI (AÇMAK İÇİN DOKUNUN)
              </span>
            </div>
          ) : (
            <div className="relative z-10 flex-1 flex flex-col justify-between px-2.5 py-1.5 text-[#f7f2f6]">
              {/* Top LCD Status Strip (matches photo: Source left | Clock + BT + Battery + Signal) */}
              <div className="flex items-center justify-between border-b border-[#f7f2f6]/75 pb-1 leading-none">
                <span className="text-[13px] font-bold tracking-[0.04em] drop-shadow-[0_0_4px_rgba(255,255,255,0.28)]">
                  {topSourceBadge}
                </span>

                <div className="flex items-center gap-2 text-[12px] font-semibold tracking-wider">
                  <span>{clockStr}</span>
                  <Bluetooth className="w-3 h-3 opacity-90" />
                  {/* Battery Icon */}
                  <span className="inline-flex items-center">
                    <span className="w-4 h-[9px] border border-[#f7f2f6]/90 rounded-[1px] p-[1px] flex items-center">
                      <span className="w-[75%] h-full bg-[#f7f2f6]" />
                    </span>
                    <span className="w-[2px] h-[4px] bg-[#f7f2f6]/90 ml-[0.5px]" />
                  </span>
                  {/* 4-Bar Cellular Signal */}
                  <span className="inline-flex items-end gap-[1.5px] h-[9px]">
                    <span className="w-[2px] h-[3px] bg-[#f7f2f6]" />
                    <span className="w-[2px] h-[5px] bg-[#f7f2f6]" />
                    <span className="w-[2px] h-[7px] bg-[#f7f2f6]" />
                    <span className="w-[2px] h-[9px] bg-[#f7f2f6]" />
                  </span>
                </div>

                <span className="text-[10px] font-mono opacity-85">
                  V{Math.round(audioState.volume * 38)}
                </span>
              </div>

              {/* Center LCD Content Area */}
              <div className="flex-1 flex flex-col items-center justify-center min-h-0 px-1">
                {activeScreen === 'RADIO' && (
                  audioState.source === 'radio' ? (
                    <div className="w-full text-center flex flex-col items-center">
                      <div className="text-[20px] font-bold tracking-tight text-white leading-tight w-full max-w-[330px] drop-shadow-[0_0_6px_rgba(255,255,255,0.28)]">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-[11px] font-mono text-[#f7e9f2] mt-0.5 tracking-wider">
                        {currentStation?.frequency || '100.0'} MHz &bull; P{selectedStationIndex + 1}
                        {audioState.loudness ? ' • LOUD' : ''}
                      </div>
                      <div className="text-[10px] text-[#f7f2f6]/80 w-full max-w-[325px] truncate mt-0.5">
                        <MarqueeText text={currentStation?.rdsText || 'Uconnect RDS'} />
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => audioEngine.selectStation(selectedStationIndex)}
                      className="px-3 py-1 border border-[#f7f2f6]/90 bg-[#f7f2f6]/15 hover:bg-[#f7f2f6]/25 text-white text-[11px] font-bold tracking-wide cursor-pointer"
                    >
                      FM RADYO BAŞLAT ({currentStation?.frequency} MHz)
                    </button>
                  )
                )}

                {activeScreen === 'MEDIA' && (
                  audioState.source === 'local' || audioState.source === 'bt' ? (
                    <div className="w-full text-center flex flex-col items-center">
                      <div className="text-[18px] font-bold text-white leading-tight w-full max-w-[330px]">
                        <MarqueeText
                          text={
                            audioState.trackTitle ||
                            (audioState.source === 'bt' ? 'BT Audio Bekleniyor' : 'Yerel Parça')
                          }
                        />
                      </div>
                      <div className="text-[11px] text-[#f7e9f2]/90 w-full max-w-[325px] mt-0.5">
                        <MarqueeText
                          text={
                            audioState.source === 'bt'
                              ? `${audioState.artist || 'Spotify / YT Music'} • ${mediaBridge.getProviderLabel(
                                  audioState.btProvider,
                                  audioState.btAppName
                                )}`
                              : `${audioState.artist || 'Sanatçı'} • ${audioState.album || 'USB'}`
                          }
                        />
                      </div>
                      <div className="text-[10px] font-mono text-[#f7f2f6]/85 mt-0.5 flex items-center gap-2">
                        <span>
                          {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
                        </span>
                        {isFlacTrack && (
                          <span className="px-1 border border-[#f7f2f6]/80 text-[9px] font-bold">
                            FLAC
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-[15px] font-bold tracking-wide">USB / AUX HAZIR</span>
                      <button
                        onClick={onOpenLoader}
                        className="px-2.5 py-0.5 border border-[#f7f2f6]/90 bg-[#f7f2f6]/15 hover:bg-[#f7f2f6]/25 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>Dosya / FLAC Seç</span>
                      </button>
                    </div>
                  )
                )}

                {activeScreen === 'PHONE' && (
                  <div className="w-full text-center flex flex-col items-center justify-center px-1">
                    {audioState.btConnected ? (
                      <>
                        <div className="text-[9.5px] font-mono uppercase tracking-wider text-[#f7e9f2]/90">
                          {mediaBridge.getProviderLabel(
                            audioState.btProvider,
                            audioState.btAppName
                          )}{' '}
                          &bull; {audioState.isPlaying ? 'OYNATILIYOR' : 'DURAKLATILDI'}
                        </div>
                        <div className="text-[18px] font-bold tracking-tight text-white leading-tight w-full max-w-[330px] drop-shadow-[0_0_6px_rgba(255,255,255,0.28)] mt-0.5">
                          <MarqueeText text={audioState.trackTitle || 'BT Audio'} />
                        </div>
                        <div className="text-[10.5px] text-[#f7e9f2]/90 w-full max-w-[325px] mt-0.5">
                          <MarqueeText text={audioState.artist || 'Streaming'} />
                        </div>
                        <div className="text-[9.5px] font-mono text-[#f7f2f6]/80 mt-0.5">
                          {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[15px] font-bold tracking-tight text-white leading-tight">
                          {phoneTab === 'CALLS'
                            ? 'Son Aramalar'
                            : phoneTab === 'KEYPAD'
                            ? 'Tuş Takımı'
                            : 'Spotify / YT Music açık değil'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-2">
                          <button
                            onClick={() => void mediaBridge.openProvider('spotify')}
                            className="px-2 py-0.5 border border-[#f7f2f6]/85 bg-black/20 hover:bg-white/15 text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span>Spotify</span>
                          </button>
                          <button
                            onClick={() => void mediaBridge.openProvider('ytmusic')}
                            className="px-2 py-0.5 border border-[#f7f2f6]/85 bg-black/20 hover:bg-white/15 text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span>YT Music</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeScreen === 'INFO' && (
                  <div className="w-full grid grid-cols-2 gap-2 text-left text-[10px]">
                    <div className="border border-[#f7f2f6]/65 px-2 py-1 bg-black/15">
                      <div className="text-[9px] opacity-80 font-mono">AKTİF KAYNAK</div>
                      <div className="text-[11px] font-bold truncate">
                        {audioState.source === 'radio'
                          ? currentStation?.name
                          : audioState.source === 'local'
                          ? audioState.trackTitle
                          : 'Bekleme'}
                      </div>
                    </div>
                    <div className="border border-[#f7f2f6]/65 px-2 py-1 bg-black/15">
                      <div className="text-[9px] opacity-80 font-mono">DSP / EQ</div>
                      <div className="text-[11px] font-bold truncate">
                        {audioState.currentPreset} &bull; {audioState.loudness ? 'LOUD' : 'FLAT'}
                      </div>
                    </div>
                  </div>
                )}

                {activeScreen === 'MENU' && (
                  <div className="w-full grid grid-cols-2 gap-2 items-center text-[10px]">
                    <div className="border border-[#f7f2f6]/65 px-2 py-1 bg-black/15">
                      <div className="flex items-center justify-between font-mono text-[9px]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          BALANS
                        </span>
                        <span>
                          {Math.abs(audioState.balance) < 0.05
                            ? 'ORTA'
                            : audioState.balance < 0
                            ? `L${Math.round(Math.abs(audioState.balance) * 100)}`
                            : `R${Math.round(audioState.balance * 100)}`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-1"
                        max="1"
                        step="0.05"
                        value={audioState.balance}
                        onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
                        className="w-full h-1 bg-white/30 rounded appearance-none cursor-pointer accent-white mt-1.5"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => audioEngine.setLoudness(!audioState.loudness)}
                        className={`px-2 py-0.5 border text-[10px] font-bold flex items-center justify-between cursor-pointer ${
                          audioState.loudness
                            ? 'bg-[#f7f2f6] text-[#3a2533] border-[#f7f2f6]'
                            : 'border-[#f7f2f6]/75 text-[#f7f2f6]'
                        }`}
                      >
                        <span>Loudness</span>
                        <span>{audioState.loudness ? 'ON' : 'OFF'}</span>
                      </button>
                      <div className="flex gap-1">
                        <button
                          onClick={onOpenEqualizer}
                          className="flex-1 py-0.5 border border-[#f7f2f6]/80 hover:bg-[#f7f2f6]/20 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Sliders className="w-2.5 h-2.5" />
                          <span>EQ</span>
                        </button>
                        <button
                          onClick={() => setIsScreenOff(true)}
                          className="flex-1 py-0.5 border border-[#f7f2f6]/80 hover:bg-[#f7f2f6]/20 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <MonitorOff className="w-2.5 h-2.5" />
                          <span>OFF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom 3-Tab Inverted Softkey Bar (matches photo: [Aram.List.] [Rehber] [Klavye] + ▲) */}
              <div className="flex flex-col items-center">
                <div className="w-full grid grid-cols-3 gap-1.5 text-[11px] font-bold leading-none">
                  {activeScreen === 'PHONE' ? (
                    <>
                      <button
                        onClick={() => setPhoneTab('CALLS')}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          phoneTab === 'CALLS'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Aram.List.
                      </button>
                      <button
                        onClick={() => setPhoneTab('CONTACTS')}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          phoneTab === 'CONTACTS'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Rehber
                      </button>
                      <button
                        onClick={() => setPhoneTab('KEYPAD')}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          phoneTab === 'KEYPAD'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Klavye
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          navigateScreen('RADIO');
                          audioEngine.selectStation(selectedStationIndex);
                        }}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          activeScreen === 'RADIO'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Radyo
                      </button>
                      <button
                        onClick={onOpenLoader}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          activeScreen === 'MEDIA'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Dosya/USB
                      </button>
                      <button
                        onClick={onOpenEqualizer}
                        className={`py-[4px] border border-[#f7f2f6]/90 text-center cursor-pointer transition-colors ${
                          activeScreen === 'MENU'
                            ? 'bg-[#f7f2f6] text-[#3a2433]'
                            : 'bg-transparent text-[#f7f2f6] hover:bg-white/10'
                        }`}
                      >
                        Ses / EQ
                      </button>
                    </>
                  )}
                </div>
                {/* Tiny Center Upward Triangle Pointer (as seen in factory Uconnect LCD) */}
                <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[5px] border-l-transparent border-r-transparent border-b-[#f7f2f6] mt-[2px]" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================= */}
      {/* SILKSCREEN LABELS ABOVE ROTARY KNOBS: VOLUME & TUNE / SCROLL            */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 text-[9px] font-bold tracking-[0.14em] text-zinc-200/90 pointer-events-none"
        style={{ left: '7.3%', top: '49.5%' }}
      >
        VOLUME
      </div>
      <div
        className="absolute z-10 text-[8.5px] font-bold tracking-[0.12em] leading-[1.05] text-zinc-200/90 text-center pointer-events-none"
        style={{ right: '7.1%', top: '48.2%' }}
      >
        <div>TUNE</div>
        <div>SCROLL</div>
      </div>

      {/* ======================================================================= */}
      {/* LEFT LOWER ROTARY KNOB: KNURLED GRIP + POLISHED CHROME RING + POWER     */}
      {/* ======================================================================= */}
      <div
        onMouseDown={handleLeftKnobMouseDown}
        onWheel={handleVolumeWheel}
        className="absolute z-20 rounded-full cursor-ns-resize flex items-center justify-center group"
        style={{
          left: '16.5%',
          top: '67.5%',
          width: '104px',
          height: '104px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Ses | Tıkla: Güç"
      >
        {/* Rotating Ribbed / Knurled Rubber Outer Grip */}
        <div
          className="absolute inset-0 rounded-full shadow-[0_10px_22px_rgba(0,0,0,0.95),inset_0_1px_2px_rgba(255,255,255,0.22)] border border-zinc-600/50"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, #272a32 0deg 4deg, #0d0f13 4deg 9deg)',
            transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
            transition: 'transform 0.05s ease-out',
          }}
        >
          {/* Subtle Volume Position Marker on Knurled Outer Ring */}
          <div className="absolute top-[3px] left-1/2 -translate-x-1/2 w-[3px] h-[6px] rounded-full bg-zinc-200/85" />
        </div>

        {/* Bright Polished Chrome Bezel Ring */}
        <div
          className="relative z-10 w-[78px] h-[78px] rounded-full p-[3.5px] shadow-[0_2px_8px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(255,255,255,0.85)] flex items-center justify-center"
          style={{
            background:
              'conic-gradient(from 35deg, #f4f6fa, #7d838f, #d5dbe6, #4b505b, #eef2f7, #686e7a, #f4f6fa)',
          }}
        >
          {/* Stationary Matte-Black Concave Push Cap with Power Icon */}
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#272a32_0%,#14161b_55%,#0c0d11_100%)] border border-black/80 flex items-center justify-center shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] group-active:scale-[0.97] transition-transform">
            <Power
              className={`w-[22px] h-[22px] transition-all ${
                isPowerOn
                  ? 'text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.65)]'
                  : 'text-zinc-500'
              }`}
              strokeWidth={2.2}
            />
          </div>
        </div>
      </div>

      {/* ======================================================================= */}
      {/* RIGHT LOWER ROTARY KNOB: KNURLED GRIP + CHROME RING + BROWSE / ENTER    */}
      {/* ======================================================================= */}
      <div
        onMouseDown={handleRightKnobMouseDown}
        onWheel={handleRightKnobWheel}
        className="absolute z-20 rounded-full cursor-pointer flex items-center justify-center group"
        style={{
          left: '83.5%',
          top: '67.5%',
          width: '104px',
          height: '104px',
          transform: 'translate(-50%, -50%)',
        }}
        title="Sürükle / Tekerlek: Gezin | Tıkla: Oynat / Seç"
      >
        {/* Rotating Ribbed / Knurled Rubber Outer Grip */}
        <div
          className="absolute inset-0 rounded-full shadow-[0_10px_22px_rgba(0,0,0,0.95),inset_0_1px_2px_rgba(255,255,255,0.22)] border border-zinc-600/50"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, #272a32 0deg 4deg, #0d0f13 4deg 9deg)',
            transform: `rotate(${rightKnobAngle}deg)`,
            transition: 'transform 0.12s ease-out',
          }}
        />

        {/* Bright Polished Chrome Bezel Ring */}
        <div
          className="relative z-10 w-[78px] h-[78px] rounded-full p-[3.5px] shadow-[0_2px_8px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(255,255,255,0.85)] flex items-center justify-center"
          style={{
            background:
              'conic-gradient(from 215deg, #f4f6fa, #7d838f, #d5dbe6, #4b505b, #eef2f7, #686e7a, #f4f6fa)',
          }}
        >
          {/* Stationary Matte-Black Concave Push Cap with BROWSE / ENTER */}
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#272a32_0%,#14161b_55%,#0c0d11_100%)] border border-black/80 flex flex-col items-center justify-center shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] group-active:scale-[0.97] transition-transform">
            <span
              className={`text-[9px] font-bold tracking-[0.06em] leading-tight ${
                isPowerOn ? 'text-white' : 'text-zinc-500'
              }`}
            >
              BROWSE
            </span>
            <span className="w-8 h-[1px] bg-zinc-500/45 my-[2px]" />
            <span
              className={`text-[9px] font-bold tracking-[0.08em] leading-tight ${
                isPowerOn ? 'text-zinc-200' : 'text-zinc-500'
              }`}
            >
              ENTER
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================================= */}
      {/* CONTIGUOUS 6-PRESET MATTE ABS BAR: [ 1 | 2 | 3 🔀 | 4 🔁 | 5 | 6 ]      */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 grid grid-cols-6 bg-[#07080b] p-[1.5px] gap-[1.5px] shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
        style={{
          left: '26.2%',
          top: '62.2%',
          width: '47.6%',
          height: '11.4%',
          borderRadius: '4px 4px 10px 10px',
          clipPath: 'polygon(0% 0%, 100% 0%, 98% 100%, 2% 100%)',
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const isActive =
            isPowerOn && audioState.source === 'radio' && selectedStationIndex === idx;
          return (
            <button
              key={idx}
              onClick={() => {
                if (!isPowerOn) return;
                setActiveScreen('RADIO');
                setIsScreenOff(false);
                audioEngine.selectStation(idx);
              }}
              className={`flex items-center justify-center gap-1 text-[13px] font-bold transition-all cursor-pointer active:brightness-90 ${
                !isPowerOn
                  ? 'bg-gradient-to-b from-[#1c1e24] to-[#121419] text-zinc-500/75'
                  : isActive
                  ? 'bg-gradient-to-b from-[#2b2e37] to-[#191b22] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'bg-gradient-to-b from-[#1d1f25] to-[#121419] hover:from-[#262932] text-zinc-100/95'
              }`}
              title={RADIO_STATIONS[idx]?.name}
            >
              <span>{idx + 1}</span>
              {idx === 2 && <Shuffle className="w-3 h-3 opacity-80" strokeWidth={2.2} />}
              {idx === 3 && <Repeat className="w-3 h-3 opacity-80" strokeWidth={2.2} />}
            </button>
          );
        })}
      </div>

      {/* ======================================================================= */}
      {/* BOTTOM 4-BUTTON MEDIA CONTROL BAR: [ 🔇|| | ◄◄ | ►► | ↩ ]               */}
      {/* ======================================================================= */}
      <div
        className="absolute z-10 grid grid-cols-4 bg-[#07080b] p-[1.5px] gap-[1.5px] shadow-[0_6px_14px_rgba(0,0,0,0.9)]"
        style={{
          left: '30.2%',
          top: '78.2%',
          width: '39.6%',
          height: '11.6%',
          borderRadius: '6px 6px 18px 18px',
          clipPath: 'polygon(0% 0%, 100% 0%, 95.5% 100%, 4.5% 100%)',
        }}
      >
        {/* Button 1: Mute + Play/Pause (🔇 ||) */}
        <button
          onClick={() => {
            if (!isPowerOn) return;
            audioEngine.togglePlay();
            audioEngine.playDeckRotaryTick();
          }}
          className={`flex items-center justify-center gap-1 transition-all cursor-pointer active:brightness-90 ${
            !isPowerOn
              ? 'bg-gradient-to-b from-[#1c1e24] to-[#111318] text-zinc-500/75'
              : 'bg-gradient-to-b from-[#1e2026] to-[#121419] hover:from-[#272a33] text-zinc-100'
          }`}
          title="Sustur / Duraklat / Oynat"
        >
          <VolumeX className="w-3.5 h-3.5" strokeWidth={2.2} />
          {audioState.isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" strokeWidth={2} />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" strokeWidth={2} />
          )}
        </button>

        {/* Button 2: Previous / Seek Back (◄◄) */}
        <button
          onClick={handlePrev}
          className={`flex items-center justify-center transition-all cursor-pointer active:brightness-90 ${
            !isPowerOn
              ? 'bg-gradient-to-b from-[#1c1e24] to-[#111318] text-zinc-500/75'
              : 'bg-gradient-to-b from-[#1e2026] to-[#121419] hover:from-[#272a33] text-zinc-100'
          }`}
          title="Önceki Parça / İstasyon"
        >
          <Rewind className="w-4 h-4 fill-current" strokeWidth={1.8} />
        </button>

        {/* Button 3: Next / Seek Forward (►►) */}
        <button
          onClick={handleNext}
          className={`flex items-center justify-center transition-all cursor-pointer active:brightness-90 ${
            !isPowerOn
              ? 'bg-gradient-to-b from-[#1c1e24] to-[#111318] text-zinc-500/75'
              : 'bg-gradient-to-b from-[#1e2026] to-[#121419] hover:from-[#272a33] text-zinc-100'
          }`}
          title="Sonraki Parça / İstasyon"
        >
          <FastForward className="w-4 h-4 fill-current" strokeWidth={1.8} />
        </button>

        {/* Button 4: Back / Return (↩) */}
        <button
          onClick={handleBack}
          className={`flex items-center justify-center transition-all cursor-pointer active:brightness-90 ${
            !isPowerOn
              ? 'bg-gradient-to-b from-[#1c1e24] to-[#111318] text-zinc-500/75'
              : 'bg-gradient-to-b from-[#1e2026] to-[#121419] hover:from-[#272a33] text-zinc-100'
          }`}
          title="Geri (Önceki Ekran)"
        >
          <CornerDownLeft className="w-4 h-4" strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
};

export default FiatEgeaUnit;
