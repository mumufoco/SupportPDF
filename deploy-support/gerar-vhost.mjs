// Gera o arquivo de site do nginx do servidor interno a partir do nginx.conf do
// projeto (que já traz as regras de idioma, cache e wasm). Uso:
//   node deploy-support/gerar-vhost.mjs [raiz-do-site] [rede-permitida]
// Padrões: /var/www/supportpdf/dist e 192.168.0.0/16. Só rede interna.
import { readFileSync, writeFileSync } from 'node:fs';

const root = process.argv[2] || '/var/www/supportpdf/dist';
const conf = root.replace(/\/dist\/?$/, '') + '/conf';
const lan = process.argv[3] || '192.168.0.0/16';
const src = readFileSync('nginx.conf', 'utf8');
const start = src.indexOf('    server {');
if (start < 0) throw new Error('bloco server não encontrado em nginx.conf');
let block = src.slice(start, src.lastIndexOf('}')).trimEnd();

block = block
  .replace(/\n\s*listen[^\n]*;/g, '')
  .replace(/server_name\s+[^;]+;/, `listen 80;\n        types { application/javascript mjs; }\n        server_name supportpdf.local;\n        allow ${lan};\n        allow 127.0.0.1;\n        deny all;`)
  .replace(/root\s+[^;]+;/, `root ${root};`)
  .replaceAll('/etc/nginx/security-headers', `${conf}/security-headers`)
  .replace(/include \/etc\/nginx\/tmp\/noindex\*\.conf;/g, 'add_header X-Robots-Tag "noindex, nofollow" always;')

writeFileSync('deploy-support/supportpdf.nginx.conf', `# Gerado por deploy-support/gerar-vhost.mjs. Não edite à mão.\n${block}\n`);
console.log('ok: deploy-support/supportpdf.nginx.conf');
