# Segurança

## Como relatar uma vulnerabilidade

**Não abra uma issue pública.** Relate em particular pelo GitHub:

<https://github.com/mumufoco/SupportPDF/security/advisories/new>
(aba _Security_ do repositório, botão "Report a vulnerability").

Informe a versão (o commit), os passos para reproduzir, o que você esperava e o que aconteceu.
Se preferir, fale com a Support Solo Sondagens pelo site
[supportsondagens.com.br](https://supportsondagens.com.br).

Problemas que estejam no BentoPDF (o projeto de origem) também podem ser relatados a eles, em
<https://github.com/alam00000/bentopdf/security/advisories/new>.

## Como o Support PDF protege os arquivos

- Tudo roda no navegador: os PDFs **não são enviados a nenhum servidor**. Detalhes em
  [`docs-support/SEM-CDN-E-TELEMETRIA.md`](docs-support/SEM-CDN-E-TELEMETRIA.md).
- Sem CDN, sem telemetria e sem anúncios; as bibliotecas e fontes são servidas pelo próprio site.
- O site publica cabeçalhos de segurança (CSP, `X-Content-Type-Options`, `Cross-Origin-*`), gerados por
  `scripts/generate-security-headers.mjs`.
- A ponte para um servidor futuro (OCR e Office) vem **desligada**; só passa a falar com um endereço se
  ele for configurado no build (`VITE_SUPPORT_SERVER_URL`), e esse endereço é o único acrescentado à CSP.
  Ver [`docs-support/BACKEND-HIBRIDO.md`](docs-support/BACKEND-HIBRIDO.md).
- PDFs com assinatura digital não são comprimidos, para não invalidar a assinatura.

## Instalação em servidor

Ao servir o site, use HTTPS, restrinja o acesso à rede que precisa dele e mantenha o servidor web
atualizado. Um exemplo de configuração do nginx está em [`nginx.conf`](nginx.conf) e em
[`deploy-support/`](deploy-support/); o passo a passo está em
[`docs-support/INSTALACAO-SERVIDOR.md`](docs-support/INSTALACAO-SERVIDOR.md).
