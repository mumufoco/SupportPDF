import { PDFDocument } from 'pdf-lib';

type Decrypt = (bytes: Uint8Array) => Promise<Uint8Array>;
type Loader = (bytes: Uint8Array) => Promise<PDFDocument>;

/** Remove a proteção de PDFs só com restrições (sem senha para abrir). */
async function defaultDecrypt(bytes: Uint8Array): Promise<Uint8Array> {
  const { decryptPdfBytes } = await import('../../js/utils/pdf-decrypt.js');
  const { bytes: out } = await decryptPdfBytes(bytes, '');
  return out;
}

export function isEncryptedError(e: unknown): boolean {
  return e instanceof Error && /encrypted/i.test(e.message);
}

/**
 * Abre um PDF com o pdf-lib. Se ele tiver proteção (muito comum em atestados e
 * laudos, que travam edição e cópia mas abrem sem senha), tenta tirar a
 * proteção antes. Com senha de abertura, falha com mensagem em português.
 */
export async function openPdf(
  bytes: Uint8Array,
  deps: { load?: Loader; decrypt?: Decrypt } = {}
): Promise<PDFDocument> {
  const load = deps.load ?? ((b: Uint8Array) => PDFDocument.load(b));
  try {
    return await load(bytes);
  } catch (e) {
    if (!isEncryptedError(e)) throw e;
    let plain: Uint8Array;
    try {
      plain = await (deps.decrypt ?? defaultDecrypt)(bytes);
    } catch {
      throw new Error(
        'O PDF tem senha para abrir. Retire a senha antes (ferramenta "Remover senha") e tente de novo.'
      );
    }
    return load(plain);
  }
}
