export type MediaProvider = 'spotify' | 'ytmusic' | 'other' | 'none';
export type MediaCommand =
  | 'play_pause'
  | 'pause'
  | 'next'
  | 'prev'
  | 'refresh'
  | 'volume_up'
  | 'volume_down'
  | 'volume_mute';

export interface SystemMediaState {
  available: boolean;
  connected: boolean;
  sourceApp: string;
  provider: MediaProvider;
  isPlaying: boolean;
  title: string;
  artist: string;
  album: string;
  position: number;
  duration: number;
  coverArtUrl: string | null;
  statusMessage?: string;
}

export interface ElectronMediaAPI {
  getState: () => Promise<SystemMediaState>;
  sendCommand: (command: MediaCommand) => void;
  openApp: (provider: 'spotify' | 'ytmusic') => Promise<boolean>;
  onUpdate: (callback: (state: SystemMediaState) => void) => () => void;
}

export interface ElectronAPI {
  isElectron?: boolean;
  minimizeWindow: () => void;
  closeWindow: () => void;
  setFullScreen: (isFull: boolean) => void;
  isFullScreen: () => Promise<boolean>;
  onFullScreenChange: (callback: (isFull: boolean) => void) => () => void;
  selectAudioFiles: () => Promise<string[]>;
  selectAudioFolder: () => Promise<string[]>;
  media?: ElectronMediaAPI;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
