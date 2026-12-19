/**
 * CompCar Studio - Electron Main Process
 * Clean Normal Desktop Window + Fullscreen Showcase Mode
 * + Live Radio CORS Header Injection (enables real FFT VU/Spectrum on all streams)
 * + Windows SMTC Live Media Bridge (Spotify & YouTube Music sync & transport control)
 */

import { app, BrowserWindow, ipcMain, dialog, session, shell } from 'electron';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let smtcProcess = null;
let smtcStdoutBuffer = '';
let smtcRestartTimer = null;
let isQuitting = false;

const DESKTOP_BOUNDS = { width: 1180, height: 800 };

const STREAM_HOST_PATTERNS = [
  'powerapp.com.tr',
  'streamtheworld.com',
  'radyotvonline.com',
  'radyotvonline.net',
  'radyofenomen.com',
  'trt.com.tr',
  'icecast',
  'shoutcast',
];

const DEFAULT_MEDIA_STATE = {
  available: process.platform === 'win32',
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
  statusMessage:
    process.platform === 'win32'
      ? 'Spotify veya YouTube Music açık değil — Başlat / Bağlan'
      : 'Bu platformda canlı sistem medya köprüsü desteklenmiyor.',
};

let currentMediaState = { ...DEFAULT_MEDIA_STATE };

const SMTC_POWERSHELL_SCRIPT = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.Buffer, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InputStreamOptions, Windows.Storage.Streams, ContentType = WindowsRuntime]

# Win32 Media Volume Keys (0xAD = Mute, 0xAE = Vol Down, 0xAF = Vol Up)
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class CompCarMediaKeys {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  public const uint KEYEVENTF_KEYUP = 0x0002;
  public static void Tap(byte vk) {
    keybd_event(vk, 0, 0, UIntPtr.Zero);
    keybd_event(vk, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
  }
}
"@

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq ('IAsyncOperation' + [char]96 + '1')
})[0]

function Await-WinRT($WinRtTask, $ResultType) {
  if ($null -eq $WinRtTask) { return $null }
  try {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    if ($netTask.Wait(2500)) {
      return $netTask.Result
    }
  } catch {}
  return $null
}

function Classify-Provider($appId) {
  $low = if ($appId) { $appId.ToLowerInvariant() } else { '' }
  if ($low -match 'spotify') { return 'spotify' }
  if ($low -match 'youtube' -or $low -match 'ytmusic' -or $low -match 'music\.youtube') { return 'ytmusic' }
  if ($low -match 'chrome' -or $low -match 'msedge' -or $low -match 'edge' -or $low -match 'brave' -or $low -match 'opera' -or $low -match 'firefox' -or $low -match 'vivaldi') {
    return 'ytmusic'
  }
  if ($low.Length -gt 0) { return 'other' }
  return 'none'
}

function Friendly-AppName($appId, $provider) {
  if ($provider -eq 'spotify') { return 'Spotify' }
  $low = if ($appId) { $appId.ToLowerInvariant() } else { '' }
  if ($low -match 'youtube' -or $low -match 'ytmusic') { return 'YouTube Music' }
  if ($low -match 'chrome') { return 'Chrome / YT Music' }
  if ($low -match 'edge') { return 'Edge / YT Music' }
  if ($low -match 'brave') { return 'Brave / YT Music' }
  if ($low -match 'opera') { return 'Opera / YT Music' }
  if ($low -match 'firefox') { return 'Firefox / YT Music' }
  if ($appId) {
    $clean = ($appId -replace '\.exe$', '' -replace '^.*!', '' -replace '^.*\.', '')
    return $clean
  }
  return ''
}

