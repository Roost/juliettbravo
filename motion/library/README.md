# Motion Asset Library · V0.1

Open **Motion Studio** in the Brand Studio directory. From `motion/`, run `npm ci` and `npm start`, then visit http://127.0.0.1:4320/#/collection/motion. The studio, CLI and agent API use the same manifest resolver, composition generator, pinned HyperFrames renderer and content-addressed render store. The earlier Remotion approval workbench is available under **Remotion studies** in the sidebar.

## Library and identity

The register contains 154 entries across ten editorial categories. Twenty-three are implemented preview presets, including the globe builder. Ten underlying component families handle identity, editorial type, captions, metrics, transitions, annotations, media comparison, passage diagrams, globe flights and end cards. The remaining entries reserve future work. The technical metric component accepts supplied readings in different units, so future RPM, depth and electrical presets can share one implementation.

The working motion language is **Waist Cut**. Its updated motion study uses a single off-centre curve of uniform thickness with a long approach and a shorter release. A title carries a margin-length stroke, while a location or metric panel uses a small signature beneath its content. Transitions and comparison plates share a smoothly bowed edge. A recorded track keeps its supplied coordinates. **Curve variation** selects a repeatable alternative from 0 to 4; each asset starts at its own point in the set. **Line weight** offers Preset, Fine, Medium and Broad. **Tidal Return** uses a quiet vertical settle for observational storytelling. Its longer entry suits longer shots. **Fixed Bearing** uses a short lateral lock and staggered type, useful for engineering material. Frequent use can dominate a personal story. Review the mark, wordmark, story title, both lower thirds and principal transition in all three styles.

`tokens.json` defines entry, exit, hold, ease, distance, stagger, restrained scale, reveal axis, graphic margins and colour treatments. `render-settings.json` owns sizes, formats and frame rates. Source palette values, fonts, icon paths and typography dimensions come from the brand repository. Each render stages only its dependencies in a generated local project. Editable source and receipts live on this machine.

The **Subtle subscribe animation** is a four-second centred overlay. The text changes from Subscribe to Subscribed before the like and bell icons activate. Edit the two labels and colour treatment in Motion Studio. Render a transparent MOV to place it over footage.

**YouTube QR corner** defaults to an eight-second top-left overlay with a large, centred two-line “Like and subscribe” caption below the code. The code and caption grow together from the selected corner, hold at full size for scanning, then shrink back to zero. The corner inset is 32 px at Full HD and scales between 20 and 50 px. The white scanning margin sits directly over footage. The downloadable demonstration points to the YouTube homepage. Enter the HTTPS link for a particular video or the channel, or upload a supplied PNG or JPEG code. An uploaded image takes precedence. Empty inputs display “QR pending”. Keep the code visible through the hold and scan the final export before publishing. The local pinned qrcode-generator dependency encodes links offline.

## Discovery, configuration and rendering

Run commands from `motion/`. The CLI writes JSON to stdout, diagnostics to stderr and returns non-zero for invalid arguments or failed renders. Use `./jb-motion --help` and command-specific `--help`. `library/api.mjs` exports the same operations for Node applications, including `search(query, category)`, `get(id)`, `configure(id, params)`, `prepare(id, params, settings)`, `render(id, params, settings)` and `history()`. A running web server is optional for these operations.

The browser index at `/library/api/index` contains complete, resolved manifests and input schemas. The register, named presets and schema builder live in `register.json`, `presets.json` and `catalog.mjs`. An omitted input uses its manifest default. Unknown properties, invalid units, out-of-range values and unrecognised IDs fail validation. Changing hold changes total duration. Supplying both requires a consistent entry + hold + exit.

| Task | Example |
| --- | --- |
| Find a location label | `./jb-motion search "destination label"` |
| Inspect label fields | `./jb-motion params jb.location.lower-third.v1` |
| Validate and render a location | `./jb-motion validate jb.location.lower-third.v1 --params library/examples/location.json`, then `./jb-motion render jb.location.lower-third.v1 --params library/examples/location.json --format mov --fps 25` |
| Make a chapter card | `./jb-motion render jb.chapter.title.v1 --params library/examples/chapter.json --format mp4` |
| Make an engineering reading | `./jb-motion render jb.technical.metric.v1 --params library/examples/engineering.json --format webm` |
| Make a passage map | `./jb-motion import library/examples/illustrative.geojson`, copy the returned ID to the map’s `track` field, retain `trackKind: Illustrative`, validate and render `jb.passage.map.v1`. Use `Recorded` only for an actual recorded track. |
| Batch episode locations | `./jb-motion batch library/examples/locations.json` |
| Render a story collection | `./jb-motion batch library/examples/episode.json` |
| Retrieve an earlier render | `./jb-motion renders` then `./jb-motion manifest CACHE_KEY` |
| Materialise editable source | `./jb-motion preview jb.location.lower-third.v1 --params library/examples/location.json` |
| Audit a composition | `./jb-motion check jb.story.title.v1 --size hd` |

