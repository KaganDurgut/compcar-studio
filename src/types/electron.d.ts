export interface ElectronAPI {
  isElectron?: boolean;
  minimizeWindow: () => void;
  closeWindow: () => void;
  pinWindow: (isPinned: boolean) => void;
  setDesktopMode: () => void;
  setWidgetMode: (deckId: string) => void;
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => void;
  startDrag: (coords: { x: number; y: number }) => void;
  dragMove: () => void;
  endDrag: () => void;
  selectAudioFiles: () => Promise<string[]>;
  selectAudioFolder: () => Promise<string[]>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
