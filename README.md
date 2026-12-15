# 📻 CompCar Studio v2.0.0

<p align="center">
  <strong>7 ikonik otomobil teybini birebir fabrika çıkışı OEM donanım kasaları, Tam Ekran Vitrin Modu ve Web Audio DSP motoruyla masaüstünüzde yaşatan ses simülatörü.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-2.0.0-06B6D4?style=for-the-badge" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Electron-Fullscreen%20Showcase-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Web%20Audio%20API-DSP%20Engine-orange?style=for-the-badge" alt="Web Audio API" />
</p>

---

## ✨ Genel Bakış

**CompCar Studio v2.0.0**, otomotiv dünyasının 7 efsanevi ana ünitesini (head unit) modern web kartlarından tamamen arındırılmış **fotogerçekçi OEM donanım kasaları**, gerçek malzeme dokuları, sürüklemeli rotary potansiyometreler, **saf binary FLAC/M4A/MP3/WAV metadata & kapak ayrıştırıcı** ve **Web Audio API DSP motoru** ile Windows masaüstüne ve web tarayıcısına getirir.

---

## 🚗 7 Fotogerçekçi OEM Teyp Kasası

| Model | Birebir Fabrika Çıkışı Donanım & Arayüz Detayları |
| :--- | :--- |
| **Renault Clio 4 MediaNav Evolution** | Kalın saten-gümüş dış kalkan çerçeve, kavisli piyano-siyah konsol, üst ortada **Dörtlü Flaşör (`△`) & Merkezi Kilit (`🔒`)**, sağda krom halkalı Rotary + aktivite LED'li **USB Type-A / 3.5mm AUX** dikey port bloğu, 2×3 orijinal Evolution renkli Ana Menü (*Radyo, Medya, Telefon, Driving Eco², Nav, Ayarlar*), gece/gündüz parlaklık (`🌙`) ve LG alt sekme barı. |
| **BMW Business CD (E46 Alpine OEM)** | Mat siyah/antrasit 1-DIN gövde, üstte CD yarığı + `⏏` tuşu, sol üstte **605nm (`#FF3B00`) ışıklı halkalı** rotary + `BMW BUSINESS CD` baskısı, 2 bölmeli `#2B0600` / `#FF4500` 1-DIN karakter LCD, `[AM\|FM]` / `[SCAN\|MODE]` ve alt E46 rocker şeridi (`[🕒/-\|♪\|+]`, `[1 2]..[5 6]`, `[◁\|m\|▷]`). |
| **Pioneer DEH-P88RS Reference Series** | Fırçalanmış gümüş alüminyum üst/alt şeritler, kabartmalı krom `Pioneer` logosu, piyano-siyah cam orta panel, `conic-gradient` radial alüminyum çift Rotary Commander + saf beyaz LED halkaları, metal yan kanatçıklar ve monokrom beyaz OEL ekran (*Dairesel Disk/Seviye Grafiği*, *16-Bant Spektrum*, *Dijital Saat*). |
| **Volkswagen RCD 310** | Mat VW antrasit konsol, üstte `[SOUND]` + krom çizgili CD yarığı + `[⏏ EJECT]`, **VW açık mavi (`#2B6CB0`/`#3B82F6`) LCD** (menüden negatif siyah-beyaz geçişli), 6 adet ince LED çizgili yatay softkey, `[RADIO\|MEDIA\|TP\|MENU]` ve krom halkalı **VW kırmızı (`#E51937`)** çift rotary. |
| **Fiat Egea / Tipo Uconnect 5"** | İki yana kavisli kanatlı **parlak piyano-siyah (`#0B0C0E`)** konsol gövdesi, sol kanatta `RADIO/MEDIA/PHONE`, sağ kanatta `INFO/A·B·C/MENU`, tırtıklı `VOLUME` & `TUNE SCROLL` omuz rotary düğmeleri, bitişik `[1..6]` preset şeridi ve alt 4'lü medya bloğu. |
| **Mercedes-Benz Audio 10 CD (BE 6021)** | W203 / W210 / W168 mat antrasit 1-DIN gövde, simetrik `ON/VOL` ve `TUNE/SEEK` tırtıklı rotary düğmeleri, **kehribar (`#FF9500`) arkadan aydınlatmalı koyu karakterli** 2 satırlı Becker LCD, yuvarlak 10'lu nümerik tuş takımı (`1–8`, `9: SCAN`, `0: MUTE`) ve alt fiziksel fonksiyon şeridi. |
| **Renault Clio 3 (Update List OEM)** | İki parçalı gerçek Renault mimarisi: üstte kavisli siperlik içinde `#FF6B00` *Affichage Déporté* segment ekranı; altta `⏻` güç, alt alta `+/-` ses, `SRC ◀/▶`, CD yarığı, kabartmalı `1–6` presetler, `SEEK` ve sağda tırtıklı dikey `TUNE` tekerleği. |

