# Isla Familia • What already exists?

[Master index](MASTER_PLAN.md) · 30 December 2026 · [Source d81bbec](https://github.com/Anamnesis14/isla-familia/tree/d81bbec)

**230 passed, 0 failed, 0 skipped** across the 27 files in the test:game script. [Individual results](docs/TEST-EVIDENCE.md). Node 24.24.0, pinned GitHub files and required fixtures retrieved individually, Babylon core version from package-lock. Ran `node --test tests/*` in the isolated game test subset. Includes static source assertions and logic tests. No completion percentage is inferred.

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

- [x] §§19,41 Reset **both** confirmations on either offer change. Fixed in `3be7acf`: server and client now clear both sides' confirmations on any offer change; regression tests added for both directions (stage03). Atomic settlement now wrapped in transactionSync in `6c2cb83`, hardened in `8802f9c` (reverts in-memory state and resets both confirmations on save failure).
- [ ] §§21,46 Starter state has [four seeds](src/garden-state.ts#L15) versus five requested. [Garden gameplay](src/garden-gameplay.ts) uses localStorage and device time. Verify one-time server grant, timestamps, concurrent harvest and save migration.
- [ ] §§13,49 [Configuration](wrangler.jsonc) sets 60 minutes versus the proposed 40. Verify phase lengths and scripted night access before changing balance.
- [ ] §§29,50 Review [profile patch handling](worker/index.js#L158-L175) for server ownership of progression and quests. Verify duplicate session rules, replay protection, backups and recovery.
- [ ] §§03–05,25–26 Existing opening and village guide do not establish the full Umbra campaign. Check all 40 objectives, catch-up, bilingual guidance and progressive book.
- [ ] §§06–17 Verify memory islands, full forest regions, playable rides, detailed creation and animation, level progression, elements, pet evolution, wildlife, loot, combat and equipment in play.
- [ ] §§18–22 Verify zero-coin recovery, all shop and trading modes, house relocation, fishing, crafting, cooking and complete transport options.
- [ ] §§23–24,27–30,35–53 No end-to-end evidence yet for LP ledger, trivia, events, official PvP, admin audit, leaderboard closeout or all integrity safeguards. Review each separately.
- [ ] §§31–34,54–57 Run full build including asset suite, live gameplay, Android/iPhone FPS and controls, 30 simultaneous players, interrupted actions and restore tests. No live deployment verified in this audit.

## Next handoff

Stage 1 browser checks done: walk, run, world/follow camera switch, and Home plots dialog verified with screenshots (65fc8a8). Walk/run cadence tuned: WALK_SPEED 2.4, RUN_SPEED 8.5, longer steps; measured walk 1.30 cycles/s, run 2.53 cycles/s (d81bbec, deployed da8b5e63). Church approaches and on-device motion/camera still need a real device. Trade confirmation reset fixed and deployed (3be7acf); atomic settlement made atomic and deployed (6c2cb83), hardened (8802f9c). Deployed version 84ac9310. For every update record date, source commit, section, evidence, limitations and next action. Recheck changed code before carrying ticks forward.
