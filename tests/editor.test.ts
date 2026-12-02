/**
 * @vitest-environment happy-dom
 */
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer, type ViteDevServer } from 'vite';
import { renderApp, type AppState } from '../src/app';
import { enhance, resetEditorState } from '../src/editor';
import { localCmsPlugin } from '../src/cms/plugin';
import { normalizeProfile, type Profile } from '../src/lib/schema';

const profile: Profile = {
  translations: {
    en: { name: 'Jayden', tagline: 'Engineer', bio: 'Original English biography.' },
    'zh-Hant': { name: '簡靖騰', tagline: '工程師', bio: '原本的中文簡介。' }
  },
  avatar: '',
  links: [{ label: 'Email', url: 'mailto:author@example.com' }]
};

describe('localized profile editing through the local CMS', () => {
  let root: string;
  let server: ViteDevServer;
  let origin: string;
  const networkFetch = globalThis.fetch;

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'portfolio-editor-'));
    await mkdir(path.join(root, 'content'));
    await writeFile(path.join(root, 'content/profile.json'), JSON.stringify(profile));
    server = await createServer({
      configFile: false,
      root,
      plugins: [localCmsPlugin()],
      server: { host: '127.0.0.1', port: 0, watch: null }
    });
    await server.listen();
    const address = server.httpServer!.address() as AddressInfo;
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterEach(() => {
    resetEditorState();
    vi.unstubAllGlobals();
  });

  afterAll(async () => {
    await server?.close();
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('saves and reloads each language without overwriting the other translation or shared links', async () => {
    vi.stubGlobal('fetch', (input: string, init?: RequestInit) => networkFetch(new URL(input, origin), init));
    document.body.innerHTML = '<main id="panel"></main>';
    const panel = document.getElementById('panel')!;
    const state: AppState = {
      locale: 'en',
      route: { name: 'profile' },
      recFilter: 'all',
      content: {
        profile: structuredClone(profile),
        recommendations: { categories: [], items: [] },
        works: { items: [] }, posts: [], warnings: []
      }
    };
    function paint(): void {
      renderApp(panel, state, { onRecFilter: () => undefined });
      enhance(state, { refresh: paint });
    }
    async function reload(): Promise<void> {
      const response = await networkFetch(`${origin}/content/profile.json`);
      expect(response.status).toBe(200);
      state.content.profile = normalizeProfile(await response.json());
      paint();
    }
    paint();
    document.querySelector<HTMLButtonElement>('.edit-fab')!.click();
    let source = document.querySelector<HTMLTextAreaElement>('.inline-source')!;
    source.value = 'Updated English biography.';
    source.dispatchEvent(new Event('blur'));
    await vi.waitFor(async () => {
      await reload();
      expect(document.querySelector<HTMLTextAreaElement>('.inline-source')!.value).toBe('Updated English biography.');
    });

    state.locale = 'zh-Hant';
    paint();
    expect(panel.querySelector('h1')?.textContent).toBe('簡靖騰');
    source = document.querySelector<HTMLTextAreaElement>('.inline-source')!;
    expect(source.value).toBe('原本的中文簡介。');
    source.value = '更新後的中文簡介。';
    source.dispatchEvent(new Event('blur'));
    await vi.waitFor(async () => {
      await reload();
      expect(document.querySelector<HTMLTextAreaElement>('.inline-source')!.value).toBe('更新後的中文簡介。');
    });

    state.locale = 'en';
    paint();
    expect(document.querySelector<HTMLTextAreaElement>('.inline-source')!.value).toBe('Updated English biography.');
    document.querySelector<HTMLButtonElement>('.edit-fab')!.click();
    expect(panel.querySelector('a[href="mailto:author@example.com"]')?.textContent).toBe('Email');
  });
});
