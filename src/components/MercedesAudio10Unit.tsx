/**
 * CompCar Studio - Mercedes-Benz Audio 10 CD (Becker OEM W203 / W210 / W208)
 * Authentic OEM Single-DIN Tuner / CD Player:
 * - Soft Mercedes Amber / Yellow-Greenish LED Dot-Matrix Display.
 * - STRICT REQUIREMENT: ZERO Spectrum Analyzer (No visualizer bars),
 *   maintaining pure factory Becker OEM look with frequency, RDS, dynamic CD track info,
 *   TP / AF / Becker status indicators.
 * - Dynamic CD Track Number: TR ${(currentTrackIndex + 1).toString().padStart(2, '0')} / ${totalTracks || 1}
 *   or NO DISC when no track is loaded.
 * - Left Rotary Volume/Power push knob, Right Rotary Tune/Track knob.
 * - Clickable horizontal CD slot and dedicated EJECT key.
 * - Mercedes classic 1 - 10 numerical preset buttons.
 * - Audio adjustment buttons: FM/AM, CD, TONE (Equalizer modal).
 */

import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Radio,
  Sliders,
  Power,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Disc,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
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
  const [selectedStationIndex, setSelectedStationIndex] = useState(0);
  const [activeBand, setActiveBand] = useState<'FM' | 'AM'>('FM');

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  const handleNextStation = () => {
    const nextIdx = (selectedStationIndex + 1) % RADIO_STATIONS.length;
    setSelectedStationIndex(nextIdx);
    const station = RADIO_STATIONS[nextIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
  };

  const handlePrevStation = () => {
    const prevIdx = (selectedStationIndex - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    setSelectedStationIndex(prevIdx);
    const station = RADIO_STATIONS[prevIdx];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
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

  const handleSelectPreset = (index: number) => {
    setSelectedStationIndex(index);
    const station = RADIO_STATIONS[index % RADIO_STATIONS.length];
    audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
  };

  const handleTogglePower = () => {
    if (onTogglePower) {
      onTogglePower();
    }
  };

  // Rotary Knob Mouse Wheel: ±2% step
  const handleVolumeWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = 0.02;
    const delta = e.deltaY < 0 ? step : -step;
    const nextVol = Math.max(0, Math.min(1, Math.round((audioState.volume + delta) * 100) / 100));
    if (nextVol !== audioState.volume) {
      audioEngine.setVolume(nextVol);
      audioEngine.playDeckRotaryTick();
    }
  };

  const currentStation = RADIO_STATIONS[selectedStationIndex];

  // Dynamic CD Track Label
  const trackNumStr = (currentTrackIndex + 1).toString().padStart(2, '0');
  const totalCountStr = totalTracks > 0 ? totalTracks.toString() : '1';
  const dynamicCdTrackText = `TR ${trackNumStr} / ${totalCountStr}`;

  return (
    <div
      className="w-[780px] h-[260px] bg-gradient-to-b from-[#1b1c1e] via-[#141517] to-[#0c0d0e] rounded-2xl border-4 border-[#2c2d30] shadow-[0_25px_65px_rgba(0,0,0,0.95)] p-4 flex flex-col justify-between select-none relative overflow-hidden font-sans"
      style={{
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.06), 0 20px 45px rgba(0,0,0,0.9)',
      }}
    >
      {/* Mercedes Textured Matte Finish Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#2a2b2f_1px,transparent_1px)] [background-size:6px_6px] opacity-35 pointer-events-none" />

      {/* ========================================================= */}
      {/* TOP SECTION: CD LOADING SLOT, BECKER BRAND & EJECT        */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between px-2 pt-1 border-b border-zinc-800/80 pb-2">
        <div className="flex items-center gap-2">
          {/* Mercedes Three-Pointed Star Icon Badge */}
          <div className="w-5 h-5 rounded-full border border-zinc-500 bg-gradient-to-b from-zinc-700 to-zinc-900 flex items-center justify-center shadow-inner">
            <span className="text-[10px] text-zinc-300 font-serif font-black">&lowast;</span>
          </div>
          <span className="text-xs font-black tracking-widest text-zinc-200 font-mono">
            Mercedes-Benz
          </span>
          <span className="text-[10px] tracking-wider text-zinc-500 font-mono">
            AUDIO 10 CD &bull; BECKER
          </span>
        </div>

        {/* Clickable Horizontal CD Slot */}
        <div
          onClick={onOpenLoader}
          className="w-80 h-3 bg-zinc-950 rounded-full border border-zinc-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.95)] cursor-pointer hover:border-yellow-600/80 transition-colors flex items-center justify-center group"
          title="CD / USB Dosyası Yüklemek İçin Tıklayın"
        >
          <div className="w-20 h-0.5 bg-zinc-800 rounded group-hover:bg-yellow-500 group-hover:shadow-[0_0_8px_rgba(234,179,8,0.8)] transition-all" />
        </div>

        <div className="flex items-center gap-2">
          {/* Authentic EJECT Button */}
          <button
            onClick={onOpenLoader}
            className="text-[10px] font-mono px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
            title="CD Çıkar / Yükle"
          >
            &#x23CF; EJECT
          </button>

          {/* Power Button */}
          <button
            onClick={handleTogglePower}
            className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
              isPowerOn
                ? 'bg-yellow-950/80 text-yellow-400 border-yellow-600 shadow-[0_0_8px_rgba(234,179,8,0.4)]'
                : 'bg-zinc-900 text-zinc-600 border-zinc-800'
            }`}
            title="Güç (Aç/Kapat)"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CENTER SECTION: ROTARY KNOBS & PURE MERCEDES LCD (NO SPECTRUM) */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        {/* Left Rotary Knob (Volume / Power Knob) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onWheel={handleVolumeWheel}
            onClick={handleTogglePower}
            className="w-18 h-18 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-700 to-zinc-900 border-2 border-zinc-600 shadow-[0_4px_12px_rgba(0,0,0,0.85)] cursor-pointer hover:border-yellow-500 transition-colors relative flex items-center justify-center group"
            title="Sesi Açıp Kısmak İçin Tekerleği Çevirin, Aç/Kapa İçin Tıklayın"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-inner">
              <Volume2 className="w-4 h-4 text-yellow-400 group-hover:text-yellow-300 transition-colors" />
            </div>
            {/* Position Indicator Tick */}
            <div
              className="absolute top-1 w-1 h-2 bg-yellow-400 rounded-full shadow-[0_0_5px_#eab308] pointer-events-none"
              style={{
                transform: `rotate(${(audioState.volume - 0.5) * 260}deg)`,
                transformOrigin: '50% 32px',
              }}
            />
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            VOL / ON-OFF
          </span>
        </div>

        {/* Becker Pure Mercedes LCD (ZERO Spectrum Analyzer) */}
        <div className="flex-1 h-[142px] rounded-lg bg-[#0e1008] border-2 border-yellow-950/70 relative p-3.5 overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.95)] flex flex-col justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(#eab30818_1px,transparent_1px)] [background-size:4px_4px] pointer-events-none" />

          {isPowerOn ? (
            <>
              {/* Top Becker Status Indicator Row */}
              <div className="relative z-10 flex items-center justify-between border-b border-yellow-900/40 pb-1 text-[10px] font-mono text-yellow-500 font-bold tracking-wider">
                <div className="flex items-center gap-4">
                  <span className="bg-yellow-950/60 px-1 rounded border border-yellow-800/40 text-yellow-300">
                    {audioState.source === 'local' ? 'CD' : activeBand}
                  </span>
                  <span>RDS &bull; TP &bull; AF</span>
                  <span className="text-yellow-600/90 font-normal">MERCEDES BENZ</span>
                </div>

                <div className="flex items-center gap-3">
                  <span>EQ: {audioState.currentPreset}</span>
                  <span className="text-yellow-400">VOL %{Math.round(audioState.volume * 100)}</span>
                </div>
              </div>

              {/* Main Pure Display Field (Large Authentic OEM Becker Typography) */}
              <div className="relative z-10 flex items-center justify-between flex-1 py-1">
                {audioState.source === 'radio' ? (
                  <div className="w-full flex items-center justify-between">
                    <div className="max-w-[420px] w-full">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-mono font-black text-yellow-400 drop-shadow-[0_0_10px_rgba(234,179,8,0.6)] tracking-tight">
                          {currentStation?.frequency || '100.0'}
                        </span>
                        <span className="text-sm font-mono text-yellow-500 font-bold">MHz FM</span>
                      </div>

                      <div className="text-sm font-mono font-bold text-yellow-300 mt-0.5">
                        <MarqueeText text={currentStation?.name || 'POWER FM'} />
                      </div>

                      <div className="text-[11px] font-mono text-yellow-500/80 mt-0.5">
                        <MarqueeText text={currentStation?.rdsText || 'BECKER RDS TRAFFIC PROGRAM'} />
                      </div>
                    </div>

                    {/* Becker Classic OEM Stereo Badge */}
                    <div className="text-right flex flex-col items-end justify-center font-mono">
                      <span className="text-xs px-2 py-0.5 rounded bg-yellow-950/80 border border-yellow-700/60 text-yellow-300 font-bold">
                        STEREO
                      </span>
                      <span className="text-[9px] text-yellow-600 mt-1">
                        PRESET P{selectedStationIndex + 1}
                      </span>
                    </div>
                  </div>
                ) : audioState.source === 'local' ? (
                  <div className="w-full flex items-center justify-between">
                    <div className="max-w-[420px] w-full">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-mono font-black text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.6)]">
                          {dynamicCdTrackText}
                        </span>
                      </div>

                      <div className="text-sm font-mono font-bold text-yellow-300 mt-0.5">
                        <MarqueeText text={audioState.trackTitle || 'Audio Track'} />
                      </div>

                      <div className="text-[11px] font-mono text-yellow-500 mt-0.5">
                        <MarqueeText text={audioState.artist || 'Compact Disc Digital Audio'} />
                      </div>
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-sm font-bold text-yellow-400">
                        {Math.floor(audioState.currentTime / 60)}:
                        {String(Math.floor(audioState.currentTime % 60)).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] text-yellow-600 mt-0.5">
                        TOTAL {Math.floor(audioState.duration / 60)}:
                        {String(Math.floor(audioState.duration % 60)).padStart(2, '0')}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex items-center justify-center">
                    <div className="text-center font-mono">
                      <div className="text-2xl font-black text-yellow-400 tracking-widest drop-shadow-[0_0_10px_rgba(234,179,8,0.6)]">
                        NO DISC
                      </div>
                      <span className="text-xs text-yellow-600 mt-1 block">
                        INSERT COMPACT DISC OR PRESS [FM]
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Becker Preset Indicators */}
              <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-yellow-600 border-t border-yellow-900/40 pt-1">
                <span>[1] POWER</span>
                <span>[2] KRAL</span>
                <span>[3] METRO</span>
                <span>[4] VIRGIN</span>
                <span>[5] JOY</span>
                <span>[6] FENO</span>
                <span>[7] TRT3</span>
                <span>[8] SUPER</span>
                <span>[9] LIVE</span>
                <span>[10] SCAN</span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <span className="text-[11px] font-mono text-yellow-950 font-bold tracking-widest">
                -- AUDIO 10 STANDBY --
              </span>
            </div>
          )}
        </div>

        {/* Right Rotary Knob (Tune / Search Knob) */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={handleNext}
            className="w-18 h-18 rounded-full bg-gradient-to-tr from-zinc-800 via-zinc-700 to-zinc-900 border-2 border-zinc-600 shadow-[0_4px_12px_rgba(0,0,0,0.85)] cursor-pointer hover:border-yellow-500 transition-colors relative flex items-center justify-center group"
            title="Sonraki İstasyon / Parça Arama"
          >
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-500/40 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-inner">
              <SkipForward className="w-4 h-4 text-yellow-400 group-hover:text-yellow-300 transition-colors" />
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider">
            TUNE / SEEK
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM SECTION: 1-10 NUMERICAL KEYS & TONE / FM / CD KEYS */}
      {/* ========================================================= */}
      <div className="relative z-10 flex items-center justify-between pt-1 border-t border-zinc-800/80">
        {/* Playback Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => audioEngine.togglePlay()}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-yellow-400 border border-zinc-700 flex items-center justify-center shadow transition-all"
            title="Oynat / Duraklat"
          >
            {audioState.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrev}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 flex items-center justify-center shadow transition-all"
            title={audioState.source === 'local' ? 'Önceki Parça' : 'Önceki İstasyon'}
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-7 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 flex items-center justify-center shadow transition-all"
            title={audioState.source === 'local' ? 'Sonraki Parça' : 'Sonraki İstasyon'}
          >
            <SkipForward className="w-3 h-3" />
          </button>
        </div>

        {/* Mercedes 1 - 10 Numerical Preset Buttons */}
        <div className="flex items-center gap-0.5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPreset(idx)}
              className={`w-6 h-6 rounded text-[10px] font-mono font-bold border transition-all ${
                selectedStationIndex === idx && audioState.source === 'radio'
                  ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/60 shadow-[0_0_6px_rgba(234,179,8,0.4)]'
                  : 'bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 border-zinc-700'
              }`}
            >
              {idx === 9 ? '0' : idx + 1}
            </button>
          ))}
        </div>

        {/* Function Keys: FM/AM, CD, TONE (EQ) */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setActiveBand(activeBand === 'FM' ? 'AM' : 'FM');
              const station = RADIO_STATIONS[selectedStationIndex];
              audioEngine.playRadioStream(station.streamUrl, station.name, station.frequency);
            }}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-yellow-400 text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all"
            title="FM / AM Radyo Seç"
          >
            <Radio className="w-3 h-3 text-yellow-400" />
            <span>FM/AM</span>
          </button>

          <button
            onClick={onOpenLoader}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all"
            title="CD Yükle / Çal"
          >
            <Disc className="w-3 h-3 text-yellow-400" />
            <span>CD</span>
          </button>

          <button
            onClick={onOpenEqualizer}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-1 shadow transition-all cursor-pointer"
            title="TONE (DSP Equalizer)"
          >
            <Sliders className="w-3 h-3 text-yellow-400" />
            <span>TONE</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MercedesAudio10Unit;