function Select-BestSession($manager) {
  if ($null -eq $manager) { return $null }
  try {
    $sessions = @($manager.GetSessions())
    if ($sessions.Count -eq 0) {
      return $manager.GetCurrentSession()
    }

    $preferred = $null
    $bestScore = -1
    foreach ($s in $sessions) {
      if ($null -eq $s) { continue }
      $appId = [string]$s.SourceAppUserModelId
      $prov = Classify-Provider $appId
      $pb = $null
      try { $pb = $s.GetPlaybackInfo() } catch {}
      $isPlaying = ($pb -and ([string]$pb.PlaybackStatus -eq 'Playing'))

      $score = 0
      if ($prov -eq 'spotify') { $score += 40 }
      elseif ($prov -eq 'ytmusic') { $score += 35 }
      elseif ($prov -eq 'other') { $score += 10 }
      if ($isPlaying) { $score += 100 }

      if ($score -gt $bestScore) {
        $bestScore = $score
        $preferred = $s
      }
    }
    if ($null -ne $preferred) { return $preferred }
    return $manager.GetCurrentSession()
  } catch {
    return $null
  }
}

function Read-ThumbnailDataUrl($thumbRef) {
  if ($null -eq $thumbRef) { return $null }
  try {
    $stream = Await-WinRT ($thumbRef.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    if ($null -eq $stream) { return $null }
    $size = [uint32]$stream.Size
    if ($size -eq 0 -or $size -gt 1572864) {
      $stream.Dispose()
      return $null
    }
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await-WinRT ($reader.LoadAsync($size)) ([uint32])
    if ($null -eq $loaded -or $loaded -eq 0) {
      $reader.Dispose()
      $stream.Dispose()
      return $null
    }
    $bytes = New-Object byte[] $loaded
    $reader.ReadBytes($bytes)
    $mime = [string]$stream.ContentType
    if ([string]::IsNullOrWhiteSpace($mime)) { $mime = 'image/png' }
    $reader.Dispose()
    $stream.Dispose()
    $b64 = [Convert]::ToBase64String($bytes)
    return "data:$mime;base64,$b64"
  } catch {
    return $null
  }
}

$manager = Await-WinRT ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$lastTrackKey = ''
$cachedCover = $null
$queue = New-Object 'System.Collections.Concurrent.ConcurrentQueue[string]'
$rs = [RunspaceFactory]::CreateRunspace()
$rs.Open()
$rs.SessionStateProxy.SetVariable('queue', $queue)
$reader = [PowerShell]::Create()
$reader.Runspace = $rs
$null = $reader.AddScript({
  while ($true) {
    $line = [Console]::In.ReadLine()
    if ($null -eq $line) { $queue.Enqueue('QUIT'); break }
    $queue.Enqueue($line)
  }
})
$null = $reader.BeginInvoke()

function Emit-Snapshot($mgr) {
  $session = Select-BestSession $mgr
  if ($null -eq $session) {
    $script:lastTrackKey = ''
    $script:cachedCover = $null
    $empty = @{
      available = $true
      connected = $false
      sourceApp = ''
      provider = 'none'
      isPlaying = $false
      title = ''
      artist = ''
      album = ''
      position = 0
      duration = 0
      coverArtUrl = $null
      statusMessage = 'Spotify veya YouTube Music açık değil — Başlat / Bağlan'
    }
    [Console]::Out.WriteLine(($empty | ConvertTo-Json -Compress))
    [Console]::Out.Flush()
    return
  }

  $appId = [string]$session.SourceAppUserModelId
  $provider = Classify-Provider $appId
  $friendly = Friendly-AppName $appId $provider

  $props = Await-WinRT ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $pb = $null
  $tl = $null
  try { $pb = $session.GetPlaybackInfo() } catch {}
  try { $tl = $session.GetTimelineProperties() } catch {}

  $title = if ($props -and $props.Title) { [string]$props.Title } else { '' }
  $artist = if ($props -and $props.Artist) { [string]$props.Artist } else { '' }
  $album = if ($props -and $props.AlbumTitle) { [string]$props.AlbumTitle } else { '' }
  $isPlaying = ($pb -and ([string]$pb.PlaybackStatus -eq 'Playing'))

  $pos = 0
  $dur = 0
  if ($tl) {
    try {
      $pos = [Math]::Max(0, [Math]::Round($tl.Position.TotalSeconds, 1))
      $dur = [Math]::Max(0, [Math]::Round($tl.EndTime.TotalSeconds, 1))
      if ($isPlaying -and $tl.LastUpdatedTime) {
        $elapsed = ([DateTimeOffset]::UtcNow - $tl.LastUpdatedTime).TotalSeconds
        if ($elapsed -gt 0 -and $elapsed -lt 3600) {
          $pos = [Math]::Round($pos + $elapsed, 1)
        }
      }
      if ($dur -gt 0 -and $pos -gt $dur) { $pos = $dur }
    } catch {}
  }

  $trackKey = "$appId|$title|$artist|$album"
  if ($trackKey -ne $script:lastTrackKey) {
    $script:lastTrackKey = $trackKey
    $script:cachedCover = $null
    if ($props -and $props.Thumbnail) {
      $script:cachedCover = Read-ThumbnailDataUrl $props.Thumbnail
    }
  }

  $connected = ($title.Length -gt 0 -or $artist.Length -gt 0 -or $isPlaying)
  $payload = @{
    available = $true
    connected = $connected
    sourceApp = $friendly
    provider = $provider
    isPlaying = [bool]$isPlaying
    title = $title
    artist = $artist
    album = $album
    position = $pos
    duration = $dur
    coverArtUrl = $script:cachedCover
    statusMessage = if ($connected) { "$friendly Bağlı" } else { 'Spotify veya YouTube Music açık değil — Başlat / Bağlan' }
  }

  [Console]::Out.WriteLine(($payload | ConvertTo-Json -Compress))
  [Console]::Out.Flush()
}

Emit-Snapshot $manager

$cmdLine = $null
$ticksSinceEmit = 0
while ($true) {
  $didCmd = $false
  while ($queue.TryDequeue([ref]$cmdLine)) {
    if ($null -eq $cmdLine) { continue }
    $cmd = $cmdLine.Trim().ToUpperInvariant()
    if ($cmd -eq 'QUIT') {
      [System.Environment]::Exit(0)
    }

    if ($cmd -eq 'VOL_UP') {
      try { [CompCarMediaKeys]::Tap(0xAF) } catch {}
      continue
    }
    if ($cmd -eq 'VOL_DOWN') {
      try { [CompCarMediaKeys]::Tap(0xAE) } catch {}
      continue
    }
    if ($cmd -eq 'VOL_MUTE') {
      try { [CompCarMediaKeys]::Tap(0xAD) } catch {}
      continue
    }

    if ($null -eq $manager) {
      $manager = Await-WinRT ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
    }

    $session = Select-BestSession $manager
    if ($null -ne $session) {
      try {
        if ($cmd -eq 'PLAY_PAUSE') {
          $null = Await-WinRT ($session.TryTogglePlayPauseAsync()) ([bool])
        } elseif ($cmd -eq 'PAUSE') {
          $pb = $null
          try { $pb = $session.GetPlaybackInfo() } catch {}
          if ($pb -and ([string]$pb.PlaybackStatus -eq 'Playing')) {
            $null = Await-WinRT ($session.TryPauseAsync()) ([bool])
          }
        } elseif ($cmd -eq 'NEXT') {
          $null = Await-WinRT ($session.TrySkipNextAsync()) ([bool])
        } elseif ($cmd -eq 'PREV') {
          $null = Await-WinRT ($session.TrySkipPreviousAsync()) ([bool])
        }
      } catch {}
    }
    $didCmd = $true
  }

  if ($didCmd) {
    Start-Sleep -Milliseconds 120
    Emit-Snapshot $manager
    $ticksSinceEmit = 0
    continue
  }

  Start-Sleep -Milliseconds 150
  $ticksSinceEmit += 1
  if ($ticksSinceEmit -ge 8) {
    $ticksSinceEmit = 0
    if ($null -eq $manager) {
      $manager = Await-WinRT ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
    }
    Emit-Snapshot $manager
  }
}
`;

function sendMediaStateToRenderer() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('media-session-update', currentMediaState);
  }
}

function startSmtcBridge() {
  if (process.platform !== 'win32' || isQuitting || smtcProcess) return;

  try {
    const scriptDir = app.getPath('userData');
    fs.mkdirSync(scriptDir, { recursive: true });
    const scriptPath = path.join(scriptDir, 'smtc-bridge.ps1');
    fs.writeFileSync(scriptPath, '\uFEFF' + SMTC_POWERSHELL_SCRIPT, { encoding: 'utf8' });

    const proc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      {
        stdio: ['pipe', 'pipe', 'ignore'],
        windowsHide: true,
      }
    );

    smtcProcess = proc;
    smtcStdoutBuffer = '';

    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (chunk) => {
      smtcStdoutBuffer += chunk;
      let newlineIdx = smtcStdoutBuffer.indexOf('\n');
      while (newlineIdx !== -1) {
        const line = smtcStdoutBuffer.slice(0, newlineIdx).trim();
        smtcStdoutBuffer = smtcStdoutBuffer.slice(newlineIdx + 1);
        newlineIdx = smtcStdoutBuffer.indexOf('\n');

        if (!line || line[0] !== '{') continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed && typeof parsed === 'object') {
            currentMediaState = {
              available: Boolean(parsed.available),
              connected: Boolean(parsed.connected),
              sourceApp: typeof parsed.sourceApp === 'string' ? parsed.sourceApp : '',
              provider: typeof parsed.provider === 'string' ? parsed.provider : 'none',
              isPlaying: Boolean(parsed.isPlaying),
              title: typeof parsed.title === 'string' ? parsed.title : '',
              artist: typeof parsed.artist === 'string' ? parsed.artist : '',
              album: typeof parsed.album === 'string' ? parsed.album : '',
              position: Number.isFinite(Number(parsed.position)) ? Number(parsed.position) : 0,
              duration: Number.isFinite(Number(parsed.duration)) ? Number(parsed.duration) : 0,
              coverArtUrl:
                typeof parsed.coverArtUrl === 'string' && parsed.coverArtUrl.startsWith('data:image/')
                  ? parsed.coverArtUrl
                  : null,
              statusMessage:
                typeof parsed.statusMessage === 'string' ? parsed.statusMessage : '',
            };
            sendMediaStateToRenderer();
          }
        } catch {
          // Ignore malformed partial JSON lines
        }
      }
    });

    proc.on('exit', () => {
      smtcProcess = null;
      if (!isQuitting && !smtcRestartTimer) {
        smtcRestartTimer = setTimeout(() => {
          smtcRestartTimer = null;
          startSmtcBridge();
        }, 4000);
      }
    });

    proc.on('error', () => {
      smtcProcess = null;
    });
  } catch (err) {
    console.warn('SMTC bridge failed to start:', err);
  }
}

function stopSmtcBridge() {
  if (smtcRestartTimer) {
    clearTimeout(smtcRestartTimer);
    smtcRestartTimer = null;
  }
  if (smtcProcess) {
    try {
      smtcProcess.stdin.write('QUIT\n');
    } catch {
      // Safe write
    }
    try {
      smtcProcess.kill();
    } catch {
      // Safe kill
    }
    smtcProcess = null;
  }
}

function sendSmtcCommand(cmd) {
  if (!smtcProcess || !smtcProcess.stdin || smtcProcess.killed) return;
  try {
    smtcProcess.stdin.write(`${cmd}\n`);
  } catch {
    // Safe write
  }
}

/**
 * Injects permissive CORS headers on external radio/audio/HLS stream responses
 * so Chromium Web Audio AnalyserNode (VU meter & spectrum) works on ALL live streams.
 */
function setupStreamCorsHeaders() {
  session.defaultSession.webRequest.onHeadersReceived(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      const urlLower = (details.url || '').toLowerCase();
      const responseHeaders = { ...(details.responseHeaders || {}) };

      // Ignore local dev server
      if (urlLower.startsWith('http://localhost') || urlLower.startsWith('http://127.0.0.1')) {
        callback({ responseHeaders });
        return;
      }

      let contentType = '';
      for (const [k, v] of Object.entries(responseHeaders)) {
        if (k.toLowerCase() === 'content-type' && Array.isArray(v) && v.length > 0) {
          contentType = String(v[0]).toLowerCase();
          break;
        }
      }

      const isStreamUrl =
        /\.(mp3|aac|aacp|ogg|m3u8|ts|m4a|flac)(\?|$)/i.test(urlLower) ||
        STREAM_HOST_PATTERNS.some((p) => urlLower.includes(p));

      const isAudioResponse =
        contentType.startsWith('audio/') ||
        contentType.includes('mpegurl') ||
        contentType.includes('mp2t') ||
        contentType.includes('octet-stream') ||
        isStreamUrl;

      if (isAudioResponse) {
        // Remove existing case-variants of CORS headers to prevent duplicate header rejections
        for (const key of Object.keys(responseHeaders)) {
          const low = key.toLowerCase();
          if (
            low === 'access-control-allow-origin' ||
            low === 'access-control-allow-headers' ||
            low === 'access-control-allow-methods' ||
            low === 'access-control-allow-credentials'
          ) {
            delete responseHeaders[key];
          }
        }
        responseHeaders['Access-Control-Allow-Origin'] = ['*'];
        responseHeaders['Access-Control-Allow-Methods'] = ['GET, HEAD, OPTIONS'];
        responseHeaders['Access-Control-Allow-Headers'] = ['*'];
      }

      callback({ responseHeaders });
    }
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: DESKTOP_BOUNDS.width,
    height: DESKTOP_BOUNDS.height,
    minWidth: 960,
    minHeight: 680,
    resizable: true,
    maximizable: true,
    frame: false,
    backgroundColor: '#050507',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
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

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    sendMediaStateToRenderer();
  });

  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 1500);

  // Sync OS / F11 fullscreen state with renderer
  mainWindow.on('enter-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('fullscreen-changed', true);
    }
  });

  mainWindow.on('leave-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('fullscreen-changed', false);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance lock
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
    setupStreamCorsHeaders();
    createWindow();
    startSmtcBridge();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('before-quit', () => {
  isQuitting = true;
  stopSmtcBridge();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    isQuitting = true;
    stopSmtcBridge();
    app.quit();
  }
});

// IPC: Window Controls
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

// IPC: Fullscreen Showcase Mode
ipcMain.on('window-set-fullscreen', (_event, isFull) => {
  if (mainWindow) {
    mainWindow.setFullScreen(Boolean(isFull));
  }
});

ipcMain.handle('window-is-fullscreen', () => {
  return mainWindow ? mainWindow.isFullScreen() : false;
});

// IPC: Native File & Folder Dialogs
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

// IPC: Live System Media Bridge (Spotify / YouTube Music)
ipcMain.handle('media-get-state', () => {
  return currentMediaState;
});

ipcMain.on('media-command', (_event, command) => {
  if (command === 'play_pause') sendSmtcCommand('PLAY_PAUSE');
  else if (command === 'pause') sendSmtcCommand('PAUSE');
  else if (command === 'next') sendSmtcCommand('NEXT');
  else if (command === 'prev') sendSmtcCommand('PREV');
  else if (command === 'refresh') sendSmtcCommand('REFRESH');
  else if (command === 'volume_up') sendSmtcCommand('VOL_UP');
  else if (command === 'volume_down') sendSmtcCommand('VOL_DOWN');
  else if (command === 'volume_mute') sendSmtcCommand('VOL_MUTE');
});

ipcMain.handle('media-open-app', async (_event, provider) => {
  if (provider === 'spotify') {
    try {
      await shell.openExternal('spotify:');
      return true;
    } catch {
      await shell.openExternal('https://open.spotify.com');
      return true;
    }
  }
  if (provider === 'ytmusic') {
    await shell.openExternal('https://music.youtube.com');
    return true;
  }
  return false;
});
