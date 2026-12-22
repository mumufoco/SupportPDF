import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { openPdf } from './pdf-open';
import { winAnsi } from './report-core';

export const READY_PHRASES = [
  'Cópia controlada',
  'Uso interno',
  'Confidencial',
  'Rascunho',
  'Não controlada',
  'Aprovado',
] as const;

export interface StampOptions {
  /** Marca d'água diagonal repetida no centro da página. */
  watermark: { enabled: boolean; text: string; opacity: number };
  /** Caixa de carimbo no canto superior esquerdo, com a data. */
  stamp: { enabled: boolean; text: string; date: string };
  /** Texto de rodapé fixo (ex.: "Support Solo Sondagens - Uso interno"). */
  footer: { enabled: boolean; text: string };
  /** Logo (PNG ou JPG) no canto superior direito. */
  logo?: { bytes: Uint8Array; kind: 'png' | 'jpg' };
}

export async function applyStamps(
  pdf: Uint8Array,
  o: StampOptions
): Promise<Uint8Array> {
  const doc = await openPdf(pdf);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const light = await doc.embedFont(StandardFonts.Helvetica);
  const logo = o.logo
    ? o.logo.kind === 'png'
      ? await doc.embedPng(o.logo.bytes)
      : await doc.embedJpg(o.logo.bytes)
    : null;

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();

    if (o.watermark.enabled && o.watermark.text.trim()) {
      const text = winAnsi(o.watermark.text.trim());
      const size = Math.min(
        80,
        ((width * 0.9) / Math.max(8, text.length)) * 1.6
      );
      const tw = font.widthOfTextAtSize(text, size);
      const angle = 45;
      const rad = (angle * Math.PI) / 180;
      page.drawText(text, {
        x: width / 2 - (tw / 2) * Math.cos(rad),
        y: height / 2 - (tw / 2) * Math.sin(rad),
        size,
        font,
        color: rgb(0.5, 0.5, 0.5),
        opacity: o.watermark.opacity,
        rotate: degrees(angle),
      });
    }

    if (o.stamp.enabled && o.stamp.text.trim()) {
      const text = winAnsi(o.stamp.text.trim().toUpperCase());
      const size = 11;
      const tw = font.widthOfTextAtSize(text, size);
      const boxW = Math.max(tw, light.widthOfTextAtSize(o.stamp.date, 8)) + 20;
      const x = 24;
      const y = height - 24 - 38;
      page.drawRectangle({
        x,
        y,
        width: boxW,
        height: 38,
        borderColor: rgb(0.122, 0.616, 0.341),
        borderWidth: 1.5,
        color: rgb(1, 1, 1),
        opacity: 0.9,
      });
      page.drawText(text, {
        x: x + 10,
        y: y + 21,
        size,
        font,
        color: rgb(0.09, 0.51, 0.29),
      });
      if (o.stamp.date) {
        page.drawText(winAnsi(o.stamp.date), {
          x: x + 10,
          y: y + 8,
          size: 8,
          font: light,
          color: rgb(0.35, 0.39, 0.45),
        });
      }
    }

    if (o.footer.enabled && o.footer.text.trim()) {
      const text = winAnsi(o.footer.text.trim());
      const size = 8;
      page.drawText(text, {
        x: (width - light.widthOfTextAtSize(text, size)) / 2,
        y: 12,
        size,
        font: light,
        color: rgb(0.35, 0.39, 0.45),
      });
    }

    if (logo) {
      const h = 28;
      const w = (logo.width / logo.height) * h;
      page.drawImage(logo, {
        x: width - 24 - w,
        y: height - 24 - h,
        width: w,
        height: h,
      });
    }
  }
  return doc.save();
}
