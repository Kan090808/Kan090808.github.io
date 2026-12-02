/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '../src/app';
import type { SiteContent } from '../src/lib/content';

const content: SiteContent = {
  profile: null,
  works: {
    items: [{ id: 'repo', title: 'Repository', summary: 'Source code', url: 'https://github.com/example/repo' }]
  },
  recommendations: {
    categories: [{ id: 'shows', label: { en: 'Shows', 'zh-Hant': '節目' } }],
    items: [{ id: 'show', categoryId: 'shows', title: 'A series', summary: 'A recommendation without a URL', url: '', image: '', tags: [] }]
  },
  posts: [],
  warnings: []
};

const handlers = { onRecFilter: () => undefined };

describe('renderApp', () => {
  let panel: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '<main id="panel"></main>';
    panel = document.getElementById('panel')!;
  });

  it('renders works with a safe external GitHub link', () => {
    renderApp(panel, { content, locale: 'en', route: { name: 'works' }, recFilter: 'all' }, handlers);
    const link = panel.querySelector('a[href="https://github.com/example/repo"]');
    expect(link?.textContent).toBe('Repository');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')?.split(' ')).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
  });

  it('renders a url-less recommendation without creating a broken link', () => {
    renderApp(panel, { content, locale: 'en', route: { name: 'recs' }, recFilter: 'all' }, handlers);
    const card = panel.querySelector('[data-rec-id="show"]');
    expect(card?.querySelector('h2')?.textContent).toBe('A series');
    expect(card?.querySelector('a')).toBeNull();
  });

  it('offers a path back to the post list for an unavailable slug', () => {
    renderApp(panel, { content, locale: 'en', route: { name: 'posts', slug: 'missing' }, recFilter: 'all' }, handlers);
    expect(panel.querySelector('a')?.getAttribute('href')).toBe('#/posts');
    expect(panel.querySelector('[data-view="post"]')).toBeNull();
  });
});
