/** Categorias do menu lateral do SupportPDF e a quais ferramentas pertencem. */
export interface SupportCategory {
  id: string;
  label: string;
  icon: string; // phosphor
}

export const SUPPORT_CATEGORIES: SupportCategory[] = [
  { id: 'organizar', label: 'Organizar', icon: 'ph-squares-four' },
  { id: 'converter', label: 'Converter', icon: 'ph-arrows-left-right' },
  { id: 'assinar', label: 'Assinar e marcar', icon: 'ph-signature' },
  { id: 'proteger', label: 'Proteger', icon: 'ph-lock-key' },
  { id: 'ocr', label: 'OCR', icon: 'ph-text-aa' },
  { id: 'support', label: 'Support', icon: 'ph-star' },
];

const EXPLICIT: Record<string, string[]> = {
  assinar: [
    'sign-pdf',
    'digital-sign-pdf',
    'timestamp-pdf',
    'validate-signature-pdf',
    'add-stamps',
    'add-watermark',
    'edit-pdf',
    'edit-pdf-text',
    'form-filler',
    'form-creator',
    'remove-annotations',
    'flatten-pdf',
    'adjust-colors',
    'background-color',
    'text-color',
    'invert-colors',
    'scanner-effect',
    'posterize-pdf',
    'pdf-to-greyscale',
  ],
  proteger: [
    'protect-pdf',
    'unlock-pdf',
    'change-permissions',
    'remove-restrictions',
    'sanitize-pdf',
    'remove-metadata',
  ],
  ocr: ['ocr-pdf', 'deskew-pdf'],
  converter: [
    'extract-images',
    'extract-tables',
    'prepare-pdf-for-ai',
    'rasterize-pdf',
    'font-to-outline',
  ],
};

/** Ferramentas exclusivas da Support entram aqui na Fase 2. */
export const SUPPORT_OWN_TOOLS: string[] = [
  'support-relatorio',
  'support-carimbos',
  'support-fotos',
  'support-compressao',
];

export function categoryOfTool(id: string): string {
  if (SUPPORT_OWN_TOOLS.includes(id)) return 'support';
  for (const [cat, ids] of Object.entries(EXPLICIT)) {
    if (ids.includes(id)) return cat;
  }
  if (/-to-pdf$/.test(id) || /^pdf-to-/.test(id)) return 'converter';
  return 'organizar';
}

/** 'merge-pdf' -> 'mergePdf' (chave de tradução em tools.json). */
export function toolKeyFromId(id: string): string {
  return id.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/** 'Duplicate & Organize' -> 'duplicateOrganize'. */
export function toolKeyFromName(name: string): string {
  const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return words
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join('');
}

export function normalizeSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
