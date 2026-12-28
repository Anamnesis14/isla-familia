# Isla Familia — third-party 3D assets

The original Kenney GLB models in `public/models/` come from
[Kenney](https://kenney.nl), redistributed in the
[Tiny Game Engine model library](https://github.com/Hidencod/tge-assets).

The asset repository's LICENSE specifies that the source models and converted GLB files
are Creative Commons Zero 1.0 (CC0): https://creativecommons.org/publicdomain/zero/1.0/

Attribution is appreciated but not legally required. Models are not related to or extracted
from HoYoverse or Petit Planet.

Included: mini-characters, tree/palm models, commercial skyscraper models,
suburban house and market stall. Custom Philippine village architecture,
jeepney-inspired decoration and Dubai Creek Quarter geometry are new project code.

Babylon.js core and loaders are Apache-2.0-licensed third-party dependencies.

The three animated playable characters are also Kenney CC0 models, from:
- `packs/animated-characters-protagonists/adventurer.glb` (Island Explorer)
- `packs/animated-characters-protagonists/skater-masculine.glb` (City Skater)
- `packs/animated-characters-protagonists/skater-feminine.glb` (City Skater Female)
All contain their own skeletal idle, walk and run animations.

## World expansion V0.2

- The default avatar is the previously bundled KayKit Rogue. See [model source and license](assets/KAYKIT-CHIBI-SOURCE.md).
- `Bull.glb`, `Deer.glb` and `Horse_White.glb` come from [Quaternius, Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [GLB mirror](https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb/animals_pack) also publishes [license information](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md).
- These three files retain the Idle, Eating and Walk clips. The common armature root was corrected, animation keys resampled and unused data removed. The game adds the coat treatments and unicorn horn. The carabao uses a stylized bull rig.
- New paths, district scenery, ride components, small animals and guide models use original generated geometry. The visual reference supplied for the project is not bundled.

## Market Village townhouses
[KayKit City Builder Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) by Kay Lousberg, CC0. Bundled building_A through building_H, glTF and binary buffers, with shared citybits_texture.png in public/models/kaykit-city.

## Bayanihan gardens
Original Isla Familia gumamela shrub, generated with Blender 4.3.2 using scripts/gumamela.py. No third-party textures or meshes. One shared vertex-colored mesh, 810 triangles per plant.

## Isla Familia hero garments and guardians
The male and female Explorers use the Kenney skater animation rigs listed above. Isla Familia builds the visible face, hair, limbs, footwear and clothing in Babylon.js. The face and Explorer tunic textures are drawn locally from the selected appearance. The two base illustrations supplied by the project owner served as design references.

The 1024 × 1024 texture atlas `public/models/isla-weave.webp` uses costume panels sampled from the seven character pairs provided by the project owner. Its four-column rows contain male and female variants in Wizard, Archer, Sword, Ninja, Prince, King, Brawler order, followed by blue and crimson cloak panels. These illustrations are project assets and are excluded from the CC0 asset descriptions above.

The game builds the meshes, trim and creatures locally using the existing [Babylon.js](https://github.com/BabylonJS/Babylon.js/tree/7.54.3) runtime ([Apache 2.0](https://github.com/BabylonJS/Babylon.js/blob/7.54.3/license.md)). No third-party pet packs or character likenesses are included in this update.
