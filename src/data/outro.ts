import { menuLinks, type MenuLink } from './menu';
import { site } from './site';

// The last words on the home page (Outro): one paragraph, set line by line
// as the about block's is (about.ts), each line ending where a phrase does,
// the middle one the longest: a thank-you, the head on the first screen
// (thrown at the walls, it now and then says "khm", impactSound), and the
// address last, in grey, with nothing after it to copy by mistake. The middle line is
// too long for a phone 360px wide or less: no-break spaces leave it one place
// to break there, after "up", so it never splits "my head around".
/** A part of a line: plain words, or quiet ones, set in the site's
    secondary grey (the address, as the about block's link is). */
export type OutroPart = string | { quiet: string };
export const outroText: OutroPart[][] = [
  ['Thanks for scrolling all the way down.'],
  ['You\u00a0can\u00a0go\u00a0back\u00a0up and\u00a0throw\u00a0my\u00a0head\u00a0around,'],
  ['or say hi at ', { quiet: site.email }],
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
