import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/metadata';
import { SiteHeader } from '@/components/header/SiteHeader';
import { CaseShowcase } from '@/components/showcase/CaseShowcase';
import { CaseLayer } from '@/components/case/CaseLayer';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import './cases.css';

// Timur's own way into the cases now that they are off the home page: an
// address of no meaning (cases-fom5zp), linked from nowhere on the site, not
// in the sitemap and kept out of search, as the cases shared by link alone
// are. Its share card still unfurls, should the link be passed on.
const PATH = '/cases-fom5zp';

export const metadata: Metadata = {
  ...pageMetadata({
    path: PATH,
    title: 'Cases · Timur Nishanov',
    description: 'Case studies: Kritika, Urbantiger, Chums, Lendly Invest, Yandex Alice, Beri Zaryad and Yandex Cloud.',
  }),
  robots: { index: false, follow: false },
};

// The cases shared by link alone (app/cases/beri-zaryad, yandex-cloud): no
// card and no place in the case layer, so each opens as its own page. The
// lines are their pages' title and subtitle.
const MORE = [
  { href: '/cases/beri-zaryad', title: 'Beri Zaryad', sub: 'Getting powerbanks back to the stations that need them' },
  { href: '/cases/yandex-cloud', title: 'Yandex Cloud', sub: 'A touchscreen game for a conference booth' },
];

/**
 * The cards as they were on the home page after the hero (CaseShowcase):
 * each one parks and the next slides over it, and a click opens its case
 * over the page (CaseLayer), back and forward included, closing back into
 * the card. Under them, the two cases without a card.
 */
export default function Cases() {
  return (
    <SmoothScrollProvider>
      <SiteHeader />
      <main>
        <h1 className="sr-only">Timur Nishanov: case studies</h1>
        <CaseShowcase />
        <nav className="mc" aria-labelledby="mc-heading">
          <h2 id="mc-heading" className="mc__heading">
            Two more, without a card
          </h2>
          <ul className="mc__list">
            {MORE.map((c) => (
              <li key={c.href}>
                <Link className="mc__link" href={c.href}>
                  <span className="mc__title">{c.title}</span>
                  <span className="mc__sub">{c.sub}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      {/* A case opens over the page, out of its card. */}
      <CaseLayer />
    </SmoothScrollProvider>
  );
}
