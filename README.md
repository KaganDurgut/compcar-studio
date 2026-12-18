# 📻 CompCar Studio v2.2.0

<p align="center">
  <strong>8 ikonik otomobil teybini birebir fabrika çıkışı OEM donanım kasaları, Tam Ekran Vitrin Modu ve Web Audio DSP motoruyla masaüstünüzde yaşatan ses simülatörü.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-2.2.0-06B6D4?style=for-the-badge" alt="Version 2.2.0" />
  <img src="https://img.shields.io/badge/OEM%20Units-8%20Models-7DA838?style=for-the-badge" alt="8 OEM Units" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Electron-Fullscreen%20Showcase-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Web%20Audio%20API-DSP%20Engine-orange?style=for-the-badge" alt="Web Audio API" />
</p>

---

## ✨ Genel Bakış

**CompCar Studio v2.2.0**, otomotiv dünyasının **8 efsanevi fabrika çıkışı ana ünitesini (head unit)** gerçek referans donanım fotoğraflarına birebir sadık **SVG tabanlı kasa geometrileri, gerçek malzeme dokuları** (mat soft-touch ABS, piyano-siyah cam yansıması, fırçalanmış alüminyum, krom çerçeveler), sürüklemeli rotary potansiyometreler, **Tam Ekran Vitrin Widget Katmanı**, **saf binary FLAC/M4A/MP3/WAV metadata & gömülü kapak ayrıştırıcı** ve **Web Audio API DSP motoru** ile Windows masaüstüne ve web tarayıcısına getirir.

---

## 🚗 8 Fotogerçekçi OEM Teyp Ünitesi

