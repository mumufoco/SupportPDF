#!/usr/bin/env node
// Proxy mínimo de carimbo de tempo (RFC 3161) do SupportPDF.
//
// O navegador não consegue falar direto com as autoridades de carimbo de tempo (TSA)
// por causa do CORS. Este serviço repassa SOMENTE:
//   POST /tsa-proxy?url=<endereço da TSA>   Content-Type: application/timestamp-query
// e só para as TSAs listadas em TSA_ALLOWLIST. Qualquer outra coisa é recusada.
//
// O documento nunca chega aqui: o pedido RFC 3161 carrega apenas o hash SHA-256 do
// documento (≈ 60 a 100 bytes). Por isso o corpo é limitado a MAX_BODY_BYTES.
// O serviço não grava o conteúdo nem os endereços pedidos e não envia telemetria.
//
// Variáveis de ambiente:
//   TSA_ALLOWLIST   obrigatória. Endereços completos das TSAs, separados por vírgula.
//   ALLOWED_ORIGIN  opcional. Se definida, o cabeçalho Origin (quando existir) deve ser igual.
//   PORT / HOST     padrão 8791 / 127.0.0.1 (escute só em loopback e ponha o nginx na frente).
//   RATE_PER_MIN    pedidos por minuto por IP (padrão 20).
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export const MAX_BODY_BYTES = 512;
export const MAX_REPLY_BYTES = 64 * 1024;
export const UPSTREAM_TIMEOUT_MS = 15000;
const REQUEST_TYPE = 'application/timestamp-query';
const REPLY_TYPE = 'application/timestamp-reply';

function normalize(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password || u.hash) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function parseAllowlist(raw) {
  const list = String(raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(normalize);
  if (!list.length || list.includes(null)) {
    throw new Error(
      'TSA_ALLOWLIST deve ter ao menos um endereço http(s) válido.'
    );
  }
  return new Set(list);
}

function send(res, status, headers = {}, body = '') {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('grande'), { code: 'TOO_BIG' }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readReply(response, limit) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw Object.assign(new Error('grande'), { code: 'TOO_BIG' });
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export function createProxyServer({
  allowlist,
  allowedOrigin = '',
  ratePerMin = 20,
  fetchImpl = fetch,
  upstreamTimeoutMs = UPSTREAM_TIMEOUT_MS,
}) {
  const allowed =
    allowlist instanceof Set ? allowlist : parseAllowlist(allowlist);
  const hits = new Map();

  function limited(ip) {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60000);
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) {
      for (const [k, v] of hits)
        if (!v.some((t) => now - t < 60000)) hits.delete(k);
    }
    return recent.length > ratePerMin;
  }

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const cors = {};
    if (allowedOrigin) {
      if (origin && origin !== allowedOrigin)
        return send(res, 403, {}, 'origem não permitida');
      if (origin) {
        cors['Access-Control-Allow-Origin'] = allowedOrigin;
        cors['Vary'] = 'Origin';
      }
    }

    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return send(res, 400, cors, 'pedido inválido');
    }
    if (url.pathname !== '/tsa-proxy' && url.pathname !== '/') {
      return send(res, 404, cors, 'não encontrado');
    }

    if (req.method === 'OPTIONS') {
      return send(res, 204, {
        ...cors,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
      });
    }
    if (req.method !== 'POST') {
      return send(res, 405, { ...cors, Allow: 'POST, OPTIONS' }, 'só POST');
    }

    // Atrás do nginx o IP real vem em X-Real-IP; só confiamos nele se o pedido veio do loopback.
    const peer = req.socket.remoteAddress ?? '';
    const loopback =
      peer === '127.0.0.1' || peer === '::1' || peer === '::ffff:127.0.0.1';
    const ip = (loopback && req.headers['x-real-ip']) || peer;
    if (limited(String(ip)))
      return send(res, 429, { ...cors, 'Retry-After': '60' }, 'muitos pedidos');

    const type = String(req.headers['content-type'] ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (type !== REQUEST_TYPE)
      return send(res, 415, cors, 'tipo de conteúdo não aceito');

    const target = normalize(url.searchParams.get('url') ?? '');
    if (!target || !allowed.has(target))
      return send(res, 403, cors, 'autoridade de carimbo não permitida');

    const declared = Number(req.headers['content-length'] ?? 0);
    if (declared > MAX_BODY_BYTES)
      return send(res, 413, cors, 'corpo grande demais');

    let body;
    try {
      body = await readBody(req, MAX_BODY_BYTES);
    } catch (e) {
      return send(
        res,
        e.code === 'TOO_BIG' ? 413 : 400,
        cors,
        'corpo inválido'
      );
    }
    if (!body.length) return send(res, 400, cors, 'corpo vazio');

    try {
      const upstream = await fetchImpl(target, {
        method: 'POST',
        headers: { 'Content-Type': REQUEST_TYPE },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(upstreamTimeoutMs),
      });
      const replyType = String(upstream.headers.get('content-type') ?? '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      if (upstream.status !== 200 || replyType !== REPLY_TYPE) {
        return send(
          res,
          502,
          cors,
          'resposta inesperada da autoridade de carimbo'
        );
      }
      const reply = await readReply(upstream, MAX_REPLY_BYTES);
      return send(
        res,
        200,
        { ...cors, 'Content-Type': REPLY_TYPE, 'Content-Length': reply.length },
        reply
      );
    } catch (e) {
      const timeout = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      return send(
        res,
        timeout ? 504 : 502,
        cors,
        timeout
          ? 'a autoridade demorou demais'
          : 'falha ao falar com a autoridade'
      );
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const server = createProxyServer({
    allowlist: process.env.TSA_ALLOWLIST,
    allowedOrigin: process.env.ALLOWED_ORIGIN ?? '',
    ratePerMin: Number(process.env.RATE_PER_MIN ?? 20),
  });
  const port = Number(process.env.PORT ?? 8791);
  const host = process.env.HOST ?? '127.0.0.1';
  server.listen(port, host, () =>
    console.log(`tsa-proxy ouvindo em ${host}:${port}`)
  );
}
