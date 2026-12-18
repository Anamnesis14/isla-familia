# Isla Familia — compact chibi avatar provenance

- Original author: **Kay Lousberg (KayKit)**
- Asset: **KayKit Character Pack: Adventurers 1.0 — Rogue.glb**
- Source: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
- Exact source path: `addons/kaykit_character_pack_adventures/Characters/gltf/Rogue.glb`
- Source Git blob SHA: `c8827661105eef7b2bfbef3bc676d41a47625733`
- License: **Creative Commons Zero 1.0 Universal (CC0 1.0)**, see [official license](https://creativecommons.org/publicdomain/zero/1.0/).
- Original bundle license: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/blob/main/LICENSE.txt

## Adaptation for Isla Familia

The binary was optimized from about 3.6 MB to 368,648 bytes by retaining only the visible rigged body, embedded texture, skeleton and Idle / Walking_A / Running_A animation data. Unused equipment geometry and 70+ other animation clips were omitted, and the retained clips were renamed `idle`, `walk`, and `run`.

`assets/kaykit-rogue-chibi.glb.base64` is the committed, reproducible compressed-source form. `scripts/materialize-chibi.mjs` validates it and creates `public/models/isla-chibi.glb` at dev/build time. This model is *licensed source art*, not an original character sculpt. All other Isla Familia world elements and UI remain project-specific.

No proprietary Petit Planet or Amihan Online assets are used.
