# 📻 CompCar Studio v2.2.0

<p align="center">
  <strong>8 ikonik otomobil teybini birebir fabrika çıkışı OEM donanım kasaları, Tam Ekran Vitrin Modu, canlı radyo akışları, Spotify / YouTube Music (SMTC) entegrasyonu ve Web Audio DSP motoruyla masaüstünüzde yaşatan ses simülatörü.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-2.2.0-06B6D4?style=for-the-badge" alt="Version 2.2.0" />
  <img src="https://img.shields.io/badge/OEM%20Units-8%20Models-7DA838?style=for-the-badge" alt="8 OEM Units" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Electron-SMTC%20%26%20Showcase-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Web%20Audio%20API-DSP%20Engine-orange?style=for-the-badge" alt="Web Audio API" />
</p>

---

## ✨ Genel Bakış

**CompCar Studio**, otomotiv dünyasının **8 efsanevi fabrika çıkışı ana ünitesini (head unit)** gerçek referans donanım fotoğraflarına birebir sadık **SVG tabanlı kasa geometrileri, gerçek malzeme dokuları** (mat soft-touch ABS, piyano-siyah cam yansıması, fırçalanmış alüminyum, krom çerçeveler), sürüklemeli rotary potansiyometreler, **Tam Ekran Vitrin Widget Katmanı**, **yedekli canlı HTTPS/HLS radyo akışları**, **Spotify & YouTube Music sistem medya köprüsü (`SMTC`)**, **saf binary FLAC/M4A/MP3/WAV metadata & gömülü kapak ayrıştırıcı** ve **Web Audio API DSP motoru** ile Windows masaüstüne ve web tarayıcısına getirir.

---

## 🔥 Öne Çıkan Yeni Özellikler

### 📡 Canlı Radyo Akışları (CORS Aşımı & Yedekli HTTPS/HLS)
* **Güncel HTTPS & HLS Akışları:** 8 ulusal istasyonun tamamı (*Power FM, Kral FM, Metro FM, Virgin Radio, Joy Türk, Radyo Fenomen, TRT Radyo 3, Süper FM*) doğrulanmış canlı HTTPS Icecast / Shoutcast / HLS (`.m3u8` + `hls.js`) adresleriyle güncellendi.
* **Otomatik Failover (`fallbackUrl`):** Her istasyonda en az bir yedek akış tanımlıdır. Birincil bağlantı zaman aşımına uğrar veya hata verirse sistem kesintisiz biçimde yedeğe geçer.
* **CORS Engeli Aşımı & Çift Ses Yolu:** Electron'da `webRequest.onHeadersReceived` ile ses/stream yanıtlarına `Access-Control-Allow-Origin: *` eklenerek VU Metre ve spektrum analizörünün canlı radyolarda da gerçek FFT verisiyle çalışması sağlanır. Tarayıcı modunda ise CORS kısıtlı akışlar otomatik olarak DSP dışı güvenli `directRadioElement` yoluna alınır; ses hiçbir koşulda susmaz.
* **Anlık Durum Göstergesi:** `Bağlanıyor...`, `CANLI` / `CANLI (Yedek)` ve `Yayın Hatası` durumları üst barda ve teyp ekranlarında net olarak görüntülenir; istasyon ve ses/mute durumu teypler arası geçişte korunur.

