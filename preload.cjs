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
  pinWindow: (isPinned) => ipcRenderer.send('window-pin', isPinned),

  // Mode Switching
  setDesktopMode: () => ipcRenderer.send('set-desktop-mode'),
  setWidgetMode: (deckId) => ipcRenderer.send('set-widget-mode', deckId),

  // Native Click-Through for Widget Mode
  setIgnoreMouseEvents: (ignore, options) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options);
  },

  // Anti-Drift Smooth Dragging
  startDrag: (clientCoords) => ipcRenderer.send('start-drag', clientCoords),
  dragMove: () => ipcRenderer.send('drag-move'),
  endDrag: () => ipcRenderer.send('end-drag'),

  // Native File Dialogs
  selectAudioFiles: () => ipcRenderer.invoke('select-audio-files'),
  selectAudioFolder: () => ipcRenderer.invoke('select-audio-folder'),
});
