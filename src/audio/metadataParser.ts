/**
 * CompCar Studio - Multi-Format Pure Binary Metadata & Cover Art Parser
 * Extracts title, artist, album, and embedded cover art (JPEG/PNG/WEBP/GIF)
 * without external dependencies using dynamic Blob.slice() reads:
 * - MP3: ID3v2.2, ID3v2.3, ID3v2.4 (ISO-8859-1, UTF-16LE/BE, UTF-8)
 * - FLAC: fLaC metadata blocks (VORBIS_COMMENT + PICTURE)
 * - M4A / MP4: Atom traversal (moov -> udta -> meta -> ilst: ©nam, ©ART, ©alb, covr)
 * - WAV: RIFF/WAVE LIST-INFO chunks (INAM, IART, IPRD) & embedded ID3 chunk
 */

export interface ParsedAudioMetadata {
  title: string;
  artist: string;
  album: string;
  coverArtUrl: string | null;
}

const MAX_METADATA_SLICE_BYTES = 16 * 1024 * 1024; // 16 MB safety ceiling for high-res embedded cover art

export async function parseAudioMetadata(file: File): Promise<ParsedAudioMetadata> {
  const defaultMeta: ParsedAudioMetadata = {
    title: file.name.replace(/\.[^/.]+$/, ''),
    artist: 'Bilinmeyen Sanatçı',
    album: 'Yerel Medya',
    coverArtUrl: null,
  };

  try {
    if (file.size < 12) return defaultMeta;

    const headBuf = await file.slice(0, 12).arrayBuffer();
    const head = new Uint8Array(headBuf);
    const sig4 = ascii(head, 0, 4);

    // 1. ID3v2 (MP3 or ID3-prefixed audio)
    if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
      await parseId3v2FromFile(file, 0, defaultMeta);
      return defaultMeta;
    }

    // 2. FLAC (fLaC)
    if (sig4 === 'fLaC') {
      await parseFlac(file, defaultMeta);
      return defaultMeta;
    }

    // 3. M4A / MP4 (ftyp at offset 4)
    if (ascii(head, 4, 4) === 'ftyp') {
      await parseMp4(file, defaultMeta);
      return defaultMeta;
    }

    // 4. WAV (RIFF....WAVE)
    if (sig4 === 'RIFF' && ascii(head, 8, 4) === 'WAVE') {
      await parseWav(file, defaultMeta);
      return defaultMeta;
    }
  } catch (err) {
    console.warn('Metadata parsing completed with defaults:', err);
  }

  return defaultMeta;
}

/* ============================================================================
 * ID3v2 (v2.2 / v2.3 / v2.4) PARSER
 * ========================================================================== */

async function parseId3v2FromFile(
  file: File,
  baseOffset: number,
  meta: ParsedAudioMetadata
): Promise<void> {
  const headerBuf = await file.slice(baseOffset, baseOffset + 10).arrayBuffer();
  if (headerBuf.byteLength < 10) return;

  const hView = new DataView(headerBuf);
  const tagSize = readSyncSafe32(hView, 6);
  const totalBytes = Math.min(10 + tagSize, file.size - baseOffset, MAX_METADATA_SLICE_BYTES);
  const fullBuf = await file.slice(baseOffset, baseOffset + totalBytes).arrayBuffer();

  parseId3v2Buffer(fullBuf, meta);
}

