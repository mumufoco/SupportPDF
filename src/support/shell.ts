/**
 * Casca Support: menu lateral por categoria, cabeçalho com busca, rodapé com
 * aviso AGPL. Injetada em todas as páginas pelo plugin de vite.config.ts e
 * aplicada por cima do BentoPDF, sem editar as telas dele.
 */
import '@phosphor-icons/web/regular';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './support-tokens.css';
import './shell.css';
import { categories } from '../js/config/tools.js';
import { onPageReady, hasKey, t, rewriteLinks } from '../js/i18n/i18n.js';
import { setupBridge } from './bridge';
import { BRAND_NAME, COMPANY_NAME, SOURCE_CODE_URL } from './config';
import {
  SUPPORT_CATEGORIES,
  categoryOfTool,
  normalizeSearch,
  toolKeyFromId,
  toolKeyFromName,
} from './categories';
import logoUrl from './brand/logo-horizontal.png?url';
import { SUPPORT_TOOLS } from './tools/registry';

interface ShellTool {
  id: string;
  name: string;
  href: string;
  icon: string;
  category: string;
  haystack: string;
}

setupBridge();

function collectTools(): ShellTool[] {
  const seen = new Map<string, ShellTool>();
  for (const cat of categories) {
    for (const tool of cat.tools) {
      if (seen.has(tool.id)) continue;
      const keys = [toolKeyFromName(tool.name), toolKeyFromId(tool.id)].map(
        (k) => `tools:${k}.name`
      );
      const found = keys.find((k) => hasKey(k));
      const name = found ? t(found) : tool.name;
      seen.set(tool.id, {
        id: tool.id,
        name,
        href: tool.href,
        icon: tool.icon,
        category: categoryOfTool(tool.id),
        haystack: normalizeSearch(`${name} ${tool.name} ${tool.id}`),
      });
    }
  }
  for (const st of SUPPORT_TOOLS) {
    seen.set(st.id, {
      id: st.id,
      name: st.name,
      href: `${import.meta.env.BASE_URL}${st.id}.html`,
      icon: st.icon,
      category: 'support',
      haystack: normalizeSearch(`${st.name} ${st.subtitle} ${st.id}`),
    });
  }
  return [...seen.values()];
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function currentToolId(): string {
  const m = location.pathname.match(/([a-z0-9-]+?)(?:\.html)?\/?$/);
  return m ? m[1] : '';
}

function buildShell() {
  if (document.body.classList.contains('sp-shell')) return;
  document.body.classList.add('sp-shell');
  document.documentElement.setAttribute('data-theme', 'dark');

  const tools = collectTools();
  const active = currentToolId();
  const base = import.meta.env.BASE_URL;

  // ---- menu lateral
  const aside = el('aside', 'sp-sidebar');
  aside.id = 'sp-sidebar';
  aside.setAttribute('aria-label', 'Menu de ferramentas');

  const brand = el('a', 'sp-brand');
  brand.href = base;
  const logo = el('img');
  logo.src = logoUrl;
  logo.alt = BRAND_NAME;
  logo.height = 58;
  logo.width = 241;
  brand.setAttribute('aria-label', BRAND_NAME);
  brand.append(logo);
  aside.append(brand);

  const nav = el('nav', 'sp-nav');
  const sections = new Map<string, HTMLElement>();

  for (const cat of SUPPORT_CATEGORIES) {
    const list = tools.filter((x) => x.category === cat.id);
    const section = el('section', 'sp-section');
    section.dataset.cat = cat.id;
    const head = el('button', 'sp-section-head');
    head.type = 'button';
    // abre só a categoria da ferramenta atual (na página inicial, a primeira)
    const startOpen = active
      ? list.some((x) => x.id === active)
      : cat.id === SUPPORT_CATEGORIES[0].id;
    head.setAttribute('aria-expanded', String(startOpen));
    const ic = el('i', `ph ${cat.icon}`);
    ic.setAttribute('aria-hidden', 'true');
    head.append(ic, el('span', 'sp-section-label', cat.label));
    head.append(el('span', 'sp-count', String(list.length)));
    const ul = el('ul', 'sp-items');

    if (list.length === 0) {
      const li = el('li', 'sp-empty', 'Em breve');
      ul.append(li);
    }
    for (const tool of list) {
      const li = el('li');
      li.dataset.search = tool.haystack;
      const a = el('a', 'sp-item', tool.name);
      a.href = tool.href;
      if (tool.id === active) a.setAttribute('aria-current', 'page');
      li.append(a);
      ul.append(li);
    }
    ul.hidden = !startOpen;
    head.addEventListener('click', () => {
      const open = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!open));
      ul.hidden = open;
    });
    section.append(head, ul);
    nav.append(section);
    sections.set(cat.id, section);
  }
  aside.append(nav);

  // ---- cabeçalho
  const header = el('header', 'sp-header');
  const menuBtn = el('button', 'sp-menu-btn');
  menuBtn.type = 'button';
  menuBtn.setAttribute('aria-label', 'Abrir menu');
  menuBtn.setAttribute('aria-controls', 'sp-sidebar');
  const mi = el('i', 'ph ph-list');
  mi.setAttribute('aria-hidden', 'true');
  menuBtn.append(mi);

  const searchWrap = el('label', 'sp-search');
  const si = el('i', 'ph ph-magnifying-glass');
  si.setAttribute('aria-hidden', 'true');
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Buscar ferramenta (tecle /)';
  input.setAttribute('aria-label', 'Buscar ferramenta');
  input.autocomplete = 'off';
  searchWrap.append(si, input);

  const home = el('a', 'sp-home-link', 'Todas as ferramentas');
  home.href = base;
  header.append(menuBtn, searchWrap, home);

  const backdrop = el('div', 'sp-backdrop');
  const setOpen = (open: boolean) => {
    document.body.classList.toggle('sp-menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () =>
    setOpen(!document.body.classList.contains('sp-menu-open'))
  );
  backdrop.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
    const tag = (e.target as HTMLElement)?.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
      input.focus();
    }
  });

  // ---- busca
  const noResult = el('p', 'sp-no-result', 'Nenhuma ferramenta encontrada.');
  noResult.hidden = true;
  nav.append(noResult);
  const applyFilter = () => {
    const q = normalizeSearch(input.value);
    let total = 0;
    sections.forEach((section) => {
      let shown = 0;
      section.querySelectorAll<HTMLElement>('li[data-search]').forEach((li) => {
        const hit = !q || (li.dataset.search || '').includes(q);
        li.hidden = !hit;
        if (hit) shown++;
      });
      const empty = section.querySelector<HTMLElement>('.sp-empty');
      if (empty) empty.hidden = !!q;
      section.hidden = !!q && shown === 0;
      const ul = section.querySelector<HTMLElement>('.sp-items')!;
      if (q) ul.hidden = false;
      total += shown;
    });
    noResult.hidden = !q || total > 0;
  };
  input.addEventListener('input', applyFilter);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = nav.querySelector<HTMLAnchorElement>(
        'li[data-search]:not([hidden]) a'
      );
      if (first) location.href = first.href;
    }
  });

  // ---- rodapé (AGPL)
  const footer = el('footer', 'sp-footer');
  footer.append(
    el(
      'span',
      undefined,
      `${COMPANY_NAME}. Ferramentas de PDF que rodam no seu navegador: os arquivos não saem do seu computador. `
    )
  );
  const agpl = el('span');
  agpl.append(
    'Baseado no BentoPDF, licença AGPL-3.0. ',
    SOURCE_CODE_URL ? sourceLink(SOURCE_CODE_URL) : placeholderSource()
  );
  footer.append(agpl);
  const about = el('a', 'sp-source', 'Sobre e licença');
  about.href = `${import.meta.env.BASE_URL}support-sobre.html`;
  footer.append(' ', about);

  // ---- tela inicial: aviso de privacidade e atalhos das tarefas frequentes
  const gridView = document.getElementById('grid-view');
  if (gridView) gridView.prepend(buildHub());

  const wrapper = el('div', 'sp-main');
  while (document.body.firstChild) wrapper.append(document.body.firstChild);
  document.body.append(aside, backdrop, header, wrapper, footer);

  rewriteLinks();
  aside
    .querySelector('[aria-current="page"]')
    ?.scrollIntoView({ block: 'center' });
  document.title = document.title.replace(/BentoPDF|Bento PDF/g, BRAND_NAME);
}

