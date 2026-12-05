---
name: juliett-bravo-motion
description: Discover, customise, locally render and verify Juliett Bravo branded video graphics. Use for Juliett Bravo passage maps, overlays, titles, motion identity and episode asset batches.
---
Read the brand directory in `branding/Juliett Bravo - Approved Logo/Start Here.html`, its layout notes and `motion/library/README.md`. Run commands from `motion/`. The brand name has two Ts in Juliett.

1. Search by purpose with `./jb-motion search "destination label"`. Prefer an approved matching preset when available. Check status and version. The initial collection is in preview pending review.
2. Use `./jb-motion inspect ID` and `./jb-motion params ID`. The manifest lists dependencies, type, editorial placement, restrictions, defaults and the complete schema.
3. Save the requested overrides in JSON. Use provided data, explicit units and attribution. For a GPX/GeoJSON track or photograph, use `./jb-motion import FILE` and set the returned local ID. Leave illustrative and demonstration labels visible on samples.
4. Run `./jb-motion validate ID --params FILE`. Preview with the library interface or materialise an editable HyperFrames project with `./jb-motion preview ID --params FILE`.
5. Run `./jb-motion render ID --params FILE --size hd --fps 25 --format mov` for an editing overlay. Use the editor's frame rate. Full-frame MP4 needs a solid background. For a collection use `./jb-motion batch FILE`.
6. Inspect the encoded stream and decoded frames. For alpha check the actual plane and composite over contrasting plates. Return the media path, input JSON and render receipt. Use `./jb-motion renders` to retrieve existing work.
7. If the register has only a planned asset, seek design approval before expanding the release. For an authorised new preset, reuse component families, extend the register, schema, examples and tests, and record the change. Preserve older versioned IDs when behaviour changes.

Use the local pinned renderer and approved art. Asset and variant promotion requires creative review. The old Remotion directions are available for comparison.
