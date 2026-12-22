import { mountTool, field, select, textInput, h, formatBytes } from './ui';
import { fileToJpeg, todayBr } from './image-utils';
import { buildPhotoPdf, type PhotoItem } from './photos-core';

const title = textInput('', 'Ex.: Obra Residencial Aurora, furo SP-03');
const date = textInput(todayBr());
const perPage = select([['1', '1 foto por folha'], ['2', '2 fotos por folha'], ['4', '4 fotos por folha'], ['6', '6 fotos por folha']], '4');
const quality = select(
  [
    ['whatsapp', 'WhatsApp (leve)'],
    ['normal', 'Normal'],
    ['alta', 'Alta qualidade'],
  ],
  'whatsapp'
);
const captions = new WeakMap<File, string>();
const Q: Record<string, [number, number]> = { whatsapp: [1280, 0.68], normal: [1800, 0.8], alta: [2600, 0.88] };

mountTool({
  title: 'Fotos de campo para PDF',
  description: 'Junte as fotos da visita em PDF, na ordem que você definir, com legenda em cada uma. As imagens são reduzidas para o PDF ficar leve.',
  accept: 'image/jpeg,image/png,image/webp',
  multiple: true,
  dropLabel: 'Toque para escolher as fotos ou arraste aqui',
  runLabel: 'Gerar PDF',
  renderOptions(box) {
    const r1 = h('div', 'spt-row');
    r1.append(field('Título', title).wrap, field('Data', date).wrap);
    const r2 = h('div', 'spt-row');
    r2.append(field('Fotos por folha', perPage).wrap, field('Qualidade', quality).wrap);
    box.append(r1, r2, h('p', 'spt-hint', 'Use ↑ e ↓ para ordenar. Fotos de celular saem na posição certa.'));
  },
  renderItemExtra(file, host, ctx) {
    const cap = textInput(captions.get(file) ?? '', 'Legenda (opcional)');
    cap.addEventListener('input', () => captions.set(file, cap.value));
    cap.setAttribute('aria-label', `Legenda de ${file.name}`);
    void ctx;
    host.append(cap);
  },
  validate(files) {
    return files.length === 0 ? 'Escolha ao menos uma foto.' : null;
  },
  async run(files, progress) {
    const [maxDim, q] = Q[quality.value];
    const photos: PhotoItem[] = [];
    for (let i = 0; i < files.length; i++) {
      progress(`Preparando foto ${i + 1} de ${files.length}…`);
      const j = await fileToJpeg(files[i], maxDim, q);
      photos.push({ ...j, caption: captions.get(files[i]) ?? '' });
    }
    progress('Montando o PDF…');
    const bytes = await buildPhotoPdf(photos, {
      perPage: Number(perPage.value) as 1 | 2 | 4 | 6,
      title: title.value,
      date: date.value,
    });
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
    return {
      blob,
      filename: 'fotos-de-campo.pdf',
      summary: `${files.length} foto(s) em ${Math.ceil(files.length / Number(perPage.value))} página(s), ${formatBytes(blob.size)}.`,
    };
  },
});
