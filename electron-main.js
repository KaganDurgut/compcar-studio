/**
 * CompCar Studio - Electron Main Process
 * Advanced Car Stereo Simulator & Audio Player
 */

import { app, BrowserWindow, ipcMain, screen, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;

// Exact Widget Mode Dimensions per Deck specification
export const DECK_WIDGET_BOUNDS = {
  pioneer: { width: 730, height: 260 },
  clio3: { width: 440, height: 490 },
  clio4: { width: 720, height: 520 },
  vwpolo: { width: 680, height: 520 },
  fiategea: { width: 720, height: 520 },
  bmwbusiness: { width: 730, height: 250 },
  mercedes10: { width: 730, height: 250 },
};

const DESKTOP_BOUNDS = { width: 1140, height: 780 };

function createWindow() {
  mainWindow = new BrowserWindow({
    width: DESKTOP_BOUNDS.width,
    height: DESKTOP_BOUNDS.height,
    minWidth: 440,
    minHeight: 260,
    resizable: false,
    maximizable: false,
    frame: false,
    transparent: true,
    thickFrame: false, // Windows 10/11 sahte donanım kenarlığını tamamen kaldırır
    hasShadow: false,   // Saydam pencerelerdeki dikdörtgen gölge kutusunu siler
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      sandbox: false,
    },
  });

  const indexPath = path.join(__dirname, 'dist', 'index.html');

  if (!app.isPackaged && process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      mainWindow.loadFile(indexPath);
    });
  } else {
    mainWindow.loadFile(indexPath);
  }

  // Pencere render edilince göster
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Güvenlik emniyeti: 1.5 sn içinde tetiklenmezse zorla ekrana bas
  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 1500);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance kilidi
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC: Pencere Kontrolleri
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.on('window-pin', (event, isPinned) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(isPinned, 'screen-saver');
  }
});

// IPC: Desktop Modu (1140x780 kilitli)
ipcMain.on('set-desktop-mode', () => {
  if (!mainWindow) return;
  mainWindow.setResizable(false);
  mainWindow.setMaximizable(false);
  mainWindow.setSize(DESKTOP_BOUNDS.width, DESKTOP_BOUNDS.height);
  mainWindow.center();
  mainWindow.setAlwaysOnTop(false);
  mainWindow.setIgnoreMouseEvents(false);
});

// IPC: Floating Widget Modu
ipcMain.on('set-widget-mode', (event, deckId) => {
  if (!mainWindow) return;
  const bounds = DECK_WIDGET_BOUNDS[deckId] || DECK_WIDGET_BOUNDS.pioneer;
  mainWindow.setResizable(false);
  mainWindow.setMaximizable(false);
  mainWindow.setSize(bounds.width, bounds.height);
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
});

// IPC: Saydam Alan Tıklama Geçirgenliği
ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  win.setIgnoreMouseEvents(ignore, { forward: true, ...(options || {}) });
});

// IPC: Hassas Pencere Sürükleme (Anti-Drift)
let dragOffset = null;

ipcMain.on('start-drag', (event, clientCoords) => {
  if (!mainWindow) return;
  const cursor = screen.getCursorScreenPoint();
  const [winX, winY] = mainWindow.getPosition();
  dragOffset = {
    x: cursor.x - winX,
    y: cursor.y - winY,
  };
});

ipcMain.on('drag-move', () => {
  if (!mainWindow || !dragOffset) return;
  const cursor = screen.getCursorScreenPoint();
  mainWindow.setPosition(
    Math.round(cursor.x - dragOffset.x),
    Math.round(cursor.y - dragOffset.y)
  );
});

ipcMain.on('end-drag', () => {
  dragOffset = null;
});

// IPC: Dosya & Klasör Seçici
ipcMain.handle('select-audio-files', async () => {
  if (!mainWindow) return [];
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Müzik Dosyalarını Seçin',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Audio Files', extensions: ['flac', 'mp3', 'wav', 'ogg', 'm4a', 'aac'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  return result.filePaths || [];
});

ipcMain.handle('select-audio-folder', async () => {
  if (!mainWindow) return [];
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Müzik Klasörünü Seçin',
    properties: ['openDirectory'],
  });
  return result.filePaths || [];
});