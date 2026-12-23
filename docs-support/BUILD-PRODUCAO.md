# Build de produção (endereço do Support) — conferência de 22/12/2026

Comando: `bash deploy-support/build-support.sh` (define `SITE_URL=https://pdf.supportsondagens.com.br` e
`VITE_BRAND_NAME=SupportPDF`; no Windows o `npm run build` falha na etapa `NODE_OPTIONS=`, por isso o script).

## Resultado

- Saída: `BUILD_OK`, código 0, sem erros. `npx tsc --noEmit`: código 0.
- Testes (`npx vitest run`, duas rodadas seguidas): **83 arquivos e 1.320 testes passando, 0 falhas.**
- `dist/`: 3.441 páginas HTML, 563 arquivos em `assets/`, ≈573 MB (com WASM, OCR e fontes hospedados junto).
- Páginas Support: `support-relatorio`, `-carimbos`, `-fotos`, `-compressao` presentes em `pt/`.
- Idioma padrão: `data-default-language="pt"` na home (vale para todos os navegadores; quem escolher outro idioma mantém a escolha).
- Canonical próprio (`https://pdf.supportsondagens.com.br/pt`); todas as páginas saem `noindex`
  (liberar buscadores: `ALLOW_INDEXING=true`).
- Marca Bento: 0 ocorrências no `<head>` da home; o `<head>` e o JSON-LD de todas as páginas passam por
  `scripts/support-rebrand-meta.mjs`. Resta texto de marketing do Bento escondido no corpo da home.
- Sem chamada a CDN: a política de segurança (`connect-src 'self' blob:`) bloqueia. Aparecem endereços de CDN só como
  texto em bibliotecas (embedpdf, jspdf-autotable) e na página `wasm-settings` (tela de configuração herdada do Bento).

## Falhas antigas corrigidas (linha de base limpa)

- `editcore-smoke` e `freetext-flatten`: `engine-loader.js` usava `URL.pathname` (no Windows: `/C:/...%20...`).
- `ui-text-i18n`: as isenções do scanner usam `/` e no Windows o caminho vem com `\`; scanner e extrator agora normalizam. O
  teste também ganhou 60 s de folga (leva ≈6 s).
- `compress-pdf-page` (intermitente): `vi.waitFor` esperava 1 s; agora 8 s.
- `language-redirect`: teste atualizado para a regra pt-BR padrão da Support.
