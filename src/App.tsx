import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DeckId, AudioTrack } from './types/audio';
import { DesktopDecorContainer } from './components/DesktopDecorContainer';
import { PioneerUnit } from './components/StereoUnit';
import { Clio3Unit } from './components/Clio3Unit';
import { Clio4MediaNavUnit } from './components/Clio4MediaNavUnit';
import { VwPoloUnit } from './components/VwPoloUnit';
import { FiatEgeaUnit } from './components/FiatEgeaUnit';
import { BmwBusinessUnit } from './components/BmwBusinessUnit';
import { MercedesAudio10Unit } from './components/MercedesAudio10Unit';
import { Ford6000CdUnit } from './components/Ford6000CdUnit';
import { EqualizerModal } from './components/EqualizerModal';
import { UsbFileLoader } from './components/UsbFileLoader';
import AboutModal from './components/AboutModal';
import { DeckSelectorModal } from './components/DeckSelectorModal';
import { audioEngine, AudioEngineState, PlaybackSource } from './audio/audioEngine';
import { mediaBridge } from './audio/mediaBridge';
import { RADIO_STATIONS } from './data/constants';
import { RadioTower, CheckCircle2, X } from 'lucide-react';

const DISCLAIMER_STORAGE_KEY = 'compcar_radio_disclaimer_seen';

