# SupportPDF — Especificação de design

Data: 22/12/2026
Status: aguardando revisão do Murillo
Repositório de destino: `github.com/mumufoco/SupportPDF` (vazio, **privado** até a Fase 5)

## 1. Objetivo

Página de ferramentas de PDF para os colaboradores da Support Solo Sondagens, baseada no **BentoPDF** (fork), com a identidade visual e a estrutura do **SupportERP 2.0**. Atende a várias demandas, e o objetivo é **não limitar o conjunto de ferramentas**: todas as do BentoPDF mais as exclusivas da Support.

## 2. Decisões já tomadas

| Tema | Decisão |
|---|---|
| Onde vive | Aplicação independente (opção A), **preparada para virar híbrida** (opção C) |
| Base técnica | Fork do BentoPDF (TypeScript + Vite, roda no navegador), sem reescrever em Laravel |
| Repositório | `github.com/mumufoco/SupportPDF`, já existente e vazio; deploy keys criadas em 22/12/2026 |
| Escopo de ferramentas | Todas as do BentoPDF + ferramentas Support; nada de cortar por prioridade |
| Fase privada | Repositório privado e acesso só pela LAN (servidor interno da Support) |
| Fase final | Repositório público, aberto a quem tiver o link, atendendo à licença AGPL-3.0 |
| Envios ao GitHub | Só com 20 ou mais commits ou trabalho terminado, perguntando antes (regra do Murillo) |

## 3. Arquitetura em 3 camadas

1. **Núcleo de ferramentas** (BentoPDF). Mantido o mais próximo possível do original para permitir atualização.
2. **Casca Support**. Tema do ERP, português do Brasil, menu, ferramentas exclusivas e marca. Fica em diretório próprio, separado do núcleo.
3. **Ponte de execução**. Interface única pela qual as ferramentas pesadas rodam. Hoje executa no navegador. No híbrido, encaminha OCR e conversão de Office a um backend privado, com o login do ERP, sem mudar as telas.

O **backend do híbrido** é um serviço separado, em repositório privado próprio, que o site chama por API. Assim a parte exclusiva da Support não é publicada.

## 4. Visual (padrão SupportERP 2.0)

Variáveis copiadas de `erp-tokens.css` do ERP 2.0 (sem ligar ao código do ERP):

- Principal `#1f9d57` (escuro `#17834a`, claro `rgba(31,157,87,.12)`), destaque do menu `#3fc079`.
- Fundo `#f4f6f8`, superfície `#ffffff`, texto `#18202b`, secundário `#5a6472`, borda `#e4e8ed`.
- Menu lateral `#11161a` com 270px, cabeçalho de 72px.
- Raios 7 a 18px, sombras do ERP, anel de foco verde, fonte Inter.
- Layout: menu lateral com categorias (Organizar, Converter, Assinar e marcar, Proteger, OCR, Support) e cabeçalho com busca de ferramenta.
- Textos em português do Brasil.

## 5. Ferramentas

**Herdadas do BentoPDF:** todas (organizar, comprimir, converter, assinar, marcar, proteger, OCR, Office). A lista final é conferida na Fase 0 contra a versão clonada.

**Exclusivas da Support** (propostas, a validar):

- **Pacote de relatório:** relatório de sondagem + anexos, com capa da Support, numeração de páginas e sumário.
- **Carimbos e marca d'água padrão:** logo, rodapé e frases prontas ("Cópia controlada", "Uso interno").
- **Foto de campo para PDF:** várias fotos numa folha, em ordem, com legenda, comprimidas para WhatsApp.
- **Compressão com perfis:** E-mail, WhatsApp e Arquivo, com tamanho-alvo.

## 6. Fases de entrega

| Fase | Entrega | Critério de pronto |
|---|---|---|
| 0. Base | Clone do BentoPDF, licença e versões conferidas, build local, remoto `github.com-supportpdf` configurado só localmente | Compila e abre no computador; lista de ferramentas documentada |
| 1. Casca Support | Tema, português, menu por categoria, busca, logo, rodapé | Todas as ferramentas do BentoPDF funcionam com o visual novo |
| 2. Ferramentas Support | As quatro acima | Cada uma passa nos testes com PDF de exemplo |
| 3. Publicação na LAN | Instalação em o servidor interno da Support, servidor puxa o código pela chave de leitura | Colaboradores abrem pela rede interna; fora dela não abre |
| 4. Ponte híbrida | Interface de execução, backend desligado, documento de como ligar OCR e Office | Telas inalteradas ao trocar o executor; documento revisado |
| 5. Abertura pública | Repositório público, aviso AGPL, link para o código na página | Histórico sem segredos; licença cumprida |

As fases 4 e 5 só avançam depois da 3. A publicação em produção só acontece com aprovação explícita do Murillo.

## 7. Licença e proteção

- BentoPDF é AGPL-3.0 (a confirmar no clone, na Fase 0). Manter os avisos de copyright originais.
- O código **não é protegido contra cópia** depois de público; o que se protege é:
  - **Marca:** logo, cores e nome da Support em pasta separada, com direitos reservados e fora da licença de uso do código.
  - **Segredos:** nenhuma chave, senha ou endereço interno entra no repositório, em nenhum momento, pois o histórico inteiro será publicado.
  - **Backend do híbrido:** repositório privado separado.
- Alternativa registrada: o autor do BentoPDF oferece licença comercial, se um dia a Support quiser fechar o código.
- Os colaboradores só devem usar a ferramenta antes da Fase 5 se o jurídico confirmar que o uso interno não conta como oferta de código pela rede (ponto a levar ao advogado).

## 8. Testes

- Cada ferramenta com PDF de exemplo, conferindo número de páginas, tamanho do arquivo e abertura sem erro.
- Testes do próprio BentoPDF continuam rodando, para detectar quebras causadas pela casca.
- Capturas de tela de cada categoria no navegador para conferir o visual.

## 9. Fluxo de Git

- Commits locais pequenos; nada vai ao GitHub sem pergunta e confirmação (20 ou mais commits, ou trabalho terminado).
- O trabalho acontece na pasta do repositório do SupportPDF. O worktree atual aponta para o SupportSITE e **não** é usado para o código do projeto; a troca de pasta é feita na Fase 0 sem apagar nada existente.
- O primeiro envio ao repositório vazio exige a deploy key do computador com escrita, cadastrada por Murillo.

## 10. Riscos

- Ferramentas com WebAssembly pesado (OCR, Office) podem ficar lentas em aparelhos antigos. A ponte híbrida é a mitigação.
- Mudanças internas do BentoPDF podem causar conflito em atualizações. A casca separada reduz o problema.
- Texto em português: o BentoPDF pode não ter tradução completa; a extensão da tradução é medida na Fase 0.

## 11. Pendências a resolver antes da Fase 3

- Confirmar com o Murillo a lista final de ferramentas Support (seção 5).
- Definir o domínio ou endereço interno de acesso na LAN.
- Revisar o ponto jurídico da seção 7.
