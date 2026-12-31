# AI use

DormDraft is built by Darsh with help from Claude (Anthropic).

## Step 1: a blank app (Dec 22, 2026)

- **Claude:** generated the React, Vite and TypeScript starter with `create-vite`, removed its demo content, wrote the first `App.tsx` and `index.css`, and explained them.
- **Darsh:** chose the idea and the stack, and made the repo.
- **Darsh (code):** wrote the tagline text in `App.tsx`. Claude put it inside the `<p>` tags.

## Step 2: the room setup screen (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the room model and its tests, the shared store, the form, the floor plan drawing and the styling. Claude also picked the triple room size and the 2.4 m ceiling, which are estimates.
- **Darsh:** set what the screen has to do in the project brief (sizes, presets, door, window, metres or feet), and the single and double room sizes it uses. Asked Claude to build without teaching along the way and to explain the whole app once it is finished.
- **Darsh (code):** none in this step. The tagline from step 1 is still on the page.

## Step 3: the 3D and top-down views (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the 3D room, both cameras, the switch between views, the planner screen and the tests for the wall pieces. Claude also picked the door height (2.03 m) and the window heights (0.9 m to 2.1 m), which are estimates.
- **Darsh:** asked for a 3D room with a top-down switch in the project brief, chose Three.js with React Three Fiber, and decided to start this step early.
- **Darsh (code):** none in this step.

## Step 4: adding and moving furniture (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the furniture list and its rules, dragging, rotating, snapping to walls, the furniture panel and the tests. Claude also picked the bed height (0.6 m), the block colours and how close a piece has to be to a wall to snap (0.2 m).
- **Darsh:** asked in the project brief for click to add, drag to move, a key to rotate and snapping to walls, set the furniture sizes there, and decided to start this step early.
- **Darsh (code):** none in this step.

## Step 5: furniture from a shop link (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the server function that reads a shop page, the size reader and its tests, the 3D shapes for 13 kinds of furniture, and the form for checking a piece. Claude also picked the usual sizes for the kinds that aren't in the brief, which are estimates.
- **Darsh:** came up with the feature: find furniture online, paste its link and get it in 3D.
- **Darsh (code):** none in this step.

## Step 6: overlap and door warnings, and measurements (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the checks for overlaps and the door's swing with their tests, the red warnings, the hinge choice, and the measurements on the plan. Claude also decided that rugs may lie under furniture, that a chair may be pushed under a desk or table, and that the door always opens into the room.
- **Darsh:** asked in the project brief for red warnings when furniture overlaps or blocks the door, and for measurements on the plan, and decided to start this step early.
- **Darsh (code):** none in this step.

## Step 7: roommate mode, saving and the share link (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: splitting the floor between roommates, saving in the browser, packing a layout into a link, the view-only page and the tests. Claude also decided that the split is into equal parts, for up to three people, and that a piece belongs to whoever's part its middle is in unless it is marked as shared.
- **Darsh:** asked in the project brief for a roommate mode, saved layouts and a link that opens the same layout with no server, and decided to start this step early.
- **Darsh (code):** none in this step.

## Step 8: the packing list and budget (Dec 24, 2026)

- **Claude:** designed and wrote all of the code for this step: the list and its groups, the ticks, reading and adding up prices, the budget, the list in shared links and the tests. Claude also decided that the bed, desk, dresser and wardrobe from the built-in list start as "comes with the room" and everything else as "buy", that shared pieces are split equally, that prices in different currencies aren't converted, and that the budget stays out of shared links.
- **Darsh:** asked in the project brief for a list of everything placed with its size and owner, a packing or shopping checklist and a rough total, put "calculate costs" in the tagline, and decided to start this step early.
- **Darsh (code):** none in this step.

## Step 9: phone layout, ready-made rooms and the tour (Dec 30, 2026)

- **Claude:** designed and wrote all of the code for this step: the phone and sideways-phone layouts, the camera that fits the room to the screen, the four ready-made rooms and the tests that check them, and the tour. Claude also decided what is in each ready-made room, that swapping rooms keeps names, units and budget, and that the tour moves on when you do what it says.
- **Darsh:** asked in the project brief for a phone layout, a first-time walkthrough and ready-made layouts, and chose to start them now.
- **Darsh (code):** none in this step.

## Step 10: testing and bug fixes (Dec 31, 2026)

- **Claude:** tested every feature in Chrome and in the Firefox and WebKit engines (WebKit is the one Safari uses, but this was not Safari itself or a real phone), and found and fixed the bugs: a phone screen that froze, clicks that pushed furniture into its neighbour, a wrong size that was added without saying so, hidden errors from the plan's labels, IKEA links to products that are no longer sold, and a few smaller ones. Claude also decided that low furniture may stand under a loft bed.
- **Darsh:** decided to have the whole app tested before friends try it.
- **Darsh (code):** none in this step.
