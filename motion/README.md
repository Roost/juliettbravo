# Juliett Bravo Motion Studio

The [HyperFrames asset library](library/README.md) opens in the Brand Studio catalogue. The Remotion comparison workbench below is available at [Remotion studies](http://127.0.0.1:4320/#/tool/remotion).

An approval workbench for three motion directions. Each direction includes the JB mark, wordmark, documentary title, chapter, location, technical reading, scene transition and closing signature. Each reel uses the same eight examples in that order.

## Local review

Use Node 22.18 or later, npm and Chrome. From this directory run `npm ci` and `npm start`, then open http://127.0.0.1:4320/#/tool/remotion. Set `PORT` to change the local port or `CHROME_EXECUTABLE` to select an installed browser. The renderer uses installed Chrome on macOS and Remotion’s browser setup elsewhere. PNG sequence packaging uses the system `zip` executable.

Choose **Compare three** and scrub the common timeline. Each direction uses its own entry and exit defaults. Edit the selected direction in the inspector. A transparent composition previews over either the local coastal clip or a checkerboard. The preview plate is excluded from individual exports. Download a 960 × 540 H.264 demonstration reel from each direction card. The reels intentionally include the coastal plate.

## Motion rules

| Direction | Entry / exit | Motion and typography | Best use and limitation |
| --- | --- | --- | --- |
| Waist Cut | 1.05 / 0.50 s | A horizontally travelling curved aperture opens the mark and type. The title follows the icon by a tenth of the entry. One uniformly scaled waist-cut master anchors the full frame. | Recommended for the combined identity. Its measured approach and firm crossing connect both personalities. Allow space beside the subject. |
| Tidal Return | 1.35 / 0.72 s | A low horizontal rule grows as type rises to its baseline. Opacity and scale settle together from 97.5%. | Observational sequences and gentle endings. The longer settle can feel slow between short shots. |
| Fixed Bearing | 0.72 / 0.36 s | A register locks first, then icon and type enter on a horizontal axis with a short deceleration. | Technical readings and precise chapter changes. Frequent use can feel clinical in personal stories. |

Entry uses a cubic Bézier per direction. Exit accelerates into a common cubic curve. Icons retain their original proportions and topology and share the direction’s reveal. Mark and wordmark use the approved vectors. Text stays horizontal. Entry and exit automatically compress in short compositions to reserve at least a quarter of the available time for a readable hold. A transition fully covers the frame during that hold, where the underlying edit can be placed.

## Editing and exporting

The Studio supports 16∶9 and 9∶16, review resolution, Full HD and UHD 4K. Choose the timeline frame rate before rendering. Entry and exit values are in seconds. Primary and secondary fields accept up to 300 characters each. Text wraps and reduces to fit using browser-shaped metrics and automatic bidirectional text. Characters outside the approved fonts use installed system fallbacks. Review long translations at delivery size as auto-fitting can reduce legibility.

| Output | Use |
| --- | --- |
| ProRes 4444 MOV | Editing overlay. Choose **Transparent** for alpha. |
| VP9 WebM | Web overlay. Choose **Transparent** for alpha. |
| PNG sequence | Numbered RGBA frames in a ZIP. Set the import frame rate in the editor. |
| H.264 MP4 | Full-frame delivery with a solid background. |

The local server renders one job at a time. Downloads also remain in the ignored `exports/` directory. Render outputs are published only after encoding completes. Restart the server after source or asset edits.

## Source and checks

- `src/system.ts` holds direction and timing tokens, representative content, composition presets and output sizes.
- `src/Scene.tsx` implements the shared frame-based motion, typography, masks and comparison reels.
- `src/remotion.tsx` registers the 24 separately addressable compositions and three reels.
- `../studio/tools/remotion/Studies.tsx` supplies the Remotion Player, shared transport and inspector. The server in `../studio/server.mjs` handles local downloads and render requests.
- Palette and layout JSON are imported from the approved repository. The build stages the approved vectors, icons, font stylesheet, fonts, provisional waist-cut SVG and coastal test clip into an ignored render cache.
- Run `npm run check` for TypeScript and `npm run demos` to regenerate the review reels. Run `npm test` with FFmpeg, FFprobe, zip and unzip installed to encode and inspect representative files. Verification includes decoding the VP9 alpha plane with libvpx.

The three design directions are studies awaiting creative approval.

With the studio running, `node scripts/verify-studio.mjs` checks all three reel downloads and sends a short render through the same local endpoint used by the browser.
