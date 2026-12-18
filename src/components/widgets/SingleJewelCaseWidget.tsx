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
  const trackKey = `${audioState.source}-${audioState.trackTitle}-${audioState.coverArtUrl || 'blank'}`;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-2 group">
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
