// @vitest-environment node
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  afterEach,
  vi,
} from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  createProxyServer,
  parseAllowlist,
  MAX_BODY_BYTES,
} from '../../deploy-support/tsa-proxy/server.mjs';

const REPLY = Buffer.from('resposta-tsa-de-teste');
const ORIGIN = 'https://pdf.exemplo.test';

let tsaCalls: Array<{ body: Buffer; type: string | undefined }> = [];
let tsaMode: 'ok' | 'redirect' | 'html' | 'slow' = 'ok';
let tsa: http.Server;
let tsaUrl: string;
let other: http.Server;
let otherUrl: string;
let otherCalls = 0;
let proxy: http.Server;
let proxyUrl: string;

function listen(server: http.Server): Promise<number> {
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve((server.address() as AddressInfo).port)
    )
  );
}

beforeAll(async () => {
  tsa = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      tsaCalls.push({
        body: Buffer.concat(chunks),
        type: req.headers['content-type'],
      });
      if (tsaMode === 'redirect') {
        res.writeHead(302, { Location: otherUrl });
        return res.end();
      }
      if (tsaMode === 'html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        return res.end('<html></html>');
      }
      if (tsaMode === 'slow') return; // nunca responde
      res.writeHead(200, { 'Content-Type': 'application/timestamp-reply' });
      res.end(REPLY);
    });
  });
  tsaUrl = `http://127.0.0.1:${await listen(tsa)}/tsr`;

  other = http.createServer((_req, res) => {
    otherCalls++;
    res.writeHead(200, { 'Content-Type': 'application/timestamp-reply' });
    res.end('nao-deveria-chegar-aqui');
  });
  otherUrl = `http://127.0.0.1:${await listen(other)}/tsr`;

  proxy = createProxyServer({
    allowlist: tsaUrl,
    allowedOrigin: ORIGIN,
    ratePerMin: 1000,
    upstreamTimeoutMs: 300,
  });
  proxyUrl = `http://127.0.0.1:${await listen(proxy)}/tsa-proxy`;
});

afterAll(() => {
  for (const s of [proxy, tsa, other]) s.close();
});

afterEach(() => {
  tsaCalls = [];
  otherCalls = 0;
  tsaMode = 'ok';
});

const query = Buffer.from('3039020101300d0609608648016503040201050004', 'hex'); // parecido com um pedido RFC 3161
const post = (
  target: string,
  init: RequestInit = {},
  headers: Record<string, string> = {}
) =>
  fetch(`${proxyUrl}?url=${encodeURIComponent(target)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/timestamp-query', ...headers },
    body: query,
    ...init,
  });

describe('proxy de carimbo de tempo (RFC 3161)', () => {
  it('repassa o pedido à autoridade permitida e devolve a resposta', async () => {
    const r = await post(tsaUrl, {}, { Origin: ORIGIN });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/timestamp-reply');
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    expect(Buffer.from(await r.arrayBuffer())).toEqual(REPLY);
    expect(tsaCalls).toHaveLength(1);
    expect(tsaCalls[0].body).toEqual(query);
    expect(tsaCalls[0].type).toBe('application/timestamp-query');
  });

  it('recusa destino fora da lista e não chama ninguém', async () => {
    const r = await post(otherUrl);
    expect(r.status).toBe(403);
    expect(otherCalls).toBe(0);
    expect(tsaCalls).toHaveLength(0);
  });

  it('recusa destinos parecidos, internos e de outros protocolos', async () => {
    for (const bad of [
      'http://localhost:22/',
      'http://169.254.169.254/latest/meta-data/',
      'file:///etc/passwd',
      `${tsaUrl}/../outro`,
      tsaUrl.replace('http://', 'http://user:pw@'),
      `${tsaUrl}#x`,
      '',
    ]) {
      const r = await post(bad);
      expect(r.status, bad).toBe(403);
    }
    expect(tsaCalls).toHaveLength(0);
  });

  it('só aceita POST (e OPTIONS para o preflight)', async () => {
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const r = await fetch(`${proxyUrl}?url=${encodeURIComponent(tsaUrl)}`, {
        method,
      });
      expect(r.status, method).toBe(405);
    }
    expect(tsaCalls).toHaveLength(0);
  });

  it('responde ao preflight só para a origem do SupportPDF', async () => {
    const ok = await fetch(proxyUrl, {
      method: 'OPTIONS',
      headers: { Origin: ORIGIN },
    });
    expect(ok.status).toBe(204);
    expect(ok.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    expect(ok.headers.get('access-control-allow-methods')).toBe(
      'POST, OPTIONS'
    );
    const bad = await fetch(proxyUrl, {
      method: 'OPTIONS',
      headers: { Origin: 'https://outro.test' },
    });
    expect(bad.status).toBe(403);
    expect(bad.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('recusa pedido vindo de outra origem', async () => {
    const r = await post(tsaUrl, {}, { Origin: 'https://outro.test' });
    expect(r.status).toBe(403);
    expect(tsaCalls).toHaveLength(0);
  });

  it('exige application/timestamp-query', async () => {
    const r = await post(tsaUrl, {}, { 'Content-Type': 'application/pdf' });
    expect(r.status).toBe(415);
    expect(tsaCalls).toHaveLength(0);
  });

  it('recusa corpo maior que o de um hash (um PDF nunca passa)', async () => {
    const r = await post(tsaUrl, { body: Buffer.alloc(MAX_BODY_BYTES + 1, 1) });
    expect(r.status).toBe(413);
    const pdf = await post(tsaUrl, { body: Buffer.alloc(200_000, 37) });
    expect([413, 400]).toContain(pdf.status);
    expect(tsaCalls).toHaveLength(0);
  });

  it('recusa corpo vazio', async () => {
    const r = await post(tsaUrl, { body: new Uint8Array(0) });
    expect(r.status).toBe(400);
    expect(tsaCalls).toHaveLength(0);
  });

  it('não segue redirecionamento da autoridade', async () => {
    tsaMode = 'redirect';
    const r = await post(tsaUrl);
    expect(r.status).toBe(502);
    expect(otherCalls).toBe(0);
  });

  it('recusa resposta que não é um carimbo', async () => {
    tsaMode = 'html';
    expect((await post(tsaUrl)).status).toBe(502);
  });

  it('desiste quando a autoridade demora demais', async () => {
    tsaMode = 'slow';
    expect((await post(tsaUrl)).status).toBe(504);
  });

  it('limita pedidos por minuto', async () => {
    const limited = createProxyServer({ allowlist: tsaUrl, ratePerMin: 2 });
    const port = await listen(limited);
    const call = () =>
      fetch(
        `http://127.0.0.1:${port}/tsa-proxy?url=${encodeURIComponent(tsaUrl)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/timestamp-query' },
          body: query,
        }
      );
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(429);
    limited.close();
  });

  it('não escreve endereços nem conteúdo no log', async () => {
    const spies = [
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'error'),
      vi.spyOn(console, 'warn'),
    ];
    await post(tsaUrl, {}, { Origin: ORIGIN });
    await post(otherUrl);
    for (const s of spies) expect(s).not.toHaveBeenCalled();
    spies.forEach((s) => s.mockRestore());
  });

  it('não sobe sem lista de autoridades', () => {
    expect(() => parseAllowlist('')).toThrow();
    expect(() => parseAllowlist('isto-nao-e-url')).toThrow();
    expect(() => parseAllowlist('ftp://x.test/')).toThrow();
  });
});