### 🎧 Spotify & YouTube Music Entegrasyonu (`SMTC` Medya Köprüsü)
* **Gerçek Windows Sistem Medya Köprüsü:** Electron `main` sürecinde çalışan kalıcı ve penceresiz Windows `GlobalSystemMediaTransportControls` (`SMTC`) worker'ı üzerinden arka planda açık olan **Spotify** veya **YouTube Music** oturumundan **şarkı adı, sanatçı, albüm, ilerleme/süre ve albüm kapağı** canlı olarak okunur.
* **Tam Donanım Kontrolü:** Teyp ünitelerindeki **Play/Pause, Önceki/Sonraki Parça** ve `BT AUDIO` modundayken **Ses Açma/Kısma & Mute** işlemleri doğrudan sistem sesine ve aktif medya oturumuna iletilir.
* **Akıllı Kaynak Geçişi (`BT AUDIO → Radyo`):** `BT AUDIO` modundayken herhangi bir teypten **Radyo (`RADIO` / `AM/FM` / `SRC`)** seçildiğinde `BT AUDIO` otomatik kapanır, arka plandaki Spotify / YouTube Music'e `pause` komutu gönderilir ve teyp ekranları anında canlı FM yayınına geçer.
* **Doğal Ünite Entegrasyonu & Widget Senkronu:** `BT`/`Phone` tuşlu üniteler (*Clio 4 MediaNav, Fiat Egea Uconnect, Ford 6000 CD*) doğrudan BT Audio moduna geçerken `SRC`/`MODE`/`BAND`/`CD` tuşlu diğer tüm üniteler kaynak döngüsünde `BT AUDIO` desteği sunar. Aktif albüm kapağı ve parça bilgisi **Tekli CD Kartoneti** ve **3'lü CD Rafı** widget'larına da yansır.
* **Web Fallback:** Tarayıcı modunda uygulama çökmeden çalışır ve Spotify / YouTube Music başlatma yönlendirmesi sunar.

### 🎛️ Kullanılabilirlik İyileştirmeleri
* **Pencere Sürükleme Tutamacı (`Grip Dots`):** Üst kontrol barında **`Galeri`** ve **`Ekolayzer`** butonları arasına minimalist sürükleme noktaları (`GripHorizontal`) eklenerek Electron penceresinin tutulup taşınabileceği alan netleştirildi.
* **Fiat Egea Galeri Başlık Temizliği:** Teyp galerisindeki Fiat Egea Uconnect kartının alt başlığı sadeleştirilerek **`Matte Black Infotainment`** olarak güncellendi.

---

## 🚗 8 Fotogerçekçi OEM Teyp Ünitesi

