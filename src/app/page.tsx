import { SiteHeader } from '@/components/header/SiteHeader';
import { Hero } from '@/components/hero/Hero';
import { AboutAwards } from '@/components/about/AboutAwards';
import { RandomCollage } from '@/components/random/RandomCollage';
import { Outro } from '@/components/outro/Outro';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';

// The home page, one column after olliewagner.com: the head, the words and
// the awards, the clips, and the last word with the balls. The cases are off
// it for now; their pages stay where they were (app/cases), and their cards
// with the layer that opens them (showcase/CaseShowcase, case/CaseLayer)
// live on a page of their own linked from nowhere (app/cases-fom5zp), from
// where they can come back as they were.
export default function Home() {
  return (
    <SmoothScrollProvider>
      <SiteHeader />
      <main>
        <Hero />
        <AboutAwards />
        <RandomCollage />
        <Outro />
      </main>
    </SmoothScrollProvider>
  );
}