function parseId3v2Buffer(buffer: ArrayBuffer, meta: ParsedAudioMetadata): void {
  if (buffer.byteLength < 10) return;
  const view = new DataView(buffer);
  if (view.getUint8(0) !== 0x49 || view.getUint8(1) !== 0x44 || view.getUint8(2) !== 0x33) {
    return;
  }

  const majorVersion = view.getUint8(3); // 2, 3, or 4
  const flags = view.getUint8(5);
  const tagSize = readSyncSafe32(view, 6);
  const maxOffset = Math.min(10 + tagSize, buffer.byteLength);

  let offset = 10;

  // Skip Extended Header if present (bit 6 = 0x40)
  if ((flags & 0x40) !== 0 && majorVersion >= 3 && offset + 4 <= maxOffset) {
    const extSize = majorVersion === 4 ? readSyncSafe32(view, offset) : view.getUint32(offset);
    offset += majorVersion === 4 ? extSize : extSize + 4;
  }

  if (majorVersion === 2) {
    // ID3v2.2: 6-byte frame headers (3-char ID + 3-byte size)
    while (offset + 6 <= maxOffset) {
      const frameId = ascii(new Uint8Array(buffer, offset, 3), 0, 3);
      if (!/^[A-Z0-9]{3}$/.test(frameId)) break;

      const frameSize =
        (view.getUint8(offset + 3) << 16) |
        (view.getUint8(offset + 4) << 8) |
        view.getUint8(offset + 5);
      const dataOffset = offset + 6;
      if (frameSize <= 0 || dataOffset + frameSize > maxOffset) break;

      if (frameId === 'TT2') {
        const text = decodeId3String(buffer, dataOffset, frameSize);
        if (text) meta.title = text;
      } else if (frameId === 'TP1') {
        const text = decodeId3String(buffer, dataOffset, frameSize);
        if (text) meta.artist = text;
      } else if (frameId === 'TAL') {
        const text = decodeId3String(buffer, dataOffset, frameSize);
        if (text) meta.album = text;
      } else if (frameId === 'PIC' && !meta.coverArtUrl) {
        const cover = extractImageBySignature(new Uint8Array(buffer, dataOffset, frameSize));
        if (cover) meta.coverArtUrl = cover;
      }

      offset = dataOffset + frameSize;
    }
    return;
  }

  // ID3v2.3 / ID3v2.4: 10-byte frame headers (4-char ID + 4-byte size + 2-byte flags)
  while (offset + 10 <= maxOffset) {
    const frameId = ascii(new Uint8Array(buffer, offset, 4), 0, 4);
    if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

    const frameSize =
      majorVersion === 4 ? readSyncSafe32(view, offset + 4) : view.getUint32(offset + 4);
    const dataOffset = offset + 10;
    if (frameSize <= 0 || dataOffset + frameSize > maxOffset) break;

    if (frameId === 'TIT2') {
      const text = decodeId3String(buffer, dataOffset, frameSize);
      if (text) meta.title = text;
    } else if (frameId === 'TPE1') {
      const text = decodeId3String(buffer, dataOffset, frameSize);
      if (text) meta.artist = text;
    } else if (frameId === 'TALB') {
      const text = decodeId3String(buffer, dataOffset, frameSize);
      if (text) meta.album = text;
    } else if (frameId === 'APIC' && !meta.coverArtUrl) {
      const cover = extractApicCover(new Uint8Array(buffer, dataOffset, frameSize));
      if (cover) meta.coverArtUrl = cover;
    }

    offset = dataOffset + frameSize;
  }
}

function decodeId3String(buffer: ArrayBuffer, offset: number, length: number): string {
  if (length <= 1) return '';
  const view = new DataView(buffer);
  const encoding = view.getUint8(offset);
  const bytes = new Uint8Array(buffer, offset + 1, length - 1);

  try {
    if (encoding === 0) {
      // ISO-8859-1
      return new TextDecoder('latin1').decode(bytes).replace(/\0/g, '').trim();
    }
    if (encoding === 1) {
      // UTF-16 with BOM
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2)).replace(/\0/g, '').trim();
      }
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2)).replace(/\0/g, '').trim();
      }
      return new TextDecoder('utf-16le').decode(bytes).replace(/\0/g, '').trim();
    }
    if (encoding === 2) {
      // UTF-16BE without BOM
      return new TextDecoder('utf-16be').decode(bytes).replace(/\0/g, '').trim();
    }
    if (encoding === 3) {
      // UTF-8
      return new TextDecoder('utf-8').decode(bytes).replace(/\0/g, '').trim();
    }
  } catch {
    // Fallback to latin1
  }
  return new TextDecoder('latin1').decode(bytes).replace(/\0/g, '').trim();
}

