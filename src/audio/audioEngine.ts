/**
 * CompCar Studio - Audio Engine (Web Audio API + HLS.js + Dual Radio Path + BT Media Bridge)
 * High-precision car stereo DSP audio graph:
 * - Single-stage Master Gain volume calibration (audioElement.volume locked at 1.0)
 * - Smart CORS + HLS.js live radio engine with dedicated non-CORS fallback audio element
 *   so non-CORS streams are NEVER silenced by MediaElementAudioSourceNode tainting
 * - Automatic primary -> fallback URL failover with clear status ('connecting' | 'live' | 'error')
 * - Live Spotify / YouTube Music Bluetooth Audio sync via Windows SMTC Media Bridge
 * - Procedural Analog FM Static/Cackle Audio Generator (Continuous & 250ms Tuning Burst)
 * - 7-Band Graphic Equalizer with BiquadFilterNodes (ISO 63Hz - 16kHz)
 * - Pioneer Sound Retriever (Harmonic Exciter) & 55Hz Sub Bass Filter
 * - Dynamic Loudness & Stereo Balance PannerNode (persisted to localStorage)
 * - Realtime FFT AnalyserNode for OEM Visualizers
 * - Centralized Station Index, Volume/Mute & Power Lock state across all head units
 * - Clean requestAnimationFrame lifecycle & Blob URL revocation helper
 */

import Hls from 'hls.js';
import { EQ_FREQUENCIES, PIONEER_EQ_PRESETS, RADIO_STATIONS } from '../data/constants';
import { mediaBridge } from './mediaBridge';
import type { MediaProvider, SystemMediaState } from '../types/electron';

export type PlaybackSource = 'radio' | 'local' | 'bt' | 'standby';
export type RadioStatus = 'idle' | 'connecting' | 'live' | 'error';

export interface AudioEngineState {
  isPlaying: boolean;
  isPowerOn: boolean;
  currentStationIndex: number;
  volume: number; // 0 to 1
  balance: number; // -1 (Left) to +1 (Right)
  soundRetriever: boolean;
  subBassBoost: boolean;
  loudness: boolean;
  fmStaticEnabled: boolean;
  currentPreset: string;
  eqGains: number[]; // 7 bands in dB (-12 to +12)
  source: PlaybackSource;
  currentTime: number;
  duration: number;
  trackTitle: string;
  artist: string;
  album: string;
  coverArtUrl: string | null;
  // Live Radio status
  radioStatus: RadioStatus;
  radioError: string | null;
  radioUsingFallback: boolean;
  // BT Audio (Spotify / YouTube Music) status
  btAvailable: boolean;
  btConnected: boolean;
  btProvider: MediaProvider;
  btAppName: string;
  btStatusMessage: string;
}

interface RadioCandidate {
  url: string;
  cors: boolean;
  isFallback: boolean;
}

const STORAGE_KEYS = {
  VOLUME: 'compcar_audio_volume',
  BALANCE: 'compcar_audio_balance',
  LOUDNESS: 'compcar_audio_loudness',
  EQ_PRESET: 'compcar_audio_eq_preset',
  EQ_GAINS: 'compcar_audio_eq_gains',
  FM_STATIC: 'compcar_audio_fm_static',
  SUB_BASS: 'compcar_audio_sub_bass',
  SOUND_RETRV: 'compcar_audio_sound_retrv',
};

const RADIO_CONNECT_TIMEOUT_MS = 9000;

