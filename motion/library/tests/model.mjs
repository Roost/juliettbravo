import assert from "node:assert/strict";
import { assets, active, configure, search } from "../catalog.mjs";
import { composition } from "../components/compose.mjs";
import { parseTrack } from "../media.mjs";
assert.equal(active.length, 23);
assert.equal(new Set(assets.map((m) => m.id)).size, assets.length);
for (const m of active) {
  for (const style of m.schema.properties.style.enum)
    assert.doesNotThrow(() => configure(m.id, { style }));
  assert.deepEqual(configure(m.id, m.defaults), configure(m.id));
}
const cornerId = "jb.social.youtube-qr-corner.v1";
assert.equal(configure(cornerId).title, "Like and subscribe");
assert.equal(configure(cornerId).position, "top left");
assert.match(composition(cornerId, {}).html, /class="qr-placeholder"/);
const configuredCorner = composition(cornerId, {destination:"https://youtu.be/example", position:"bottom right", subtitle:"Old caption"});
assert.doesNotMatch(configuredCorner.html, /Old caption|qr-mark|qr-note/);
assert.match(configuredCorner.html, /class="qr-tile"><svg/);
assert.throws(() => configure(cornerId, {destination:"https://youtube.com.example.org/"}));
assert.throws(() => configure(cornerId, {qrImage:"../code.png"}));
for (const q of [
  "destination label",
  "geographical lower third",
  "location graphic",
])
  assert.equal(search(q)[0].id, "jb.location.lower-third.v1");
assert.throws(() =>
  configure("jb.technical.metric.v1", {
    measurements: [{ label: "Consumption", value: "2", unit: "L/h" }],
  })
);
assert.throws(() =>
  configure("jb.location.lower-third.v1", { duration: 0.8, hold: 4 })
);
assert.throws(() => configure("jb.passage.map.v1", { trackKind: "Recorded" }));
const geo = JSON.stringify({
  type: "MultiLineString",
  coordinates: [
    [
      [179, 10],
      [-179, 10.1],
    ],
    [
      [-178, 12],
      [-177, 12.2],
    ],
  ],
});
assert.deepEqual(
  parseTrack(geo, "geojson").map((l) => l.map((p) => p[0])),
  [
    [179, 181],
    [182, 183],
  ]
);
assert.deepEqual(
  parseTrack(
    '<gpx><trk><trkseg><trkpt lat="10" lon="179"/><trkpt lat="11" lon="-179"/></trkseg></trk></gpx>',
    "gpx"
  ),
  [
    [
      [179, 10],
      [181, 11],
    ],
  ]
);
assert.throws(() =>
  parseTrack('{"type":"LineString","coordinates":[[181,90],[0,0]]}', "geojson")
);
for (const text of ["São Jorge · 東京", "ميناء هورتا", "長い地名".repeat(40)])
  assert.equal(
    configure("jb.location.lower-third.v1", { title: text }).title,
    text
  );
console.log(
  active.length,
  "presets;",
  assets.length,
  "registered; schema, terminology, GPX, antimeridian and version identity passed"
);

const locationId = "jb.location.lower-third.v1";
assert.equal(configure(locationId).iconColour, "Treatment default");
assert.equal(configure(locationId, {iconColour: "Currant Pink", textColour: "Chalk"}).iconColour, "Currant Pink");
assert.throws(() => configure(locationId, {iconColour: "#ff0000"}));
assert(!Object.hasOwn(configure("jb.brand.mark.v1"), "textColour"));

const {contourFor, strokeArt} = await import("../components/contour.mjs");
const {tokens} = await import("../catalog.mjs");
const profiles = Array.from({length:5}, (_,v)=>contourFor(locationId,v,"Preset",tokens.contour));
assert.equal(new Set(profiles.map(p=>p.index)).size,5);
assert.deepEqual(contourFor(locationId,0,"Preset",tokens.contour),profiles[0]);
assert(contourFor(locationId,0,"Fine",tokens.contour).thickness < contourFor(locationId,0,"Broad",tokens.contour).thickness);
assert.throws(()=>configure(locationId,{curveVariation:5}));
for (const profile of profiles) {
  for (const compact of [true, false]) {
    const art = strokeArt(profile, compact);
    assert.equal(art.match(/<path /g).length, 1);
    assert.match(art, /fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/);
  }
}

const globeId="jb.navigation.animated-globe-journey.v1";
assert.equal(search("globe builder")[0].id,globeId);
for (const [latitude,longitude] of [[90,180],[-90,-180],[0,0]]) {
  assert.equal(configure(globeId,{latitude,longitude}).latitude,latitude);
}
for (const input of [{latitude:90.01},{longitude:-181},{title:""},{zoom:0},{background:"clear"},{duration:1}]) {
  assert.throws(()=>configure(globeId,input));
}

const filmId="jb.brand.film-through-j.v1";
assert.equal(configure(filmId).sourceMode,"Coastal footage");
assert.equal(configure(filmId,{sourceMode:"Solid colour"}).solidColour,"Sea glass");
assert.throws(()=>configure(filmId,{solidColour:"Orange"}));