function buildHub(): HTMLElement {
  const hub = el('section', 'sp-hub');
  hub.setAttribute('aria-label', 'Tarefas frequentes');

  const note = el('p', 'sp-hub-note');
  const shield = el('i', 'ph ph-shield-check');
  shield.setAttribute('aria-hidden', 'true');
  note.append(
    shield,
    ' Seus arquivos não saem do navegador: tudo é processado no seu aparelho, sem envio a servidores.'
  );

  const grid = el('div', 'sp-hub-grid');
  for (const st of SUPPORT_TOOLS) {
    const card = el('a', 'sp-hub-card');
    card.href = `${import.meta.env.BASE_URL}${st.id}.html`;
    const icon = el('i', `ph ${st.icon}`);
    icon.setAttribute('aria-hidden', 'true');
    card.append(
      icon,
      el('strong', undefined, st.name),
      el('small', undefined, st.subtitle)
    );
    grid.append(card);
  }
  hub.append(note, el('h2', 'sp-hub-title', 'Tarefas frequentes'), grid);
  return hub;
}

function sourceLink(url: string): HTMLAnchorElement {
  const a = el('a', 'sp-source', 'Código-fonte');
  a.href = url;
  a.rel = 'noopener';
  return a;
}

function placeholderSource(): HTMLElement {
  // Lugar reservado do link do código-fonte; ativado na Fase 5.
  const s = el('span', 'sp-source sp-source-pending', 'Código-fonte: em breve');
  s.id = 'sp-source-link';
  return s;
}

onPageReady(buildShell);
