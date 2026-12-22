import { mountTool, field, select, textInput, checkbox, h, formatBytes } from './ui';
import { applyStamps, READY_PHRASES } from './stamps-core';
import { baseName, todayBr } from './image-utils';
import logoUrl from '../brand/logo.svg?url';

const phraseOpts: Array<[string, string]> = [...READY_PHRASES.map((p) => [p, p] as [string, string]), ['__outra', 'Outra frase…']];
const phrase = select(phraseOpts, 'Cópia controlada');
const custom = textInput('', 'Digite a frase');
custom.hidden = true;
const wm = checkbox('Marca d’água diagonal com a frase', true);
const opacity = select([['0.12', 'Suave'], ['0.22', 'Média'], ['0.35', 'Forte']], '0.12');
const stamp = checkbox('Carimbo no canto superior esquerdo (com a data)', false);
const footer = checkbox('Rodapé padrão', true);
const footerText = textInput('Support Solo Sondagens - uso interno', '');
const logo = checkbox('Logo da Support no canto superior direito', true);

function currentPhrase(): string {
  return phrase.value === '__outra' ? custom.value : phrase.value;
}

/** Rasteriza o logo SVG da Support em PNG (o pdf-lib não lê SVG). */
async function logoPng(): Promise<Uint8Array> {
  const img = new Image();
  img.src = logoUrl;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  c.getContext('2d')!.drawImage(img, 0, 0, 256, 256);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('Falha ao preparar o logo.');
  return new Uint8Array(await blob.arrayBuffer());
}

mountTool({
  title: 'Carimbos e marca d’água',
  description: 'Aplique em todas as páginas o padrão da Support: frase pronta em marca d’água ou carimbo, rodapé e logo.',
  accept: 'application/pdf',
  multiple: false,
  dropLabel: 'Toque para escolher o PDF ou arraste aqui',
  runLabel: 'Aplicar ao PDF',
  renderOptions(box) {
    phrase.addEventListener('change', () => (custom.hidden = phrase.value !== '__outra'));
    const r = h('div', 'spt-row');
    r.append(field('Frase', phrase).wrap, field('Intensidade da marca d’água', opacity).wrap);
    box.append(r, custom, wm.wrap, stamp.wrap, footer.wrap, field('Texto do rodapé', footerText).wrap, logo.wrap);
  },
  validate() {
    if ((wm.control.checked || stamp.control.checked) && !currentPhrase().trim()) return 'Digite a frase do carimbo.';
    if (!wm.control.checked && !stamp.control.checked && !footer.control.checked && !logo.control.checked) return 'Marque ao menos uma opção.';
    return null;
  },
  async run(files, progress) {
    const file = files[0];
    progress('Aplicando…');
    const bytes = await applyStamps(new Uint8Array(await file.arrayBuffer()), {
      watermark: { enabled: wm.control.checked, text: currentPhrase(), opacity: Number(opacity.value) },
      stamp: { enabled: stamp.control.checked, text: currentPhrase(), date: todayBr() },
      footer: { enabled: footer.control.checked, text: footerText.value },
      logo: logo.control.checked ? { bytes: await logoPng(), kind: 'png' } : undefined,
    });
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
    return { blob, filename: `${baseName(file.name)}-carimbado.pdf`, summary: `Pronto, ${formatBytes(blob.size)}.` };
  },
});
