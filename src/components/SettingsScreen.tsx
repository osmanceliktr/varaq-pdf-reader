'use client';
import {useEffect, useState, type KeyboardEvent, type ReactNode} from 'react';
import {BookOpen, HardDrive, Info, Keyboard, Palette} from 'lucide-react';
import packageInfo from '../../package.json';
import {readableFileSize} from '../lib/library';
import type {LibraryView, Preferences, ThemeChoice} from '../lib/preferences';

export type SettingsCategory = 'appearance' | 'reader' | 'files' | 'shortcuts' | 'about';
type Props = {
  category: SettingsCategory;
  onCategoryChange: (category: SettingsCategory) => void;
  preferences: Preferences;
  onPreferencesChange: (patch: Partial<Preferences>) => void;
  documentCount: number;
  onClearHistory: () => void;
  onClearLibrary: () => void;
};

const categories = [
  {id: 'appearance', label: 'Görünüm', icon: Palette},
  {id: 'reader', label: 'Okuyucu', icon: BookOpen},
  {id: 'files', label: 'Dosyalar', icon: HardDrive},
  {id: 'shortcuts', label: 'Klavye kısayolları', icon: Keyboard},
  {id: 'about', label: 'Hakkında', icon: Info},
] as const;

const shortcuts: [string, string][] = [
  ['PDF aç', 'Ctrl+O'],
  ['Kitaplıkta ara', 'Ctrl+K'],
  ['Ayarlar', 'Ctrl+,'],
  ['Yazdır', 'Ctrl+P'],
  ['Belgede ara', 'Ctrl+F'],
  ['Yer imleri panelini aç veya kapat', 'Ctrl+B'],
  ['Yer imi ekle veya kaldır', 'Ctrl+D'],
  ['Yakınlaştır / uzaklaştır', 'Ctrl++ / Ctrl+−'],
  ['Gerçek boyut', 'Ctrl+0'],
  ['Tam ekran', 'F11'],
  ['Önceki / sonraki sayfa', '← / →'],
  ['İlk / son sayfa', 'Home / End'],
  ['Düzenleyicide tüm sayfaları seç', 'Ctrl+A'],
  ['Düzenleyicide aralık seç', 'Shift+tıklama'],
  ['Seçili sayfaları sil', 'Delete'],
];

function Row({title, description, children}: {title: string; description?: string; children?: ReactNode}) {
  return <div className="settingRow"><div className="settingText"><strong>{title}</strong>{description && <span>{description}</span>}</div>{children && <div className="settingControl">{children}</div>}</div>;
}

