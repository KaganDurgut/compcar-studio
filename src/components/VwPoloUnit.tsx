/**
 * CompCar Studio - Volkswagen RCD 310 OEM Component (720x480)
 * True Factory VW Console Layout:
 * - Matte VW anthracite housing: Top-left SOUND button, center slim chrome-accented CD slot, top-right EJECT button.
 * - Center wide VW light-blue (#2B6CB0 / #3B82F6) backlit LCD with dark navy (#0A192F) pixel characters
 *   (plus toggleable negative high-contrast black-white mode via MENU).
 * - LCD middle row with clickable ◁ / ▷ arrows and bottom row with 6 station/function labels.
 * - Authentic lower stack:
 *   1. 6 slim horizontal physical softkeys (with white/red LED line) directly beneath the LCD.
 *   2. 4 wide main function keys: [ RADIO | MEDIA | TP | MENU ].
 *   3. Bottom chrome-ringed dual rotary knobs with VW ruby-red (#E51937) center rings flanking
 *      [ ◁ SEEK / TRACK ▷ ] and [ ◁ FOLDER ▷ ].
 */

import React, { useState, useEffect } from 'react';
import { FolderOpen, Power } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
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
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());
  const [activeTab, setActiveTab] = useState<'RADIO' | 'MEDIA' | 'MENU'>('RADIO');
  const [activeBand, setActiveBand] = useState<'FM' | 'AM'>('FM');
  const [tpEnabled, setTpEnabled] = useState(true);
  const [lcdTheme, setLcdTheme] = useState<'blue' | 'bw'>('blue');

  const selectedStationIndex = audioState.currentStationIndex;

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => {
      setAudioState(s);
    });
    return () => unsub();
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

  const handleEject = () => {
    if (!isPowerOn) return;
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
      if (index === 0) setLcdTheme((t) => (t === 'blue' ? 'bw' : 'blue'));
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
      : RADIO_STATIONS.slice(0, 6).map((st, idx) => `${idx + 1} ${st.logoText.slice(0, 5)}`);

  return (
    <div
      className="w-[720px] min-w-[720px] max-w-[720px] h-[480px] bg-gradient-to-b from-[#23252a] via-[#1a1c20] to-[#131519] rounded-[20px] border-[4px] border-[#2e3138] shadow-[0_30px_70px_rgba(0,0,0,0.95)] px-6 py-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow:
          'inset 0 1px 3px rgba(255,255,255,0.09), inset 0 -3px 8px rgba(0,0,0,0.85), 0 28px 65px rgba(0,0,0,0.94)',
      }}
    >
      {/* Matte VW Anthracite Micro-Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.025)_1px,transparent_1px)] [background-size:6px_6px] pointer-events-none" />

      {/* ========================================================= */}
      {/* 1. TOP BAR: [SOUND] + SLIM CHROME CD SLOT + [EJECT]       */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <button
          onClick={() => isPowerOn && onOpenEqualizer()}
          className="h-7 px-3.5 rounded-[4px] bg-gradient-to-b from-[#2a2c32] to-[#191b1f] hover:from-[#32353d] border border-[#3a3d46] text-[10px] font-mono font-bold tracking-wider text-[#E51937] drop-shadow-[0_0_5px_rgba(229,25,55,0.5)] shadow cursor-pointer active:translate-y-[0.5px]"
          title="Ses / Ekolayzer Ayarları (SOUND)"
        >
          SOUND
        </button>

        {/* Center Slim Chrome-Accented Horizontal CD Slot */}
        <div
          onClick={() => isPowerOn && onOpenLoader()}
          className="flex-1 h-[14px] bg-[#07080a] rounded-full border border-[#4a4f5c] shadow-[inset_0_2px_6px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.18)] cursor-pointer flex items-center justify-center group relative overflow-hidden"
          title="CD / USB Dosyası Yükle"
        >
          <div className="w-[92%] h-[2px] bg-gradient-to-r from-transparent via-zinc-400/50 to-transparent group-hover:via-[#E51937]/80 transition-colors" />
        </div>

        <button
          onClick={handleEject}
          className="h-7 px-3.5 rounded-[4px] bg-gradient-to-b from-[#2a2c32] to-[#191b1f] hover:from-[#32353d] border border-[#3a3d46] text-[10px] font-mono font-bold tracking-wider text-[#E51937] drop-shadow-[0_0_5px_rgba(229,25,55,0.5)] shadow cursor-pointer active:translate-y-[0.5px]"
          title="CD Çıkar / Yükle (EJECT)"
        >
          &#x23CF; EJECT
        </button>
      </div>

      {/* ========================================================= */}
      {/* 2. ICONIC VW LIGHT-BLUE (#2B6CB0/#3B82F6) WIDE LCD SCREEN */}
      {/* ========================================================= */}
      <div className="relative z-10 p-[3px] rounded-xl bg-gradient-to-b from-zinc-400/50 via-zinc-700/60 to-zinc-900 shadow-lg my-1">
        <div
          className={`w-full h-[182px] rounded-[9px] border-[3px] border-[#090b0f] p-3 flex flex-col justify-between relative overflow-hidden shadow-[inset_0_3px_18px_rgba(0,0,0,0.45)] ${
            isBlueLcd
              ? 'bg-gradient-to-b from-[#3B82F6] via-[#2B6CB0] to-[#235694] text-[#0A192F]'
              : 'bg-[#07080b] text-zinc-100'
          }`}
        >
          {/* Subtle LCD Matrix Grid */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: isBlueLcd
                ? 'linear-gradient(rgba(10,25,47,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(10,25,47,0.08) 1px, transparent 1px)'
                : 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '3px 3px',
            }}
          />

          {isPowerOn ? (
            <>
              {/* LCD Top Bar */}
              <div
                className={`relative z-10 flex items-center justify-between text-[11px] font-mono font-bold border-b pb-1 ${
                  isBlueLcd ? 'border-[#0A192F]/35' : 'border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-1.5 rounded-[2px] ${
                      isBlueLcd ? 'bg-[#0A192F] text-[#93C5FD]' : 'bg-white text-black'
                    }`}
                  >
                    {activeTab === 'MENU'
                      ? 'SETUP'
                      : activeTab === 'MEDIA'
                      ? 'CD / USB'
                      : `${activeBand} 1`}
                  </span>
                  {tpEnabled && <span>TP</span>}
                  <span>RDS</span>
                </div>
                <div className="flex items-center gap-3">
                  <span>VOL {Math.round(audioState.volume * 35)}</span>
                  <span>EQ: {audioState.currentPreset}</span>
                </div>
              </div>

              {/* LCD Middle Row with ◁ / ▷ Arrows */}
              <div className="relative z-10 flex-1 flex items-center justify-between gap-2 py-1">
                <button
                  onClick={handlePrev}
                  className={`w-7 h-10 rounded flex items-center justify-center font-mono text-lg font-black cursor-pointer transition-opacity hover:opacity-100 opacity-75 ${
                    isBlueLcd ? 'hover:bg-[#0A192F]/15' : 'hover:bg-white/10'
                  }`}
                  title="Önceki"
                >
                  ◁
                </button>

                <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
                  {activeTab === 'MENU' ? (
                    <>
                      <div className="text-xl font-mono font-black tracking-widest">
                        RCD 310 SETUP
                      </div>
                      <div className="text-[11px] font-mono font-bold opacity-85 mt-1">
                        AŞAĞIDAKİ 6 SOFTKEY İLE AYARLARI SEÇİN
                      </div>
                    </>
                  ) : activeTab === 'RADIO' && audioState.source === 'radio' ? (
                    <>
                      <div className="text-[28px] font-mono font-black tracking-tight leading-none w-full">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>
                      <div className="text-sm font-mono font-bold mt-1">{displayFreq}</div>
                      <div className="text-[10.5px] font-mono font-semibold opacity-80 mt-0.5 w-full">
                        <MarqueeText text={currentStation?.rdsText || 'RDS BROADCAST'} />
                      </div>
                    </>
                  ) : activeTab === 'MEDIA' && audioState.source === 'local' ? (
                    <>
                      <div className="text-[22px] font-mono font-black tracking-tight leading-tight w-full">
                        <MarqueeText text={audioState.trackTitle || 'Local Audio'} />
                      </div>
                      <div className="text-xs font-mono font-bold opacity-85 mt-0.5 w-full">
                        <MarqueeText text={audioState.artist || 'Unknown Artist'} />
                      </div>
                      <div className="text-[11px] font-mono font-bold mt-1">
                        TR 01 &bull; {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')} /{' '}
                        {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-xl font-mono font-black tracking-widest">
                        NO CD / NO USB
                      </div>
                      <button
                        onClick={onOpenLoader}
                        className={`mt-0.5 px-3 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer border ${
                          isBlueLcd
                            ? 'bg-[#0A192F] text-[#93C5FD] border-[#0A192F]'
                            : 'bg-white/15 text-white border-white/40'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>MEDYA YÜKLE</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleNext}
                  className={`w-7 h-10 rounded flex items-center justify-center font-mono text-lg font-black cursor-pointer transition-opacity hover:opacity-100 opacity-75 ${
                    isBlueLcd ? 'hover:bg-[#0A192F]/15' : 'hover:bg-white/10'
                  }`}
                  title="Sonraki"
                >
                  ▷
                </button>
              </div>

              {/* LCD Bottom Row: 6 Station / Function Labels */}
              <div
                className={`relative z-10 grid grid-cols-6 gap-1 border-t pt-1 font-mono text-[9.5px] font-bold text-center ${
                  isBlueLcd ? 'border-[#0A192F]/35' : 'border-zinc-700'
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
                      className={`truncate px-1 py-0.5 rounded-[2px] cursor-pointer ${
                        isActive
                          ? isBlueLcd
                            ? 'bg-[#0A192F] text-[#93C5FD]'
                            : 'bg-white text-black'
                          : ''
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-[#060911]">
              <span className="text-zinc-700 font-mono text-xs tracking-[0.22em]">
                -- VOLKSWAGEN RCD 310 OFF --
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. AUTHENTIC RCD 310 LOWER BUTTON STACK                   */}
      {/* ========================================================= */}

      {/* Row A: 6 Slim Horizontal Physical Softkeys with White/Red LED Line */}
      <div className="relative z-10 grid grid-cols-6 gap-2">
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const isLit =
            activeTab === 'RADIO' && audioState.source === 'radio' && selectedStationIndex === idx;
          return (
            <button
              key={idx}
              onClick={() => handleSoftkey(idx)}
              className="h-[22px] rounded-[4px] bg-gradient-to-b from-[#2b2e35] to-[#17191d] hover:from-[#343841] border border-[#3c404a] flex items-center justify-center shadow cursor-pointer active:translate-y-[0.5px]"
              title={softkeyLabels[idx]}
            >
              <span
                className={`w-7 h-[3px] rounded-full transition-all ${
                  isLit
                    ? 'bg-[#E51937] shadow-[0_0_8px_#E51937]'
                    : 'bg-zinc-200/75 shadow-[0_0_4px_rgba(255,255,255,0.4)]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Row B: 4 Wide Main Function Keys [ RADIO | MEDIA | TP | MENU ] */}
      <div className="relative z-10 grid grid-cols-4 gap-2.5">
        <button
          onClick={() => {
            if (!isPowerOn) return;
            setActiveTab('RADIO');
            audioEngine.selectStation(selectedStationIndex);
          }}
          className={`h-9 rounded-[5px] font-mono text-xs font-bold tracking-wider border shadow transition-all cursor-pointer ${
            activeTab === 'RADIO'
              ? 'bg-[#17181c] text-[#E51937] border-[#E51937]/80 shadow-[0_0_10px_rgba(229,25,55,0.3)]'
              : 'bg-gradient-to-b from-[#292c33] to-[#181a1f] text-zinc-300 hover:text-[#E51937] border-[#3a3e48]'
          }`}
        >
          RADIO
        </button>

        <button
          onClick={() => {
            if (!isPowerOn) return;
            setActiveTab('MEDIA');
            audioEngine.playDeckRotaryTick();
          }}
          className={`h-9 rounded-[5px] font-mono text-xs font-bold tracking-wider border shadow transition-all cursor-pointer ${
            activeTab === 'MEDIA'
              ? 'bg-[#17181c] text-[#E51937] border-[#E51937]/80 shadow-[0_0_10px_rgba(229,25,55,0.3)]'
              : 'bg-gradient-to-b from-[#292c33] to-[#181a1f] text-zinc-300 hover:text-[#E51937] border-[#3a3e48]'
          }`}
        >
          MEDIA
        </button>

        <button
          onClick={() => isPowerOn && setTpEnabled((v) => !v)}
          className={`h-9 rounded-[5px] font-mono text-xs font-bold tracking-wider border shadow transition-all cursor-pointer ${
            tpEnabled
              ? 'bg-[#17181c] text-[#E51937] border-[#E51937]/60'
              : 'bg-gradient-to-b from-[#292c33] to-[#181a1f] text-zinc-400 border-[#3a3e48]'
          }`}
          title="Traffic Program (TP)"
        >
          TP
        </button>

        <button
          onClick={() => {
            if (!isPowerOn) return;
            setActiveTab((prev) =>
              prev === 'MENU' ? (audioState.source === 'local' ? 'MEDIA' : 'RADIO') : 'MENU'
            );
          }}
          className={`h-9 rounded-[5px] font-mono text-xs font-bold tracking-wider border shadow transition-all cursor-pointer ${
            activeTab === 'MENU'
              ? 'bg-[#17181c] text-[#E51937] border-[#E51937]/80 shadow-[0_0_10px_rgba(229,25,55,0.3)]'
              : 'bg-gradient-to-b from-[#292c33] to-[#181a1f] text-zinc-300 hover:text-[#E51937] border-[#3a3e48]'
          }`}
          title="RCD 310 Ayarlar Menüsü (LCD Tema, Bant, Loudness)"
        >
          MENU
        </button>
      </div>

      {/* Row C: Dual Chrome-Ringed Red-Core Rotaries + [◁ SEEK/TRACK ▷] & [◁ FOLDER ▷] */}
      <div className="relative z-10 flex items-center justify-between gap-4 pt-1">
        {/* Left Chrome-Ringed Rotary (Power + Volume) */}
        <div className="flex flex-col items-center gap-0.5">
          <div
            onMouseDown={handleLeftKnobMouseDown}
            onWheel={handleVolumeWheel}
            className="w-[66px] h-[66px] rounded-full p-[3px] bg-gradient-to-b from-zinc-200 via-zinc-500 to-zinc-800 shadow-[0_6px_16px_rgba(0,0,0,0.9)] cursor-ns-resize flex items-center justify-center"
            style={{
              transform: `rotate(${(audioState.volume - 0.5) * 270}deg)`,
              transition: 'transform 0.05s ease-out',
            }}
            title="Sürükle / Tekerlek: Ses | Tıkla: Güç"
          >
            <div className="w-full h-full rounded-full bg-[#15171b] flex items-center justify-center relative">
              <div
                className="w-[42px] h-[42px] rounded-full border-2 flex items-center justify-center"
                style={{
                  borderColor: isPowerOn ? '#E51937' : '#32353d',
                  boxShadow: isPowerOn ? '0 0 10px rgba(229,25,55,0.65), inset 0 0 6px rgba(229,25,55,0.4)' : 'none',
                }}
              >
                <Power className={`w-4 h-4 ${isPowerOn ? 'text-[#E51937]' : 'text-zinc-600'}`} />
              </div>
            </div>
          </div>
          <span className="text-[8.5px] font-mono text-zinc-400">VOL / PWR</span>
        </div>

        {/* Center Rocker Pair: [ ◁ SEEK / TRACK ▷ ] and [ ◁ FOLDER ▷ ] */}
        <div className="flex-1 grid grid-cols-2 gap-4">
          <div className="h-11 rounded-md bg-gradient-to-b from-[#282b32] to-[#17191d] border border-[#3a3e48] shadow grid grid-cols-3 items-center overflow-hidden">
            <button
              onClick={handlePrev}
              className="h-full font-mono text-sm font-bold text-[#E51937] hover:bg-black/30 cursor-pointer"
              title="Önceki Parça / İstasyon"
            >
              ◁
            </button>
            <span className="text-[8.5px] font-mono font-bold text-zinc-300 text-center leading-tight pointer-events-none">
              SEEK
              <br />
              TRACK
            </span>
            <button
              onClick={handleNext}
              className="h-full font-mono text-sm font-bold text-[#E51937] hover:bg-black/30 cursor-pointer"
              title="Sonraki Parça / İstasyon"
            >
              ▷
            </button>
          </div>

          <div className="h-11 rounded-md bg-gradient-to-b from-[#282b32] to-[#17191d] border border-[#3a3e48] shadow grid grid-cols-3 items-center overflow-hidden">
            <button
              onClick={() => isPowerOn && onOpenLoader()}
              className="h-full font-mono text-sm font-bold text-[#E51937] hover:bg-black/30 cursor-pointer"
              title="Klasör / Medya Seç"
            >
              ◁
            </button>
            <button
              onClick={() => isPowerOn && onOpenLoader()}
              className="text-[9px] font-mono font-bold text-zinc-300 hover:text-white text-center cursor-pointer"
              title="Klasör / Dosya Yükle"
            >
              FOLDER
            </button>
            <button
              onClick={() => isPowerOn && onOpenLoader()}
              className="h-full font-mono text-sm font-bold text-[#E51937] hover:bg-black/30 cursor-pointer"
              title="Klasör / Medya Seç"
            >
              ▷
            </button>
          </div>
        </div>

        {/* Right Chrome-Ringed Rotary (Tune / Select) */}
        <div className="flex flex-col items-center gap-0.5">
          <div
            onMouseDown={handleRightKnobMouseDown}
            onWheel={handleRightKnobWheel}
            className="w-[66px] h-[66px] rounded-full p-[3px] bg-gradient-to-b from-zinc-200 via-zinc-500 to-zinc-800 shadow-[0_6px_16px_rgba(0,0,0,0.9)] cursor-pointer flex items-center justify-center"
            title="Sürükle / Tekerlek: Önceki/Sonraki | Tıkla: Oynat/Duraklat"
          >
            <div className="w-full h-full rounded-full bg-[#15171b] flex items-center justify-center">
              <div
                className="w-[42px] h-[42px] rounded-full border-2 flex items-center justify-center text-[9px] font-mono font-bold"
                style={{
                  borderColor: isPowerOn ? '#E51937' : '#32353d',
                  color: isPowerOn ? '#E51937' : '#52525b',
                  boxShadow: isPowerOn ? '0 0 10px rgba(229,25,55,0.65), inset 0 0 6px rgba(229,25,55,0.4)' : 'none',
                }}
              >
                {audioState.isPlaying ? 'II' : 'OK'}
              </div>
            </div>
          </div>
          <span className="text-[8.5px] font-mono text-zinc-400">TUNE / SEL</span>
        </div>
      </div>
    </div>
  );
};

export default VwPoloUnit;
