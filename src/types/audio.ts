export interface AudioTrack {
  id: string;
  url: string;
  title: string;
  artist: string;
  album: string;
  duration?: number;
  coverArtUrl: string | null;
}

export type DeckId =
  | 'pioneer'
  | 'clio3'
  | 'clio4'
  | 'vwpolo'
  | 'fiategea'
  | 'bmwbusiness'
  | 'mercedes10'
  | 'ford6000';
