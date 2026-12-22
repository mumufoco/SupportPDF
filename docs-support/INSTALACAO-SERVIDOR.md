# Instalação no servidor interno (Fase 3)

Endereço: `http://supportpdf.local`, só na rede interna da Support. Nada aqui é
executado sem aprovação do Murillo.

## Antes
1. **Nome na rede.** `.local` usa mDNS, que falha em alguns Windows e celulares.
   O jeito confiável é um registro DNS no roteador ou no servidor apontando
   `supportpdf.local` para o servidor interno.
2. **Chave de leitura no servidor.** Copiar `~/.ssh/supportpdf_server_deploy`
   (privada) para o servidor, com permissão 600, e criar o apelido
   `github.com-supportpdf` no `~/.ssh/config` dele. A pública já está cadastrada
   como deploy key somente leitura.
3. **Servidor real (aaPanel, Ubuntu 24.04, nginx 1.30).** Publicado em 22/12/2026 com build feito no computador e envio por `tar` via SSH para `/www/wwwroot/supportpdf.local/{dist,conf}`; site em `/www/server/panel/vhost/nginx/supportpdf.local.conf`. No Git Bash use `MSYS_NO_PATHCONV=1` ao gerar o site.

## Passos
```sh
git clone git@github.com-supportpdf:mumufoco/SupportPDF.git /var/www/supportpdf/src
cd /var/www/supportpdf/src
npm ci
npm run support:fetch     # dados de OCR e fontes (uma vez; precisa de internet)
npm run build             # gera dist/ e os security-headers*.conf
mkdir -p ../conf && cp security-headers*.conf ../conf/
rsync -a --delete dist/ ../dist/
node deploy-support/gerar-vhost.mjs /var/www/supportpdf/dist 192.168.0.0/16
cp deploy-support/supportpdf.nginx.conf /etc/nginx/conf.d/supportpdf.conf
nginx -t && systemctl reload nginx
```

## Conferência
- `curl -I http://supportpdf.local/pt/` responde 200 com `Content-Security-Policy`.
- De fora da rede interna, a resposta é 403.
- Abrir uma ferramenta e conferir no navegador que não há chamada externa.

## Atualizar
`git pull && npm ci && npm run build && rsync -a --delete dist/ ../dist/`

## Endereço definitivo (22/12/2026)
`https://pdf.supportsondagens.com.br`. O site já existia no aaPanel (vazio) com
certificado Let's Encrypt, que foi aproveitado; a conf dele foi substituída por
`deploy-support/pdf-https.conf` (backup em `/root/pdf.supportsondagens.com.br.conf.bak-20261222`).
`supportpdf.local` continua respondendo por HTTP como nome alternativo.
O nome resolve publicamente para o IP do servidor; o nginx só aceita a rede
interna (`allow`/`deny`). Ao editar esse site pelo painel do aaPanel, a conf
será regerada: reaplique com `deploy-support/gerar-vhost.mjs`.
