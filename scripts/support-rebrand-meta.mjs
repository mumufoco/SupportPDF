// SupportPDF: troca a marca do BentoPDF nos metadados de todas as páginas do dist
// (<head> e dados estruturados JSON-LD). O texto escondido do corpo não é tocado.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const SITE = (
  process.env.SITE_URL || 'https://pdf.supportsondagens.com.br'
).replace(/\/+$/, '');
const BRAND = process.env.VITE_BRAND_NAME || 'SupportPDF';
const NOT_OURS = /bentopdf|alam00000|thebentopdf/i;

const brand = (s) =>
  s
    .replace(/Bento\s?PDF\.com/gi, BRAND)
    .replace(/Bento PDF/g, 'Support PDF')
    .replace(/BentoPDF/g, BRAND);

function walk(node) {
  if (typeof node === 'string') {
    return brand(node.replace(/https:\/\/www\.bentopdf\.com/g, SITE));
  }
  if (Array.isArray(node)) {
    return node
      .filter((v) => !(typeof v === 'string' && NOT_OURS.test(v)))
      .map(walk);
  }
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = walk(v);
    return out;
  }
  return node;
}

function listHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listHtml(full);
    return e.name.endsWith('.html') ? [full] : [];
  });
}

let changed = 0;
for (const file of listHtml(DIST)) {
  const html = fs.readFileSync(file, 'utf8');
  const cut = html.search(/<\/head>/i);
  let head = cut === -1 ? '' : html.slice(0, cut);
  let rest = cut === -1 ? html : html.slice(cut);
  head = head
    .replace(/\s*<meta\s+name="twitter:(site|creator)"[^>]*>/gi, '')
    .replace(/(<(?:title|meta)\b[^>]*>?[^<]*)/gi, (m) =>
      /ld\+json/.test(m) ? m : brand(m)
    );
  const ld =
    /(<script[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi;
  const fixLd = (s) =>
    s.replace(ld, (_, open, body, close) => {
      try {
        return open + JSON.stringify(walk(JSON.parse(body))) + close;
      } catch {
        return open + brand(body) + close;
      }
    });
  const next = fixLd(head) + fixLd(rest);
  if (next !== html) {
    fs.writeFileSync(file, next);
    changed++;
  }
}
console.log(`Support rebrand: ${changed} páginas ajustadas.`);