| Model | Birebir Fabrika Çıkışı Donanım & Malzeme Detayları |
| :--- | :--- |
| **Ford 6000 CD** | 3 bölmeli mat antrasit 2-DIN kasa, üst ortada geniş fırçalanmış gümüş `⏏` (EJECT) tuşu, CD yarığı, oval `Ford` logosu + `6000 CD` baskısı, **ikonik yeşil (`#7DA838`) monokrom LCD ekran** (hayalet segment izleri, `AF/CD/TA`, canlı saat), merkezde **parlayan yeşil LED halkalı büyük gümüş `VOL ON/OFF` rotary**, 6 gümüş preset (`1–6`), `[◁ \| MENU \| ▷]` ve sol/sağ kanat tuşları (`CD/AUX`, `BASS/TRE`, `FADE/BAL`, `AM/FM`, `CLOCK`, `TA`, **Telefon / BT Audio**). |
| **Renault Clio 4 MediaNav Evolution (Faz 2)** | Kalın saten-gümüş dış kalkan çerçeve, kavisli piyano-siyah konsol, üst ortada **Dörtlü Flaşör (`△`) & Merkezi Kilit (`🔒`)**, sağda krom halkalı Rotary + aktivite LED'li **USB Type-A / 3.5mm AUX** dikey port bloğu, 2×3 orijinal Evolution renkli Ana Menü (*Radyo, Medya, Telefon / BT, Driving Eco², Nav, Ayarlar*), gece/gündüz parlaklık (`🌙`) ve alt sekme barı. |
| **Pioneer DEH-P88RS Reference Series** | Saten-siyah dış 1-DIN çerçeve, yatay fırçalanmış gümüş alüminyum üst/alt şeritler, kabartmalı eğik `Pioneer` logosu, `⏏ OPEN` mikro tuşu, 4 bölmeli radyal spun-aluminum çift Rotary Commander + saf beyaz LED halkaları, metal yan kanatçıklar (`EQ`, `TA/NEWS` \| `ESC/BAND`, `DISP/SCRL`) ve saf beyaz OEL piksel ekran (*İkonik Açık-C Disk Grafiği*, *16-Bant Spektrum*, *Dijital Saat*). |
| **Volkswagen RCD 310** | Hafif trapez mat VW antrasit 2-DIN kasa, piyano-siyah üst panel, `[SOUND]` + metalik dudaklı CD yarığı + `[EJECT]`, 3D eğimli gölgelik içinde **yüksek kontrastlı negatif siyah-beyaz monokrom LCD** (menüden klasik VW Mavi LCD geçişli, hayalet segmentler ve aktif istasyon alt çizgisi), 6 ince yatay softkey, krom çerçeveli `[RADIO \| MEDIA \| TP \| MENU]` ve krom halkalı çift rotary + `[◁ SEEK/TRACK ▷]` / `[◁ FOLDER ▷]`. |
| **Fiat Egea / Tipo Uconnect 3" (Dokunmasız Beyaz TFT)** | Saten-metalik konsol yaka içinde kavisli kanatlı parlak piyano-siyah gövde, derin gömülü **3" dot-matrix LCD** (otantik mor-erik / sıcak amber arka aydınlatma, üst durum şeridi, ters çevrilmiş alt sekmeler ve hayalet segment izleri), sol/sağ kavisli 3'lü mat ABS kanatlar (`RADIO/MEDIA/PHONE`, `INFO/A·B·C/MENU`), tırtıklı & krom halkalı `VOLUME` / `TUNE SCROLL` rotaryleri, 6'lı preset ve 4'lü medya kontrol barı. |
| **BMW Business CD (E46 OEM)** | Üstü geniş aşağıya daralan trapez mat soft-touch ABS 1-DIN gövde, sol üstte `BMW BUSINESS CD` yazısı, iki ucu 605nm LED ışıklı CD yarığı + `⏏` tuşu, krom kenarlı ve **605nm turuncu ışıklı halkalı** rotary, **2 bölmeli 605nm kırmızı-turuncu LCD** (`FM2 1 1LIVE TP \| --:--`), eğimli `[AM \| FM]` / `[SC \| MODE]` ve alt şerit (`[Saat/- \| ♪ \| +]`, `[1 2]..[RDS TP]`, `[◁ \| m \| ▷]`). |
| **Mercedes-Benz Audio 10 (Becker BE 3100)** | 3 sütunlu klasik Becker 1-DIN mimarisi: orta sütunda üstte 3 kollu yıldız logolu serif `Mercedes-Benz audio 10` kaset kapağı, altta **sıcak sarı-amber (`#FFB000`) zeminli siyah 7/14-segment LCD** (hayalet segmentler & ters `TP` rozeti); sol ve sağ kavisli kanatlarda amber noktalı çift rotary ve kavisli tuş grupları (`SC/△/AS`, `|<`/`>|`, `♪P/▽/Mute` \| `1·2/CC/↩`, `CD/AM`, `RDS/FM/PTY`). |
| **Renault Clio 3 (Update List OEM)** | İki parçalı gerçek Renault mimarisi: üstte kavisli siperlik içinde `#FF6B00` *Affichage Déporté* bilgi ekranı; altta 4 köşe DIN montaj delikli mat antrasit 1-DIN ünite, kırmızı yuvarlak `⏻` güç tuşu, sol 4 yönlü D-pad (`+/-/|<</>>|`), CD yarığı, yuvarlak `EJECT`, **3 adet çapraz eğimli hap (pill) preset kapsülü (`1–4`, `2–5`, `3–6`)**, `EXPERT` ve sağ 4 yönlü D-pad (`SRC/MODE/♫/i`, `UPDATE LIST`). |

---

## 🖥️ Masaüstü Vitrin Modu, Arka Plan & Ses Motoru

