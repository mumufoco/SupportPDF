import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { winAnsi } from './report-core';

export interface PhotoItem {
  jpeg: Uint8Array;
  width: number;
  height: number;
  caption: string;
}

export interface PhotoPdfOptions {
  perPage: 1 | 2 | 4 | 6;
  title: string;
  date: string;
}

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 36;
const HEADER = 54;

export interface Slot { x: number; y: number; w: number; h: number }

/** Grade de células (origem embaixo-esquerda) para N fotos por folha A4 em pé. */
export function layoutSlots(perPage: number): Slot[] {
  const [W, H] = A4;
  const cols = perPage === 1 ? 1 : perPage === 2 ? 1 : 2;
  const rows = perPage === 1 ? 1 : perPage === 2 ? 2 : perPage === 4 ? 2 : 3;
  const gap = 14;
  const areaW = W - MARGIN * 2;
  const areaH = H - MARGIN - HEADER - MARGIN;
  const cw = (areaW - gap * (cols - 1)) / cols;
  const ch = (areaH - gap * (rows - 1)) / rows;
  const slots: Slot[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: MARGIN + c * (cw + gap),
        y: H - HEADER - MARGIN - (r + 1) * ch - r * gap,
        w: cw,
        h: ch,
      });
    }
  }
  return slots;
}

export async function buildPhotoPdf(photos: PhotoItem[], o: PhotoPdfOptions): Promise<Uint8Array> {
  if (photos.length === 0) throw new Error('Inclua ao menos uma foto.');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const slots = layoutSlots(o.perPage);
  const capH = 28;

  for (let i = 0; i < photos.length; i += o.perPage) {
    const page = doc.addPage(A4);
    const title = winAnsi(o.title || 'Registro fotográfico');
    page.drawText(title, { x: MARGIN, y: A4[1] - MARGIN - 18, size: 16, font: bold, color: rgb(0.09, 0.125, 0.169) });
    if (o.date) {
      const d = winAnsi(o.date);
      page.drawText(d, { x: A4[0] - MARGIN - font.widthOfTextAtSize(d, 10), y: A4[1] - MARGIN - 16, size: 10, font, color: rgb(0.35, 0.39, 0.45) });
    }
    page.drawRectangle({ x: MARGIN, y: A4[1] - MARGIN - 30, width: 48, height: 2.5, color: rgb(0.122, 0.616, 0.341) });

    const group = photos.slice(i, i + o.perPage);
    for (let k = 0; k < group.length; k++) {
      const p = group[k];
      const s = slots[k];
      const imgAreaH = s.h - capH;
      const scale = Math.min(s.w / p.width, imgAreaH / p.height);
      const w = p.width * scale;
      const h = p.height * scale;
      const img = await doc.embedJpg(p.jpeg);
      {
        page.drawImage(img, { x: s.x + (s.w - w) / 2, y: s.y + capH + 4, width: w, height: h });
        const num = `Foto ${i + k + 1}`;
        const cap = winAnsi(p.caption ? `${num}: ${p.caption}` : num);
        let shown = cap;
        while (font.widthOfTextAtSize(shown, 9.5) > s.w && shown.length > 4) shown = shown.slice(0, -2);
        if (shown !== cap) shown = `${shown.trimEnd()}...`;
        page.drawText(shown, { x: s.x, y: s.y + 10, size: 9.5, font, color: rgb(0.09, 0.125, 0.169) });
      }
    }
  }
  return doc.save();
}
