// The Playground block after the awards (RandomCollage; it was Random): a
// big clip per project, one under another down the middle of the page, its
// title underneath.

import { assets } from './assets';
import type { PhoneScreen } from './showcase';

export type CollageVideo = {
  src: string;
  poster: string;
  width: number;
  height: number;
  alt: string;
  /** On a phone, a shape of its own (CSS aspect ratio), the clip cropped at
   *  its sides to fill it: an iMac render has grey to spare either side of
   *  the device, and at a phone's width the iMac came out small. */
  phoneAspect?: string;
};

/** A case card's preview, as it was on the home page: a screen recording in
 *  the site's iPhone or monitor frame (PhoneMockup, MonitorMockup), on a
 *  stage of the cards' grey, as the renders' devices stand on theirs. */
export type CollageMockup = { device: 'phone' | 'monitor'; screen: PhoneScreen };

export type CollageItem = {
  id: string;
  /** What it is, plainly: the project, and the part of it shown if there is
   *  more than one. Not what the picture shows; the alt says that. */
  title: string;
  /** Set smaller than the others: its source is small, and at their size it
   *  comes out soft. */
  small?: boolean;
} & ({ video: CollageVideo } | { mockup: CollageMockup });

// The strongest clips only: the two posters went, and with them the clips
// that read as plain screens or said again what another one says (Beri
// Zaryad's two map flows, Chums' welcome, Cedro's streak, the third Kritika
// clip); the Dynamic Island concept went too, as asked. Three of the old
// case cards' previews came back as mockups: Chums' and Alice's phones and
// Urbantiger's monitor. Fourteen, wide and tall strictly in turn, seven of
// each (the tall ones 4:5, Kritika's first a square as tall), so no two of
// a shape follow each other down the column: no two sites (Alt's, Artem's,
// Stepicon's, Urbantiger's, Moneta's) and no two light phones (Kritika's,
// the haggling concept, Chums, Beri Zaryad) either. Alt's site opens the
// block, wide, as it came: a plain recording of the page, with no stage
// round it, as asked. Kritika's collecting comes next, asked for high up,
// in place of a mockup of the same further down (the case card's preview);
// then Artem's site (the site the awards above are for), the haggling
// concept, asked for up top too, and Kritika again, filmed on a phone, three
// down from the first; then the design battle, as chosen, and the Opus
// experiment between Stepicon's site and Urbantiger's. Beri Zaryad's return
// closes the block, as asked, upright after the 3D loop.
//
// Alt's site, the filmed ones (the app in hand) and the 3D loop aside,
// every clip is a render on a plain background, a warm grey with a vignette
// or white; those backgrounds are brought to the case cards' #e6e6e7, flat,
// without the devices' shadows (kept, they and the vignette's banding read
// as dirt round the devices), the devices left as they were. A new render
// goes the same way (scripts/recolor-random.py), or its background shows
// warmer. A phone that stands still on white (Beri Zaryad's return, the
// haggling concept) goes by one mask of the phone for the whole clip
// instead (on the haggling concept, the flood left the phone's bluish
// shadow under it in blocks); one that is zoomed in on (Kritika's), by one
// outline of the phone carried along with it (there the flood took the
// phone's white screen too).
export const collage: CollageItem[] = [
  {
    id: 'alt',
    title: 'Alt landing page',
    video: {
      // 2a38c805…7b.mp4 as it came, its frames untouched (only the file's
      // metadata dropped): 1280×800 (16:10), 60fps, no audio, its last frame
      // running into its first. Encoded again at CRF 20 to 23 it came out
      // 7.5 to 10.4MB, to the 5.2 it is.
      src: '/random/alt-site.mp4',
      poster: '/random/alt-site.webp',
      width: 1280,
      height: 800,
      alt: 'The Alt site: an eye’s iris, its fibres turning into lines of tiny text round the pupil, where “Alt text for your whole website” and a Get Alt button sit. The cursor stirs the lines back into the iris’s colours, the Product menu opens on Write, Review, Translate and Monitor, and the page scrolls on to “AI agents read your site and skip the pictures. Alt looks at every image and writes down what it sees.”, lit up word by word, before the iris comes back',
    },
  },
  {
    id: 'kritika-collect',
    title: 'Kritika, a film review app I’m building in SwiftUI',
    video: {
      // 7085d8a7…88.mp4, an iPhone on a light stage, zoomed in on and out
      // again, 1080×1080, the stage the cards' grey and the phone's shadow
      // gone (its outline, buttons and all, carried from frame to frame),
      // 60fps, CRF 20, no audio.
      src: '/random/kritika-collect.mp4',
      poster: '/random/kritika-collect.webp',
      width: 1080,
      height: 1080,
      alt: 'Kritika on an iPhone: the page of a film, Chimera, its ratings and a review. Up close, the film’s stamp is peeled off the page and flies up into a pill that says “Added to Collection”, hearts burst out of the pill, and the stamp is back in its place',
    },
  },
  {
    id: 'artem',
    title: 'Artem Shcherbakov’s site',
    video: {
      src: '/random/artem-site.mp4', // artem_404_1600x1200_60.mp4, 1600×1200 (4:3), 60fps, no audio
      poster: '/random/artem-site.webp',
      width: 1600,
      height: 1200,
      alt: 'The artemartemartem.com 404 page in a browser: “page not found” inks in, and cut-out heads trail the cursor across it',
    },
  },
  {
    id: 'haggling',
    title: 'Haggling concept',
    video: {
      // eb7ab892…58.mp4, an iPhone standing still on white with its shadow,
      // 1080×1080, cut to 864×1080 (4:5) round the phone, the white the
      // cards' grey and the shadow gone (one mask of the phone for the whole
      // clip), 60fps, CRF 20, no audio.
      src: '/random/haggling.mp4',
      poster: '/random/haggling.webp',
      width: 864,
      height: 1080,
      alt: 'An iPhone, haggling over a pocket radio listed at $180: two glass blobs above a price dial. The offer is dialled to $150 and sent; the blobs wait for the reply, merge into one green blob that says “ok, ok”, and turn into a tick. Then an offer of $140, the blobs stretching for each other, and a counter of $150 to accept',
    },
  },
  {
    id: 'kritika',
    title: 'Kritika, running on an iPhone',
    video: {
      src: '/random/kritika.mp4', // C0418.mp4, unsqueezed to 1400×978, no audio
      poster: '/random/kritika.webp',
      width: 1400,
      height: 978,
      alt: 'Kritika on an iPhone in the hand: from the list of reviews to a film’s page, its stamp pulled off into the collection',
    },
  },
  {
    id: 'design-battle',
    title: 'Design battle app',
    small: true,
    video: {
      src: '/random/design-battle.mp4', // IMG_8333.MOV, 848×848 cut to 678×848 (4:5) round the phone, 25fps, no audio
      poster: '/random/design-battle.webp',
      width: 678,
      height: 848,
      alt: 'A phone on a wooden table: the semifinals of a design battle, a countdown to the final, a live duel at 128 votes and its brief; then “who wins?”, two onboarding screens swiped between, and a vote',
    },
  },
  {
    id: 'stepicon',
    title: 'Stepicon 2026 landing page',
    video: {
      src: '/random/stepicon-site.mp4', // stepicon_mockup_1080p60.mp4, 1600×900, 60fps, no audio
      poster: '/random/stepicon-site.webp',
      width: 1600,
      height: 900,
      alt: 'The Stepicon 2026 site on an iMac: the conference for people who build learning products',
      // The iMac spans x 247–1355 of 1600 from 52px down: at 4:3 the crop
      // keeps 200–1400, as much grey either side of it as above.
      phoneAspect: '4 / 3',
    },
  },
  {
    id: 'opus-experiment',
    title: 'Quick experiment with Opus 5.5',
    video: {
      src: '/random/opus-experiment.mp4', // D4OzCiDYGSrnN6HD.mp4, 960×1200 (4:5), 60fps, no audio
      poster: '/random/opus-experiment.webp',
      width: 960,
      height: 1200,
      alt: 'A reward screen on an iPhone: hold to unlock, and a chrome drop bursts into a star',
    },
  },
  {
    id: 'urbantiger',
    title: 'Urbantiger online store',
    mockup: {
      device: 'monitor',
      screen: {
        framed: true,
        type: 'video',
        src: assets.urbantigerCaseVideo,
        poster: assets.urbantigerCasePoster,
        alt: 'Urbantiger: choosing a gift card design',
      },
    },
  },
  {
    id: 'chums',
    title: 'Chums, a Web3 messenger',
    mockup: {
      device: 'phone',
      screen: {
        framed: true,
        type: 'video',
        src: assets.chumsCaseVideo,
        poster: assets.chumsCasePoster,
        alt: 'Chums messenger: the chat list and a conversation',
      },
    },
  },
  {
    id: 'moneta',
    title: 'Moneta website concept',
    video: {
      src: '/random/moneta-site.mp4', // moneta_mockup_1080p60_1.mp4, 1600×900, 60fps, no audio
      poster: '/random/moneta-site.webp',
      width: 1600,
      height: 900,
      alt: 'The Moneta site on an iMac: online payments and settlements, and its journal',
      phoneAspect: '4 / 3', // the same iMac, placed as Stepicon's
    },
  },
  {
    id: 'alice',
    title: 'Yandex Alice concept',
    mockup: {
      device: 'phone',
      screen: {
        framed: true,
        type: 'video',
        src: assets.aliceCaseVideo,
        poster: assets.aliceCasePoster,
        alt: 'Alice on the lock screen: a warm-up card after a short night',
      },
    },
  },
  {
    id: 'globe-walk',
    title: 'Looping 3D animation',
    video: {
      src: '/random/globe-walk.mp4', // ade05f30…61.mp4, 1920×1080 scaled to 1600×900, 24fps, CRF 26, its audio dropped
      poster: '/random/globe-walk.webp',
      width: 1600,
      height: 900,
      alt: 'A 3D animation in a loop: a man walks over a turning globe with his eyes on his phone, from a tropical beach with a palm, a hut and a longtail boat into a knitted winter land with a yurt, a horse sledge, an apple stall and a camel, his clothes changing on the way, and back to the beach',
    },
  },
  {
    id: 'beri-zaryad-return',
    title: 'Beri Zaryad, returning a powerbank',
    video: {
      // The case's 03-return.mp4, its white stage the cards' grey (one mask
      // of the phone for the whole clip), 1080×1350 (4:5), 60fps, no audio.
      src: '/random/beri-zaryad-return.mp4',
      poster: '/random/beri-zaryad-return.webp',
      width: 1080,
      height: 1350,
      alt: 'Beri Zaryad on an iPhone: finishing the rent at a bonus station, the code, the return, five stars for the rent and the 15% discount on the next one',
    },
  },
];
