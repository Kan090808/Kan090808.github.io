import { h } from './dom';
import type { SiteContent } from './lib/content';
import { renderMarkdown } from './lib/markdown';
import {
  avatarSrc,
  isGithubUrl,
  isHttpUrl,
  isUsableAvatar,
  publicLinks,
  type RecItem,
  type WorkItem
} from './lib/schema';
import type { Route } from './lib/routes';
import { parseHash, routeToHash } from './lib/routes';
import { messages, type Locale } from './lib/i18n';

export type AppState = {
  content: SiteContent;
  locale: Locale;
  route: Route;
  recFilter: string;
};

export type AppHandlers = {
  onRecFilter: (id: string) => void;
};

const TAB_IDS = ['profile', 'recs'] as const;

export function mountApp(
  panel: HTMLElement,
  content: SiteContent,
  afterRender?: (state: AppState, refresh: () => void) => void
): () => void {
  let locale: Locale = 'en';
  try {
    if (localStorage.getItem('site-language') === 'zh-Hant') locale = 'zh-Hant';
  } catch {
    // Storage may be unavailable; the page still opens in English.
  }
  const state: AppState = {
    content,
    locale,
    route: parseHash(location.hash).route,
    recFilter: content.recommendations.categories[0]?.id ?? 'all'
  };
  const languageToggle = document.getElementById('language-toggle') as HTMLButtonElement | null;
  const profilePdfButton = document.getElementById('profile-pdf-download') as HTMLButtonElement | null;
  const profilePdfStatus = document.getElementById('profile-pdf-status');
  let downloadingPdf = false;
  function paint(): void {
    const parsed = parseHash(location.hash);
    if (parsed.redirected && location.hash !== parsed.canonical) {
      history.replaceState(null, '', parsed.canonical);
    }
    state.route = parsed.route;
    if (state.route.name !== 'recs') {
      state.recFilter = content.recommendations.categories[0]?.id ?? 'all';
    }
    if (languageToggle) {
      languageToggle.textContent = state.locale === 'en' ? '繁體中文' : 'English';
      languageToggle.lang = state.locale === 'en' ? 'zh-Hant' : 'en';
    }
    const text = messages(state.locale);
    if (profilePdfButton) {
      profilePdfButton.hidden = state.route.name !== 'profile' || !state.content.profile;
      profilePdfButton.disabled = downloadingPdf;
      profilePdfButton.textContent = downloadingPdf ? text.preparingPdf : text.downloadProfilePdf;
    }
    renderApp(panel, state, {
      onRecFilter: (id) => {
        state.recFilter = id;
        paint();
      }
    });
    afterRender?.(state, paint);
  }
  function changeLanguage(): void {
    state.locale = state.locale === 'en' ? 'zh-Hant' : 'en';
    try {
      localStorage.setItem('site-language', state.locale);
    } catch {
      // A blocked preference store must not prevent language switching.
    }
    paint();
  }
  async function downloadProfilePdf(): Promise<void> {
    if (downloadingPdf || state.route.name !== 'profile' || !state.content.profile) return;
    downloadingPdf = true;
    if (profilePdfStatus) profilePdfStatus.hidden = true;
    paint();
    try {
      await document.fonts.ready;
      const { default: html2pdf } = await import('html2pdf.js');
      const width = panel.getBoundingClientRect().width;
      const worker = html2pdf();
      const backgroundColor = getComputedStyle(panel).backgroundColor;
      const pdfOptions = {
        filename: `profile-${state.locale}.pdf`,
        margin: 0,
        image: { type: 'jpeg', quality: 0.96 },
        enableLinks: true,
        pagebreak: {
          mode: ['css', 'legacy'],
          avoid: ['h1', 'h2', 'h3', 'p', 'li', '.tagline', '.avatar']
        },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor,
          windowWidth: Math.ceil(width)
        },
        jsPDF: {
          unit: 'pt',
          format: [width * 0.75, width * 0.75 * 297 / 210],
          orientation: 'portrait'
        }
      };
      type Html2PdfOptions = Parameters<typeof worker.set>[0];
      await worker.set(pdfOptions as unknown as Html2PdfOptions).from(panel);
      const canvas = await worker.toCanvas().get('canvas');
      const pagePixelHeight = Math.floor(canvas.width * 297 / 210);
      const fullPageCanvasHeight = Math.ceil(canvas.height / pagePixelHeight) * pagePixelHeight;
      if (fullPageCanvasHeight > canvas.height) {
        const content = document.createElement('canvas');
        content.width = canvas.width;
        content.height = canvas.height;
        content.getContext('2d')?.drawImage(canvas, 0, 0);
        canvas.height = fullPageCanvasHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not prepare PDF page background');
        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(content, 0, 0);
      }
      await worker.toPdf().save();
    } catch {
      if (profilePdfStatus) {
        profilePdfStatus.textContent = messages(state.locale).pdfDownloadError;
        profilePdfStatus.hidden = false;
      }
    } finally {
      downloadingPdf = false;
      paint();
    }
  }
  profilePdfButton?.addEventListener('click', downloadProfilePdf);
  languageToggle?.addEventListener('click', changeLanguage);
  window.addEventListener('hashchange', paint);
  paint();
  return () => {
    profilePdfButton?.removeEventListener('click', downloadProfilePdf);
    languageToggle?.removeEventListener('click', changeLanguage);
    window.removeEventListener('hashchange', paint);
  };
}

