# Hearthwood team

Treat a role name at the start of a request as its intended owner. For larger requests, the lead can delegate independent tasks to available agents. Give each one the same starting commit, an explicit file list, acceptance criteria and dependencies. Use only the roles the task needs. A single agent can also follow this map.

## Ownership

All JavaScript paths below are relative to src/.

| Role | Files | Responsibility |
| --- | --- | --- |
| Lead | main.js, scene.js, constants.js, persistence.js | Boot, lifecycle, input dispatch, integrations and save migrations |
| World | terrain.js, scenery.js, map.js, weather.js | Chunk streaming, terrain, vegetation, minimap, time and atmosphere |
| Art | characters.js, icons.js, asset directories | Animation, sprite alignment and asset credits. Coordinate preload changes with Lead |
| Narrative | story.js | Chapter state, story prompts and cutscenes |
| NPC | residents.js, interiors.js | Schedules, dialogue, requests, indoor interactions |
| Gameplay | farming.js, shipping.js, building.js, skills.js | Crops, tools, daily rollover, economy, construction and progression |
| Combat | mining.js | Mines, encounters, discoveries and rewards |
| UI | title.js, journal.js, inventory.js, controls.js, style.css and root index.html | Profile, menus, journal pages, HUD and touch controls |
| Audio | audio.js | Effects and ambience |
| QA | root tests/ | Regression tests, save fixtures and playthrough verification |

## Handoffs

- Read the requested branch and recent commits first. Preserve uncommitted work. Follow the user's branch and release instructions. Workers return changes to the lead for integration. Only the lead updates the shared branch.
- One writer per file per batch. Agree on method names, state fields and event timing first. Send shared-file edits to their owner. For example, Narrative owns the quest stage, Gameplay counts harvests, NPC opens dialogue, and UI displays progress.
- Systems export classes whose prototype methods run on the same WorldScene. Use this for scene state. System constructors and instance fields do not run. Register new systems in scene.js. Duplicate methods fail at startup. Keep hot loops allocation-conscious.
- Keep gameplay rules in their system and call them from journal.js. Coordinate new saved fields with persistence.js and supply defaults for old saves. Check existing art and record source, author, redistribution license and credits for additions.
- Return changed paths, assumptions, tests and unresolved dependencies. Lead checks the combined diff, runs npm test and npm run build with Node 22, and checks affected journeys in the browser. Use disposable saves for new and migrated profiles. Report unverified steps explicitly. Never overwrite a player's existing save during testing.
