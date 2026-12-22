/**
 * Montagem de página de ferramenta Support: área de arquivos (com ordem),
 * opções, botão de executar e resultado para baixar. Só DOM; a lógica de PDF
 * fica nos módulos *-core.ts (testáveis sem navegador).
 */
import './tools.css';

export interface ToolResult {
  blob: Blob;
  filename: string;
  summary: string;
}

export interface ToolContext {
  files: File[];
  /** Redesenha a lista de arquivos (ex.: depois de mudar uma legenda). */
  refresh(): void;
}

/** Erro de limite de tempo (não é um cancelamento do usuário). */
export class TimeoutError extends Error {}

export interface ToolSpec {
  title: string;
  description: string;
  /** Valor do atributo accept do seletor de arquivos. */
  accept: string;
  multiple: boolean;
  dropLabel: string;
  runLabel: string;
  /** Opções específicas da ferramenta. Devolve uma função que lê os valores atuais. */
  renderOptions?(box: HTMLElement, ctx: ToolContext): void;
  /** Conteúdo extra em cada item da lista (ex.: campo de legenda). */
  renderItemExtra?(file: File, host: HTMLElement, ctx: ToolContext): void;
  /** Valida antes de rodar; devolve mensagem de erro ou null. */
  validate?(files: File[]): string | null;
  run(
    files: File[],
    progress: (msg: string) => void,
    signal: AbortSignal
  ): Promise<ToolResult>;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Campo rotulado; devolve o contêiner e o controle. */
export function field<T extends HTMLElement>(label: string, control: T) {
  const wrap = h('label', 'spt-field');
  wrap.append(h('span', 'spt-label', label), control);
  return { wrap, control };
}

export function select(options: Array<[string, string]>, value?: string) {
  const s = h('select', 'spt-input');
  for (const [v, text] of options) {
    const o = h('option', undefined, text);
    o.value = v;
    s.append(o);
  }
  if (value !== undefined) s.value = value;
  return s;
}

export function textInput(value = '', placeholder = '') {
  const i = h('input', 'spt-input');
  i.type = 'text';
  i.value = value;
  i.placeholder = placeholder;
  return i;
}

export function checkbox(label: string, checked = false) {
  const wrap = h('label', 'spt-check');
  const c = h('input');
  c.type = 'checkbox';
  c.checked = checked;
  wrap.append(c, h('span', undefined, label));
  return { wrap, control: c };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function mountTool(spec: ToolSpec): void {
  const root = document.getElementById('sp-tool-root');
  if (!root) throw new Error('#sp-tool-root não encontrado');
  document.title = `${spec.title} | Support PDF`;

  const card = h('div', 'spt-card');
  card.append(
    h('h1', 'spt-title', spec.title),
    h('p', 'spt-desc', spec.description)
  );

  let files: File[] = [];
  const input = h('input');
  input.type = 'file';
  input.accept = spec.accept;
  input.multiple = spec.multiple;
  input.hidden = true;

  const drop = h('button', 'spt-drop');
  drop.type = 'button';
  drop.append(
    h('strong', undefined, spec.dropLabel),
    h('small', undefined, 'Os arquivos ficam no seu aparelho: nada é enviado.')
  );
  drop.addEventListener('click', () => input.click());
  drop.addEventListener('dragover', (e) => e.preventDefault());
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    add([...(e.dataTransfer?.files ?? [])]);
  });
  input.addEventListener('change', () => {
    add([...(input.files ?? [])]);
    input.value = '';
  });

  const list = h('ol', 'spt-files');
  const optionsBox = h('div', 'spt-options');
  const runBtn = h('button', 'spt-run', spec.runLabel);
  runBtn.type = 'button';
  const cancelBtn = h('button', 'spt-cancel', 'Cancelar');
  cancelBtn.type = 'button';
  cancelBtn.hidden = true;
  let controller: AbortController | null = null;
  cancelBtn.addEventListener('click', () => controller?.abort());
  const status = h('p', 'spt-status');
  status.setAttribute('role', 'status');
  const resultBox = h('div', 'spt-result');
  resultBox.hidden = true;

  const ctx: ToolContext = {
    get files() {
      return files;
    },
    refresh: renderList,
  } as ToolContext;

  function add(incoming: File[]) {
    if (!incoming.length) return;
    files = spec.multiple ? [...files, ...incoming] : incoming.slice(0, 1);
    resultBox.hidden = true;
    status.textContent = '';
    renderList();
  }

  function renderList() {
    list.textContent = '';
    files.forEach((f, i) => {
      const li = h('li', 'spt-file');
      const head = h('div', 'spt-file-head');
      head.append(
        h('span', 'spt-file-name', f.name),
        h('span', 'spt-file-size', formatBytes(f.size))
      );
      const btns = h('span', 'spt-file-btns');
      const mk = (
        label: string,
        aria: string,
        fn: () => void,
        disabled = false
      ) => {
        const b = h('button', 'spt-mini', label);
        b.type = 'button';
        b.setAttribute('aria-label', aria);
        b.disabled = disabled;
        b.addEventListener('click', fn);
        return b;
      };
      if (spec.multiple) {
        btns.append(
          mk('↑', 'Mover para cima', () => move(i, -1), i === 0),
          mk('↓', 'Mover para baixo', () => move(i, 1), i === files.length - 1)
        );
      }
      btns.append(
        mk('✕', 'Remover', () => {
          files.splice(i, 1);
          renderList();
        })
      );
      head.append(btns);
      li.append(head);
      spec.renderItemExtra?.(f, li, ctx);
      list.append(li);
    });
    runBtn.disabled = files.length === 0;
  }

  function move(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= files.length) return;
    [files[i], files[j]] = [files[j], files[i]];
    renderList();
  }

  runBtn.addEventListener('click', async () => {
    const problem = spec.validate?.(files) ?? null;
    if (problem) {
      status.textContent = problem;
      status.className = 'spt-status spt-error';
      return;
    }
    runBtn.disabled = true;
    resultBox.hidden = true;
    status.className = 'spt-status';
    status.textContent = 'Processando…';
    controller = new AbortController();
    const { signal } = controller;
    cancelBtn.hidden = false;
    try {
      const res = await spec.run(
        files,
        (m) => (status.textContent = m),
        signal
      );
      status.textContent = '';
      showResult(res);
    } catch (e) {
      if (signal.aborted && !(e instanceof TimeoutError)) {
        status.className = 'spt-status';
        status.textContent = 'Cancelado. Nenhum arquivo foi alterado.';
        return;
      }
      status.className = 'spt-status spt-error';
      status.textContent = `Não foi possível concluir: ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      cancelBtn.hidden = true;
      controller = null;
      runBtn.disabled = files.length === 0;
    }
  });

  function showResult(res: ToolResult) {
    resultBox.textContent = '';
    resultBox.hidden = false;
    const url = URL.createObjectURL(res.blob);
    const a = h('a', 'spt-download', `Baixar ${res.filename}`);
    a.href = url;
    a.download = res.filename;
    resultBox.append(h('p', 'spt-summary', res.summary), a);
  }

  spec.renderOptions?.(optionsBox, ctx);
  card.append(
    drop,
    input,
    list,
    optionsBox,
    runBtn,
    cancelBtn,
    status,
    resultBox
  );
  root.append(card);
  renderList();
}
