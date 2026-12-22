# Plano de implementação — SupportPDF

## Contexto

O Murillo quer uma página de ferramentas de PDF para os colaboradores da Support Solo Sondagens, baseada no BentoPDF, no padrão visual do SupportERP 2.0, sem limitar as ferramentas. A especificação aprovada está em `docs-support/superpowers/specs/2026-12-22-supportpdf-design.md` (commit local `08b1af6c`). Decisões: fork do BentoPDF (AGPL-3.0, TypeScript/Vite/Tailwind, roda no navegador), aplicação independente já preparada para virar híbrida, repositório `github.com/mumufoco/SupportPDF` (vazio, privado até a Fase 5), acesso só pela LAN na fase privada.

Este plano detalha as **Fases 0 e 1** (o que dá para definir com certeza). As Fases 2 a 5 ficam em esboço e são detalhadas ao fim da Fase 0, quando eu conhecer a estrutura real do BentoPDF.

## Regras que valem em todas as fases

- Commits locais pequenos. **Nenhum push, PR ou reexecução de testes no GitHub** sem perguntar (regra do Murillo: 20+ commits ou trabalho terminado, com pergunta clara antes).
- Nenhuma chave, senha ou IP interno no repositório, nem no privado (o histórico vira público na Fase 5).
- Publicar no servidor só com aprovação explícita.
- Conversar e commitar em português (Brasil).

## Fase 0 — Base

1. **Pasta de trabalho certa.** O worktree atual aponta para o SupportSITE e não serve. Trabalhar em `C:\Users\muril\OneDrive\SUPPORT SOLO SONDAGENS\Projetos PHP\SupportPDF` (hoje só tem `docs/PADRAO-VERSOES.md`, que não se apaga). Como a pasta está dentro do repositório da OneDrive, criar ali um repositório próprio, como nos outros projetos (SupportAJUDA, SupportDIARIO).
2. **Pré-requisito do Murillo:** cadastrar as duas deploy keys em `github.com/mumufoco/SupportPDF` → Settings → Deploy keys (computador com escrita, servidor sem). Chaves e apelido `github.com-supportpdf` já existem.
3. **Clonar o BentoPDF** (`alam00000/bentopdf`) numa pasta nova e vazia, sem executar scripts dele antes de ler `package.json`. **Manter o histórico** do BentoPDF e deixá-lo como remoto `upstream` (só leitura), para puxar atualizações por merge. Manter `LICENSE`, avisos de copyright e um `UPSTREAM.md` com versão/commit de origem.
4. **Remoto local:** renomear o remoto do clone para `upstream` e adicionar `origin` = `git@github.com-supportpdf:mumufoco/SupportPDF.git`. Só configurar; não enviar.
4a. **Desligar os fluxos do GitHub Actions do fork** (`.github/workflows`), antes de qualquer push, para não consumir os minutos de verificação do Murillo.
4b. **Sem CDN:** localizar todas as URLs externas (CDN de WASM/bibliotecas) e hospedar os arquivos junto da página, para funcionar na LAN sem internet e sem rastro em terceiros.
4c. **Sem telemetria:** procurar e remover analytics/chamadas externas; definir uma CSP que bloqueie envio de dados para fora; conferir no navegador (rede) que nenhuma chamada leva conteúdo de arquivo.
4d. **Inventário de licenças das bibliotecas** embutidas (não só a do BentoPDF), em `docs/LICENCAS.md`, marcando as AGPL/GPL, para a revisão da Fase 5 e o ponto jurídico.
5. **Conferir a licença** no repositório clonado (o que o README e a página de licenciamento dizem) e registrar em `UPSTREAM.md`.
6. **Build local:** `npm install` e `npm run dev` (porta 5173 pelo README). Registrar versões de Node usadas.
7. **Inventário:** listar todas as ferramentas do BentoPDF e o estado do idioma (há tradução em português?) em `docs/FERRAMENTAS.md`.
8. **Copiar a especificação** e este plano para `docs/` do novo repositório.
9. Rodar os testes existentes do BentoPDF, se houver, e anotar a linha de base.

