/**
 * Ponte de execução (esqueleto, Fase 1).
 *
 * Interface única pela qual as ferramentas pesadas rodam. Hoje só existe o
 * executor "navegador" (tudo local). Na Fase 4 entra um executor "servidor"
 * (OCR e Office no backend privado, com o login do ERP), desligado por padrão,
 * sem mudar as telas. Nada aqui envia arquivo para fora.
 */
export type ExecutorId = 'browser' | 'server';

export interface PdfJob<I = unknown> {
  /** Id da ferramenta, igual ao nome da página (ex.: 'ocr-pdf'). */
  tool: string;
  input: I;
}

export interface PdfExecutor {
  readonly id: ExecutorId;
  /** O executor consegue rodar esta ferramenta agora? */
  supports(tool: string): boolean;
  run<I, O>(job: PdfJob<I>, handler: (input: I) => Promise<O>): Promise<O>;
}

/** Executa no próprio navegador, chamando o núcleo do BentoPDF. */
export class BrowserExecutor implements PdfExecutor {
  readonly id = 'browser' as const;
  supports(): boolean {
    return true;
  }
  run<I, O>(job: PdfJob<I>, handler: (input: I) => Promise<O>): Promise<O> {
    return handler(job.input);
  }
}

const registry = new Map<ExecutorId, PdfExecutor>([
  ['browser', new BrowserExecutor()],
]);

/** Fase 4: registra o executor de servidor. Não é chamado em nenhum lugar ainda. */
export function registerExecutor(executor: PdfExecutor): void {
  registry.set(executor.id, executor);
}

/** Escolhe o executor da ferramenta; sem servidor habilitado, sempre o navegador. */
export function getExecutor(
  tool: string,
  options: { serverEnabled?: boolean } = {}
): PdfExecutor {
  const server = registry.get('server');
  if (options.serverEnabled && server && server.supports(tool)) return server;
  return registry.get('browser')!;
}
