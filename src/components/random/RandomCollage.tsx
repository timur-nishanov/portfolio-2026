'use client';

import { useEffect, useRef } from 'react';
import { collage, type CollageMockup, type CollageVideo } from '@/data/randomCollage';
import { MonitorMockup } from '@/components/showcase/MonitorMockup';
import { PhoneMockup } from '@/components/showcase/PhoneMockup';
import { useLazyVideo, type VideoWatch } from '@/hooks/useLazyVideo';
import { cancelFrame, scheduleFrame, type FrameJob } from '@/lib/frame';
import './random-collage.css';

/** A clip runs while at least half of it is on the screen (of the screen's
    height, for one taller than it). Started on its first sliver, three or
    four of these 60fps clips decoded at once on a phone, two of them
    showing an edge. */
const CLIP_WATCH: VideoWatch = { share: 0.5, hold: 0, restart: false };

/** A project's clip; its source and poster are attached on approach (useLazyVideo). */
function Clip({ video }: { video: CollageVideo }) {
  const ref = useLazyVideo(video.src, video.poster, CLIP_WATCH);
  return (
    <>
      <video
        ref={ref}
        className="rc__video"
        width={video.width}
        height={video.height}
        autoPlay
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
      />
      {/* What the clip shows, as text (see PhoneMockup). */}
      <span className="sr-only">{video.alt}</span>
    </>
  );
}

/** A case card's preview: the recording in the site's iPhone or monitor
    frame, centred on the stage (random-collage.css). */
function Mockup({ mockup }: { mockup: CollageMockup }) {
  return (
    <div className="rc__device">
      {mockup.device === 'phone' ? (
        <PhoneMockup phone={mockup.screen} watch={CLIP_WATCH} />
      ) : (
        <MonitorMockup screen={mockup.screen} watch={CLIP_WATCH} />
      )}
    </div>
  );
}

/** A mockup's stage: an upright one for a phone, as the renders' phones
    stand on 4:5; a wide one for a monitor, as the iMacs' 16:9, and 4:3 on a
    phone, where 16:9 left the monitor small (as the iMacs' phoneAspect). */
const STAGE = { phone: { ar: '4 / 5', phone: undefined }, monitor: { ar: '16 / 9', phone: '4 / 3' } };

/** Wide, upright, or square, by its sides. */
const shapeOf = (width: number, height: number) => (height > width ? 'upright' : height === width ? 'square' : 'wide');

// How far each card lags behind the page each way while it crosses the
// screen, as a share of the screen's height: the tall ones more than the
// wide ones, so the cards drift a little against each other. The same
// numbers are in random-collage.css (--drift).
const DRIFT = { wide: 0.035, tall: 0.075 };

/**
 * The Playground (#playground, the menu's "Playground"; it was Random): one
 * big clip per project, one under another down the middle of the page, as
 * the work on olliewagner.com, with the title centred under it in the case
 * cards' style. As the side card in glossar.app's "Seamless fluency", each
 * card moves a touch slower than the page while it crosses the screen, by
 * its own amount, so they read as layers; the clips themselves stay whole.
 * Nothing moves under reduced motion.
 */
export function RandomCollage() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = ref.current;
    if (!sec) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Where the browser can tie an animation to the scroll itself, the
    // stylesheet does it (random-collage.css): it then moves with the scroll
    // on the compositor, and a phone's native scroll never leaves it behind.
    if (CSS.supports('animation-timeline: view()')) return;
    const items = [...sec.querySelectorAll<HTMLElement>('.rc__item')];
    const cards = items.map((item) => item.firstElementChild as HTMLElement);
    const rects = items.map(() => ({ top: 0, height: 0 }));
    const drawn = items.map(() => '');
    // On a phone the clips are a plain list, and none drifts (random-collage.css).
    const list = window.matchMedia('(max-width: 899px)');
    let vh = 0;
    const job: FrameJob = {
      read: () => {
        vh = window.innerHeight;
        items.forEach((item, i) => {
          // The list item stays where the layout put it; its card moves.
          const r = item.getBoundingClientRect();
          rects[i].top = r.top;
          rects[i].height = r.height;
        });
      },
      write: () => {
        items.forEach((item, i) => {
          if (list.matches) {
            if (drawn[i]) {
              drawn[i] = '';
              cards[i].style.transform = '';
            }
            return;
          }
          const r = rects[i];
          if (r.top + r.height < -vh * 0.2 || r.top > vh * 1.2) return;
          // -1 as the item comes in at the bottom, 1 as it leaves at the top.
          const t = Math.max(-1, Math.min(1, (2 * (vh - r.top)) / (vh + r.height) - 1));
          const drift = DRIFT[item.dataset.shape === 'wide' ? 'wide' : 'tall'];
          const transform = `translate3d(0, ${(t * drift * vh).toFixed(1)}px, 0)`;
          if (transform === drawn[i]) return;
          drawn[i] = transform;
          cards[i].style.transform = transform;
        });
      },
    };
    // Only while the section is anywhere near the screen.
    let near = false;
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near) scheduleFrame(job);
      },
      { rootMargin: '50% 0px' },
    );
    io.observe(sec);
    const schedule = () => {
      if (near) scheduleFrame(job);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelFrame(job);
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <section ref={ref} id="playground" aria-labelledby="playground-heading" className="rc">
      <h2 id="playground-heading" className="sr-only">
        Playground
      </h2>
      <ul className="rc__list">
        {collage.map((item) => {
          // A clip's box is its own shape (on a phone perhaps one set for it
          // there); a mockup's, its stage.
          const box =
            'video' in item
              ? {
                  ar: `${item.video.width} / ${item.video.height}`,
                  phone: item.video.phoneAspect,
                  shape: shapeOf(item.video.width, item.video.height),
                }
              : { ...STAGE[item.mockup.device], shape: item.mockup.device === 'phone' ? 'upright' : 'wide' };
          return (
            <li
              key={item.id}
              className="rc__item"
              data-shape={box.shape}
              data-size={item.small ? 'small' : undefined}
            >
              <div className="rc__card">
                <div
                  className={'video' in item ? 'rc__media' : 'rc__media rc__stage'}
                  data-device={'mockup' in item ? item.mockup.device : undefined}
                  style={
                    {
                      '--ar': box.ar,
                      '--ar-phone': box.phone,
                    } as React.CSSProperties
                  }
                >
                  {'video' in item ? <Clip video={item.video} /> : <Mockup mockup={item.mockup} />}
                </div>
                <h3 className="rc__title">{item.title}</h3>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
