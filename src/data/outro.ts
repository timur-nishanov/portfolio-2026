import { menuLinks, type MenuLink } from './menu';
import { site } from './site';

// The last words on the home page (Outro): one paragraph, set line by line
// as the about block's is (about.ts), each line ending where a phrase does,
// the middle one the longest: one point about the work, that it is designed
// and built by the same hands, and the address last, in grey, with nothing
// after it to copy by mistake. No full stop ends it. It was a thank-you for
// scrolling and an invitation to throw the head about up top, which read as
// childish. The middle line is too long for a phone 360px wide or less:
// no-break spaces leave it one place to break there, after "sketch".
/** A part of a line: plain words, or quiet ones, set in the site's
    secondary grey (the address, as the about block's link is). */
export type OutroPart = string | { quiet: string };
export const outroText: OutroPart[][] = [
  ['I design and build,'],
  ['from\u00a0the\u00a0first\u00a0sketch to\u00a0the\u00a0code\u00a0that\u00a0ships.'],
  ['Say hi at ', { quiet: site.email }],
];

// The balls: the menu's links (menu.ts) and Spotify, the mail last, as
// Gmail's own envelope on a white disc rather than Google's G.
const spotify: MenuLink = {
  kind: 'external',
  label: 'Spotify',
  icon: '/icons/spotify.svg',
  href: 'https://open.spotify.com/user/31lvoci4gojqvzj2jydxepb7raje',
};
export const outroLinks: MenuLink[] = [
  ...menuLinks.filter((l) => l.kind === 'external'),
  spotify,
  ...menuLinks.filter((l) => l.kind === 'copy').map((l) => ({ ...l, icon: '/icons/gmail.svg' })),
];