Pronto quando: compila, abre no navegador, inventário e linha de base registrados, tudo em commits locais.

## Fase 1 — Casca Support

Estrutura: o núcleo do BentoPDF fica como está; tudo da Support entra em diretório próprio (ex.: `src/support/`, nome final definido após o passo 7 da Fase 0).

1. **Tokens visuais:** criar `support-tokens.css` com os valores do `erp-tokens.css` do ERP 2.0 (arquivo de origem: `Projeto SupportERP\SupportERP 2.0\resources\css\erp-tokens.css`): verde `#1f9d57`, fundo `#f4f6f8`, menu `#11161a` (270px), cabeçalho 72px, raios 7–18px, sombras, foco verde, fonte Inter. Copiar os valores, sem ligar ao código do ERP.
2. **Layout:** menu lateral com categorias (Organizar, Converter, Assinar e marcar, Proteger, OCR, Support) e cabeçalho com busca de ferramenta, aplicado por cima das telas do BentoPDF sem editar o núcleo sempre que possível.
3. **Português (Brasil):** completar a tradução no mecanismo que o BentoPDF já usar (verificado na Fase 0); idioma padrão pt-BR.
4. **Marca:** logo, favicon, título e rodapé da Support, em pasta separada com aviso de direitos reservados (fora da licença de uso do código).
5. **Rodapé AGPL:** reservar o lugar do link "código-fonte" (ativado na Fase 5).
6. **Ponte de execução (esqueleto):** interface com um único executor "navegador", mesmo que as ferramentas ainda chamem o núcleo direto. As Fases 2 e 4 passam a usá-la.

Pronto quando: todas as ferramentas do BentoPDF abrem e funcionam com o visual novo, em português, com capturas de tela conferidas por categoria, **inclusive em tela de celular** (uso em campo).

## Fases 2 a 5 (esboço)

- **Fase 2** (testar também no celular): pacote de relatório, carimbos/marca d'água padrão, foto de campo para PDF, compressão com perfis. Antes de começar, o Murillo confirma a lista (pendência da seção 11 da especificação).
- **Fase 3:** instalar em o servidor interno da Support (nginx só na LAN, servidor puxa o código por `github.com-supportpdf` com a chave de leitura). Definir o endereço interno. Só com aprovação.
- **Fase 4:** ligar a ponte ao executor de servidor desligado por padrão; documentar OCR e Office no backend privado.
- **Fase 5:** varredura de segredos no histórico, aviso AGPL e link do código, repositório público. Só com aprovação, depois de resolver o ponto jurídico.

## Arquivos e referências

- Tokens do ERP: `Projeto SupportERP\SupportERP 2.0\resources\css\erp-tokens.css` (também `erp-layout.css` e `erp-components.css` para o layout).
- Padrão de versões: `SupportPDF\docs\PADRAO-VERSOES.md`.
- Especificação: `docs-support/superpowers/specs/2026-12-22-supportpdf-design.md`.
- Chaves: `~/.ssh/supportpdf_deploy` e apelido `github.com-supportpdf` em `~/.ssh/config` (também no servidor).

## Verificação

- Fase 0: `npm run dev` abre a página com a rede do navegador sem chamadas externas; `.github/workflows` desligado; `docs/LICENCAS.md` preenchido; testes do BentoPDF rodam e a linha de base fica anotada; `git remote -v` mostra o apelido e `git log` mostra só commits locais.
- Fase 1: abrir cada categoria no navegador, conferir capturas, testar uma ferramenta por categoria com PDF de exemplo (páginas, tamanho, abertura sem erro); busca e menu funcionando; nenhum segredo no repositório (busca por chaves e IPs antes de cada commit).
- Antes de dizer que algo está pronto: rodar os comandos e ver a saída.

## Fontes

- [Licenciamento do BentoPDF](https://bentopdf.com/licensing) e [README do BentoPDF](https://raw.githubusercontent.com/alam00000/bentopdf/main/README.md): licença AGPL-3.0 com opção comercial, e stack Vite/TypeScript/Tailwind. Testes e idioma a confirmar no clone.
