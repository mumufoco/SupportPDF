/**
 * Confere se a compressão não apagou o conteúdo: renderiza algumas páginas do
 * original e do resultado e compara a quantidade de "tinta". Foi criado depois
 * de um laudo escaneado ficar com páginas em branco no perfil WhatsApp.
 */

/** Páginas amostradas: primeira, última e algumas no meio (até 6). */
export function samplePages(total: number): number[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  const pick = new Set([1, total, Math.round(total / 2)]);
  for (let k = 1; k <= 3; k++)
    pick.add(Math.max(1, Math.min(total, Math.round((total * k) / 4))));
  return [...pick].sort((a, b) => a - b);
}

/** Percentual de pixels escuros por página amostrada. */
export type InkProfile = number[];

/**
 * O resultado "apagou" conteúdo se alguma página que tinha tinta relevante no
 * original ficou com menos de 25% dela (e quase vazia) no resultado.
 */
export function looksBlanked(
  original: InkProfile,
  result: InkProfile
): boolean {
  return original.some(
    (o, i) => o >= 1 && (result[i] ?? 0) < Math.max(0.3, o * 0.25)
  );
}

async function inkOf(
  bytes: ArrayBuffer,
  pages: number[]
): Promise<{ total: number; ink: InkProfile }> {
  await import('../../js/utils/setup-pdf-worker.js');
  const pdfjs = await import('pdfjs-dist');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) })
    .promise;
  const ink: InkProfile = [];
  for (const n of pages) {
    if (n > doc.numPages) {
      ink.push(0);
      continue;
    }
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: g, viewport: vp, canvas }).promise;
    const px = g.getImageData(0, 0, canvas.width, canvas.height).data;
    let dark = 0;
    for (let k = 0; k < px.length; k += 4) if (px[k] < 200) dark++;
    ink.push((dark / (px.length / 4)) * 100);
  }
  const total = doc.numPages;
  await doc.destroy();
  return { total, ink };
}

/** Verdadeiro se o resultado parece ter perdido conteúdo visível. */
export async function compressionBlankedPages(
  original: ArrayBuffer,
  result: ArrayBuffer
): Promise<boolean> {
  const probe = await inkOf(original, [1]);
  const pages = samplePages(probe.total);
  const [o, r] = await Promise.all([
    inkOf(original, pages),
    inkOf(result, pages),
  ]);
  return looksBlanked(o.ink, r.ink);
}
