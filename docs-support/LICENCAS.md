# Inventário de licenças

> **Levantamento técnico, não é parecer jurídico.** Serve de insumo para a revisão da Fase 5 e para o
> ponto a levar ao advogado (a ferramenta rodar na LAN conta ou não como oferta de código pela rede).
> Levantado em 22/12/2026 sobre o BentoPDF v2.8.12, lendo `package.json` de cada pacote em `node_modules/`,
> os `.tgz` do `bentopdf-airgap-bundle/` e os cabeçalhos dos arquivos em `public/`.

## Licença do projeto

O BentoPDF é **AGPL-3.0-only**. O SupportPDF, como obra derivada, segue a mesma licença. Quem usa o
programa pela rede tem direito ao código-fonte correspondente (por isso o link de código na Fase 5).
Marca, logo e nome da Support ficam fora desta licença, em pasta separada.

## Componentes AGPL (obrigam abrir o código ao oferecer pela rede)

| Componente | Licença | Onde | Observação |
|---|---|---|---|
| `bentopdf-pdfium` 0.0.0-3f6b6114b166 | AGPL-3.0 | `vendor/` (dependência) | PDFium adaptado |
| `hyper-compress-wasm` 1.0.3 | AGPL-3.0-only | `vendor/` (dependência) | Compressão |
| CoherentPDF (cpdf.js modificado) | AGPL-3.0 | `public/coherentpdf.browser.min.js` | Cabeçalho do arquivo confirma; versão modificada pelo BentoPDF |
| `@bentopdf/pymupdf-wasm` 0.11.16 | **AGPL-3.0-only** (confirmado: `package.json` e `LICENSE` do `.tgz`) | `bentopdf-airgap-bundle/` | PyMuPDF (Artifex) compilado para WASM; código em `alam00000/bentopdf-pymupdf-wasm` |
| `@bentopdf/gs-wasm` 0.1.1 | **AGPL-3.0-only** (confirmado: `package.json` e `LICENSE` do `.tgz`) | `bentopdf-airgap-bundle/` | Ghostscript (Artifex) compilado para WASM; código em `alam00000/bentopdf-gs-wasm` |

O pymupdf-wasm também embute pacotes Python/Pyodide (numpy, lxml, opencv, fonttools, pdf2docx, etc.) cujas
licenças próprias não foram auditadas uma a uma; fazer na Fase 5 se esse bundle for distribuído.

## Licença dupla (escolher a permissiva)

| Pacote | Opções | Uso pretendido |
|---|---|---|
| `jszip` 3.10.1 | MIT OU GPL-3.0-or-later | MIT |
| `node-forge` 1.4.0 | BSD-3-Clause OU GPL-2.0 | BSD-3-Clause |
| `dompurify` 3.4.17 | MPL-2.0 OU Apache-2.0 | Apache-2.0 |

## Copyleft fraco

- `@matbee/libreoffice-converter` 2.6.0: **MPL-2.0**. O LibreOffice em WASM (`public/libreoffice-wasm/`)
  tem licença MPL-2.0 (com componentes de terceiros próprios). Arquivos modificados em MPL devem ter o código
  disponível.

## Demais dependências de produção

- **Apache-2.0:** `@kenjiuno/msgreader`, `pdfjs-dist`, `tesseract.js`, `xlsx`; `public/pdfjs-annotation-viewer` (LICENSE Apache-2.0).
- **BSD:** `diff`, `highlight.js`, `lit` (BSD-3-Clause); `terser` (BSD-2-Clause).
- **ISC:** `@neslinesli93/qpdf-wasm`, `lucide`, `pixelmatch`.
- **MIT-0:** `postal-mime`.
- **OFL-1.1 (fontes):** `@fontsource/*` (cedarville-cursive, dancing-script, dm-sans, great-vibes, kalam, lato, merriweather).
- **MIT:** demais (`pdf-lib`, `jspdf`, `jspdf-autotable`, `pdfkit`, `mermaid`, `katex`, `markdown-it` e plugins `@mdit/*`,
  `i18next*`, `html2canvas`, `heic2any`, `cropperjs`, `papaparse`, `zgapdfsigner`, `wasm-vips`, `rete*`, `sortablejs`,
  `utif`, `tiff`, `bwip-js`, `fast-xml-parser`, `bentopdf-viewer`, entre outras).
- **Desenvolvimento (não vão ao navegador):** MIT, Apache-2.0 (`typescript`, `eslint-plugin-security`) e MPL-2.0 (`eslint-plugin-no-unsanitized`).

## A confirmar

- Licenças dos WASM de `public/` sem arquivo de licença próprio (`qpdf.wasm` vem de `@neslinesli93/qpdf-wasm`, ISC; `soffice.*` do LibreOffice, MPL-2.0).
- Pacotes Python do bundle do PyMuPDF (ver acima).
- Licenças de binários de fontes baixados de outras origens (ver `src/js/config/font-mappings.ts`; serão hospedados no item 4b).
