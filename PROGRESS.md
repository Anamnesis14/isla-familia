# Isla Familia • What already exists?

[Master index](MASTER_PLAN.md) · 30 December 2026 · [Source c2f58c0](https://github.com/Anamnesis14/isla-familia/tree/c2f58c0047cc4b89e9c9e4fbf8eb4a5dbfc31ec0)

**223 passed, 0 failed, 0 skipped** across the 27 files in the test:game script. [Individual results](docs/TEST-EVIDENCE.md). Node 24.24.0, pinned GitHub files and required fixtures retrieved individually, Babylon core version from package-lock. Ran `node --test tests/*` in the isolated game test subset. Includes static source assertions and logic tests. No completion percentage is inferred.

## Latest cross-branch audit • 30 December 2026

- **Production source branch `main`:** `6c2cb83fab` includes five newer commits since the original documented audit `c2f58c0`: stride/arm movement tuning (`b097d55`, `f32f335`), HUD adjustments (`6b40035`), two-sided trade reconfirmation (`3be7acf`) and atomic trade saves (`6c2cb83`). [Latest main CI](https://github.com/Anamnesis14/isla-familia/actions/runs/52755653030) passed **226/226 gameplay tests**, **10/10 asset tests**, adaptive-quality simulation, TypeScript and Vite build. This main push did **not** run the PR-only browser walkthrough.
- **Part 1 development branch `fix/houses-face-fountain`:** `800b2be` has tested inward-facing home doors, Plot 01 access dogleg, and house collisions. [Draft PR #51](https://github.com/Anamnesis14/isla-familia/pull/51) is still **open/unmerged**, and the branch is **5 commits behind main**. [Its CI](https://github.com/Anamnesis14/isla-familia/actions/runs/52689847259) passed. Do not equate branch previews with the official game.
- **Cloudflare official Worker:** latest production deployment was reported at **2026-12-30 13:05:18 UTC**, version `047f0b5f-aed5-4ec5-8d98-8b4cc15a5437` (100% traffic). The Cloudflare version response does not itself identify a Git commit; matching that deployment to exact gameplay source and on-device acceptance requires separate verification.
- **Scope caution:** main and development checks were run on different commits. Rebase/merge the five latest main changes into Part 1 and re-run CI + browser checks before any production release. Assets and partial implementations do **not** imply finished gameplay for the full 57-section plan.

## Confirmed in source or automated checks

Ticks below cover only the stated scope. Full feature acceptance remains in the linked design checklists.

- [x] §§04,07 Opening flow with character selection, name and arrival. [Opening tests](tests/opening.test.mjs)
- [x] §06 Central Bayanihan and six outer islands, radial bridges and Farm–Fishing connection. [Archipelago](tests/archipelago.test.mjs)
- [x] §§06,20 Thirty lots facing the fountain, church and bridge clearance, rear and side paths, prayer interaction. [Layout](tests/cozy.test.mjs) · [Headland](tests/basilica-headland.test.mjs) · [Church](tests/structural-collisions.test.mjs)
- [x] §06 Twenty shop thresholds, dock access, Festival attraction bounds, three roaming vendors and church staff. [World](tests/world-expansion.test.mjs) · [NPCs](tests/roaming-villagers.test.mjs)
- [x] §§08,32 Movement logic, right-hand default, walk/run hysteresis, camera easing and teleport snap. [Joystick](src/joystick-math.ts) · [Camera](tests/camera.test.mjs)
- [x] §§12,43 Ten existing Amikin, active pet swap, battle XP and levels, following and travel recovery. [Pets](tests/pets.test.mjs)
- [x] §§18–20,47 Coin purchases, inventory checks, ten house designs, lot rules, placement, furniture, home permissions, trade exchange calculations and history code. [Catalog](worker/catalog.js) · [System tests](tests/stage03.test.mjs)
- [x] §§21,46 Four plots, seed consumption, watering, timed growth, single harvest and save validation in the client prototype. [Garden](tests/garden.test.mjs)
- [x] §§22,45 Seven stations, Home default, discovery, locked travel checks, nearest stop, map and animated journey logic. [Travel](tests/jeepney.test.mjs)
- [x] §§22,51 Boat launch, exclusive berth, session expiry and 30-boat capacity in logic tests. [Harbor](worker/harbor.js)
- [x] §§29,36 Registration, login, guest, session and persistence handlers plus a 30-connection limit exist. [Worker](worker/index.js) · [Client](src/multiplayer.ts)
- [x] §31 Distant scenery culling, geometry batching, on-approach loading and model checks. [Mobile tests](tests/mobile-scenery-optimization.test.mjs)

## Confirmed differences and remaining work

- [x] §§19,41 **Fixed on `main` (2026-12-30), not yet merged into this Part 1 branch:** [offer handler](https://github.com/Anamnesis14/isla-familia/blob/6c2cb83fabf4b835e855fdb9c9fdd886bfd0479d/worker/index.js#L742-L749) now resets both confirmations when either offer changes. Trade persistence uses `transactionSync` for both players and trade history (main commit `6c2cb83`). [Source-level regression assertions](https://github.com/Anamnesis14/isla-familia/blob/6c2cb83fabf4b835e855fdb9c9fdd886bfd0479d/tests/stage03.test.mjs) pass; live interruption/reconnect and 30-player trade-load tests remain unverified.
- [ ] §§21,46 Starter state has [four seeds](src/garden-state.ts#L15) versus five requested. [Garden gameplay](src/garden-gameplay.ts) uses localStorage and device time. Verify one-time server grant, timestamps, concurrent harvest and save migration.
- [ ] §§13,49 [Configuration](wrangler.jsonc) sets 60 minutes versus the proposed 40. Verify phase lengths and scripted night access before changing balance.
- [ ] §§29,50 Review [profile patch handling](worker/index.js#L158-L175) for server ownership of progression and quests. Verify duplicate session rules, replay protection, backups and recovery.
- [ ] §§03–05,25–26 Existing opening and village guide do not establish the full Umbra campaign. Check all 40 objectives, catch-up, bilingual guidance and progressive book.
- [ ] §§06–17 Verify memory islands, full forest regions, playable rides, detailed creation and animation, level progression, elements, pet evolution, wildlife, loot, combat and equipment in play.
- [ ] §§18–22 Verify zero-coin recovery, all shop and trading modes, house relocation, fishing, crafting, cooking and complete transport options.
- [ ] §§23–24,27–30,35–53 No end-to-end evidence yet for LP ledger, trivia, events, official PvP, admin audit, leaderboard closeout or all integrity safeguards. Review each separately.
- [ ] §§31–34,54–57 Run full build including asset suite, live gameplay, Android/iPhone FPS and controls, 30 simultaneous players, interrupted actions and restore tests. No live deployment verified in this audit.

## Part 1 • House fronts, walkable entrances and exterior collision (2026-12-30)

- [x] Default facades and entrance doors face the Bayanihan fountain on all 30 lots. Model local +Z now uses the computed inward-facing angle, preserving saved manual rotation, lot positions, design choice and placement offsets. [Housing](src/housing.ts) · [Plot helpers](src/bayanihan-landscape-layout.ts)
- [x] All 30 default door directions and parcel separations verified by deterministic regression tests. [Tests](tests/bayanihan-clearance-and-culling.test.mjs)
- [x] Plot 01 retains its jeepney-safe side entrance. A two-segment paved dogleg now walks around the house corner, avoiding both solid building walls and jeepney parking; no lots moved or occupied. [Walkway art](src/bayanihan-residences.ts) · [Route](src/bayanihan-landscape-layout.ts)
- [x] Placed homes receive one inexpensive, non-rendered Babylon collision proxy per house, following saved house rotation and placement. Reserved empty lots stay buildable and collision-free. Home interior entry still uses the authorized Enter action. [Housing](src/housing.ts)
- [x] Real mobile-landscape Chromium browser QA with mocked local-only housing API: door and step meshes faced correctly on plots 01, 09, 18, 27 and rotated plot 30; approaches reached the doorway on plots 01, 09, 18 and 27; exterior walls physically stopped the avatar on plots 09 and 30. All checks passed in [run 52688800055](https://github.com/Anamnesis14/isla-familia/actions/runs/52688800055). [Browser test](scripts/verify-bayanihan-houses.mjs) · [Screenshot artifact](https://github.com/Anamnesis14/isla-familia/actions/runs/52688800055/artifacts/18215970392)
- [x] CI on code commit `b4522a5`: 225/225 gameplay tests, 10/10 asset tests, quality simulation, asset audit, TypeScript and Vite build passed. Existing Farm/Bayanihan full browser walkthrough and church interactions passed too.
- [ ] Review archived exterior image by eye and verify on actual Android and iPhone devices, including responsiveness, performance and subjective appearance. Software Chromium FPS is not a phone measurement.
- [ ] Official production unchanged. Require explicit approval, merge and production validation before claiming this feature live.

## Next handoff

Start with Stage 1 on-device checks of the church approaches, plot entrances, character motion and camera. Preserve existing work. Track the trade issue before enabling competitive use. For every update record date, source commit, section, evidence, limitations and next action. Recheck changed code before carrying ticks forward.
