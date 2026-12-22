#!/usr/bin/env node
// SupportPDF: prepara em public/wasm/ tudo o que o BentoPDF buscaria em CDNs,
// usando só arquivos já presentes no repositório (bentopdf-airgap-bundle/) e em
// node_modules/. Não baixa nada da internet. Idempotente. Saída ignorada pelo Git.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'wasm');
const bundle = join(root, 'bentopdf-airgap-bundle');

function findTgz(prefix) {
  const f = readdirSync(bundle).find(
    (n) => n.startsWith(prefix) && n.endsWith('.tgz')
  );
  if (!f) throw new Error(`Faltando ${prefix}*.tgz em bentopdf-airgap-bundle/`);
  return join(bundle, f);
}

function extract(tgz, subdir, dest) {
  mkdirSync(join(root, 'node_modules', '.cache'), { recursive: true });
  const tmp = mkdtempSync(join(root, 'node_modules', '.cache', 'support-assets-'));
  try {
    // caminhos relativos: o tar do Git Bash confunde 'C:' com nome de máquina
    execFileSync('tar', ['-xzf', basename(tgz), '-C', relative(bundle, tmp).replaceAll('\\', '/')], { cwd: bundle, stdio: 'inherit' });
    rmSync(dest, { recursive: true, force: true });
    mkdirSync(dest, { recursive: true });
    cpSync(join(tmp, 'package', subdir), dest, { recursive: true });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const done = [];
const missing = [];

extract(findTgz('bentopdf-pymupdf-wasm-'), '.', join(out, 'pymupdf'));
done.push('wasm/pymupdf');
extract(findTgz('bentopdf-gs-wasm-'), 'assets', join(out, 'gs'));
done.push('wasm/gs');

// Tesseract (worker e núcleo vêm de node_modules)
const tessDir = join(out, 'tesseract');
mkdirSync(join(tessDir, 'core'), { recursive: true });
cpSync(
  join(root, 'node_modules', 'tesseract.js', 'dist', 'worker.min.js'),
  join(tessDir, 'worker.min.js')
);
const coreSrc = join(root, 'node_modules', 'tesseract.js-core');
for (const n of readdirSync(coreSrc)) {
  if (/^tesseract-core.*\.(js|wasm)$/.test(n)) {
    cpSync(join(coreSrc, n), join(tessDir, 'core', n));
  }
}
done.push('wasm/tesseract (worker + core)');

// Dados que NÃO estão no repositório e exigem download aprovado
const langDir = join(tessDir, 'lang');
mkdirSync(langDir, { recursive: true });
for (const l of ['eng', 'por']) {
  if (!existsSync(join(langDir, `${l}.traineddata.gz`))) {
    missing.push(`wasm/tesseract/lang/${l}.traineddata.gz (idioma do OCR)`);
  }
}
if (!existsSync(join(out, 'embedpdf'))) {
  missing.push('wasm/embedpdf/ (fontes do editor de PDF, pacotes @embedpdf/fonts-*)');
}
if (!existsSync(join(out, 'ocr', 'fonts'))) {
  missing.push('wasm/ocr/fonts/ (fontes do OCR para idiomas não latinos)');
}

console.log('[support-assets] prontos:', done.join(', '));
if (missing.length) {
  console.warn('[support-assets] AINDA FALTAM (precisam de download aprovado):');
  for (const m of missing) console.warn('  - ' + m);
}
