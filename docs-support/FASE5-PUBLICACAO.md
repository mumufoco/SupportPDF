# Fase 5: publicação do repositório (checklist)

Estado em 22/12/2026: **repositório continua PRIVADO.** Nada foi tornado público.
A publicação só acontece com aprovação do Murillo e depois do ponto jurídico.

## 1. Ponto jurídico (pendente, bloqueia a publicação e o uso pelos colaboradores)

- O BentoPDF é AGPL-3.0. O SupportPDF é obra derivada e, ao ser oferecido por
  rede, precisa dar o código-fonte a quem o usa (AGPL, seção 13).
- Pergunta ao advogado: o uso **interno** pelos colaboradores conta como oferta
  pela rede? E qual o impacto de publicar o código (inclusive a marca separada)?
- Alternativa registrada: licença comercial do autor do BentoPDF.
- Este levantamento é técnico, não é parecer jurídico (ver `LICENCAS.md`).

## 2. Varredura de segredos

Feita em 22/12/2026 sobre as linhas adicionadas pelos commits da Support (13
commits, autor Murillo) com `node scripts/support-scan-secrets.mjs`: **nada
encontrado** (sem chaves privadas, tokens, senhas, IPs internos específicos nem
acesso ao servidor). Só aparece a faixa genérica `192.168.0.0/16` nos arquivos de
instalação, que é uma faixa privada comum, não um endereço da rede.

- O histórico do BentoPDF (≈800 commits do upstream) é público de origem; não foi
  reescaneado.
- **Ainda recomendado antes de publicar:** rodar uma ferramenta dedicada
  (gitleaks ou trufflehog) no histórico completo. Não instalei nenhuma sem
  autorização.

## 3. E-mail pessoal no histórico (decisão do Murillo)

Os commits da Support carregam e-mails pessoais do autor nos metadados (12 com
um endereço e 1 com outro). Ao publicar, ficam visíveis. Opções: aceitar, ou
reescrever o autor para o endereço `noreply` do GitHub antes de publicar (muda
todos os hashes e exige novo push forçado; só é seguro enquanto o repositório
for privado).

## 4. Aviso AGPL e link do código (pronto, desligado)

- O rodapé já mostra o aviso AGPL e "Código-fonte: em breve".
- Ao publicar: preencher `SOURCE_CODE_URL` em `src/support/config.ts` com o
  endereço do repositório e refazer o build/publicação. Antes disso o link
  apontaria para um repositório fechado.
- Manter os avisos de copyright do BentoPDF e `LICENSE` (AGPL-3.0).
- A pasta `src/support/brand/` tem `AVISO.md` (direitos reservados da marca
  Support, fora da licença do código).

## 5. Passos de publicação (só com aprovação)

1. Resolver o item 1 e decidir o item 3.
2. Rodar a ferramenta dedicada de segredos (item 2).
3. Perguntar ao Murillo (regra dos commits): quantos commits, o que vai junto.
4. Mudar a visibilidade no GitHub (Settings → Danger zone → Change visibility).
5. Preencher `SOURCE_CODE_URL`, rebuild e publicar no servidor.
6. Conferir que o backend híbrido segue em repositório privado separado.

## Andamento em 22/12/2026 (atualização)

- **Jurídico:** o Murillo informou que o ponto está liberado. Falta só registrar
  aqui a resposta (quem, quando, o que ficou combinado).
- **gitleaks v8.30.1** (binário oficial do GitHub `gitleaks/gitleaks`, checksum
  SHA-256 conferido), rodado só para leitura:
  - commits da Support: **nenhum achado**;
  - árvore atual: 2 achados, **falsos positivos** (texto traduzido "RSA-PKCS1
    signature does not verify…" em `public/locales/da|sv/ui.json`, do upstream);
  - limite: o gitleaks leu só uns 1000 dos 1211 commits (provável incompatibilidade
    com repositório SHA-256) e 12 dos 14 commits da Support; a varredura própria
    (`scripts/support-scan-secrets.mjs`) cobre os 14. O histórico antigo do
    BentoPDF já é público.
- **Referência oculta `refs/pull/1/head`:** o Murillo vai pedir ao suporte do
  GitHub para removê-la (mesmo repositório). **Não publicar antes de o suporte
  confirmar a remoção**, pois ela guarda commits antigos com e-mails pessoais.
- **Dependabot:** desativar em Settings → Code security (pendente, do Murillo).
- **Ainda não publicado.** `SOURCE_CODE_URL` segue vazio de propósito: preencher
  só no momento da publicação, junto com o rebuild e o envio ao servidor.

## Decisão final em 22/12/2026

- O Murillo **aceitou o risco** da referência oculta `refs/pull/1/head` (commits
  antigos com e-mail pessoal) e mandou publicar o repositório atual, sem criar um
  repositório novo. O suporte do GitHub não conseguiu remover a referência.
- `SOURCE_CODE_URL` preenchido com o endereço do repositório.
- Ponto jurídico: liberado pelo Murillo (detalhes do parecer não registrados aqui).
- Dependabot: desativado em 22/12/2026 (alertas e correções de segurança já estavam desligados no GitHub; removido `.github/dependabot.yml`, que gerava os PRs de versão).