A prepared project contains ordinary HTML, the GSAP timeline, local assets and its input configuration. Text variables use HyperFrames’ native `data-composition-variables`, `data-var-text` and `getVariables()` contracts. Structural and data fields resolve before preparing the project. Core functionality is local. Child CLI processes disable usage telemetry, update checks and skill syncing. The pinned CLI and runtime skills are supplied with the npm install. The official registry skill is already available in this workspace.

## Editorial use

Set the render frame rate to the edit timeline. The provisional default is 25 fps. Place transparent MOV, WebM or numbered RGBA frames on a track above picture. An MP4 or GIF uses a solid background. The checkerboard, title-safe guide and coastal review footage belong only to the preview. The manifest’s usage field gives placement for each preset.

For either transition place the transparent clip above adjoining shots and make the edit at `entry + hold / 2`. The fully covered interval conceals the edit. For a full-screen interstitial choose a solid treatment. End screens provide guides for a recommended video and channel target. Configure interactive links separately in YouTube Studio.

Professional editors can import the rendered media without HyperFrames. Prefer ProRes 4444 or PNG for editing interchange. WebM decoder and alpha support depend on the application. Set the PNG sequence import rate explicitly. A still is sampled at mid-hold. These are media exports. The editable timeline and source graphics are in the generated HyperFrames project. Individual NLE applications have not been certified.

## Data and media

The examples use demonstration readings. Use the measurement label, explicit unit, precision and locale. L/h is a rate over time, L/nmi a rate over distance. kW measures power, kWh energy and kWp peak rated power. The library formats supplied values without silently converting units. Record the source for real readings.

Import a GPX track/route or GeoJSON LineString/MultiLineString. Files may include multiple segments. Longitudes unwrap across the international date line before local equirectangular projection. The diagram preserves segment breaks and uses no third-party basemap or network tiles. Supply attribution for your track. Identify illustrative and recorded tracks explicitly. Polar and very long routes can distort. The diagram is for storytelling and must not be used for navigation.

The two default comparison photographs belong to the repository’s imagery **review** collection. Supply cleared originals before publication. See the imagery study’s Sources.md. The Studio accepts local JPEG and PNG files and local GPX/GeoJSON tracks up to 16 MB. Store imported media IDs with the episode. Long captions wrap and shrink within the available layout. Review fallback glyphs and reading time on the intended delivery machine.

## Reuse and approval

Register genuinely new named uses in the category register. Prefer a new preset over a component when only the data, layout defaults or labels change. Add a new family to the composition builder only for a different visual mechanism. Give new presets stable versioned IDs, defaults, purposeful aliases, parameter constraints and a timeline placement note. Update examples, tests, previews and the changelog together.

The project hash includes generated HTML, motion settings, asset bytes, the framework version, size and frame rate. Format has a distinct output key. Atomic publication and unique staging directories keep interrupted renders and concurrent callers from publishing partial output. Completed renders live under the ignored `exports/library/` tree. Retain the generated project, receipt, imported source media and package lock with a long-lived episode. Version breaking changes under a new ID and preserve the old implementation or archived release.

Use **planned → in development → preview → approved → production-ready**. Keep retired IDs as deprecated. Submit actual clips, the configuration, known limitations and QA evidence for review. Production-ready requires creative approval plus checks of fonts, text overflow, first and last frames, deterministic seeking, safe areas, contrast, timing, transparency and delivery formats. V0.1 presets are preview releases.

## Dependencies and QA

HyperFrames 0.9.99 provides the local compositor. GSAP provides paused timelines. Ajv validates shared JSON Schema and fast-xml-parser reads GPX without external entities. Node 22, FFmpeg, FFprobe, zip and a compatible Chromium renderer are required. The earlier Remotion dependencies continue to serve the comparison workbench.

