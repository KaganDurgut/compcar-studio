/**
 * CompCar Studio - UsbFileLoader Component
 * Allows users to load single/multiple audio files (.flac, .mp3, .wav, .ogg, .m4a)
 * or entire music folders via HTML5 input or Electron IPC native dialogs.
 * Extracts embedded ID3/FLAC cover art via pure JS binary parser.
 */

import React, { useRef, useState } from 'react';
import { X, FolderOpen, Music, Disc, Upload, Check } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { parseAudioMetadata } from '../audio/metadataParser';
import { AudioTrack } from '../types/audio';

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-[620px] max-w-full max-h-[85vh] bg-zinc-950 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between text-zinc-100 font-sans">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Disc className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Müzik Yükleyici & Çalma Listesi
              </h2>
              <p className="text-[11px] text-zinc-400">
                CD / Kaset / USB için Yerel Dosyaları (.flac, .mp3, .wav) Yükleyin
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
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
            className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 flex flex-col items-center justify-center gap-2 text-center transition-all group cursor-pointer"
          >
            <Upload className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-xs font-bold text-white">Müzik Dosyası Seç</div>
              <div className="text-[10px] text-zinc-400">Çoklu MP3, FLAC, WAV, M4A</div>
            </div>
          </button>

          <button
            onClick={() => folderInputRef.current?.click()}
            className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 flex flex-col items-center justify-center gap-2 text-center transition-all group cursor-pointer"
          >
            <FolderOpen className="w-6 h-6 text-blue-400 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-xs font-bold text-white">Klasör Yükle</div>
              <div className="text-[10px] text-zinc-400">Tüm albüm veya müzik klasörü</div>
            </div>
          </button>
        </div>

        {/* Playlist Area */}
        <div className="flex-1 overflow-y-auto max-h-[320px] bg-zinc-900/60 rounded-2xl border border-zinc-800/80 p-3 mb-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-2 px-1">
            <span>YÜKLENEN PARÇALAR ({playlist.length})</span>
            {playlist.length > 0 && (
              <button
                onClick={() => {
                  audioEngine.revokeTrackUrls(playlist);
                  onPlaylistUpdate([]);
                }}
                className="text-rose-400 hover:text-rose-300 text-[11px]"
              >
                Listeyi Temizle
              </button>
            )}
          </div>

          {playlist.length === 0 ? (
            <div className="h-36 flex flex-col items-center justify-center text-center p-4">
              <Music className="w-8 h-8 text-zinc-600 mb-2" />
              <div className="text-xs font-bold text-zinc-400">
                Henüz şarkı yüklenmedi
              </div>
              <div className="text-[10px] text-zinc-500 max-w-[280px] mt-1">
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

