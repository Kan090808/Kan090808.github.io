import { bindTabList, mountApp } from './app';
import { loadSite } from './lib/content';
import './styles.css';

const panelEl = document.getElementById('panel');
if (!panelEl) throw new Error('missing panel');
const panel: HTMLElement = panelEl;

bindTabList();
mountApp(panel, loadSite(), (state, refresh) => {
  if (import.meta.env.DEV) {
    void import('./editor').then((mod) => mod.enhance(state, { refresh }));
  }
});
