import React from 'react';
import { AudioEngineState } from '../../audio/audioEngine';
import { JewelCaseStyle } from '../../types/widgets';
import { JewelCaseArt } from './JewelCaseArt';

interface SingleJewelCaseWidgetProps {
  audioState: AudioEngineState;
  styleVariant: JewelCaseStyle;
}

export const SingleJewelCaseWidget: React.FC<SingleJewelCaseWidgetProps> = ({
  audioState,
  styleVariant,
}) => {
  const trackKey = `${audioState.source}-${audioState.trackTitle}-${audioState.artist}-${audioState.coverArtUrl || 'blank'}`;
  const providerBadge =
    audioState.source === 'bt'
      ? audioState.btProvider === 'spotify'
        ? 'SPOTIFY'
        : audioState.btProvider === 'ytmusic'
        ? 'YT MUSIC'
        : 'BT AUDIO'
      : null;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-2 group relative">
      {providerBadge && audioState.btConnected && (
        <div className="absolute top-3 right-3 z-30 px-1.5 py-0.5 rounded bg-black/75 border border-white/20 text-[8.5px] font-mono font-bold tracking-wider text-sky-300 pointer-events-none">
          {providerBadge}
        </div>
      )}
      <div
        key={trackKey}
        className="w-full max-h-full flex items-center justify-center animate-jewel-swap"
        style={{ perspective: '700px' }}
      >
        <JewelCaseArt
          coverArtUrl={audioState.coverArtUrl}
          title={audioState.trackTitle || 'Beklemede'}
          artist={audioState.artist || 'CompCar Studio'}
          variant={styleVariant}
          isActive
        />
      </div>
    </div>
  );
};
