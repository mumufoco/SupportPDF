import { getExecutor, registerExecutor, type PdfJob } from './executor';
import { ServerExecutor } from './server-executor';

/** Endereço do backend privado. Vazio = desligado (padrão). */
const SERVER_URL: string = (import.meta.env.VITE_SUPPORT_SERVER_URL ?? '').trim();

export function isServerEnabled(): boolean {
  return SERVER_URL !== '';
}

let ready = false;
/** Registra o executor de servidor, só se houver endereço configurado. */
export function setupBridge(getToken?: () => string | null | undefined): void {
  if (ready) return;
  ready = true;
  if (isServerEnabled()) registerExecutor(new ServerExecutor({ baseUrl: SERVER_URL, getToken }));
}

/** Roda uma ferramenta pela ponte: servidor se ligado e suportado, senão navegador. */
export function runViaBridge<I, O>(job: PdfJob<I>, handler: (input: I) => Promise<O>): Promise<O> {
  return getExecutor(job.tool, { serverEnabled: isServerEnabled() }).run(job, handler);
}
