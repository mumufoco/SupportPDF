# Linha de base (Fase 0)

Registrada em 22/12/2026, sobre o BentoPDF v2.8.12 + commit de desligamento dos fluxos do GitHub Actions.

## Ambiente

- Windows 11, Node **v24.14.1**, npm **11.11.0**
- Instalação: `npm ci --ignore-scripts` (sem executar scripts de terceiros)

## Resultados

| Verificação | Resultado |
|---|---|
| `tsc` (checagem de tipos) | passa |
| `vitest` | **1279 testes passam**; falhas pré-existentes abaixo |

## Falhas pré-existentes (não causadas pela Support)

1. `editcore-smoke` e `freetext-flatten`: caminho duplicado `C:\C:\...` ao rodar no Windows.
2. `ui-text-i18n`: texto cru (sem tradução) em `src/js/logic/email-to-pdf.ts:265`.
3. Um teste com *timeout* intermitente.

Regra: qualquer falha nova, fora desta lista, é causada por mudança nossa e deve ser corrigida.
