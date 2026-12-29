# Isla Familia — KayKit class motion rigs provenance

- Original author: **Kay Lousberg (KayKit)**
- Pack: **KayKit Character Pack: Adventurers 1.0**
- Source: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
- License: **Creative Commons Zero 1.0 Universal (CC0 1.0)**, see https://creativecommons.org/publicdomain/zero/1.0/
- Pack license: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/blob/main/LICENSE.txt

## Source files and outputs

| Source under `addons/kaykit_character_pack_adventures/Characters/gltf/` | Git blob SHA | Output in `public/models/` | Used by class |
| --- | --- | --- | --- |
| `Knight.glb` (3,659,532 bytes) | `717b56ca2b5ff5392679774725201ba03a3eefab` | `kaykit-knight.glb` (259,708 bytes) | Swordsman / Swordswoman |
| `Mage.glb` (3,589,240 bytes) | `c89f19f6e707f6e07e4632a08876bd6d0172b082` | `kaykit-mage.glb` (259,708 bytes) | Wizard |
| `Barbarian.glb` (3,613,268 bytes) | `66d312ab6dc02b35fb648e7585bfdddb4e02eeef` | `kaykit-barbarian.glb` (259,708 bytes) | Brawler |
| `Rogue_Hooded.glb` (3,597,652 bytes) | `5d2b1403240d5f9ffff12e02c007572038eca2a8` | `kaykit-rogue.glb` (259,748 bytes) | Ninja / Archer |

## Adaptation for Isla Familia

`scripts/optimize-kaykit-rigs.mjs` rebuilds each output from the original GLB.
It keeps only the skeleton nodes that move the Isla Familia hero (`root`, `hips`,
`spine`, `chest`, `head`, arms, hands, legs and feet), plus rotation channels for
these clips: `Idle`, `Walking_A`, `Running_A`, `Cheer`, `2H_Melee_Attack_Chop`,
`Unarmed_Melee_Attack_Punch_A`, `Spellcast_Raise`, `Blocking`, `PickUp`,
`Interact`, `Sit_Chair_Idle` and `1H_Ranged_Shoot`.
The clips are renamed `idle`, `walk`, `run`, `emote-yes`, `attack`, `punch`,
`spell`, `guard`, `pick-up`, `interact-right`, `sit` and `shoot`.
Meshes, skins, textures, materials, unused bones and unused clips are removed.
No visible KayKit character mesh is used on the player hero; the rig only drives
the project's procedural hero limbs and action clips. The explorer, prince and
king classes keep the Kenney skater rig.

The output files are committed in `public/models/`. To rebuild them, download the
pack and run:

```
node scripts/optimize-kaykit-rigs.mjs <path-to-Characters/gltf>
```

The legacy chibi remote figure still uses the KayKit Rogue, documented in
[KAYKIT-CHIBI-SOURCE.md](KAYKIT-CHIBI-SOURCE.md).
