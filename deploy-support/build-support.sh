#!/usr/bin/env bash
# Build do SupportPDF (no Windows o "npm run build" falha na etapa NODE_OPTIONS=).
# SITE_URL faz canonical, og:url e sitemap apontarem para o site da Support e marca
# tudo como noindex (a Support não quer aparecer em buscadores; ALLOW_INDEXING=true libera).
set -e
# Git Bash (Windows) converte valores que começam com / em caminhos do Windows (ex.: /tsa-proxy vira C:/Program Files/Git/tsa-proxy).
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'
export NODE_OPTIONS=--max-old-space-size=3072
export SITE_URL=https://pdf.supportsondagens.com.br
export VITE_BRAND_NAME=SupportPDF
# Carimbo de tempo: só liga quando o proxy do servidor estiver instalado
# (docs-support/CARIMBO-DE-TEMPO.md). Sem isto a tela mostra "indisponível".
if [ "${TSA_PROXY:-0}" = "1" ]; then
  export VITE_CORS_PROXY_URL=/tsa-proxy
fi
node scripts/support-prepare-assets.mjs
node scripts/generate-blog.mjs
node scripts/generate-static-tool-links.mjs
npx tsc
npx vite build
node scripts/enhance-seo-pages.mjs
node scripts/generate-i18n-pages.mjs
node scripts/support-replace-marketing.mjs
node scripts/support-rebrand-meta.mjs
node scripts/generate-sitemap.mjs
node scripts/generate-security-headers.mjs
node scripts/apply-indexing-policy.mjs
node scripts/compress-static-assets.mjs
if [ "${TSA_PROXY:-0}" = "1" ]; then
  grep -rlE 'Program Files/Git|file:///' dist/assets/digital-sign-pdf-*.js >/dev/null 2>&1 && { echo 'ERRO: caminho do Windows embutido no proxy do carimbo'; exit 1; }
  grep -rl '/tsa-proxy' dist/assets/digital-sign-pdf-*.js >/dev/null 2>&1 || { echo 'ERRO: /tsa-proxy nao foi embutido'; exit 1; }
fi
echo BUILD_OK
