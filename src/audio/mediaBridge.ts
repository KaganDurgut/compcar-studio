/**
 * CompCar Studio - Live System Media Bridge (Spotify / YouTube Music)
 * Connects to Electron Main Process Windows SMTC helper when running on desktop.
 * Falls back gracefully in Web / browser mode without crashing.
 */

import type { MediaCommand, SystemMediaState } from '../types/electron';

export const DEFAULT_DISCONNECTED_MEDIA: SystemMediaState = {
  available: false,
  connected: false,
  sourceApp: '',
  provider: 'none',
  isPlaying: false,
  title: '',
  artist: '',
  album: '',
  position: 0,
  duration: 0,
  coverArtUrl: null,
  statusMessage: 'Tarayıcı modunda canlı sistem bağlantısı desteklenmiyor. Masaüstü (Electron) uygulamasını kullanın.',
};

class MediaBridgeService {
  private state: SystemMediaState;
  private listeners: Set<(state: SystemMediaState) => void> = new Set();
  private unsubElectron: (() => void) | null = null;
  private initialized = false;

  constructor() {
    const hasElectronMedia =
      typeof window !== 'undefined' && Boolean(window.electronAPI?.media);

    this.state = {
      ...DEFAULT_DISCONNECTED_MEDIA,
      available: hasElectronMedia,
      statusMessage: hasElectronMedia
        ? 'Spotify veya YouTube Music açık değil — Başlat / Bağlan'
        : DEFAULT_DISCONNECTED_MEDIA.statusMessage,
    };

    if (typeof window !== 'undefined') {
      this.init();
    }
  }

  private init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const api = window.electronAPI?.media;
    if (!api) return;

    this.unsubElectron = api.onUpdate((nextState) => {
      this.state = { ...nextState };
      this.notify();
    });

    api
      .getState()
      .then((initial) => {
        if (initial) {
          this.state = { ...initial };
          this.notify();
        }
      })
      .catch(() => {
        // Keep graceful default state
      });
  }

  public isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.electronAPI?.media);
  }

  public getState(): SystemMediaState {
    return { ...this.state };
  }

  public getProviderLabel(provider = this.state.provider, sourceApp = this.state.sourceApp): string {
    if (provider === 'spotify') return 'SPOTIFY';
    if (provider === 'ytmusic') return 'YT MUSIC';
    if (sourceApp) return sourceApp.toUpperCase();
    return 'BT AUDIO';
  }

  public sendCommand(cmd: MediaCommand): void {
    const api = typeof window !== 'undefined' ? window.electronAPI?.media : undefined;
    if (!api) return;
    api.sendCommand(cmd);
  }

  public togglePlay(): void {
    this.sendCommand('play_pause');
  }

  public pause(): void {
    this.sendCommand('pause');
  }

  public next(): void {
    this.sendCommand('next');
  }

  public prev(): void {
    this.sendCommand('prev');
  }

  public volumeUp(): void {
    this.sendCommand('volume_up');
  }

  public volumeDown(): void {
    this.sendCommand('volume_down');
  }

  public toggleMute(): void {
    this.sendCommand('volume_mute');
  }

  public refresh(): void {
    this.sendCommand('refresh');
  }

  public async openProvider(provider: 'spotify' | 'ytmusic'): Promise<boolean> {
    const api = typeof window !== 'undefined' ? window.electronAPI?.media : undefined;
    if (api) {
      try {
        return await api.openApp(provider);
      } catch {
        return false;
      }
    }

    // Graceful Web browser fallback
    if (typeof window !== 'undefined') {
      const url =
        provider === 'spotify' ? 'https://open.spotify.com' : 'https://music.youtube.com';
      window.open(url, '_blank', 'noopener,noreferrer');
      return true;
    }
    return false;
  }

  public subscribe(callback: (state: SystemMediaState) => void): () => void {
    this.listeners.add(callback);
    callback(this.getState());
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify(): void {
    const snap = this.getState();
    this.listeners.forEach((cb) => cb(snap));
  }

  public dispose(): void {
    if (this.unsubElectron) {
      this.unsubElectron();
      this.unsubElectron = null;
    }
  }
}

export const mediaBridge = new MediaBridgeService();
