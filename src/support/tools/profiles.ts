import type { CompressLevel } from 'hyper-compress-wasm';

interface Profile { label: string; level: CompressLevel; target: number | null; hint: string }

export const PROFILES: Record<string, Profile> = {
  email: { label: 'E-mail', level: 'medium', target: 8, hint: 'Equilíbrio entre qualidade e tamanho; cabe na maioria dos e-mails.' },
  whatsapp: { label: 'WhatsApp', level: 'high', target: 4, hint: 'Máxima redução, para enviar rápido no celular.' },
  arquivo: { label: 'Arquivo', level: 'low', target: null, hint: 'Preserva a qualidade para guardar; reduz só o que não faz diferença.' },
};
