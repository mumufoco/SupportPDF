import { PDFDocument } from 'pdf-lib';

export interface JpegResult { jpeg: Uint8Array; width: number; height: number }

/** Lê uma imagem (respeitando a rotação do celular), reduz e converte em JPEG. */
export async function fileToJpeg(file: Blob, maxDim: number, quality: number): Promise<JpegResult> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const width = Math.max(1, Math.round(bmp.width * scale));
  const height = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, width, height);
  g.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
  if (!blob) throw new Error('Não foi possível converter a imagem.');
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width, height };
}

/** Uma imagem vira um PDF de 1 página A4 (para entrar como anexo do relatório). */
export async function imageToPdfBytes(file: Blob): Promise<Uint8Array> {
  const { jpeg, width, height } = await fileToJpeg(file, 2400, 0.85);
  const doc = await PDFDocument.create();
  const img = await doc.embedJpg(jpeg);
  const landscape = width > height;
  const page = doc.addPage(landscape ? [841.89, 595.28] : [595.28, 841.89]);
  const { width: pw, height: ph } = page.getSize();
  const m = 28;
  const s = Math.min((pw - m * 2) / width, (ph - m * 2) / height);
  page.drawImage(img, { x: (pw - width * s) / 2, y: (ph - height * s) / 2, width: width * s, height: height * s });
  return doc.save();
}

export function baseName(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}

export function todayBr(): string {
  return new Date().toLocaleDateString('pt-BR');
}
