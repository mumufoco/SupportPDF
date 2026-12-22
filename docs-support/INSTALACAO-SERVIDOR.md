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
3. **Node 20+ e nginx** no servidor (ou montar o `dist` aqui e enviar só ele).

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
