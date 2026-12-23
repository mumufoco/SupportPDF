/** Página "Sobre e licença": o que é o SupportPDF, privacidade e o aviso da AGPL-3.0. */
import './tools.css';
import { BRAND_NAME, COMPANY_NAME, SOURCE_CODE_URL } from '../config';
import { h } from './ui';

function link(text: string, href: string): HTMLAnchorElement {
  const a = h('a', 'spt-link', text);
  a.href = href;
  a.rel = 'noopener';
  return a;
}

function section(title: string, ...body: Array<Node | string>): HTMLElement {
  const s = h('section', 'spt-about-section');
  s.append(h('h2', 'spt-about-h2', title), ...body);
  return s;
}

function paragraph(...parts: Array<Node | string>): HTMLParagraphElement {
  const p = h('p', 'spt-desc');
  p.append(...parts);
  return p;
}

function mount(): void {
  const root = document.getElementById('sp-tool-root');
  if (!root) throw new Error('#sp-tool-root não encontrado');
  document.title = `Sobre e licença | ${BRAND_NAME}`;

  const card = h('div', 'spt-card');
  card.append(
    h('h1', 'spt-title', `Sobre o ${BRAND_NAME}`),
    paragraph(
      `Ferramentas de PDF da ${COMPANY_NAME} para o dia a dia de laudos, relatórios e atestados: ` +
        'juntar, dividir, carimbar, converter, assinar, proteger e comprimir.'
    ),

    section(
      'Seus arquivos não saem do navegador',
      paragraph(
        'Todo o processamento acontece no seu computador ou celular. Os PDFs e as fotos não são enviados a nenhum servidor ' +
          'e o site não chama serviços de terceiros. Se você fechar a página, nada fica guardado.'
      )
    ),

    section(
      'Licença e código-fonte',
      paragraph(
        `O ${BRAND_NAME} é baseado no BentoPDF e é distribuído sob a licença GNU AGPL-3.0. ` +
          'Por isso, quem usa o site pela rede tem direito de receber o código-fonte, e quem modifica o código ' +
          'e o oferece pela rede precisa publicar suas alterações sob a mesma licença.'
      ),
      (() => {
        const p = h('p', 'spt-desc');
        if (SOURCE_CODE_URL) {
          p.append(
            'Código-fonte completo: ',
            link(SOURCE_CODE_URL, SOURCE_CODE_URL),
            '. '
          );
          p.append(
            'Componentes de terceiros e suas licenças: ',
            link(
              'LICENCAS.md',
              `${SOURCE_CODE_URL}/blob/main/docs-support/LICENCAS.md`
            ),
            '. '
          );
        } else {
          p.append('O endereço do código-fonte será publicado aqui. ');
        }
        p.append(
          'Texto da licença: ',
          link(
            'gnu.org/licenses/agpl-3.0',
            'https://www.gnu.org/licenses/agpl-3.0.html'
          ),
          '.'
        );
        return p;
      })()
    ),

    section(
      'Marca',
      paragraph(
        `O nome, o logotipo e a identidade visual do ${BRAND_NAME} pertencem à ${COMPANY_NAME} (direitos reservados). ` +
          'A licença AGPL cobre o código, não a marca.'
      )
    )
  );
  root.append(card);
}

mount();
