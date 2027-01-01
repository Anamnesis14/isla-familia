# GameDev skill integration for Isla Familia

Installed as project-scoped Codex Agent Skills, not libraries shipped to players. Upstream: [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), pinned at [`1963ef1e4562`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74). Ten selected skill folders are vendored under `.agents/skills/` with their referenced materials. The original [license](third-party/awesome-gamedev-agent-skills/LICENSE) and [notice](third-party/awesome-gamedev-agent-skills/NOTICE) accompany them. The [lock manifest](gamedev-skills.lock.json) records original blob IDs for review and updates.

The existing game is **Babylon.js + TypeScript + Vite + Cloudflare**. Use the cross-engine discipline guidance and adapt examples to the project's actual API. No runtime dependency or engine switch is needed. Do not run a blanket installer, upgrade frameworks or use engine-specific examples without checking compatibility.

| Skill | Isla Familia application and evidence |
| --- | --- |
| [Physics tuning](../.agents/skills/physics-tuning/SKILL.md) | Fixed-step motion where appropriate; grounded feet; collision masks and obstacle clearance. Test fast movement at different frame times, slopes, bridge edges and tight corners. |
| [Input systems](../.agents/skills/input-systems/SKILL.md) | Right-hand radial joystick walk/run thresholds, deadzones, hysteresis, touch cancel and release. Test both thumb zones, diagonal input, frame-rate variation and real touch. |
| [Game feel](../.agents/skills/game-feel/SKILL.md) | Weight transfer, stance, arm swing, hit/guard feedback and transitions. Prefer believable movement over excessive squash, shake or speed. |
| [Camera systems](../.agents/skills/camera-systems/SKILL.md) | Third-person orbit and follow, smooth turn/zoom, collision and safe teleport snapping. Verify routes, walls, doors, mounts and combat entry/exit. |
| [Game UI/UX](../.agents/skills/game-ui-ux/SKILL.md) | Landscape HUD, safe areas, no overlapping buttons, responsive sizes and clear priorities. Check 780×360, 844×390 and representative physical phones. |
| [Game visuals](../.agents/skills/game-visuals/SKILL.md) | Cohesive original cozy world art, grounded lighting, water, foliage, lighting readability and effects within mobile budgets. Compare real rendered game frames on the same camera path. |
| [Create game assets](../.agents/skills/create-game-assets/SKILL.md) | Original/legal models, materials, textures and animations, provenance and compatibility. Keep GLB/glTF efficient and verify inside Babylon.js. |
| [Game AI](../.agents/skills/game-ai/SKILL.md) | Server-authoritative solo enemies, pathing, telegraphs, companion behavior and safe zones. Test ownership, obstacle routing, recovery and reconnects without shared scoring. |
| [Performance optimization](../.agents/skills/performance-optimization/SKILL.md) | Profile first, then cull, pool, reduce allocations and draw calls, stream villages and choose texture budgets. Compare frame-time percentiles, traffic and memory; don't equate headless browser performance with a phone GPU. |
| [Game Loop](../.agents/skills/game-loop/SKILL.md) | Repeat inspect → reproduce → implement → playtest → compare → keep/fix until the agreed scope is verified. Use a bounded batch and known-good commits. No auto-publishing or indefinite background work. |

## Next approved batch: Mobile optimization and physics

1. Establish the baseline for the crowded mobile HUD and enemy/player obstacle collisions; record screenshots and repeatable input routes.
2. Apply **game-ui-ux + input-systems + physics-tuning** to fix actual overlap and movement/collision defects. Preserve the current joystick, proportions and equipment/animation behavior.
3. Apply **performance-optimization + game-visuals** after identifying measured bottlenecks. Preserve appearance while reducing unnecessary cost; verify real scenery and online field movement.
4. Run focused tests, the complete build, existing landscape browser regressions, 30-client isolated Worker tests where relevant, and the online field browser check. Real device QA remains distinct from simulated or software-rendered tests.
5. After verification and authorized production deployment, compare production build identifiers/assets and give the user only the established game URL for review.

## Use and maintenance

A new Codex session opened at the repo can discover project skills from `.agents/skills/`. In a connected ChatGPT session or partial source checkout, read this guide and the relevant vendored `SKILL.md` explicitly. No global agent installation is asserted.

Upstream reference scripts and examples are included for completeness; they are not invoked by the game or by CI. Optional helpers may be used only after review and only for their relevant isolated task; the original asset-report helper's Pillow requirement is not added to the game environment. Follow the project tests and existing workflow first. Upgrade the pinned skill revision only through a reviewed, intentional repository change with license and reference checks.
