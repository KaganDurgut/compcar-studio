/**
 * CompCar Studio - Renault Clio 4 MediaNav Evolution Component
 * LG / Renault Double-DIN Touchscreen Infotainment System.
 * Strict Architecture Requirements:
 * - Touchscreen infotainment interface (Radio, Media, Nav screens).
 * - "Medyaya Dön" button on the Navigation screen MUST return to the active media source
 *   (if Radio is playing, keep playing radio without interrupting the stream).
 * - Startup Logic: Starts on MEDIA tab if local USB audio is active/playing, otherwise RADIO.
 * - Cover Art: Displays currentTrack coverArtUrl properly with rounded-lg shadow-md,
 *   or clean CD placeholder if not available.
 * - Interactive clickable progress / seek bar on Media screen.
 * - Marquee text scrolling for long titles/artists.
 * - Live real-time clock (HH:mm) updated every minute with new Date().
 * - Authentic Standby State: "USB BEKLENİYOR" / "CİHAZ BULUNAMADI".
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Music,
  Navigation,
  Disc,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Compass,
  MapPin,
  Sliders,
  FolderOpen,
  ArrowLeft,
  Power,
  Clock,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { RADIO_STATIONS } from '../data/constants';
import { MarqueeText } from './MarqueeText';

interface Clio4MediaNavUnitProps {
  onOpenEqualizer: () => void;
  onOpenLoader: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  isPowerOn?: boolean;
  onTogglePower?: () => void;
}

type MediaNavScreen = 'home' | 'radio' | 'media' | 'navigation' | 'settings';

export const Clio4MediaNavUnit: React.FC<Clio4MediaNavUnitProps> = ({
  onOpenEqualizer,
  onOpenLoader,
  onNextTrack,
  onPrevTrack,
  isPowerOn = true,
  onTogglePower,
}) => {
  const initialAudio = audioEngine.getState();
  const [audioState, setAudioState] = useState<AudioEngineState>(initialAudio);

  // STARTUP LOGIC: If USB/Local audio is active or playing, start directly on MEDIA screen
  const [currentScreen, setCurrentScreen] = useState<MediaNavScreen>(
    initialAudio.source === 'local' ? 'media' : 'radio'
  );
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('12:00');
  const [imgError, setImgError] = useState(false);

  const selectedStationIndex = audioState.currentStationIndex;

  const progressBarRef = useRef<HTMLDivElement>(null);

  // Track which media screen was active before entering navigation so "Medyaya Dön" restores it
  const [lastMediaSourceScreen, setLastMediaSourceScreen] = useState<'radio' | 'media'>(
    initialAudio.source === 'local' ? 'media' : 'radio'
  );

  // Realtime 24-hour clock updated every minute
  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      setCurrentTimeStr(`${h}:${m}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
      if (s.source === 'local') {
        setLastMediaSourceScreen('media');
      } else if (s.source === 'radio') {
        setLastMediaSourceScreen('radio');
      }
    });
    return () => unsub();
  }, []);

  // Reset image error ONLY when coverArtUrl changes (never on every timeupdate)
  useEffect(() => {
    setImgError(false);
  }, [audioState.coverArtUrl]);

  const handleSelectStation = (index: number) => {
    if (!isPowerOn) return;
    audioEngine.selectStation(index);
    setLastMediaSourceScreen('radio');
  };

  /**
   * Interactive Clickable Seek Bar Handler
   */
  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !audioState.duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    const targetSeconds = percentage * audioState.duration;
    audioEngine.seek(targetSeconds);
  };

  /**
   * "Medyaya Dön" handler:
   * Returns immediately to the active playing source (Radio or Media)
   * WITHOUT interrupting stream playback.
   */
  const handleReturnToMedia = () => {
    if (audioState.source === 'local') {
      setCurrentScreen('media');
    } else {
      setCurrentScreen('radio');
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  return (
    <div
      className="w-[780px] h-[580px] bg-[#141518] rounded-3xl border-4 border-[#25272c] shadow-[0_30px_70px_rgba(0,0,0,0.95)] p-5 flex flex-col justify-between select-none relative overflow-hidden"
      style={{
        boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.06), 0 25px 50px rgba(0,0,0,0.9)',
      }}
    >
      {/* Piano Black & Chrome Bezel Surround */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#22242a] via-[#16171a] to-[#0e0f11] pointer-events-none" />

      {/* Top MediaNav Brand Bar & Physical Power */}
      <div className="relative z-10 flex items-center justify-between px-3 pb-1 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black tracking-widest text-zinc-300 font-sans">
            RENAULT
          </span>
          <span className="text-[10px] font-mono text-cyan-400 font-bold tracking-wider">
            MEDIANAV EVOLUTION
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-zinc-500">LG INFOTAINMENT</span>
          <button
            onClick={() => onTogglePower && onTogglePower()}
            className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
              isPowerOn
                ? 'bg-cyan-950/80 text-cyan-400 border-cyan-600 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                : 'bg-zinc-800 text-zinc-500 border-zinc-700'
            }`}
            title="Güç"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. LG TOUCHSCREEN DISPLAY (RADIO, MEDIA, NAV, SETTINGS)   */}
      {/* ========================================================= */}
      <div className="relative z-10 flex-1 my-3 bg-[#0d1117] rounded-2xl border-2 border-zinc-700 shadow-inner flex flex-col overflow-hidden">
        {isPowerOn ? (
          <>
            {/* Top Navigation Bar: OEM MediaNav Tabs */}
            <div className="h-12 bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 px-4 border-b border-zinc-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('radio')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    currentScreen === 'radio'
                      ? 'bg-cyan-500 text-black shadow-md'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  <span>Radyo</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('media')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    currentScreen === 'media'
                      ? 'bg-cyan-500 text-black shadow-md'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  <span>Medya</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('navigation')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    currentScreen === 'navigation'
                      ? 'bg-cyan-500 text-black shadow-md'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-700'
                  }`}
                >
                  <Navigation className="w-4 h-4" />
                  <span>Navigasyon</span>
                </button>

                <button
                  onClick={onOpenEqualizer}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-700 transition-all"
                >
                  <Sliders className="w-4 h-4" />
                  <span>DSP & Ses</span>
                </button>
              </div>

              {/* Top Right Live Clock & Audio State */}
              <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
                <div className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      audioState.isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                    }`}
                  />
                  <span className="text-[11px] text-zinc-300">
                    {audioState.source === 'radio' ? 'FM CANLI' : audioState.source === 'local' ? 'USB' : 'BOŞTA'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-zinc-200 font-bold bg-zinc-900/80 px-2 py-0.5 rounded border border-zinc-700/60">
                  <Clock className="w-3 h-3 text-cyan-400" />
                  <span>{currentTimeStr}</span>
                </div>
              </div>
            </div>

            {/* Main Screen Content Body */}
            <div className="flex-1 p-5 flex flex-col justify-between bg-gradient-to-b from-[#0f141c] to-[#090c10]">
              {/* TAB 1: RADYO EKRANI */}
              {currentScreen === 'radio' && (
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div className="max-w-[420px] w-full">
                      <span className="text-xs text-cyan-400 font-mono font-bold tracking-wider">
                        FM RADYO &bull; RDS
                      </span>
                      <h2 className="text-4xl font-black text-white tracking-tight mt-1 truncate">
                        {currentStation?.name || 'POWER FM'}
                      </h2>
                      <p className="text-xl font-mono text-cyan-300 font-bold mt-1">
                        {currentStation?.frequency || '100.0'} MHz
                      </p>
                      <div className="mt-1">
                        <MarqueeText
                          text={currentStation?.rdsText || 'Renault Canlı RDS Akışı'}
                          className="text-xs text-zinc-400 font-mono"
                        />
                      </div>
                    </div>

                    {/* Right Station Tuning Controls */}
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() =>
                          handleSelectStation(
                            (selectedStationIndex + 1) % RADIO_STATIONS.length
                          )
                        }
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow"
                      >
                        <SkipForward className="w-4 h-4 text-cyan-400" />
                        <span>Sonraki İstasyon</span>
                      </button>
                      <button
                        onClick={() =>
                          handleSelectStation(
                            (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length
                          )
                        }
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 border border-zinc-600 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow"
                      >
                        <SkipBack className="w-4 h-4 text-cyan-400" />
                        <span>Önceki İstasyon</span>
                      </button>
                    </div>
                  </div>

                  {/* Station Quick Preset Tiles */}
                  <div className="grid grid-cols-4 gap-2 mt-4">
                    {RADIO_STATIONS.slice(0, 8).map((st, i) => (
                      <button
                        key={st.id}
                        onClick={() => handleSelectStation(i)}
                        className={`p-2 rounded-xl text-left border transition-all ${
                          selectedStationIndex === i && audioState.source === 'radio'
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-md'
                            : 'bg-zinc-800/80 hover:bg-zinc-700 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-cyan-400 font-semibold">
                          {st.frequency} MHz
                        </div>
                        <div className="text-xs font-bold truncate mt-0.5">{st.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: MEDYA EKRANI (USB / LOCAL AUDIO) */}
              {currentScreen === 'media' && (
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <div className="max-w-[440px] w-full">
                      <span className="text-xs text-cyan-400 font-mono font-bold tracking-wider">
                        MEDYA &bull; USB / AUX
                      </span>
                      {audioState.source === 'local' ? (
                        <div className="mt-1">
                          <MarqueeText
                            text={audioState.trackTitle || 'Yerel Parça'}
                            className="text-2xl font-black text-white tracking-tight"
                          />
                          <MarqueeText
                            text={`${audioState.artist || 'Bilinmeyen Sanatçı'} • ${audioState.album || 'Yerel Medya'}`}
                            className="text-sm font-medium text-zinc-400 mt-1"
                          />
                        </div>
                      ) : (
                        <div>
                          <h2 className="text-2xl font-black text-white tracking-tight mt-1">
                            USB BEKLENİYOR
                          </h2>
                          <p className="text-sm font-medium text-zinc-400 mt-1">
                            Müzik dosyası yüklemek için sağdaki butona tıklayın.
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={onOpenLoader}
                      className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>USB Dosyası Seç</span>
                    </button>
                  </div>

                  {/* Album Cover Art / Interactive Seek Bar */}
                  <div className="flex items-center gap-6 my-auto">
                    {/* Embedded Cover Art or Clean CD/Music Placeholder */}
                    <div className="w-32 h-32 rounded-2xl bg-zinc-900 border-2 border-zinc-700 flex items-center justify-center overflow-hidden shadow-2xl shrink-0 relative group">
                      {audioState.coverArtUrl && !imgError ? (
                        <img
                          src={audioState.coverArtUrl}
                          alt="Album Art"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover rounded-lg shadow-md"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 p-2 text-center">
                          <Disc className="w-12 h-12 text-cyan-400/60 mb-1 animate-[spin_10s_linear_infinite]" />
                          <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider font-semibold">
                            {audioState.source === 'local' ? 'COMPACT DISC' : 'USB DISK'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Interactive Seek Bar */}
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-2">
                        <span>
                          {Math.floor(audioState.currentTime / 60)}:
                          {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')}
                        </span>
                        <span>
                          {Math.floor(audioState.duration / 60)}:
                          {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Clickable Progress Bar */}
                      <div
                        ref={progressBarRef}
                        onClick={handleSeekClick}
                        className="group w-full h-3 bg-zinc-800 rounded-full overflow-hidden cursor-pointer relative border border-zinc-700/60"
                        title="İleri / Geri sarmak için tıklayın"
                      >
                        <div
                          className="h-full bg-cyan-400 group-hover:bg-cyan-300 transition-all duration-100 rounded-full relative"
                          style={{
                            width: `${
                              audioState.duration
                                ? (audioState.currentTime / audioState.duration) * 100
                                : 0
                            }%`,
                          }}
                        >
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: NAVİGASYON EKRANI + "MEDYAYA DÖN" KRİTİK BUTONU */}
              {currentScreen === 'navigation' && (
                <div className="flex-1 flex flex-col justify-between relative">
                  {/* Stylized GPS Map Background */}
                  <div className="absolute inset-0 bg-[#0e1622] rounded-xl border border-zinc-700 overflow-hidden flex items-center justify-center pointer-events-none">
                    <div className="w-[120%] h-[120%] opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] bg-[size:16px_16px]" />
                    <Compass className="w-40 h-40 text-cyan-500/10 absolute animate-pulse" />
                  </div>

                  {/* Top GPS Indicator & Route Info */}
                  <div className="relative z-10 flex items-center justify-between bg-zinc-900/90 backdrop-blur-md p-3 rounded-xl border border-zinc-700">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">D100 Otoyolu - Kadıköy Yönü</div>
                        <div className="text-[10px] text-zinc-400">GPS Sinyali Güçlü &bull; 4 Uydu Bağlı</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-cyan-300">14.2 KM / 18 DK</div>
                      <div className="text-[10px] text-zinc-400">Varış: 13:03</div>
                    </div>
                  </div>

                  {/* CRITICAL BUTTON: "MEDYAYA DÖN" */}
                  <div className="relative z-10 flex items-center justify-between bg-zinc-900/95 backdrop-blur-md p-4 rounded-xl border border-cyan-500/50 shadow-xl">
                    <div className="max-w-[280px]">
                      <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold tracking-wider">
                        Aktif Medya Akışı
                      </span>
                      <div className="mt-0.5">
                        <MarqueeText
                          text={
                            audioState.source === 'radio'
                              ? `Radyo: ${currentStation?.name || 'FM'}`
                              : audioState.source === 'local'
                              ? `Medya: ${audioState.trackTitle}`
                              : 'OEM Bekleme'
                          }
                          className="text-sm font-bold text-white"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleReturnToMedia}
                      className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs flex items-center gap-2 shadow-lg transition-transform active:scale-95"
                      title="Çalan yayını kesmeden medya/radyo ekranına geri dön"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>MEDYAYA DÖN</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-zinc-600 font-mono text-sm tracking-widest">
              -- MEDIANAV OFF --
            </span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. BOTTOM HARDWARE TACTILES (PLAY, PAUSE, VOL, DSP)       */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-1 border-t border-zinc-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => audioEngine.togglePlay()}
            className="w-10 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              if (audioState.source === 'local') {
                if (onPrevTrack) onPrevTrack();
              } else {
                const prev = (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length;
                handleSelectStation(prev);
              }
            }}
            className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (audioState.source === 'local') {
                if (onNextTrack) onNextTrack();
              } else {
                const next = (selectedStationIndex + 1) % RADIO_STATIONS.length;
                handleSelectStation(next);
              }
            }}
            className="w-9 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 flex items-center justify-center shadow"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Volume Control with Wheel Support (±2 step and mechanical tick) */}
        <div
          onWheel={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const step = 0.02;
            const delta = e.deltaY < 0 ? step : -step;
            const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
            if (nextVol !== audioState.volume) {
              audioEngine.setVolume(nextVol);
              audioEngine.playDeckRotaryTick();
            }
          }}
          className="flex items-center gap-2 bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-700 cursor-pointer"
          title="Sesi Ayarlamak İçin Fare Tekerini Çevirin (±2)"
        >
          <Volume2 className="w-4 h-4 text-cyan-400" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={audioState.volume}
            onChange={(e) => {
              audioEngine.setVolume(parseFloat(e.target.value));
              audioEngine.playDeckRotaryTick();
            }}
            className="w-28 h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-xs font-mono text-zinc-300 w-8 text-right">
            %{Math.round(audioState.volume * 100)}
          </span>
        </div>

        {/* DSP Setup Shortcut */}
        <button
          onClick={onOpenEqualizer}
          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-600 text-xs font-mono flex items-center gap-1.5 shadow cursor-pointer transition-colors"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>7-BAND EQ</span>
        </button>
      </div>
    </div>
  );
};

export default Clio4MediaNavUnit;

