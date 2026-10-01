# 📻 CompCar Studio

<p align="center">
  <strong>Retro ve modern otomobil teyplerini tarayıcınızda birebir yaşatan web tabanlı ses simülatörü.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Vite-Fast-646CFF?style=for-the-badge&logo=vite" alt="Vite" />
  <img src="https://img.shields.io/badge/TailwindCSS-Aesthetics-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Web%20Audio%20API-DSP%20Engine-orange?style=for-the-badge" alt="Web Audio API" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

---

## ✨ Genel Bakış

**CompCar Studio**, otomotiv dünyasının efsanevi ana ünitelerini (head unit) aslına sadık tasarımlar, çalışan kontroller ve güçlü bir **Web Audio API** ses işleme motoruyla tarayıcınıza getirir.

OLED ve dot-matrix ekran efektleri, çalışan ses potansları, canlı frekans spektrumları ve 7-bant parametrik ekolayzeriyle tam teşekküllü bir araç içi ses deneyimi sunar.

---

## 🚗 Simüle Edilen Teyp Modelleri

| Model | Özellikler |
| :--- | :--- |
| **Pioneer DEH-P88RS** | Alüminyum çift rotary kadran, beyaz/mavi OLED ekran animasyonları, 16 basamaklı canlı spektrum. |
| **Renault Clio 3** | Klasik turuncu dot-matrix segment ekranı, CD yuvası ve OEM fabrika kontrolleri. |
| **Renault Clio 4 MediaNav** | Dokunmatik multimedya arayüzü, albüm kapağı gösterimi ve dijital medya oynatıcı. |
| **Volkswagen Polo RCD** | İkonik VW mavi/kırmızı gece aydınlatması, çift potanslı ses kontrolü ve CD-DA stili. |
| **Fiat Egea Uconnect** | Konsol yerleşimi, hızlı kaynak seçimi ve canlı RDS istasyon akışı. |
| **BMW Business CD** | Kehribar (amber) LED piksel fontları, radyo hafıza tuşları ve saf Alman kokpit hissi. |
| **Mercedes Becker Audio 10** | Retro Mercedes estetiği, sarımtırak vintage ekran ve parça/kaset sayacı. |

---

## 🎛️ Temel Özellikler

* **Canlı Yerli FM Akışları:** Kesintisiz yerli radyo istasyonları canlı yayınları.
* **USB & Yerel Müzik Çalma:** Kendi MP3 / ses dosyalarınızı yükleyerek teyplerde çalma.
* **Web Audio API DSP Motoru:** Gerçek zamanlı ses analizi, basamaklı VU/spektrum göstergeleri.
* **7-Bant Parametrik Ekolayzer:** Frekans ayarı ve bas güçlendirme kontrolleri.
* **PWA / Uygulama Olarak Yükleme:** Chrome veya Edge üzerinden tek tıkla adres çubuğu olmadan masaüstü uygulaması gibi çalıştırma.
* **Tam Ekran Desteği:** Stüdyoyu tam ekran yaparak kokpit atmosferini yaşama imkanı.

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

## 🚀 Kurulum ve Yerel Çalıştırma

Projeyi yerel ortamınızda çalıştırmak için:

```bash
# 1. Depoyu klonlayın
git clone [https://github.com/KULLANICI_ADIN/compcar-studio.git](https://github.com/KULLANICI_ADIN/compcar-studio.git)

# 2. Proje dizinine gidin
cd compcar-studio

# 3. Bağımlılıkları yükleyin
npm install

# 4. Geliştirme sunucusunu başlatın
npm run dev

🛠️ Kullanılan Teknolojiler
Frontend: React, TypeScript, Vite

Stil: Tailwind CSS, Lucide React

Ses Motoru: Web Audio API

📄 Lisans
Bu proje MIT Lisansı kapsamında sunulmaktadır.


*(Tek yapman gereken, klonlama komutundaki `KULLANICI_ADIN` kısmını kendi GitHub kullanıcı adınla güncellemek.)*