The official registry’s `before-after-wipe` supplied the two-slot comparison model and single shared progress value for both divider and clip. The reference source digest was `c04e8bf1bfbcec71d0921a03a786cc09e660732428aa04bf79036a30b7755e09`. The implementation uses approved colour and typography with local photographs. The lower thirds, route drawing and lettering use the shared brand families and the same seekable timeline.

Run `node library/tests/model.mjs`, `node library/tests/exports.mjs` and `node library/tests/build-previews.mjs`. The export matrix records measured renders and decoded alpha results in `tests/verified-exports.json`. Timings depend on local hardware and concurrent work. Each published specification describes a tested representative output, and does not certify every combination of asset, codec, text and resolution.

The committed [asset index](asset-index.json) is the offline discovery snapshot. Regenerate it with `node library/tests/index.mjs` and check it with `--check`. Run `node library/tests/cli.mjs` for CLI coverage, `node library/tests/audit.mjs` for all twenty HyperFrames browser audits, and `node library/tests/studio.mjs` with the local studio running for a browser-to-render test. The official registry and agent tooling are documented in the [HyperFrames repository](https://github.com/heygen-com/hyperframes).

A configured preview returns its playable media path and the editable project directory. The composition entry is `index.html` in that directory. Component builders are exported from `library/components/compose.mjs`. For a full local release verification run `npm run library:release` with the studio running. It exercises all preview files at their opening, hold and final frames as well as the format matrix and browser audits.

### V0.1 review notes

All twenty default compositions passed the framework audit. The [audit report](tests/hyperframes-audit.json) retains its warnings. Each asset is a single editable scene and most reveals open from a clear or solid field. Two editorial warnings warrant approval at delivery size. The two-second sting shows its final line for about 1.52 seconds, and the vertical social title’s secondary line was flagged against TikTok’s left-edge guide. Review its placement against the platform overlay before publishing. The Studio title-safe guide is a general editorial guide.

### Customise colours

Choose a treatment, then open **Customise colours** in the configuration form. Each role accepts a named colour from the approved Soundings palette. Set it back to **Treatment default** to follow the selected treatment again. The location lower third exposes separate canvas, panel, primary text, secondary text, icon and graphic accent controls. A clear background keeps the canvas transparent while the panel retains its own colour. For example, add `"iconColour": "Currant Pink"` and `"secondaryColour": "Pale brass"` to the location JSON for the same result through the CLI.

## Globe builder

Open **Globe builder** in the Brand Studio sidebar. Search for a city or town and select the intended region, or enter the label, latitude and longitude directly in signed decimal degrees (south and west are negative). Adjust the arrival zoom, opening hold, movement and arrival hold. Play or scrub the same deterministic composition used for export. Choose **Render video**, then download the MP4 from the result. Previous renders includes the saved clips and their configurations.

The default Cape Town clip is seven seconds, Full HD at 25 fps. For an editable project or a batch render, use the existing CLI and the versioned preset.

```sh
./jb-motion render jb.navigation.animated-globe-journey.v1 --params library/examples/globe.json --size hd --fps 25 --format mp4
```

The opening hemisphere is chosen relative to the destination so every clip has a visible turn. The camera rotates along a great-circle arc while its orthographic scale increases. The final pin is centred on the supplied coordinates. This is a regional storytelling map. Street detail, satellite imagery and live geocoding are outside its coverage.

Land and boundaries are from Natural Earth, packaged by [World Atlas](https://github.com/topojson/world-atlas) at 1:50m. The offline picker contains 7,342 named places from [Natural Earth populated places](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_populated_places_simple.geojson). The local snapshot retains the name, region, country, latitude and longitude, sorted by population. Maps and place search work without an API key or network connection.

Open [Film through the J](http://127.0.0.1:4320/#/asset/jb.brand.film-through-j.v1) in Motion graphics to preview, download or render the selected direction. Choose Video to mark for a closing or Mark to video for an opening. In the editor, choose **Source → Solid colour** to replace the footage with any approved palette colour. Sea glass is the default solid. Both directions use a single animated J cutout over the solid B silhouette, with the same four-frame fade. Rebuild both silent 25 fps clips with `node demos/mark-studies/build.mjs` from the motion workspace.
