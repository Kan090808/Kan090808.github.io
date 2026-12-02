/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { mountApp, renderApp, type AppState } from '../src/app';
import type { SiteContent } from '../src/lib/content';

const content: SiteContent = {
  profile: {
    translations: {
      en: { name: 'Jayden', tagline: 'iOS Engineer', bio: '## Experience\n\nEnglish experience.' },
      'zh-Hant': { name: '簡靖騰', tagline: 'iOS 工程師', bio: '## 工作經歷\n\n繁體中文經歷。' }
    },
    avatar: '',
    links: [{ label: 'GitHub', url: 'https://github.com/Kan090808' }]
  },
  recommendations: { categories: [], items: [] },
  works: { items: [] },
  posts: [],
  warnings: []
};

function mount(): HTMLElement {
  document.body.innerHTML = `
    <button type="button" id="language-toggle" lang="zh-Hant">繁體中文</button>
    <nav class="tabs" aria-label="Main navigation">
      <button type="button" role="tab" id="tab-profile" data-tab="profile"></button>
      <button type="button" role="tab" id="tab-recs" data-tab="recs"></button>
    </nav>
    <main id="panel"></main>
  `;
  return document.getElementById('panel')!;
}

describe('localized pages', () => {
  beforeEach(() => localStorage.clear());

  it('renders only the selected profile translation and updates navigation and document language', () => {
    const panel = mount();
    const state: AppState = { content, locale: 'en', route: { name: 'profile' }, recFilter: 'all' };
    const handlers = { onRecFilter: () => undefined };
    renderApp(panel, state, handlers);
    expect(panel.querySelector('h1')?.textContent).toBe('Jayden');
    expect(panel.textContent).toContain('English experience.');
    expect(panel.textContent).not.toContain('繁體中文經歷');
    expect(document.getElementById('tab-profile')?.textContent).toBe('Profile');
    expect(document.documentElement.lang).toBe('en');

    state.locale = 'zh-Hant';
    renderApp(panel, state, handlers);
    expect(panel.querySelector('h1')?.textContent).toBe('簡靖騰');
    expect(panel.textContent).toContain('繁體中文經歷。');
    expect(panel.textContent).not.toContain('English experience.');
    expect(document.getElementById('tab-profile')?.textContent).toBe('個人資料');
    expect(document.documentElement.lang).toBe('zh-Hant');
    expect(panel.querySelector('a')?.href).toBe('https://github.com/Kan090808');
  });

  it('starts in English, switches with one button, and remembers the choice without changing the route', () => {
    location.hash = '#/recs';
    let panel = mount();
    let unmount = mountApp(panel, content);
    expect(document.documentElement.lang).toBe('en');
    expect(document.getElementById('tab-recs')?.getAttribute('aria-selected')).toBe('true');

    const toggle = document.getElementById('language-toggle') as HTMLButtonElement;
    expect(toggle.textContent).toBe('繁體中文');
    toggle.click();
    expect(document.documentElement.lang).toBe('zh-Hant');
    expect(location.hash).toBe('#/recs');
    expect(document.getElementById('tab-recs')?.getAttribute('aria-selected')).toBe('true');
    expect(toggle.textContent).toBe('English');
    expect(toggle.lang).toBe('en');
    unmount();

    panel = mount();
    unmount = mountApp(panel, content);
    expect(document.documentElement.lang).toBe('zh-Hant');
    const nextToggle = document.getElementById('language-toggle') as HTMLButtonElement;
    expect(nextToggle.textContent).toBe('English');
    nextToggle.click();
    unmount();

    panel = mount();
    unmount = mountApp(panel, content);
    expect(document.documentElement.lang).toBe('en');
    expect(document.getElementById('language-toggle')?.textContent).toBe('繁體中文');
    unmount();
  });

  it('translates recommendation controls without changing the active category or its items', () => {
    const localizedContent: SiteContent = {
      ...content,
      recommendations: {
        categories: [
          { id: 'tools', label: { en: 'Developer tools', 'zh-Hant': '開發工具' } },
          { id: 'shows', label: { en: 'Shows', 'zh-Hant': '節目' } }
        ],
        items: [
          { id: 'compiler', categoryId: 'tools', title: 'Compiler', summary: '', url: '', image: '', tags: [] },
          { id: 'series', categoryId: 'shows', title: 'Series', summary: '', url: '', image: '', tags: [] }
        ]
      }
    };
    location.hash = '#/recs';
    const panel = mount();
    const unmount = mountApp(panel, localizedContent);
    const category = panel.querySelector<HTMLButtonElement>('[data-id="tools"]')!;
    expect(category.textContent).toBe('Developer tools');
    category.click();
    expect(panel.querySelector('[data-rec-id="compiler"]')).not.toBeNull();
    expect(panel.querySelector('[data-rec-id="series"]')).toBeNull();

    document.querySelector<HTMLButtonElement>('#language-toggle')!.click();
    expect(panel.querySelector('[data-id="tools"]')?.textContent).toBe('開發工具');
    expect(panel.querySelector('[data-id="tools"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(panel.querySelector('[data-rec-id="compiler"]')).not.toBeNull();
    expect(panel.querySelector('[data-rec-id="series"]')).toBeNull();
    unmount();
  });
});
