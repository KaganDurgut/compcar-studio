/**
 * CompCar Studio - DeckSelectorModal Component
 * Elegant visual deck gallery modal preventing UI crowding/overflow.
 * Allows quick one-click preview and selection of all 7 car stereo units.
 */

import React from 'react';
import { X, Check, Disc, Radio, Sparkles } from 'lucide-react';
import { DeckId } from '../types/audio';
import { SUPPORTED_DECKS, DeckMeta } from '../data/constants';

interface DeckSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDeck: DeckId;
  onSelectDeck: (deckId: DeckId) => void;
}

export const DeckSelectorModal: React.FC<DeckSelectorModalProps> = ({
  isOpen,
  onClose,
  currentDeck,
  onSelectDeck,
}) => {
  if (!isOpen) return null;

  const deckList: DeckMeta[] = Object.values(SUPPORTED_DECKS);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="w-[820px] max-w-full max-h-[88vh] bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between text-zinc-100 font-sans">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Araç Teyp Galerisi</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-950 text-blue-400 border border-blue-800/40 font-mono font-normal">
                  {deckList.length} Model
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Otantik akustik ve panel tasarımına sahip araç ünitesini seçin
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

        {/* Deck Grid Cards */}
        <div className="grid grid-cols-2 gap-3 overflow-y-auto pr-1 my-2 max-h-[58vh]">
          {deckList.map((deck) => {
            const isSelected = deck.id === currentDeck;
            return (
              <div
                key={deck.id}
                onClick={() => {
                  onSelectDeck(deck.id);
                  onClose();
                }}
                className={`p-4 rounded-2xl border cursor-pointer transition-all duration-150 relative flex flex-col justify-between group ${
                  isSelected
                    ? 'bg-zinc-900 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)] ring-1 ring-blue-500'
                    : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {/* Active Selection Check Badge */}
                {isSelected && (
                  <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-blue-500 text-black flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: deck.primaryColor }}
                    />
                    <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                      {deck.year} &bull; {deck.type.split(' ')[0]}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors tracking-tight">
                    {deck.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{deck.subtitle}</p>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800/80 text-[11px] font-mono text-zinc-500">
                  <span>Panel: {deck.width}x{deck.height}px</span>
                  <span className={`font-semibold transition-colors ${
                    isSelected ? 'text-emerald-400 font-bold' : 'text-blue-400 group-hover:text-blue-300'
                  }`}>
                    {isSelected ? '✓ Aktif Ünite' : 'Teybi Seç &rarr;'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
          <span>Seçilen teyp Web simülatöründe anında aktif olur.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeckSelectorModal;

