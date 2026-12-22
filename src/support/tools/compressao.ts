import { HYPER_PRESETS, normalizeHyperOptions } from 'hyper-compress-wasm';
import {
  compressWithHyper,
  targetSizeToBytes,
} from '../../js/utils/compress.js';
import { PROFILES } from './profiles';
import { mountTool, field, select, h, formatBytes } from './ui';
import { baseName } from './image-utils';
import { compressionBlankedPages } from './verify-output';

const profile = select(
  Object.entries(PROFILES).map(([k, p]) => [k, p.label] as [string, string]),
  'email'
);
const target = h('input', 'spt-input');
target.type = 'number';
target.min = '0.1';
target.step = '0.1';
const hint = h('p', 'spt-hint');

function syncProfile() {
  const p = PROFILES[profile.value];
  target.value = p.target === null ? '' : String(p.target);
  target.placeholder = p.target === null ? 'sem alvo' : '';
  hint.textContent = p.hint;
}

mountTool({
  title: 'Compressão por perfil',
  description:
    'Escolha para onde o PDF vai (e-mail, WhatsApp ou arquivo). O tamanho-alvo é o limite em MB que a ferramenta tenta alcançar.',
  accept: 'application/pdf',
  multiple: false,
  dropLabel: 'Toque para escolher o PDF ou arraste aqui',
  runLabel: 'Comprimir',
  renderOptions(box) {
    profile.addEventListener('change', syncProfile);
    syncProfile();
    const row = h('div', 'spt-row');
    row.append(
      field('Perfil', profile).wrap,
      field('Tamanho-alvo (MB, opcional)', target).wrap
    );
    box.append(row, hint);
  },
  async run(files, progress) {
    const file = files[0];
    const key = profile.value;
    const p = PROFILES[key];
    const options = normalizeHyperOptions(HYPER_PRESETS[p.level]);
    const targetBytes = target.value
      ? targetSizeToBytes(Number(target.value), 'mb')
      : undefined;
    progress('Comprimindo… arquivos grandes podem levar um minuto.');
    const res = await compressWithHyper(await file.arrayBuffer(), {
      options,
      targetSizeBytes: targetBytes,
    });
    if (res.signed) {
      throw new Error(
        'O PDF tem assinatura digital; comprimir a invalidaria. Ele foi mantido como está.'
      );
    }
    progress('Conferindo se nenhuma página ficou em branco…');
    const original = await file.arrayBuffer();
    const resultBytes = (res.data as Uint8Array).slice().buffer as ArrayBuffer;
    if (await compressionBlankedPages(original, resultBytes)) {
      throw new Error(
        'A compressão deixou páginas em branco neste arquivo (comum em documentos escaneados). O original foi mantido: tente o perfil Arquivo ou use o PDF sem comprimir.'
      );
    }
    const blob = new Blob([res.data as BlobPart], { type: 'application/pdf' });
    const saved =
      file.size > 0 ? Math.round((1 - blob.size / file.size) * 100) : 0;
    const miss =
      targetBytes && blob.size > targetBytes
        ? ' Não foi possível chegar ao tamanho-alvo sem estragar o conteúdo.'
        : '';
    return {
      blob,
      filename: `${baseName(file.name)}-${key}.pdf`,
      summary: `${formatBytes(file.size)} → ${formatBytes(blob.size)} (${saved >= 0 ? `-${saved}` : `+${-saved}`}%).${miss}`,
    };
  },
});
