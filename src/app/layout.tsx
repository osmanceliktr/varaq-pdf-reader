import type { Metadata } from 'next';
import './tokens.css';
import './globals.css';
export const metadata: Metadata = { title: 'Varaq PDF', description: 'Cihazınızda çalışan PDF kitaplığı' };
// Runs before first paint so the saved theme is applied without a flash. The key matches PREFERENCES_KEY in src/lib/preferences.ts.
const themeScript = `try{var p=JSON.parse(localStorage.getItem('pdf-studio-preferences')||'{}');document.documentElement.dataset.theme=p.theme==='light'||p.theme==='dark'?p.theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){}`;
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="tr" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{__html:themeScript}} />{children}<script dangerouslySetInnerHTML={{__html:`if('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));`}} /></body></html>; }
