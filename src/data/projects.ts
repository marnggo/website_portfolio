// All project copy lives here, taken from the Figma "Semi final page" frames.

export type CloseUp = {
  src: string;
  /** Size on the 1440-wide detail frame, in Figma px. */
  w: number;
  h: number;
  caption: string;
};

export type Project = {
  slug: string;
  name: string;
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
  slit: { src: string; /** image top offset, as a fraction of the slit height */ offset: number };
  points: [string, string, string];
  /** Small print near the bottom of the detail view, e.g. test results. */
  note?: string;
  closeUps: [CloseUp, CloseUp];
  devUrl: string;
  /** TODO(marn): live URL not given yet. */
  liveUrl: string | null;
};

export const projects: Project[] = [
  {
    slug: "brevity",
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
    points: [
      "The word BRIEF is cut out of a running transcript, so the headline does what the product does.",
      "A scripted demo plays three sample meetings, so visitors see the product at work without a backend.",
      "176.4 KB of first-load JavaScript, gzipped. Zero layout shifts recorded.",
    ],
    closeUps: [
      {
        src: "/figma/cu-brevity-extract.png",
        w: 435,
        h: 400,
        caption:
          "The scripted demo shows what the product would produce: a two-line summary, five tasks with owners and a Slack post.",
      },
      {
        src: "/figma/cu-brevity-owner.png",
        w: 320,
        h: 400,
        caption: "Each section sells one idea. This one: every task has an owner.",
      },
    ],
    devUrl: "http://localhost:3002",
    liveUrl: null,
  },
  {
    slug: "shader-studio",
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
    points: [
      "Four styles: grain gradient, flow field, halftone dots and liquid chrome, each with scale, warp, contrast, grain and palette controls.",
      "Export a 4K PNG still or a seamless six-second loop.",
      "The shader is 7.3 KB. Every setting is stored in the link, so a poster can be shared.",
    ],
    closeUps: [
      {
        src: "/figma/cu-shader-warp.png",
        w: 434,
        h: 400,
        caption: "Every control is its own card. Warp shows its value at poster size.",
      },
      {
        src: "/figma/cu-shader-style.png",
        w: 333,
        h: 400,
        caption: "The four shader styles, previewed live as thumbnails.",
      },
    ],
    devUrl: "http://localhost:3003",
    liveUrl: null,
  },
  {
    slug: "traffic-jam",
    name: "TRAFFIC JAM",
    verb: "BRAKE",
    color: "#17715A",
    circleInk: "#FFFFFF",
    detailInk: "#FFFFFF",
    number: "75",
    numberCaption: "drivers, following four rules",
    summary: "A ring-road simulation where you hold one driver still and watch a traffic jam spread back through 75 cars.",
    intro:
      "A playable explainer of why traffic jams happen for no reason. 75 drivers share one ring road and follow the same four rules.",
    titleSize: 123.24,
    slit: { src: "/figma/slit-traffic-jam.png", offset: -1.0438 },
    points: [
      "Hold one driver still and let go. The jam keeps rolling long after they have moved on.",
      "Every dot is a driver, and the faces show how they feel, from flying to stuck.",
      "Start the drivers evenly spaced and a jam still shows up within seconds.",
    ],
    note: "0 accessibility violations in axe on desktop. 8 of 8 tests pass.",
    closeUps: [
      {
        src: "/figma/cu-traffic-feel.png",
        w: 460,
        h: 400,
        caption: "A live mood count: every driver is tallied as flying, cruising, slowing down or stuck.",
      },
      {
        src: "/figma/cu-traffic-step.png",
        w: 398,
        h: 400,
        caption: "A four-step guided tour opens with the main point: nobody caused this.",
      },
    ],
    devUrl: "http://localhost:3004",
    liveUrl: null,
  },
  {
    slug: "air-theremin",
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
    points: [
      "Up raises the pitch. Right makes the sound brighter and louder.",
      "All of the AI runs on the device, so video never leaves it. There is no backend.",
      "Record eight bars to start a loop. 14 of 14 tests pass.",
    ],
    closeUps: [
      {
        src: "/figma/cu-theremin-loop.png",
        w: 560,
        h: 240,
        caption: "The tape-loop recorder: record eight bars at 110 bpm and they play back as a loop.",
      },
      {
        src: "/figma/cu-theremin-private.png",
        w: 560,
        h: 355,
        caption: "Tracking status stays on screen, with a reminder that video never leaves the device.",
      },
    ],
    devUrl: "http://localhost:3005",
    liveUrl: null,
  },
  {
    slug: "ai-search",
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
    points: [
      "It follows four steps: chunk, embed, cluster and retrieve. Then you ask it a question yourself.",
      "Each step is one layer in a stack that you scroll through.",
      "8 tests. Light and dark themes.",
    ],
    closeUps: [
      {
        src: "/figma/cu-search-legend.png",
        w: 239,
        h: 400,
        caption: "Each layer of the stack says what it holds, from 25 documents to an answer with citations.",
      },
      {
        src: "/figma/cu-search-chunk.png",
        w: 560,
        h: 355,
        caption: "200 passages laid out as the first layer of the stack.",
      },
    ],
    devUrl: "http://localhost:3006",
    liveUrl: null,
  },
  {
    slug: "splice",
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
    points: [
      "Space pauses, E edits the selected step and Ctrl K opens every command.",
      "Built with Next.js, the AI SDK and Framer Motion. Three recorded runs, plus a live mode.",
      "One recorded run: 6 steps, 23.8 seconds, 16,360 tokens, $0.0026. 17 of 17 tests pass.",
    ],
    closeUps: [
      {
        src: "/figma/cu-atlas-step.png",
        w: 560,
        h: 363,
        caption: "A running step opens to show its search, a findings table and the reasoning as it streams in.",
      },
      {
        src: "/figma/cu-atlas-dial.png",
        w: 254,
        h: 400,
        caption: "The run clock, tokens and cost tick live above the six-step plan.",
      },
    ],
    devUrl: "http://localhost:3001",
    liveUrl: null,
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const nextProject = (slug: string) =>
  projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];

/** TODO(marn): contact email not given yet. Figma shows the placeholder "ma". */
export const contactEmail: string | null = null;
