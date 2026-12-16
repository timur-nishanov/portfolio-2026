import { menuLinks, type MenuLink } from './menu';
import { site } from './site';

// The last words on the home page (Outro): one paragraph, set line by line
// as the about block's is (about.ts): what the work holds to, that design
// can be great under any constraints, and the address under it, in grey,
// with nothing after it to copy by mistake. No full stop ends it. Each is
// one line on a phone 360px wide as on a wide screen, the address about
// four fifths of the line above, so the two keep one shape everywhere.
// It was a thank-you for scrolling and an invitation to throw the head
// about up top, which read as childish, then three lines on designing and
// building, the middle one running the width of a phone.
/** A part of a line: plain words, or quiet ones, set in the site's
    secondary grey (the address, as the about block's link is). */
export type OutroPart = string | { quiet: string };
export const outroText: OutroPart[][] = [
  ['Design can be great under any constraints.'],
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