function extractApicCover(bytes: Uint8Array): string | null {
  if (bytes.length < 10) return null;
  const encoding = bytes[0];
  let pos = 1;

  // Read null-terminated MIME string
  let mimeEnd = pos;
  while (mimeEnd < bytes.length && bytes[mimeEnd] !== 0) mimeEnd++;
  let mime = ascii(bytes, pos, mimeEnd - pos).toLowerCase();
  pos = mimeEnd + 1;

  // Skip picture type byte
  pos += 1;

  // Skip null-terminated description (double-null for UTF-16)
  if (encoding === 1 || encoding === 2) {
    while (pos + 1 < bytes.length && !(bytes[pos] === 0 && bytes[pos + 1] === 0)) {
      pos += 2;
    }
    pos += 2;
  } else {
    while (pos < bytes.length && bytes[pos] !== 0) {
      pos += 1;
    }
    pos += 1;
  }

  if (pos < bytes.length) {
    const imgSlice = bytes.subarray(pos);
    const detectedMime = detectImageMime(imgSlice);
    const finalMime = detectedMime || (mime.startsWith('image/') ? mime : 'image/jpeg');
    if (detectedMime || mime.startsWith('image/')) {
      const blob = new Blob([imgSlice.slice()], { type: finalMime });
      return URL.createObjectURL(blob);
    }
  }

  return extractImageBySignature(bytes);
}

/* ============================================================================
 * FLAC (fLaC -> STREAMINFO / VORBIS_COMMENT / PICTURE) PARSER
 * ========================================================================== */

async function parseFlac(file: File, meta: ParsedAudioMetadata): Promise<void> {
  let offset = 4; // Skip "fLaC"
  let isLast = false;

  while (!isLast && offset + 4 <= file.size) {
    const blockHeaderBuf = await file.slice(offset, offset + 4).arrayBuffer();
    if (blockHeaderBuf.byteLength < 4) break;
    const h = new Uint8Array(blockHeaderBuf);

    isLast = (h[0] & 0x80) !== 0;
    const blockType = h[0] & 0x7f;
    const blockLength = (h[1] << 16) | (h[2] << 8) | h[3];
    const dataOffset = offset + 4;

    if (dataOffset + blockLength > file.size) break;

    if (blockType === 4 && blockLength > 0 && blockLength <= MAX_METADATA_SLICE_BYTES) {
      // VORBIS_COMMENT
      const commentBuf = await file.slice(dataOffset, dataOffset + blockLength).arrayBuffer();
      parseVorbisComments(commentBuf, meta);
    } else if (blockType === 6 && !meta.coverArtUrl && blockLength > 32 && blockLength <= MAX_METADATA_SLICE_BYTES) {
      // PICTURE
      const picBuf = await file.slice(dataOffset, dataOffset + blockLength).arrayBuffer();
      const cover = parseFlacPicture(picBuf);
      if (cover) meta.coverArtUrl = cover;
    }

    offset = dataOffset + blockLength;
  }
}

function parseVorbisComments(buffer: ArrayBuffer, meta: ParsedAudioMetadata): void {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');
  let pos = 0;

  if (pos + 4 > buffer.byteLength) return;
  const vendorLen = view.getUint32(pos, true);
  pos += 4 + vendorLen;

  if (pos + 4 > buffer.byteLength) return;
  const commentCount = view.getUint32(pos, true);
  pos += 4;

  for (let i = 0; i < commentCount; i++) {
    if (pos + 4 > buffer.byteLength) break;
    const len = view.getUint32(pos, true);
    pos += 4;
    if (pos + len > buffer.byteLength) break;

    const entry = decoder.decode(bytes.subarray(pos, pos + len));
    pos += len;

    const eqIdx = entry.indexOf('=');
    if (eqIdx === -1) continue;
    const key = entry.slice(0, eqIdx).trim().toUpperCase();
    const val = entry.slice(eqIdx + 1).trim();
    if (!val) continue;

    if (key === 'TITLE') meta.title = val;
    else if (key === 'ARTIST') meta.artist = val;
    else if (key === 'ALBUM') meta.album = val;
  }
}

