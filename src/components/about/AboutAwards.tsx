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
 * one after another, each a little to one side of the one before and laid
 * over its lower part. Everything scrolls with the page and nothing is
 * held; the diplomas only differ a little in speed, the later the faster,
 * so each keeps riding further onto the one before all the way across the
 * screen (about.css). This was a sticky stage three screens tall, the words
 * held and fading under the top while the diplomas glided up over them into
 * thin slivers: the page seemed to stick, and the layers read as clutter.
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
    </section>
  );
}