export function syncTabs(route: Route): void {
  const selected = route.name;
  const tabs = document.querySelectorAll<HTMLButtonElement>('.tabs [role="tab"]');
  for (const tab of tabs) {
    const name = tab.dataset.tab;
    const isSelected = name === selected;
    tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    tab.tabIndex = isSelected ? 0 : -1;
  }
  const panel = document.getElementById('panel');
  if (panel) panel.setAttribute('aria-labelledby', `tab-${selected}`);
}

export function bindTabList(): void {
  const tablist = document.querySelector<HTMLElement>('.tabs');
  if (!tablist) return;
  tablist.addEventListener('keydown', (event) => {
    const current = document.activeElement;
    if (!(current instanceof HTMLButtonElement) || current.getAttribute('role') !== 'tab') return;
    const index = TAB_IDS.indexOf((current.dataset.tab ?? '') as (typeof TAB_IDS)[number]);
    if (index < 0) return;
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TAB_IDS.length - 1;
    else return;
    event.preventDefault();
    const target = tablist.querySelector<HTMLButtonElement>(`[data-tab="${TAB_IDS[next]}"]`);
    target?.focus();
    target?.click();
  });
  tablist.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-tab]');
    if (!button?.dataset.tab) return;
    const name = button.dataset.tab;
    if (name === 'profile' || name === 'works' || name === 'recs' || name === 'posts') {
      location.hash = routeToHash({ name });
    }
  });
}

export function renderApp(panel: HTMLElement, state: AppState, handlers: AppHandlers): void {
  const text = messages(state.locale);
  document.documentElement.lang = state.locale;
  document.querySelector('.tabs')?.setAttribute('aria-label', text.navigation);
  for (const name of ['profile', 'works', 'recs', 'posts'] as const) {
    const tab = document.querySelector(`[data-tab="${name}"]`);
    if (tab) tab.textContent = text[name];
  }
  syncTabs(state.route);
  panel.replaceChildren();
  if (state.route.name === 'profile') {
    panel.append(renderProfile(state.content, state.locale));
    return;
  }
  if (state.route.name === 'works') {
    panel.append(renderWorks(state.content, state.locale));
    return;
  }
  if (state.route.name === 'recs') {
    panel.append(renderRecs(state, handlers));
    return;
  }
  if (state.route.name === 'posts' && state.route.slug) {
    panel.append(renderPostDetail(state));
    return;
  }
  panel.append(renderPostList(state.content, state.locale));
}

