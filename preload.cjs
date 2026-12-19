/**
 * CompCar Studio - Electron Preload Script
 * Exposes secure IPC communication bridge to the React renderer process
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,

  // Window Controls
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),

  // Fullscreen Showcase Mode
  setFullScreen: (isFull) => ipcRenderer.send('window-set-fullscreen', isFull),
  isFullScreen: () => ipcRenderer.invoke('window-is-fullscreen'),
  onFullScreenChange: (callback) => {
    const listener = (_event, isFull) => callback(Boolean(isFull));
    ipcRenderer.on('fullscreen-changed', listener);
    return () => {
      ipcRenderer.removeListener('fullscreen-changed', listener);
    };
  },

  // Native File Dialogs
  selectAudioFiles: () => ipcRenderer.invoke('select-audio-files'),
  selectAudioFolder: () => ipcRenderer.invoke('select-audio-folder'),

  // Live System Media Bridge (Spotify / YouTube Music via Windows SMTC)
  media: {
    getState: () => ipcRenderer.invoke('media-get-state'),
    sendCommand: (command) => ipcRenderer.send('media-command', command),
    openApp: (provider) => ipcRenderer.invoke('media-open-app', provider),
    onUpdate: (callback) => {
      const listener = (_event, state) => callback(state);
      ipcRenderer.on('media-session-update', listener);
      return () => {
        ipcRenderer.removeListener('media-session-update', listener);
      };
    },
  },
});
