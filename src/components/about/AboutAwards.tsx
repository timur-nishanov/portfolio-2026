import Image from 'next/image';
import { Fragment } from 'react';
import { aboutText, awardPosters, type AboutLine } from '@/data/about';
import './about.css';

const lineText = (line: AboutLine) => (typeof line === 'string' ? line : line.text);

/** A paragraph's lines, one under another (about.css). */
function Lines({ lines, className }: { lines: AboutLine[]; className?: string }) {
  return (
    <p className={className}>
      {lines.map((line, i) => (
        <Fragment key={lineText(line)}>
          {i > 0 && ' '}
          <span>
            {typeof line === 'string' ? (
              line
            ) : (
              <a className="aw__link" href={line.href} target="_blank" rel="noopener noreferrer">
                {line.text}
              </a>
            )}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/**
 * About me, and the award diplomas under it (#awards, the menu's "Awards"):
 * the words in the middle of the column, and the three diplomas below them
 * dealt one after another onto a pile, each landing right over the one
 * before. The words scroll with the page; the pile holds in the middle of
 * the screen for a screen and a half of scroll while the diplomas come up
 * onto it one at a time, each on its own stretch, with time to see each
 * before the next covers it (about.css). This was a sticky stage three
 * screens tall, the words held and fading under the top while the diplomas
 * glided up over them into thin slivers: the page seemed to stick, and the
 * layers read as clutter.
 */
export function AboutAwards() {
  return (
    <section id="awards" aria-labelledby="about-heading" className="aw">
      {/* The menu's "Awards" lands with the words in the middle of the
          screen, not at the section's top: that is the air above them. */}
      <div className="aw__text" data-scroll-frame>
        <h2 id="about-heading" className="sr-only">
          About me and awards
        </h2>
        {aboutText.map((para) => (
          // A paragraph set again for a phone comes in both settings, and
          // only one of them shows (about.css).
          <Fragment key={lineText(para.lines[0])}>
            <Lines lines={para.lines} className={para.phone ? 'aw__wide' : undefined} />
            {para.phone && <Lines lines={para.phone} className="aw__phone" />}
          </Fragment>
        ))}
      </div>
      {/* The pile's track: the pile holds in the middle of the screen while
          the page scrolls the length of it, and the diplomas are dealt onto
          it meanwhile (about.css). */}
      <div className="aw__deal">
        <ol className="aw__stack" aria-label="Awards">
          {awardPosters.map((poster) => (
            <li key={poster.id} className="aw__poster" style={{ '--tilt': `${poster.tilt}deg` } as React.CSSProperties}>
              <Image
                src={poster.src}
                width={poster.width}
                height={poster.height}
                sizes="(max-width: 599px) 64vw, (max-width: 899px) 44vw, 380px"
                alt={poster.alt}
                loading="lazy"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
