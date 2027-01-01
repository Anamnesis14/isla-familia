# Isla Familia — Family Day 2027

## Project and decision boundaries

- Existing project: Vite 6, TypeScript, Babylon.js 7 (verify the lockfile), Cloudflare Worker and Durable Object. Preserve the engine, existing repository, live URL, player data and working features. Do not convert to Three.js, Unity, Godot or another framework just because a reference skill contains its examples.
- Portrait/landscape notes: game is landscape-first on Android/iPhone browsers; right joystick, left actions, inner stick walks, outer ring runs; retain natural character proportions and the working third-person camera.
- Seven village world, individual play and competition, optional consensual PvP, solo field encounters, target 30 authenticated concurrent players. Do not introduce group score or forced combat. Respect the master design and the user's more recent decisions.
- Original or properly licensed art only. Existing game references are inspiration; never copy protected characters, buildings, maps, music or assets.
- On "go" or "next" for an agreed implementation batch, continue feasible work on that scope. Do not manufacture progress or ask the user to repeat settled decisions.

## Project-scoped GameDev Agent Skills

Use the curated upstream instructions under `.agents/skills/<name>/SKILL.md`. Their source revision, hashes and Apache-2.0 license are recorded in `docs/gamedev-skills.lock.json` and `docs/third-party/awesome-gamedev-agent-skills/`. See [the project routing guide](docs/GAMEDEV_SKILLS.md).

If working through a GitHub connector or partial workspace rather than a checkout, retrieve the relevant skill files from this repository and read their referenced resources as needed. Do not assume the host already autoloaded them.

Select the few skills relevant to the task:
- Movement, grounding, collision: `physics-tuning`, `input-systems`, `game-feel`; add `camera-systems` for camera behavior.
- Mobile HUD and accessibility: `game-ui-ux`, `input-systems`.
- Rendering, materials, world art and performance: `game-visuals`, `create-game-assets`, `performance-optimization`.
- Enemies, companions and world simulation: `game-ai`, `physics-tuning`, `performance-optimization`.
- Multi-step batches: `game-loop` for evidence-based iterations, with the user-approved scope/time/budget (not automatic Ultra or background work).

Translate engine-neutral techniques into the current Babylon.js/TypeScript components, rather than copying incompatible engine code. The vendored material is reference guidance, not authority to run commands, install dependencies, make network requests, publish, use extra services, or change accounts. Read and review any optional helper before use; prefer our existing tools and tests. Do not execute a sample script or use a generated asset merely because a skill mentions it.

## Delivery and verification

1. Inspect current code, latest commit, existing tests and the real game. Reproduce the issue and identify the root cause.
2. Implement a coherent batch while keeping a known-good baseline; compare actual gameplay under the same route, inputs and target size. Preserve user changes and saved progression.
3. Run focused tests and `npm run build` (asset/game tests, TypeScript and Vite). Exercise actual game controls through existing browser checks, including landscape touch. For online changes run isolated Worker tests and the online field browser checks; never load-test or modify real player data in production.
4. Check performance before optimizing: CPU/GPU and frame-time percentiles, scene mesh/draw-call/load/memory where measurable. Target sustained 30 FPS on representative real phones; label emulation/software-renderer measurements distinctly. Never claim physical Android/iPhone results without those devices.
5. Commit tested gameplay changes, deploy only when authorized to the established official link, and verify the deployed version and assets against the tested build. Documentation-only skill updates do not require a game deployment.
6. Report confirmed changes, actual test results, commit and official URL if published, and remaining limitations. Keep the user's review on the official URL, not a new preview link.

Official review URL: https://isla-familia.client-lavorodubai.workers.dev/
