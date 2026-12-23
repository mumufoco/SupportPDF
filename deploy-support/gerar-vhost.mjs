// Gera os arquivos de site do nginx do servidor interno a partir do nginx.conf
// do projeto (regras de idioma, cache e wasm). Uso:
//   node deploy-support/gerar-vhost.mjs [raiz-do-site] [rede-permitida] [dominio]
// Padrões: /www/wwwroot/supportpdf.local/dist, acesso aberto ("todos"; passe uma rede, ex. 192.168.0.0/16, para restringir) e
// pdf.supportsondagens.com.br. Saídas em deploy-support/:
//   supportpdf.local.conf  -> http, nome supportpdf.local
//   pdf-https.conf         -> https (certificado do aaPanel) + redirecionamento
// No Git Bash do Windows, rode com MSYS_NO_PATHCONV=1 para não alterar /www/...
import { readFileSync, writeFileSync } from 'node:fs';

const root = process.argv[2] || '/www/wwwroot/supportpdf.local/dist';
const lan = process.argv[3] || 'todos';
const domain = process.argv[4] || 'pdf.supportsondagens.com.br';
// 'todos' deixa o site aberto (interno e externo); qualquer outro valor restringe à rede informada.
const access =
  lan === 'todos'
    ? ''
    : `\n        allow ${lan};\n        allow 127.0.0.1;\n        deny all;`;
const conf = root.replace(/\/dist\/?$/, '') + '/conf';
const cert = `/www/server/panel/vhost/cert/${domain}`;
// TSA_PROXY=1: inclui o trecho do proxy de carimbo de tempo (docs-support/CARIMBO-DE-TEMPO.md).
const tsaProxy =
  process.env.TSA_PROXY === '1'
    ? `\n        include ${conf}/tsa-proxy.conf;`
    : '';

const src = readFileSync('nginx.conf', 'utf8');
const start = src.indexOf('    server {');
if (start < 0) throw new Error('bloco server não encontrado em nginx.conf');
const full = src.slice(start, src.lastIndexOf('}')).trimEnd();

function make(listen, name, extra = '') {
  return full
    .replace(/\n\s*listen[^\n]*;/g, '')
    .replace(
      /server_name\s+[^;]+;/,
      `${listen}\n        include /www/server/nginx/conf/mime.types;\n        types { application/javascript mjs; }\n        server_name ${name};${access}${extra}`
    )
    .replace(/root\s+[^;]+;/, `root ${root};`)
    .replaceAll('/etc/nginx/security-headers', `${conf}/security-headers`)
    .replace(
      /include \/etc\/nginx\/tmp\/noindex\*\.conf;/g,
      'add_header X-Robots-Tag "noindex, nofollow" always;'
    );
}

const head = '# Gerado por deploy-support/gerar-vhost.mjs. Não edite à mão.\n';
writeFileSync(
  'deploy-support/supportpdf.local.conf',
  head + make('listen 80;', 'supportpdf.local') + '\n'
);

const ssl = `
        listen 443 ssl;
        listen [::]:443 ssl;
        http2 on;
        ssl_certificate ${cert}/fullchain.pem;
        ssl_certificate_key ${cert}/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        include /www/server/panel/vhost/nginx/well-known/${domain}.conf;${tsaProxy}`;
const redirect = `    server {\n        listen 80;\n        listen [::]:80;\n        server_name ${domain};\n        include /www/server/panel/vhost/nginx/well-known/${domain}.conf;\n        location / { return 301 https://$host$request_uri; }\n    }\n`;
writeFileSync(
  'deploy-support/pdf-https.conf',
  head + redirect + make('', domain, ssl) + '\n'
);
console.log('ok: deploy-support/supportpdf.local.conf e pdf-https.conf');
