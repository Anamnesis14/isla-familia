# Isla Familia — externally sourced 3D assets

This development branch vendors **15 real GLB models** under `public/models/sourced/`; they are not generated with Babylon.js primitives or fetched from a remote CDN at gameplay time.

| Group | Local files | Original creator | Original asset pack and license |
| --- | --- | --- | --- |
| Village houses (6) | `kenney-home-{a,b,c,d,e,f}.glb` | Kenney | [City Kit Suburban](https://kenney.nl/assets/city-kit-suburban), CC0 1.0 |
| Trees, palm, bushes, flowers, grasses, rock (9) | `quaternius-*.glb` | Quaternius | [150+ LowPoly Nature Models / Ultimate Nature Pack](https://quaternius.itch.io/150-lowpoly-nature-models), CC0 1.0 |

Individual files were sourced from the public GitHub [Touhid-HZ/shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library), `assets/buildings/k-city-suburban-...` and `assets/nature/q-nature150-...`. Their GLB Git blob SHA was checked against each copied binary before committing. The creator's asset-pack license takes precedence over third-party repository metadata.

These resources are imported as **actual GLB meshes** in `src/scenery.ts` (six house styles) and `src/sourced-landscape.ts` (nine nature models). Their colors and proportions have not yet been approved through phone screenshot review. Other pre-existing assets remain from Kenney CC0. This is an asset integration milestone, not a claim of Petit Planet-level quality.
