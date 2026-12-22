/** Ferramentas exclusivas da Support (Fase 2). Aparecem na categoria "Support". */
export interface SupportToolInfo {
  id: string; // nome da página, sem .html
  name: string;
  subtitle: string;
  icon: string; // phosphor
}

export const SUPPORT_TOOLS: SupportToolInfo[] = [
  {
    id: 'support-relatorio',
    name: 'Pacote de relatório',
    subtitle: 'Capa Support, sumário, numeração e anexos em um só PDF.',
    icon: 'ph-notebook',
  },
  {
    id: 'support-carimbos',
    name: 'Carimbos e marca d’água',
    subtitle: 'Logo, rodapé e frases prontas como “Cópia controlada”.',
    icon: 'ph-seal-check',
  },
  {
    id: 'support-fotos',
    name: 'Fotos de campo para PDF',
    subtitle: 'Várias fotos por folha, em ordem, com legenda e leves para WhatsApp.',
    icon: 'ph-camera',
  },
  {
    id: 'support-compressao',
    name: 'Compressão por perfil',
    subtitle: 'E-mail, WhatsApp ou Arquivo, com tamanho-alvo.',
    icon: 'ph-file-zip',
  },
];
