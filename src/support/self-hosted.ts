/**
 * SupportPDF: endereços dos arquivos hospedados junto da própria página
 * (public/wasm/, preparado por scripts/support-prepare-assets.mjs).
 * Substitui os CDNs (jsdelivr, githack) do BentoPDF: nada é buscado fora.
 */
export function selfHostedUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const origin = typeof location !== 'undefined' ? location.origin : '';
  return `${origin}${base}${path.replace(/^\/+/, '')}`;
}
