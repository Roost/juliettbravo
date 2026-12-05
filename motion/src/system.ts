// All time values are seconds. Conversion to frames happens at the composition boundary.
export const directions = {
  seam: {
    name: "Waist Cut",
    lead: "A single cut, drawn through the frame.",
    rationale:
      "The inward turn of the JB silhouette becomes a travelling aperture. A measured approach gives way to one decisive crossing.",
    strength:
      "The geometry connects a location caption to the closing signature, even when the mark is absent.",
    limit:
      "The seam needs clear space beside the subject. Avoid placing it over faces.",
    entry: 1.05,
    exit: 0.5,
    curve: [0.55, 0.02, 0.16, 1],
    travel: 0.08,
    stagger: 0.1,
  },
  tide: {
    name: "Tidal Return",
    lead: "A quiet rise from the waterline.",
    rationale:
      "The curved return of the J suggests a low horizon. Type rises through a stationary baseline, then settles into an unhurried hold.",
    strength:
      "The gentle vertical movement suits observational footage and reflective narration.",
    limit: "The longer settling time needs breathing room in fast edits.",
    entry: 1.35,
    exit: 0.72,
    curve: [0.21, 0.55, 0.22, 1],
    travel: 0.65,
    stagger: 0.18,
  },
  bearing: {
    name: "Fixed Bearing",
    lead: "Two measured beats on a fixed axis.",
    rationale:
      "A register appears first. The icon locks to it, then type resolves in a short lateral movement, like taking a bearing.",
    strength:
      "The two beats make readings and chapter changes easy to follow in a busy edit.",
    limit:
      "Repeated register marks can make intimate stories feel instrument-led.",
    entry: 0.72,
    exit: 0.36,
    curve: [0.16, 0.85, 0.2, 1],
    travel: 0.12,
    stagger: 0.24,
  },
} as const;
export const templates = {
  mark: ["JB mark", "", "", "compass"],
  wordmark: ["Wordmark", "", "", "compass"],
  story: [
    "Documentary story",
    "The first watch",
    "A passage to Faial",
    "passage",
  ],
  chapter: ["Chapter title", "First light", "Chapter 01", "sun"],
  location: [
    "Location lower third",
    "Horta, Faial",
    "38°32′ N  ·  28°38′ W",
    "harbour-entrance",
  ],
  data: ["Technical overlay", "17.4 °C", "Water temperature", "temperature"],
  transition: ["Scene transition", "", "", "passage"],
  closing: ["Closing signature", "Passage notes", "Juliett Bravo", "anchor"],
} as const;
export type Direction = keyof typeof directions;
export type Template = keyof typeof templates;
export const treatments = {
  passage: ["Petrol", "Chalk", "Sea glass"],
  workshop: ["Carbon", "Chalk", "Pale brass"],
  paper: ["Chalk", "Carbon", "Petrol"],
} as const;
export const formats = {
  hd: [1920, 1080],
  uhd: [3840, 2160],
  review: [960, 540],
} as const;
export const frameRates = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
export const motion = {
  holdFraction: 0.25,
  exitCurve: [0.55, 0, 0.85, 0.4] as const,
  settleScale: 0.975,
  titleZone: 0.8,
  demoSeconds: 2.4,
};
export type Settings = {
  direction: Direction;
  template: Template;
  primary: string;
  secondary: string;
  icon: string;
  treatment: keyof typeof treatments;
  seconds: number;
  enter: number;
  exit: number;
  position: "top" | "middle" | "bottom";
  align: "left" | "center" | "right";
  background: "solid" | "clear";
  format: keyof typeof formats;
  aspect: "wide" | "vertical";
  fps: number;
};
export function defaults(direction: Direction, template: Template): Settings {
  const [, primary, secondary, icon] = templates[template];
  const overlay = template === "location" || template === "data";
  return {
    direction,
    template,
    primary,
    secondary,
    icon,
    treatment: "passage",
    seconds: template === "transition" ? 1.6 : 4,
    enter: directions[direction].entry,
    exit: directions[direction].exit,
    position: overlay ? "bottom" : "middle",
    align:
      overlay || template === "story" || template === "chapter"
        ? "left"
        : "center",
    background: overlay || template === "transition" ? "clear" : "solid",
    format: "hd",
    aspect: "wide",
    fps: 25,
  };
}
export function dimensions(p: Settings) {
  const [w, h] = formats[p.format];
  return {
    width: p.aspect === "wide" ? w : h,
    height: p.aspect === "wide" ? h : w,
    fps: p.fps,
    durationInFrames: Math.max(2, Math.round(p.seconds * p.fps)),
  };
}
export function timings(p: Settings, total: number) {
  const factor = Math.min(
    1,
    (total * (1 - motion.holdFraction)) / (p.enter + p.exit)
  );
  return { entry: p.enter * factor, exit: p.exit * factor };
}
export const templateIds = Object.keys(templates) as Template[];
export const directionIds = Object.keys(directions) as Direction[];
