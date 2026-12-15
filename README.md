# Juliett Bravo Brand Studio

Run the local catalogue from the repository root with Node.js and npm. It uses the dependencies pinned in the motion workspace.

```sh
npm ci --prefix motion
npm run studio
```

Open [Brand Studio](http://127.0.0.1:4320/#/). The catalogue, globe builder, motion editors and Remotion studies share the same sidebar and browser history. Both launch commands use port 4320 by default. Set `PORT` to override it.

The website lives in `studio/`, including its server, catalogue and editor views under `studio/tools/`. The `motion/` workspace owns compositions, render APIs, previews and exports. The `branding/` directory holds the original artwork and handover documents. The website opens interactive reference documents inside the catalogue. Bookmarks to the retired archive and brand studies open the library overview.

Open a template in **Social media** and choose **Edit template** to customise and export that asset inside Brand Studio. Use the social collection to switch templates.

## Globe location videos

Open the [globe builder](http://127.0.0.1:4320/#/tool/globe) to choose a destination, preview a rotating globe zoom and render a local video for editing. Type a place name and click a suggestion, or use the arrow keys and Enter. Selecting a place fills in the title, latitude and longitude. You can also enter coordinates directly. The [motion guide](motion/library/README.md#globe-builder) includes the equivalent CLI command and map sources.

## Initial testing

- Open **Icons**, search for “direction of travel”, inspect the compass and download its SVG. The collection search stays within icons. The search at the top of the site searches all collections and groups matches by type.
- Open **Logos → Standalone JB mark**, choose Currant Pink and download the SVG or transparent PNG. The original files and full colour-bundle editor are also available.
- Open **Apparel → Petrol hoodie**, choose Chalk, and download the mockup and matching print artwork.
- **Motion graphics** opens with **Preview** selected. Choose **Planned** to browse upcoming assets or **All statuses** for the complete register. Open a preview preset, play the demonstration and choose **Configure and render** to open that preset in Motion Studio. Planned entries have documentation status and no download. Look in **Video files** for playable review clips, local render outputs and their receipts.
- Open **Fonts** for the approved families and their available font files. **Photography** contains review references with a link to the source and usage notes.

## Adding assets

The site reads existing brand directories and registers. It keeps catalogue data in memory on request and serves the original files from disk. Fetch `/studio/catalogue.json` for machine-readable collections, entries, approval states, previews and downloads. Detail links use stable IDs for registered assets and repository paths for file-based entries. Preserve those paths when old links need to continue working.

Add new icons to the approved icon register, social templates to the social export index, and motion presets through the motion library workflow. Add other asset families through the collection definitions and discovery rules in [catalogue.mjs](studio/catalogue.mjs). Brand files supply the colours, fonts and artwork. Rebuild the client by restarting the server after editing [App.tsx](studio/App.tsx). The catalogue includes current repository assets and local motion exports. External media drives are outside this initial release.

## Checks

```sh
npm run studio:check
npm --prefix motion run library:test
node studio/browser-check.cjs
```

The browser check needs the running Studio and a local Chromium executable. It uses the HyperFrames browser cache by default, or accepts `CHROME_EXECUTABLE`. Set `STUDIO_URL` if testing on another port.
