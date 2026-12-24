import { createRoot } from 'react-dom/client';
import { pickLanguage } from './i18n/languages';
import { language, loadWording, wording } from './i18n/wording';
import './styles.css';

async function start() {
  const rootEl = document.getElementById('root');
  if (!rootEl) throw new Error('#root element missing');
  const root = createRoot(rootEl);
  const wanted = pickLanguage();
  try {
    await loadWording(wanted);
  } catch (error) {
    if (wanted === 'en') throw error;
    console.error(`No wording for ${wanted}:`, error);
    await loadWording('en');
  }
  document.documentElement.lang = language();
  document.title = wording().site.title;
  const { Root } = await import('./app/root');
  root.render(<Root />);
}

void start();
