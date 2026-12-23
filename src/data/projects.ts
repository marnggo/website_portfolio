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
  /** The one figure the list shows. */
  inNumbers: string;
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
    slug: "brevity",
    title: "Brevity",
    kind: "Landing page, WebGL",
    inNumbers: "176.4 KB of first-load JavaScript",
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
    inNumbers: "7.3 KB is the whole shader",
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
    inNumbers: "75 drivers, following four rules",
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
    inNumbers: "100% on-device AI, no backend",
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
    inNumbers: "200 passages from 25 articles",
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
    inNumbers: "23.8 s for a six-step run",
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
    inNumbers: "6 kanji, one for each chapter",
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
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const nextProject = (slug: string) =>
  projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];

export const contactEmail = "hello@marn.works";
