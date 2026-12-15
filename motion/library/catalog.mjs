import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
export const lib = path.dirname(fileURLToPath(import.meta.url));
export const root = path.dirname(lib);
export const brand = path.resolve(root, "../branding");
export const approved = path.join(brand, "logo");
export const workspace = path.join(root, ".cache/library");
export const outputs = path.join(root, "exports/library");
export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export const tokens = readJson(path.join(lib, "tokens.json"));
export const delivery = readJson(path.join(lib, "render-settings.json"));
export const palette = readJson(path.join(approved, "Colours/Soundings.json")).palette;
const inheritColour = "Treatment default";
const colourChoice = title => ({...choice([inheritColour, ...Object.keys(palette)], inheritColour), title});
const register = readJson(path.join(lib, "register.json"));
const presets = readJson(path.join(lib, "presets.json"));
const icons = fs
  .readdirSync(path.join(approved, "Icons/SVG"))
  .filter((s) => s.endsWith(".svg"))
  .map((s) => s.slice(0, -4))
  .sort();
const choice = (values, value) => ({
  type: "string",
  enum: values,
  default: value,
});
const number = (min, max, value, integer = false) => ({
  type: integer ? "integer" : "number",
  minimum: min,
  maximum: max,
  default: value,
});
const string = (value, maxLength = 240) => ({
  type: "string",
  maxLength,
  default: value,
});
const named = ["Waist Cut", "Tidal Return", "Fixed Bearing"];
const media = {
  type: "string",
  pattern:
    "^(builtin:(coast|coast-treatment|harbour)|[a-f0-9]{64}\\.(jpg|png))$",
};
const units = [
  "°C",
  "°F",
  "rpm",
  "kn",
  "km/h",
  "mph",
  "L/h",
  "L/nmi",
  "gal/h (US)",
  "kW",
  "kWh",
  "kWp",
  "V",
  "A",
  "%",
  "m",
  "ft",
  "nmi",
  "km",
  "mi",
  "L",
  "h",
  "",
];
const measurement = {
  type: "object",
  additionalProperties: false,
  required: ["label", "value", "unit"],
  properties: {
    label: string("Reading", 60),
    value: number(-1e12, 1e12, 0),
    unit: choice(units, "°C"),
  },
};
const demoValues = [
  { label: "Water temperature", value: 17.4, unit: "°C" },
  { label: "Speed", value: 5.8, unit: "kn" },
  { label: "Depth", value: 28, unit: "m" },
];
export const groups = {
  identity: "Brand signature",
  title: "Editorial typography",
  label: "Information container",
  metrics: "Metric display",
  transition: "Transition engine",
  annotation: "Technical pointer",
  comparison: "Media comparison",
  route: "Passage diagram",
  globe: "Rotating globe",
  endcard: "End screen layout",
};
const placement = {
  identity:
    "Use as an opening or closing card. Transparent versions can sit on an upper track.",
  title:
    "Place above the opening shot or use the solid composition as a title card.",
  label:
    "Place on a track above footage. Leave faces and existing captions clear.",
  metrics:
    "Place above footage. Replace demonstration readings with documented values and matching units.",
  transition:
    "Overlay the clip across the edit. Cut during the fully covered hold, at entry plus half the hold. Solid mode makes a full-screen interstitial. Source footage is optional.",
  annotation:
    "Overlay the shot and align the pointer target to the detail. Target coordinates are relative to the canvas.",
  comparison:
    "Supply both local photographs. Place the comparison on the primary video track.",
  globe: "Start with the whole globe, then rotate and zoom to a named destination. Use the full-frame clip as a location introduction.",
  route:
    "Use as an editorial passage diagram. Supply a recorded track or retain the illustrative label.",
  endcard:
    "Place at the end of the episode. Add the interactive video and channel links in YouTube Studio.",
};
function manifest(row, category) {
  const [slug, name, component, preset, title, subtitle, aliases] = row;
  const id = "jb." + slug + ".v1";
  const overlay =
    ["label", "metrics", "annotation", "transition"].includes(component) ||
    ["icon", "subscribe", "qr-corner"].includes(preset);
  const styles = [
    "mark",
    "wordmark",
    "story",
    "location",
    "person",
    "seam",
  ].includes(preset)
    ? named
    : [named[0]];
  const enter = component === "transition" ? 0.5 : tokens.duration.standard,
    exit = component === "transition" ? 0.5 : tokens.styles[styles[0]].exit;
  const duration =
    component === "transition"
      ? tokens.duration.transition
      : preset === "sting"
      ? 2
      : ["youtube", "qr-corner"].includes(preset)
      ? 8
      : 4;
  const properties = {
    style: choice(styles, styles[0]),
    curveVariation: {...number(0, 4, 0, true), title:"Curve variation (0–4)"},
    lineWeight: {...choice(["Preset","Fine","Medium","Broad"], "Preset"), title:"Line weight"},
    treatment: choice(Object.keys(tokens.treatments), "Passage"),
    background: choice(["clear", "solid"], overlay ? "clear" : "solid"),
    duration: number(0.6, 30, duration),
    entry: number(0.05, 8, enter),
    exit: number(0.05, 8, exit),
    hold: number(0, 30, duration - enter - exit),
    position: choice(
      [
        "top left",
        "top centre",
        "top right",
        "centre left",
        "centre",
        "centre right",
        "bottom left",
        "bottom centre",
        "bottom right",
      ],
      overlay ? "bottom left" : "centre"
    ),
    alignment: choice(
      ["left", "center", "right"],
      overlay || component === "title" ? "left" : "center"
    ),
  };
  if (title && !["mark", "wordmark"].includes(preset))
    properties.title = string(title);
  if (subtitle && !["metrics", "route"].includes(component))
    properties.subtitle = string(subtitle);
  if (["label", "metrics"].includes(component) || preset === "icon")
    properties.icon = choice(
      icons,
      {
        location: "location",
        person: "interview",
        callout: "tools",
        single: "temperature",
        triple: "compass",
        counter: "distance-to-go",
      }[preset] || "passage"
    );
  if (component === "metrics") {
    properties.measurements = {
      type: "array",
      minItems: preset === "triple" ? 3 : 1,
      maxItems: preset === "triple" ? 3 : 1,
      items: measurement,
      default:
        preset === "triple"
          ? demoValues
          : preset === "counter"
          ? [{ label: "Distance covered", value: 120, unit: "nmi" }]
          : demoValues.slice(0, 1),
    };
    properties.precision = number(0, 4, 1, true);
    properties.locale = {
      type: "string",
      enum: ["en-GB", "de-DE", "fr-FR", "pt-PT", "es-ES", "ja-JP", "ar"],
      default: "en-GB",
    };
    properties.source = string("Demonstration", 80);
  }
  if (component === "annotation") {
    properties.targetX = number(0.12, 0.88, 0.65);
    properties.targetY = number(0.12, 0.88, 0.4);
  }
  if (component === "comparison") {
    properties.before = { ...media, default: "builtin:coast" };
    properties.after = { ...media, default: "builtin:coast-treatment" };
    properties.split = number(0.15, 0.95, 0.6);
  }
  if (component === "route") {
    properties.trackKind = choice(["Illustrative", "Recorded"], "Illustrative");
    properties.track = {
      type: "string",
      pattern: "^(illustrative|[a-f0-9]{64}\\.(gpx|geojson))$",
      default: "illustrative",
    };
    properties.attribution = string("Illustrative route · no basemap", 180);
  }
  properties.backgroundColour = colourChoice("Canvas colour");
  properties.accentColour = colourChoice("Graphic accent colour");
  if (properties.title || component === "metrics") properties.textColour = colourChoice("Primary text colour");
  if (properties.subtitle || ["metrics", "route"].includes(component)) properties.secondaryColour = colourChoice("Secondary text colour");
  if (properties.icon) properties.iconColour = colourChoice("Icon colour");
  if (["label", "metrics", "annotation", "comparison"].includes(component)) properties.panelColour = colourChoice("Panel or caption colour");
  if (["subscribe", "qr-corner"].includes(preset)) {
    delete properties.curveVariation;
    delete properties.lineWeight;
    delete properties.alignment;
    properties.position.default = "centre";
    properties.panelColour = colourChoice("Panel colour");
    properties.iconColour = colourChoice("Icon colour");
  }
  if (preset === "qr-corner") {
    properties.position = choice(["top left","top right","bottom left","bottom right"], "top left");
    properties.destination = {...string("", 180), title:"YouTube channel or video URL"};
    properties.qrImage = {type:"string", default:"", pattern:"^(?:|[a-f0-9]{64}\\.(?:png|jpg))$", title:"Supplied QR image (overrides URL)"};
    delete properties.iconColour;
    delete properties.panelColour;
    delete properties.accentColour;
  }
  if (component === "globe") {
    for (const key of ["position","alignment","curveVariation","lineWeight","treatment","backgroundColour","accentColour","textColour"]) delete properties[key];
    Object.assign(properties, {
      background:choice(["solid"],"solid"),
      title:{...string(title,100),title:"Destination label",minLength:1},
      latitude:number(-90,90,-33.91806),
      longitude:number(-180,180,18.43304),
      zoom:{...number(2,48,16),title:"Arrival zoom (×)"},
      duration:number(2,30,7),
      entry:{...number(.05,8,.7),title:"Opening hold (s)"},
      hold:{...number(.1,30,5.1),title:"Camera movement (s)"},
      exit:{...number(.05,8,1.2),title:"Arrival hold (s)"},
    });
  }
  const film = preset === "film";
  if (film) {
    for (const key of Object.keys(properties)) delete properties[key];
    Object.assign(properties, {
      style:{...choice(["Video to mark","Mark to video"],"Video to mark"),title:"Direction"},
      sourceMode:{...choice(["Coastal footage","Solid colour"],"Coastal footage"),title:"Source"},
      solidColour:{...choice(Object.keys(palette),"Sea glass"),title:"Solid colour"},
      background:choice(["solid"],"solid"),
      duration:number(2.8,2.8,2.8), entry:number(1,1,1),
      exit:number(1.24,1.24,1.24), hold:number(.56,.56,.56),
    });
  }
  const schema = { type: "object", additionalProperties: false, properties };
  const defaults = Object.fromEntries(
    Object.entries(properties).map(([k, v]) => [k, v.default])
  );
  if (["comparison", "transition", "annotation"].includes(component)) {
    delete properties.position;
    delete properties.alignment;
    delete defaults.position;
    delete defaults.alignment;
  }
  const base = "library/previews/" + slug;
  const usage = preset === "subscribe"
    ? "Centre over a quiet shot on an upper video track. The mark introduces the subscription prompt, then the thumbs-up and notification bell activate in sequence."
    : preset === "qr-corner" ? "Place over footage. Enter a YouTube link or upload a QR image. Leave the code visible while viewers scan." : placement[component];
  const variants = film ? properties.style.enum.map((style,i) => {
    const stem = "demos/mark-studies/" + (i ? "mark-to-video" : "window");
    return {style,preview:stem+".mp4",thumbnail:stem+".jpg"};
  }) : styles.map((style,i) => ({
    style, preview:base+(i ? "-"+i : "")+".mp4",thumbnail:base+(i ? "-"+i : "")+".jpg",
  }));
  return {
    id,
    name,
    description: film ? "Open from the JB mark into coastal footage, or close the shot through the J." : usage,
    category,
    tags: [component, preset, ...name.toLowerCase().split(" ")],
    useCases: [usage],
    aliases,
    version: "0.1.0",
    status: "preview",
    kind: "preset",
    component,
    preset,
    source: "library/components/compose.mjs",
    editableSource: { entry: "index.html", prepare: "jb-motion preview " + id },
    variants,
    preview: variants[0].preview,
    thumbnail: variants[0].thumbnail,
    dependencies: [
      "hyperframes@" + delivery.framework,
      "gsap",
      "approved brand sources",
      "library/tokens.json",
    ],
    schema,
    required: [],
    optional: Object.keys(properties),
    defaults,
    examples: [defaults],
    aspectRatios: ["16:9", "9:16", "1:1", "4:5"],
    resolutions: delivery.sizes,
    frameRates: delivery.fps,
    formats: delivery.formats,
    transparency: !film && component !== "globe",
    duration: { minimum: properties.duration.minimum, maximum: properties.duration.maximum, recommended: defaults.duration },
    safeArea: tokens.safe,
    usage,
    type:
      component === "transition"
        ? "transition"
        : component === "metrics" || component === "route"
        ? "data-driven"
        : overlay
        ? "overlay"
        : "full-screen",
    limitations:
      film ? ["Uses the rendered coastal study at 1280 × 720. Other aspect ratios crop the frame."] : component === "globe" ? ["Regional coastlines and country boundaries from Natural Earth at 1:50m. For storytelling only."] : component === "route"
        ? [
            "Offline route diagram. Geographic projection is approximate. Storytelling only.",
          ]
        : component === "comparison"
        ? ["Still photographs in PNG or JPEG."]
        : ["Long copy may require more hold time."],
    render: "jb-motion render " + id + " --params config.json",
    recommendedSize: preset === "social" ? "vertical" : "hd",
  };
}
const plannedFamilies = [
  [
    /speed|rpm|consumption|production|level|range|charge|depth|temperature|heading|period|kwh|state indicator|sunrise|statistics|distance comparison/i,
    "metrics",
    "jb.technical.metric.v1",
  ],
  [
    /track|route|vessel position|position animation|globe/i,
    "route",
    "jb.passage.map.v1",
  ],
  [
    /transition|wipe|fade|image reveal/i,
    "transition",
    "jb.transition.directional.v1",
  ],
  [
    /compare|comparison|before-and-after|split-screen/i,
    "comparison",
    "jb.comparison.before-after.v1",
  ],
  [
    /card|title|opening|intro|teaser|announcement|question/i,
    "title",
    "jb.story.title.v1",
  ],
  [
    /overlay|caption|notice|identification|label|callout/i,
    "label",
    "jb.information.callout.v1",
  ],
];
const extra = {
  "Technical metric overlay": "Marine engineering",
  "Three-metric statistics overlay": "Data visualisation",
  "Vertical social media title": "Social media",
};
export const assets = Object.entries(register)
  .flatMap(([category, names]) =>
    names.map((name) => {
      const row = presets.find((x) => x[1] === name);
      if (row) return manifest(row, category);
      const family = plannedFamilies.find(([rule]) => rule.test(name));
      return {
        component: family?.[1] ?? null,
        relatedPreset: family?.[2] ?? null,
        useCases: [name],
        dependencies: [],
        required: null,
        optional: null,
        defaults: null,
        examples: [],
        aspectRatios: [],
        resolutions: [],
        frameRates: [],
        formats: [],
        transparency: null,
        duration: null,
        safeArea: tokens.safe,
        usage: "Design pending",
        limitations: ["Awaiting design and implementation"],
        render: null,
        id:
          "jb." +
          category.toLowerCase().split(" ")[0] +
          "." +
          name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
          ".v1",
        name,
        category,
        status: "planned",
        kind: "planned preset",
        version: "0.1.0",
        tags: name.toLowerCase().split(" "),
        aliases: [],
        source: null,
        preview: null,
        thumbnail: null,
        schema: null,
        description: "Planned " + category.toLowerCase() + " graphic.",
      };
    })
  )
  .concat(
    presets.filter((x) => extra[x[1]]).map((x) => manifest(x, extra[x[1]]))
  );
