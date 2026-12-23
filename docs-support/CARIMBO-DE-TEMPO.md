# Carimbo de tempo (RFC 3161) com proxy próprio

Estado: **instalado no servidor em 23/12/2026** (serviço `supportpdf-tsa-proxy`, porta local 8791, trecho `conf/tsa-proxy.conf` incluído no vhost HTTPS). Testado de ponta a ponta: um pedido de 59 bytes (só o hash) via `https://<dominio>/tsa-proxy` voltou como carimbo "Granted" da FreeTSA.
Sem proxy (build sem `TSA_PROXY=1`), a ferramenta "Carimbo de data e hora" mostra "indisponível" com explicação.

Testado também no site real (23/12/2026): a ferramenta enviou 59 bytes ao `/tsa-proxy`, recebeu `application/timestamp-reply` e baixou o PDF carimbado. No Windows (Git Bash) o build converteria `/tsa-proxy` em `C:/Program Files/Git/tsa-proxy`; o `build-support.sh` já evita isso e falha se o caminho errado for embutido.

Atenção: a porta 8787 já é usada por outro serviço Node do servidor; por isso o proxy usa a **8791**. Antes de mudar a porta, conferir com `ss -ltn`.

## Por que um proxy e por que em Node

As autoridades de carimbo de tempo (TSA) não liberam CORS, então o navegador não consegue chamá-las direto.
Escolhemos um serviço Node pequeno (`deploy-support/tsa-proxy/server.mjs`, sem dependências) atrás do nginx, na
**mesma origem** do site (`/tsa-proxy`), porque um bloco só de nginx não pôde ser testado aqui (sem nginx nem Docker na
máquina de desenvolvimento) e o serviço roda e é testado de ponta a ponta no computador, inclusive as recusas. O servidor
já tem Node. Mesma origem também dispensa CORS e já é permitida pela política de segurança (`connect-src 'self'`).

## O que o proxy faz (e não faz)

- Só `POST /tsa-proxy?url=<TSA>` com `Content-Type: application/timestamp-query` (e `OPTIONS` para o preflight).
- `url` precisa ser **exatamente** um endereço da lista `TSA_ALLOWLIST`. Qualquer outro destino (rede interna,
  `169.254.x.x`, `file://`, caminhos parecidos, com usuário/senha) leva 403 e ninguém é chamado. Não é proxy aberto.
- Corpo de no máximo 512 bytes, resposta de no máximo 64 KB, 15 s de limite, sem seguir redirecionamentos,
  resposta só se for `application/timestamp-reply`, 20 pedidos por minuto por IP.
- `Origin` diferente de `ALLOWED_ORIGIN` é recusada (403); sem cabeçalho CORS para outras origens.
- Não grava corpo nem endereços pedidos, não registra acessos (`access_log off` no nginx), sem telemetria.

### O documento nunca vai ao proxy

O pedido RFC 3161 é montado em `zgapdfsigner` (`node_modules/zgapdfsigner/dist/zgapdfsigner.min.js`) só com versão,
algoritmo SHA-256 e o **hash** (`MessageImprint`), ≈ 60 bytes. O proxy recusa corpo acima de 512 bytes, então um PDF
nem passaria. A página só envia ao proxy o que `timestampPdf()` produz.

## Arquivos

| Arquivo                                                 | Função                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------- |
| `deploy-support/tsa-proxy/server.mjs`                   | o serviço                                                   |
| `deploy-support/tsa-proxy/tsa-proxy.env.example`        | modelo das variáveis (sem segredos)                         |
| `deploy-support/tsa-proxy/supportpdf-tsa-proxy.service` | serviço do systemd (usuário temporário, sistema só leitura) |
| `deploy-support/tsa-proxy/nginx-location.conf`          | trecho do nginx (`location = /tsa-proxy`)                   |
| `src/tests/tsa-proxy.test.ts`                           | 15 testes do proxy (repasse, recusas, limites, log)         |

## Testar localmente (sem servidor)

```powershell
npx vitest run src/tests/tsa-proxy.test.ts src/tests/support-timestamp.test.ts
```

Teste à mão, com uma lista de exemplo (só recusas, sem sair da máquina):

```powershell
$env:TSA_ALLOWLIST='https://freetsa.org/tsr'; $env:ALLOWED_ORIGIN='http://localhost:5173'; node deploy-support/tsa-proxy/server.mjs
# em outro terminal: destino fora da lista deve dar 403, GET deve dar 405
curl.exe -i -X POST -H "Content-Type: application/timestamp-query" --data-binary "x" "http://127.0.0.1:8791/tsa-proxy?url=http://example.com/"
curl.exe -i "http://127.0.0.1:8791/tsa-proxy?url=https://freetsa.org/tsr"
```

## Instalar no servidor (só com aprovação)

Substitua `<servidor>` pelo acesso SSH do servidor (não colocar IP no repositório).

```bash
# 1. serviço
ssh <servidor> "mkdir -p /opt/supportpdf-tsa-proxy"
scp deploy-support/tsa-proxy/server.mjs <servidor>:/opt/supportpdf-tsa-proxy/server.mjs
scp deploy-support/tsa-proxy/tsa-proxy.env.example <servidor>:/etc/supportpdf-tsa-proxy.env   # depois edite ALLOWED_ORIGIN
scp deploy-support/tsa-proxy/supportpdf-tsa-proxy.service <servidor>:/etc/systemd/system/
ssh <servidor> "chmod 640 /etc/supportpdf-tsa-proxy.env && systemctl daemon-reload && systemctl enable --now supportpdf-tsa-proxy && systemctl is-active supportpdf-tsa-proxy"

# 2. nginx: trecho + inclusão no bloco HTTPS do vhost (cuidado: o arquivo tem dois blocos server; a linha
#    `include .../tsa-proxy.conf` vai no segundo, o da porta 443, logo após o include do well-known)
scp deploy-support/tsa-proxy/nginx-location.conf <servidor>:/www/wwwroot/supportpdf.local/conf/tsa-proxy.conf
MSYS_NO_PATHCONV=1 TSA_PROXY=1 node deploy-support/gerar-vhost.mjs
# envie deploy-support/pdf-https.conf como o vhost HTTPS (guarde cópia do atual antes), depois:
ssh <servidor> "nginx -t && nginx -s reload"

# 3. site com o carimbo ligado
TSA_PROXY=1 bash deploy-support/build-support.sh   # e publicar como nas outras vezes (dist.new, troca, reload)
```

## Conferir depois de instalar

```bash
curl -i https://<dominio>/tsa-proxy                                   # 403 (o nginx só deixa passar POST)
curl -i -X POST -H "Content-Type: application/timestamp-query" --data-binary x "https://<dominio>/tsa-proxy?url=http://example.com/"   # 403
```

Depois, no navegador: abrir "Carimbo de data e hora", enviar um PDF de teste, escolher uma TSA e baixar o resultado
(isto chama de verdade a TSA, enviando só o hash). Validar o PDF em "Validar assinatura".

## Voltar atrás

O vhost anterior está em `/root/pdf-vhost.bak-tsa` no servidor.

`systemctl disable --now supportpdf-tsa-proxy`, restaurar o vhost anterior, `nginx -t && nginx -s reload` e
publicar um build sem `TSA_PROXY=1` (a tela volta a mostrar "indisponível").

## Manter a lista

`TSA_ALLOWLIST` precisa conter os mesmos endereços de `src/js/config/timestamp-tsa.ts`. Ao incluir uma TSA nova,
atualize os dois. O proxy exige o endereço idêntico (inclusive caminho).
