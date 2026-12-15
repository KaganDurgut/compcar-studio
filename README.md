# 📻 CompCar Studio

<p align="center">
  <strong>Retro ve modern otomobil teyplerini masaüstünüzde ve tarayıcınızda birebir yaşatan gelişmiş araç içi ses simülatörü.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Electron-Desktop%20%26%20Widget-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/TailwindCSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Web%20Audio%20API-DSP%20Engine-orange?style=for-the-badge" alt="Web Audio API" />
</p>

---

## ✨ Genel Bakış

**CompCar Studio**, otomotiv tarihinin 7 ikonik ana ünitesini (head unit) fabrika çıkışı donanım detayları, gerçek gece aydınlatma renkleri, sürüklemeli rotary potansiyometreler, **Web Audio API DSP motoru** ve **Electron çerçevesiz Masaüstü / Kompakt Widget Modu** ile Windows masaüstünüze ve web tarayıcınıza getirir.

---

## 🚗 Simüle Edilen 7 OEM Teyp Ünitesi

| Model | Fabrika Çıkışı Donanım & Ekran Detayları |
| :--- | :--- |
| **Pioneer DEH-P88RS** | Fırçalanmış siyah alüminyum ön panel, simetrik gümüş çift Rotary Commander, saf beyaz / buz mavisi OEL ekran, 3 gerçek `DISP` modu (*16-Bant Spektrum*, *Çift Kanallı L/R VU Metre*, *Büyük Dijital Saat + RDS/Bitrate*) ve canlı L/R balans göstergesi. |
| **Renault Clio 4 MediaNav** | 7" LG MediaNav 1.0 dokunmatik ekran, 6'lı ikonik Ana Menü (*Radyo, Medya, Telefon, Harita, Navigasyon, Ayarlar*), canlı ses/parlaklık ayarları, dinamik yol bilgisayarı + bölünmüş medya kartı, ön USB/AUX portu ve gömülü kapak görseli. |
| **Mercedes-Benz Audio 10 CD (BE 6021)** | Mat siyah Becker gövde, sağda büyük ses/güç potansiyometresi, spektrumsuz `#FF9E1B` nokta-vuruşlu LCD, 1–8 dinamik istasyon hafızası + `9: SCAN` / `0: MUTE`, `FM1/FM2/AM` bant geçişi ve radyoya dönen `EJECT` tuşu. |
| **BMW Business CD (E46 / E39)** | Orijinal **605nm BMW turuncu-kırmızı (`#FF4D00` / `#FF5500`)** gece aydınlatması, tıklama/sürükleme rotary kontrol, banta göre hafıza bankalı `FM1/FM2/AM` ve canlı `TR 01 / CD` gösteren `MODE` geçişi. |
| **Volkswagen Polo (RCD 310 / 510)** | VW kırmızı tuş aydınlatması (`#E51937`), mavi-beyaz / negatif siyah-beyaz LCD tema geçişi, ekran kenarında 6 tıklanabilir softkey (`FM, AM, MEDIA, SCAN, AS, TONE`), aktif `PREV/NEXT` ve `NO CD / NO USB` akıllı medya uyarısı. |
| **Fiat Egea / Tipo (Uconnect 5")** | İki yanda fiziksel Uconnect tuşları (`RADIO, MEDIA, PHONE, MORE, SCR OFF, BROWSE`), tam işlevli `MORE` ayarlar ekranı, ses kesilmeden ekran karartma ve 580px içinde esneyen alt 12V / USB konsol çekmecesi. |
| **Renault Clio 3 (Update List)** | Ayrı üst **amber (`#FF6B00`) *Affichage Déporté*** segment ekranı, dinamik `FM STEREO` / `USB-FLAC` / `AUX` göstergesi, alt 1-DIN kontrol paneli (`SRC`, `<<`, `>>`, 1–6 preset) ve sürüklemeli rotary + `+/-` ses tuşları. |

---

## 🎛️ Ses Motoru, Metadata ve Masaüstü Özellikleri

* **Saf Binary Çoklu Format Metadata & Kapak Ayrıştırıcı:** Harici kütüphane olmadan dinamik `Blob.slice()` ile **FLAC** (`VORBIS_COMMENT` + `PICTURE`), **M4A/MP4** (`moov/udta/meta/ilst`), **MP3** (`ID3v2.2 / v2.3 / v2.4` — UTF-8, ISO-8859-1, UTF-16LE/BE) ve **WAV** (`LIST/INFO` + gömülü ID3) dosyalarından başlık, sanatçı, albüm ve yüksek çözünürlüklü gömülü kapak görsellerini okur; liste temizlendiğinde `URL.revokeObjectURL()` ile belleği serbest bırakır.
* **Web Audio API DSP Motoru:** Tek aşamalı `MasterGainNode` ses kalibrasyonu, 7-Bant ISO Grafik Ekolayzer (`63Hz–16kHz`), 55Hz Sub-Bass, Pioneer Sound Retriever, Loudness, Stereo Balans (`StereoPannerNode`), prosedürel analog FM parazit (static) üreteci ve `localStorage` kalıcılığı.
* **Akıllı CORS & Gerçek FFT Spektrum:** Canlı FM yayınlarında önce CORS-uyumlu modda gerçek `AnalyserNode` spektrumu açılır; CORS başlığı dönmeyen yayınlarda kesintisiz fallback devreye girer.
* **Electron Masaüstü & Kompakt Widget Modu:** Çerçevesiz sürüklenebilir pencere, Her Zaman Üstte (Pin), her teybin gerçek piksel boyutuna 1:1 oturan saydam **Kompakt Widget Modu**, simge durumuna küçültme ve kapatma kontrolleri.

---

## ⌨️ Klavye Kısayolları

| Kısayol | İşlev |
| :---: | :--- |
| <kbd>P</kbd> | Ünite Gücü Aç / Kapat (Power) |
| <kbd>Space</kbd> | Oynat / Duraklat (Play / Pause) |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Ses Seviyesini Artır / Azalt |
| <kbd>←</kbd> / <kbd>→</kbd> | Önceki / Sonraki Parça veya Radyo İstasyonu |
| <kbd>M</kbd> | Sessize Al / Sesi Aç (Mute) |
| <kbd>S</kbd> | Ses Kaynağı Değiştir (Radyo / USB Modu) |

---

## 🚀 Kurulum, Çalıştırma ve Windows `.exe` Derleme

```bash
# 1. Depoyu klonlayın
git clone https://github.com/KaganDurgut/compcar-studio.git
cd compcar-studio

# 2. Bağımlılıkları yükleyin
npm install

# 3. Web geliştirme sunucusunu başlatın (http://localhost:5173)
npm run dev

# 4. Electron masaüstü uygulamasını geliştirme modunda başlatın
npm run electron:dev

# 5. TypeScript kontrolü ve üretim derlemesi
npm run lint
npm run build

# 6. Windows Kurulum (NSIS) ve Taşınabilir (Portable) .exe paketlerini derleyin
npm run dist:win
```

`npm run dist:win` komutu `release/` klasörü altında şu iki Windows x64 çalıştırılabilir dosyasını üretir:
* `release/Compcar-Studio-Setup.exe` — Standart NSIS kurulum sihirbazı
* `release/Compcar-Studio-Portable.exe` — Kurulumsuz taşınabilir masaüstü uygulaması

---

## 🛠️ Kullanılan Teknolojiler

* **Arayüz:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
* **Masaüstü:** Electron, electron-builder (NSIS + Portable)
* **Ses & Medya:** Web Audio API DSP Grafiği, Saf Binary Metadata/Kapak Ayrıştırıcı

## 📄 Lisans

Bu proje MIT Lisansı kapsamında sunulmaktadır.