function renderProfile(content: SiteContent, locale: Locale): HTMLElement {
  const profile = content.profile;
  const text = messages(locale);
  if (!profile) {
    return h(
      'div',
      { class: 'profile', 'data-profile-empty': 'true' },
      h('p', { class: 'empty' }, text.emptyProfile)
    );
  }
  const translation = profile.translations[locale];
  const root = h(
    'article',
    { class: 'profile' },
    h('h1', { 'data-edit': 'profile.name' }, translation.name)
  );
  if (translation.tagline) {
    root.append(h('p', { class: 'tagline', 'data-edit': 'profile.tagline' }, translation.tagline));
  }
  if (isUsableAvatar(profile.avatar)) {
    root.append(
      h('img', {
        class: 'avatar',
        src: avatarSrc(profile.avatar),
        alt: `${translation.name} — ${text.avatar}`,
        width: '96',
        height: '96',
        'data-edit': 'profile.avatar'
      })
    );
  }
  if (translation.bio.trim()) {
    const bio = h('div', { class: 'bio markdown', 'data-edit': 'profile.bio' });
    bio.dataset.raw = translation.bio;
    bio.innerHTML = renderMarkdown(translation.bio);
    root.append(bio);
  }
  const links = publicLinks(profile.links);
  if (links.length) {
    const list = h('ul', { class: 'links' });
    for (const [index, link] of profile.links.entries()) {
      if (!publicLinks([link]).length) continue;
      list.append(
        h(
          'li',
          { 'data-link-index': String(index) },
          h(
            'a',
            {
              href: link.url,
              rel: 'noopener noreferrer',
              target: '_blank',
              'data-edit': 'profile.link.label',
              'data-index': String(index)
            },
            link.label
          )
        )
      );
    }
    root.append(list);
  }
  return root;
}

function workCardClass(item: WorkItem): string {
  if (item.url && isGithubUrl(item.url)) return 'card card--github';
  return 'card card--site';
}

function renderWorks(content: SiteContent, locale: Locale): HTMLElement {
  const text = messages(locale);
  const root = h(
    'section',
    { 'data-view': 'works' },
    h('h1', {}, text.works),
    h('div', { class: 'toolbar', 'data-works-toolbar': 'true' })
  );
  const items = content.works.items;
  if (items.length === 0) {
    root.append(h('p', { class: 'empty' }, text.emptyWorks));
    return root;
  }
  const list = h('div', { class: 'cards' });
  for (const item of items) {
    const titleText = h('span', { 'data-edit': 'work.title', 'data-id': item.id }, item.title);
    const heading = h('h2', {});
    if (item.url && isHttpUrl(item.url)) {
      heading.append(
        h('a', { href: item.url, rel: 'noopener noreferrer', target: '_blank' }, titleText)
      );
    } else {
      heading.append(titleText);
    }
    const kind =
      item.url && isHttpUrl(item.url)
        ? isGithubUrl(item.url)
          ? 'GitHub'
          : text.website
        : '';
    const article = h(
      'article',
      { class: workCardClass(item), 'data-work-id': item.id },
      heading,
      kind ? h('p', { class: 'kind' }, kind) : null,
      h('p', { 'data-edit': 'work.summary', 'data-id': item.id }, item.summary)
    );
    list.append(article);
  }
  root.append(list);
  return root;
}

function cardClass(item: RecItem): string {
  if (item.categoryId === 'anime') return 'card card--anime';
  return 'card card--tool';
}