---

## 🖥️ Masaüstü Vitrin Modu, Arka Plan & Ses Motoru

* **Normal Pencere + Tam Ekran Vitrin Modu (`F11` / `ESC`):** Çerçevesiz, üst bardan sürüklenebilir masaüstü penceresi ve tek tuşla **Tam Ekran Vitrin Modu**. Tam ekranda üst kontrol barı ve alt bilgi şeridi otomatik gizlenir; fare ekranın üst kenarına yaklaştığında üst bar zarifçe süzülür, **`ESC`** ile anında normal pencereye dönülür.
* **Dekoratif Arka Plan Seçici, Parlaklık & Özel Görsel:** Üst bardaki **Arka Plan** panelinden 5 hazır tema (*Saf OLED Siyah*, *Aktif Teyp Rengine Duyarlı Gece Kokpit & Ambient*, *Fırçalanmış Karbon Stüdyo*, *Klasik Ahşap/Deri Konsol*, *Yağmurlu Gece / Şehir Işıkları*), teybi karartmadan yalnızca arka planı ayarlayan **%10–100 Arka Plan Parlaklık Kaydırıcısı** ve **IndexedDB'de kalıcı saklanan Özel Görsel Yükleme (`.jpg`, `.png`, `.webp`)** desteği.
* **Saf Binary Çoklu Format Metadata & Kapak Ayrıştırıcı:** Harici kütüphane olmadan dinamik `Blob.slice()` ile **FLAC** (`VORBIS_COMMENT` + `PICTURE`), **M4A/MP4** (`moov/udta/meta/ilst`), **MP3** (`ID3v2.2 / v2.3 / v2.4`) ve **WAV** (`LIST/INFO` + ID3) dosyalarından etiket ve yüksek çözünürlüklü gömülü kapak okur; bellek sızıntılarını `URL.revokeObjectURL()` ile önler.
* **Web Audio API DSP Motoru:** Tek aşamalı `MasterGainNode` kalibrasyonu, 7-Bant ISO Grafik Ekolayzer (`63Hz–16kHz`), 55Hz Sub-Bass, Sound Retriever, Loudness, Stereo Balans, analog FM parazit üreteci ve CORS-öncelikli akıllı radyo akışı.

---

## ⌨️ Klavye Kısayolları

| Kısayol | İşlev |
| :---: | :--- |
| <kbd>F11</kbd> | Tam Ekran Vitrin Modunu Aç / Kapat |
| <kbd>ESC</kbd> | Tam Ekrandan Çık / Açık Paneli Kapat |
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

`npm run dist:win` komutu `release/` klasörü altında şu iki Windows x64 dosyasını üretir:
* `release/Compcar-Studio-Setup.exe` — Standart NSIS kurulum sihirbazı
* `release/Compcar-Studio-Portable.exe` — Kurulumsuz taşınabilir masaüstü uygulaması

---

## 🛠️ Kullanılan Teknolojiler

* **Arayüz:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
* **Masaüstü:** Electron, electron-builder (NSIS + Portable)
* **Ses & Depolama:** Web Audio API DSP Grafiği, Saf Binary Metadata/Kapak Ayrıştırıcı, IndexedDB & LocalStorage

## 📄 Lisans

Bu proje MIT Lisansı kapsamında sunulmaktadır.
