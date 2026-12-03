'use client';

import { Fragment, useEffect, useRef } from 'react';
import { site } from '@/data/site';
import { cancelFrame, scheduleFrame, type FrameJob } from '@/lib/frame';
import './hero.css';

/** The scroll over which the tagline fades out, in screen heights (the same
    numbers are in hero.css). It is gone well before the about words come on
    screen, two fifths of a screen down (about.css). */
const FROM = 0.04;
const TO = 0.26;

/**
 * The tagline at the first screen's foot, which doubles as the page heading.
 * It fades out as the page starts to scroll: the about words under it are
 * set alike (the same face and size, centred), and the two on screen at
 * once read as one text running on. Where the browser can tie the fade to
 * the scroll itself, hero.css does it; elsewhere this does the same.
 */
export function HeroTagline() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()')) return;
    let y = 0;
    let vh = 0;
    let shown = -1;
    const job: FrameJob = {
      read: () => {
        y = window.scrollY;
        vh = window.innerHeight;
      },
      write: () => {
        const o = Math.min(1, Math.max(0, 1 - (y - FROM * vh) / ((TO - FROM) * vh)));
        if (o === shown) return;
        shown = o;
        el.style.opacity = String(o);
      },
    };
    const schedule = () => scheduleFrame(job);
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelFrame(job);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  // The name is in the header's title, so screen readers get it here too.
  // Non-selectable: throwing the head across it kept grabbing a text
  // selection. Sits under the head (z-40), which floats over it; the blood
  // keeps off it (Head3D).
  return (
    <h1
      ref={ref}
      id="hero-heading"
      data-blood-keepout=""
      className="hero-tagline t-title absolute inset-x-4 bottom-[21px] select-none text-center text-ink-strong"
    >
      <span className="sr-only">Timur, </span>
      {site.hero.tagline.map((line, i) => {
        // The employer in the site's secondary grey (hero.css), the rest as
        // it was.
        const [before, ...rest] = line.split(site.hero.employer);
        return (
          <Fragment key={line}>
            {/* A space between the lines for a screen reader ("…Higgsfield
                AI currently…"); between blocks it takes no room. */}
            {i > 0 && ' '}
            {/* Balanced: on a phone the long first line splits in two even
                halves instead of leaving one word on a line of its own. */}
            <span className="block text-balance">
              {rest.length ? (
                <>
                  {before}
                  <span className="hero-tagline__quiet">{site.hero.employer}</span>
                  {rest.join(site.hero.employer)}
                </>
              ) : (
                line
              )}
            </span>
          </Fragment>
        );
      })}
    </h1>
  );
}
