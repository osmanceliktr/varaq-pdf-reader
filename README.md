# Varaq PDF

[Türkçe](#varaq-pdf) · [English](#english)

**PDF kitaplığınız, kaldığınız sayfa ve düzenleme araçlarınız tek bir masaüstü uygulamasında.**

Varaq PDF, PDF belgelerini okumak, düzenlemek ve kişisel bir kitaplıkta tutmak için geliştirilen Türkçe arayüzlü bir uygulamadır. Windows masaüstü sürümü Electron ile çalışır; arayüz geliştirme sırasında tarayıcıda da kullanılabilir. PDF işlemleri cihaz üzerinde yapılır ve belgeler işlenmek üzere bir sunucuya yüklenmez.

## Özellikler

- **Kişisel kitaplık:** PDF ekleme, sürükleyip bırakma, dosya adına göre arama, sıralama, liste ve ızgara görünümü.
- **Favoriler:** Sık kullandığınız belgeleri yıldızlayın; favorileriniz kitaplığın üstünde kalsın.
- **PDF okuma:** Tek sayfa ve sürekli kaydırma, yakınlaştırma, tam ekran, belge içinde arama ve yer imleri.
- **Kaldığınız yerden devam:** Sayfa, yakınlaştırma ve okuma konumu otomatik kaydedilir.
- **PDF düzenleme:** Belgeleri birleştirme, sayfa ekleme, çıkarma, döndürme, yeniden sıralama ve seçili sayfaları dışa aktarma.
- **Ek araçlar:** JPG/PNG görsellerden PDF oluşturma, PDF sayfalarını görsele dönüştürme ve PDF dosyasını yeniden kaydederek boyutunu azaltmayı deneme.
- **Masaüstü deneyimi:** Açık/koyu/sistem teması, klavye kısayolları, dosya kaydetme ve yazdırma.
- **Güvenli kaldırma akışı:** Kitaplıktan kaldırmadan önce onay penceresi ve ardından geri alma seçeneği.

## Windows'ta kurulum

Hazır kurulum paketi yayımlandığında [Releases](https://github.com/osmanceliktr/varaq-pdf-reader/releases) sayfasından indirilebilir. Henüz bir sürüm paketi yoksa aşağıdaki adımlarla uygulamayı kaynak koddan çalıştırabilirsiniz.

## Kaynak koddan çalıştırma

Geliştirme için **Node.js 26**, npm ve Git kullanmanız önerilir. Windows kurulum paketi üretmek için Windows ortamı kullanın.

```bash
git clone https://github.com/osmanceliktr/varaq-pdf-reader.git
cd varaq-pdf-reader
npm ci
```

### Masaüstü uygulaması

```bash
npm run desktop:dev
```

Bu komut önce arayüzün üretim derlemesini oluşturur, ardından Electron uygulamasını açar. Kod değişikliklerini görmek için komutu yeniden çalıştırın.

### Tarayıcıda geliştirme

```bash
npm run dev
```

Terminalde gösterilen yerel adresi açın; varsayılan adres `http://localhost:3000` olur. Masaüstüne özel dosya açma ve kaydetme entegrasyonlarını doğrulamak için Electron sürümünü kullanın.

### Windows kurulum paketi oluşturma

```bash
npm run desktop:package
```

Komut, uygulamayı derler ve electron-builder ile NSIS kurulum paketini `release/` klasörüne üretir. Mevcut paketleme yapılandırması Windows içindir.

## Kullanım

1. **PDF ekle** düğmesiyle bir belge seçin veya PDF dosyalarını uygulama penceresine sürükleyin.
2. Kitaplıkta dosya adına ya da önizleme görseline tek tıklayarak belgeyi açın.
3. Yıldız düğmesiyle veya sağ tık menüsünden belgeyi favorilere ekleyin.
4. **PDF Düzenle** bölümünden sayfaları düzenleyin; **PDF araçları** bölümünden dönüştürme araçlarına erişin.
5. Tema, kitaplık görünümü, veri yönetimi ve uygulama bilgileri için **Ayarlar** bölümünü açın.

### Sık kullanılan kısayollar

| İşlem | Kısayol |
| --- | --- |
| PDF aç | `Ctrl+O` |
| Kitaplıkta ara | `Ctrl+K` |
| Ayarlar | `Ctrl+,` |
| Belgede ara | `Ctrl+F` |
| Yer imi ekle / kaldır | `Ctrl+D` |
| Yazdır | `Ctrl+P` |
| Tam ekran | `F11` |

Kısayolların tamamı uygulamadaki **Ayarlar → Klavye kısayolları** bölümündedir.

## Veri ve gizlilik

Belgeler, favoriler, yer imleri ve okuma bilgileri yerel IndexedDB depolamasında tutulur. Arayüz tercihleri de cihazda saklanır. Hesap veya API anahtarı gerekmez; temel kullanım için ortam değişkeni tanımlamanız gerekmez.

Kitaplıktan kaldırma işlemi, bilgisayarınızdaki orijinal PDF dosyasını silmez. Düzenleme sonucunu ayrıca kaydetmeniz gerekir. Tarayıcı/site verilerinin veya masaüstü uygulamasının kullanıcı verilerinin temizlenmesi yerel kitaplığı silebilir; orijinal belgelerinizi ayrıca saklayın. Tarayıcı ve masaüstü kitaplıkları otomatik eşitlenmez.

İsim değişikliği öncesindeki verilerle uyumluluk için bazı dahili depolama anahtarları ve uygulama kimlikleri eski `pdf-studio` adını kullanmayı sürdürür.

## Sınırlar

- Parola korumalı veya bozuk PDF dosyaları açılamayabilir.
- Boyut azaltma aracı dosyayı yeniden kaydeder; her PDF'nin küçülmesini garanti etmez ve görsellerin çözünürlüğünü düşürmez.
- PDF düzenleme veya yeniden kaydetme, gelişmiş belge özelliklerini değiştirebilir ve dijital imzaları geçersiz kılabilir.

## Geliştiriciler için

### Teknolojiler

Electron, Next.js, React, TypeScript, PDF.js, pdf-lib ve IndexedDB (`idb`).

### Proje yapısı

```text
src/app/          Uygulama kabuğu, stiller ve tasarım değişkenleri
src/components/   Kitaplık, okuyucu, düzenleyici ve ayarlar arayüzleri
src/lib/          Yerel depolama, PDF işlemleri ve yardımcı işlevler
desktop/          Electron ana süreç ve preload köprüsü
public/           PDF.js worker ve diğer statik dosyalar
assets/           Masaüstü uygulama simgeleri
tests/            Node.js testleri
```

### Kontroller

```bash
npm run typecheck
npm test
npm run build
```

Testler Node.js test çalıştırıcısını kullanır. `npm run build`, `out/` altında statik arayüz çıktısı oluşturur. `npm run start`, Next.js sunucusunu başlatır; statik dışa aktarım yapılandırmasında uygulamayı çalıştırmak için `npm run desktop:dev` veya geliştirme için `npm run dev` kullanın.

### Katkıda bulunma

Hata bildirimleri ve özellik önerileri için [Issues](https://github.com/osmanceliktr/varaq-pdf-reader/issues) bölümünü kullanabilirsiniz. Hata bildirimine yeniden üretme adımlarını, işletim sistemini ve uygulama sürümünü ekleyin. Örnek PDF gerekiyorsa kişisel veya gizli veri içermeyen bir dosya paylaşın.

Pull request'lerde değişikliğin amacını ve çalıştırılan kontrolleri belirtin. Görsel değişikliklerde ekran görüntüsü ekleyin. Depodaki [AGENTS.md](AGENTS.md) geliştirme kurallarını da inceleyin.

## Geliştirici ve geliştirme yaklaşımı

**Osman ÇELİK** · [osmancelik.tr](https://osmancelik.tr)

Varaq PDF, Osman ÇELİK tarafından yapay zekâ (AI) araçlarının desteğiyle geliştirilmiştir. Geliştirme sürecinde ihtiyaçların tanımlanması, arayüz tasarımı, kod üretimi, yinelemeli iyileştirme ve test adımlarını içeren AI destekli bir yöntem kullanılmıştır.

## Lisans

Varaq PDF, [MIT Lisansı](LICENSE) ile açık kaynak olarak sunulmaktadır. Telif hakkı ve lisans bildirimi korunarak kişisel veya ticari amaçla kullanılabilir, değiştirilebilir ve dağıtılabilir. Üçüncü taraf bağımlılıklar kendi lisanslarına tabidir.

---

## English

**Your PDF library, reading progress, and editing tools in one desktop app.**

Varaq PDF is an application for reading, editing, and organizing PDF documents in a personal library. The interface is currently in Turkish. The Windows desktop version runs on Electron; the interface can also run in a browser during development. PDFs are processed on your device without being uploaded to a server for processing.

### Features

- **Personal library:** Add PDFs, drag and drop files, search by file name, sort documents, and switch between list and grid views.
- **Favorites:** Star frequently used documents to keep them at the top of your library.
- **PDF reader:** Single-page and continuous scrolling modes, zoom, full screen, document search, and bookmarks.
- **Resume reading:** Page, zoom level, and reading position are saved automatically.
- **PDF editor:** Merge documents; insert, remove, rotate, reorder, and export selected pages.
- **Additional tools:** Create PDFs from JPG/PNG images, export PDF pages as images, and attempt to reduce PDF size by rewriting the file.
- **Desktop controls:** Light, dark, and system themes, keyboard shortcuts, file saving, and printing.
- **Removal confirmation:** Confirm before removing a document from the library, with an undo option afterward.

### Windows installation

When an installer is published, you can download it from [Releases](https://github.com/osmanceliktr/varaq-pdf-reader/releases). If no release package is available yet, run the app from source using the instructions below.

### Run from source

**Node.js 26**, npm, and Git are recommended for development. Use Windows to build the Windows installer.

```bash
git clone https://github.com/osmanceliktr/varaq-pdf-reader.git
cd varaq-pdf-reader
npm ci
```

#### Desktop app

```bash
npm run desktop:dev
```

This builds the production interface and then launches Electron. Run the command again to see code changes.

#### Browser development

```bash
npm run dev
```

Open the local URL printed in the terminal, usually `http://localhost:3000`. Use the Electron version to verify desktop-specific file opening and saving integrations.

#### Build the Windows installer

```bash
npm run desktop:package
```

This builds the app and uses electron-builder to generate an NSIS installer in `release/`. The current packaging configuration targets Windows.

### Usage

1. Select a document with **PDF ekle** (Add PDF), or drag PDF files into the app window.
2. Click a file name or its preview once to open it.
3. Use the star button or context menu to add a document to favorites.
4. Open **PDF Düzenle** (Edit PDF) to edit pages, or **PDF araçları** (PDF tools) for conversion tools.
5. Open **Ayarlar** (Settings) for themes, library views, data management, and app information.

#### Common keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Open PDF | `Ctrl+O` |
| Search library | `Ctrl+K` |
| Settings | `Ctrl+,` |
| Search document | `Ctrl+F` |
| Add / remove bookmark | `Ctrl+D` |
| Print | `Ctrl+P` |
| Full screen | `F11` |

The full shortcut list is available under **Ayarlar → Klavye kısayolları** (Settings → Keyboard shortcuts).

### Data and privacy

Documents, favorites, bookmarks, and reading progress are stored locally in IndexedDB. Interface preferences are also saved on the device. No account or API key is required, and basic usage does not require environment variables.

Removing a document from the library does not delete the original PDF on your computer. Save edited results separately. Clearing browser/site data or the desktop app's user data can delete the local library, so keep separate copies of your original documents. Browser and desktop libraries do not sync automatically.

Some internal storage keys and application identifiers retain the previous `pdf-studio` name to preserve compatibility with existing data.

### Limitations

- Password-protected or corrupted PDFs may not open.
- The size reduction tool rewrites the PDF without lowering image resolution; it cannot guarantee a smaller file.
- Editing or rewriting PDFs may change advanced document features and invalidate digital signatures.

### Development

#### Technologies

Electron, Next.js, React, TypeScript, PDF.js, pdf-lib, and IndexedDB (`idb`).

#### Project structure

```text
src/app/          Application shell, styles, and design tokens
src/components/   Library, reader, editor, and settings interfaces
src/lib/          Local storage, PDF operations, and utilities
desktop/          Electron main process and preload bridge
public/           PDF.js worker and other static files
assets/           Desktop app icons
tests/            Node.js tests
```

#### Checks

```bash
npm run typecheck
npm test
npm run build
```

Tests use the Node.js test runner. `npm run build` generates the static interface in `out/`. The `npm run start` script invokes the Next.js server; with this project's static export configuration, use `npm run desktop:dev` to run the desktop app or `npm run dev` for development.

#### Contributing

Use [Issues](https://github.com/osmanceliktr/varaq-pdf-reader/issues) for bug reports and feature requests. Include reproduction steps, your operating system, and the app version. If a sample PDF is needed, share one without personal or confidential information.

In pull requests, describe the purpose of the change and the checks you ran. Include screenshots for visual changes. Review the repository guidelines in [AGENTS.md](AGENTS.md).

### Developer and development approach

**Osman ÇELİK** · [osmancelik.tr](https://osmancelik.tr)

Varaq PDF was developed by Osman ÇELİK with the support of artificial intelligence (AI) tools. The development process followed an AI-assisted approach covering requirements definition, interface design, code generation, iterative improvements, and testing.

### License

Varaq PDF is open source under the [MIT License](LICENSE). It may be used, modified, and distributed for personal or commercial purposes, provided the copyright and license notices are preserved. Third-party dependencies remain subject to their own licenses.
