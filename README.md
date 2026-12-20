# Hearthwood — a homestead adventure

A browser-based, original pixel-art farming RPG with an optional town restoration story.

## Play

The live GitHub Pages version is at https://samisam888.github.io/town-builder-rpg/.

For a local build, use Node.js 18+:

```sh
npm install
npm test
npm run dev
```

## Your homestead

- Plant 14 varieties of seasonal crops, including long-lived crops that regrow. Roots are available year-round; other crops go dormant outside their growing season.
- Open **Farm (B)** to pursue optional farm milestones, see your ledger, visit the seed catalog, or manage livestock.
- Open **Blueprints** to place buildings, machines, fencing, paths, and garden decorations. Green previews are valid sites. Click to place; Escape cancels. Finished farm buildings have walkable interiors. Construction takes one or two nights.
- Raise hens in the henhouse and cows and sheep in the barn. Feed and pet each day; collect eggs, milk, or wool. A finished silo automatically feeds your animals overnight if hay is available.
- Use sprinklers for morning irrigation. Load preserving crocks, churns, looms, and oil presses to process produce overnight.
- Craft a willow rod and fish near a lake or a finished farm pond. Bait widens the fishing catch window. Ship fish and other produce for overnight income.
- Restore empty tilled plots to grass, lay paths, and remove built objects to reclaim half their materials. The existing cliffs and map boundaries are unchanged.
- Town story, mining, relationships, skills, and prior decorations remain available in the journal. Progressing your homestead does not require completing town restoration.

## Controls

- **WASD / arrows** — move; **Shift** — run
- **Click / Space** — use tool, harvest, fish, or interact
- **1–9 / mouse wheel** — hotbar
- **E** — inventory; **B** — farm; **C** — crafting; **J** — journal
- **F** — enter/exit nearby original building; click a new farm building to enter, or Space inside to manage
- **Esc** — cancel placement or close menu
- **M** — minimap

Your existing local browser farm save is reused and expanded without requiring a new game.

## Tests

`npm test` runs both the prior progression tests and farm scene/rules tests. `npm run build` verifies the production bundle. The app uses Phaser 3 and Vite.
