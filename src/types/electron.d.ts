export interface ElectronAPI {
  isElectron?: boolean;
  minimizeWindow: () => void;
  closeWindow: () => void;
  pinWindow: (isPinned: boolean) => void;
  setFullScreen: (isFull: boolean) => void;
  isFullScreen: () => Promise<boolean>;
  onFullScreenChange: (callback: (isFull: boolean) => void) => () => void;
  selectAudioFiles: () => Promise<string[]>;
  selectAudioFolder: () => Promise<string[]>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