function parseFlacPicture(buffer: ArrayBuffer): string | null {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let pos = 4; // Skip picture type (uint32 BE)

  if (pos + 4 > buffer.byteLength) return null;
  const mimeLen = view.getUint32(pos, false);
  pos += 4;
  if (pos + mimeLen > buffer.byteLength) return null;
  const mime = ascii(bytes, pos, mimeLen) || 'image/jpeg';
  pos += mimeLen;

  if (pos + 4 > buffer.byteLength) return null;
  const descLen = view.getUint32(pos, false);
  pos += 4 + descLen;

  // Skip width (4), height (4), color depth (4), indexed colors (4)
  pos += 16;

  if (pos + 4 > buffer.byteLength) return null;
  const dataLen = view.getUint32(pos, false);
  pos += 4;
  if (dataLen <= 0 || pos + dataLen > buffer.byteLength) return null;

  const imgBytes = bytes.slice(pos, pos + dataLen);
  const finalMime = detectImageMime(imgBytes) || mime;
  const blob = new Blob([imgBytes], { type: finalMime });
  return URL.createObjectURL(blob);
}

/* ============================================================================
 * M4A / MP4 (moov -> udta -> meta -> ilst) PARSER
 * ========================================================================== */

async function parseMp4(file: File, meta: ParsedAudioMetadata): Promise<void> {
  let offset = 0;

  while (offset + 8 <= file.size) {
    const headerBuf = await file.slice(offset, offset + 16).arrayBuffer();
    if (headerBuf.byteLength < 8) break;
    const view = new DataView(headerBuf);
    const bytes = new Uint8Array(headerBuf);

    let size = view.getUint32(0, false);
    const type = ascii(bytes, 4, 4);
    let headerSize = 8;

    if (size === 1 && headerBuf.byteLength >= 16) {
      // 64-bit extended size
      const hi = view.getUint32(8, false);
      const lo = view.getUint32(12, false);
      size = hi * 0x100000000 + lo;
      headerSize = 16;
    } else if (size === 0) {
      size = file.size - offset;
    }

    if (size < headerSize || offset + size > file.size) break;

    if (type === 'moov') {
      const readLen = Math.min(size - headerSize, MAX_METADATA_SLICE_BYTES);
      const moovBuf = await file.slice(offset + headerSize, offset + headerSize + readLen).arrayBuffer();
      parseMp4Container(moovBuf, 0, moovBuf.byteLength, meta);
      return;
    }

    offset += size;
  }
}

function parseMp4Container(
  buffer: ArrayBuffer,
  start: number,
  end: number,
  meta: ParsedAudioMetadata
): void {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let pos = start;

  while (pos + 8 <= end) {
    let size = view.getUint32(pos, false);
    const type = ascii(bytes, pos + 4, 4);
    let headerSize = 8;

    if (size === 1 && pos + 16 <= end) {
      const hi = view.getUint32(pos + 8, false);
      const lo = view.getUint32(pos + 12, false);
      size = hi * 0x100000000 + lo;
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }

    if (size < headerSize || pos + size > end) break;

    const childStart = pos + headerSize;
    const childEnd = pos + size;

    if (type === 'udta') {
      parseMp4Container(buffer, childStart, childEnd, meta);
    } else if (type === 'meta') {
      // FullBox: skip 4-byte version + flags
      if (childStart + 4 <= childEnd) {
        parseMp4Container(buffer, childStart + 4, childEnd, meta);
      }
    } else if (type === 'ilst') {
      parseMp4Ilst(buffer, childStart, childEnd, meta);
    }

    pos = childEnd;
  }
}

function parseMp4Ilst(
  buffer: ArrayBuffer,
  start: number,
  end: number,
  meta: ParsedAudioMetadata
): void {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');
  let pos = start;

  while (pos + 8 <= end) {
    const size = view.getUint32(pos, false);
    if (size < 8 || pos + size > end) break;

    const b0 = bytes[pos + 4];
    const b1 = bytes[pos + 5];
    const b2 = bytes[pos + 6];
    const b3 = bytes[pos + 7];
    const isTitle = b0 === 0xa9 && b1 === 0x6e && b2 === 0x61 && b3 === 0x6d; // ©nam
    const isArtist = b0 === 0xa9 && b1 === 0x41 && b2 === 0x52 && b3 === 0x54; // ©ART
    const isAlbum = b0 === 0xa9 && b1 === 0x61 && b2 === 0x6c && b3 === 0x62; // ©alb
    const isCover = ascii(bytes, pos + 4, 4) === 'covr';

    if (isTitle || isArtist || isAlbum || isCover) {
      // Locate child 'data' atom
      let dPos = pos + 8;
      const itemEnd = pos + size;
      while (dPos + 16 <= itemEnd) {
        const dSize = view.getUint32(dPos, false);
        const dType = ascii(bytes, dPos + 4, 4);
        if (dSize < 16 || dPos + dSize > itemEnd) break;

        if (dType === 'data') {
          const dataTypeFlag = view.getUint32(dPos + 8, false) & 0xffffff;
          const payload = bytes.subarray(dPos + 16, dPos + dSize);

          if (isCover && !meta.coverArtUrl && payload.length > 0) {
            const mime =
              detectImageMime(payload) ||
              (dataTypeFlag === 14 ? 'image/png' : 'image/jpeg');
            const blob = new Blob([payload.slice()], { type: mime });
            meta.coverArtUrl = URL.createObjectURL(blob);
          } else if (!isCover && payload.length > 0) {
            const text = decoder.decode(payload).replace(/\0/g, '').trim();
            if (text) {
              if (isTitle) meta.title = text;
              else if (isArtist) meta.artist = text;
              else if (isAlbum) meta.album = text;
            }
          }
          break;
        }
        dPos += dSize;
      }
    }

    pos += size;
  }
}

