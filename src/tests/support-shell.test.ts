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