export default function App() {
  const initialAudio = audioEngine.getState();
  const [currentDeck, setCurrentDeck] = useState<DeckId>('pioneer');
  const [playlist, setPlaylist] = useState<AudioTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPowerOn, setIsPowerOn] = useState(true);
  const [preMuteVolume, setPreMuteVolume] = useState(initialAudio.volume || 0.35);

  const [audioState, setAudioState] = useState<AudioEngineState>(initialAudio);

  const [showRadioDisclaimer, setShowRadioDisclaimer] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(DISCLAIMER_STORAGE_KEY) !== 'true';
  });

  // Modallar
  const [isEqOpen, setIsEqOpen] = useState(false);
  const [isLoaderOpen, setIsLoaderOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  // Mutable refs
  const playlistRef = useRef<AudioTrack[]>(playlist);
  playlistRef.current = playlist;

  const currentTrackIndexRef = useRef(currentTrackIndex);
  currentTrackIndexRef.current = currentTrackIndex;

  const isPowerOnRef = useRef(isPowerOn);
  isPowerOnRef.current = isPowerOn;

  const preMuteVolumeRef = useRef(preMuteVolume);
  preMuteVolumeRef.current = preMuteVolume;

  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = isEqOpen || isLoaderOpen || isAboutOpen || isGalleryOpen;

  const wasPlayingRef = useRef<boolean>(false);
  const savedSourceRef = useRef<PlaybackSource>('standby');
  const savedStationIndexRef = useRef<number>(0);

  useEffect(() => {
    const unsub = audioEngine.subscribe((s) => setAudioState(s));
    return () => unsub();
  }, []);

  const handleDismissDisclaimer = () => {
    setShowRadioDisclaimer(false);
    try {
      localStorage.setItem(DISCLAIMER_STORAGE_KEY, 'true');
    } catch {}
  };

  const handleTogglePower = useCallback(() => {
    const nextPower = !isPowerOnRef.current;
    const currentAudio = audioEngine.getState();

    if (!nextPower) {
      wasPlayingRef.current = currentAudio.isPlaying;
      savedSourceRef.current = currentAudio.source;
      savedStationIndexRef.current = currentAudio.currentStationIndex;

      setIsPowerOn(false);
      isPowerOnRef.current = false;

      audioEngine.setPower(false);
      if (currentAudio.source === 'radio') {
        audioEngine.stopRadioStream();
      }
    } else {
      setIsPowerOn(true);
      isPowerOnRef.current = true;
      audioEngine.setPower(true);
      audioEngine.playDeckRotaryTick();

      if (wasPlayingRef.current) {
        if (savedSourceRef.current === 'radio') {
          audioEngine.selectStation(savedStationIndexRef.current);
        } else if (savedSourceRef.current === 'bt') {
          audioEngine.enterBtMode();
        } else if (savedSourceRef.current === 'local') {
          const list = playlistRef.current;
          if (list.length > 0) {
            audioEngine.resumePlayback();
          }
        }
      }
    }
  }, []);

  const playTrackAtIndex = useCallback((index: number, autoStart = true) => {
    if (!isPowerOnRef.current) return;

    const list = playlistRef.current;
    if (list.length === 0) return;

    const safeIndex = (index + list.length) % list.length;
    setCurrentTrackIndex(safeIndex);
    currentTrackIndexRef.current = safeIndex;

    const track = list[safeIndex];
    if (autoStart) {
      audioEngine.playLocalTrack(track.url, {
        title: track.title,
        artist: track.artist,
        album: track.album,
        coverArtUrl: track.coverArtUrl,
      });
    }
  }, []);

  useEffect(() => {
    const unsubEnded = audioEngine.subscribeEnded(() => {
      if (!isPowerOnRef.current) return;
      const currentAudio = audioEngine.getState();
      const list = playlistRef.current;

      if (currentAudio.source === 'local' && list.length > 0) {
        const nextIndex = (currentTrackIndexRef.current + 1) % list.length;
        playTrackAtIndex(nextIndex, true);
      }
    });

    return () => unsubEnded();
  }, [playTrackAtIndex]);

  const handleNext = useCallback(() => {
    if (!isPowerOnRef.current) return;

    const currentAudio = audioEngine.getState();

    if (currentAudio.source === 'bt') {
      mediaBridge.next();
    } else if (currentAudio.source === 'local') {
      const list = playlistRef.current;
      if (list.length > 0) {
        const nextIdx = (currentTrackIndexRef.current + 1) % list.length;
        playTrackAtIndex(nextIdx, true);
      }
    } else {
      audioEngine.nextStation();
    }
    audioEngine.playDeckRotaryTick();
  }, [playTrackAtIndex]);

  const handlePrev = useCallback(() => {
    if (!isPowerOnRef.current) return;

    const currentAudio = audioEngine.getState();

    if (currentAudio.source === 'bt') {
      mediaBridge.prev();
    } else if (currentAudio.source === 'local') {
      const list = playlistRef.current;
      if (list.length > 0) {
        const prevIdx = (currentTrackIndexRef.current - 1 + list.length) % list.length;
        playTrackAtIndex(prevIdx, true);
      }
    } else {
      audioEngine.prevStation();
    }
    audioEngine.playDeckRotaryTick();
  }, [playTrackAtIndex]);

  const handleTrackSelect = (track: AudioTrack) => {
    if (!isPowerOnRef.current) return;

    const idx = playlist.findIndex((t) => t.id === track.id);
    if (idx !== -1) {
      setCurrentTrackIndex(idx);
      currentTrackIndexRef.current = idx;
    }

    audioEngine.playLocalTrack(track.url, {
      title: track.title,
      artist: track.artist,
      album: track.album,
      coverArtUrl: track.coverArtUrl,
    });
  };

  // Web Klavye Kısayolları
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (isModalOpenRef.current) return;
      const currentAudio = audioEngine.getState();

      if (e.code === 'KeyP') {
        e.preventDefault();
        handleTogglePower();
        return;
      }

      if (!isPowerOnRef.current) return;

      if (e.code === 'Space') {
        e.preventDefault();
        audioEngine.togglePlay();
        return;
      }

      if (e.code === 'ArrowUp') {
        e.preventDefault();
        const next = Math.min(1, Math.round((currentAudio.volume + 0.02) * 100) / 100);
        audioEngine.setVolume(next);
        audioEngine.playDeckRotaryTick();
        return;
      }

      if (e.code === 'ArrowDown') {
        e.preventDefault();
        const next = Math.max(0, Math.round((currentAudio.volume - 0.02) * 100) / 100);
        audioEngine.setVolume(next);
        audioEngine.playDeckRotaryTick();
        return;
      }

      if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
        return;
      }

      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        if (currentAudio.volume > 0) {
          setPreMuteVolume(currentAudio.volume);
          preMuteVolumeRef.current = currentAudio.volume;
          audioEngine.setVolume(0);
        } else {
          audioEngine.setVolume(preMuteVolumeRef.current || 0.15);
        }
        audioEngine.playDeckRotaryTick();
        return;
      }

      if (e.code === 'KeyS') {
        e.preventDefault();
        if (currentAudio.source === 'radio') {
          audioEngine.enterBtMode();
        } else if (currentAudio.source === 'bt') {
          if (playlistRef.current.length > 0) {
            playTrackAtIndex(currentTrackIndexRef.current, true);
          } else {
            audioEngine.selectStation(currentAudio.currentStationIndex);
          }
        } else {
          audioEngine.selectStation(currentAudio.currentStationIndex);
        }
        audioEngine.playDeckRotaryTick();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, playTrackAtIndex, handleTogglePower]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center m-0 p-0 overflow-x-hidden">
      <DesktopDecorContainer
        currentDeck={currentDeck}
        onDeckChange={setCurrentDeck}
        onOpenEqualizer={() => setIsEqOpen(true)}
        onOpenLoader={() => setIsLoaderOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenGallery={() => setIsGalleryOpen(true)}
        playlist={playlist}
        currentTrackIndex={currentTrackIndex}
        audioState={audioState}
        onSelectTrackIndex={(idx) => playTrackAtIndex(idx, true)}
      >
        {currentDeck === 'pioneer' && (
          <PioneerUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'clio3' && (
          <Clio3Unit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'clio4' && (
          <Clio4MediaNavUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'vwpolo' && (
          <VwPoloUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'fiategea' && (
          <FiatEgeaUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'bmwbusiness' && (
          <BmwBusinessUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'mercedes10' && (
          <MercedesAudio10Unit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            currentTrackIndex={currentTrackIndex}
            totalTracks={playlist.length}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}

        {currentDeck === 'ford6000' && (
          <Ford6000CdUnit
            onOpenEqualizer={() => setIsEqOpen(true)}
            onOpenLoader={() => setIsLoaderOpen(true)}
            onNextTrack={handleNext}
            onPrevTrack={handlePrev}
            isPowerOn={isPowerOn}
            onTogglePower={handleTogglePower}
          />
        )}
      </DesktopDecorContainer>

      {/* Canlı Radyo Bilgilendirmesi */}
      {showRadioDisclaimer && (
        <div className="fixed top-6 right-6 z-50 max-w-[420px] animate-fadeIn">
          <div className="p-3.5 rounded-2xl bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 shadow-2xl flex items-start gap-3 text-xs text-zinc-300">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <RadioTower className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="font-bold text-white tracking-tight">Canlı Radyo Akışı</div>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                İnternet bağlantınıza veya radyo sunucu yoğunluğuna bağlı olarak yayınlarda kısa gecikmeler yaşanabilir.
              </p>
              <div className="mt-2.5">
                <button
                  onClick={handleDismissDisclaimer}
                  className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[11px] flex items-center gap-1.5 shadow transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Anladım</span>
                </button>
              </div>
            </div>
            <button
              onClick={handleDismissDisclaimer}
              className="text-zinc-500 hover:text-zinc-300 transition-colors p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Modallar */}
      <EqualizerModal isOpen={isEqOpen} onClose={() => setIsEqOpen(false)} />
      <UsbFileLoader
        isOpen={isLoaderOpen}
        onClose={() => setIsLoaderOpen(false)}
        playlist={playlist}
        onPlaylistUpdate={(newTracks) => {
          setPlaylist(newTracks);
          playlistRef.current = newTracks;
        }}
        onTrackSelect={handleTrackSelect}
      />
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      <DeckSelectorModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        currentDeck={currentDeck}
        onSelectDeck={setCurrentDeck}
      />
    </div>
  );
}