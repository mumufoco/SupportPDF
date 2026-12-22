# Sem CDN, sem telemetria, sem anúncios (itens 4b e 4c)

Conferido em 22/12/2026 no `npm run dev`: a página inicial e as ferramentas OCR, comprimir, editor,
assinatura digital, juntar e configuração WASM carregam **somente da própria origem** (aba de recursos
do navegador sem nenhuma origem externa).

## O que mudou em relação ao BentoPDF v2.8.12

| Antes (externo) | Agora |
|---|---|
| `cdn.jsdelivr.net`: PyMuPDF, Ghostscript, CoherentPDF (`wasm-provider.ts`) | `public/wasm/pymupdf/`, `public/wasm/gs/` e o `coherentpdf.browser.min.js` já existente em `public/` |
| `cdn.jsdelivr.net`: worker e núcleo do Tesseract | `public/wasm/tesseract/` (de `node_modules`) |
| `cdn.jsdelivr.net`: fontes do editor (`editor-fonts.ts`) | `public/wasm/embedpdf/` |
| `rawcdn.githack.com`: fontes do OCR (`font-mappings.ts`) | `public/wasm/ocr/fonts/` (via `font-loader.ts`) |
| `api.github.com`: contador de estrelas (`main.ts`) | desligado por padrão (`__DISABLE_GITHUB_STARS__`) |
| Anúncios (`showAds` em dev e no site oficial; `advertise.html`) | `showAds = false` no `vite.config.ts` |
| Service worker confiava no jsdelivr | lista de CDN confiável vazia |
| CSP liberava jsdelivr, githack, GitHub API, Google Fonts e qualquer imagem `https:` | CSP só `'self'` (ver abaixo) |

Os arquivos de `public/wasm/` são **gerados** por `npm run support:assets` (roda sozinho antes de
`dev` e `build`), a partir de `bentopdf-airgap-bundle/` e `node_modules/`. Ficam fora do Git.
O script não baixa nada da internet.

## Dados baixados uma vez (aprovado em 22/12/2026)

`npm run support:fetch` (versões fixas, `npm pack`, sem executar scripts) baixa para `public/wasm/`:
dados do OCR `eng` e `por` (4.0.0_best_int), fontes do editor (`@embedpdf/fonts-*@1.0.0`, ~150 MB, com CJK,
árabe e hebraico) e a fonte Latin do OCR (Noto Sans, tirada do mesmo pacote). A Inter entrou como dependência
npm (`@fontsource/inter`, OFL-1.1) e é empacotada pelo Vite.

Ainda não baixadas: fontes do OCR para idiomas não latinos (`public/wasm/ocr/fonts/`) e dados de OCR de
outros idiomas; sem elas, OCR de japonês, chinês, árabe etc. não gera a camada de texto. Pedir quando necessário.

## CSP padrão

`default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval' blob:; worker-src 'self' blob:;
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob:;
object-src 'none'; base-uri 'self'; frame-src 'self' blob:; frame-ancestors 'self'; form-action 'self'`

Com `connect-src 'self' blob:`, o navegador **não consegue enviar** conteúdo de arquivo a nenhum outro
endereço. Gerada por `scripts/generate-security-headers.mjs` e sincronizada em `.htaccess`, `vercel.json`
e `serve.json` (os testes conferem). Origens externas só entram se o operador definir `VITE_*` de propósito.
`'unsafe-eval'` e `'wasm-unsafe-eval'` continuam porque os WASM (Pyodide, Ghostscript) precisam.

## Assinatura digital: externa por natureza

- **Carimbo de tempo (TSA)**: `src/js/config/timestamp-tsa.ts` lista DigiCert, Sectigo, SSL.com, FreeTSA
  e MeSign. Um carimbo só existe se um servidor de terceiros o assinar, enviando o *hash* do documento
  (não o conteúdo). Fica **desligado na prática**: a CSP bloqueia a chamada. Para habilitar, definir
  `VITE_CORS_PROXY_URL` para um proxy próprio (o BentoPDF já traz `cloudflare/cors-proxy-worker.js`) e
  liberar o servidor escolhido. Decisão pendente do Murillo.
- **Proxy CORS do BentoPDF** (`bentopdf-cors-proxy.bentopdf.workers.dev`): só era usado nos domínios
  oficiais `bentopdf.com`; nunca na nossa instalação. Removido da lista de hosts permitidos.

## Pendências de limpeza (Fase 1)

- Páginas, `index.html` e metadados ainda citam `bentopdf.com` (canonical, og:image): não geram chamada de
  rede, mas serão trocados pela marca Support.
- `src/pages/wasm-settings.html` ainda exibe os endereços jsdelivr como exemplo.
- Blog, página "advertise" e textos de marketing do BentoPDF a retirar.
