import { describe, it, expect } from 'vitest';
import { isTimestampAvailable } from '../js/logic/digital-sign-pdf';

describe('carimbo de tempo da Support', () => {
  it('fica indisponível sem VITE_CORS_PROXY_URL (a tela mostra o aviso)', () => {
    // No ambiente de teste não há proxy configurado nem domínio oficial do BentoPDF.
    expect(isTimestampAvailable()).toBe(false);
  });
});
