# Yıllık Birikim Takip Projesi

Yıllık birikim hedefinizi belirleyip aylık para giriş ve çıkışlarınızı takip edebileceğiniz, kurulum gerektirmeyen bir web uygulaması.

## Özellikler

- **Yıllık hedef:** Her yıl için ayrı birikim hedefi belirleyin.
- **Özet kartları:** Toplam birikim, hedefe ilerleme yüzdesi, kalan tutar ve hedefe ulaşmak için aylık gereken miktar.
- **Para girişi / çıkışı:** Tutar, tarih, kategori (Maaş, Altın, Döviz, Yatırım…) ve açıklama ile kayıt ekleyin; kayıtları düzenleyin veya silin.
- **Aylık grafik:** Aylık net birikim çubukları, kümülatif birikim çizgisi ve hedef çizgisi (harici kütüphane yok).
- **Aylara göre tablo:** Her ayın girişi, çıkışı, neti ve kümülatif toplamı.
- **Arama ve filtre:** Kayıtları aya, kategoriye veya metne göre filtreleyin.
- **Çoklu yıl:** Yıllar arasında geçiş yapın, geçmiş yılları inceleyin.
- **Veri yönetimi:** JSON yedek indirme/yükleme, Excel uyumlu CSV dışa aktarma, yılı sıfırlama.
- **Açık / koyu tema** ve mobil uyumlu tasarım.
- **Gizlilik:** Tüm veriler yalnızca tarayıcınızda (`localStorage`) saklanır; hiçbir sunucuya gönderilmez.

## Kullanım

1. Depoyu indirin veya klonlayın:
   ```bash
   git clone https://github.com/esmapasaoglu/Yillik-Birikim-Takip-Projesi.git
   ```
2. `index.html` dosyasını tarayıcıda açın.

Bir sunucu üzerinden çalıştırmak isterseniz:

```bash
python -m http.server 8000
```

ardından `http://localhost:8000` adresini açın.

### GitHub Pages ile yayınlama

Depo ayarlarında **Settings → Pages → Branch: `main` / root** seçildiğinde uygulama `https://esmapasaoglu.github.io/Yillik-Birikim-Takip-Projesi/` adresinde yayınlanır.

## Dosya yapısı

| Dosya        | Açıklama                                   |
|--------------|--------------------------------------------|
| `index.html` | Sayfa yapısı                               |
| `style.css`  | Tasarım, açık/koyu tema, mobil uyum        |
| `app.js`     | Veri modeli, hesaplamalar, grafik, olaylar |

## Teknolojiler

Saf HTML, CSS ve JavaScript — derleme adımı ya da bağımlılık yoktur.
