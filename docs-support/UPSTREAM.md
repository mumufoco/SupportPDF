# Origem (upstream) do SupportPDF

| Item              | Valor                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| Projeto de origem | BentoPDF (`alam00000/bentopdf`)                                                                     |
| Remoto            | `upstream` = `https://github.com/alam00000/bentopdf.git` (somente leitura)                          |
| Versão de partida | **v2.8.12** (tag `v2.8.12`, commit `f1d685bc`)                                                      |
| Licença           | **AGPL-3.0-only** (`LICENSE` e `package.json`, campo `license`)                                     |
| Opção comercial   | O autor oferece licença comercial (ver `COMMERCIAL-LICENSE.md` e `licensing.html`). Não contratada. |

## Por que partimos de uma tag e não do `main`

O `main` do BentoPDF recebeu commits de "ad slot" (espaços de anúncio). A tag de release não os traz e
é uma versão estável e identificável. Por isso o fork nasce na tag `v2.8.12`.

## Como atualizar

Sempre por **tag**, nunca pelo `main`:

1. `git fetch upstream --tags`
2. Ver o que mudou: `git log --oneline v2.8.12..vX.Y.Z` e `git diff --stat v2.8.12 vX.Y.Z`
3. Em um ramo separado: `git merge vX.Y.Z` e resolver conflitos (a casca Support fica em `src/support/`,
   para reduzir conflitos).
4. Rodar `tsc`, a suíte de testes e comparar com `docs-support/BASELINE.md`.
5. Reconferir `docs-support/LICENCAS.md` (dependências novas) e repetir a busca por URLs externas e anúncios
   (itens 4b e 4c do plano).
6. Atualizar a tabela acima (versão e commit).

## Regras

- Manter `LICENSE` e todos os avisos de copyright originais.
- Alterações no núcleo do BentoPDF só quando inevitáveis; o que for da Support vai em `src/support/` e
  `docs-support/`.
- Não trazer do upstream: anúncios (`advertise`), fluxos do GitHub Actions (ficam em
  `.github/workflows-desativados/`), chamadas externas de telemetria.
- Documentos da Support não vão em `docs/` (é o VitePress do BentoPDF); ficam em `docs-support/`.
- Nenhum segredo, chave ou endereço interno no repositório (o histórico será público na Fase 5).

## Arquivos do BentoPDF alterados pela Support

Fora de `src/support/`, `docs-support/` e `deploy-support/`, estes arquivos do BentoPDF foram mexidos.
Em uma atualização por tag, são os que podem dar conflito:

- **Compressão:** `src/js/utils/compress.ts` (função `cancelHyper`, que encerra o motor de compressão para o botão Cancelar e o limite de tempo).
- **Sem CDN, fontes e wasm locais:** `src/js/config/editor-fonts.ts`, `src/js/utils/font-loader.ts`, `src/js/utils/tesseract-runtime.ts`, `src/js/utils/wasm-provider.ts`.
- **Build e cabeçalhos de segurança:** `vite.config.ts`, `package.json`, `package-lock.json`, `scripts/generate-blog.mjs`, `scripts/generate-security-headers.mjs`, `public/sw.js`, `.htaccess`, `serve.json`, `vercel.json`, `.gitignore`.
- **Estilo:** `src/css/styles.css`.
- **Testes ajustados:** `csp-headers`, `font-loader`, `tesseract-runtime`, `wasm-provider`.
- **GitHub:** os fluxos foram movidos para `.github/workflows-desativados/` e o `dependabot.yml` foi removido.
- **Novos, só da Support:** as páginas `src/pages/support-*.html` e os scripts `scripts/support-*.mjs`.
- **`README.md`:** reescrito para o Support PDF.

- `index.html`: título, descrição, canonical, Open Graph e Twitter trocados para a Support (sem @BentoPDF); imagem social `public/images/og-support.png`.
- `scripts/generate-i18n-pages.mjs` e `scripts/enhance-seo-pages.mjs`: nome da organização/site e imagem social padrão da Support.
- `scripts/support-rebrand-meta.mjs` (novo): limpa a marca Bento do `<head>` e do JSON-LD de todo o `dist`. Rodar sempre pelo `deploy-support/build-support.sh`, que define `SITE_URL` (canonical e noindex).
