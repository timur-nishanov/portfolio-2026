'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { outroLinks, outroText, type OutroPart } from '@/data/outro';
import { copyText } from '@/lib/clipboard';
import { createGlass, type GlassView } from '@/lib/glassSpheres';
import { clamp, lerp } from '@/lib/lerp';
import { zoomOf } from '@/lib/zoom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { hasFastWebGL } from '@/lib/webgl';
import { playChime } from './chime';
import './outro.css';

// How long "Copied" shows over the mail's ball, as in the menu.
const COPIED_MS = 1400;

/**
 * Entry choreography, as the old footer's balls had it. They drop in when the
 * screen is first scrolled to, and must not arrive as one rehearsed row —
 * each gets its own delay, drop height, sideways drift and bounciness, so they
 * land out of step. `slot` is where it comes down across the width (0 = left
 * edge, 1 = right); `lift` is how far above the top of the screen it starts,
 * in radii, from its lowest point.
 */
const DROPS = [
  { delay: 0.0, slot: 0.0, lift: 0.4, drift: 55, bounce: 0.77 },
  { delay: 0.46, slot: 0.25, lift: 3.4, drift: 40, bounce: 0.73 },
  { delay: 0.34, slot: 0.5, lift: 2.6, drift: -85, bounce: 0.68 },
  { delay: 0.62, slot: 0.75, lift: 1.9, drift: -50, bounce: 0.82 },
  { delay: 0.15, slot: 1.0, lift: 1.3, drift: 35, bounce: 0.79 },
];

// --- size --------------------------------------------------------------------
// Clear air between the last line of the words and the balls under them.
const CLEARANCE = 28; // px
// The least a ball comes down to; past it, it may touch the words.
const MIN_BALL = 64; // px
// The gap between balls laid out at rest (reduced motion).
const REST_GAP = 12; // px
// A ball partly past the screen's side still shows its logo, two fifths of
// it wide (outro.css), this far in from the edge.
const LOGO_EDGE = 14; // px
// The widest floor, in balls, for five as on a die (fit). Wider, the two on
// top come down almost on to the two at the bottom, and one of them may
// balance on the middle ball instead; from 1 + √3 on it stays there.
const DIE_FLOOR = 2.65;

// --- physics ------------------------------------------------------------------
// Balls of glass: they knock and spring apart, slide off one another and roll
// on along the floor; nothing holds them but the floor, the sides and each
// other. Holding one suspends it — it moves only while the button is down —
// and letting go hands its momentum back to the sim.
const GRAVITY = 2000; // px/s²
// Gone wholly off the top of the screen, after a throw or a knock, a ball is
// pulled back this many times harder: there is no ceiling, it still flies out
// of sight, but it turns there in a moment and comes back as fast as it left,
// rather than from somewhere high in the sky seconds later.
const ABOVE_PULL = 5;
// The glass has this much room above the stage, as a share of its height: a
// ball thrown up flies on over the page above and out of the screen, rather
// than being cut off at the stage's top edge, which is in sight wherever the
// screen shows some of the page above it (a phone with its bars tucked away
// is taller than the stage; a screen not scrolled to the end). Half the
// stage takes in what shows above it while a ball can be reached on the
// floor, or as the drop begins, three quarters of it on the screen.
const ABOVE = 0.5;
// How much of a knock comes back, off the sides and off another ball (off the
// floor it is each ball's own, in DROPS).
const WALL_BOUNCE = 0.8;
const BALL_BOUNCE = 0.86;
// Slower than this, a contact is a ball resting on something rather than a
// knock, and gives nothing back: a heap would never stop trembling otherwise.
const BOUNCE_MIN = 40; // px/s
// Friction across a knock between two balls, as a share of the knock: enough
// to send them off at a slant, too little to hold one on another, so a ball
// that lands on another's shoulder rolls off it into a hollow.
const BALL_FRICTION = 0.1;
// The floor: a knock on it keeps this much of a ball's roll, and resting on
// it, a ball is held back by up to this share of what presses it there, as
// much as a rolling ball is. A roll dies away in a second or two; a ball
// with another leaning on it rolls aside and lets it down, if there is room.
const FLOOR_GRIP = 0.94;
const FLOOR_FRICTION = 0.07;
// A step of the sim: four to a frame at 60Hz, so even a hard throw moves a
// ball well under its radius in one. The same on every screen, whatever its
// refresh rate: a drop then plays out exactly as it was rehearsed (cast).
const STEP = 1 / 240; // s
// What is left of a ball's speed after a step in the air: 0.95 of it a second.
const AIR = 0.95 ** STEP;
const MAX_THROW = 2600;
// The knock that rings: only real ones, not grazes or settling.
const CHIME_MIN = 320; // px/s
// At rest: every ball within a pixel of one spot for this long. The loop then
// parks itself until a grab, a resize or a fresh drop.
const QUIET_S = 0.6;
// A rehearsed drop has this long to come to rest, and this many are tried.
const REHEARSAL_S = 7;
const TAKES = 40;

