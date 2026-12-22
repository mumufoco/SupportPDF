import { mountTool, field, textInput, checkbox, h, formatBytes } from './ui';
import { buildReportPackage, type ReportPart } from './report-core';
import { baseName, imageToPdfBytes, todayBr } from './image-utils';

const title = textInput('', 'Ex.: Relatório de sondagem SPT - Obra Aurora');
const client = textInput('', 'Cliente');
const site = textInput('', 'Obra / local');
const author = textInput('', 'Responsável técnico');
const date = textInput(todayBr());
const cover = checkbox('Capa da Support', true);
const toc = checkbox('Sumário', true);
const nums = checkbox('Numerar páginas (“Página X de Y”)', true);
const labels = new WeakMap<File, string>();

function defaultLabel(f: File, index: number): string {
  return labels.get(f) ?? (index === 0 ? baseName(f.name) : `Anexo ${index}: ${baseName(f.name)}`);
}

mountTool({
  title: 'Pacote de relatório',
  description: 'O primeiro arquivo é o relatório; os demais são anexos, na ordem da lista. A ferramenta junta tudo com capa, sumário e numeração. PDFs e fotos (JPG/PNG) são aceitos.',
  accept: 'application/pdf,image/jpeg,image/png',
  multiple: true,
  dropLabel: 'Toque para escolher os arquivos ou arraste aqui',
  runLabel: 'Montar pacote',
  renderOptions(box) {
    const r1 = h('div', 'spt-row');
    r1.append(field('Título do relatório', title).wrap, field('Cliente', client).wrap);
    const r2 = h('div', 'spt-row');
    r2.append(field('Obra / local', site).wrap, field('Responsável', author).wrap, field('Data', date).wrap);
    box.append(r1, r2, cover.wrap, toc.wrap, nums.wrap);
  },
  renderItemExtra(file, host, ctx) {
    const idx = ctx.files.indexOf(file);
    const input = textInput(defaultLabel(file, idx), 'Nome no sumário');
    input.addEventListener('input', () => labels.set(file, input.value));
    input.setAttribute('aria-label', `Nome no sumário de ${file.name}`);
    host.append(input);
  },
  validate(files) {
    return files.length === 0 ? 'Escolha ao menos o PDF do relatório.' : null;
  },
  async run(files, progress) {
    const parts: ReportPart[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      progress(`Lendo ${f.name}…`);
      const bytes = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? new Uint8Array(await f.arrayBuffer()) : await imageToPdfBytes(f);
      parts.push({ label: labels.get(f) ?? defaultLabel(f, i), bytes });
    }
    progress('Montando o pacote…');
    const out = await buildReportPackage(
      parts,
      { title: title.value, client: client.value, site: site.value, author: author.value, date: date.value },
      { cover: cover.control.checked, toc: toc.control.checked, pageNumbers: nums.control.checked }
    );
    const blob = new Blob([out as BlobPart], { type: 'application/pdf' });
    return { blob, filename: 'pacote-relatorio.pdf', summary: `${parts.length} parte(s) reunidas, ${formatBytes(blob.size)}.` };
  },
});
