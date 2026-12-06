Rol: Kıdemli bir Electron + UI mühendisisin. Aşağıdaki "PDF Studio" Electron uygulamasının görsel tasarımını, web sayfası hissinden çıkarıp Windows 11 (Fluent) tarzı yerel bir masaüstü uygulaması gibi görünecek şekilde yeniden tasarla. Mevcut işlevleri ve Türkçe arayüz metinlerini DEĞİŞTİRME; yalnızca görünüm, layout ve etkileşim hissini iyileştir.

## Mevcut sorunlar
- Üst nav bar web sitesi header'ı gibi; masaüstü uygulamasında menü/toolbar hissi yok.
- Sayfalar geniş boşluklu, büyük başlıklı, "landing page" gibi (ör. "PDF araçları", "Son okunanlar").
- Kartlar ve butonlar büyük, yuvarlak, web tarzı; bilgi yoğunluğu düşük.
- Başlık çubuğu (title bar) ile uygulama içeriği birbirinden kopuk.
- Okuyucu ekranında toolbar ikonları dağınık, grup/ayırıcı yok.
- Durum çubuğu ("Hazır", "Yerel çalışma alanı") çok silik ve işlevsiz.

## Hedef görünüm
Windows 11 Fluent / VS Code / Adobe Acrobat Reader masaüstü hissi: kompakt, yoğun, sakin, tutarlı.

## Yapılacaklar

