import { describe, it, expect } from 'vitest';
import {
  categoryOfTool,
  normalizeSearch,
  toolKeyFromId,
  toolKeyFromName,
} from '../support/categories';
import { BrowserExecutor, getExecutor } from '../support/bridge/executor';

describe('categorias do menu Support', () => {
  it('classifica ferramentas conhecidas', () => {
    expect(categoryOfTool('merge-pdf')).toBe('organizar');
    expect(categoryOfTool('word-to-pdf')).toBe('converter');
    expect(categoryOfTool('pdf-to-jpg')).toBe('converter');
    expect(categoryOfTool('digital-sign-pdf')).toBe('assinar');
    expect(categoryOfTool('protect-pdf')).toBe('proteger');
    expect(categoryOfTool('ocr-pdf')).toBe('ocr');
  });
  it('gera chaves de tradução e busca sem acento', () => {
    expect(toolKeyFromId('edit-pdf-text')).toBe('editPdfText');
    expect(toolKeyFromName('Duplicate & Organize')).toBe('duplicateOrganize');
    expect(normalizeSearch('  Cabeçalho ')).toBe('cabecalho');
  });
});

describe('ponte de execução', () => {
  it('sem servidor habilitado, sempre usa o navegador', async () => {
    const ex = getExecutor('ocr-pdf', { serverEnabled: true });
    expect(ex.id).toBe('browser');
    expect(ex).toBeInstanceOf(BrowserExecutor);
    const out = await ex.run({ tool: 'ocr-pdf', input: 2 }, async (n) => n * 2);
    expect(out).toBe(4);
  });
});

import { ServerExecutor, SERVER_TOOLS } from '../support/bridge/server-executor';
import { registerExecutor } from '../support/bridge/executor';
import { buildSecurityHeaders } from '../../scripts/generate-security-headers.mjs';

describe('ponte híbrida (servidor)', () => {
  const okFetch = (async () => new Response(new Blob(['pdf']), { status: 200 })) as typeof fetch;

  it('só assume ferramentas de OCR e Office', () => {
    const s = new ServerExecutor({ baseUrl: 'https://x.test', fetchImpl: okFetch });
    expect(SERVER_TOOLS).toContain('ocr-pdf');
    expect(s.supports('word-to-pdf')).toBe(true);
    expect(s.supports('merge-pdf')).toBe(false);
  });

  it('envia o arquivo ao servidor e devolve o resultado', async () => {
    let url = '';
    let auth = '';
    const f = (async (u: string, init: RequestInit) => {
      url = u;
      auth = (init.headers as Record<string, string>).Authorization;
      return new Response('ok', { status: 200 });
    }) as unknown as typeof fetch;
    const s = new ServerExecutor({ baseUrl: 'https://x.test/', getToken: () => 'tok', fetchImpl: f });
    const out = await s.run({ tool: 'ocr-pdf', input: { files: [new Blob(['a'])] } }, async () => 'navegador');
    expect(url).toBe('https://x.test/v1/jobs/ocr-pdf');
    expect(auth).toBe('Bearer tok');
    expect(await (out as unknown as Blob).text()).toBe('ok');
  });

  it('cai no navegador se o servidor falhar', async () => {
    const f = (async () => new Response('erro', { status: 503 })) as typeof fetch;
    const s = new ServerExecutor({ baseUrl: 'https://x.test', fetchImpl: f });
    const out = await s.run({ tool: 'ocr-pdf', input: { files: [] } }, async () => 'navegador');
    expect(out).toBe('navegador');
  });

  it('desligado por padrão: sem servidor registrado usa o navegador', () => {
    expect(getExecutor('ocr-pdf', { serverEnabled: true }).id).toBe('browser');
  });

  it('com servidor registrado e ligado, OCR vai ao servidor e o resto não', () => {
    registerExecutor(new ServerExecutor({ baseUrl: 'https://x.test', fetchImpl: okFetch }));
    expect(getExecutor('ocr-pdf', { serverEnabled: true }).id).toBe('server');
    expect(getExecutor('merge-pdf', { serverEnabled: true }).id).toBe('browser');
    expect(getExecutor('ocr-pdf', { serverEnabled: false }).id).toBe('browser');
  });

  it('a CSP só inclui o backend quando configurado', () => {
    const off = buildSecurityHeaders({} as NodeJS.ProcessEnv);
    const on = buildSecurityHeaders({ VITE_SUPPORT_SERVER_URL: 'https://api.interno.test/x' } as unknown as NodeJS.ProcessEnv);
    expect(off.nginx).not.toContain('api.interno.test');
    expect(on.nginx).toContain('https://api.interno.test');
  });
});
