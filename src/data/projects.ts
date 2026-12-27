// All project copy lives here, taken from the Figma "Semi final page" frames.

export type CloseUp = {
  src: string;
  /** Size on the 1440-wide detail frame, in Figma px. */
  w: number;
  h: number;
  /** Only a fact the image can't show; never a description of what it already shows. */
  caption?: string;
};

export type Project = {
  slug: string;
  name: string;
  /** The name as the Final screens set it, in sentence case. */
  title: string;
  /** What kind of thing it is, for the orbit labels and the list. */
  kind: string;
  /** The idea it set out to test, in the few words the list has room for; the case study says it in full (overviews.ts). */
  hypothesis: string;
  /** The story's heading on the case study. */
  why: string;
  verb: string;
  color: string;
  /** Text and line colour on the circle view. */
  circleInk: string;
  /** Text colour on the detail view. */
  detailInk: string;
  number: string;
  numberCaption: string;
  /** Circle view summary. */
  summary: string;
  /** Detail view intro, top right. */
  intro: string;
  /** Detail view title size in Figma px (long names are set smaller). */
  titleSize: number;
  slit?: { src: string; /** image top offset, as a fraction of the slit height */ offset: number };
  /** Why it was made, under the slit. */
  story: string;
  /** Small print near the bottom of the detail view, e.g. test results. */
  note?: string;
  closeUps: [CloseUp, CloseUp];
  devUrl?: string;
  /** marn.works/<path>: a redirect page in public/ forwards it to where the project is hosted. */
  liveUrl: string;
};

