<p align="center"><img src="src/support/brand/logo-completa.png" width="260" alt="SupportPDF - Transformando informações em documentos confiáveis"></p>

<h1 align="center">Support PDF</h1>

<p align="center">
  Ferramentas de PDF da <strong>Support Solo Sondagens</strong> que rodam inteiramente no navegador.<br>
  Os arquivos não saem do computador de quem usa.
</p>

<p align="center">
  <img alt="Licença AGPL-3.0" src="https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue">
  <img alt="Baseado no BentoPDF 2.8.12" src="https://img.shields.io/badge/baseado%20no-BentoPDF%202.8.12-green">
</p>

<p align="center">
  <img src="docs-support/capturas/fase2-relatorio-desktop.png" alt="Tela do Support PDF com a ferramenta Pacote de relatório" width="760">
</p>

## O que é

O Support PDF é uma versão do [BentoPDF](https://github.com/alam00000/bentopdf) adaptada ao dia a dia da
Support Solo Sondagens (sondagens, laudos e relatórios técnicos). Ele mantém **todas as ferramentas do
BentoPDF** (juntar, dividir, comprimir, assinar, converter, OCR e mais de 100 outras) e acrescenta:

- uma identidade visual própria, em português do Brasil;
- quatro ferramentas feitas para a rotina da empresa (abaixo);
- um rodapé com o aviso da licença e o link do código-fonte;
- uma "ponte" preparada para, no futuro, mandar OCR e conversão de Office a um servidor da empresa
  (desligada por padrão; ver [`docs-support/BACKEND-HIBRIDO.md`](docs-support/BACKEND-HIBRIDO.md)).

Tudo roda no navegador, sem enviar arquivos a terceiros, sem CDN e sem telemetria
([`docs-support/SEM-CDN-E-TELEMETRIA.md`](docs-support/SEM-CDN-E-TELEMETRIA.md)).

## Ferramentas da Support

| Ferramenta                  | Para que serve                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Pacote de relatório**     | Junta o relatório e os anexos (PDFs e fotos JPG/PNG) com capa da Support, sumário e numeração "Página X de Y". |
| **Carimbos e marca d'água** | Aplica marca d'água, carimbo, rodapé e logo da empresa em um PDF.                                              |
| **Fotos de campo para PDF** | Transforma as fotos de campo em um PDF organizado, com legendas.                                               |
| **Compressão por perfil**   | Reduz o PDF para E-mail (alvo de 8 MB), WhatsApp (4 MB) ou Arquivo (sem alvo).                                 |

Cuidados embutidos na compressão:

- PDFs com **assinatura digital** são recusados, porque comprimir invalidaria a assinatura.
- Depois de comprimir, o resultado é conferido contra o original; se alguma página perdeu conteúdo
  (comum em laudos escaneados ou com fotos), a ferramenta sobe sozinha para um nível mais forte e avisa
  no resumo. Se nenhum nível preserva o conteúdo, o original é mantido.
- A compressão tem **limite de 3 minutos** e um botão **Cancelar**.

A lista completa de ferramentas herdadas do BentoPDF está em [`docs-support/FERRAMENTAS.md`](docs-support/FERRAMENTAS.md).

## Como rodar

Requisitos: **Node.js 20.19 ou mais novo** e npm.

```bash
git clone https://github.com/mumufoco/SupportPDF.git
cd SupportPDF
npm ci
npm run dev
```

O site abre em `http://localhost:5173`. As ferramentas da Support ficam no menu lateral, em **Support**.

### Testes

```bash
npx tsc --noEmit    # checagem de tipos
npx vitest run      # testes
```

Alguns testes herdados do BentoPDF falham por conta do ambiente (ver
[`docs-support/BASELINE.md`](docs-support/BASELINE.md)), e uns poucos oscilam quando a máquina está
carregada. Os testes do que é da Support ficam em `src/tests/support-*.test.ts`.

### Build de produção

```bash
npm run build
```

No Windows esse comando pode falhar no passo que define `NODE_OPTIONS`. Nesse caso, rode as etapas do
script `build` do `package.json` uma a uma, definindo antes `NODE_OPTIONS=--max-old-space-size=3072`.
A pasta `dist/` gerada é um site estático, que pode ser servido por qualquer servidor web (há uma
configuração de nginx pronta em [`nginx.conf`](nginx.conf) e um gerador em
[`deploy-support/`](deploy-support/)).

Para instalar em um servidor interno, veja [`docs-support/INSTALACAO-SERVIDOR.md`](docs-support/INSTALACAO-SERVIDOR.md).

## Onde fica o código da Support

```
src/support/           camada da Support (menu, rodapé, marca, ferramentas)
  tools/               as quatro ferramentas e a conferência da compressão
  bridge/              ponte para o backend futuro (desligada por padrão)
  brand/               marca da Support (fora da licença do código; ver abaixo)
deploy-support/        gerador de configuração do nginx
docs-support/          documentação da Support
vendor/                pacotes do BentoPDF usados pelo build (ver abaixo)
```

O restante do código é o do BentoPDF. A lista do que foi alterado em arquivos do BentoPDF está em
[`docs-support/UPSTREAM.md`](docs-support/UPSTREAM.md).

> **Pasta `vendor/`:** contém três pacotes `.tgz` (`bentopdf-pdfium`, `bentopdf-viewer` e
> `hyper-compress-wasm`) que o `package.json` referencia diretamente e que o BentoPDF distribui assim.
> O `npm ci` precisa deles; não apague.

## Licença e marca

- **Código:** [AGPL-3.0](LICENSE), a mesma do BentoPDF. Como o Support PDF é uma obra derivada, quem o
  usa por rede tem direito ao código-fonte: o link está no rodapé do site e neste repositório.
  Os avisos de direitos autorais do BentoPDF e de suas dependências foram mantidos
  (ver [`docs-support/LICENCAS.md`](docs-support/LICENCAS.md)). Isso é um levantamento técnico, não
  um parecer jurídico.
- **Marca:** o nome, o logotipo e a identidade visual da Support Solo Sondagens têm **todos os direitos
  reservados** e ficam **fora** da licença do código. A pasta `src/support/brand/` traz o aviso
  ([`AVISO.md`](src/support/brand/AVISO.md)). Quem reaproveitar o código deve remover ou substituir a marca.

## Créditos

O Support PDF existe graças ao [BentoPDF](https://github.com/alam00000/bentopdf) e a seus
contribuidores, e às bibliotecas de código aberto que ele usa (pdf-lib, PDF.js, PDFium e outras).

## Segurança

Para relatar uma vulnerabilidade, **não abra uma issue pública**: use a aba _Security_ do repositório
("Report a vulnerability") ou fale com a Support Solo Sondagens pelo site
[supportsondagens.com.br](https://supportsondagens.com.br). Veja [`SECURITY.md`](SECURITY.md).
