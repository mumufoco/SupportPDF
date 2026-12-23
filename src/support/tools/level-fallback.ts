import type { CompressLevel } from 'hyper-compress-wasm';

const ORDER: CompressLevel[] = ['low', 'medium', 'high'];

/**
 * Níveis a tentar, do escolhido até o mais forte. Em alguns PDFs (ex.: laudos
 * com fotos) os níveis leves descartam imagens e a conferência recusa o
 * resultado; um nível mais forte pode preservá-las.
 */
export function levelsToTry(level: CompressLevel): CompressLevel[] {
  const i = ORDER.indexOf(level);
  return i < 0 ? [level] : ORDER.slice(i);
}