/* ============================================================================
 * WAV (RIFF/WAVE LIST-INFO & Embedded ID3 Chunk) PARSER
 * ========================================================================== */

async function parseWav(file: File, meta: ParsedAudioMetadata): Promise<void> {
  let offset = 12; // Skip "RIFF" + size + "WAVE"

  while (offset + 8 <= file.size) {
    const chunkHdrBuf = await file.slice(offset, offset + 8).arrayBuffer();
    if (chunkHdrBuf.byteLength < 8) break;
    const view = new DataView(chunkHdrBuf);
    const bytes = new Uint8Array(chunkHdrBuf);

    const chunkId = ascii(bytes, 0, 4);
    const chunkSize = view.getUint32(4, true); // RIFF sizes are little-endian
    const dataOffset = offset + 8;

    if (chunkSize > 0 && dataOffset + chunkSize <= file.size) {
      if (chunkId === 'LIST' && chunkSize <= MAX_METADATA_SLICE_BYTES) {
        const listBuf = await file.slice(dataOffset, dataOffset + chunkSize).arrayBuffer();
        const listBytes = new Uint8Array(listBuf);
        if (listBytes.length >= 4 && ascii(listBytes, 0, 4) === 'INFO') {
          parseWavInfoList(listBuf, meta);
        }
      } else if ((chunkId === 'id3 ' || chunkId === 'ID3 ') && chunkSize <= MAX_METADATA_SLICE_BYTES) {
        const id3Buf = await file.slice(dataOffset, dataOffset + chunkSize).arrayBuffer();
        parseId3v2Buffer(id3Buf, meta);
      }
    }

    // RIFF chunks are word-aligned (padded to even byte boundary)
    offset = dataOffset + chunkSize + (chunkSize % 2);
  }
}

function parseWavInfoList(buffer: ArrayBuffer, meta: ParsedAudioMetadata): void {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');
  let pos = 4; // Skip "INFO"

  while (pos + 8 <= buffer.byteLength) {
    const subId = ascii(bytes, pos, 4);
    const subSize = view.getUint32(pos + 4, true);
    const subData = pos + 8;
    if (subData + subSize > buffer.byteLength) break;

    const text = decoder
      .decode(bytes.subarray(subData, subData + subSize))
      .replace(/\0/g, '')
      .trim();

    if (text) {
      if (subId === 'INAM') meta.title = text;
      else if (subId === 'IART') meta.artist = text;
      else if (subId === 'IPRD') meta.album = text;
    }

    pos = subData + subSize + (subSize % 2);
  }
}

/* ============================================================================
 * HELPERS
 * ========================================================================== */

function readSyncSafe32(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  let out = '';
  const end = Math.min(bytes.length, offset + length);
  for (let i = offset; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  // GIF: 47 49 46 38
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return 'image/gif';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === 'RIFF' &&
    ascii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function extractImageBySignature(bytes: Uint8Array): string | null {
  for (let i = 1; i < bytes.length - 4; i++) {
    const sub = bytes.subarray(i);
    const mime = detectImageMime(sub);
    if (mime) {
      const blob = new Blob([sub.slice()], { type: mime });
      return URL.createObjectURL(blob);
    }
  }
  return null;
}
