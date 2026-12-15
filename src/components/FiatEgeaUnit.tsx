/**
 * CompCar Studio - Fiat Egea / Tipo Uconnect 5.0 OEM Component (780x500)
 * Authentic Sculpted Piano-Black Winged Console Architecture:
 * - Curved outward-flaring piano-black (#0B0C0E) chassis with glossy glass reflection & chrome trim accent.
 * - Left curved wing: 3 stacked physical buttons [RADIO], [MEDIA], [PHONE].
 * - Right curved wing: 3 stacked physical buttons [INFO], [A·B·C], [MENU].
 * - Left & Right lower shoulder knurled rotary knobs:
 *   Left: Power icon center + VOLUME arc | Right: BROWSE / ENTER center + TUNE SCROLL arc.
 * - Directly beneath the 5" touchscreen: contiguous 6-preset bar [ 1 | 2 | 3 🔀 | 4 🔁 | 5 | 6 ].
 * - Bottom center 4-button media control block: [ 🔇/⏸ | ⏮ | ⏭ | ↩ (Geri) ].
 */

import React, { useState, useEffect } from 'react';
import {
  Power,
  Shuffle,
  Repeat,
  VolumeX,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  CornerUpLeft,
  Sliders,
  MonitorOff,
  FolderOpen,
  Phone,
  Clock,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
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

export const FiatEgeaUnit: React.FC<FiatEgeaUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeScreen, setActiveScreen] = useState<EgeaScreen>('RADIO');
  const [previousScreen, setPreviousScreen] = useState<EgeaScreen>('RADIO');
  const [isScreenOff, setIsScreenOff] = useState(false);
  const [clockStr, setClockStr] = useState('12:00');

  const selectedStationIndex = audioState.currentStationIndex;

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

  const navigateScreen = (next: EgeaScreen) => {
    if (!isPowerOn) return;
    setIsScreenOff(false);
    if (next !== activeScreen) {
      setPreviousScreen(activeScreen);
      setActiveScreen(next);
    }
  };

  const handleBack = () => {
    if (!isPowerOn) return;
    if (isScreenOff) {
      setIsScreenOff(false);
      return;
    }
    setActiveScreen(previousScreen);
  };

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
      setActiveScreen('RADIO');
    }
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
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

  return (
    /* Sculpted Winged Piano-Black Fiat Egea Chassis */
    <div className="w-[780px] h-[500px] relative select-none font-sans flex items-center justify-center">
      {/* Curved Winged Outer Piano-Black Shell with Chrome Edge Accent */}
      <div
        className="w-full h-full bg-gradient-to-b from-[#17191e] via-[#0B0C0E] to-[#07080a] border-2 border-zinc-500/45 shadow-[0_32px_80px_rgba(0,0,0,0.96)] px-6 py-5 flex flex-col justify-between relative overflow-hidden"
        style={{
          borderRadius: '44px 44px 72px 72px / 32px 32px 64px 64px',
          boxShadow:
            'inset 0 2px 6px rgba(255,255,255,0.14), inset 0 -4px 14px rgba(0,0,0,0.95), 0 28px 70px rgba(0,0,0,0.95)',
        }}
      >
        {/* Piano-Black Glossy Glass Reflection */}
        <div className="absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.02)_28%,transparent_48%,transparent_100%)] pointer-events-none" />

        {/* Subtle Top Chrome Trim Line */}
        <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-transparent via-zinc-300/60 to-transparent pointer-events-none" />

        {/* ========================================================= */}
        {/* UPPER BODY: LEFT CURVED WING + 5" TOUCHSCREEN + RIGHT WING */}
        {/* ========================================================= */}
        <div className="relative z-10 flex items-stretch justify-between gap-4 flex-1 min-h-0">
          {/* LEFT CURVED WING: [RADIO], [MEDIA], [PHONE] */}
          <div className="w-[106px] flex flex-col justify-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                navigateScreen('RADIO');
                audioEngine.selectStation(selectedStationIndex);
              }}
              className={`h-12 rounded-l-2xl rounded-r-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md ${
                activeScreen === 'RADIO' && !isScreenOff
                  ? 'bg-[#1a0b0d] text-red-400 border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'bg-gradient-to-r from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80'
              }`}
            >
              RADIO
            </button>

            <button
              onClick={() => navigateScreen('MEDIA')}
              className={`h-12 rounded-l-2xl rounded-r-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md -ml-1.5 ${
                activeScreen === 'MEDIA' && !isScreenOff
                  ? 'bg-[#1a0b0d] text-red-400 border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'bg-gradient-to-r from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80'
              }`}
            >
              MEDIA
            </button>

            <button
              onClick={() => navigateScreen('PHONE')}
              className={`h-12 rounded-l-2xl rounded-r-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md ${
                activeScreen === 'PHONE' && !isScreenOff
                  ? 'bg-[#1a0b0d] text-red-400 border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'bg-gradient-to-r from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80'
              }`}
            >
              PHONE
            </button>
          </div>

          {/* CENTER: 5-INCH UCONNECT TOUCHSCREEN + CONTIGUOUS 6-PRESET BAR */}
          <div className="flex-1 flex flex-col justify-between gap-2.5 min-w-0">
            {/* 5" Uconnect Display */}
            <div className="flex-1 bg-[#0b0d10] rounded-xl border-[3px] border-[#262932] shadow-[inset_0_2px_14px_rgba(0,0,0,0.95)] p-3.5 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.16)_0%,transparent_72%)] pointer-events-none" />

              {!isPowerOn ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-1">
                  <span className="text-2xl font-mono text-zinc-700 tracking-widest">{clockStr}</span>
                  <span className="text-[10px] font-mono text-zinc-700 tracking-widest">
                    FIAT UCONNECT 5.0
                  </span>
                </div>
              ) : isScreenOff ? (
                <div
                  onClick={() => setIsScreenOff(false)}
                  className="flex-1 flex flex-col items-center justify-center cursor-pointer gap-1"
                >
                  <span className="text-xl font-mono text-zinc-700">{clockStr}</span>
                  <span className="text-[10px] font-mono text-zinc-600">
                    EKRAN KAPALI (AÇMAK İÇİN DOKUNUN)
                  </span>
                </div>
              ) : (
                <>
                  {/* Top Uconnect Status Strip */}
                  <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-300 border-b border-zinc-800 pb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-red-500 font-black tracking-wider">FIAT</span>
                      <span className="text-zinc-400">
                        {activeScreen === 'RADIO'
                          ? 'FM RADYO'
                          : activeScreen === 'MEDIA'
                          ? 'MEDYA'
                          : activeScreen === 'PHONE'
                          ? 'TELEFON'
                          : activeScreen === 'INFO'
                          ? 'BİLGİ'
                          : 'AYARLAR'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-zinc-300">
                      <span>{clockStr}</span>
                      <span className="text-zinc-600">|</span>
                      <span>24°C</span>
                      <span className="text-zinc-600">|</span>
                      <span className="text-red-400">V{Math.round(audioState.volume * 38)}</span>
                    </div>
                  </div>

                  {/* Center Screen Content */}
                  <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center py-1 min-h-0">
                    {activeScreen === 'RADIO' && (
                      audioState.source === 'radio' ? (
                        <>
                          <div className="text-3xl font-black text-white tracking-tight w-full max-w-[400px]">
                            <MarqueeText text={currentStation?.name || 'POWER FM'} />
                          </div>
                          <div className="text-base font-mono font-bold text-red-400 mt-0.5">
                            {currentStation?.frequency || '100.0'} MHz FM
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-1 w-full max-w-[390px]">
                            <MarqueeText text={currentStation?.rdsText || 'Uconnect RDS'} />
                          </div>
                        </>
                      ) : (
                        <button
                          onClick={() => audioEngine.selectStation(selectedStationIndex)}
                          className="px-4 py-2 rounded-xl bg-red-600/25 hover:bg-red-600/35 border border-red-500 text-white text-xs font-bold cursor-pointer"
                        >
                          FM Radyoyu Başlat ({currentStation?.frequency} MHz)
                        </button>
                      )
                    )}

                    {activeScreen === 'MEDIA' && (
                      audioState.source === 'local' ? (
                        <>
                          <div className="text-2xl font-black text-white w-full max-w-[400px]">
                            <MarqueeText text={audioState.trackTitle || 'Yerel Parça'} />
                          </div>
                          <div className="text-xs text-red-400 mt-0.5 w-full max-w-[390px]">
                            <MarqueeText
                              text={`${audioState.artist || 'Sanatçı'} • ${audioState.album || 'USB'}`}
                            />
                          </div>
                          <div className="text-xs font-mono text-zinc-400 mt-1">
                            {Math.floor(audioState.currentTime / 60)}:
                            {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                            {Math.floor(audioState.duration / 60)}:
                            {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-sm font-bold text-zinc-300">USB / AUX BEKLENİYOR</span>
                          <button
                            onClick={onOpenLoader}
                            className="px-3.5 py-1.5 rounded-lg bg-red-600/25 hover:bg-red-600/35 border border-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Müzik Dosyası Seç</span>
                          </button>
                        </div>
                      )
                    )}

                    {activeScreen === 'PHONE' && (
                      <div className="flex flex-col items-center gap-1.5 animate-fadeIn">
                        <Phone className="w-8 h-8 text-red-400" />
                        <div className="text-sm font-bold text-white">Uconnect Bluetooth Hands-Free</div>
                        <div className="text-[11px] font-mono text-zinc-400">
                          Telefon bağlı değil &bull; Ses akışı hazır
                        </div>
                      </div>
                    )}

                    {activeScreen === 'INFO' && (
                      <div className="w-full grid grid-cols-2 gap-2 text-left animate-fadeIn">
                        <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-red-400 font-bold">AKTİF KAYNAK</div>
                          <div className="text-sm font-bold text-white mt-0.5 truncate">
                            {audioState.source === 'radio'
                              ? currentStation?.name
                              : audioState.source === 'local'
                              ? audioState.trackTitle
                              : 'Bekleme'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-red-400 font-bold">DSP / EKOLAYZER</div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            {audioState.currentPreset} &bull; {audioState.loudness ? 'LOUD ON' : 'FLAT'}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeScreen === 'MENU' && (
                      <div className="w-full grid grid-cols-2 gap-2 text-left animate-fadeIn">
                        <div className="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800">
                          <div className="text-[10px] font-mono text-red-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>SAAT: {clockStr}</span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 mt-1">
                            Balans:{' '}
                            {Math.abs(audioState.balance) < 0.05
                              ? 'ORTA'
                              : audioState.balance < 0
                              ? `L ${Math.round(Math.abs(audioState.balance) * 100)}%`
                              : `R ${Math.round(audioState.balance * 100)}%`}
                          </div>
                          <input
                            type="range"
                            min="-1"
                            max="1"
                            step="0.05"
                            value={audioState.balance}
                            onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
                            className="w-full h-1 bg-zinc-700 rounded appearance-none cursor-pointer accent-red-500 mt-1"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <button
                            onClick={() => audioEngine.setLoudness(!audioState.loudness)}
                            className={`flex-1 px-2.5 rounded-lg border text-[11px] font-bold flex items-center justify-between cursor-pointer ${
                              audioState.loudness
                                ? 'bg-red-950/60 border-red-500 text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                            }`}
                          >
                            <span>Loudness</span>
                            <span>{audioState.loudness ? 'AÇIK' : 'KAPALI'}</span>
                          </button>
                          <div className="flex gap-1.5 flex-1">
                            <button
                              onClick={onOpenEqualizer}
                              className="flex-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Sliders className="w-3 h-3 text-red-400" />
                              <span>EQ</span>
                            </button>
                            <button
                              onClick={() => setIsScreenOff(true)}
                              className="flex-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-zinc-300 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <MonitorOff className="w-3 h-3 text-red-400" />
                              <span>KAPAT</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Contiguous 6-Preset Bar Directly Under Touchscreen: [ 1 | 2 | 3 🔀 | 4 🔁 | 5 | 6 ] */}
            <div className="h-9 rounded-lg bg-gradient-to-b from-[#1e2026] to-[#111317] border border-zinc-700/80 grid grid-cols-6 divide-x divide-zinc-800 overflow-hidden shadow">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const isActive =
                  audioState.source === 'radio' && selectedStationIndex === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!isPowerOn) return;
                      setActiveScreen('RADIO');
                      audioEngine.selectStation(idx);
                    }}
                    className={`font-mono text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-red-950/70 text-red-400'
                        : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-white'
                    }`}
                    title={RADIO_STATIONS[idx]?.name}
                  >
                    <span>{idx + 1}</span>
                    {idx === 2 && <Shuffle className="w-3 h-3 opacity-65" />}
                    {idx === 3 && <Repeat className="w-3 h-3 opacity-65" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT CURVED WING: [INFO], [A·B·C], [MENU] */}
          <div className="w-[106px] flex flex-col justify-center gap-2.5 shrink-0">
            <button
              onClick={() => navigateScreen('INFO')}
              className={`h-12 rounded-r-2xl rounded-l-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md ${
                activeScreen === 'INFO' && !isScreenOff
                  ? 'bg-[#1a0b0d] text-red-400 border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'bg-gradient-to-l from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80'
              }`}
            >
              INFO
            </button>

            <button
              onClick={() => isPowerOn && onOpenLoader()}
              className="h-12 rounded-r-2xl rounded-l-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md -mr-1.5 bg-gradient-to-l from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80"
              title="Kaynak / Parça Listesi (A·B·C)"
            >
              A&bull;B&bull;C
            </button>

            <button
              onClick={() => navigateScreen('MENU')}
              className={`h-12 rounded-r-2xl rounded-l-md border text-[11px] font-mono font-bold tracking-wider transition-all cursor-pointer shadow-md ${
                activeScreen === 'MENU' && !isScreenOff
                  ? 'bg-[#1a0b0d] text-red-400 border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'bg-gradient-to-l from-[#1c1e24] to-[#111317] hover:from-[#252830] text-zinc-200 border-zinc-700/80'
              }`}
            >
              MENU
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* LOWER SHOULDERS: DUAL KNURLED ROTARIES + 4-BUTTON CENTER  */}
        {/* ========================================================= */}
        <div className="relative z-10 flex items-end justify-between px-4 pt-3 mt-1">
          {/* Left Shoulder Knurled Rotary: Power Center + VOLUME Arc */}
          <div className="flex flex-col items-center">
            <span className="text-[8.5px] font-mono tracking-[0.25em] text-zinc-400 mb-1">
              VOLUME
            </span>
            <div
              onMouseDown={handleLeftKnobMouseDown}
              onWheel={handleVolumeWheel}
              className="w-[74px] h-[74px] rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-800 border-2 border-zinc-400/80 shadow-[0_8px_20px_rgba(0,0,0,0.95)] cursor-ns-resize flex items-center justify-center relative"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                transition: 'transform 0.05s ease-out',
              }}
              title="Sürükle / Tekerlek: Ses | Tıkla: Güç"
            >
              <div className="absolute inset-1 rounded-full border-2 border-dashed border-zinc-500/50 pointer-events-none" />
              <div className="w-[46px] h-[46px] rounded-full bg-[#111216] border border-zinc-600 flex items-center justify-center shadow-inner">
                <Power className={`w-4 h-4 ${isPowerOn ? 'text-red-400' : 'text-zinc-600'}`} />
              </div>
              <div className="absolute top-1.5 w-1 h-2 bg-zinc-200 rounded-full pointer-events-none" />
            </div>
          </div>

          {/* Bottom Center 4-Button Media Control Block: [ 🔇/⏸ | ⏮ | ⏭ | ↩ ] */}
          <div className="mb-2 h-11 w-[260px] rounded-xl bg-gradient-to-b from-[#1e2026] to-[#101216] border border-zinc-700/80 grid grid-cols-4 divide-x divide-zinc-800 overflow-hidden shadow-lg">
            <button
              onClick={() => isPowerOn && audioEngine.togglePlay()}
              className="flex items-center justify-center text-zinc-200 hover:text-red-400 hover:bg-zinc-800/70 transition-colors cursor-pointer"
              title="Duraklat / Oynat / Sustur"
            >
              {audioState.volume === 0 ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : audioState.isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={handlePrev}
              className="flex items-center justify-center text-zinc-200 hover:text-white hover:bg-zinc-800/70 transition-colors cursor-pointer"
              title="Önceki Parça / İstasyon"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={handleNext}
              className="flex items-center justify-center text-zinc-200 hover:text-white hover:bg-zinc-800/70 transition-colors cursor-pointer"
              title="Sonraki Parça / İstasyon"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={handleBack}
              className="flex items-center justify-center text-zinc-200 hover:text-red-400 hover:bg-zinc-800/70 transition-colors cursor-pointer"
              title="Geri (Önceki Ekran)"
            >
              <CornerUpLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Right Shoulder Knurled Rotary: BROWSE / ENTER Center + TUNE SCROLL Arc */}
          <div className="flex flex-col items-center">
            <span className="text-[8.5px] font-mono tracking-[0.2em] text-zinc-400 mb-1">
              TUNE SCROLL
            </span>
            <div
              onMouseDown={handleRightKnobMouseDown}
              onWheel={handleRightKnobWheel}
              className="w-[74px] h-[74px] rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-800 border-2 border-zinc-400/80 shadow-[0_8px_20px_rgba(0,0,0,0.95)] cursor-pointer flex items-center justify-center relative"
              title="Sürükle / Tekerlek: Gezin | Tıkla: Oynat / Seç"
            >
              <div className="absolute inset-1 rounded-full border-2 border-dashed border-zinc-500/50 pointer-events-none" />
              <div className="w-[48px] h-[48px] rounded-full bg-[#111216] border border-zinc-600 flex flex-col items-center justify-center shadow-inner text-[7px] font-mono font-bold text-zinc-200 leading-tight text-center">
                <span>BROWSE</span>
                <span className="text-zinc-400">ENTER</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FiatEgeaUnit;
