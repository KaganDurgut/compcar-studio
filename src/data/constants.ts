/**
 * CompCar Studio - Data Constants
 * Turkish & International Live Radio Stations, OEM EQ Presets, Deck Dimensions & Defaults
 */

import { DeckId } from '../types/audio';

export interface RadioStation {
  id: string;
  name: string;
  frequency: string; // e.g., "100.0 FM"
  genre: string;
  streamUrl: string;
  rdsText: string;
  city: string;
  logoText: string;
}

export interface EqPreset {
  id: string;
  name: string; // "SUPER BASS", "POWERFUL", "NATURAL", "VOCAL", "FLAT", "CUSTOM"
  gains: [number, number, number, number, number, number, number]; // 63Hz, 160Hz, 400Hz, 1kHz, 2.5kHz, 6.3kHz, 16kHz
}

// 7 Standard ISO Center Frequencies for Car Audio Graphic Equalizers
export const EQ_FREQUENCIES = [63, 160, 400, 1000, 2500, 6300, 16000] as const;

// Authentic Pioneer Car Stereo EQ Presets (dB values -12dB to +12dB)
export const PIONEER_EQ_PRESETS: Record<string, EqPreset> = {
  SUPER_BASS: {
    id: 'SUPER_BASS',
    name: 'SUPER BASS',
    gains: [8, 6, 2, 0, 0, 2, 4],
  },
  POWERFUL: {
    id: 'POWERFUL',
    name: 'POWERFUL',
    gains: [6, 4, 1, 0, 1, 4, 6],
  },
  NATURAL: {
    id: 'NATURAL',
    name: 'NATURAL',
    gains: [3, 2, 0, 0, 1, 2, 3],
  },
  VOCAL: {
    id: 'VOCAL',
    name: 'VOCAL',
    gains: [-2, 0, 2, 4, 3, 1, -1],
  },
  FLAT: {
    id: 'FLAT',
    name: 'FLAT',
    gains: [0, 0, 0, 0, 0, 0, 0],
  },
  CUSTOM: {
    id: 'CUSTOM',
    name: 'CUSTOM',
    gains: [0, 0, 0, 0, 0, 0, 0],
  },
};

// Turkish & International Verified High-Reliability Live Radio Streams
export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'power_fm',
    name: 'POWER FM',
    frequency: '100.0',
    genre: 'Yabancı Pop / Hit',
    streamUrl: 'https://listen.powerapp.com.tr/powerfm/mpeg/icecast.audio',
    rdsText: 'POWER FM 100.0 - EN COK CALAN HIT MUZIK',
    city: 'ISTANBUL',
    logoText: 'POWER',
  },
  {
    id: 'kral_fm',
    name: 'KRAL FM',
    frequency: '92.0',
    genre: 'Arabesk & Fantezi',
    streamUrl: 'https://listen.radyoland.com/listen/kralfm/icecast.audio',
    rdsText: 'KRAL FM - ILAC GIBI GELEN RADYO',
    city: 'ISTANBUL',
    logoText: 'KRAL',
  },
  {
    id: 'metro_fm',
    name: 'METRO FM',
    frequency: '97.2',
    genre: 'International Hits / Dance',
    streamUrl: 'https://listen.powerapp.com.tr/metrofm/mpeg/icecast.audio',
    rdsText: 'METRO FM 97.2 - MUSIC OF THE CITY',
    city: 'ISTANBUL',
    logoText: 'METRO',
  },
  {
    id: 'virgin_radio',
    name: 'VIRGIN RADIO',
    frequency: '101.4',
    genre: 'Contemporary Pop / Hip-Hop',
    streamUrl: 'https://listen.powerapp.com.tr/virginradioturkiye/mpeg/icecast.audio',
    rdsText: 'VIRGIN RADIO TURKIYE - BEST VIBES',
    city: 'ISTANBUL',
    logoText: 'VIRGIN',
  },
  {
    id: 'joy_turk',
    name: 'JOY TURK',
    frequency: '89.0',
    genre: 'Turkce Slow / Akustik',
    streamUrl: 'https://listen.powerapp.com.tr/joyturk/mpeg/icecast.audio',
    rdsText: 'JOY TURK - ASK VE DUYGU DOLU SARKILAR',
    city: 'ISTANBUL',
    logoText: 'JOY',
  },
  {
    id: 'fenomen_fm',
    name: 'RADYO FENOMEN',
    frequency: '100.4',
    genre: 'EDM / Dance Club Hits',
    streamUrl: 'https://listen.powerapp.com.tr/fenomen/mpeg/icecast.audio',
    rdsText: 'RADYO FENOMEN - MAXIMUM HIT MUSIC',
    city: 'ISTANBUL',
    logoText: 'FENOMEN',
  },
  {
    id: 'trt_radyo3',
    name: 'TRT RADYO 3',
    frequency: '88.2',
    genre: 'Klasik & Caz',
    streamUrl: 'https://radyotvonline.com/listen/trtradyo3',
    rdsText: 'TRT RADYO 3 - KLASIK VE CAZ MUZIK KULTURU',
    city: 'ANKARA',
    logoText: 'TRT 3',
  },
  {
    id: 'super_fm',
    name: 'SUPER FM',
    frequency: '90.8',
    genre: 'Turkce Pop',
    streamUrl: 'https://listen.powerapp.com.tr/superfm/mpeg/icecast.audio',
    rdsText: 'SUPER FM 90.8 - EN IYI TURKCE HITLER',
    city: 'ISTANBUL',
    logoText: 'SUPER',
  },
];

