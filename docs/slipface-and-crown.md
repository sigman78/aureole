# Slipface and Crown

Two proposed real-time particle studies for Aureole. Both explore the instant a broad metallic reflection breaks into individual glints. Slipface starts with a surface that gives way. Crown builds a surface from grains already in flight.

## 04 — Slipface

Look along a suspended dune of deep crimson sand at a grazing angle. A thin gold highlight follows its uneven crest into the distance. A few grains escape over the edge. Then a section of the ridge collapses, exposing a narrow seam of jade beneath the red.

The collapse spreads sideways along the crest while the grains fall vertically. At first the sand pours over the lip in a thick, folded sheet. As it accelerates, dark gaps open between streams. The last few flakes tumble through the gaps while the ridge slowly fills in above them.

**Interaction.** Sweep the pointer along the ridge to dislodge a patch. The collapse should keep spreading after the pointer moves away. Leave enough quiet sand on either side to see where the disturbance started.

**First prototype.** Give each patch of the crest a slow buildup and a short release, with neighboring patches releasing a little later. Carry each grain's position and velocity at the lip into a gravity-driven fall. Let the grain keep its layer color so the exposed seam can be followed through the cascade.

## 05 — Crown

Look across a hollow ring of rising sand from just above its rim. Crimson grains climb the inner wall, turn outward through a crest of champagne gold and rain down the outside. The near edge falls out of focus. Across the black opening, individual grains hang for a moment at the top of their arcs.

A surge travels around the ring, lifting one side high above the other. Occasionally a second surge meets it and throws a loose spray above the rim. The crown settles back into a low, continuous fall. From inside the ring, the same arcs form a cylindrical curtain of light.

**Interaction.** Move the pointer across the rim to launch two smaller waves in opposite directions. Orbit above the fountain to see where they meet, or move through the opening to look up at the falling grains.

**First prototype.** Vary launch speed with angle around the ring and the time each grain leaves it. Once airborne, let the grain finish its own arc. The surge travels around the circumference while individual grains move up, out and down. Keep the center clear even during the largest surge.

## Shared material study

Use the local screenshots in `ref/` to judge grain scale, color, depth and the balance of light and darkness. The ImageGen sketches are loose composition references only. Keep them out of the renderer and judge the result from live motion and captured WebGL frames.

Build on the [existing glitter and depth pipeline](../RENDERING.md). Give neighboring flakes a shared local orientation with a small, stable variation per grain. Follow the dune slope in Slipface and the curved sheet of trajectories in Crown. As the sheet breaks apart, let each flake tumble independently. The light and viewing angle should determine which grains flash.

Start with Slipface. Its packed ridge, moving sheet and free-falling grains are visible together, making it easier to tune all three states under one light.

### What to check in motion

- Pause and orbit. The highlight should sweep across the surface and pick out different grains.
- Resume at low speed. Follow a grain over the lip or through the apex. Its path and glint should change continuously.
- Turn bloom down. The weight of the sand, the gaps between falls and the hollow center should still read clearly.
