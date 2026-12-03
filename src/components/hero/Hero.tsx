import { assets } from '@/data/assets';
import { FloatingHead } from './FloatingHead';
import { HeroTagline } from './HeroTagline';

export function Hero() {
  return (
    <section
      id="main"
      aria-labelledby="hero-heading"
      // Exactly one screen: this box is the head's stage, so it spans the
      // viewport up to the scrollbar and the head can reach every edge; the
      // words and the awards follow below it. Divided by the zoom like every
      // full-viewport length.
      className="relative h-[calc(100svh/var(--site-zoom))] w-full overflow-hidden"
    >
      {/* The head's picture goes on the wire with the page, not after it:
          the head is drawn from script, so without this the browser only
          learned of its texture after the scripts had arrived, run and asked
          for it, and on a phone the first screen stood empty for seconds.
          Either head draws it (the still one too), and as three.js asks for
          it (crossOrigin anonymous), so the preload is the same cache entry.
          The depth map is small and the live head's alone: it comes with
          the head's own script. A link in the tree, hoisted into the head,
          rather than react-dom's preload(): that one rode along as a hint
          in the page's payload, which a case page prefetches for its way
          back, and fetched the 200 KB there for a visitor who may never
          come home. */}
      <link rel="preload" as="image" href={assets.headColor} fetchPriority="high" crossOrigin="anonymous" />
      <FloatingHead />
      {/* The tagline, the page heading; it fades out as the page scrolls. */}
      <HeroTagline />
    </section>
  );
}
