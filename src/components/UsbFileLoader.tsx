/**
 * CompCar Studio - UsbFileLoader Component
 * Allows users to load single/multiple audio files (.flac, .mp3, .wav, .ogg, .m4a)
 * or entire music folders, AND connect directly to Spotify / YouTube Music (BT Audio).
 * Extracts embedded ID3/FLAC cover art via pure JS binary parser.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  FolderOpen,
  Music,
  Disc,
  Upload,
  Bluetooth,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { mediaBridge } from '../audio/mediaBridge';
import { parseAudioMetadata } from '../audio/metadataParser';
import { AudioTrack } from '../types/audio';
import type { SystemMediaState } from '../types/electron';

interface UsbFileLoaderProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: AudioTrack[];
  onPlaylistUpdate: (tracks: AudioTrack[]) => void;
  onTrackSelect: (track: AudioTrack) => void;
}

export const UsbFileLoader: React.FC<UsbFileLoaderProps> = ({
  isOpen,
  onClose,
  playlist,
  onPlaylistUpdate,
  onTrackSelect,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [btState, setBtState] = useState<SystemMediaState>(mediaBridge.getState());

  useEffect(() => {
    const unsub = mediaBridge.subscribe((s) => setBtState(s));
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleFilesChosen = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);

    const newTracks: AudioTrack[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (
        file.type.startsWith('audio/') ||
        file.name.match(/\.(mp3|flac|wav|ogg|m4a|aac)$/i)
      ) {
        const objectUrl = URL.createObjectURL(file);
        const meta = await parseAudioMetadata(file);

        newTracks.push({
          id: `${file.name}-${Date.now()}-${i}`,
          url: objectUrl,
          title: meta.title,
          artist: meta.artist,
          album: meta.album,
          coverArtUrl: meta.coverArtUrl,
        });
      }
    }

    if (newTracks.length > 0) {
      const updated = [...playlist, ...newTracks];
      onPlaylistUpdate(updated);
      // Play first uploaded track immediately
      onTrackSelect(newTracks[0]);
    }

    setIsProcessing(false);
  };

  const handleSelectFiles = () => {
    fileInputRef.current?.click();
  };

  const handleConnectBtAudio = () => {
    audioEngine.enterBtMode();
    audioEngine.playDeckRotaryTick();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-[640px] max-w-full max-h-[88vh] bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between text-zinc-100 font-sans">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Disc className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Müzik Kaynakları &amp; Çalma Listesi
              </h2>
              <p className="text-[11px] text-zinc-400">
                Spotify / YouTube Music (BT Audio) veya Yerel FLAC / MP3 / WAV / M4A
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spotify / YouTube Music Live Media Bridge Card */}
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-br from-[#0e1928] via-zinc-900 to-[#1a1122] border border-sky-500/35 shadow-inner">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0 overflow-hidden">
                {btState.connected && btState.coverArtUrl ? (
                  <img
                    src={btState.coverArtUrl}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Bluetooth className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    Spotify / YouTube Music Bağlan
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                      btState.connected
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : btState.available
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    }`}
                  >
                    {btState.connected
                      ? mediaBridge.getProviderLabel(btState.provider, btState.sourceApp)
                      : btState.available
                      ? 'BEKLENİYOR'
                      : 'WEB MODU'}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                  {btState.connected
                    ? `${btState.title || 'Parça'} — ${btState.artist || btState.sourceApp}`
                    : btState.statusMessage || 'Spotify veya YouTube Music açık değil — Başlat / Bağlan'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {btState.available && (
                <button
                  onClick={() => mediaBridge.refresh()}
                  className="p-2 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 cursor-pointer transition-colors"
                  title="Oturumu Yenile"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={handleConnectBtAudio}
                className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>BT Audio</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-white/10">
            <button
              onClick={() => void mediaBridge.openProvider('spotify')}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1DB954]/15 hover:bg-[#1DB954]/25 border border-[#1DB954]/40 text-[#4ade80] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Spotify Başlat</span>
            </button>
            <button
              onClick={() => void mediaBridge.openProvider('ytmusic')}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>YouTube Music Başlat</span>
            </button>
          </div>
        </div>

        {/* Hidden HTML5 File Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a"
          multiple
          className="hidden"
          onChange={(e) => handleFilesChosen(e.target.files)}
        />
        <input
          ref={folderInputRef}
          type="file"
          webkitdirectory=""
          className="hidden"
          onChange={(e) => handleFilesChosen(e.target.files)}
        />

        {/* Top Upload Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            onClick={handleSelectFiles}
            className="p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 flex flex-col items-center justify-center gap-1.5 text-center transition-all group cursor-pointer"
          >
            <Upload className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-xs font-bold text-white">Müzik Dosyası Seç</div>
              <div className="text-[10px] text-zinc-400">Çoklu MP3, FLAC, WAV, M4A</div>
            </div>
          </button>

          <button
            onClick={() => folderInputRef.current?.click()}
            className="p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 flex flex-col items-center justify-center gap-1.5 text-center transition-all group cursor-pointer"
          >
            <FolderOpen className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-xs font-bold text-white">Klasör Yükle</div>
              <div className="text-[10px] text-zinc-400">Tüm albüm veya müzik klasörü</div>
            </div>
          </button>
        </div>

        {/* Playlist Area */}
        <div className="flex-1 overflow-y-auto max-h-[260px] bg-zinc-900/60 rounded-2xl border border-zinc-800/80 p-3 mb-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-2 px-1">
            <span>
              {isProcessing ? 'DOSYALAR OKUNUYOR...' : `YÜKLENEN PARÇALAR (${playlist.length})`}
            </span>
            {playlist.length > 0 && (
              <button
                onClick={() => {
                  audioEngine.revokeTrackUrls(playlist);
                  onPlaylistUpdate([]);
                }}
                className="text-rose-400 hover:text-rose-300 text-[11px] cursor-pointer"
              >
                Listeyi Temizle
              </button>
            )}
          </div>

          {playlist.length === 0 ? (
            <div className="h-28 flex flex-col items-center justify-center text-center p-4">
              <Music className="w-7 h-7 text-zinc-600 mb-2" />
              <div className="text-xs font-bold text-zinc-400">
                Henüz şarkı yüklenmedi
              </div>
              <div className="text-[10px] text-zinc-500 max-w-[300px] mt-1">
                Teyp üniteleri yerel medya seçilmediğinde otantik "NO DISC" / "NO CASSETTE" durumunda bekler.
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {playlist.map((track, i) => (
                <div
                  key={track.id}
                  onClick={() => {
                    onTrackSelect(track);
                    onClose();
                  }}
                  className="flex items-center justify-between p-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden shrink-0">
                      {track.coverArtUrl ? (
                        <img
                          src={track.coverArtUrl}
                          alt="Cover"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-3.5 h-3.5 text-zinc-500" />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors truncate">
                        {i + 1}. {track.title}
                      </div>
                      <div className="text-[10px] text-zinc-400 truncate">
                        {track.artist} &bull; {track.album}
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-zinc-500 shrink-0 ml-2">
                    OYNA
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Close Button */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};

export default UsbFileLoader;
