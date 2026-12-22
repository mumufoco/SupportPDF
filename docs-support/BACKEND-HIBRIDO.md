# Backend híbrido (OCR e Office)

Estado em 22/12/2026: a **ponte está pronta e desligada**. O backend em si não
existe ainda e deve viver em **repositório privado separado**, para a parte
exclusiva da Support não ser publicada junto com este código (AGPL).

## Como a ponte funciona
- `src/support/bridge/executor.ts`: escolhe o executor (`browser` ou `server`).
- `src/support/bridge/server-executor.ts`: envia o arquivo ao backend; se o
  servidor falhar, recusar ou passar de 5 minutos, a ferramenta cai no navegador.
- `src/support/bridge/index.ts`: `runViaBridge({ tool, input }, handlerLocal)`.
- Ferramentas assumidas pelo servidor: `ocr-pdf`, `word-to-pdf`, `excel-to-pdf`,
  `powerpoint-to-pdf`, `odt-to-pdf`, `rtf-to-pdf`.

## Como ligar (só com decisão do Murillo)
1. Subir o backend (contrato abaixo) na rede interna, com HTTPS.
2. Definir `VITE_SUPPORT_SERVER_URL=https://<endereço do backend>` **antes** do
   build. Sem ela, nada sai do navegador. A CSP (`connect-src`) passa a incluir
   só essa origem.
3. Rebuild e publicação (ver `INSTALACAO-SERVIDOR.md`).

**Privacidade:** ao ligar, os arquivos dessas ferramentas deixam o navegador e
vão ao servidor da Support. Hoje a página promete "nada é enviado"; o texto
precisa mudar junto, e a ferramenta deve avisar quando o envio estiver ativo.

## Contrato da API (v1)
`POST /v1/jobs/{ferramenta}`, `multipart/form-data`:
- `files`: um ou mais arquivos; `options`: JSON simples (ex.: `{"lang":"por"}`).
- `Authorization: Bearer <token da sessão do ERP>` (o backend valida no ERP).
- Resposta `200`: o arquivo resultante (PDF). Erros: `401` sem login, `413`
  grande demais, `415` tipo inválido, `5xx` falha. A ponte trata qualquer erro
  caindo no navegador.
- Os pedidos não usam cookies (`credentials: omit`); o CORS do backend deve
  permitir só a origem do SupportPDF.

## Sugestão de implementação
- **OCR:** `ocrmypdf` (Tesseract) com os idiomas `eng` e `por`; saída PDF/A
  pesquisável. Fila com limite de tarefas simultâneas e tempo máximo.
- **Office para PDF:** LibreOffice em modo headless (`soffice --convert-to pdf`),
  um perfil isolado por tarefa, sem acesso à rede, em contêiner.
- Limites de tamanho, remoção do arquivo logo após a resposta, log sem conteúdo.

## O que falta para o servidor realmente assumir uma ferramenta
As telas do BentoPDF para OCR e Office ainda chamam o núcleo direto. Falta
envolver, em cada uma, a chamada local com `runViaBridge` (um ponto por
ferramenta, sem mexer no layout), e criar o backend. As ferramentas exclusivas
da Support (Fase 2) já rodam no navegador e não dependem do servidor.
