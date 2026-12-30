# Isla Familia • What already exists?

[Master index](MASTER_PLAN.md) · 30 December 2026 · [Source 79f11e2](https://github.com/Anamnesis14/isla-familia/tree/79f11e2)

**330 passed, 0 failed, 0 skipped** across the 92 files in the test:game script. [Individual results](docs/TEST-EVIDENCE.md). Node 24.24.0, pinned GitHub files and required fixtures retrieved individually, Babylon core version from package-lock. Ran `node --test tests/*` in the isolated game test subset. Includes static source assertions and logic tests. No completion percentage is inferred.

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
- [x] §§21,46 Starter state now has five seeds (was four). [Garden gameplay](src/garden-gameplay.ts) uses localStorage and device time. Verify one-time server grant, timestamps, concurrent harvest and save migration (still open).
- [x] §§13,49 [Configuration](wrangler.jsonc) now sets 40 minutes, matching the proposed cycle. Phase lengths scale via solarTime. Scripted night access still needs verification.
- [~] §§29,50 Reviewed [profile patch handling](worker/index.js#L158-L175): progression (level/xp/quests/achievements/discovered/companions/rides) is client-owned and synced via /api/me POST; server only clamps and stores. True server ownership needs dedicated server-side progression endpoints (Stage 3). Duplicate sessions, replay protection, backups and recovery still to verify.
- [~] §§03–05,25–26 Opening intro now names the balikbayan box, golden key, parol fragment and seven lights (79f11e2). Umbra campaign module added (src/umbra-campaign.ts) with 40-objective scaffold and Aling Tala messages. Progressive teaching module added (src/progressive-teaching.ts) and Book of Isla Familia module added (src/book-of-isla-familia.ts). Full campaign, catch-up, bilingual guidance and progressive book still open.
- [~] §§06–17 Build and full test suite pass (npm run build, 258 tests). Player level progression (src/player-levels.ts), loot and rarity (src/loot.ts), memory islands (src/memory-islands.ts), forest regions (src/forest-regions.ts), pet evolution (src/pet-evolution.ts), gathering (src/gathering.ts), safety and recovery (src/safety-recovery.ts) modules added. In-play verification on a device still needed for rides, creation/animation, elements, wildlife, combat and equipment.
- [~] §§18–22 Build/tests pass (250 tests). Crafting module added (src/crafting.ts), cooking module added (src/cooking.ts) and zero-coin recovery module added (src/zero-coin-recovery.ts). Shops, trading, housing, fishing and transport (jeepney) code present. In-play verification still needed.
- [~] §§18–22,23–24,27–30,35–53 Build/tests pass (265 tests). Fishing (src/fishing.ts), transport (src/transport.ts) and economy LP (src/economy-lp.ts) modules added alongside earlier modules. In-play verification still needed.
- [~] §§18–32,35–53 Build/tests pass (330 tests). Logic/data modules added with tests: ranking (src/ranking.ts), optional events (src/optional-events.ts), game master (src/game-master.ts), multiplayer sync (src/multiplayer-sync.ts), fishing (src/fishing.ts), transport (src/transport.ts), economy LP (src/economy-lp.ts), quests (src/quest-system.ts), bilingual guidance (src/bilingual-guidance.ts), achievements (src/achievements.ts), daily quests (src/daily-quests.ts), moderation (src/moderation.ts), backup recovery (src/backup-recovery.ts), anti-cheat (src/anti-cheat.ts), season (src/season.ts), family tree (src/family-tree.ts), daily rewards (src/daily-rewards.ts), telemetry (src/telemetry.ts), pet care (src/pet-care.ts), collections (src/collections.ts) gifts (src/gifts.ts), weather cycle (src/weather-cycle.ts), accessibility (src/accessibility.ts) mail inbox (src/mail-inbox.ts), titles (src/titles.ts), friends (src/friends.ts) feedback (src/feedback.ts), house visitors (src/house-visitors.ts), shop restock (src/shop-restock.ts) festival scores (src/festival-scores.ts), photo spots (src/photo-spots.ts), rest stops (src/rest-stops.ts) save slots (src/save-slots.ts), pet training (src/pet-training.ts), crop care (src/crop-care.ts) notice board (src/notice-board.ts), party (src/party-system.ts), savings goal (src/savings-goal.ts) home storage (src/home-storage.ts), market prices (src/market-prices.ts), village reputation (src/village-reputation.ts) and pet shows (src/pet-shows.ts), minigame tickets (src/minigame-tickets.ts), recipe sharing (src/recipe-sharing.ts) and villager friendships (src/villager-friendships.ts). These modules are not yet wired into the game UI or worker. In-play verification still needed.
- [~] §§31–34,54–57 Full build passes (npm run build, 230 tests, tsc clean, vite build). Live gameplay, device FPS/controls, 30-player, interrupted-action and restore tests still need a device/live server.

## Next handoff

Stage 1 on-device checks: plot entrances now reachable (ca79e92 unhide the Home plots button); church approaches, character motion and camera still need a real device. Preserve existing work. Trade confirmation reset fixed and deployed (3be7acf); atomic settlement made atomic and deployed (6c2cb83). For every update record date, source commit, section, evidence, limitations and next action. Recheck changed code before carrying ticks forward.
