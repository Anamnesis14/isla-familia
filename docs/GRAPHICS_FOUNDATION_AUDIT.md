# Isla Familia — graphics foundation audit (2026-12-10)

## Finding
The branch already vendors six Kenney CC0 suburban homes, nine Quaternius CC0 nature models, and animated Kenney CC0 protagonists. See ASSET_PROVENANCE.md and THIRD_PARTY_ASSETS.md. The visual bottleneck is the mixture of box-built civic architecture, flat terrain/roads, simplistic materials, limited environmental composition, and a weak art-direction standard—not a missing game engine.

## Public GitHub candidates checked
- [BabylonJS/Babylon.js](https://github.com/BabylonJS/Babylon.js) — Apache-2.0. **Keep current engine**; Babylon.js already powers the project.
- [mrdoob/three.js](https://github.com/mrdoob/three.js) — MIT. Alternative engine; **do not migrate** merely for visuals.
- [playcanvas/engine](https://github.com/playcanvas/engine) — MIT. Alternative engine; **do not migrate**.
- [SkywolfGameStudios/CC0Tree](https://github.com/SkywolfGameStudios/CC0Tree) — GitHub reports CC0-1.0; possible supplemental tree models. **Inspect formats and appearance before import.**
- [KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) — four stylized characters. GitHub license reports NOASSERTION; **verify upstream creator license, animation rig, and conversion before any reuse**.
- [BarthPaleologue/ThirdPersonTemplate](https://github.com/BarthPaleologue/ThirdPersonTemplate) — Babylon.js third-person controller reference. **Review implementation/license before code reuse**; current project already has mobile controls.
- [KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) — reference models for glTF validation; not a coherent village art pack.

## Required visual acceptance gate
1. **One benchmark area first:** central plaza with fountain, 2–3 distinct hero buildings, street edges, foliage, props and readable sign.
2. Replace civic box geometry with cohesive authored GLB architecture; ensure asset-license evidence per file. Do not add unrelated placeholder cubes.
3. Establish shared PBR materials and texture atlas, warm lighting, ambient occlusion/contact shadows, consistent scale, terrain texture and non-rectilinear paths.
4. Keep landscape-only touch controls and smooth third-person camera; no intrusive recenter control.
5. Capture same-angle screenshots at 844×390 and 740×360 and compare against approved reference and prior build.
6. Validate GLB size, total initial download, frame timing on actual Android and iPhone, collisions, touch controls, and multiplayer invariants.
7. Do not merge to main until user approves screenshots **and** real-device performance.

## Licensing guardrail
Never extract Petit Planet proprietary assets. Do not treat a public GitHub repository as permission to reuse all its contents; verify per-asset licensing, attribution requirements and redistribution rights.

## Current status
Audit only. No new visual models imported by this document. Existing branch preview remains separate from production.
