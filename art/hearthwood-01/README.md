# Hearthwood • Art study 01 • second pass

![Walk, run, resident, watering and harvest](motion.gif)

[Enlarged vegetable growth chart](nursery.png)

Sprites for actors, objects, trees and crops have twice the original resolution. Use half the previous display scale for these images. Ground tiles remain 16 px. Frame sizes in atlas.json are in source pixels.

![Farm assembled from the PNGs](field-study.png)

![Seasonal trees, outdoor objects, crops and people](catalog.png)

These original sprites are rendered from the included drawing code. No external art files are embedded. They are a standalone study. No game files or save formats change.

Open preview.html beside the PNGs in a browser. Choose a sheet and a row, pause and step through the frames, or save the selected PNG. Run `node build.mjs` from this folder to regenerate the images and JSON and validate coverage. The resident preview loops walking frames. Idle frames are visible on the sheet. The preview uses the layout recorded when it was built.

## Import notes

- atlas.json lists cell dimensions, rows and columns. Coordinates start at zero. Sample at nearest neighbor with no margins or gutters.
- Terrain uses 16 px cells displayed at 2× for the 32 px grid. The 47 columns use the masks array in atlas.json. Bits 0–3 mean matching north, east, south, west. Bits 4–7 are NE, SE, SW, NW. Clear a diagonal unless both adjoining cardinal neighbors match. Use maskAt in build.mjs for a reference implementation. Check neighbors across chunk edges. Wet and dry plots both count as tilled. Draw path overlays over grass. Paint the ledge row only at the boundary of a raised terrace. Its face occupies a single cell. This is a separate atlas layout from the current terrain renderer.
- Farmer actions use four rows in the game's current order. Idle, walking and running are shared across tool selections. Tools appear on use. Each action starts at row zero in its own file. The old combined texture offsets do not apply. Fish is a cast study. Feet are anchored at 0.84 height. Match the current actor's visible size when loading the 128 px action sheets.
- Residents have eight idle frames and twelve walking frames per direction. Follow the row order in atlas.json. Vegetable columns 0–3 are growth stages and column 4 is the inventory icon.
- Review the movement loops, facing, item contact and terrain transitions at gameplay scale before wiring these into the game. The field study is a static composition, not a capture of the Phaser scene.
