import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { buildReportPackage } from '../support/tools/report-core';
import { applyStamps } from '../support/tools/stamps-core';
import { buildPhotoPdf, layoutSlots } from '../support/tools/photos-core';
import { PROFILES } from '../support/tools/profiles';

// JPEG 1x1 válido (cinza)
const JPEG_1X1 = Uint8Array.from(
  atob(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='
  ),
  (c) => c.charCodeAt(0)
);

async function makePdf(pages: number): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([400, 500]);
  return d.save();
}
const meta = {
  title: 'Relatório de sondagem',
  client: 'Cliente',
  site: 'Obra Aurora',
  author: 'Ana',
  date: '22/12/2026',
};

describe('Pacote de relatório', () => {
  it('soma capa, sumário e partes', async () => {
    const out = await buildReportPackage(
      [
        { label: 'Relatório', bytes: await makePdf(2) },
        { label: 'Anexo 1', bytes: await makePdf(3) },
      ],
      meta,
      { cover: true, toc: true, pageNumbers: true }
    );
    expect((await PDFDocument.load(out)).getPageCount()).toBe(1 + 1 + 5);
  });
  it('sem capa nem sumário só junta as partes', async () => {
    const out = await buildReportPackage(
      [{ label: 'A', bytes: await makePdf(2) }],
      meta,
      { cover: false, toc: false, pageNumbers: false }
    );
    expect((await PDFDocument.load(out)).getPageCount()).toBe(2);
  });
  it('sumário grande ocupa mais de uma página', async () => {
    const parts = await Promise.all(
      Array.from({ length: 31 }, async (_, i) => ({
        label: `Parte ${i}`,
        bytes: await makePdf(1),
      }))
    );
    const out = await buildReportPackage(parts, meta, {
      cover: true,
      toc: true,
      pageNumbers: true,
    });
    expect((await PDFDocument.load(out)).getPageCount()).toBe(1 + 2 + 31);
  });
  it('arquivo inválido gera mensagem clara', async () => {
    await expect(
      buildReportPackage(
        [{ label: 'Laudo', bytes: new Uint8Array([1, 2, 3]) }],
        meta,
        { cover: false, toc: false, pageNumbers: false }
      )
    ).rejects.toThrow(/Laudo/);
  });
});

describe('Carimbos e marca d’água', () => {
  it('mantém as páginas e acrescenta conteúdo', async () => {
    const src = await makePdf(3);
    const out = await applyStamps(src, {
      watermark: { enabled: true, text: 'Cópia controlada', opacity: 0.2 },
      stamp: { enabled: true, text: 'Uso interno', date: '22/12/2026' },
      footer: { enabled: true, text: 'Support Solo Sondagens - uso interno' },
    });
    expect((await PDFDocument.load(out)).getPageCount()).toBe(3);
    expect(out.length).toBeGreaterThan(src.length);
  });
});

describe('Fotos de campo', () => {
  it.each([1, 2, 4, 6])(
    'grade de %i foto(s) cabe na folha sem sobrepor',
    (n) => {
      const slots = layoutSlots(n);
      expect(slots).toHaveLength(n);
      for (const s of slots) {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeGreaterThanOrEqual(0);
        expect(s.x + s.w).toBeLessThanOrEqual(595.28);
        expect(s.y + s.h).toBeLessThanOrEqual(841.89);
      }
      for (let i = 0; i < slots.length; i++)
        for (let j = i + 1; j < slots.length; j++) {
          const a = slots[i],
            b = slots[j];
          const overlap =
            a.x < b.x + b.w &&
            b.x < a.x + a.w &&
            a.y < b.y + b.h &&
            b.y < a.y + a.h;
          expect(overlap).toBe(false);
        }
    }
  );
  it('5 fotos, 4 por folha = 2 páginas', async () => {
    const photos = Array.from({ length: 5 }, (_, i) => ({
      jpeg: JPEG_1X1,
      width: 1,
      height: 1,
      caption: `Furo ${i}`,
    }));
    const out = await buildPhotoPdf(photos, {
      perPage: 4,
      title: 'Obra',
      date: '22/12/2026',
    });
    expect((await PDFDocument.load(out)).getPageCount()).toBe(2);
  });
});

describe('Compressão por perfil', () => {
  it('define E-mail, WhatsApp e Arquivo com alvo coerente', () => {
    expect(Object.keys(PROFILES)).toEqual(['email', 'whatsapp', 'arquivo']);
    expect(PROFILES.whatsapp.target!).toBeLessThan(PROFILES.email.target!);
    expect(PROFILES.arquivo.target).toBeNull();
  });
});

import { openPdf } from '../support/tools/pdf-open';

describe('PDF protegido (atestados e laudos)', () => {
  const enc = () =>
    new Error('Input document to `PDFDocument.load` is encrypted.');
  it('abre direto quando não há proteção', async () => {
    expect((await openPdf(await makePdf(2))).getPageCount()).toBe(2);
  });
  it('tira a proteção e tenta de novo quando o PDF é criptografado', async () => {
    const plain = await makePdf(3);
    let calls = 0;
    const doc = await openPdf(new Uint8Array([1]), {
      load: async (b) => {
        if (++calls === 1) throw enc();
        return PDFDocument.load(b);
      },
      decrypt: async () => plain,
    });
    expect(calls).toBe(2);
    expect(doc.getPageCount()).toBe(3);
  });
  it('com senha de abertura, dá mensagem em português', async () => {
    await expect(
      openPdf(new Uint8Array([1]), {
        load: async () => {
          throw enc();
        },
        decrypt: async () => {
          throw new Error('senha');
        },
      })
    ).rejects.toThrow(/senha para abrir/);
  });
  it('outros erros passam sem tentar decifrar', async () => {
    await expect(
      openPdf(new Uint8Array([1]), {
        load: async () => {
          throw new Error('arquivo quebrado');
        },
        decrypt: async () => new Uint8Array(),
      })
    ).rejects.toThrow('arquivo quebrado');
  });
});

import { looksBlanked, samplePages } from '../support/tools/verify-output';

describe('conferência da compressão (páginas em branco)', () => {
  it('amostra todas as páginas de documentos curtos e algumas dos longos', () => {
    expect(samplePages(3)).toEqual([1, 2, 3]);
    const s = samplePages(59);
    expect(s[0]).toBe(1);
    expect(s).toContain(59);
    expect(s.length).toBeLessThanOrEqual(7);
  });
  it('detecta páginas que ficaram em branco', () => {
    expect(looksBlanked([5, 7, 12], [0, 0, 0])).toBe(true);
    expect(looksBlanked([5, 7, 12], [4.8, 6.5, 0])).toBe(true);
  });
  it('aceita perda normal de qualidade e páginas que já eram vazias', () => {
    expect(looksBlanked([5, 7, 12], [4.1, 6.9, 10])).toBe(false);
    expect(looksBlanked([0.2, 5], [0, 4.9])).toBe(false);
  });
});

import { levelsToTry } from '../support/tools/level-fallback';

describe('níveis de compressão a tentar', () => {
  it('sobe do nível escolhido até o mais forte', () => {
    expect(levelsToTry('low')).toEqual(['low', 'medium', 'high']);
    expect(levelsToTry('medium')).toEqual(['medium', 'high']);
    expect(levelsToTry('high')).toEqual(['high']);
  });
});
