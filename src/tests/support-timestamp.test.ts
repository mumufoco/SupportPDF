import { describe, it, expect, vi, afterEach } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('carimbo de tempo da Support', () => {
  it('fica indisponível sem VITE_CORS_PROXY_URL (a tela mostra o aviso)', async () => {
    vi.stubEnv('VITE_CORS_PROXY_URL', '');
    vi.resetModules();
    const { isTimestampAvailable } =
      await import('../js/logic/digital-sign-pdf');
    expect(isTimestampAvailable()).toBe(false);
  });

  it('fica disponível quando o proxy do servidor está configurado', async () => {
    vi.stubEnv('VITE_CORS_PROXY_URL', '/tsa-proxy');
    vi.resetModules();
    const { isTimestampAvailable } =
      await import('../js/logic/digital-sign-pdf');
    expect(isTimestampAvailable()).toBe(true);
  });
});