* **Normal Pencere + Tam Ekran Vitrin Modu (`F11` / `ESC`):** Çerçevesiz, üst bardaki tutamaçtan (`Grip Dots`) sürüklenebilir masaüstü penceresi ve tek tuşla **Tam Ekran Vitrin Modu**. Tam ekranda üst kontrol barı ve alt bilgi şeridi otomatik gizlenir; fare ekranın üst kenarına yaklaştığında üst bar zarifçe süzülür, **`ESC`** ile anında normal pencereye dönülür.
* **Tam Ekran Vitrin Modu Widget Katmanı:** Tam ekran modundayken ekranın alt kenarından süzülen **Widgetlar** paneliyle tek tıkla açılıp kapatılabilen, serbestçe **sürüklenebilir**, sağ alt köşeden **boyutlandırılabilir** ve `localStorage` üzerinde kalıcı saklanan 5 dekoratif widget:
  * **Tekli CD Kartoneti (Jewel Case):** Gömülü albüm kapağı, canlı Spotify/YT Music kapağı veya boş gümüş **Compact Disc** görünümü (`Şeffaf` / `Füme` stilleri).
  * **3'lü CD Rafı (CD Shelf):** Koyu ahşap / fırçalanmış alüminyum / füme cam raf üzerinde ortada aktif (büyük ve önde), solda önceki ve sağda sonraki parçanın CD kartoneti; yönlü carousel animasyonu ve doğrudan parça geçişi.
  * **Canlı VU Metre:** `audioEngine` `AnalyserNode` bağlı **Klasik Analog İbreli**, **LED Bar** (peak-hold) ve **Minimal Dijital Spektrum** stilleri.
  * **Saat:** **Dijital OLED**, **Klasik Analog** ve **Retro 7-Segment / Amber Kokpit** stilleri.
  * **Takvim:** Türkçe ay/gün isimleriyle **Kompakt Aylık Izgara** ve **Minimal Gün/Tarih Kartı** stilleri.
* **Teyp Ölçekleme (`Deck Scale %65–%115`):** Her teyp için ayrı kaydedilen keskin ölçekleme kaydırıcısı ve tek tıkla `%100 Sıfırla` butonu.
* **Dekoratif Arka Plan Temaları, Parlaklık & Özel Görsel:** 5 hazır tema, **%10–100 Arka Plan Parlaklık Kaydırıcısı** ve **IndexedDB'de kalıcı Özel Görsel Yükleme**.
* **Saf Binary Çoklu Format Metadata & Kapak Ayrıştırıcı:** **FLAC**, **M4A/MP4**, **MP3** ve **WAV** dosyalarından gömülü kapak ve etiket okuma (`Blob.slice()` + `URL.revokeObjectURL()`).
* **Web Audio API DSP Motoru:** Tek aşamalı `MasterGainNode`, 7-Bant ISO Grafik Ekolayzer (`63Hz–16kHz`), 55Hz Sub-Bass, Sound Retriever, Loudness, Stereo Balans ve analog FM parazit üreteci.

---

## ⌨️ Klavye Kısayolları

| Kısayol | İşlev |
| :---: | :--- |
| <kbd>F11</kbd> | Tam Ekran Vitrin Modunu Aç / Kapat |
| <kbd>ESC</kbd> | Tam Ekrandan Çık / Açık Paneli Kapat |
| <kbd>P</kbd> | Ünite Gücü Aç / Kapat (Power) |
| <kbd>Space</kbd> | Oynat / Duraklat (Play / Pause) |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Ses Seviyesini Artır / Azalt (`BT AUDIO`'da sistem sesi) |
| <kbd>←</kbd> / <kbd>→</kbd> | Önceki / Sonraki Parça veya Radyo İstasyonu |
| <kbd>M</kbd> | Sessize Al / Sesi Aç (`BT AUDIO`'da sistem mute) |
| <kbd>S</kbd> | Ses Kaynağı Değiştir (Radyo / BT Audio / USB) |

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
* **Masaüstü:** Electron, electron-builder (NSIS + Portable), Windows SMTC Medya Köprüsü
* **Ses & Depolama:** Web Audio API DSP Grafiği, HLS.js, Saf Binary Metadata/Kapak Ayrıştırıcı, IndexedDB & LocalStorage

## 📄 Lisans

Bu proje MIT Lisansı kapsamında sunulmaktadır.
