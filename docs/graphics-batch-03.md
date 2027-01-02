# Graphics Batch 03 — Environment Quality and Exploration
Baseline: `bff656484f7c65ad44fe911d4c2ec92241609e08`. Graphics-only branch; do not independently merge/deploy.

## Scope and provenance
Original procedural brushwork (Canvas and low-poly vertex colors), no third-party model or texture downloads in this batch. Preserve existing licensed GLB assets, the billboard/sign text, collisions, planned house lots, gameplay routes, character animation, equipment, HUD and mobile controls.

- Bayanihan gardens: restrained meadow and soil textures, fuller avenue plantings, soft daylight lightmap contacts without redundant decal stacking.
- Farm: metrically tiled wood/limewash on existing barn/cottage, furrowed soil, reeds around the freshwater pond, orchard and building contact shadows.
- Fishing: tinted painted timber and palm roofing, coastal pandan, the existing dock and sea cottage geometry retained.
- Coast: wet-sand vertex gradient and broken surf ribbons derived from the rendered terrain/sea intersection. No change to terrain heights, physics, navigation or boat rules. One shared foam material and one small noninteractive mesh per target island.
- Performance: shared 256px mipmapped craft textures, one canvas shadow stamp per lightmap, batched fallback brush strokes, world-space footprint shading. No per-frame new draw loops or new network requests. Existing island streaming and material batching remain in place.

## Verification
The Environment Batch 03 comparison workflow builds the parent and candidate, renders identical village viewpoints and a dusk view in a 780×360 mobile Chromium context, captures actual frame PNGs and records three frame-rate samples per view, loaded/active meshes, textures, and render resolution. It checks real collision-capsule entry paths. Existing CI runs full tests and Farm/Bayanihan browser tests; a separate Fishing job verifies dock, lighthouse, boats and swimming. SwiftShader results are comparative only, and cannot establish a physical phone FPS target. Review artifacts before merging.

Technical reference: integrated Awesome GameDev Agent Skills `game-visuals`, `create-game-assets`, `performance-optimization`, `physics-tuning`, `game-loop`; existing Babylon.js implementation and documented assets retained.
