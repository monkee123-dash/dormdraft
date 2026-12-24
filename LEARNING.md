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