function renderRecs(state: AppState, handlers: AppHandlers): HTMLElement {
  const { categories, items } = state.content.recommendations;
  const text = messages(state.locale);
  const root = h(
    'section',
    { 'data-view': 'recs' },
    h('div', { class: 'toolbar', 'data-rec-toolbar': 'true' })
  );

  if (categories.length === 0 && items.length === 0) {
    root.append(h('p', { class: 'empty' }, text.emptyRecs));
    return root;
  }

  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': text.categories });
  for (const category of categories) {
    filters.append(
      h(
        'button',
        {
          type: 'button',
          class: 'chip',
          'data-edit': 'rec.category.label',
          'data-id': category.id,
          'aria-pressed': state.recFilter === category.id ? 'true' : 'false',
          onClick: () => handlers.onRecFilter(category.id)
        },
        category.label[state.locale]
      )
    );
  }
  root.append(filters);

  const visible =
    state.recFilter === 'all' ? items : items.filter((item) => item.categoryId === state.recFilter);

  if (visible.length === 0) {
    root.append(h('p', { class: 'empty' }, text.emptyCategory));
    return root;
  }

  const list = h('div', { class: 'cards' });
  for (const item of visible) {
    const titleText = h(
      'span',
      { 'data-edit': 'rec.item.title', 'data-id': item.id },
      item.titleTranslations?.[state.locale] || item.title
    );
    const heading = h('h2', {});
    if (item.url && isHttpUrl(item.url)) {
      heading.append(
        h(
          'a',
          { href: item.url, rel: 'noopener noreferrer', target: '_blank' },
          titleText
        )
      );
    } else {
      heading.append(titleText);
    }
    const linked = Boolean(item.url && isHttpUrl(item.url));
    const article = h(
      'article',
      {
        class: `${cardClass(item)}${item.image ? ' card--with-cover' : ''}${linked ? ' card--linked' : ''}`,
        'data-rec-id': item.id,
        ...(linked ? { role: 'link', tabindex: 0, 'data-href': item.url } : {})
      },
      h(
        'div',
        { class: 'card-content' },
        heading,
        item.url && isHttpUrl(item.url)
          ? h('p', { class: 'meta' }, h('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer' }, item.url))
          : null,
        h('p', { 'data-edit': 'rec.item.summary', 'data-id': item.id }, item.summaryTranslations?.[state.locale] || item.summary)
      ),
      item.image ? h('img', { class: 'card-cover', src: item.image, alt: `${item.titleTranslations?.[state.locale] || item.title} cover`, loading: 'lazy' }) : null
    );
    if (linked) {
      const navigate = (target: EventTarget | null): void => {
        if (target instanceof Element && target.closest('a, button, [contenteditable="true"]')) return;
        window.open(item.url, '_blank', 'noopener,noreferrer');
      };
      article.addEventListener('click', (event) => navigate(event.target));
      article.addEventListener('keydown', (event) => {
        if (event.target !== article || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        navigate(null);
      });
    }
    list.append(article);
  }
  root.append(list);
  return root;
}

function renderPostList(content: SiteContent, locale: Locale): HTMLElement {
  const text = messages(locale);
  const root = h(
    'section',
    { 'data-view': 'posts' },
    h('h1', {}, text.posts),
    h('div', { class: 'toolbar', 'data-post-toolbar': 'true' })
  );
  if (content.posts.length === 0) {
    root.append(h('p', { class: 'empty' }, text.emptyPosts));
    return root;
  }
  const list = h('ul', { class: 'post-list' });
  for (const post of content.posts) {
    const row = h('li', { 'data-post-slug': post.slug });
    row.append(
      h(
        'a',
        { href: `#/posts/${post.slug}` },
        h('span', { class: 'title', 'data-edit': 'post.title', 'data-slug': post.slug }, post.title),
        h('span', { class: 'meta', 'data-edit': 'post.date', 'data-slug': post.slug }, post.date)
      )
    );
    list.append(row);
  }
  root.append(list);
  return root;
}

function renderPostDetail(state: AppState): HTMLElement {
  const text = messages(state.locale);
  const slug = state.route.name === 'posts' ? state.route.slug : undefined;
  const post = state.content.posts.find((entry) => entry.slug === slug);
  if (!post) {
    return h(
      'section',
      { 'data-view': 'post-missing' },
      h('h1', {}, text.missingPost),
      h('p', { class: 'empty' }, text.missingPostDetail),
      h('p', {}, h('a', { class: 'text-link', href: '#/posts' }, text.backToPosts))
    );
  }
  const article = h(
    'article',
    { 'data-view': 'post', 'data-post-slug': post.slug },
    h('div', { class: 'toolbar', 'data-post-toolbar': 'true' }),
    h('h1', { 'data-edit': 'post.title', 'data-slug': post.slug }, post.title),
    h('p', { class: 'meta', 'data-edit': 'post.date', 'data-slug': post.slug }, post.date)
  );
  const tags = h('ul', { class: 'tags' });
  tags.append(
    h('li', { 'data-edit': 'post.tags', 'data-slug': post.slug }, post.tags.join(', ') || '')
  );
  if (post.tags.length === 0) tags.hidden = true;
  article.append(tags);
  const body = h('div', { class: 'markdown', 'data-edit': 'post.body', 'data-slug': post.slug });
  body.dataset.raw = post.body;
  body.innerHTML = renderMarkdown(post.body);
  article.append(body);
  return article;
}
