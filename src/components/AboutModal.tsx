import React from 'react';
import { X, Info, Volume2, Disc, Sliders } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn select-none">
      <div className="relative w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-700/80 p-6 shadow-2xl text-zinc-200">
        
        {/* Kapat Butonu */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Başlık */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-wide">CompCar Studio</h3>
            <p className="text-xs text-zinc-400">Vintage Car Audio Simulator</p>
          </div>
        </div>

        {/* Açıklama */}
        <p className="text-xs text-zinc-300 leading-relaxed mb-5">
          8 ikonik otomobil teybini, birebir fabrika çıkışı OEM donanım tasarımları, Web Audio API DSP motoru, 7 bant grafik ekolayzer ve canlı FM / FLAC oynatma desteğiyle deneyimleyin.
        </p>

        {/* Kısayollar Başlığı */}
        <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
          Klavye Kısayolları
        </div>

        {/* Kısayollar Listesi */}
        <div className="space-y-2 text-xs text-zinc-300 bg-zinc-950/60 p-3.5 rounded-xl border border-zinc-800">
          <div className="flex justify-between border-b border-zinc-800/80 pb-1">
            <span>Güç Aç / Kapat</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">P</kbd>
          </div>
          <div className="flex justify-between border-b border-zinc-800/80 pb-1">
            <span>Çal / Duraklat</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">Space</kbd>
          </div>
          <div className="flex justify-between border-b border-zinc-800/80 pb-1">
            <span>Ses Ayarı</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">↑ / ↓</kbd>
          </div>
          <div className="flex justify-between border-b border-zinc-800/80 pb-1">
            <span>Kanal / Parça Değiştir</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">← / →</kbd>
          </div>
          <div className="flex justify-between border-b border-zinc-800/80 pb-1">
            <span>Sessize Al (Mute)</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">M</kbd>
          </div>
          <div className="flex justify-between pt-0.5">
            <span>Kaynak Değiştir (Radyo / USB)</span>
            <kbd className="px-2 py-0.5 bg-zinc-800 rounded font-mono text-cyan-400">S</kbd>
          </div>
        </div>

        {/* Alt Kısım */}
        <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500">
          <span>CompCar Studio v2.1.0</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>

      </div>
    </div>
  );
};

export default AboutModal;