export interface DeckMeta {
  id: DeckId;
  name: string;
  subtitle: string;
  year: string;
  type: string;
  width: number;
  height: number;
  primaryColor: string;
}

export const SUPPORTED_DECKS: Record<DeckId, DeckMeta> = {
  pioneer: {
    id: 'pioneer',
    name: 'Pioneer DEH-P88RS',
    subtitle: 'Audiophile Reference OEL Display',
    year: '2006',
    type: 'Single-DIN High-End Hi-Fi',
    width: 780,
    height: 260,
    primaryColor: '#60a5fa', // Blue/White OLED
  },
  clio3: {
    id: 'clio3',
    name: 'Renault Clio 3 Update List',
    subtitle: 'Split-Screen Amber RDS & In-Dash Cassette',
    year: '2008',
    type: 'OEM Split-Architecture Cassette/Tuner',
    width: 440,
    height: 490,
    primaryColor: '#f97316', // Amber Dot-Matrix
  },
  clio4: {
    id: 'clio4',
    name: 'Renault Clio 4 MediaNav Evolution',
    subtitle: 'Touchscreen Infotainment System',
    year: '2015',
    type: 'Double-DIN Touchscreen Navi/Media',
    width: 780,
    height: 580,
    primaryColor: '#38bdf8', // LG MediaNav Cyan/Blue
  },
  vwpolo: {
    id: 'vwpolo',
    name: 'Volkswagen Polo 6R RCD 310',
    subtitle: 'Deep Royal Blue LCD Matrix & Ruby Buttons',
    year: '2011',
    type: 'OEM Double-DIN CD/MP3 (Locked 680px)',
    width: 680,
    height: 540,
    primaryColor: '#2563eb', // Royal Blue LCD + Red buttons
  },
  fiategea: {
    id: 'fiategea',
    name: 'Fiat Egea Uconnect 5.0 LIVE',
    subtitle: 'Matte Black Infotainment & Retractable 12V Console',
    year: '2017',
    type: 'OEM Touch Infotainment & Lower Console',
    width: 780,
    height: 580,
    primaryColor: '#ef4444', // Dark Red & Ruby
  },
  bmwbusiness: {
    id: 'bmwbusiness',
    name: 'BMW Business CD (E46 / E39)',
    subtitle: 'Iconic Amber LCD & Hi-Fi Dual Rotary Encoders',
    year: '2002',
    type: 'OEM Single-DIN CD Receiver (Blaupunkt/Alpine)',
    width: 780,
    height: 260,
    primaryColor: '#f59e0b', // Deep Amber / Orange
  },
  mercedes10: {
    id: 'mercedes10',
    name: 'Mercedes-Benz Audio 10 CD',
    subtitle: 'Becker OEM Pure Dot-Matrix (W203 / W210 / W208)',
    year: '2001',
    type: 'OEM Single-DIN Becker CD Tuner',
    width: 780,
    height: 260,
    primaryColor: '#eab308', // Soft Mercedes Amber/Yellow LED
  },
  ford6000: {
    id: 'ford6000',
    name: 'Ford 6000 CD',
    subtitle: 'Iconic Green LCD & Silver Rotary (Focus / Fiesta / Mondeo)',
    year: '2006',
    type: 'OEM Double-DIN CD / AUX Receiver',
    width: 780,
    height: 400,
    primaryColor: '#7DA838', // Iconic Ford Green LCD
  },
};
