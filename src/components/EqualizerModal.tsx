/**
 * CompCar Studio - EqualizerModal Component
 * Interactive 7-Band Graphic Equalizer, Pioneer Audio Presets, DSP Enhancement
 * Strict compact layout (max-h-[85vh] overflow-y-auto) to NEVER clip vertically on 1080p/768p displays.
 */

import React, { useState, useEffect } from 'react';
import { X, Sliders, Volume2, Sparkles, Activity } from 'lucide-react';
import { audioEngine, AudioEngineState } from '../audio/audioEngine';
import { EQ_FREQUENCIES, PIONEER_EQ_PRESETS } from '../data/constants';

interface EqualizerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EqualizerModal: React.FC<EqualizerModalProps> = ({ isOpen, onClose }) => {
  const [audioState, setAudioState] = useState<AudioEngineState>(audioEngine.getState());

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      {/* Strict compact modal window */}
      <div className="w-[660px] max-w-full max-h-[85vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between text-zinc-100 font-sans custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                7-Bant Parametrik & Grafik Ekolayzer (DSP)
              </h2>
              <p className="text-[11px] text-zinc-400">
                Pioneer Reference Ses İyileştirme & Frekans Ayarları
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Pioneer Official EQ Presets */}
        <div className="mb-5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider block mb-2">
            Fabrika Önayarları (Presets)
          </span>
          <div className="grid grid-cols-6 gap-2">
            {Object.values(PIONEER_EQ_PRESETS).map((preset) => {
              const isSelected = audioState.currentPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => audioEngine.applyEqPreset(preset.id)}
                  className={`py-2 px-1 rounded-xl text-xs font-mono font-bold border transition-all text-center ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.4)]'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. 7-Band Graphic Slider Sliders (ISO 63Hz - 16kHz) */}
        <div className="bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800/80 mb-5">
          <div className="flex items-center justify-between mb-3 text-xs text-zinc-400 font-mono">
            <span>+12 dB</span>
            <span className="text-blue-400 font-bold">0 dB REFERENCE</span>
            <span>-12 dB</span>
          </div>

          <div className="grid grid-cols-7 gap-3 h-40 items-end px-2">
            {EQ_FREQUENCIES.map((freq, idx) => {
              const gain = audioState.eqGains[idx] || 0;
              const formattedFreq = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;

              return (
                <div key={freq} className="flex flex-col items-center h-full justify-between">
                  <span className="text-[10px] font-mono font-bold text-blue-300">
                    {gain > 0 ? `+${gain}` : gain}dB
                  </span>

                  {/* Vertical Range Slider */}
                  <div className="relative h-28 flex items-center justify-center">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="1"
                      value={gain}
                      onChange={(e) => audioEngine.setEqGain(idx, parseFloat(e.target.value))}
                      className="w-28 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500 transform -rotate-90"
                    />
                  </div>

                  <span className="text-[11px] font-mono text-zinc-400 mt-1">{formattedFreq}Hz</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Pioneer Advanced DSP Enhancements */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* Sound Retriever */}
          <button
            onClick={() => audioEngine.setSoundRetriever(!audioState.soundRetriever)}
            className={`p-3 rounded-2xl border text-left transition-all ${
              audioState.soundRetriever
                ? 'bg-blue-950/60 border-blue-500 text-white'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold font-mono">S.RTRV</span>
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-[10px] text-zinc-400 leading-tight">
              Sound Retriever (Kayıp frekans onarıcı)
            </div>
          </button>

          {/* Sub Bass Boost (55Hz) */}
          <button
            onClick={() => audioEngine.setSubBassBoost(!audioState.subBassBoost)}
            className={`p-3 rounded-2xl border text-left transition-all ${
              audioState.subBassBoost
                ? 'bg-blue-950/60 border-blue-500 text-white'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold font-mono">55Hz SUB BASS</span>
              <Activity className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-[10px] text-zinc-400 leading-tight">
              Subwoofer vuruş & derinlik güçlendirici
            </div>
          </button>

          {/* Dynamic Loudness */}
          <button
            onClick={() => audioEngine.setLoudness(!audioState.loudness)}
            className={`p-3 rounded-2xl border text-left transition-all ${
              audioState.loudness
                ? 'bg-blue-950/60 border-blue-500 text-white'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold font-mono">LOUDNESS</span>
              <Volume2 className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-[10px] text-zinc-400 leading-tight">
              Düşük seste bas ve tiz kompanzasyonu
            </div>
          </button>
        </div>

        {/* 4. Left / Right Stereo Balance Slider */}
        <div className="bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-800 flex items-center justify-between gap-4">
          <span className="text-xs font-mono font-bold text-zinc-300">SOL (L)</span>
          <div className="flex-1 flex flex-col items-center">
            <input
              type="range"
              min="-1"
              max="1"
              step="0.05"
              value={audioState.balance}
              onChange={(e) => audioEngine.setBalance(parseFloat(e.target.value))}
              className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <span className="text-[10px] font-mono text-zinc-400 mt-1">
              {audioState.balance === 0
                ? 'MERKEZ 0'
                : audioState.balance < 0
                ? `SOL %${Math.round(Math.abs(audioState.balance) * 100)}`
                : `SAĞ %${Math.round(audioState.balance * 100)}`}
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-zinc-300">SAĞ (R)</span>
        </div>
      </div>
    </div>
  );
};

export default EqualizerModal;

