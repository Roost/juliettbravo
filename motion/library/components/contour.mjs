// Each sweep has a long approach and a shorter release. The control points
// stay on one side of the chord to avoid a repeating crest and trough.
const sweeps = [
  [
    [-80, 520],
    [180, 525],
    [675, 650],
    [1050, 345],
  ],
  [
    [752, -55],
    [732, 205],
    [824, 370],
    [1045, 455],
  ],
  [
    [-75, 300],
    [7, 532],
    [322, 563],
    [1030, 585],
  ],
  [
    [-55, 155],
    [285, -23],
    [545, 58],
    [1045, 89],
  ],
  [
    [980, 640],
    [770, 395],
    [836, 140],
    [1110, -105],
  ],
];
export function contourFor(id, variation, weight, settings) {
  let hash = 5381;
  for (const ch of id) hash = (Math.imul(hash, 33) ^ ch.charCodeAt(0)) >>> 0;
  const index = ((hash % sweeps.length) + variation) % sweeps.length;
  const thickness =
    weight === "Preset" ? settings.weights[index] : settings[weight];
  return {
    points: sweeps[index],
    thickness,
    direction: (index + variation) % 4,
    lean: [0.11, -0.17, 0.21, -0.09, 0.15][index],
    index,
  };
}
export function strokeArt(curve, compact = false) {
  const span = compact ? 100 : 1000,
    height = compact ? 18 : 600;
  const points = compact
    ? [
        [-4, 14],
        [18, 15],
        [36 + curve.index * 7, 3],
        [104, 5 + curve.index],
      ]
    : curve.points;
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
  const centreline = `M${x0},${y0} C${x1},${y1} ${x2},${y2} ${x3},${y3}`;
  return `<svg class="contour-art ${
    compact ? "detail" : "margin-art"
  }" viewBox="0 0 ${span} ${height}" preserveAspectRatio="none" aria-hidden="true"><path id="ink-trace" d="${centreline}" pathLength="1" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-dasharray="1 1"/></svg>`;
}
