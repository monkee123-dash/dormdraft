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
