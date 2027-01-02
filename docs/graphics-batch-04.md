# Graphics Batch 04 — advanced village environments

Stacked on tested Graphics Batch 03 (PR #68, commit 0a52caadde6d186f02f008f8ffbbddabf9406ab6), itself based on latest main bff6564 at audit. Keep this PR in draft, no independent production deployment or merge. Review/merge prerequisites with the systems agent.

## Scope
- Market: woven roof/awnings, capiz shop walls, court inlays, sculpted fountain streams.
- Forest: mossy stone, carved cottage doors, rippled lake with lily clusters away from stepping stones, sanctuary ground ornament.
- Festival: carved stage materials, woven drapery, original sun crest and pendant lanterns; path pavers share world-space UV and one separated height to reduce shimmer at crossings.
- Fighting: sandstone carvings, raked arena sand, tournament banners, shaded gallery.
- Farm: retain Batch 03 large wall finishes; grain on shared wood paints instead of extra trim variants; cut down orchard alpha-card overdraw from 176 to 92 cards for each full crown, with the original opaque crowns retained; freeze merged static transforms; rippled freshwater pond.
- Original procedural geometry/Canvas art created specifically for Isla Familia, no new third-party downloads. Existing licensed assets and attribution remain unchanged. Texture tiles 256x256, mipmapping, no new real-time lights/reflections/physics shapes. Changes are visual only; control, motion, character, backend, economy, campaign and persistence files untouched.

## Verification
Run existing full build and new focused tests; compare live rendered frames to PR #68 at identical mobile viewport, time of day, camera and positions. Capture frame-time samples, p95, mesh/vertex counts, draw calls where exposed and scene CPU time (not GPU timing). Run the existing touch interaction trails including forest canopy and lake, ride boarding/exit, market shop/dining, fighting dojo and ridge, Farm. Chromium SwiftShader is a software renderer; actual Android/iPhone 30 FPS requires separate device testing.

Assets created with original source in `src/destination-materials.ts`, `src/outer-islands.ts`, `src/village-scenes.ts`, and district lightmap marks in `src/island-surfaces.ts`. No imported game art or proprietary references. Integrated GameDev skills: game-visuals, create-game-assets, performance-optimization, physics-tuning, game-loop. No new external license terms.
