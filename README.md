<div align="center">

# 💰 Yıllık Birikim Takip

**Gelirini, giderini ve birikim hedeflerini yıl boyunca tek ekranda takip et.**

Kurulum yok, hesap yok, sunucu yok: tarayıcıda açılan, verilerini yalnızca senin cihazında saklayan şık bir birikim panosu.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Bağımlılık](https://img.shields.io/badge/ba%C4%9F%C4%B1ml%C4%B1l%C4%B1k-0-12b886?style=for-the-badge)
![Gizlilik](https://img.shields.io/badge/veri-yaln%C4%B1zca%20cihaz%C4%B1nda-5b5bf0?style=for-the-badge)

<br />

<img src="docs/screenshots/dashboard-light.png" alt="Yıllık Birikim Takip — açık tema gösterge paneli" width="100%" />

</div>

---

## ✨ Öne Çıkanlar

| | |
|---|---|
| 🎯 **Akıllı yıllık hedef** | Hedefini belirle; ilerleme halkası, kalan tutar ve *aylık ne kadar biriktirmen gerektiği* otomatik hesaplanır. Mevcut hızına göre **yıl sonu tahmini** yapılır. |
| 📊 **Aylık akış grafiği** | Her ayın geliri ve gideri yan yana çubuklarla, kümülatif birikim ise çizgiyle gösterilir. Üzerine gelince ayrıntılar açılır. |
| 🍩 **Gider dağılımı** | Paranın nereye gittiğini kategori bazlı halka grafikte gör. |
| 🐷 **Kumbaralar** | Tatil, araba, acil durum fonu… Her hedef için ayrı kumbara aç, para ekle/çek, ilerlemeyi izle. |
| 🧾 **İşlem geçmişi** | Ara, aya ve türe göre filtrele, düzenle, sil — yanlışlıkla sildiysen **Geri al**. |
| 📅 **Çoklu yıl** | Yıllar arasında tek tıkla geçiş yap, geçmiş yıllarını karşılaştır. |
| 🌗 **Açık / koyu tema** | Sistem temanı otomatik algılar, istersen elle değiştir. |
| 💾 **Yedekle & dışa aktar** | Tüm verini JSON olarak yedekle/geri yükle, işlemleri Excel uyumlu **CSV** olarak indir. |
| 📱 **Mobil uyumlu** | Telefonda da masaüstündeki kadar rahat. |
| 🔒 **Gizlilik öncelikli** | Hiçbir veri bir sunucuya gönderilmez; her şey tarayıcının `localStorage` alanında kalır. |

## 📸 Ekran Görüntüleri

<table>
  <tr>
    <td width="72%"><img src="docs/screenshots/dashboard-dark.png" alt="Koyu tema" /></td>
    <td width="28%"><img src="docs/screenshots/mobile-dark.jpg" alt="Mobil görünüm" /></td>
  </tr>
  <tr>
    <td align="center"><sub>🌙 Koyu tema</sub></td>
    <td align="center"><sub>📱 Mobil görünüm</sub></td>
  </tr>
</table>

## 🚀 Hızlı Başlangıç

Hiçbir kurulum gerekmez.

1. Depoyu indir:
   ```bash
   git clone https://github.com/esmapasaoglu/Yillik-Birikim-Takip-Projesi.git
   ```
2. `index.html` dosyasını tarayıcında aç. Hepsi bu! 🎉

> 💡 **İpucu:** Uygulamayı hemen dolu haliyle görmek için sağ üstteki **✨ Örnek veri** düğmesine bas ya da adresin sonuna `#demo` ekle (koyu tema için `#demo&theme=dark`).

İstersen yerel bir sunucuyla da çalıştırabilirsin:

```bash
python -m http.server 5173
# ardından http://localhost:5173 adresini aç
```

## 🧭 Nasıl Kullanılır?

1. **🎯 Hedef belirle** — "Yıllık Hedef" kartındaki *Düzenle* ile bu yılki birikim hedefini gir.
2. **➕ İşlem ekle** — Gelir ya da gider seç, tutarı, kategoriyi ve tarihi gir.
3. **🐷 Kumbara aç** — Belirli hayallerin için ayrı birikim kumbaraları oluştur.
4. **📊 Takip et** — Panodaki kartlar, grafikler ve akıllı öneriler anında güncellenir.
5. **💾 Yedekle** — *Veri* menüsünden düzenli olarak JSON yedeği almayı unutma.

## 🗂️ Proje Yapısı

```
Yillik-Birikim-Takip-Projesi/
├── index.html            # Uygulamanın iskeleti
├── css/
│   └── style.css         # Tema değişkenleri, açık/koyu mod, duyarlı düzen
├── js/
│   └── app.js            # Durum yönetimi, hesaplamalar, SVG grafikler
└── docs/
    └── screenshots/      # README görselleri
```

## 🛠️ Teknik Detaylar

- **Sıfır bağımlılık:** Saf HTML, CSS ve JavaScript. Grafikler kütüphane kullanılmadan SVG ile çiziliyor.
- **Yerel kalıcılık:** Veriler `localStorage` içinde `yillik-birikim-takip:v1` anahtarıyla saklanır.
- **Türkçe biçimlendirme:** Tutarlar `Intl.NumberFormat('tr-TR')` ile ₺ cinsinden gösterilir.
- **Erişilebilirlik:** Anlamlı etiketler, klavye ile kullanılabilir formlar, `prefers-reduced-motion` desteği.

## 🗺️ Yol Haritası

- [ ] Tekrarlayan (her ay otomatik eklenen) işlemler
- [ ] Kategori bazlı aylık bütçe limitleri ve uyarılar
- [ ] Yıldan yıla karşılaştırma grafiği
- [ ] Döviz / altın cinsinden birikim takibi
- [ ] Çevrimdışı kurulabilir uygulama (PWA)

## 🤝 Katkı

Öneri ve katkılara her zaman açığım! Bir *issue* açabilir ya da *pull request* gönderebilirsin.

---

<div align="center">

**Esmanur Paşaoğlu** tarafından ❤️ ile geliştirildi.

Bu proje işine yaradıysa bir ⭐ bırakmayı unutma!

</div>