export const active = assets.filter((x) => x.status === "preview");
// Historical render configurations can still resolve their original composition.
const oldMark = manifest(["brand.mark","Standalone JB mark reveal","identity","mark","Signature","",[]],"Brand identity");
Object.assign(oldMark,{status:"deprecated",preview:null,thumbnail:null,variants:[]});
export function get(id) {
  if (id === oldMark.id) return oldMark;
  const item = assets.find((x) => x.id === id);
  if (!item) throw Error("Unknown asset " + id);
  return item;
}
const ajv = new Ajv();
const validators = new Map([...active, oldMark].map((m) => [m.id, ajv.compile(m.schema)]));
export function configure(id, input = {}) {
  const m = get(id);
  if (!validators.has(id)) throw Error(m.name + " is planned");
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Parameters must be a JSON object");
  const p = { ...m.defaults, ...input };
  if (m.preset === "qr-corner") {
    // Accept configurations saved with the original two-line card.
    for (const key of ["subtitle","secondaryColour","panelColour","accentColour"]) delete p[key];
  }
  if (m.preset !== "film" && input.style && input.style !== m.defaults.style) {
    const style = tokens.styles[p.style];
    if (!style) throw Error("Unknown motion style");
    const factor = Math.min(
      1,
      (p.duration * 0.75) / (style.enter + style.exit)
    );
    p.entry = input.entry ?? style.enter * factor;
    p.exit = input.exit ?? style.exit * factor;
  }
  if (
    input.duration !== undefined &&
    input.entry === undefined &&
    input.exit === undefined &&
    input.hold === undefined
  ) {
    const ratio = Math.min(1, (p.duration * 0.75) / (p.entry + p.exit));
    p.entry *= ratio;
    p.exit *= ratio;
  }
  if (input.hold !== undefined && input.duration === undefined)
    p.duration = p.entry + p.hold + p.exit;
  const hold = p.duration - p.entry - p.exit;
  if (
    hold < -0.000001 ||
    (input.hold !== undefined && Math.abs(hold - input.hold) > 0.001)
  )
    throw Error("Duration must equal entry + hold + exit");
  p.hold = Math.max(0, (m.component === "globe" || m.preset === "film") ? Number(hold.toFixed(6)) : hold);
  if (p.track === "illustrative" && p.trackKind === "Recorded")
    throw Error("A recorded track must reference imported GPX or GeoJSON");
  const check = validators.get(id);
  if (!check(p)) throw Error(ajv.errorsText(check.errors));
  if (m.preset === "qr-corner" && p.destination) {
    let url;
    try { url = new URL(p.destination); } catch {}
    if (!url || url.protocol !== "https:" || !["youtube.com","www.youtube.com","m.youtube.com","youtu.be"].includes(url.hostname) || url.username || url.password || url.port)
      throw Error("Enter an HTTPS YouTube channel or video URL");
  }
  return p;
}
export function search(query = "", category = "") {
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return assets
    .filter(
      (m) =>
        !category || m.category.toLowerCase().includes(category.toLowerCase())
    )
    .map((m) => {
      const terms = [m.id, m.name, ...m.aliases, ...m.tags, m.category]
        .join(" ")
        .toLowerCase();
      const score =
        words.reduce((n, w) => n + (terms.includes(w) ? 1 : 0), 0) +
        (query && m.aliases.some((a) => a.toLowerCase() === query.toLowerCase())
          ? 10
          : 0);
      return { m, score };
    })
    .filter((x) => !words.length || x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.m.status === "preview") - Number(a.m.status === "preview") ||
        a.m.name.localeCompare(b.m.name)
    )
    .map((x) => x.m);
}