### 1. Pencere ve Title Bar
- `frame: false` + `titleBarStyle: 'hidden'` + `titleBarOverlay` (Windows'ta yerel min/max/close butonları korunsun, renkleri tema ile uyumlu olsun).
- Özel title bar (yükseklik 32–36px): sol tarafta uygulama ikonu + "PDF Studio" + aktif belge adı, orta/sol boşluk `-webkit-app-region: drag`, tüm tıklanabilir öğeler `no-drag`.
- Windows 11'de `backgroundMaterial: 'mica'` (Electron 27+) dene; desteklenmiyorsa düz `#f3f3f3` / koyu `#202020` fallback.
- Pencere minimum boyutu: 900x600. Son pencere boyutu/konumu kaydedilsin (electron-store).

### 2. Navigasyon
- Üst web-nav yerine **sol dikey ikon rail** (48px genişlik, sadece ikon, hover'da tooltip; genişletilebilir 220px mod): Ana Sayfa, PDF Oku, PDF Düzenle, PDF Araçları, Ayarlar (en altta).
- Aktif öğe: solda 3px accent çizgisi + hafif arka plan (Fluent seçili durum).
- Alternatif olarak çok sekmeli (tab) yapı: açık PDF'ler Chrome/VS Code benzeri sekmelerde, `Ctrl+Tab`, `Ctrl+W` kısayollarıyla.
- "PDF ekle" butonu sağ üst yerine toolbar'da `Ctrl+O` kısayoluyla birlikte gösterilsin.

### 3. Uygulama Menüsü ve Kısayollar
- Yerel `Menu` tanımla (Dosya, Düzen, Görünüm, Araçlar, Yardım) ya da title bar içinde hafif menü çubuğu.
- Kısayollar: Ctrl+O aç, Ctrl+P yazdır, Ctrl+F ara, Ctrl+± zoom, F11 tam ekran, Ctrl+B yer imleri.
- Sağ tık bağlam menüleri (belge listesi satırı: Aç, Klasörde göster, Listeden kaldır; PDF üzerinde: Kopyala, Döndür vb.).

### 4. Tasarım Sistemi (CSS değişkenleri)
- Font: `"Segoe UI Variable", "Segoe UI", system-ui, sans-serif`; taban 13px, başlıklar 14–20px (web'deki 28–32px başlıkları kaldır).
- Köşe yarıçapı: 4–6px (şu anki 12px+ yuvarlaklığı azalt). Gölgeler çok hafif; ayrımı 1px `border` ile yap.
- Spacing ölçeği 4px tabanlı; sayfa padding'i 16–24px (şu an çok geniş).
- Renk: tek accent (mevcut lacivert), nötr gri yüzeyler (`--surface-1/2/3`), semantik renkler. **Açık/Koyu/Sistem teması** (`nativeTheme.shouldUseDarkColors` + `prefers-color-scheme`), Ayarlar'dan seçilebilir.
- Buton boyutları: yükseklik 28–32px. Birincil / ikincil / alt-bar (subtle) / ikon-buton varyantları.
- İkonlar: tek set (Fluent UI System Icons veya Lucide), 16–20px, 1.5px stroke.
- `user-select: none` UI üzerinde (yalnız PDF metni ve inputlarda seçilebilir), `cursor: default` (pointer yalnızca bağlantılarda), metin seçiminde web hissi veren mavi vurguyu azalt.
- Focus ring: erişilebilir, 2px accent outline; yalnızca `:focus-visible`.
- Scrollbar: ince (8–10px), overlay tarzı, tema renkli (`::-webkit-scrollbar` özelleştir).

### 5. Ana Sayfa
- "Son okunanlar" + "PDF kitaplığım" birleştir; **liste/ızgara görünüm geçişi** (grid'de küçük resim kartları 160px, liste'de kompakt satır 48px).
- Sürükle-bırak ile PDF ekleme (tüm pencere drop zone, belirgin overlay).
- Satır hover'da aksiyon butonları çıksın (şimdiki sürekli görünen "Aç/Sil" yerine); sil için onay yerine "Geri al" toast'ı.
- Arama kutusu üstte toolbar'da, `Ctrl+K` ile odaklansın. Sıralama (ad, son açılış, boyut).
- Boş durum (empty state) tasarımı: ikon + kısa metin + "PDF ekle" butonu.
- "Hızlı işlemler" büyük kartlarını kaldır; yerine ince bir komut çubuğu veya toolbar butonları.

### 6. PDF Oku (Okuyucu)
- Toolbar yüksekliği 40px, gruplar dikey ayırıcılarla: [Yazdır] | [Ara] | [‹ Sayfa ›] | [− Zoom +] | [Sığdır] | [Döndür] | [Görünüm] | [Yer imi].
- Sol kenarda daraltılabilir **küçük resim / içindekiler / yer imleri paneli** (240px, resize edilebilir).
- PDF arka planı nötr koyu gri (`#e6e6e6` / koyu temada `#1f1f1f`), sayfa etrafında hafif gölge, sayfalar arası 12px boşluk.
- Sayfa numarası inputu mevcut; sağda zoom % açılır menüsü (50/75/100/125/150/200, Sığdır genişlik/sayfa).
- Alt durum çubuğu: "Sayfa 10 / 73 · %120" + son kaydedilen okuma konumu göstergesi.
- Kaldığın yerden devam: belge açılınca sessizce konuma git, küçük bir toast ("10. sayfadan devam edildi").

### 7. PDF Düzenle & PDF Araçları
- Kart ızgarası yerine **sol araç listesi + sağ çalışma alanı** (master-detail) düzeni: Görsellerden PDF, Boyut azalt, Sayfayı görsele dönüştür, Boş PDF, Birleştir, Böl, Döndür, Sırala.
- Seçili araç için sağda form/önizleme paneli; işlem adımları numaralı ve kompakt.
- Devre dışı butonlar (ör. "PDF oluştur ve indir") neden pasif olduğunu tooltip ile söylesin.
- Uzun işlemler için ilerleme çubuğu + iptal; sonuçta "Klasörde göster" aksiyonu.
- Düzenle ekranında sayfa küçük resimleri sürükle-bırak ile sıralansın, çoklu seçim (Ctrl/Shift), Delete tuşu ile silme, seçili sayfa toolbar'ı.

### 8. Ayarlar
- Windows 11 Ayarlar stili: sol kategori listesi (Genel, Görünüm, Okuyucu, Dosyalar, Hakkında), sağda satır tabanlı ayarlar (başlık + açıklama + sağda toggle/dropdown).

### 9. Durum Çubuğu
- 24px yükseklik, 12px font: sol = durum ("Hazır", işlem mesajı), orta = belge bilgisi, sağ = "Yerel çalışma alanı" + sayfa/zoom. İşlem sırasında ince ilerleme göstergesi.

### 10. Mikro Etkileşimler ve Performans
- Geçişler 120–180ms, `ease-out`; `prefers-reduced-motion` desteği. Sayfa geçişlerinde sert animasyon yok.
- Hover/active/disabled durumları tüm kontrollerde tutarlı.
- Pencere açılışında beyaz flaş olmasın: `show: false` + `ready-to-show`, `backgroundColor` tema ile aynı.
- Uzun listelerde sanal kaydırma (virtualization), PDF sayfalarında lazy render (yalnızca görünür sayfalar), küçük resimler önbelleğe alınsın.
- Yüksek DPI ekranlarda keskin ikon/render (SVG, `devicePixelRatio`).

## Teknik kısıtlar
- Mevcut yığını (React/Vite vb. neyse) koru; yeni ağır UI kütüphanesi ekleme. Tailwind veya CSS Modules + CSS değişkenleri tercih edilir.
- Renk, boşluk, yarıçap vb. tüm değerler `tokens.css` içinde merkezi olsun; bileşenler sabit değer kullanmasın.
- IPC ve dosya işlemi mantığına dokunma; yalnızca renderer katmanı ve pencere ayarları.
- Erişilebilirlik: klavye ile tam gezinme, ARIA rolleri, yeterli kontrast (WCAG AA).

## Teslim
1. Önce kısa bir tasarım planı (layout şeması, token listesi) sun.
2. Ardından değişiklikleri adım adım uygula: (a) pencere/title bar, (b) tokens + tema, (c) sol rail + layout, (d) Ana Sayfa, (e) Okuyucu, (f) Araçlar/Düzenle, (g) Ayarlar + durum çubuğu.
3. Her adım sonunda neyin değiştiğini ve nasıl test edileceğini yaz.