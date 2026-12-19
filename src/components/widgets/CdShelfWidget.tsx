import React, { useEffect, useRef, useState } from 'react';
import { AudioTrack } from '../../types/audio';
import { AudioEngineState } from '../../audio/audioEngine';
import { CdShelfStyle } from '../../types/widgets';
import { JewelCaseArt } from './JewelCaseArt';

interface CdShelfWidgetProps {
  playlist: AudioTrack[];
  currentTrackIndex: number;
  audioState: AudioEngineState;
  styleVariant: CdShelfStyle;
  onSelectTrackIndex: (index: number) => void;
}

export const CdShelfWidget: React.FC<CdShelfWidgetProps> = ({
  playlist,
  currentTrackIndex,
  audioState,
  styleVariant,
  onSelectTrackIndex,
}) => {
  const prevIndexRef = useRef<number>(currentTrackIndex);
  const [animDir, setAnimDir] = useState<'next' | 'prev' | 'none'>('none');
  const [animKey, setAnimKey] = useState<number>(0);

  const count = playlist.length;
  const isLocalActive = audioState.source === 'local' && count > 0;
  const isBtActive = audioState.source === 'bt';

  useEffect(() => {
    const prev = prevIndexRef.current;
    if (prev !== currentTrackIndex && count > 0) {
      const isForward =
        currentTrackIndex === (prev + 1) % count ||
        (currentTrackIndex > prev && !(prev === 0 && currentTrackIndex === count - 1));
      setAnimDir(isForward ? 'next' : 'prev');
      setAnimKey((k) => k + 1);
      prevIndexRef.current = currentTrackIndex;
    }
  }, [currentTrackIndex, count]);

  // Compute Previous, Active, Next items
  const prevIdx = count > 1 ? (currentTrackIndex - 1 + count) % count : -1;
  const nextIdx = count > 1 ? (currentTrackIndex + 1) % count : -1;

  const prevTrack = prevIdx >= 0 ? playlist[prevIdx] : null;
  const activeTrack = isLocalActive ? playlist[currentTrackIndex] : null;
  const nextTrack = nextIdx >= 0 ? playlist[nextIdx] : null;

  const activeCover = activeTrack ? activeTrack.coverArtUrl : audioState.coverArtUrl;
  const activeTitle = activeTrack ? activeTrack.title : audioState.trackTitle || 'Beklemede';
  const activeArtist = activeTrack ? activeTrack.artist : audioState.artist || 'CompCar Studio';

  // Shelf material styles
  const shelfBarStyle: React.CSSProperties =
    styleVariant === 'aluminum'
      ? {
          background:
            'linear-gradient(180deg, #9ca3af 0%, #6b7280 28%, #374151 70%, #1f2937 100%)',
          boxShadow:
            '0 12px 24px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -1px 1px rgba(0,0,0,0.8)',
          borderTop: '1px solid rgba(255,255,255,0.45)',
        }
      : styleVariant === 'glass'
        ? {
            background:
              'linear-gradient(180deg, rgba(186,230,253,0.28) 0%, rgba(148,163,184,0.16) 45%, rgba(15,23,42,0.52) 100%)',
            backdropFilter: 'blur(10px)',
            boxShadow:
              '0 14px 28px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(56,189,248,0.28)',
            borderTop: '1px solid rgba(255,255,255,0.4)',
          }
        : {
            // Dark Walnut Wood
            background:
              'linear-gradient(180deg, #5a3721 0%, #3d2314 35%, #24130a 78%, #140a05 100%)',
            boxShadow:
              '0 14px 26px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,214,170,0.28), inset 0 -2px 3px rgba(0,0,0,0.85)',
            borderTop: '1px solid rgba(217,155,102,0.28)',
          };

  const carouselAnimClass =
    animDir === 'next'
      ? 'animate-shelf-next'
      : animDir === 'prev'
        ? 'animate-shelf-prev'
        : '';

  return (
    <div className="w-full h-full flex flex-col justify-end px-3 pt-4 pb-2 select-none">
      {/* 3 CD Jewel Cases Row */}
      <div
        key={animKey}
        className={`relative flex items-end justify-center gap-2 sm:gap-3 w-full flex-1 min-h-0 ${carouselAnimClass}`}
      >
        {/* LEFT: PREVIOUS TRACK */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (prevIdx >= 0) onSelectTrackIndex(prevIdx);
          }}
          disabled={prevIdx < 0}
          title={prevTrack ? `Önceki: ${prevTrack.title}` : 'Önceki parça yok'}
          className={`group relative w-[27%] transition-all duration-300 ease-out focus:outline-none ${
            prevIdx >= 0
              ? 'cursor-pointer opacity-80 hover:opacity-100 hover:-translate-y-1.5 hover:scale-[1.03]'
              : 'cursor-default opacity-45'
          }`}
          style={{ transformOrigin: 'bottom center' }}
        >
          <JewelCaseArt
            coverArtUrl={prevTrack?.coverArtUrl ?? null}
            title={prevTrack?.title || 'Önceki'}
            artist={prevTrack?.artist}
            isActive={false}
          />
          {/* Contact Shadow on Shelf */}
          <div className="mx-auto mt-[-2px] w-[86%] h-2 rounded-full bg-black/80 blur-[3px] pointer-events-none" />
        </button>

        {/* CENTER: ACTIVE TRACK (Larger & Forward) */}
        <div
          className="group relative w-[40%] z-20 -mb-[1px] transition-all duration-300 ease-out"
          style={{ transformOrigin: 'bottom center' }}
        >
          {isBtActive && audioState.btConnected && (
            <div className="absolute top-1.5 right-1.5 z-30 px-1.5 py-0.5 rounded bg-black/80 border border-sky-400/40 text-[8px] font-mono font-bold tracking-wider text-sky-300 pointer-events-none">
              {audioState.btProvider === 'spotify'
                ? 'SPOTIFY'
                : audioState.btProvider === 'ytmusic'
                ? 'YT MUSIC'
                : 'BT'}
            </div>
          )}
          <JewelCaseArt
            coverArtUrl={activeCover}
            title={activeTitle}
            artist={activeArtist}
            isActive
          />
          {/* Richer Contact Shadow on Shelf */}
          <div className="mx-auto mt-[-3px] w-[92%] h-2.5 rounded-full bg-black/90 blur-[4px] pointer-events-none" />
        </div>

        {/* RIGHT: NEXT TRACK */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (nextIdx >= 0) onSelectTrackIndex(nextIdx);
          }}
          disabled={nextIdx < 0}
          title={nextTrack ? `Sonraki: ${nextTrack.title}` : 'Sonraki parça yok'}
          className={`group relative w-[27%] transition-all duration-300 ease-out focus:outline-none ${
            nextIdx >= 0
              ? 'cursor-pointer opacity-80 hover:opacity-100 hover:-translate-y-1.5 hover:scale-[1.03]'
              : 'cursor-default opacity-45'
          }`}
          style={{ transformOrigin: 'bottom center' }}
        >
          <JewelCaseArt
            coverArtUrl={nextTrack?.coverArtUrl ?? null}
            title={nextTrack?.title || 'Sonraki'}
            artist={nextTrack?.artist}
            isActive={false}
          />
          {/* Contact Shadow on Shelf */}
          <div className="mx-auto mt-[-2px] w-[86%] h-2 rounded-full bg-black/80 blur-[3px] pointer-events-none" />
        </button>
      </div>

      {/* REALISTIC SHELF LEDGE */}
      <div className="relative w-full mt-[-2px] z-10">
        {/* Top Ledge Surface */}
        <div className="w-full h-3.5 rounded-[4px] relative overflow-hidden" style={shelfBarStyle}>
          {/* Subtle wood grain or brushed aluminum sheen */}
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0px, transparent 2px, transparent 14px)',
            }}
          />
        </div>
        {/* Under-shelf Deep Ambient Cast Shadow */}
        <div className="mx-auto w-[96%] h-3 -mt-0.5 rounded-b-full bg-black/70 blur-md pointer-events-none" />
      </div>
    </div>
  );
};
