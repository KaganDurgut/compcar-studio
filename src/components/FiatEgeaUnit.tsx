/**
 * CompCar Studio - Fiat Egea Uconnect 5.0 LIVE Component
 * Double-DIN Touchscreen & Physical Button Car Head Unit.
 * Strict Architecture Requirements:
 * - Fiat dark red & matte black dashboard infotainment UI with physical buttons and preset stations.
 * - Optional lower console drawer (12V socket / USB port) that collapses seamlessly.
 * - Dual physical rotary dials for Volume and Tune/Scroll.
 * - Standby State: "CİHAZ BAĞLI DEĞİL" / "FM 87.5".
 */

import React, { useState, useEffect } from 'react';
import {
  Radio,
  Music,
  Compass,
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

export const FiatEgeaUnit: React.FC<FiatEgeaUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'RADIO' | 'MEDIA' | 'MORE'>('RADIO');
  const [isConsoleDrawerOpen, setIsConsoleDrawerOpen] = useState(false);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source === 'local') {
        setActiveTab('MEDIA');
      } else if (s.source === 'radio') {
        setActiveTab('RADIO');
      }
    });
    return () => unsub();
  }, []);

  const handleNextStation = () => {
    const nextIdx = (selectedStationIndex + 1) % RADIO_STATIONS.length;
    setSelectedStationIndex(nextIdx);
    const station = RADIO_STATIONS[nextIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    setActiveTab('RADIO');
  };

  const handlePrevStation = () => {
    const prevIdx = (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    setSelectedStationIndex(prevIdx);
    const station = RADIO_STATIONS[prevIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
    setActiveTab('RADIO');
  };

  const handleNext = () => {
    if (audioState.source === 'local') {
      if (onNextTrack) onNextTrack();
    } else {
      handleNextStation();
    }
  };

  const handlePrev = () => {
    if (audioState.source === 'local') {
      if (onPrevTrack) onPrevTrack();
    } else {
      handlePrevStation();
    }
  };

  const handleVolumeWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = 0.02; // ±2% step
    const delta = e.deltaY < 0 ? step : -step;
    const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
    if (nextVol !== audioState.volume) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  return (
    <div className="w-[780px] h-[580px] flex flex-col justify-between select-none relative">
      {/* ========================================================= */}
      {/* 1. MAIN UCONNECT 5.0 LIVE HEAD UNIT (DARK RED & MATTE)    */}
      {/* ========================================================= */}
      <div
        className={`w-full bg-[#1b1c1e] rounded-3xl border-4 border-[#2c2e33] p-5 shadow-[0_25px_60px_rgba(0,0,0,0.95)] flex flex-col justify-between transition-all duration-300 ${
          isConsoleDrawerOpen ? 'h-[470px]' : 'h-[540px]'
        }`}
        style={{
          boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.08), 0 20px 45px rgba(0,0,0,0.9)',
        }}
      >
        {/* Top Header: FIAT Emblem & Status */}
        <div className="flex items-center justify-between px-2 pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-widest text-red-500 font-sans">
              FIAT
            </span>
            <span className="text-[10px] font-mono text-zinc-400 font-bold">
              Uconnect&trade; 5.0 LIVE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500">BLUETOOTH AUDIO</span>
            <button
              onClick={() => onTogglePower && onTogglePower()}
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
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

        {/* Center Section: Dual Physical Rotary Knobs + 5" Touchscreen */}
        <div className="flex items-center gap-4 my-2">
          {/* Left Rotary Knob (Volume / Mute & Wheel Control) */}
          <div className="flex flex-col items-center gap-1">
            <div
              onClick={() => audioEngine.setVolume(audioState.volume === 0 ? 0.15 : 0)}
              onWheel={handleVolumeWheel}
              className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center hover:border-red-500 transition-colors relative"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
                transition: 'transform 0.05s ease-out',
              }}
              title="Tıkla: Sessiz/Aç | Tekerlek: Sesi Ayarla (±2)"
            >
              <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                <Volume2 className="w-4 h-4 text-zinc-300" />
              </div>
              <div className="absolute top-1 w-1 h-2 bg-red-500 rounded-full pointer-events-none" />
            </div>
            <span className="text-[9px] font-mono text-zinc-400">
              VOL {Math.round(audioState.volume * 38)}
            </span>
          </div>

          {/* 5-Inch Fiat Uconnect Dark Red Display */}
          <div className="flex-1 h-[270px] bg-[#0c0d0f] rounded-2xl border-2 border-zinc-800 p-4 shadow-inner flex flex-col justify-between relative overflow-hidden">
            {/* Subtle Red Ambient Backlight Glow */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.15)_0%,transparent_70%)] pointer-events-none" />

            {isPowerOn ? (
              <>
                {/* Uconnect Top Bar */}
                <div className="flex items-center justify-between text-zinc-400 text-xs font-mono border-b border-zinc-800/80 pb-1 z-10">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-red-500 tracking-wider">
                      {activeTab === 'RADIO' ? 'FM RADYO' : 'MEDYA ÇALAR'}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300">
                      RDS AF
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-zinc-300 font-mono">VOL {Math.round(audioState.volume * 38)}</span>
                    <span className="text-zinc-400">24°C</span>
                  </div>
                </div>

                {/* Display Center Information Body */}
                <div className="flex-1 flex flex-col justify-center items-center text-center py-2 z-10 w-full">
                  {activeTab === 'RADIO' && audioState.source === 'radio' ? (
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
                  ) : activeTab === 'MEDIA' && audioState.source === 'local' ? (
                    <>
                      <div className="text-2xl font-black font-sans text-white w-full max-w-[420px]">
                        <MarqueeText text={audioState.trackTitle || 'Yerel Parça'} />
                      </div>
                      <div className="text-sm font-sans text-red-400 mt-0.5 w-full max-w-[420px]">
                        <MarqueeText text={`${audioState.artist || 'Bilinmeyen Sanatçı'} • ${audioState.album || 'Yerel Medya'}`} />
                      </div>
                      <div className="text-xs font-mono text-zinc-500 mt-1">
                        {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                        {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </>
                  ) : (
                    // Standby state
                    <div className="flex flex-col items-center">
                      <div className="text-xl font-bold font-sans tracking-wide text-zinc-400">
                        CİHAZ BAĞLI DEĞİL
                      </div>
                      <span className="text-xs font-mono text-zinc-600 mt-1">
                        FM RADYO SEÇİN VEYA USB TAKIN
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom 5 Soft Buttons (Presets) */}
                <div className="grid grid-cols-5 gap-1.5 z-10 border-t border-zinc-800/80 pt-2 font-mono text-xs">
                  {RADIO_STATIONS.slice(0, 5).map((st, i) => (
                    <button
                      key={st.id}
                      onClick={() => {
                        setSelectedStationIndex(i);
                        setActiveTab('RADIO');
                        audioEngine.playRadioStream(st.streamUrl, st.name, st.frequency);
                      }}
                      className={`p-1.5 rounded-lg border text-center transition-all ${
                        selectedStationIndex === i && activeTab === 'RADIO'
                          ? 'bg-red-950/80 border-red-500 text-white font-bold shadow'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-[10px] text-red-400 font-bold">{st.frequency}</div>
                      <div className="text-[11px] truncate font-sans">{st.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <span className="text-zinc-700 font-mono text-xs tracking-widest">
                  -- UCONNECT 5.0 SYSTEM OFF --
                </span>
              </div>
            )}
          </div>

          {/* Right Rotary Knob (Browse / Enter) */}
          <div className="flex flex-col items-center gap-1">
            <div
              onClick={handleNext}
              className="w-16 h-16 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-700 border-2 border-zinc-500 shadow-lg cursor-pointer flex items-center justify-center hover:border-red-500 transition-colors"
              title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon / Ara'}
            >
              <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                <SkipForward className="w-4 h-4 text-zinc-300" />
              </div>
            </div>
            <span className="text-[9px] font-mono text-zinc-400">TUNE / ENTER</span>
          </div>
        </div>

        {/* Physical Bottom Button Bar (Radio, Media, Nav, Audio, Console Toggle) */}
        <div className="flex items-center justify-between pt-1 border-t border-zinc-800">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setActiveTab('RADIO');
                const st = RADIO_STATIONS[selectedStationIndex];
                audioEngine.playRadioStream(st.streamUrl, st.name, st.frequency);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                activeTab === 'RADIO'
                  ? 'bg-red-600/30 text-red-400 border-red-500'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>RADYO</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('MEDIA');
                onOpenLoader();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                activeTab === 'MEDIA'
                  ? 'bg-red-600/30 text-red-400 border-red-500'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>MEDYA</span>
            </button>

            <button
              onClick={onOpenEqualizer}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs font-bold flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>SES DSP</span>
            </button>
          </div>

          {/* Play/Pause Control */}
          <button
            onClick={() => audioEngine.togglePlay()}
            className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow"
          >
            {audioState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          {/* Lower Console Drawer Toggle */}
          <button
            onClick={() => setIsConsoleDrawerOpen(!isConsoleDrawerOpen)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700 text-xs font-mono flex items-center gap-1"
            title="Alt 12V / USB Konsol Çekmecesini Aç / Kapat"
          >
            <span>ALT KONSOL</span>
            {isConsoleDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. OPTIONAL RETRACTABLE LOWER CONSOLE DRAWER (12V & USB)  */}
      {/* ========================================================= */}
      {isConsoleDrawerOpen && (
        <div className="w-full h-[95px] mt-2 bg-gradient-to-b from-[#131416] to-[#0a0b0d] rounded-2xl border-2 border-zinc-700/80 p-3 shadow-xl flex items-center justify-between animate-fadeIn">
          {/* Left USB Port: Clickable to load audio */}
          <div
            onClick={onOpenLoader}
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

          {/* Center AUX 3.5mm Jack */}
          <div
            onClick={onOpenLoader}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 cursor-pointer hover:border-zinc-500"
            title="AUX Kablosu Tak"
          >
            <div className="w-4 h-4 rounded-full bg-zinc-950 border-2 border-zinc-600 shadow-inner" />
            <span className="text-[11px] font-mono text-zinc-400">AUX IN 3.5MM</span>
          </div>

          {/* Right 12V 180W Cigarette Lighter / Power Socket */}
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