| Model | Birebir Fabrika Çıkışı Donanım & Malzeme Detayları |
| :--- | :--- |
| **Ford 6000 CD** *(Yeni)* | 3 bölmeli mat antrasit 2-DIN kasa, üst ortada geniş fırçalanmış gümüş `⏏` (EJECT) tuşu, CD yarığı, oval `Ford` logosu + `6000 CD` baskısı, **ikonik yeşil (`#7DA838`) monokrom LCD ekran** (hayalet segment izleri, `AF/CD/TA`, canlı saat), merkezde **parlayan yeşil LED halkalı büyük gümüş `VOL ON/OFF` rotary**, 6 gümüş preset (`1–6`), `[◁ \| MENU \| ▷]` ve sol/sağ kanat tuşları (`CD/AUX`, `BASS/TRE`, `FADE/BAL`, `AM/FM`, `CLOCK`, `TA`, Telefon Mute). |
| **Renault Clio 4 MediaNav Evolution (Faz 2)** | Kalın saten-gümüş dış kalkan çerçeve, kavisli piyano-siyah konsol, üst ortada **Dörtlü Flaşör (`△`) & Merkezi Kilit (`🔒`)**, sağda krom halkalı Rotary + aktivite LED'li **USB Type-A / 3.5mm AUX** dikey port bloğu, 2×3 orijinal Evolution renkli Ana Menü (*Radyo, Medya, Telefon, Driving Eco², Nav, Ayarlar*), gece/gündüz parlaklık (`🌙`) ve alt sekme barı. |
| **Pioneer DEH-P88RS Reference Series** | Saten-siyah dış 1-DIN çerçeve, yatay fırçalanmış gümüş alüminyum üst/alt şeritler, kabartmalı eğik `Pioneer` logosu, `⏏ OPEN` mikro tuşu, 4 bölmeli radyal spun-aluminum çift Rotary Commander + saf beyaz LED halkaları, metal yan kanatçıklar (`EQ`, `TA/NEWS` \| `ESC/BAND`, `DISP/SCRL`) ve saf beyaz OEL piksel ekran (*İkonik Açık-C Disk Grafiği*, *16-Bant Spektrum*, *Dijital Saat*). |
| **Volkswagen RCD 310** | Hafif trapez mat VW antrasit 2-DIN kasa, piyano-siyah üst panel, `[SOUND]` + metalik dudaklı CD yarığı + `[EJECT]`, 3D eğimli gölgelik içinde **yüksek kontrastlı negatif siyah-beyaz monokrom LCD** (menüden klasik VW Mavi LCD geçişli, hayalet segmentler ve aktif istasyon alt çizgisi), 6 ince yatay softkey, krom çerçeveli `[RADIO \| MEDIA \| TP \| MENU]` ve krom halkalı çift rotary + `[◁ SEEK/TRACK ▷]` / `[◁ FOLDER ▷]`. |
| **Fiat Egea / Tipo Uconnect 3" (Dokunmasız Beyaz TFT)** | Saten-metalik konsol yaka içinde kavisli kanatlı parlak piyano-siyah gövde, derin gömülü **3" dot-matrix LCD** (otantik mor-erik / sıcak amber arka aydınlatma, üst durum şeridi, ters çevrilmiş alt sekmeler ve hayalet segment izleri), sol/sağ kavisli 3'lü mat ABS kanatlar (`RADIO/MEDIA/PHONE`, `INFO/A·B·C/MENU`), tırtıklı & krom halkalı `VOLUME` / `TUNE SCROLL` rotaryleri, 6'lı preset ve 4'lü medya kontrol barı. |
| **BMW Business CD (E46 OEM)** | Üstü geniş aşağıya daralan trapez mat soft-touch ABS 1-DIN gövde, sol üstte `BMW BUSINESS CD` yazısı, iki ucu 605nm LED ışıklı CD yarığı + `⏏` tuşu, krom kenarlı ve **605nm turuncu ışıklı halkalı** rotary, **2 bölmeli 605nm kırmızı-turuncu LCD** (`FM2 1 1LIVE TP \| --:--`), eğimli `[AM \| FM]` / `[SC \| MODE]` ve alt şerit (`[Saat/- \| ♪ \| +]`, `[1 2]..[RDS TP]`, `[◁ \| m \| ▷]`). |
| **Mercedes-Benz Audio 10 (Becker BE 3100)** | 3 sütunlu klasik Becker 1-DIN mimarisi: orta sütunda üstte 3 kollu yıldız logolu serif `Mercedes-Benz audio 10` kaset kapağı, altta **sıcak sarı-amber (`#FFB000`) zeminli siyah 7/14-segment LCD** (hayalet segmentler & ters `TP` rozeti); sol ve sağ kavisli kanatlarda amber noktalı çift rotary ve kavisli tuş grupları (`SC/△/AS`, `|<`/`>|`, `♪P/▽/Mute` \| `1·2/CC/↩`, `CD/AM`, `RDS/FM/PTY`). |
| **Renault Clio 3 (Update List OEM)** | İki parçalı gerçek Renault mimarisi: üstte kavisli siperlik içinde `#FF6B00` *Affichage Déporté* bilgi ekranı; altta 4 köşe DIN montaj delikli mat antrasit 1-DIN ünite, kırmızı yuvarlak `⏻` güç tuşu, sol 4 yönlü D-pad (`+/-/|<</>>|`), CD yarığı, yuvarlak `EJECT`, **3 adet çapraz eğimli hap (pill) preset kapsülü (`1–4`, `2–5`, `3–6`)**, `EXPERT` ve sağ 4 yönlü D-pad (`SRC/MODE/♫/i`, `UPDATE LIST`). |

---

## 🖥️ Masaüstü Vitrin Modu, Arka Plan & Ses Motoru

