import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import { openPdf } from './pdf-open';

export interface ReportMeta {
  title: string;
  client: string;
  site: string; // obra / local
  author: string;
  date: string;
}

export interface ReportPart {
  /** Título no sumário (ex.: "Relatório de sondagem", "Anexo 1: Laudo"). */
  label: string;
  /** PDF já pronto (imagens devem ser convertidas antes). */
  bytes: Uint8Array;
}

export interface ReportOptions {
  cover: boolean;
  toc: boolean;
  pageNumbers: boolean;
}

const A4: [number, number] = [595.28, 841.89];
const GREEN = rgb(0.122, 0.616, 0.341);
const INK = rgb(0.09, 0.125, 0.169);
const MUTED = rgb(0.35, 0.39, 0.45);
const TOC_LINES_PER_PAGE = 30;

/** Remove caracteres fora do WinAnsi que as fontes padrão do PDF não desenham. */
export function winAnsi(text: string): string {
  return text.replace(
    /[^\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022]/g,
    '?'
  );
}

function wrap(
  text: string,
  font: PDFFont,
  size: number,
  max: number
): string[] {
  const words = winAnsi(text).split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCover(
  doc: PDFDocument,
  font: PDFFont,
  bold: PDFFont,
  meta: ReportMeta,
  company: string
) {
  const page = doc.addPage(A4);
  const [w, h] = A4;
  page.drawRectangle({ x: 0, y: h - 120, width: w, height: 120, color: GREEN });
  page.drawText(winAnsi(company), {
    x: 48,
    y: h - 70,
    size: 22,
    font: bold,
    color: rgb(1, 1, 1),
  });
  let y = h - 300;
  for (const line of wrap(meta.title || 'Relatório', bold, 30, w - 96)) {
    page.drawText(line, { x: 48, y, size: 30, font: bold, color: INK });
    y -= 38;
  }
  y -= 20;
  const rows: Array<[string, string]> = [
    ['Cliente', meta.client],
    ['Obra / local', meta.site],
    ['Responsável', meta.author],
    ['Data', meta.date],
  ];
  for (const [k, v] of rows) {
    if (!v) continue;
    page.drawText(winAnsi(k.toUpperCase()), {
      x: 48,
      y,
      size: 9,
      font: bold,
      color: MUTED,
    });
    page.drawText(winAnsi(v), { x: 48, y: y - 16, size: 14, font, color: INK });
    y -= 46;
  }
  page.drawRectangle({ x: 48, y: 60, width: 60, height: 3, color: GREEN });
}

function drawToc(
  doc: PDFDocument,
  font: PDFFont,
  bold: PDFFont,
  entries: Array<{ label: string; page: number }>,
  pagesNeeded: number
) {
  const pages: PDFPage[] = [];
  for (let p = 0; p < pagesNeeded; p++) pages.push(doc.addPage(A4));
  entries.forEach((e, i) => {
    const page = pages[Math.floor(i / TOC_LINES_PER_PAGE)];
    const row = i % TOC_LINES_PER_PAGE;
    const y = A4[1] - 150 - row * 22;
    if (row === 0 && Math.floor(i / TOC_LINES_PER_PAGE) === 0) {
      page.drawText('Sumário', {
        x: 48,
        y: A4[1] - 90,
        size: 22,
        font: bold,
        color: INK,
      });
    }
    const label = winAnsi(e.label);
    const num = String(e.page);
    const maxW = A4[0] - 96 - 40;
    let shown = label;
    while (font.widthOfTextAtSize(shown, 12) > maxW && shown.length > 4)
      shown = shown.slice(0, -2);
    if (shown !== label) shown = `${shown.trimEnd()}...`;
    page.drawText(shown, { x: 48, y, size: 12, font, color: INK });
    page.drawText(num, {
      x: A4[0] - 48 - font.widthOfTextAtSize(num, 12),
      y,
      size: 12,
      font,
      color: MUTED,
    });
  });
}

/**
 * Monta o pacote: capa, sumário, partes na ordem recebida e numeração
 * "Página X de Y" (a capa não é numerada).
 */
export async function buildReportPackage(
  parts: ReportPart[],
  meta: ReportMeta,
  options: ReportOptions,
  company = 'Support Solo Sondagens'
): Promise<Uint8Array> {
  if (parts.length === 0) throw new Error('Inclua ao menos um PDF.');
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const bold = await out.embedFont(StandardFonts.HelveticaBold);

  const sources: PDFDocument[] = [];
  for (const p of parts) {
    try {
      sources.push(await openPdf(p.bytes));
    } catch {
      throw new Error(
        `Não consegui abrir "${p.label}". Se estiver protegido por senha, remova a proteção antes.`
      );
    }
  }

  const coverPages = options.cover ? 1 : 0;
  const tocPages = options.toc
    ? Math.max(1, Math.ceil(parts.length / TOC_LINES_PER_PAGE))
    : 0;
  let next = coverPages + tocPages + 1;
  const entries = parts.map((p, i) => {
    const e = { label: p.label, page: next };
    next += sources[i].getPageCount();
    return e;
  });

  if (options.cover) drawCover(out, font, bold, meta, company);
  if (options.toc) drawToc(out, font, bold, entries, tocPages);
  for (const src of sources) {
    const copied = await out.copyPages(src, src.getPageIndices());
    copied.forEach((pg) => out.addPage(pg));
  }

  if (options.pageNumbers) {
    const total = out.getPageCount();
    out.getPages().forEach((pg, i) => {
      if (options.cover && i === 0) return;
      const label = `Página ${i + 1} de ${total}`;
      const { width } = pg.getSize();
      pg.drawText(label, {
        x: width - 40 - font.widthOfTextAtSize(label, 9),
        y: 22,
        size: 9,
        font,
        color: MUTED,
      });
    });
  }
  out.setTitle(winAnsi(meta.title || 'Relatório'));
  out.setAuthor(winAnsi(meta.author || company));
  out.setCreator('Support PDF');
  return out.save();
}
