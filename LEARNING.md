# What I learned

Each concept in Darsh's own words, added as it comes up.

## Step 1: a blank app

- **React component:** a function that tells what should appear on the screen. Ours is `App`.
- **If `<App />` is removed from `main.tsx`:** you would see just a box, because there is nothing in the box now.
- **Vite:** runs it while we build, and it also bundles it up nicely for Vercel to host.

## Step 2: the room setup screen

Not covered yet. Darsh and Claude will go through this once the app is finished. Topics to cover:

- **Store (Zustand), `store.ts`:** one place that holds the room, so every screen reads the same numbers.
- **One unit inside, two outside, `units.ts`:** every length is kept in metres and only turned into feet and inches for display.
- **State while typing, `LengthField.tsx`:** why a half-typed number is kept apart from the real room size.
- **Asked for and fitted, `fitOpening` in `room.ts`:** why the door returns to its place when a room shrinks and then grows.
- **SVG and `viewBox`, `FloorPlan.tsx`:** how the plan is drawn in metres and still fits any screen.
- **Tests, `room.test.ts` and `units.test.ts`:** what they check and why those parts were worth testing.

## Step 3: the 3D and top-down views

Not covered yet. Topics to cover:

- **Scene, camera, mesh, material, `RoomCanvas.tsx` and `Room3D.tsx`:** the parts every Three.js picture is made of, and what React Three Fiber adds.
- **Plan numbers are 3D numbers, `Room3D.tsx`:** x and z come straight from the floor plan, and y is height.
- **Cutting holes in a wall, `wallPieces` in `room.ts`:** why a wall is built from rectangles around the door and window.
- **Walls that step aside, `isInTheWay` in `Room3D.tsx`:** how the app knows which walls block the view.
- **Two cameras, `RoomCanvas.tsx`:** perspective for 3D, orthographic for the plan, and why the plan has no perspective.
- **Loading only when needed, `App.tsx`:** why the 3D code is a separate download, and how `#planner` in the address makes the back button work.

## Step 4: adding and moving furniture

Not covered yet. Topics to cover:

- **A piece and an item, `furniture.ts`:** why every item in the room carries its own size.
- **Snapping, `snapItem` in `furniture.ts`:** how the app decides that a piece is close enough to a wall.
- **Quarter turns, `footprint` and `rotateItem` in `furniture.ts`:** why turning swaps width and depth, and how a piece stays against its wall.
- **Finding a free spot, `placeNew` in `furniture.ts`:** how a new piece avoids the door and the other furniture.
- **From the mouse to the floor, `grab` in `Furniture.tsx`:** how a flat screen position becomes a place in the 3D room (a ray and a plane).
- **One drag, one job, `RoomCanvas.tsx`:** why the camera holds still while furniture moves.

## Step 5: furniture from a shop link

Not covered yet. Topics to cover:

- **Why there is a small server now, `api/product.ts`:** a browser may not read another site's pages, so Vercel runs this one function for us.
- **Only opening public websites, `fetchPage.ts`:** what could go wrong when a server opens any link it is given, and how private addresses are refused.
- **What shops tell search engines, `readPage.ts`:** JSON-LD, the hidden block of data most product pages have.
- **Finding sizes in text, `sizes.ts`:** regular expressions, and why clearer ways of writing a size win over vague ones.
- **Shapes from numbers, `furnitureParts.ts`:** how a desk is worked out from its width, depth and height, so it is to scale but isn't a copy of the photo.
- **When a shop says no, `shopLink.ts`:** what the app can still learn from the link itself.

## Step 6: overlap and door warnings, and measurements

Not covered yet. Topics to cover:

- **When two rectangles overlap, `areasOverlap` in `furniture.ts`:** four comparisons, and why pieces that only touch are fine.
- **A door sweeps a quarter circle, `doorSwing` in `room.ts` and `blocksSwing` in `checks.ts`:** how the nearest point of a piece to the hinge decides whether the door hits it.
- **Every pair once, `findProblems` in `checks.ts`:** how the app compares each piece with all the others without doing it twice.
- **Things that may share floor, `canShareFloor` in `checks.ts`:** why rugs and chairs get their own rule.
- **Space around a piece, `spaceAround` in `checks.ts`:** how the app finds what is next to each side.
- **Worked out, not stored, `Planner.tsx`:** why warnings are calculated from the furniture each time instead of being kept in the store.

## Step 7: roommate mode, saving and the share link

Not covered yet. Topics to cover:

- **Whose piece is it, `ownerOf` in `roommates.ts`:** why the owner is worked out from where a piece stands instead of being stored, and why "shared" is stored.
- **Saving in the browser, `persist` in `store.ts`:** what localStorage is, when it is written, and why the selected piece isn't saved.
- **A layout inside a link, `shareLink.ts`:** the steps from layout to text to compressed bytes to letters that are safe in an address, and back.
- **The part after the #, `App.tsx`:** why it never reaches a server, so the names in a link stay between the people who have it.
- **Never trusting a link, `readLayout` in `layout.ts`:** what someone could put in a link they wrote themselves, and how each value is checked.
- **Looking without touching, `SharedRoom.tsx`:** why a shared room stays out of the store until "Edit a copy" is pressed.

## Step 8: the packing list and budget

Not covered yet. Topics to cover:

- **The list is worked out, not stored, `makeList` in `packingList.ts`:** why moving a desk in the 3D view changes whose list it is on.
- **What is stored, `furniture.ts`:** where a piece comes from, its tick and its typed price, and why those can't be worked out.
- **Typed price before shop price, `priceOf` in `packingList.ts`:** how one rule decides which price counts.
- **Reading a typed price, `parseMoney` in `money.ts`:** why the comma in "49,99" and the one in "1,299" mean different things.
- **Decimals that don't add up, `toCents` in `money.ts`:** why 0.1 + 0.2 isn't exactly 0.3 on a computer.
- **One list, two uses, `ListScreen.tsx`:** how leaving out `onChange` makes the same screen view only for a shared link.

## Step 9: phone layout, ready-made rooms and the tour

Not covered yet. Topics to cover:

- **One page, many screens, `index.css`:** what a media query is, and why a phone on its side gets its own rule about height.
- **Fitting the room in the picture, `distanceToFit` in `RoomCanvas.tsx`:** how the app works out, for each corner of the room, how far back the camera must be.
- **Rooms as data, `readyRooms.ts`:** why a ready-made room is only a list of pieces and places, and how the app's own checks prove it has no overlaps.
- **Asking before replacing, `isReadyRoom`:** how the app knows whether there is work to lose.
- **A tour that watches you, `guide.ts` and `Guide.tsx`:** how comparing the furniture before and after shows whether a piece was added, moved or turned.
- **Saved apart from the room, `useGuide`:** why the tour has its own place in localStorage.

## Step 10: testing and bug fixes

Not covered yet. Topics to cover:

- **Unseen but still in charge, `Dialog.tsx`:** how a window opened inside a hidden part of the page could freeze a phone, and what a portal does about it.
- **A click is not a drag, `DRAG_START` in `Furniture.tsx`:** why the pointer has to travel 5 pixels before anything moves.
- **Not hiding a mistake, `PieceForm.tsx`:** why the form stops at a size that is out of range instead of using another one.
- **Labels made by hand, `Label` in `RoomCanvas.tsx`:** why one React root per label caused errors, and how a label follows the camera without one.
- **Under a loft bed, `spaceUnderBed` in `furnitureParts.ts`:** how the drawing and the overlap check share the same heights.
