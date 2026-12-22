#!/usr/bin/env node
// SupportPDF: baixa UMA VEZ (npm pack, versões fixas, sem executar scripts) os
// dados que o BentoPDF buscaria em CDNs e os coloca em public/wasm/ (fora do Git):
//   - dados do OCR (eng, por)        -> public/wasm/tesseract/lang/
//   - fontes do editor (@embedpdf)   -> public/wasm/embedpdf/
//   - fonte Latin do OCR (Noto Sans) -> public/wasm/ocr/fonts/
// Uso: npm run support:fetch   (precisa de internet; depois tudo roda offline)
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'wasm');
const cache = join(root, 'node_modules', '.cache');
mkdirSync(cache, { recursive: true });
const work = mkdtempSync(join(cache, 'support-fetch-'));

const OCR_LANGS = ['eng', 'por'];
const EMBED_FONTS = ['jp', 'kr', 'sc', 'tc', 'arabic', 'hebrew', 'latin'];
const rel = (p) => relative(work, p).replaceAll('\\', '/');

function pack(spec) {
  const name = execSync(`npm pack ${spec} --ignore-scripts --silent`, {
    cwd: work,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .pop();
  const dir = join(work, name.replace(/\.tgz$/, ''));
  mkdirSync(dir, { recursive: true });
  // caminhos relativos: o tar do Git Bash confunde 'C:' com nome de máquina
  execSync(`tar -xzf ${name} -C ${basename(dir)}`, { cwd: work });
  return join(dir, 'package');
}

try {
  for (const l of OCR_LANGS) {
    const dest = join(out, 'tesseract', 'lang');
    mkdirSync(dest, { recursive: true });
    const p = pack(`@tesseract.js-data/${l}`);
    cpSync(
      join(p, '4.0.0_best_int', `${l}.traineddata.gz`),
      join(dest, `${l}.traineddata.gz`)
    );
  }
  for (const f of EMBED_FONTS) {
    const p = pack(`@embedpdf/fonts-${f}@1.0.0`);
    const dest = join(out, 'embedpdf', `fonts-${f}@1.0.0`, 'fonts');
    mkdirSync(dest, { recursive: true });
    cpSync(join(p, 'fonts'), dest, { recursive: true });
    if (f === 'latin') {
      const ocr = join(out, 'ocr', 'fonts');
      mkdirSync(ocr, { recursive: true });
      cpSync(join(p, 'fonts', 'NotoSans-Regular.ttf'), join(ocr, 'NotoSans-Regular.ttf'));
    }
  }
  console.log('[support-fetch] pronto em public/wasm/');
} finally {
  rmSync(work, { recursive: true, force: true });
}