* **Normal Pencere + Tam Ekran Vitrin Modu (`F11` / `ESC`):** Çerçevesiz, üst bardan sürüklenebilir masaüstü penceresi ve tek tuşla **Tam Ekran Vitrin Modu**. Tam ekranda üst kontrol barı ve alt bilgi şeridi otomatik gizlenir; fare ekranın üst kenarına yaklaştığında üst bar zarifçe süzülür, **`ESC`** ile anında normal pencereye dönülür.
* **Tam Ekran Vitrin Modu Widget Katmanı *(v2.2.0)*:** Tam ekran modundayken ekranın alt kenarından süzülen **Widgetlar** paneliyle tek tıkla açılıp kapatılabilen, serbestçe **sürüklenebilir**, sağ alt köşeden **boyutlandırılabilir** ve `localStorage` üzerinde kalıcı saklanan 5 dekoratif widget:
  * **Tekli CD Kartoneti (Jewel Case):** Sol tırtıklı şeffaf akrilik menteşe, klips tırnakları, çapraz cam yansıması, gömülü albüm kapağı veya kapak yoksa gerçekçi gümüş **boş Compact Disc** görünümü (`Şeffaf` / `Füme` stilleri).
  * **3'lü CD Rafı (CD Shelf):** Koyu ahşap / fırçalanmış alüminyum / füme cam raf üzerinde ortada aktif (büyük ve önde), solda önceki ve sağda sonraki parçanın CD kartoneti; yönlü carousel animasyonu ve yan kartonete tıklayarak doğrudan parça geçişi.
  * **Canlı VU Metre:** `audioEngine` `AnalyserNode` bağlı **Klasik Analog İbreli** (amber çift L/R dB), **LED Bar** (peak-hold) ve **Minimal Dijital Spektrum** stilleri.
  * **Saat:** **Dijital OLED** (saniye aç/kapa), **Klasik Analog** ve **Retro 7-Segment / Amber Kokpit** stilleri.
  * **Takvim:** Türkçe ay/gün isimleriyle **Kompakt Aylık Izgara** ve **Minimal Gün/Tarih Kartı** stilleri.
  * **Gelişmiş Widget Ayar Çubuğu:** Hover köprüsü ve akıllı kapanma gecikmesi sayesinde kesintisiz stil değiştirme, opaklık kaydırıcısı ve gizleme kontrolü.
* **Teyp Ölçekleme (`Deck Scale %65–%115`) *(v2.2.0)*:** Özellikle 2-DIN üniteler için **Arka Plan / Görünüm** panelinden her teyp için ayrı ayrı kaydedilen keskin ölçekleme kaydırıcısı ve tek tıkla `%100 Sıfırla` butonu.
* **Dekoratif Arka Plan Temaları, Parlaklık & Özel Görsel:** Üst bardaki **Arka Plan** panelinden 5 hazır tema (*Saf OLED Siyah*, *Aktif Teyp Rengine Duyarlı Gece Kokpit & Ambient*, *Fırçalanmış Karbon Stüdyo*, *Klasik Ahşap/Deri Konsol*, *Yağmurlu Gece / Şehir Işıkları*), teybi karartmadan yalnızca arka planı ayarlayan **%10–100 Arka Plan Parlaklık Kaydırıcısı** ve **IndexedDB'de kalıcı saklanan Özel Görsel Yükleme (`.jpg`, `.png`, `.webp`)** desteği.
* **Saf Binary Çoklu Format Metadata & Kapak Ayrıştırıcı:** Harici kütüphane olmadan dinamik `Blob.slice()` ile **FLAC** (`VORBIS_COMMENT` + `PICTURE`), **M4A/MP4** (`moov/udta/meta/ilst`), **MP3** (`ID3v2.2 / v2.3 / v2.4`) ve **WAV** (`LIST/INFO` + ID3) dosyalarından parça adı, sanatçı, albüm ve yüksek çözünürlüklü gömülü kapak okur; bellek sızıntılarını `URL.revokeObjectURL()` ile önler.
* **Web Audio API DSP Motoru:** Tek aşamalı `MasterGainNode` kalibrasyonu, 7-Bant ISO Grafik Ekolayzer (`63Hz–16kHz`), 55Hz Sub-Bass, Sound Retriever, Loudness, Stereo Balans, analog FM parazit üreteci ve CORS-öncelikli akıllı canlı radyo akışı.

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

`npm run dist:win` komutu `release/` klasörü altında şu iki Windows x64 dosyasını (`v2.2.0`) üretir:
* `release/Compcar-Studio-Setup.exe` — Standart NSIS kurulum sihirbazı
* `release/Compcar-Studio-Portable.exe` — Kurulumsuz taşınabilir masaüstü uygulaması

---

## 🛠️ Kullanılan Teknolojiler

* **Arayüz:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
* **Masaüstü:** Electron, electron-builder (NSIS + Portable)
* **Ses & Depolama:** Web Audio API DSP Grafiği, Saf Binary Metadata/Kapak Ayrıştırıcı, IndexedDB & LocalStorage

## 📄 Lisans

Bu proje MIT Lisansı kapsamında sunulmaktadır.