type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The visible ball is the collision body, edge to edge. */
  r: number;
  /** Seconds until it is released from above; <= 0 means it is falling. */
  wait: number;
  bounce: number;
  /** Seconds it has stayed within a pixel of (px, py). */
  quietT: number;
  px: number;
  py: number;
  /** Where it is drawn (paint). */
  sx: number;
  sy: number;
  /** Wholly on the stage since it dropped in: off the top of the screen from
   *  then on, it is pulled back harder (ABOVE_PULL). Its drop in is plain
   *  gravity. */
  entered: boolean;
};

/** Lines set one under another (outro.ts), a space between them for
    whatever reads them as text. */
function Lines({ lines, className }: { lines: OutroPart[][]; className: string }) {
  return (
    <p className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span>
            {line.map((part, j) =>
              typeof part === 'string' ? (
                <Fragment key={j}>{part}</Fragment>
              ) : (
                <span key={j} className="outro__quiet">
                  {part.quiet}
                </span>
              ),
            )}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/** The words as the page set them, line by line, into the glass's sheet of
    the page: a ball passing over them shows them through the glass. */
function paintWords(ctx: CanvasRenderingContext2D, stage: HTMLElement) {
  const section = stage.parentElement;
  if (!section) return;
  const box = stage.getBoundingClientRect();
  const z = zoomOf(stage);
  const range = document.createRange();
  for (const span of section.querySelectorAll<HTMLElement>('.outro__text > span')) {
    const cs = getComputedStyle(span);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    // Its words, from each of its parts, gathered into runs on the lines
    // they were set on, a run to a colour (the address is grey).
    const runs: { text: string; left: number; top: number; color: string }[] = [];
    const walk = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const color = node.parentElement ? getComputedStyle(node.parentElement).color : cs.color;
      let at = 0;
      for (const word of (node.textContent ?? '').split(' ')) {
        if (word) {
          range.setStart(node, at);
          range.setEnd(node, at + word.length);
          const r = range.getBoundingClientRect();
          const last = runs[runs.length - 1];
          if (last && last.color === color && Math.abs(r.top - last.top) < 4) last.text += ` ${word}`;
          else runs.push({ text: word, left: r.left, top: r.top, color });
        }
        at += word.length + 1;
      }
    }
    for (const run of runs) {
      ctx.fillStyle = run.color;
      const ascent = ctx.measureText(run.text).fontBoundingBoxAscent;
      ctx.fillText(run.text, (run.left - box.left) / z, (run.top - box.top) / z + ascent);
    }
  }
}

/**
 * The links as big balls of glass (lib/glassSpheres), each with its logo in
 * it, that drop in from above when the screen is scrolled to, bounce, and
 * settle on its floor, as the old footer's did; they can be picked up and
 * thrown, and ring when they knock. A tap opens the link (the mail's copies
 * the address). Every return to the screen drops them in again. The balls
 * are the page's own links, moved by the sim; the glass is drawn over them,
 * and without WebGL a lit disc is painted behind each logo instead. With
 * reduced motion they simply rest on the floor.
 */
function Balls() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const elsRef = useRef<(HTMLElement | null)[]>([]);
  const reduced = useReducedMotion();
  const { scrollTo } = useSmoothScroll();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const els = elsRef.current.filter(Boolean) as HTMLElement[];
    if (els.length !== outroLinks.length) return;

    let W = stage.clientWidth;
    let H = stage.clientHeight;
    // Local px per visual px: the sim's constants are tuned in visual px.
    let zi = 1;
    const bodies: Body[] = [];
    // Whether the drop has begun (the screen in view; io, below).
    let running = false;
    // The glass's room above the stage (ABOVE), and where the top of the
    // screen is on the stage, each frame the sim runs.
    let above = 0;
    let sky = 0;

    // How big the balls are. On a wide screen, as big as the stylesheet has
    // them: the words leave room beside them, and the balls that heap on top
    // of the others may as well come to rest partly on them, glass that they
    // show through. Where the words take the whole width (a phone) a ball on them
    // would hide them, so there, and when the balls only rest (reduced
    // motion), the size comes down a pixel at a time until the heap they
    // would make stands clear of the last line: rows of as many as fit, each
    // nested into the one below (laid flat, with gaps, as rest() lays them).
    // Two to a row (a phone held upright) they don't nest: a ball wedged
    // against a wall sits straight on the one under it, a whole ball higher,
    // and on a short screen the heap came up over the words' last line (the
    // address). There each row is counted a whole ball tall.
    //   That left them small on a phone held upright. There the floor may run
    // on past the screen's sides (--spill, outro.css), as far as the balls
    // at its ends still show their logos, and the balls take the biggest
    // size at which one of two heaps stands clear of the last line: three on
    // the floor and two in the hollows between them, 1 + √3/2 balls tall; or
    // five as on a die, two on the floor at its ends, one held up between
    // them and two on that one, by the sides, the lower the wider the floor.
    // Most phones take the second, a ball nearly half the screen wide; a
    // short one takes the first. Left to chance the five come to rest higher
    // three times in five, a ball over the words; so a drop is rehearsed
    // before it is played, and only one that settles under the line is (cast).
    let line = -Infinity;
    const fit = () => {
      const section = stage.parentElement;
      if (!section) return;
      stage.style.removeProperty('--ball');
      stage.style.removeProperty('--spill');
      line = -Infinity;
      const w = stage.clientWidth;
      let words = 0;
      let wide = 0;
      section.querySelectorAll<HTMLElement>('.outro__text').forEach((p) => {
        words = Math.max(words, p.offsetTop + p.offsetHeight);
        wide = Math.max(wide, p.offsetWidth);
      });
      if (!reduced && (w - wide) / 2 >= els[0].offsetWidth) return;
      line = words + CLEARANCE / 2;
      const room = stage.clientHeight - words - CLEARANCE;
      const tall = (d: number) => {
        const gap = reduced ? REST_GAP : 0;
        const perRow = Math.max(1, Math.floor((w + gap) / (d + gap)));
        const rows = Math.ceil(els.length / perRow);
        if (reduced) return rows * d + (rows - 1) * gap;
        return d * (1 + (rows - 1) * (perRow <= 2 ? 1 : Math.sqrt(3) / 2));
      };
      const most = Math.floor(els[0].offsetWidth);
      let d = most;
      while (d > MIN_BALL && tall(d) > room) d--;
      for (let big = most; big > d && !reduced; big--) {
        const past = 0.3 * big - LOGO_EDGE;
        // A pixel to spare: three abreast fit in it, not wedged in.
        const three = 3 * big + 1;
        const die = Math.min(w + 2 * past, DIE_FLOOR * big);
        const apart = (die - big) / 2;
        let floor = 0;
        if (three <= w + 2 * past && big * (1 + Math.sqrt(3) / 2) <= room) floor = three;
        else if (die >= w && big + 2 * Math.sqrt(big * big - apart * apart) <= room) floor = die;
        if (floor < w) continue;
        d = big;
        stage.style.setProperty('--spill', `${((floor - w) / 2).toFixed(2)}px`);
      }
      stage.style.setProperty('--ball', `${d}px`);
    };
    fit();

    const layout = (initial: boolean) => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      zi = 1 / zoomOf(stage);
      els.forEach((el, i) => {
        const r = el.offsetWidth / 2;
        if (initial || !bodies[i]) {
          const d = DROPS[i % DROPS.length];
          // No two drops alike: a little either way in where and when.
          bodies[i] = {
            x: r + (W - 2 * r) * d.slot - d.drift * 0.5 + (Math.random() - 0.5) * r * 0.4,
            y: -r * (1 + d.lift),
            vx: d.drift * zi,
            vy: 0,
            r,
            wait: d.delay + Math.random() * 0.08,
            bounce: d.bounce,
            quietT: 0,
            px: 0,
            py: 0,
            sx: 0,
            sy: 0,
            entered: false,
          };
        } else {
          bodies[i].r = r;
          bodies[i].x = clamp(bodies[i].x, r, Math.max(r, W - r));
          bodies[i].y = Math.min(bodies[i].y, H - r);
        }
      });
    };
    // Reduced motion: no drop, the balls rest on the floor at once, in rows
    // from the bottom, centred.
    const rest = () => {
      const gap = REST_GAP;
      let i = 0;
      let floor = H;
      while (i < bodies.length) {
        const d = bodies[i].r * 2;
        const per = Math.max(1, Math.floor((W + gap) / (d + gap)));
        const row = bodies.slice(i, i + per);
        const width = row.length * d + (row.length - 1) * gap;
        row.forEach((b, k) => {
          b.x = (W - width) / 2 + b.r + k * (d + gap);
          b.y = floor - b.r;
          b.vx = b.vy = 0;
          b.wait = 0;
          b.entered = true;
        });
        floor -= d + gap;
        i += per;
      }
    };
    layout(true);
    if (reduced) rest();

    let rehearsing = false;
    const chime = (b: Body, speed: number) => {
      if (rehearsing) return;
      playChime(speed / zi / 520, clamp((b.x / W) * 2 - 1, -0.8, 0.8), {
        pitch: clamp(150 / (b.r / zi), 0.4, 0.85),
        level: 0.55,
      });
    };

    // The ball the pointer holds, if any (below).
    let dragging = -1;

    // --- the glass ---------------------------------------------------------
    // Each ball reads the page (the words) where it is, and carries its logo
    // from a sheet of its own, a cell a ball wide for each.
    let view: GlassView | undefined;
    let cell = 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sheets = () => {
      if (!view) return;
      // The canvas reaches up past the stage by this much (outro.css).
      above = Math.round(H * ABOVE);
      stage.style.setProperty('--above', `${above}px`);
      view.size(W, H + above);
      // The words are only ever seen through a passing ball, bent and a
      // touch larger: a sheet the stage's size at 1.5x is plenty, and a
      // quarter of what the screen's density would cost.
      view.page(W, H, (ctx) => paintWords(ctx, stage), Math.min(dpr, 1.5));
      cell = Math.max(...bodies.map((b) => b.r * 2));
      view.carry(
        cell * els.length,
        cell,
        (ctx, shrink) => {
          els.forEach((el, i) => {
            const logo = el.querySelector<HTMLImageElement>('.outro__logo');
            if (!logo?.complete || !logo.naturalWidth) return;
            const size = logo.offsetWidth * shrink;
            ctx.drawImage(logo, i * cell + (cell - size) / 2, (cell - size) / 2, size, size);
          });
        },
        dpr,
      );
    };
    const glass = () => {
      if (!view) return;
      bodies.forEach((b, i) => {
        // On the canvas, which starts above the stage; the words' sheet is
        // the stage's own. A ball still waiting for its drop is drawn off the
        // canvas: in the room above the stage it would hang in the air, over
        // the page above.
        const out = !reduced && (!running || b.wait > 0);
        view!.set(i, b.sx, out ? -4 * b.r : b.sy + above, b.r, b.sx, b.sy, [i * cell + cell / 2, cell / 2]);
      });
      view.render();
    };
    // Time the sim has yet to step through, less than a STEP of it.
    let spare = 0;
    const paint = () => {
      bodies.forEach((b, i) => {
        // Carried on through the spare time, so that it moves evenly on a
        // screen whose frames are no whole number of steps.
        const on = i === dragging || b.wait > 0 ? 0 : spare;
        b.sx = on ? clamp(b.x + b.vx * on, b.r, Math.max(b.r, W - b.r)) : b.x;
        b.sy = on ? Math.min(b.y + b.vy * on, H - b.r) : b.y;
        const half = els[i].offsetWidth / 2;
        els[i].style.transform = `translate3d(${(b.sx - half).toFixed(2)}px, ${(b.sy - half).toFixed(2)}px, 0)`;
      });
      glass();
    };
    paint();

    let gone = false;
    const flat =
      window.matchMedia('(forced-colors: active)').matches ||
      window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
    // three.js (lib/three) comes in only here, and only once the visitor is on the way
    // down: on the first scroll, or with this screen three screens off.
    // Fetched at mount, it was 175KB of script run on every visit to the
    // page, balls seen or not, and the heaviest task of the first seconds on
    // a phone; the live head fetches the same chunks anyway wherever it
    // runs, so nothing is later where the glass is wanted.
    let asked = false;
    const load = () => {
      if (asked || gone) return;
      asked = true;
      nearby.disconnect();
      window.removeEventListener('scroll', load);
      // No GPU (lib/webgl): the discs the stylesheet paints stand in, as the
      // still head does for the head, and three.js is not fetched at all.
      if (!hasFastWebGL()) return;
      import('@/lib/three').then((THREE) => {
        if (gone) return;
        view = createGlass(THREE, canvas, els.length, stage, 1);
        if (!view) return;
        stage.setAttribute('data-gl', '');
        // A context the browser took back (a tab left in the background on
        // a phone): the logos show plain until it is given back, then the
        // glass is drawn once more, as the loop at rest would not.
        canvas.addEventListener('webglcontextlost', () => stage.removeAttribute('data-gl'));
        canvas.addEventListener('webglcontextrestored', () => {
          if (gone) return;
          stage.setAttribute('data-gl', '');
          sheets();
          glass();
        });
        sheets();
        glass();
        // The words and the logos drawn again once their face and pictures
        // are in.
        const logos = els.map((el) => el.querySelector<HTMLImageElement>('.outro__logo'));
        Promise.all([document.fonts?.ready, ...logos.map((img) => img?.decode().catch(() => {}))])
          .then(() => {
            if (gone) return;
            sheets();
            glass();
          })
          .catch(() => {});
      });
    };
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) load();
      },
      { rootMargin: '300% 0px' },
    );
    if (!flat) {
      nearby.observe(stage);
      window.addEventListener('scroll', load, { passive: true });
    }

    // --- grab / throw (only while the pointer is held down on a ball) -------
    let lastPX = 0;
    let lastPY = 0;
    let lastT = 0;
    let moved = false;
    const local = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const z = zoomOf(stage);
      return { x: (e.clientX - rect.left) / z, y: (e.clientY - rect.top) / z };
    };
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      const p = local(e);
      // No setPointerCapture: it retargets the follow-up events to the
      // stage, and the click never reached the link.
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r) {
          dragging = i;
          moved = false;
          lastPX = p.x;
          lastPY = p.y;
          lastT = performance.now();
          b.vx = b.vy = 0;
          for (const o of bodies) o.quietT = 0;
          wake();
          break;
        }
      }
    };
    const onMove = (e: PointerEvent) => {
      if (dragging < 0) return;
      const p = local(e);
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastT) / 1000, 1 / 240), 1 / 30);
      const b = bodies[dragging];
      const dx = p.x - lastPX;
      const dy = p.y - lastPY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      // Follows the pointer exactly while held, kept inside the stage.
      b.x = clamp(p.x, b.r, Math.max(b.r, W - b.r));
      b.y = clamp(p.y, b.r, Math.max(b.r, H - b.r));
      // Smoothed velocity, but quick to a flick, so the release has momentum.
      b.vx = lerp(b.vx, dx / dt, 0.6);
      b.vy = lerp(b.vy, dy / dt, 0.6);
      lastPX = p.x;
      lastPY = p.y;
      lastT = now;
      e.preventDefault();
    };
    const onUp = () => {
      if (dragging < 0) return;
      const b = bodies[dragging];
      // The flick capped, so it can't be launched like a bullet.
      const s = Math.hypot(b.vx, b.vy);
      if (s > MAX_THROW * zi) {
        b.vx = (b.vx / s) * MAX_THROW * zi;
        b.vy = (b.vy / s) * MAX_THROW * zi;
      }
      dragging = -1;
    };
    // A link opening in a new tab can take the pointer before pointerup
    // arrives: any of these ends the grab, and its stale velocity with it.
    const release = () => {
      if (dragging < 0) return;
      bodies[dragging].vx = 0;
      bodies[dragging].vy = 0;
      dragging = -1;
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') release();
    };
    // A throw must not also open the link or copy the address: caught on the
    // way down, before the page's own handlers.
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };
    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', onVisibility);
    els.forEach((el) => el.addEventListener('click', onClick, true));

    // --- loop ---------------------------------------------------------------
    let raf = 0;
    let last = performance.now();
    // Whether a ball has gone off the top of the screen again (tick).
    let flew = false;

    // One step of the sim.
    const tick = () => {
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        // Held above the stage until its own delay has run out, so that they
        // arrive out of step.
        if (b.wait > 0) b.wait -= STEP;
        if (i === dragging || b.wait > 0) continue;
        if (!b.entered && b.y >= b.r) b.entered = true;
        const gone = b.entered && b.y < sky - b.r;
        if (gone) flew = true;
        b.vy += GRAVITY * (gone ? ABOVE_PULL : 1) * zi * STEP;
        b.vx *= AIR;
        b.vy *= AIR;
        b.x += b.vx * STEP;
        b.y += b.vy * STEP;
      }

      // Ball against ball: pushed apart, then the knock along the line between
      // their centres, as much of it given back as glass gives. Only a knock
      // has friction across it; a ball merely resting on another slides, as
      // it would roll, off its shoulder and into a hollow. The held ball is
      // the pointer's, and gives way to nothing.
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (a.wait > 0 || b.wait > 0) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          const min = a.r + b.r;
          if (d === 0 || d >= min) continue;
          const ia = i === dragging ? 0 : 1;
          const ib = j === dragging ? 0 : 1;
          const nx = dx / d;
          const ny = dy / d;
          const push = (min - d) / (ia + ib);
          a.x -= nx * push * ia;
          a.y -= ny * push * ia;
          b.x += nx * push * ib;
          b.y += ny * push * ib;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn >= 0) continue; // already parting
          if (-vn > CHIME_MIN * zi) chime(a, -vn);
          const knock = -vn > BOUNCE_MIN * zi;
          const jn = (-(1 + (knock ? BALL_BOUNCE : 0)) * vn) / (ia + ib);
          let jt = 0;
          if (knock) {
            const vt = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
            jt = clamp(-vt / (ia + ib), -BALL_FRICTION * jn, BALL_FRICTION * jn);
          }
          const jx = jn * nx - jt * ny;
          const jy = jn * ny + jt * nx;
          a.vx -= jx * ia;
          a.vy -= jy * ia;
          b.vx += jx * ib;
          b.vy += jy * ib;
        }
      }

      // The sides and the floor, after the push apart, which may have shoved
      // a ball into them. The top stays open: balls arrive through it, and a
      // good throw may leave that way and come back down.
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (i === dragging || b.wait > 0) continue;
        if (b.x < b.r || b.x > W - b.r) {
          const out = b.x < b.r ? -1 : 1;
          const into = b.vx * out;
          b.x = out < 0 ? b.r : W - b.r;
          if (into > CHIME_MIN * zi) chime(b, into);
          if (into > 0) b.vx = into > BOUNCE_MIN * zi ? -b.vx * WALL_BOUNCE : 0;
        }
        if (b.y >= H - b.r) {
          b.y = H - b.r;
          if (b.vy <= 0) continue;
          if (b.vy > CHIME_MIN * zi) chime(b, b.vy);
          if (b.vy > BOUNCE_MIN * zi) {
            // Each keeps its own give, so they stop tossing in step; a knock
            // on the floor takes a little of the roll.
            b.vy = -b.vy * b.bounce;
            b.vx *= FLOOR_GRIP;
          } else {
            // Resting on the floor: friction up to a share of what presses it
            // there, so a roll dies away and a ball under a load stands firm.
            const press = b.vy;
            b.vy = 0;
            b.vx -= clamp(b.vx, -FLOOR_FRICTION * press, FLOOR_FRICTION * press);
          }
        }
      }
    };

    // Whether every ball has kept within a pixel of one spot for a while,
    // `dt` seconds on from the last time it was asked.
    const resting = (dt: number) => {
      let still = true;
      bodies.forEach((b, i) => {
        if (b.wait > 0 || i === dragging || Math.hypot(b.x - b.px, b.y - b.py) > zi) {
          b.px = b.x;
          b.py = b.y;
          b.quietT = 0;
        } else {
          b.quietT += dt;
        }
        if (b.quietT < QUIET_S) still = false;
      });
      return still;
    };

    // A drop played through unseen and unheard: whether its heap comes to
    // rest under the line, in time, no ball going off the top on the way
    // (where it would be pulled back by how far the page is scrolled just
    // then, and the drop not play out as rehearsed).
    const rehearse = () => {
      rehearsing = true;
      flew = false;
      sky = 0;
      let still = false;
      for (let t = 0; t < REHEARSAL_S && !still && !flew; t += STEP) {
        tick();
        still = resting(STEP);
      }
      rehearsing = false;
      return still && !flew && bodies.every((b) => b.y - b.r >= line);
    };
    // The drop about to be played, `below` the stage's top being that far
    // down the screen: the first take that comes to rest as it should, or
    // the last one if none does. It then plays out the same, step for step,
    // unless a ball is caught on the way.
    const cast = (below: number) => {
      for (let take = 1; take <= TAKES; take++) {
        layout(true);
        // They start above the top of the screen rather than the stage's,
        // which is lower wherever the screen shows some of the page above
        // it: the glass has room there, and a ball would come into sight
        // already in the air.
        for (const b of bodies) b.y -= below;
        // Where they may lie on the words, any heap will do.
        if (line === -Infinity || take === TAKES) return;
        const start = bodies.map((b) => ({ ...b }));
        const good = rehearse();
        bodies.forEach((b, i) => Object.assign(b, start[i]));
        if (good) return;
      }
    };

    const step = (now: number) => {
      const frame = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      // Not before the screen is in view.
      if (running) {
        sky = -stage.getBoundingClientRect().top * zi;
        for (spare += frame; spare >= STEP; spare -= STEP) tick();
      }
      paint();

      // At rest, the loop parks itself.
      const moving = !resting(frame) || dragging >= 0;
      if (!moving) for (const b of bodies) b.vx = b.vy = 0;
      // Off screen, it waits for the next reveal.
      raf = moving && running ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (raf || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    // The drop starts once most of the screen is in view; every return gets
    // the show again: once it is off screen, the heap is parked above the
    // stage with fresh delays, painted at once so the old pose can't flash.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (reduced) return;
        if (entry.intersectionRatio >= 0.75 && !running) {
          cast(Math.max(0, entry.boundingClientRect.top * zi));
          spare = 0;
          running = true;
          wake();
        } else if (!entry.isIntersecting && running && dragging < 0) {
          running = false;
          cancelAnimationFrame(raf);
          raf = 0;
          layout(true);
          paint();
        }
      },
      { threshold: [0, 0.75] },
    );
    // The section, not the stage: on a phone the stage may run on past the
    // screen's sides (fit), and then no more than five sixths of it are ever
    // in view.
    io.observe(stage.parentElement ?? stage);
    // The keyboard: a Tab onto a ball still parked above the stage (the
    // screen not yet three quarters in view) had the browser scroll up to
    // where the ball waits, out of sight, five presses in a row. The screen
    // comes into view instead, and the drop plays as for a scroll (io).
    const onFocusIn = () => {
      const r = stage.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= window.innerHeight) return;
      scrollTo(r.top + window.scrollY, { offset: 0 });
    };
    stage.addEventListener('focusin', onFocusIn);

    // A new size of screen, or the words set again in their own face, may
    // leave other room under them.
    const refit = () => {
      fit();
      layout(false);
      if (reduced) rest();
      for (const o of bodies) o.quietT = 0;
      sheets();
      paint();
      if (running) wake();
    };
    const ro = new ResizeObserver(refit);
    // The section, not the stage, whose width fit() itself may change.
    ro.observe(stage.parentElement ?? stage);
    document.fonts?.ready
      .then(() => {
        if (!gone) refit();
      })
      .catch(() => {});

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener('focusin', onFocusIn);
      nearby.disconnect();
      window.removeEventListener('scroll', load);
      stage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', onVisibility);
      els.forEach((el) => el.removeEventListener('click', onClick, true));
      stage.removeAttribute('data-gl');
      view?.dispose();
    };
  }, [reduced, scrollTo]);

  const copy = async (value: string) => {
    await copyText(value);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <div ref={stageRef} className="outro__stage">
      <canvas ref={canvasRef} className="outro__canvas" aria-hidden="true" />
      <ul className="outro__balls">
        {outroLinks.map((l, i) => {
          const logo = (
            // eslint-disable-next-line @next/next/no-img-element
            // fetchPriority: no preload in the page's head for a logo five
            // screens down (React hoists one for every picture it serves).
            <img className="outro__logo" src={l.icon} alt="" width={16} height={16} fetchPriority="low" draggable={false} />
          );
          const ref = (n: HTMLElement | null) => {
            elsRef.current[i] = n;
          };
          return (
            <li key={l.label}>
              {l.kind === 'external' ? (
                <a
                  ref={ref}
                  className="outro__ball"
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  // Or the browser drags a ghost of the URL along with a throw.
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                >
                  {logo}
                </a>
              ) : (
                <button
                  ref={ref}
                  type="button"
                  className="outro__ball"
                  aria-label={`Copy ${l.label} address`}
                  onClick={() => copy(l.value)}
                >
                  {logo}
                  <span className="outro__note" data-on={copied ? '' : undefined} aria-hidden="true">
                    {l.copiedLabel}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Email address copied to the clipboard' : ''}
      </span>
    </div>
  );
}

/**
 * The end of the home page: a last word in the middle of the screen, and the
 * links falling in round it as balls of glass.
 */
export function Outro() {
  return (
    <section id="contact" aria-labelledby="outro-heading" className="outro">
      <h2 id="outro-heading" className="sr-only">
        Contact
      </h2>
      <Lines lines={outroText} className="outro__text" />
      <Balls />
    </section>
  );
}
