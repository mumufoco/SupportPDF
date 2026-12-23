import { HYPER_PRESETS, normalizeHyperOptions } from 'hyper-compress-wasm';
import {
  cancelHyper,
  compressWithHyper,
  targetSizeToBytes,
} from '../../js/utils/compress.js';
import { PROFILES } from './profiles';
import { mountTool, field, select, h, formatBytes, TimeoutError } from './ui';
import { baseName } from './image-utils';
import { compressionBlankedPages } from './verify-output';
import { levelsToTry } from './level-fallback';

/** Depois disso a compressão é interrompida (arquivos escaneados grandes). */
export const COMPRESSION_TIME_LIMIT_MS = 3 * 60 * 1000;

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
  async run(files, progress, signal) {
    const file = files[0];
    const key = profile.value;
    const p = PROFILES[key];
    const targetBytes = target.value
      ? targetSizeToBytes(Number(target.value), 'mb')
      : undefined;
    const started = Date.now();
    let timedOut = false;
    const limitMin = Math.round(COMPRESSION_TIME_LIMIT_MS / 60000);
    const tick = setInterval(() => {
      const secs = Math.round((Date.now() - started) / 1000);
      progress(
        `Comprimindo… ${secs} s (limite de ${limitMin} min). Arquivos escaneados e grandes demoram; você pode cancelar.`
      );
      if (Date.now() - started >= COMPRESSION_TIME_LIMIT_MS) {
        timedOut = true;
        cancelHyper('Tempo esgotado.');
      }
    }, 1000);
    const onAbort = () => cancelHyper('Cancelado.');
    signal.addEventListener('abort', onAbort);
    progress(`Comprimindo… (limite de ${limitMin} min)`);
    const original = await file.arrayBuffer();
    const levels = levelsToTry(p.level);
    let res: Awaited<ReturnType<typeof compressWithHyper>> | null = null;
    let usedLevel = p.level;
    try {
      for (const level of levels) {
        usedLevel = level;
        const attempt = await compressWithHyper(original.slice(0), {
          options: normalizeHyperOptions(HYPER_PRESETS[level]),
          targetSizeBytes: targetBytes,
        });
        if (signal.aborted) throw new Error('Cancelado.');
        if (attempt.signed) {
          throw new Error(
            'O PDF tem assinatura digital; comprimir a invalidaria. Ele foi mantido como está.'
          );
        }
        progress('Conferindo se o conteúdo das páginas foi preservado…');
        const bytes = (attempt.data as Uint8Array).slice()
          .buffer as ArrayBuffer;
        if (!(await compressionBlankedPages(original, bytes))) {
          res = attempt;
          break;
        }
        if (level !== levels[levels.length - 1]) {
          progress(
            'O nível escolhido apagava imagens deste PDF; tentando um nível mais forte…'
          );
        }
      }
    } catch (e) {
      if (timedOut) {
        throw new TimeoutError(
          `A compressão passou de ${limitMin} minutos e foi interrompida. Isso é comum em PDFs escaneados e grandes. O original foi mantido: use o perfil Arquivo ou envie o PDF sem comprimir.`
        );
      }
      throw e;
    } finally {
      clearInterval(tick);
      signal.removeEventListener('abort', onAbort);
    }
    if (!res) {
      throw new Error(
        'A compressão apagou conteúdo das páginas em todos os níveis (comum em documentos escaneados). O original foi mantido: use o PDF sem comprimir.'
      );
    }
    const stronger =
      usedLevel !== p.level
        ? ' Foi usado um nível de compressão mais forte, porque o do perfil escolhido apagava imagens deste PDF.'
        : '';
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
      summary: `${formatBytes(file.size)} → ${formatBytes(blob.size)} (${saved >= 0 ? `-${saved}` : `+${-saved}`}%).${miss}${stronger}`,
    };
  },
});