export const projects: Project[] = [
  {
    slug: "plum",
    title: "Plum",
    kind: "Event site, two inks",
    hypothesis: "If shared sessions sit where the inks overlap, nobody needs a legend.",
    why: "Why everything is printed in two inks",
    name: "PLUM",
    verb: "OVERLAP",
    color: "#FFDDE0",
    circleInk: "#4B1F42",
    detailInk: "#4B1F42",
    number: "40",
    numberCaption: "sessions in two overlapping tracks",
    summary: "A site for a made-up design conference in Manila, printed in two inks that turn plum wherever they overlap.",
    intro:
      "Not a real event: a sample site for a fictional two-day design conference in Manila, printed in two inks that turn plum wherever they meet.",
    titleSize: 143.24,
    story:
      "The conference has a craft track and a code track, so the site has a blue ink and a coral one. Plum is never picked as a colour of its own: it appears where one ink multiplies over the other, the way it would on a press, and it always marks the place where both tracks meet. The schedule is the clearest case, with two circles of sessions and the shared ones sitting in the overlap. Every photograph follows the same rule and is separated into two plates of dots, so pictures from very different cameras look as if they came off the same sheet.",
    closeUps: [
      {
        src: "/figma/cu-plum-tracks.webp",
        w: 633,
        h: 400,
      },
      {
        src: "/figma/cu-plum-badge.webp",
        w: 247,
        h: 400,
      },
    ],
    liveUrl: "https://marn.works/plum_art/",
  },
  {
    slug: "brevity",
    title: "Brevity",
    kind: "Landing page, WebGL",
    hypothesis: "If you watch a transcript turn into a brief, the product explains itself.",
    why: "Why the hero distils a transcript",
    name: "BREVITY",
    verb: "CUT",
    color: "#FF6A13",
    circleInk: "#000000",
    detailInk: "#FFFFFF",
    number: "176.4 KB",
    numberCaption: "of first-load JavaScript, gzipped",
    summary: "A sample landing page for a made-up AI meeting tool, built to show what I can make for your product.",
    intro:
      "Not a real product: a sample landing page for a fictional AI meeting tool, made to show what a landing page for your product or AI tool could look like.",
    titleSize: 143.24,
    slit: { src: "/figma/slit-brevity.png", offset: -0.167 },
    story:
      "Most AI meeting tools drown their landing pages in dashboard screenshots and buzzwords. I wanted the hero to show the product's promise at a glance, by boiling a wall of raw transcript down into one short brief, and to prove that expressive WebGL shaders don't have to cost load time or accessibility. The extraction you see is a scripted demo, not a live model.",
    closeUps: [
      {
        src: "/figma/cu-brevity-extract.png",
        w: 435,
        h: 400,
        caption: "A scripted demo, not a live model.",
      },
      {
        src: "/figma/cu-brevity-owner.png",
        w: 320,
        h: 400,
      },
    ],
    devUrl: "http://localhost:3002",
    liveUrl: "https://marn.works/Product_Sampler/",
  },
  {
    slug: "shader-studio",
    title: "Shader Studio",
    kind: "Creative tool, GLSL",
    hypothesis: "If every change shows straight away, people will push past the presets.",
    why: "Why the poster is drawn live",
    name: "SHADER STUDIO",
    verb: "DISTORT",
    color: "#5A1B4E",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "7.3 KB",
    numberCaption: "is the whole shader",
    summary: "A browser studio for moving posters, drawn live by a shader and exported as a 4K still or a six-second loop.",
    intro:
      "A browser studio for moving posters, drawn in real time by a shader instead of played from a video file.",
    titleSize: 99.24,
    slit: { src: "/figma/slit-shader-studio.png", offset: -0.1044 },
    story:
      "I wanted this shader poster studio to give people as much creative freedom as possible. The goal was to build a space where users feel completely in control of every visual detail—capable of pushing the parameters far enough that they end up making posters that make me stop and say, \"I didn't even know you could do that.\"",
    closeUps: [
      {
        src: "/figma/cu-shader-warp.png",
        w: 434,
        h: 400,
      },
      {
        src: "/figma/cu-shader-style.png",
        w: 333,
        h: 400,
      },
    ],
    devUrl: "http://localhost:3003",
    liveUrl: "https://marn.works/lumen_poster_studio/",
  },
  {
    slug: "traffic-jam",
    title: "Traffic Jam",
    kind: "Simulation",
    hypothesis: "If you cause the jam yourself, you will remember why it happens.",
    why: "Why you hold one driver still",
    name: "TRAFFIC JAM",
    verb: "BRAKE",
    color: "#17715A",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "75",
    numberCaption: "drivers, following four rules",
    summary: "A ring-road simulation where you hold one driver still and watch a traffic jam spread back through 75 cars.",
    intro:
      "A playable explainer of why traffic jams happen for no reason.",
    titleSize: 123.24,
    slit: { src: "/figma/slit-traffic-jam.png", offset: -1.0438 },
    story:
      "Growing up, the things that stuck with me most when learning were playful, interactive encyclopedias like Encarta Kids—tools that let you poke at an idea and see how it behaved in real time. The goal here was to recapture that exact feeling, giving curious learners and new drivers a hands-on way to understand traffic dynamics they won't forget.",
    note: "0 accessibility violations in axe on desktop. 8 of 8 tests pass.",
    closeUps: [
      {
        src: "/figma/cu-traffic-feel.png",
        w: 460,
        h: 400,
      },
      {
        src: "/figma/cu-traffic-step.png",
        w: 398,
        h: 400,
      },
    ],
    devUrl: "http://localhost:3004",
    liveUrl: "https://marn.works/Traffic-Jam/",
  },
  {
    slug: "air-theremin",
    title: "Air Theremin",
    kind: "Instrument, hand tracking",
    hypothesis: "If the camera picture stays on your device, people will turn it on.",
    why: "Why the tracking stays on your device",
    name: "AIR THEREMIN",
    verb: "PLAY",
    color: "#C8321F",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "100%",
    numberCaption: "on-device AI, with no backend",
    summary: "An instrument you play by moving your hands in front of a webcam, with all the hand tracking done on your own device.",
    intro: "An instrument you play in the air in front of a webcam, or with a mouse or touch.",
    titleSize: 113.24,
    slit: { src: "/figma/slit-air-theremin.png", offset: -1.0438 },
    story:
      "This started as a playful side project. After seeing countless TikTok videos using MediaPipe Hand Landmarker for creative camera filters, I wanted to see what would happen if I took that same spatial tracking and turned it into a playable instrument.",
    closeUps: [
      {
        src: "/figma/cu-theremin-loop.png",
        w: 560,
        h: 240,
      },
      {
        src: "/figma/cu-theremin-private.png",
        w: 560,
        h: 355,
      },
    ],
    devUrl: "http://localhost:3005",
    liveUrl: "https://marn.works/air_Theremin/",
  },
  {
    slug: "ai-search",
    title: "AI Search",
    kind: "Scroll explainer",
    hypothesis: "If every step is visible, people can explain how the answer was found.",
    why: "Why the search is shown in layers",
    name: "AI SEARCH",
    verb: "SEARCH",
    color: "#2F4BD8",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "200",
    numberCaption: "passages from 25 articles",
    summary: "A scrollable explainer of how AI search turns 25 articles into an answer with citations.",
    intro:
      "An interactive explainer of how AI search finds an answer, using a knowledge base of 200 passages from 25 articles.",
    titleSize: 143.24,
    slit: { src: "/figma/slit-ai-search.png", offset: -0.8351 },
    story:
      "Artificial intelligence is shifting how we work and create, yet for most people, what actually happens after they hit \"enter\" feels like a black box. Instead of burying the mechanics behind heavy jargon and technical buzzwords, I wanted to make the process as visual and intuitive as possible—showing everyday users how their prompts are broken down and interpreted in real time.",
    closeUps: [
      {
        src: "/figma/cu-search-legend.png",
        w: 239,
        h: 400,
      },
      {
        src: "/figma/cu-search-chunk.png",
        w: 560,
        h: 355,
        caption: "200 passages, the first layer of the stack.",
      },
    ],
    devUrl: "http://localhost:3006",
    liveUrl: "https://marn.works/AI_Explainer/",
  },
  {
    slug: "splice",
    title: "Splice",
    kind: "Agent interface",
    hypothesis: "If people can edit a running step, they will not need to start over.",
    why: "Why every step can be paused",
    name: "SPLICE",
    verb: "INTERRUPT",
    color: "#E4E4DE",
    circleInk: "#000000",
    detailInk: "#111111",
    number: "23.8 s",
    numberCaption: "for a recorded six-step run",
    summary: "A timeline for an AI agent that lets you pause, edit or regenerate any step while it's still running.",
    intro:
      "An interruptible timeline for an AI agent. Pause it, edit any step or regenerate one while the plan runs.",
    titleSize: 143.24,
    slit: { src: "/figma/slit-atlas.png", offset: -0.1044 },
    story:
      "When working with AI, it’s frustrating to watch a model misunderstand your prompt and realize you have to rephrase everything and run it all over again—wasting both time and tokens. I’ve always believed that if a tool is hard to steer, it’s a design problem, not a user problem. The idea here is to bring the user directly into the loop, letting them pause and edit any step mid-run to catch misunderstandings early without throwing away the whole session.",
    closeUps: [
      {
        src: "/figma/cu-atlas-step.png",
        w: 560,
        h: 363,
      },
      {
        src: "/figma/cu-atlas-dial.png",
        w: 254,
        h: 400,
      },
    ],
    devUrl: "http://localhost:3001",
    liveUrl: "https://marn.works/project-splice/",
  },
  {
    slug: "koigiri",
    title: "Koigiri",
    kind: "Landing page, scroll story",
    hypothesis: "If scrolling takes you through the inn, you will remember the place.",
    why: "Why you travel through the kanji",
    name: "KOIGIRI",
    verb: "ENTER",
    color: "#F6C22D",
    circleInk: "#14261F",
    detailInk: "#14261F",
    number: "6",
    numberCaption: "kanji to scroll through, one for each chapter",
    summary: "A landing page for a made-up Japanese hot spring inn, where scrolling carries you through one giant kanji per chapter.",
    intro:
      "Not a real inn: a sample landing page for a fictional hot spring inn in the mountains, where scrolling carries you through one giant kanji after another.",
    titleSize: 143.24,
    story:
      "Every chapter opens on a single kanji cut out of flat colour, with a photograph waiting behind it: 山 for the mountain, 室 for the rooms, 湯 for the baths. As you scroll, you pass through the character's widest stroke and come out inside the picture, so the word for a place becomes the way into it. The dinner menu unrolls from right to left, the way Japanese is traditionally read, and the last chapter runs in reverse, pulling back out of 宿, the inn itself, to leave you at the booking form. The form works out the price of a stay, but nothing you enter is sent anywhere.",
    closeUps: [
      {
        src: "/figma/cu-koigiri-room.webp",
        w: 391,
        h: 400,
      },
      {
        src: "/figma/cu-koigiri-book.webp",
        w: 344,
        h: 400,
      },
    ],
    liveUrl: "https://marn.works/jInn/",
  },
  {
    slug: "second-tide",
    title: "Second Tide",
    kind: "Fundraiser, rising tide",
    hypothesis: "If the water rises with the money, people will see what they pay for.",
    why: "Why the money is a river",
    name: "SECOND TIDE",
    verb: "RISE",
    color: "#DCE1CF",
    circleInk: "#23281A",
    detailInk: "#23281A",
    number: "30",
    numberCaption: "tides, one for each day of giving",
    summary: "A fundraising page for a made-up river clean-up crew in Manila, where the water on the page rises with the money.",
    intro:
      "Not a real charity: a sample campaign for a fictional river clean-up crew in Manila, where the water rises as the money comes in.",
    titleSize: 143.24,
    story:
      "A progress bar tells you how much has been raised, but it says nothing about what the money is for. Here the river is the progress bar: the boat floats at the level the campaign has reached, and a gauge beside it marks the same height in orange. Further down, the hull, engine, nets and fuel settle into layers of riverbed, each as deep as its cost. The page also avoids the usual fundraising pressure, because the clock follows a fixed closing date, you only ever give once, and the boatyard's quote is there to check. You can try the donation steps, but no money is ever taken.",
    closeUps: [
      {
        src: "/figma/cu-tide-hero.webp",
        w: 714,
        h: 400,
      },
      {
        src: "/figma/cu-tide-fuel.webp",
        w: 273,
        h: 400,
      },
    ],
    liveUrl: "https://marn.works/upstream_charity/",
  },
  {
    slug: "resibo",
    title: "Resibo",
    kind: "API site, invoice scan",
    hypothesis: "If people watch one messy invoice being read, they will trust the API.",
    why: "Why you watch one invoice being read",
    name: "RESIBO",
    verb: "READ",
    color: "#35D38B",
    circleInk: "#0B1F16",
    detailInk: "#0B1F16",
    number: "3",
    numberCaption: "kinds of document, one set of fields",
    summary: "A site for a made-up invoice API, which shows a handwritten invoice turning into data as you scroll.",
    intro:
      "Not a real product: a sample site for a fictional API that turns a photo or PDF of an invoice into data you can post to a ledger.",
    titleSize: 143.24,
    story:
      "An API has no screen of its own to show, so the site shows the work instead. As you scroll, a line passes down a handwritten invoice, boxes each field it finds and carries it across to the matching line of data, with a confidence score beside it. A till receipt and a PDF then come back in the same shape, which is the point of the product. The mistakes are on show as well, with a grid of 1,000 squares for each field and a dark square for every misread. All of the figures are examples made for the mockup.",
    closeUps: [
      {
        src: "/figma/cu-resibo-scan.webp",
        w: 730,
        h: 400,
      },
      {
        src: "/figma/cu-resibo-price.webp",
        w: 382,
        h: 400,
      },
    ],
    liveUrl: "https://marn.works/resibo/",
  },
  {
    slug: "delete-a-file",
    title: "Delete a File",
    kind: "Explainer, 3D hard disk",
    hypothesis: "If you try to get a deleted photo back, you will see where it went.",
    why: "Why the photo is still there",
    name: "DELETE A FILE",
    verb: "RECOVER",
    color: "#1D3FD0",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "12",
    numberCaption: "squares on the drive for each photo",
    summary: "A playground that shows what happens inside a computer when you delete a photo, and what it takes to get it back.",
    intro: "A playground where you delete photos, save new ones over them and try to get them back, while you watch the drive.",
    titleSize: 143.24,
    story:
      "Deleting a photo only frees the squares it was kept in, so the whole picture stays on a hard disk until something else is saved there. You can delete one, drop a new photo onto the drive and see which squares come back.",
    closeUps: [
      {
        src: "/case/delete-a-file-1.webp",
        w: 577,
        h: 400,
      },
      {
        src: "/case/delete-a-file-2.webp",
        w: 523,
        h: 400,
      },
    ],
    liveUrl: "https://marn.works/delete_explainer/",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const nextProject = (slug: string) =>
  projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];

export const contactEmail = "hello@marn.works";
