// SupportPDF: tira do dist o marketing do BentoPDF que o menu Support só escondia e
// troca as páginas institucionais do Bento (sobre, contato, licenciamento, privacidade,
// termos, FAQ, blog) por um redirecionamento para a página "Sobre e licença" da Support.
// Os avisos exigidos pela AGPL ficam na página Sobre e no rodapé Support.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const SITE = (
  process.env.SITE_URL || 'https://pdf.supportsondagens.com.br'
).replace(/\/+$/, '');
const INSTITUTIONAL = [
  'about',
  'contact',
  'licensing',
  'privacy',
  'terms',
  'faq',
];
const MARKETING_SELECTORS = [
  '#donation-ribbon',
  '#features-section',
  '#security-compliance-section',
  '#testimonials-section',
  '#faq-accordion',
  '#ads-section',
];

function listHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listHtml(full);
    return e.name.endsWith('.html') ? [full] : [];
  });
}

function redirectPage(target) {
  const url = `${SITE}${target}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>SupportPDF</title>
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=${target}">
<link rel="canonical" href="${url}">
</head>
<body><p>Esta página foi substituída. <a href="${target}">Continuar</a>.</p></body>
</html>
`;
}

const langDirs = fs
  .readdirSync(DIST, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^[a-z]{2}(-[A-Z]{2})?$/.test(e.name))
  .map((e) => e.name);

let redirected = 0;
for (const scope of ['', ...langDirs]) {
  const base = scope ? `/${scope}` : '';
  for (const slug of INSTITUTIONAL) {
    const file = path.join(DIST, scope, `${slug}.html`);
    if (!fs.existsSync(file)) continue;
    fs.writeFileSync(file, redirectPage(`${base}/support-sobre`));
    redirected++;
  }
}
const blogDir = path.join(DIST, 'blog');
if (fs.existsSync(blogDir)) {
  for (const file of listHtml(blogDir)) {
    fs.writeFileSync(file, redirectPage('/'));
    redirected++;
  }
}

let cleaned = 0;
for (const file of listHtml(DIST)) {
  const html = fs.readFileSync(file, 'utf8');
  if (
    !html.includes('id="testimonials-section"') &&
    !html.includes('id="donation-ribbon"')
  )
    continue;
  const dom = new JSDOM(html);
  const { document } = dom.window;
  for (const sel of MARKETING_SELECTORS)
    document.querySelectorAll(sel).forEach((n) => n.remove());
  for (const s of document.querySelectorAll(
    'script[type="application/ld+json"]'
  )) {
    let data;
    try {
      data = JSON.parse(s.textContent || '');
    } catch {
      continue;
    }
    if (data && data['@type'] === 'FAQPage') {
      s.remove();
      continue;
    }
    const org = data && data['@type'] === 'Organization' ? data : null;
    if (org && org.contactPoint) {
      org.contactPoint.url = `${SITE}/support-sobre`;
      s.textContent = JSON.stringify(data);
    }
  }
  const doctype = html.match(/^<!doctype[^>]*>/i)?.[0] ?? '<!doctype html>';
  fs.writeFileSync(file, `${doctype}\n${document.documentElement.outerHTML}\n`);
  cleaned++;
}
console.log(
  `Support marketing: ${redirected} páginas do Bento redirecionadas, ${cleaned} páginas iniciais limpas.`
);
