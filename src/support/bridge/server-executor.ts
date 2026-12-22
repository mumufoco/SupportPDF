/**
 * Executor "servidor" da ponte (Fase 4). Envia o arquivo ao backend privado da
 * Support (OCR e Office) e devolve o resultado. Só é registrado se
 * VITE_SUPPORT_SERVER_URL estiver preenchida; por padrão fica DESLIGADO e nada
 * sai do navegador. Contrato da API: docs-support/BACKEND-HIBRIDO.md.
 */
import type { PdfExecutor, PdfJob } from './executor';

/** Ferramentas que o backend pode assumir (id = nome da página). */
export const SERVER_TOOLS: readonly string[] = [
  'ocr-pdf',
  'word-to-pdf',
  'excel-to-pdf',
  'powerpoint-to-pdf',
  'odt-to-pdf',
  'rtf-to-pdf',
];

/** Entrada esperada por uma tarefa de servidor. */
export interface ServerJobInput {
  files: Blob[];
  /** Opções simples da ferramenta (ex.: { lang: 'por' }). */
  options?: Record<string, string | number | boolean>;
}

export interface ServerExecutorConfig {
  baseUrl: string;
  /** Token de sessão do ERP, se houver; enviado como Bearer. */
  getToken?: () => string | null | undefined;
  /** Tempo máximo de uma tarefa, em ms. Padrão: 5 minutos. */
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class ServerExecutor implements PdfExecutor {
  readonly id = 'server' as const;
  private readonly base: string;

  constructor(private readonly cfg: ServerExecutorConfig) {
    this.base = cfg.baseUrl.replace(/\/+$/, '');
  }

  supports(tool: string): boolean {
    return SERVER_TOOLS.includes(tool);
  }

  /**
   * Tenta o servidor; se ele estiver fora do ar, recusar ou demorar demais, cai
   * no navegador (handler), para a ferramenta nunca ficar parada.
   */
  async run<I, O>(job: PdfJob<I>, handler: (input: I) => Promise<O>): Promise<O> {
    try {
      return (await this.send(job.tool, job.input as unknown as ServerJobInput)) as unknown as O;
    } catch {
      return handler(job.input);
    }
  }

  private async send(tool: string, input: ServerJobInput): Promise<Blob> {
    const form = new FormData();
    input.files.forEach((f, i) => form.append('files', f, (f as File).name || `arquivo-${i}`));
    if (input.options) form.append('options', JSON.stringify(input.options));

    const headers: Record<string, string> = {};
    const token = this.cfg.getToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;

    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), this.cfg.timeoutMs ?? 300_000);
    try {
      const res = await (this.cfg.fetchImpl ?? fetch)(`${this.base}/v1/jobs/${encodeURIComponent(tool)}`, {
        method: 'POST',
        body: form,
        headers,
        signal: ctl.signal,
        credentials: 'omit',
      });
      if (!res.ok) throw new Error(`servidor respondeu ${res.status}`);
      return await res.blob();
    } finally {
      clearTimeout(timer);
    }
  }
}