/** Windows 11 Settings layout: categories on the left, one setting per row on the right. */
export default function SettingsScreen({category, onCategoryChange, preferences, onPreferencesChange, documentCount, onClearHistory, onClearLibrary}: Props) {
  const [usage, setUsage] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    void navigator.storage?.estimate?.().then(estimate => {if (!cancelled && estimate.usage !== undefined) setUsage(estimate.usage)}).catch(() => {});
    return () => {cancelled = true};
  }, [documentCount]);
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const next = categories[(index + (event.key === 'ArrowDown' ? 1 : -1) + categories.length) % categories.length];
    onCategoryChange(next.id);
    document.getElementById(`settings-tab-${next.id}`)?.focus();
  };
  const title = categories.find(item => item.id === category)?.label;

  return <section className="screen masterDetail">
    <aside className="masterPane" aria-label="Ayar kategorileri">
      <h1 className="paneTitle">Ayarlar</h1>
      <div className="masterList" role="tablist" aria-orientation="vertical" aria-label="Ayar kategorileri">
        {categories.map((item, index) => <button key={item.id} type="button" id={`settings-tab-${item.id}`} className="masterItem" role="tab" aria-selected={category === item.id} aria-controls="settings-panel" tabIndex={category === item.id ? 0 : -1} onClick={() => onCategoryChange(item.id)} onKeyDown={event => onTabKey(event, index)}><item.icon size={16}/><span>{item.label}</span></button>)}
      </div>
    </aside>
    <div className="detailPane">
      <section id="settings-panel" className="detailPanel" role="tabpanel" aria-labelledby={`settings-tab-${category}`}>
        <h2>{title}</h2>
        {category === 'appearance' && <div className="settingGroup">
          <Row title="Tema" description="Sistem seçeneği Windows renk modunu izler.">
            <select aria-label="Tema" value={preferences.theme} onChange={event => onPreferencesChange({theme: event.target.value as ThemeChoice})}>
              <option value="system">Sistem</option><option value="light">Açık</option><option value="dark">Koyu</option>
            </select>
          </Row>
          <Row title="Gezinti çubuğu etiketleri" description="Sol çubukta simgelerin yanında adlarını gösterir.">
            <button type="button" className="switch" role="switch" aria-checked={preferences.railExpanded} aria-label="Gezinti çubuğu etiketleri" onClick={() => onPreferencesChange({railExpanded: !preferences.railExpanded})}/>
          </Row>
          <Row title="Kitaplık görünümü" description="Ana Sayfa’da belgelerin nasıl listeleneceğini belirler.">
            <select aria-label="Kitaplık görünümü" value={preferences.libraryView} onChange={event => onPreferencesChange({libraryView: event.target.value as LibraryView})}>
              <option value="list">Liste</option><option value="grid">Izgara</option>
            </select>
          </Row>
        </div>}
        {category === 'reader' && <div className="settingGroup">
          <Row title="Kaldığınız yerden devam" description="Her belgenin sayfası, yakınlaştırması ve görünümü otomatik kaydedilir."/>
          <Row title="Okuma geçmişi" description="Okuma konumlarını sıfırlar. Belgeler ve yer imleri korunur.">
            <button type="button" className="btn" onClick={onClearHistory}>Okuma gecmisini temizle</button>
          </Row>
        </div>}
        {category === 'files' && <div className="settingGroup">
          <Row title="Yerel veriler" description="Belgeleriniz bu tarayıcının yerel depolama alanında saklanır. Tarayıcı verilerinin temizlenmesi belgelerinizi silebilir.">
            <span className="settingValue">{documentCount} belge{usage !== null && ` · ${readableFileSize(usage)}`}</span>
          </Row>
          <Row title="Kitaplığı temizle" description="Tüm belgeleri ve okuma geçmişini bu cihazdan siler.">
            <button type="button" className="btn danger" disabled={documentCount === 0} title={documentCount === 0 ? 'Kitaplık zaten boş' : undefined} onClick={onClearLibrary}>Tüm kitaplığı temizle</button>
          </Row>
        </div>}
        {category === 'shortcuts' && <dl className="settingGroup shortcutList">
          {shortcuts.map(([action, keys]) => <div className="settingRow" key={action}><dt>{action}</dt><dd><kbd>{keys}</kbd></dd></div>)}
        </dl>}
        {category === 'about' && <div className="settingGroup">
          <Row title="Varaq PDF" description="PDF belgelerinizi okumak, düzenlemek ve bir arada tutmak için kişisel kitaplığınız."><span className="settingValue">Sürüm {packageInfo.version}</span></Row>
          <Row title="Okuma ve kitaplık" description="Kaldığınız yerden okumaya devam edin; belgelerinizde arama yapın, yer imleri ekleyin ve favorilerinizi kitaplığın üstünde tutun."/>
          <Row title="PDF düzenleme" description="Belgeleri birleştirin; sayfa ekleyin, çıkarın, döndürün ve yeniden sıralayın. Düzenlediğiniz dosyaları dışa aktarın."/>
          <Row title="Geliştirici" description="Osman ÇELİK"><a href="https://osmancelik.tr" target="_blank" rel="noopener noreferrer">osmancelik.tr</a></Row>
          <Row title="Geliştirme yaklaşımı" description="Varaq PDF, Osman ÇELİK tarafından yapay zekâ (AI) araçlarının desteğiyle geliştirilmiştir. Geliştirme sürecinde ihtiyaçların tanımlanması, arayüz tasarımı, kod üretimi, yinelemeli iyileştirme ve test adımlarını içeren AI destekli bir yöntem kullanılmıştır."/>
          <Row title="Gizlilik" description="PDF dosyalarınız yalnızca bu cihazda işlenir ve saklanır; hiçbir yere yüklenmez."/>
        </div>}
      </section>
    </div>
  </section>;
}
