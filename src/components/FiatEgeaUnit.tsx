/**
 * CompCar Studio - Fiat Egea / Tipo Uconnect 5.0 LIVE Component (780x580)
 * Double-DIN Touchscreen & Physical Flanking Button Car Head Unit:
 * - Anthracite/matte-black Uconnect bezel with flanking physical keys:
 *   Left: RADIO, MEDIA, PHONE | Right: MORE, SCREEN OFF, BROWSE/ENTER.
 * - Top status strip with live clock (HH:mm) and exterior temperature (24°C).
 * - Full MORE screen (Clock, System Info, Audio Balance/Loudness/EQ, Screen Off).
 * - Active Prev (SkipBack) & Next (SkipForward) controls + drag/wheel rotary knobs.
 * - Calibrated flex layout strictly locked to 580px whether the 12V/USB lower console drawer is open or closed.
 */

import React, { useState, useEffect } from 'react';
import {
  Radio,
  Music,
  Phone,
  Sliders,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronDown,
  ChevronUp,
  Usb,
  Zap,
  Power,
  Volume2,
  MonitorOff,
  MoreHorizontal,
  Clock,
  FolderOpen,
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

type UconnectTab = 'RADIO' | 'MEDIA' | 'PHONE' | 'MORE';

export const FiatEgeaUnit: React.FC<FiatEgeaUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeTab, setActiveTab] = useState<UconnectTab>('RADIO');
  const [isConsoleDrawerOpen, setIsConsoleDrawerOpen] = useState(false);
  const [isScreenOff, setIsScreenOff] = useState(false);
  const [clockStr, setClockStr] = useState('12:00');

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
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

  const handleNext = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      audioEngine.nextStation();
      setActiveTab('RADIO');
    }
  };

  const handlePrev = () => {
    if (!isPowerOn) return;
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      audioEngine.prevStation();
      setActiveTab('RADIO');
    }
  };

  // Left Volume Rotary: Drag/Wheel for Volume, Clean click for Mute/Unmute
  const handleVolumeKnobMouseDown = (e: React.MouseEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    const startY = e.clientY;
    const startVol = audioEngine.getState().volume;
    let dragged = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      if (Math.abs(deltaY) > 4) dragged = true;
      if (dragged) {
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
      if (!dragged) {
        const cur = audioEngine.getState().volume;
        audioEngine.setVolume(cur === 0 ? 0.35 : 0);
        audioEngine.playDeckRotaryTick();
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

  // Right Browse/Enter Rotary: Wheel for Prev/Next, Click for Play/Pause
  const handleBrowseWheel = (e: React.WheelEvent) => {
    if (!isPowerOn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.deltaY < 0) handleNext();
    else handlePrev();
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex] || RADIO_STATIONS[0];

  return (
    <div className="w-[780px] h-[580px] flex flex-col gap-2 select-none relative overflow-hidden">
      {/* ========================================================= */}
      {/* 1. MAIN UCONNECT 5.0 LIVE HEAD UNIT (FLEXES TO FILL 580px) */}
      {/* ========================================================= */}
      <div
        className="w-full flex-1 min-h-0 bg-[#1a1b1e] rounded-3xl border-4 border-[#2b2d33] p-4 shadow-[0_25px_60px_rgba(0,0,0,0.95)] flex flex-col justify-between transition-all duration-300"
        style={{
          boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
        }}
      >
        {/* Top Header: FIAT Emblem, Live Clock & Power */}
        <div className="flex items-center justify-between px-2 pb-1.5 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-widest text-red-500 font-sans">
              FIAT
            </span>
            <span className="text-[10px] font-mono text-zinc-400 font-bold">
              Uconnect&trade; 5.0 LIVE
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-zinc-400">
              {clockStr} &bull; 24°C
            </span>
            <button
              onClick={() => onTogglePower && onTogglePower()}
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                isPowerOn
                  ? 'bg-red-950 text-red-400 border-red-600 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                  : 'bg-zinc-800 text-zinc-500 border-zinc-700'
              }`}
              title="Aç / Kapat"
            >
              <Power className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center Section: Left Physical Keys + 5" Touchscreen + Right Physical Keys */}
        <div className="flex items-stretch gap-3 my-2 flex-1 min-h-0">
          {/* Left Side Physical Keys (RADIO, MEDIA, PHONE + Left Volume Knob) */}
          <div className="w-[96px] flex flex-col justify-between shrink-0">
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => {
                  if (!isPowerOn) return;
                  setIsScreenOff(false);
                  setActiveTab('RADIO');
                  audioEngine.selectStation(selectedStationIndex);
                }}
                className={`h-9 rounded-lg text-[10px] font-mono font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'RADIO' && !isScreenOff
                    ? 'bg-red-600/25 text-red-400 border-red-500 shadow'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>RADIO</span>
              </button>

              <button
                onClick={() => {
                  if (!isPowerOn) return;
                  setIsScreenOff(false);
                  setActiveTab('MEDIA');
                }}
                className={`h-9 rounded-lg text-[10px] font-mono font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'MEDIA' && !isScreenOff
                    ? 'bg-red-600/25 text-red-400 border-red-500 shadow'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>MEDIA</span>
              </button>

              <button
                onClick={() => {
                  if (!isPowerOn) return;
                  setIsScreenOff(false);
                  setActiveTab('PHONE');
                }}
                className={`h-9 rounded-lg text-[10px] font-mono font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'PHONE' && !isScreenOff
                    ? 'bg-red-600/25 text-red-400 border-red-500 shadow'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>PHONE</span>
              </button>
            </div>

            {/* Left Volume Rotary Knob */}
            <div className="flex flex-col items-center gap-1 pt-2">
              <div
                onMouseDown={handleVolumeKnobMouseDown}
                onWheel={handleVolumeWheel}
                className="w-14 h-14 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-ns-resize flex items-center justify-center hover:border-red-500 transition-colors relative"
                style={{
                  transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                  transition: 'transform 0.05s ease-out',
                }}
                title="Sürükle / Tekerlek: Ses | Tıkla: Sessiz"
              >
                <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                  <Volume2 className="w-3.5 h-3.5 text-zinc-300" />
                </div>
                <div className="absolute top-1 w-1 h-2 bg-red-500 rounded-full pointer-events-none" />
              </div>
              <span className="text-[9px] font-mono text-zinc-400">
                VOL {Math.round(audioState.volume * 38)}
              </span>
            </div>
          </div>

          {/* 5-Inch Fiat Uconnect Touchscreen Display */}
          <div className="flex-1 min-w-0 bg-[#0c0d0f] rounded-2xl border-2 border-zinc-800 p-3.5 shadow-inner flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.16)_0%,transparent_70%)] pointer-events-none" />

            {!isPowerOn ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-1">
                <span className="text-2xl font-mono text-zinc-700 tracking-widest">{clockStr}</span>
                <span className="text-zinc-700 font-mono text-[10px] tracking-widest">
                  -- UCONNECT 5.0 OFF --
                </span>
              </div>
            ) : isScreenOff ? (
              <div
                onClick={() => setIsScreenOff(false)}
                className="flex-1 flex flex-col items-center justify-center cursor-pointer gap-1"
                title="Ekranı Açmak İçin Tıklayın"
              >
                <span className="text-xl font-mono text-zinc-700">{clockStr}</span>
                <span className="text-[10px] font-mono text-zinc-600">
                  EKRAN KAPALI (AÇMAK İÇİN DOKUNUN)
                </span>
              </div>
            ) : (
              <>
                {/* Uconnect Top Status Strip */}
                <div className="flex items-center justify-between text-zinc-400 text-[11px] font-mono border-b border-zinc-800/80 pb-1 z-10 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-red-500 tracking-wider">
                      {activeTab === 'RADIO'
                        ? 'FM RADYO'
                        : activeTab === 'MEDIA'
                        ? 'MEDYA ÇALAR'
                        : activeTab === 'PHONE'
                        ? 'TELEFON BT'
                        : 'DAHA FAZLA'}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300">
                      RDS AF
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-zinc-300">
                    <span>{clockStr}</span>
                    <span className="text-zinc-500">|</span>
                    <span>24°C</span>
                  </div>
                </div>

                {/* Display Center Body */}
                <div className="flex-1 flex flex-col justify-center items-center text-center py-1.5 z-10 w-full min-h-0">
                  {activeTab === 'RADIO' && (
                    audioState.source === 'radio' ? (
                      <>
                        <div className="text-3xl font-black font-sans tracking-tight text-white drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] w-full max-w-[440px]">
                          <MarqueeText text={currentStation?.name || 'POWER FM'} />
                        </div>
                        <div className="text-lg font-mono font-bold text-red-400 mt-0.5">
                          {currentStation?.frequency || '100.0'} MHz
                        </div>
                        <div className="text-xs font-sans text-zinc-400 mt-1 w-full max-w-[420px]">
                          <MarqueeText text={currentStation?.rdsText || 'Fiat Uconnect Canlı Radyo'} />
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="text-lg font-bold text-zinc-300">FM RADYO HAZIR</div>
                        <button
                          onClick={() => audioEngine.selectStation(selectedStationIndex)}
                          className="px-3.5 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/40 border border-red-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Yayını Başlat ({currentStation?.frequency} MHz)
                        </button>
                      </div>
                    )
                  )}

                  {activeTab === 'MEDIA' && (
                    audioState.source === 'local' ? (
                      <>
                        <div className="text-2xl font-black font-sans text-white w-full max-w-[420px]">
                          <MarqueeText text={audioState.trackTitle || 'Yerel Parça'} />
                        </div>
                        <div className="text-sm font-sans text-red-400 mt-0.5 w-full max-w-[420px]">
                          <MarqueeText
                            text={`${audioState.artist || 'Bilinmeyen Sanatçı'} • ${audioState.album || 'Yerel Medya'}`}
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
                        <div className="text-lg font-bold text-zinc-300">CİHAZ BAĞLI DEĞİL</div>
                        <button
                          onClick={onOpenLoader}
                          className="px-3.5 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/40 border border-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>USB / MP3 Yükle</span>
                        </button>
                      </div>
                    )
                  )}

                  {activeTab === 'PHONE' && (
                    <div className="flex flex-col items-center gap-2 animate-fadeIn">
                      <div className="w-12 h-12 rounded-full bg-red-950/60 border border-red-500/40 flex items-center justify-center text-red-400">
                        <Phone className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-bold text-white">Uconnect Bluetooth Hands-Free</div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        Eşleşmiş telefon yok &bull; Medya akışı USB / FM üzerinden aktif
                      </div>
                    </div>
                  )}

                  {activeTab === 'MORE' && (
                    <div className="w-full grid grid-cols-2 gap-2 text-left animate-fadeIn">
                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800">
                        <div className="text-[10px] font-mono text-red-400 font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>SAAT &amp; SİSTEM</span>
                        </div>
                        <div className="text-lg font-mono font-black text-white mt-0.5">
                          {clockStr}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">
                          Uconnect 5.0 • DSP v3.5
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-zinc-300 font-bold">Balans L/R</span>
                          <span className="text-red-400">
                            {Math.abs(audioState.balance) < 0.05
                              ? 'ORTA'
                              : audioState.balance < 0
                              ? `L ${Math.round(Math.abs(audioState.balance) * 100)}%`
                              : `R ${Math.round(audioState.balance * 100)}%`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="-1"
                          max="1"
                          step="0.05"
                          value={audioState.balance}
                          onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
                          className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-red-500 mt-1"
                        />
                      </div>

                      <button
                        onClick={() => audioEngine.setLoudness(!audioState.loudness)}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                          audioState.loudness
                            ? 'bg-red-950/60 border-red-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <span>Loudness</span>
                        <span className="text-[10px] font-mono">
                          {audioState.loudness ? 'AÇIK' : 'KAPALI'}
                        </span>
                      </button>

                      <div className="flex gap-1.5">
                        <button
                          onClick={onOpenEqualizer}
                          className="flex-1 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5 text-red-400" />
                          <span>EQ</span>
                        </button>
                        <button
                          onClick={() => setIsScreenOff(true)}
                          className="flex-1 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <MonitorOff className="w-3.5 h-3.5 text-red-400" />
                          <span>KAPAT</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom 5 Soft Preset Buttons */}
                <div className="grid grid-cols-5 gap-1.5 z-10 border-t border-zinc-800/80 pt-1.5 font-mono text-xs shrink-0">
                  {RADIO_STATIONS.slice(0, 5).map((st, i) => (
                    <button
                      key={st.id}
                      onClick={() => {
                        setActiveTab('RADIO');
                        audioEngine.selectStation(i);
                      }}
                      className={`p-1 rounded-lg border text-center transition-all cursor-pointer ${
                        selectedStationIndex === i && audioState.source === 'radio'
                          ? 'bg-red-950/80 border-red-500 text-white font-bold shadow'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-[9.5px] text-red-400 font-bold">{st.frequency}</div>
                      <div className="text-[10px] truncate font-sans">{st.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Right Side Physical Keys (MORE, SCREEN OFF, EQ + Right Browse/Enter Knob) */}
          <div className="w-[96px] flex flex-col justify-between shrink-0">
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => {
                  if (!isPowerOn) return;
                  setIsScreenOff(false);
                  setActiveTab('MORE');
                }}
                className={`h-9 rounded-lg text-[10px] font-mono font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'MORE' && !isScreenOff
                    ? 'bg-red-600/25 text-red-400 border-red-500 shadow'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
                <span>MORE</span>
              </button>

              <button
                onClick={() => isPowerOn && setIsScreenOff(!isScreenOff)}
                className={`h-9 rounded-lg text-[9.5px] font-mono font-bold border transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  isScreenOff
                    ? 'bg-red-600/25 text-red-400 border-red-500'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
                title="Ekranı Kapat / Aç (Müzik Çalmaya Devam Eder)"
              >
                <MonitorOff className="w-3 h-3" />
                <span>SCR OFF</span>
              </button>

              <button
                onClick={() => isPowerOn && onOpenEqualizer()}
                className="h-9 rounded-lg text-[10px] font-mono font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-red-400 border border-zinc-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-red-400" />
                <span>SES DSP</span>
              </button>
            </div>

            {/* Right Browse / Enter Rotary Knob */}
            <div className="flex flex-col items-center gap-1 pt-2">
              <div
                onClick={() => isPowerOn && audioEngine.togglePlay()}
                onWheel={handleBrowseWheel}
                className="w-14 h-14 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center hover:border-red-500 transition-colors"
                title="Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
              >
                <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                  {audioState.isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-red-400" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-zinc-300" />
                  )}
                </div>
              </div>
              <span className="text-[8.5px] font-mono text-zinc-400">BROWSE / ENT</span>
            </div>
          </div>
        </div>

        {/* Bottom Physical Playback Bar (Prev, Play/Pause, Next, Lower Console Toggle) */}
        <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              className="px-3 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center gap-1 text-[10px] font-mono font-bold shadow cursor-pointer"
              title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
            >
              <SkipBack className="w-3.5 h-3.5 text-red-400" />
              <span>PREV</span>
            </button>

            <button
              onClick={() => isPowerOn && audioEngine.togglePlay()}
              className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 flex items-center justify-center shadow cursor-pointer"
              title="Oynat / Duraklat"
            >
              {audioState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              onClick={handleNext}
              className="px-3 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center gap-1 text-[10px] font-mono font-bold shadow cursor-pointer"
              title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
            >
              <span>NEXT</span>
              <SkipForward className="w-3.5 h-3.5 text-red-400" />
            </button>
          </div>

          <button
            onClick={() => setIsConsoleDrawerOpen(!isConsoleDrawerOpen)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            title="Alt 12V / USB Konsol Çekmecesini Aç / Kapat"
          >
            <span>ALT 12V / USB KONSOL</span>
            {isConsoleDrawerOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-red-400" />
            )}
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. RETRACTABLE LOWER CONSOLE DRAWER (FITS STRICT 580px)   */}
      {/* ========================================================= */}
      {isConsoleDrawerOpen && (
        <div className="w-full h-[88px] shrink-0 bg-gradient-to-b from-[#131416] to-[#0a0b0d] rounded-2xl border-2 border-zinc-700/80 px-4 py-2.5 shadow-xl flex items-center justify-between animate-fadeIn">
          <div
            onClick={() => isPowerOn && onOpenLoader()}
            className="group flex-1 max-w-[280px] h-14 bg-zinc-900/90 rounded-xl border border-zinc-700/80 hover:border-red-500/80 p-2.5 flex items-center gap-3 cursor-pointer transition-all shadow-inner"
            title="USB Bellek Tak / Şarkı Yükle"
          >
            <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center group-hover:bg-red-950/60 group-hover:text-red-400 text-zinc-400 transition-colors">
              <Usb className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-200 group-hover:text-red-400 transition-colors">
                USB 2.0 PORT (5V 1.5A)
              </div>
              <div className="text-[10px] text-zinc-500 font-mono">
                {audioState.source === 'local' ? 'MEDYA YÜKLÜ' : 'MÜZİK YÜKLEMEK İÇİN TIKLAYIN'}
              </div>
            </div>
          </div>

          <div
            onClick={() => isPowerOn && onOpenLoader()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 cursor-pointer hover:border-zinc-500"
            title="AUX 3.5mm Girişi"
          >
            <div className="w-4 h-4 rounded-full bg-zinc-950 border-2 border-zinc-600 shadow-inner" />
            <span className="text-[11px] font-mono text-zinc-400">AUX IN 3.5MM</span>
          </div>

          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700">
            <div className="w-9 h-9 rounded-full bg-zinc-950 border-2 border-zinc-600 flex items-center justify-center text-amber-500">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-300">12V 180W MAX</div>
              <div className="text-[10px] text-zinc-500 font-mono">GÜÇ SOKETİ</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FiatEgeaUnit;