function isHlsStreamUrl(url: string): boolean {
  return /\.m3u8(\?|$)/i.test(url);
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  /** Primary audio element routed through Web Audio DSP + FFT AnalyserNode */
  private audioElement: HTMLAudioElement;
  /** Secondary unrouted audio element for non-CORS live radio fallback (never silenced by Web Audio taint) */
  private directRadioElement: HTMLAudioElement;
  private mediaSourceNode: MediaElementAudioSourceNode | null = null;

  // HLS.js controller
  private hlsInstance: Hls | null = null;
  private usingDirectRadio = false;
  private radioCandidates: RadioCandidate[] = [];
  private radioCandidateIndex = 0;
  private radioConnectTimer: number | null = null;
  private radioSessionToken = 0;
  private lastDirectRadioUrl: string | null = null;

  // DSP Filter Nodes (7-Band Graphic EQ)
  private eqFilters: BiquadFilterNode[] = [];
  private subBassFilter: BiquadFilterNode | null = null;
  private soundRetrieverHighFilter: BiquadFilterNode | null = null;
  private soundRetrieverLowFilter: BiquadFilterNode | null = null;
  private loudnessFilter: BiquadFilterNode | null = null;

  // Volume & Spatial Nodes
  private masterGain: GainNode | null = null;
  private pannerNode: StereoPannerNode | null = null;
  private analyserNode: AnalyserNode | null = null;

  // Analog FM Static Generator Nodes
  private staticGainNode: GainNode | null = null;
  private staticFilterNode: BiquadFilterNode | null = null;
  private staticNoiseBuffer: AudioBuffer | null = null;
  private staticSourceNode: AudioBufferSourceNode | null = null;
  private burstSourceNode: AudioBufferSourceNode | null = null;

  // Audio State
  private state: AudioEngineState;
  private lastNonZeroVolume = 0.35;
  private btVolumeAccumulator = 0;
  private btSystemMuted = false;

  private listeners: Set<(state: AudioEngineState) => void> = new Set();
  private onEndedCallbacks: Set<() => void> = new Set();
  private animFrameId: number | null = null;

  constructor() {
    // Load persisted settings from localStorage
    const savedVol = this.loadPersistedNumber(STORAGE_KEYS.VOLUME, 0.35, 0, 1);
    const savedBalance = this.loadPersistedNumber(STORAGE_KEYS.BALANCE, 0, -1, 1);
    const savedLoudness = this.loadPersistedBool(STORAGE_KEYS.LOUDNESS, false);
    const savedPreset = this.loadPersistedString(STORAGE_KEYS.EQ_PRESET, 'SUPER_BASS');
    const defaultPresetGains =
      PIONEER_EQ_PRESETS[savedPreset]?.gains || PIONEER_EQ_PRESETS.SUPER_BASS.gains;
    const savedGains = this.loadPersistedGains(STORAGE_KEYS.EQ_GAINS, [...defaultPresetGains]);
    const savedStatic = this.loadPersistedBool(STORAGE_KEYS.FM_STATIC, false);
    const savedSubBass = this.loadPersistedBool(STORAGE_KEYS.SUB_BASS, true);
    const savedRtrv = this.loadPersistedBool(STORAGE_KEYS.SOUND_RETRV, true);

    if (savedVol > 0) this.lastNonZeroVolume = savedVol;

    const initialBt = mediaBridge.getState();

    this.state = {
      isPlaying: false,
      isPowerOn: true,
      currentStationIndex: 0,
      volume: savedVol,
      balance: savedBalance,
      soundRetriever: savedRtrv,
      subBassBoost: savedSubBass,
      loudness: savedLoudness,
      fmStaticEnabled: savedStatic,
      currentPreset: savedPreset,
      eqGains: savedGains,
      source: 'standby',
      currentTime: 0,
      duration: 0,
      trackTitle: '',
      artist: '',
      album: '',
      coverArtUrl: null,
      radioStatus: 'idle',
      radioError: null,
      radioUsingFallback: false,
      btAvailable: initialBt.available,
      btConnected: initialBt.connected,
      btProvider: initialBt.provider,
      btAppName: initialBt.sourceApp,
      btStatusMessage: initialBt.statusMessage || '',
    };

    this.audioElement = new Audio();
    this.audioElement.preload = 'auto';
    this.audioElement.crossOrigin = 'anonymous';
    // Keep element volume at 1.0; MasterGainNode controls output level without double attenuation
    this.audioElement.volume = 1.0;

    // Dedicated unrouted element for non-CORS fallback radio playback
    this.directRadioElement = new Audio();
    this.directRadioElement.preload = 'auto';
    this.directRadioElement.removeAttribute('crossorigin');
    this.directRadioElement.volume = savedVol;

    this.setupAudioElementEvents();
    this.setupDirectRadioEvents();
    this.setupAutoResume();
    this.setupMediaBridgeSync();
  }

  private setupMediaBridgeSync(): void {
    mediaBridge.subscribe((bt: SystemMediaState) => {
      this.applyBtSnapshot(bt);
    });
  }

  private applyBtSnapshot(bt: SystemMediaState): void {
    this.state.btAvailable = bt.available;
    this.state.btConnected = bt.connected;
    this.state.btProvider = bt.provider;
    this.state.btAppName = bt.sourceApp;
    this.state.btStatusMessage = bt.statusMessage || '';

    if (this.state.source === 'bt') {
      if (bt.connected) {
        this.state.trackTitle = bt.title || 'Medya Oynatılıyor';
        this.state.artist = bt.artist || mediaBridge.getProviderLabel(bt.provider, bt.sourceApp);
        this.state.album = bt.album || mediaBridge.getProviderLabel(bt.provider, bt.sourceApp);
        this.state.coverArtUrl = bt.coverArtUrl;
        this.state.currentTime = Number.isFinite(bt.position) ? bt.position : 0;
        this.state.duration = Number.isFinite(bt.duration) ? bt.duration : 0;
        this.state.isPlaying = this.state.isPowerOn ? bt.isPlaying : false;
      } else {
        this.state.trackTitle = 'BT Bağlantı Bekleniyor';
        this.state.artist = 'Spotify / YouTube Music';
        this.state.album = 'Bluetooth Audio';
        this.state.coverArtUrl = null;
        this.state.currentTime = 0;
        this.state.duration = 0;
        this.state.isPlaying = false;
      }
    }

    this.notifyListeners();
  }

  private loadPersistedNumber(
    key: string,
    fallback: number,
    min: number,
    max: number
  ): number {
    if (typeof window === 'undefined') return fallback;
    const val = localStorage.getItem(key);
    if (!val) return fallback;
    const parsed = parseFloat(val);
    return isNaN(parsed) ? fallback : Math.max(min, Math.min(max, parsed));
  }

  private loadPersistedString(key: string, fallback: string): string {
    if (typeof window === 'undefined') return fallback;
    return localStorage.getItem(key) || fallback;
  }

  private loadPersistedBool(key: string, fallback: boolean): boolean {
    if (typeof window === 'undefined') return fallback;
    const val = localStorage.getItem(key);
    if (val === null) return fallback;
    return val === 'true';
  }

  private loadPersistedGains(key: string, fallback: number[]): number[] {
    if (typeof window === 'undefined') return fallback;
    try {
      const val = localStorage.getItem(key);
      if (!val) return fallback;
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed) && parsed.length === 7) {
        return parsed.map((v) => Math.max(-12, Math.min(12, Number(v) || 0)));
      }
    } catch {
      // JSON parse fallback
    }
    return fallback;
  }

  private saveStateToStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.VOLUME, String(this.state.volume));
      localStorage.setItem(STORAGE_KEYS.BALANCE, String(this.state.balance));
      localStorage.setItem(STORAGE_KEYS.LOUDNESS, String(this.state.loudness));
      localStorage.setItem(STORAGE_KEYS.EQ_PRESET, this.state.currentPreset);
      localStorage.setItem(STORAGE_KEYS.EQ_GAINS, JSON.stringify(this.state.eqGains));
      localStorage.setItem(STORAGE_KEYS.FM_STATIC, String(this.state.fmStaticEnabled));
      localStorage.setItem(STORAGE_KEYS.SUB_BASS, String(this.state.subBassBoost));
      localStorage.setItem(STORAGE_KEYS.SOUND_RETRV, String(this.state.soundRetriever));
    } catch {
      // LocalStorage safe
    }
  }

  private setupAutoResume(): void {
    const unlock = () => {
      this.ensureContextRunning();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('click', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
      window.addEventListener('touchstart', unlock, { once: true });
    }
  }

  public async ensureContextRunning(): Promise<void> {
    if (!this.ctx) {
      await this.initAudioContext();
    } else if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.warn('AudioContext resume failed:', err);
      }
    }
  }

  /**
   * Initializes Web Audio API Context and connects the complete DSP Graph:
   * MediaElement -> 7 BiquadFilterNodes (EQ) -> AnalyserNode -> SubBass -> S.RTRV -> Loudness -> MasterGain -> Panner -> Destination
   */
  public async initAudioContext(): Promise<void> {
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // Lock HTML5 AudioElement volume to 1.0 so MasterGainNode is the single volume stage
    this.audioElement.volume = 1.0;

    // 1. Media Source from primary HTMLAudioElement (ALWAYS CORS-safe)
    try {
      if (!this.mediaSourceNode) {
        this.mediaSourceNode = this.ctx.createMediaElementSource(this.audioElement);
      }
    } catch {
      // Source node already connected
    }

    // 2. 7-Band Graphic Equalizer (ISO 63Hz, 160Hz, 400Hz, 1kHz, 2.5kHz, 6.3kHz, 16kHz)
    this.eqFilters = EQ_FREQUENCIES.map((freq, index) => {
      const filter = this.ctx!.createBiquadFilter();
      filter.frequency.value = freq;
      filter.gain.value = this.state.eqGains[index] || 0;

      if (index === 0) {
        filter.type = 'lowshelf';
      } else if (index === EQ_FREQUENCIES.length - 1) {
        filter.type = 'highshelf';
      } else {
        filter.type = 'peaking';
        filter.Q.value = 1.414;
      }
      return filter;
    });

    // 3. Analyser for Realtime OEM Matrix Visualizers (fftSize = 128 gives 64 frequency bins)
    this.analyserNode = this.ctx.createAnalyser();
    this.analyserNode.fftSize = 128;
    this.analyserNode.smoothingTimeConstant = 0.75;

    // 4. Sub Bass Boost Filter (55Hz Peaking + Punch)
    this.subBassFilter = this.ctx.createBiquadFilter();
    this.subBassFilter.type = 'peaking';
    this.subBassFilter.frequency.value = 55;
    this.subBassFilter.Q.value = 2.0;
    this.subBassFilter.gain.value = this.state.subBassBoost ? 6 : 0;

    // 5. Pioneer Sound Retriever (Harmonic restoration of compressed roll-offs)
    this.soundRetrieverHighFilter = this.ctx.createBiquadFilter();
    this.soundRetrieverHighFilter.type = 'highshelf';
    this.soundRetrieverHighFilter.frequency.value = 8500;
    this.soundRetrieverHighFilter.gain.value = this.state.soundRetriever ? 3.5 : 0;

    this.soundRetrieverLowFilter = this.ctx.createBiquadFilter();
    this.soundRetrieverLowFilter.type = 'lowshelf';
    this.soundRetrieverLowFilter.frequency.value = 120;
    this.soundRetrieverLowFilter.gain.value = this.state.soundRetriever ? 2.5 : 0;

    // 6. Dynamic Loudness Filter (ISO equal-loudness compensator)
    this.loudnessFilter = this.ctx.createBiquadFilter();
    this.loudnessFilter.type = 'peaking';
    this.loudnessFilter.frequency.value = 100;
    this.loudnessFilter.Q.value = 1.0;
    this.loudnessFilter.gain.value = this.state.loudness ? 4 : 0;

    // 7. Master Volume Gain Node (single volume control stage)
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.state.volume, this.ctx.currentTime);

    // 8. Stereo Balance Panner
    this.pannerNode = this.ctx.createStereoPanner();
    this.pannerNode.pan.setValueAtTime(this.state.balance, this.ctx.currentTime);

    // 9. Analog FM Static Noise Generator Setup
    this.setupStaticNoiseGenerator();

    // CONNECT THE COMPLETE DSP CHAIN:
    if (this.mediaSourceNode) {
      let previousNode: AudioNode = this.mediaSourceNode;

      for (const filter of this.eqFilters) {
        previousNode.connect(filter);
        previousNode = filter;
      }

      previousNode.connect(this.analyserNode);
      this.analyserNode.connect(this.subBassFilter);

      this.subBassFilter.connect(this.soundRetrieverHighFilter);
      this.soundRetrieverHighFilter.connect(this.soundRetrieverLowFilter);
      this.soundRetrieverLowFilter.connect(this.loudnessFilter);
      this.loudnessFilter.connect(this.masterGain);

      if (this.staticGainNode) {
        this.staticGainNode.connect(this.masterGain);
      }

      this.masterGain.connect(this.pannerNode);
      this.pannerNode.connect(this.ctx.destination);
    }

    // If FM static was persisted as enabled, auto-start it upon AudioContext init
    if (this.state.fmStaticEnabled && this.state.isPowerOn) {
      this.startStaticLoop(0.065);
    }
  }

  private setupStaticNoiseGenerator(): void {
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * 3;
    this.staticNoiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.staticNoiseBuffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;

      const pop = Math.random() > 0.9985 ? (Math.random() - 0.5) * 1.8 : 0;
      data[i] = pink * 0.08 + pop;
    }

    this.staticFilterNode = this.ctx.createBiquadFilter();
    this.staticFilterNode.type = 'bandpass';
    this.staticFilterNode.frequency.value = 2400;
    this.staticFilterNode.Q.value = 0.9;

    this.staticGainNode = this.ctx.createGain();
    this.staticGainNode.gain.value = 0;

    this.staticFilterNode.connect(this.staticGainNode);
  }

  private startStaticLoop(targetGain: number): void {
    if (!this.ctx || !this.staticGainNode || !this.staticFilterNode || !this.staticNoiseBuffer) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!this.staticSourceNode) {
      this.staticSourceNode = this.ctx.createBufferSource();
      this.staticSourceNode.buffer = this.staticNoiseBuffer;
      this.staticSourceNode.loop = true;
      this.staticSourceNode.connect(this.staticFilterNode);
      this.staticSourceNode.start(0);
    }
    this.staticGainNode.gain.cancelScheduledValues(now);
    this.staticGainNode.gain.linearRampToValueAtTime(targetGain, now + 0.2);
  }

  private destroyHls(): void {
    if (this.hlsInstance) {
      try {
        this.hlsInstance.destroy();
      } catch {
        // Safe destroy
      }
      this.hlsInstance = null;
    }
  }

  private clearRadioConnectTimer(): void {
    if (this.radioConnectTimer !== null) {
      window.clearTimeout(this.radioConnectTimer);
      this.radioConnectTimer = null;
    }
  }

  private stopDirectRadio(): void {
    try {
      this.directRadioElement.pause();
      this.directRadioElement.removeAttribute('src');
      this.directRadioElement.load();
    } catch {
      // Safe cleanup
    }
    this.lastDirectRadioUrl = null;
  }

  public playDeckRotaryTick(): void {
    this.ensureContextRunning();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.012);

      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 2.0;

      clickGain.gain.setValueAtTime(0.045, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

      osc.connect(filter);
      filter.connect(clickGain);
      clickGain.connect(this.masterGain || this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.015);
    } catch {
      // AudioContext safe
    }
  }

  public playTuningStaticBurst(): void {
    if (!this.state.isPowerOn) return;
    this.ensureContextRunning();
    if (!this.ctx || !this.staticNoiseBuffer) return;

    try {
      if (this.burstSourceNode) {
        this.burstSourceNode.stop();
        this.burstSourceNode.disconnect();
      }

      this.burstSourceNode = this.ctx.createBufferSource();
      this.burstSourceNode.buffer = this.staticNoiseBuffer;

      const burstFilter = this.ctx.createBiquadFilter();
      burstFilter.type = 'bandpass';
      burstFilter.frequency.value = 3200;
      burstFilter.Q.value = 1.2;

      const burstGain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      burstGain.gain.setValueAtTime(0.001, now);
      burstGain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      burstGain.gain.setValueAtTime(0.18, now + 0.18);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      this.burstSourceNode.connect(burstFilter);
      burstFilter.connect(burstGain);
      burstGain.connect(this.masterGain || this.ctx.destination);

      this.burstSourceNode.start(now);
      this.burstSourceNode.stop(now + 0.26);
    } catch {
      // AudioContext safe
    }
  }

  public setFmStatic(enabled: boolean): void {
    this.state.fmStaticEnabled = enabled;
    this.saveStateToStorage();

    if (!this.ctx || !this.staticGainNode || !this.staticFilterNode || !this.staticNoiseBuffer) {
      this.notifyListeners();
      return;
    }

    if (enabled && this.state.isPowerOn) {
      this.startStaticLoop(0.065);
    } else {
      const now = this.ctx.currentTime;
      this.staticGainNode.gain.cancelScheduledValues(now);
      this.staticGainNode.gain.linearRampToValueAtTime(0, now + 0.2);
    }

    this.notifyListeners();
  }

  /**
   * Central Power State Controller:
   * Blocks playback and station changes while powered off.
   */
  public setPower(isOn: boolean): void {
    this.state.isPowerOn = isOn;
    if (!isOn) {
      if (this.state.source === 'bt') {
        mediaBridge.pause();
      }
      this.radioSessionToken++;
      this.clearRadioConnectTimer();
      this.destroyHls();
      this.audioElement.pause();
      this.directRadioElement.pause();
      this.stopProgressTracking();
      this.state.isPlaying = false;
      if (this.state.source === 'radio') {
        this.state.radioStatus = 'idle';
      }
      if (this.ctx && this.staticGainNode) {
        const now = this.ctx.currentTime;
        this.staticGainNode.gain.cancelScheduledValues(now);
        this.staticGainNode.gain.linearRampToValueAtTime(0, now + 0.15);
      }
    } else if (this.state.fmStaticEnabled && this.ctx) {
      this.startStaticLoop(0.065);
    }
    this.notifyListeners();
  }

  /**
   * Switches head unit into Bluetooth Audio mode (Spotify / YouTube Music live bridge).
   */
  public enterBtMode(): void {
    if (!this.state.isPowerOn) return;

    // Stop any active HTML audio / radio / HLS cleanly
    this.radioSessionToken++;
    this.clearRadioConnectTimer();
    this.destroyHls();
    this.audioElement.pause();
    this.stopDirectRadio();
    this.stopProgressTracking();
    this.usingDirectRadio = false;

    this.state.source = 'bt';
    this.state.radioStatus = 'idle';
    this.state.radioError = null;
    this.state.radioUsingFallback = false;

    mediaBridge.refresh();
    this.applyBtSnapshot(mediaBridge.getState());
  }

  /**
   * Centralized Radio Station Selection (synchronized across all head units)
   */
  public async selectStation(index: number): Promise<void> {
    if (!this.state.isPowerOn) return;
    if (RADIO_STATIONS.length === 0) return;

    const safeIndex =
      ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    this.state.currentStationIndex = safeIndex;
    const station = RADIO_STATIONS[safeIndex];
    await this.playRadioStream(
      station.streamUrl,
      station.name,
      station.frequency,
      station.fallbackUrl
    );
  }

  public async nextStation(): Promise<void> {
    if (!this.state.isPowerOn) return;
    await this.selectStation(this.state.currentStationIndex + 1);
  }

  public async prevStation(): Promise<void> {
    if (!this.state.isPowerOn) return;
    await this.selectStation(this.state.currentStationIndex - 1);
  }

  /**
   * Loads and plays a live internet radio stream:
   * 1. Tries primary URL with CORS (routes through Web Audio DSP + real FFT AnalyserNode)
   * 2. Tries fallback URL with CORS
   * 3. Tries primary URL on unrouted direct element (never silenced by Web Audio taint)
   * 4. Tries fallback URL on unrouted direct element
   * HLS (.m3u8) streams are automatically decoded via hls.js!
   */
  public async playRadioStream(
    streamUrl: string,
    stationName: string,
    frequency: string,
    fallbackUrl?: string
  ): Promise<void> {
    if (!this.state.isPowerOn) return;

    // Immediately leave BT Audio mode and pause external Spotify / YT Music
    // BEFORE any await so UI switches instantaneously and two audio streams never overlap.
    const wasBt = this.state.source === 'bt';
    if (wasBt) {
      mediaBridge.pause();
      this.btVolumeAccumulator = 0;
      this.btSystemMuted = false;
    }

    // Sync currentStationIndex if URL matches a known station
    const matchedIdx = RADIO_STATIONS.findIndex(
      (s) => s.streamUrl === streamUrl || s.fallbackUrl === streamUrl
    );
    if (matchedIdx !== -1) {
      this.state.currentStationIndex = matchedIdx;
    }

    const token = ++this.radioSessionToken;
    this.clearRadioConnectTimer();
    this.destroyHls();
    this.audioElement.pause();
    this.stopDirectRadio();
    this.stopProgressTracking();

    // Build ordered failover list
    const candidates: RadioCandidate[] = [{ url: streamUrl, cors: true, isFallback: false }];
    if (fallbackUrl && fallbackUrl !== streamUrl) {
      candidates.push({ url: fallbackUrl, cors: true, isFallback: true });
    }
    candidates.push({ url: streamUrl, cors: false, isFallback: false });
    if (fallbackUrl && fallbackUrl !== streamUrl) {
      candidates.push({ url: fallbackUrl, cors: false, isFallback: true });
    }

    this.radioCandidates = candidates;
    this.radioCandidateIndex = 0;

    this.state.source = 'radio';
    this.state.trackTitle = stationName;
    this.state.artist = `${frequency} FM LIVE`;
    this.state.album = 'Live Broadcast';
    this.state.coverArtUrl = null;
    this.state.currentTime = 0;
    this.state.duration = 0;
    this.state.isPlaying = false;
    this.state.radioStatus = 'connecting';
    this.state.radioError = null;
    this.state.radioUsingFallback = false;
    this.notifyListeners();

    await this.ensureContextRunning();
    this.playTuningStaticBurst();

    if (token !== this.radioSessionToken) return;
    await this.attemptRadioCandidate(token);
  }

  private async attemptRadioCandidate(token: number): Promise<void> {
    if (token !== this.radioSessionToken || !this.state.isPowerOn || this.state.source !== 'radio') {
      return;
    }

    const candidate = this.radioCandidates[this.radioCandidateIndex];
    if (!candidate) {
      this.clearRadioConnectTimer();
      this.destroyHls();
      this.usingDirectRadio = false;
      this.state.isPlaying = false;
      this.state.radioStatus = 'error';
      this.state.radioError = 'Yayın Hatası — Bağlantı kurulamadı';
      this.notifyListeners();
      return;
    }

    this.clearRadioConnectTimer();
    this.destroyHls();
    this.audioElement.pause();
    this.stopDirectRadio();

    const isHls = isHlsStreamUrl(candidate.url);
    this.usingDirectRadio = !candidate.cors;
    this.state.radioStatus = 'connecting';
    this.state.radioError = null;
    this.state.radioUsingFallback = candidate.isFallback;
    this.notifyListeners();

    // Timeout guard: if stream doesn't start playing within timeout, failover silently
    this.radioConnectTimer = window.setTimeout(() => {
      if (
        token === this.radioSessionToken &&
        this.state.source === 'radio' &&
        this.state.radioStatus !== 'live'
      ) {
        this.advanceRadioCandidate(token, 'timeout');
      }
    }, RADIO_CONNECT_TIMEOUT_MS);

    const targetEl = candidate.cors ? this.audioElement : this.directRadioElement;
    if (candidate.cors) {
      targetEl.crossOrigin = 'anonymous';
      targetEl.volume = 1.0;
    } else {
      targetEl.removeAttribute('crossorigin');
      targetEl.volume = this.state.volume;
      this.lastDirectRadioUrl = candidate.url;
    }

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
        maxBufferLength: 15,
        xhrSetup: (xhr) => {
          xhr.withCredentials = false;
        },
      });
      this.hlsInstance = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (token !== this.radioSessionToken) return;
        targetEl.play().catch((err) => {
          if (err?.name === 'AbortError') return;
          this.advanceRadioCandidate(token, 'hls-play-error');
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (token !== this.radioSessionToken) return;
        if (data.fatal) {
          this.advanceRadioCandidate(token, `hls-${data.type}`);
        }
      });

      hls.loadSource(candidate.url);
      hls.attachMedia(targetEl);
      return;
    }

    // Native audio / Icecast / Shoutcast / Safari HLS
    try {
      targetEl.src = candidate.url;
      targetEl.load();
      await targetEl.play();
    } catch (err: unknown) {
      if (token !== this.radioSessionToken) return;
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'AbortError') return;
      this.advanceRadioCandidate(token, errName || 'play-error');
    }
  }

  private advanceRadioCandidate(token: number, _reason: string): void {
    if (token !== this.radioSessionToken || !this.state.isPowerOn || this.state.source !== 'radio') {
      return;
    }
    this.clearRadioConnectTimer();
    this.radioCandidateIndex += 1;
    void this.attemptRadioCandidate(token);
  }

  private markRadioLive(isDirect: boolean): void {
    this.clearRadioConnectTimer();
    this.usingDirectRadio = isDirect;
    if (this.state.source === 'radio') {
      this.state.isPlaying = true;
      this.state.radioStatus = 'live';
      this.state.radioError = null;
      this.startProgressTracking();
      this.notifyListeners();
    }
  }

  /**
   * Loads a local audio track from URL/Blob.
   */
  public async playLocalTrack(
    url: string,
    metadata: { title: string; artist: string; album: string; coverArtUrl: string | null }
  ): Promise<void> {
    if (!this.state.isPowerOn) return;

    if (this.state.source === 'bt') {
      mediaBridge.pause();
      this.btVolumeAccumulator = 0;
      this.btSystemMuted = false;
    }

    this.state.source = 'local';
    this.state.radioStatus = 'idle';
    this.state.radioError = null;
    this.state.radioUsingFallback = false;
    this.state.trackTitle = metadata.title || 'Unknown Track';
    this.state.artist = metadata.artist || 'Unknown Artist';
    this.state.album = metadata.album || 'Local Media';
    this.state.coverArtUrl = metadata.coverArtUrl;
    this.notifyListeners();

    await this.ensureContextRunning();

    this.radioSessionToken++;
    this.clearRadioConnectTimer();
    this.destroyHls();
    this.stopDirectRadio();
    this.usingDirectRadio = false;

    this.audioElement.pause();
    this.stopProgressTracking();
    this.audioElement.crossOrigin = 'anonymous';
    this.audioElement.volume = 1.0;
    this.audioElement.src = url;

    try {
      await this.audioElement.play();
      this.state.isPlaying = true;
      this.startProgressTracking();
    } catch (err) {
      console.warn('Local playback interrupted:', err);
      this.state.isPlaying = false;
    }

    this.notifyListeners();
  }

  /**
   * Revokes Blob URLs (audio tracks and cover art) to prevent memory leaks.
   */
  public revokeTrackUrls(
    tracks: Array<{ url?: string | null; coverArtUrl?: string | null }>
  ): void {
    for (const track of tracks) {
      if (track.url && track.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(track.url);
        } catch {
          // Safe revoke
        }
      }
      if (track.coverArtUrl && track.coverArtUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(track.coverArtUrl);
        } catch {
          // Safe revoke
        }
      }
    }
  }

  public async togglePlay(): Promise<void> {
    if (!this.state.isPowerOn) return;

    if (this.state.source === 'bt') {
      mediaBridge.togglePlay();
      return;
    }

    await this.ensureContextRunning();

    if (this.state.source === 'radio') {
      if (this.state.isPlaying || this.state.radioStatus === 'connecting') {
        this.radioSessionToken++;
        this.clearRadioConnectTimer();
        this.audioElement.pause();
        this.directRadioElement.pause();
        this.stopProgressTracking();
        this.state.isPlaying = false;
        this.state.radioStatus = 'idle';
        this.notifyListeners();
      } else {
        await this.selectStation(this.state.currentStationIndex);
      }
      return;
    }

    if (this.state.isPlaying) {
      this.audioElement.pause();
      this.stopProgressTracking();
      this.state.isPlaying = false;
    } else if (this.audioElement.src) {
      try {
        await this.audioElement.play();
        this.state.isPlaying = true;
        this.startProgressTracking();
      } catch {
        this.state.isPlaying = false;
      }
    }
    this.notifyListeners();
  }

  public async resumePlayback(): Promise<void> {
    if (!this.state.isPowerOn) return;

    if (this.state.source === 'bt') {
      const bt = mediaBridge.getState();
      if (bt.connected && !bt.isPlaying) mediaBridge.togglePlay();
      return;
    }

    await this.ensureContextRunning();
    const el = this.usingDirectRadio ? this.directRadioElement : this.audioElement;
    if (el.src || (this.hlsInstance && this.state.source === 'radio')) {
      try {
        await el.play();
        this.state.isPlaying = true;
        this.startProgressTracking();
      } catch (e) {
        console.warn('Audio resume playback error:', e);
        this.state.isPlaying = false;
      }
    }
    this.notifyListeners();
  }

  public async play(): Promise<void> {
    if (!this.state.isPowerOn) return;
    await this.resumePlayback();
  }

  public pause(): void {
    if (this.state.source === 'bt') {
      if (mediaBridge.getState().isPlaying) mediaBridge.togglePlay();
      return;
    }
    this.audioElement.pause();
    this.directRadioElement.pause();
    this.stopProgressTracking();
    this.state.isPlaying = false;
    this.notifyListeners();
  }

  public stopRadioStream(): void {
    this.radioSessionToken++;
    this.clearRadioConnectTimer();
    this.destroyHls();
    try {
      this.audioElement.pause();
      this.stopProgressTracking();
      this.audioElement.removeAttribute('src');
      this.audioElement.load();
    } catch {
      // Audio element clear safe
    }
    this.stopDirectRadio();
    this.usingDirectRadio = false;
    this.state.isPlaying = false;
    this.state.radioStatus = 'idle';
    this.state.radioError = null;
    this.notifyListeners();
  }

  public setRadioNoise(enabled: boolean): void {
    this.setFmStatic(enabled);
  }

  public seek(seconds: number): void {
    if (!this.state.isPowerOn) return;
    if (this.state.source !== 'local') return;
    if (isFinite(seconds)) {
      const targetTime = Math.max(0, Math.min(seconds, this.audioElement.duration || 0));
      this.audioElement.currentTime = targetTime;
      this.state.currentTime = targetTime;
      this.notifyListeners();
    }
  }

  /**
   * Sets Volume (0.0 to 1.0) synced across MasterGainNode and direct fallback radio element.
   */
  public setVolume(vol: number): void {
    const prevVol = this.state.volume;
    const clamped = Math.max(0, Math.min(1, vol));
    if (clamped > 0) this.lastNonZeroVolume = clamped;
    this.state.volume = clamped;
    this.saveStateToStorage();

    // Forward volume & mute adjustments directly to Windows system volume when in BT Audio mode
    if (this.state.source === 'bt') {
      if (clamped === 0 && prevVol > 0) {
        if (!this.btSystemMuted) {
          this.btSystemMuted = true;
          mediaBridge.toggleMute();
        }
        this.btVolumeAccumulator = 0;
      } else if (clamped > 0 && prevVol === 0 && this.btSystemMuted) {
        this.btSystemMuted = false;
        mediaBridge.toggleMute();
        this.btVolumeAccumulator = 0;
      } else {
        const delta = clamped - prevVol;
        this.btVolumeAccumulator += delta;
        const stepSize = 0.02; // Matches Windows 2% per VK_VOLUME_UP/DOWN tap
        let stepsSent = 0;
        while (this.btVolumeAccumulator >= stepSize && stepsSent < 6) {
          mediaBridge.volumeUp();
          this.btVolumeAccumulator -= stepSize;
          stepsSent++;
        }
        while (this.btVolumeAccumulator <= -stepSize && stepsSent < 6) {
          mediaBridge.volumeDown();
          this.btVolumeAccumulator += stepSize;
          stepsSent++;
        }
        if (stepsSent > 0) this.btSystemMuted = false;
      }
    }

    // Ensure routed HTMLAudioElement stays at 1.0 when routed through Web Audio DSP
    if (this.mediaSourceNode) {
      this.audioElement.volume = 1.0;
    }
    // Keep unrouted fallback radio element perfectly synced
    this.directRadioElement.volume = clamped;

    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.015);
      } catch {
        this.masterGain.gain.value = clamped;
      }
    }

    this.notifyListeners();
  }

  public toggleMute(): void {
    if (this.state.source === 'bt') {
      if (this.state.volume > 0) {
        this.lastNonZeroVolume = this.state.volume;
        this.btSystemMuted = true;
        mediaBridge.toggleMute();
        this.state.volume = 0;
      } else {
        this.btSystemMuted = false;
        mediaBridge.toggleMute();
        this.state.volume = this.lastNonZeroVolume || 0.35;
      }
      this.btVolumeAccumulator = 0;
      this.saveStateToStorage();
      this.notifyListeners();
      return;
    }

    if (this.state.volume > 0) {
      this.lastNonZeroVolume = this.state.volume;
      this.setVolume(0);
    } else {
      this.setVolume(this.lastNonZeroVolume || 0.35);
    }
  }

  public setBalance(pan: number): void {
    const clamped = Math.max(-1, Math.min(1, pan));
    this.state.balance = clamped;
    this.saveStateToStorage();

    if (this.pannerNode && this.ctx) {
      this.pannerNode.pan.setValueAtTime(clamped, this.ctx.currentTime);
    }
    this.notifyListeners();
  }

  public setEqGain(bandIndex: number, gainDb: number): void {
    if (bandIndex < 0 || bandIndex >= EQ_FREQUENCIES.length) return;
    const clamped = Math.max(-12, Math.min(12, gainDb));
    this.state.eqGains[bandIndex] = clamped;
    this.state.currentPreset = 'CUSTOM';
    this.saveStateToStorage();

    const filter = this.eqFilters[bandIndex];
    if (filter && this.ctx) {
      filter.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
    this.notifyListeners();
  }

  public applyEqPreset(presetId: string): void {
    const preset = PIONEER_EQ_PRESETS[presetId];
    if (!preset) return;

    this.state.currentPreset = preset.id;
    this.state.eqGains = [...preset.gains];
    this.saveStateToStorage();

    this.eqFilters.forEach((filter, index) => {
      if (filter && this.ctx) {
        filter.gain.setValueAtTime(this.state.eqGains[index], this.ctx.currentTime);
      }
    });

    this.notifyListeners();
  }

  public applyEqSettings(gains: number[], presetName = 'CUSTOM'): void {
    this.state.currentPreset = presetName;
    this.state.eqGains = [...gains];
    this.saveStateToStorage();

    this.eqFilters.forEach((filter, index) => {
      if (filter && this.ctx && gains[index] !== undefined) {
        filter.gain.setValueAtTime(gains[index], this.ctx.currentTime);
      }
    });

    this.notifyListeners();
  }

  public setSoundRetriever(enabled: boolean): void {
    this.state.soundRetriever = enabled;
    this.saveStateToStorage();
    if (this.ctx && this.soundRetrieverHighFilter && this.soundRetrieverLowFilter) {
      this.soundRetrieverHighFilter.gain.setValueAtTime(enabled ? 3.5 : 0, this.ctx.currentTime);
      this.soundRetrieverLowFilter.gain.setValueAtTime(enabled ? 2.5 : 0, this.ctx.currentTime);
    }
    this.notifyListeners();
  }

  public setSubBassBoost(enabled: boolean): void {
    this.state.subBassBoost = enabled;
    this.saveStateToStorage();
    if (this.ctx && this.subBassFilter) {
      this.subBassFilter.gain.setValueAtTime(enabled ? 6 : 0, this.ctx.currentTime);
    }
    this.notifyListeners();
  }

  public setLoudness(enabled: boolean): void {
    this.state.loudness = enabled;
    this.saveStateToStorage();
    if (this.ctx && this.loudnessFilter) {
      this.loudnessFilter.gain.setValueAtTime(enabled ? 4 : 0, this.ctx.currentTime);
    }
    this.notifyListeners();
  }

  /**
   * Returns normalized frequency bins (0.0 to 1.0) for visualizers.
   * Uses real FFT AnalyserNode data for local files and CORS-enabled radio streams;
   * falls back to procedural simulation ONLY for direct non-CORS radio or external BT Audio.
   */
  public getVisualizerData(binCount = 16): number[] {
    if (!this.state.isPlaying || !this.state.isPowerOn) {
      return new Array(binCount).fill(0);
    }

    if (this.analyserNode && !this.usingDirectRadio && this.state.source !== 'bt') {
      const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
      this.analyserNode.getByteFrequencyData(dataArray);

      let totalEnergy = 0;
      for (let i = 0; i < dataArray.length; i++) {
        totalEnergy += dataArray[i];
      }

      if (totalEnergy > 5 || this.state.source === 'local') {
        const step = Math.max(1, Math.floor(dataArray.length / binCount));
        const result: number[] = [];

        for (let i = 0; i < binCount; i++) {
          let sum = 0;
          let count = 0;
          for (let j = 0; j < step && i * step + j < dataArray.length; j++) {
            sum += dataArray[i * step + j] || 0;
            count++;
          }
          const avg = count > 0 ? sum / count : 0;
          const boost = i < 4 ? 1.25 : i < 10 ? 1.1 : 1.0;
          result.push(Math.min(1, (avg / 255) * boost));
        }
        return result;
      }
    }

    // Smooth procedural visualizer ONLY when direct non-CORS stream or external BT Audio is active
    const time = Date.now() * 0.006;
    const fallback: number[] = [];

    for (let i = 0; i < binCount; i++) {
      const freqFactor = (i + 1) * 0.7;
      const wave1 = Math.sin(time * 1.4 + freqFactor) * 0.35 + 0.35;
      const wave2 = Math.cos(time * 2.1 + i * 0.5) * 0.25 + 0.25;
      const noise = Math.random() * 0.14;
      const bassWeight = i < 4 ? 0.28 : i < 8 ? 0.14 : 0;
      const val = Math.max(0.08, Math.min(1.0, wave1 + wave2 + noise + bassWeight));
      fallback.push(val);
    }

    return fallback;
  }

  public getState(): AudioEngineState {
    return { ...this.state };
  }

  public getDirectRadioUrl(): string | null {
    return this.lastDirectRadioUrl;
  }

  public subscribe(callback: (state: AudioEngineState) => void): () => void {
    this.listeners.add(callback);
    callback(this.getState());
    return () => {
      this.listeners.delete(callback);
    };
  }

  public subscribeEnded(callback: () => void): () => void {
    this.onEndedCallbacks.add(callback);
    return () => {
      this.onEndedCallbacks.delete(callback);
    };
  }

  private notifyListeners(): void {
    const currentState = this.getState();
    this.listeners.forEach((listener) => listener(currentState));
  }

  private setupAudioElementEvents(): void {
    this.audioElement.addEventListener('timeupdate', () => {
      if (this.state.source !== 'local') return;
      this.state.currentTime = this.audioElement.currentTime;
      this.state.duration = isNaN(this.audioElement.duration) ? 0 : this.audioElement.duration;
      this.notifyListeners();
    });

    this.audioElement.addEventListener('waiting', () => {
      if (this.state.source === 'radio' && !this.usingDirectRadio && this.state.isPowerOn) {
        this.state.radioStatus = 'connecting';
        this.notifyListeners();
      }
    });

    this.audioElement.addEventListener('playing', () => {
      if (this.state.source === 'radio' && !this.usingDirectRadio) {
        this.markRadioLive(false);
      } else if (this.state.source === 'local') {
        this.state.isPlaying = true;
        this.startProgressTracking();
        this.notifyListeners();
      }
    });

    this.audioElement.addEventListener('pause', () => {
      this.stopProgressTracking();
    });

    this.audioElement.addEventListener('ended', () => {
      this.stopProgressTracking();
      if (this.state.source === 'local') {
        this.state.isPlaying = false;
        this.notifyListeners();
        this.onEndedCallbacks.forEach((cb) => {
          try {
            cb();
          } catch (e) {
            console.error('Error in onEnded callback:', e);
          }
        });
      }
    });

    this.audioElement.addEventListener('error', () => {
      if (this.state.source === 'radio' && !this.usingDirectRadio) {
        this.advanceRadioCandidate(this.radioSessionToken, 'audio-error');
        return;
      }
      this.stopProgressTracking();
      this.state.isPlaying = false;
      this.notifyListeners();
    });
  }

  private setupDirectRadioEvents(): void {
    this.directRadioElement.addEventListener('waiting', () => {
      if (this.state.source === 'radio' && this.usingDirectRadio && this.state.isPowerOn) {
        this.state.radioStatus = 'connecting';
        this.notifyListeners();
      }
    });

    this.directRadioElement.addEventListener('playing', () => {
      if (this.state.source === 'radio' && this.usingDirectRadio) {
        this.markRadioLive(true);
      }
    });

    this.directRadioElement.addEventListener('error', () => {
      if (this.state.source === 'radio' && this.usingDirectRadio) {
        this.advanceRadioCandidate(this.radioSessionToken, 'direct-audio-error');
      }
    });
  }

  private startProgressTracking(): void {
    this.stopProgressTracking();

    const update = () => {
      if (this.state.source !== 'local') {
        this.stopProgressTracking();
        return;
      }
      if (this.audioElement.paused || !this.state.isPlaying) {
        this.stopProgressTracking();
        return;
      }
      this.state.currentTime = this.audioElement.currentTime;
      this.state.duration = isNaN(this.audioElement.duration) ? 0 : this.audioElement.duration;
      this.animFrameId = requestAnimationFrame(update);
    };
    this.animFrameId = requestAnimationFrame(update);
  }

  private stopProgressTracking(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }
}

// Global Singleton Instance
export const audioEngine = new AudioEngine();
