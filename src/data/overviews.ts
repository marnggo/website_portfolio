// The case study under each project's name: the hypothesis, the decisions that supported it, how it would be
// measured and what was learned. Pictures are crops of the live projects, in public/case.

export type Shot = { src: string; w: number; h: number; alt: string };

export type Overview = {
  /** Said in one sentence: if this, then that. It gets the first screen after the name. */
  hypothesis: string;
  /** Where the hypothesis came from. */
  because: string;
  /** The project's opening screen, 16:10. */
  screen: string;
  decisions: [Decision, Decision];
  measure: { test: string; works: string; rethink: string };
  learned: string;
};
export type Decision = { title: string; text: string; shot: Shot };

export const overviews: Record<string, Overview> = {
  "brevity": {
    hypothesis: "If a wall of transcript turns into one short brief in front of them, people will understand the product before they read about it.",
    because: "Most AI meeting tools drown their landing pages in dashboard screenshots and buzzwords.",
    screen: "/case/brevity-screen.webp",
    decisions: [
      {
        title: "The demo comes before any ask",
        text: "You see a raw transcript become a summary and a task list before any button asks for your email.",
        shot: { src: "/case/brevity-1.webp", w: 1900, h: 1751, alt: "A meeting summary with a list of tasks under it" },
      },
      {
        title: "Expressive, but still light",
        text: "The shaders run inside 176.4 KB of first-load JavaScript, because a slow page would lose the people it was meant to win over.",
        shot: { src: "/case/brevity-2.webp", w: 1120, h: 612, alt: "Letters filled with the words of a meeting transcript" },
      },
    ],
    measure: {
      test: "I would show the first screen for five seconds, hide it, and ask people what the product does.",
      works: "They say it turns meetings into short briefs.",
      rethink: "They remember the orange letters and not the product.",
    },
    learned: "One clear before and after explains more than a list of features does.",
  },
  "shader-studio": {
    hypothesis: "If every change shows on the poster straight away, people will push it further than a preset would take them.",
    because: "I wanted people to feel in control of every visual detail, and to make posters that make me stop and say, “I didn’t even know you could do that.”",
    screen: "/case/shader-studio-screen.webp",
    decisions: [
      {
        title: "The poster is drawn live",
        text: "A 7.3 KB shader redraws it on every change instead of playing a video, so trying something out costs nothing.",
        shot: { src: "/case/shader-studio-1.webp", w: 1325, h: 1251, alt: "The Warp control, set to 60" },
      },
      {
        title: "You start from a finished style",
        text: "The styles sit one click away, so nobody faces an empty canvas and every change has something to push against.",
        shot: { src: "/case/shader-studio-2.webp", w: 1026, h: 1231, alt: "A grid of poster styles, with Grain gradient chosen" },
      },
    ],
    measure: {
      test: "I would compare the posters people export with the style they started from, and ask them to talk me through their choices.",
      works: "The exports look nothing like the styles they came from.",
      rethink: "People switch between styles and stop there.",
    },
    learned: "Complete freedom still needs a good starting point, because a strong first poster is what makes people brave enough to change it.",
  },
  "traffic-jam": {
    hypothesis: "If you cause the jam yourself, you will remember why it happens.",
    because: "The things that stuck with me most growing up were playful encyclopedias like Encarta Kids, which let you poke at an idea and see how it behaved.",
    screen: "/case/traffic-jam-screen.webp",
    decisions: [
      {
        title: "You are the one who brakes",
        text: "You press and hold a driver, and the jam that spreads back through the other cars is your own doing instead of an animation you sit through.",
        shot: { src: "/case/traffic-jam-1.webp", w: 1900, h: 1202, alt: "The ring road, with a driver you can press and hold" },
      },
      {
        title: "Every driver follows four rules",
        text: "All 75 cars behave the same way, so there is no villain to look for and the cause stays easy to see.",
        shot: { src: "/case/traffic-jam-2.webp", w: 1320, h: 1323, alt: "A card that says there is no villain and lists the four rules" },
      },
    ],
    measure: {
      test: "I would ask people why jams start before they play and again a week later, and compare them with a group that only read about it.",
      works: "The players can still explain it in their own words.",
      rethink: "They remember the faces but not the cause.",
    },
    learned: "Fewer rules made the behaviour easier to recognise, so what I left out was part of the teaching.",
  },
  "air-theremin": {
    hypothesis: "If the camera picture never leaves your device, people will be comfortable enough to turn it on and play.",
    because: "After seeing countless videos use hand tracking for camera filters, I wanted to see what would happen if I turned it into a playable instrument.",
    screen: "/case/air-theremin-screen.webp",
    decisions: [
      {
        title: "The video stays on your device",
        text: "All of the tracking runs in the browser with no backend to send a picture to, and the panel says so while you play.",
        shot: { src: "/case/air-theremin-1.webp", w: 1690, h: 1072, alt: "A status panel that says the video never leaves this device" },
      },
      {
        title: "You can play without the camera",
        text: "A mouse or a finger works as well, so the permission question never stands between someone and their first note.",
        shot: { src: "/case/air-theremin-2.webp", w: 880, h: 550, alt: "The switch between playing with a mouse and with your hands" },
      },
    ],
    measure: {
      test: "I would watch first-time visitors, and note who allows the camera and how long each of them takes to play a note.",
      works: "People get to a first note quickly, with the camera or without it.",
      rethink: "They leave when the browser asks for permission.",
    },
    learned: "The permission question is part of the instrument, so it deserves as much design as the sound.",
  },
  "ai-search": {
    hypothesis: "If every step is something you can see, people will be able to explain how AI search found its answer.",
    because: "For most people, what actually happens after they press enter feels like a black box, and heavy jargon only makes it darker.",
    screen: "/case/ai-search-screen.webp",
    decisions: [
      {
        title: "You scroll through a stack",
        text: "Each stage sits on its own sheet, so you follow 200 passages down to one answer instead of reading a whole diagram at once.",
        shot: { src: "/case/ai-search-1.webp", w: 1120, h: 1495, alt: "Four sheets stacked above each other, with the first one in focus" },
      },
      {
        title: "Plain words come first",
        text: "The heading says that each passage turns into a point, and the word “Embed” waits in the corner for anyone who wants it.",
        shot: { src: "/case/ai-search-2.webp", w: 1900, h: 1188, alt: "The heading “Each passage turns into a point” beside the sheet it describes" },
      },
    ],
    measure: {
      test: "After one scroll, I would ask people to put the four stages back in order and say what each one does.",
      works: "They get the order right without needing the technical words.",
      rethink: "They can repeat the words but not say what happens.",
    },
    learned: "Scrolling sets a good teaching pace, as long as each stop carries only one idea.",
  },
  "splice": {
    hypothesis: "If people can pause and edit any step while it runs, they will correct the agent instead of starting over.",
    because: "It’s frustrating to watch a model misunderstand your prompt and realise you have to rephrase everything and run it all again, which wastes both time and tokens.",
    screen: "/case/splice-screen.webp",
    decisions: [
      {
        title: "Every step can be rewritten",
        text: "The run is laid out as a timeline instead of a chat, so you can click the step that went wrong and change it, without throwing away the rest of the session.",
        shot: { src: "/case/splice-1.webp", w: 1790, h: 1000, alt: "A step in the timeline with the label “Click a step to rewrite it”" },
      },
      {
        title: "The cost is always in view",
        text: "Time, tokens and cost count up beside the plan, so stopping early feels like a saving.",
        shot: { src: "/case/splice-2.webp", w: 750, h: 935, alt: "A clock with the tokens and the cost of the run under it" },
      },
    ],
    measure: {
      test: "I would give people a task where the agent misreads one instruction, and watch what they do about it.",
      works: "Most of them fix that one step and let the run carry on.",
      rethink: "They let it finish, then write a whole new prompt.",
    },
    learned: "Stopping has to feel safe before anyone will use it, so what happens to the finished steps matters as much as the pause button.",
  },
  "koigiri": {
    hypothesis: "If scrolling carries you into each part of the inn, you will remember the place and not only the page.",
    because: "I wanted the word for a place to become the way into it.",
    screen: "/case/koigiri-screen.webp",
    decisions: [
      {
        title: "Each chapter opens through a character",
        text: "You pass through the widest stroke of the word for mountain, room or bath, and come out inside the photograph behind it.",
        shot: { src: "/case/koigiri-1.webp", w: 1760, h: 1800, alt: "A garden seen through the character for room" },
      },
      {
        title: "The last chapter runs backwards",
        text: "It pulls back out of the word for inn and leaves you at the booking form, so the trip ends where a stay would begin.",
        shot: { src: "/case/koigiri-2.webp", w: 1340, h: 1560, alt: "The booking form" },
      },
    ],
    measure: {
      test: "I would ask people the next day to describe the inn, and see how many of them had reached the booking form.",
      works: "They talk about the baths, the rooms or the mountain.",
      rethink: "They only talk about the effect.",
    },
    learned: "A big transition needs a quiet screen straight after it, or the next one stops feeling special.",
  },
  "plum": {
    hypothesis: "If shared sessions sit where the two inks overlap, nobody will need a legend to read the schedule.",
    because: "The conference has a craft track and a code track, so the site has a blue ink and a coral one.",
    screen: "/case/plum-screen.webp",
    decisions: [
      {
        title: "Plum is never picked as a colour",
        text: "It only appears where one ink prints over the other, so it always marks the place where both tracks meet.",
        shot: { src: "/case/plum-1.webp", w: 1880, h: 1110, alt: "Cards for the code track and for sessions open to everyone" },
      },
      {
        title: "The schedule is two circles",
        text: "Craft fills one and code fills the other, and the sessions for everyone sit in the overlap.",
        shot: { src: "/case/plum-2.webp", w: 1900, h: 1200, alt: "The schedule as two overlapping circles" },
      },
    ],
    measure: {
      test: "I would ask people to find a session that suits both a designer and a developer, and time it against a plain table.",
      works: "They go straight to the overlap.",
      rethink: "They ask what the dark part means.",
    },
    learned: "One strict rule made the later choices quicker, from the photographs to the name badges.",
  },
  "second-tide": {
    hypothesis: "If the water rises with the money, people will see what they are paying for and not only how much is left.",
    because: "A progress bar tells you how much has been raised, but it says nothing about what the money is for.",
    screen: "/case/second-tide-screen.webp",
    decisions: [
      {
        title: "The river is the progress bar",
        text: "The boat floats at the level the campaign has reached, and a gauge beside it marks the same height in orange.",
        shot: { src: "/case/second-tide-1.webp", w: 1160, h: 1189, alt: "The boat floating beside a gauge that reads 60%" },
      },
      {
        title: "Nobody gets rushed",
        text: "The closing date is fixed and you only ever give once, because the usual fundraising pressure would work against the trust the page needs.",
        shot: { src: "/case/second-tide-2.webp", w: 1900, h: 1000, alt: "Donation amounts above the line “You give once. We never sign you up for a monthly gift.”" },
      },
    ],
    measure: {
      test: "I would let people go through a test donation, then ask them what their money paid for.",
      works: "They name the hull, the engine, the nets or the fuel.",
      rethink: "They can only say how much they gave.",
    },
    learned: "Taking the pressure out left more room for the reason to give.",
  },
  "resibo": {
    hypothesis: "If people watch one messy invoice being read, they will trust the API sooner than they would from a feature list.",
    because: "An API has no screen of its own to show, so the site shows the work instead.",
    screen: "/case/resibo-screen.webp",
    decisions: [
      {
        title: "The demo is a handwritten invoice",
        text: "A line passes down the page, boxes each field it finds and carries it across to the matching line of data.",
        shot: { src: "/case/resibo-1.webp", w: 1900, h: 1041, alt: "A handwritten invoice with its fields matched to lines of data" },
      },
      {
        title: "The mistakes are on show",
        text: "Every field gets a grid of 1,000 squares with a dark one for each misread, so developers can judge the risk themselves.",
        shot: { src: "/case/resibo-2.webp", w: 1050, h: 920, alt: "Two grids of squares with the misread fields marked dark" },
      },
    ],
    measure: {
      test: "I would show developers the scan, then ask what they expect to go wrong and whether they would open the docs.",
      works: "Their worries match the mistakes the page already shows.",
      rethink: "They assume the demo is a best case.",
    },
    learned: "Showing the misreads made the accuracy easier to believe.",
  },
  "delete-a-file": {
    hypothesis: "If you try to get a deleted photo back yourself, you will see that deleting it only freed the space it was kept in.",
    because: "The trash can makes a photo look gone, but a hard disk keeps every piece of it until something else is saved in the same place.",
    screen: "/case/delete-a-file-screen.webp",
    decisions: [
      {
        title: "One photo, followed all the way down",
        text: "The folder, the file table and the squares on the drive float above the hard disk, and a yellow line ties the same photo together across them.",
        shot: { src: "/case/delete-a-file-1.webp", w: 1600, h: 1110, alt: "Three sheets above a hard disk, with a yellow line running from coast.jpg down to its squares" },
      },
      {
        title: "You do the overwriting",
        text: "A new photo lands on some of the freed squares, so the old one comes back with holes in it, and the holes name the photo that took them.",
        shot: { src: "/case/delete-a-file-2.webp", w: 1617, h: 1236, alt: "A recovered photo with seven of its twelve squares, and the rest marked “Overwritten by strawberries.jpg”" },
      },
    ],
    measure: {
      test: "I would ask people what happens to a deleted photo before they play and again afterwards, and compare the two answers.",
      works: "They say it stays until something else is saved over it.",
      rethink: "They still say the trash can destroys it.",
    },
    learned: "A photo with holes in it explains overwriting better than one that disappears.",
  },
};
