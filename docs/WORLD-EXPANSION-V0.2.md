# Isla Familia • World expansion V0.2

This development branch extends the existing solo world after PR #27. Production still requires owner approval.

## Exploring on a phone

Turn the phone sideways. Drag the right joystick gently to walk and farther to run. Swipe the scenery to rotate the camera. Watch the action on the left as you approach a place or character. Walk to each village to unlock its station on the map.

| Village | Things to try |
| --- | --- |
| Bayanihan | Follow the depot path to the fountain. Walk through either side of the church and around the rear promenade. Visit Aling Nena at the store. |
| Farm | Meet Lolo Ambo, approach a chicken and tap Feed. Follow the five planting groups past the paddies and walk into the water beside the windmill. |
| Fishing | Go to the end of either pier, tap Summon and then Board. Steer with the joystick. Dock near a pier or use Return at sea. Swim northeast of the piers to dive, inspect the wreck and surface. Climb the spiral stairs outside the lighthouse. |
| Market | Approach a shop front, tap Enter and speak to the shopkeeper. Exit to the same doorway. Take the stairs above the palengke for rooftop dining. |
| Enchanted Forest | Look for the stairway west of the lake. Cross the five treehouses, explore the crystal cave and swim beside the stepping stones. |
| Festival | Walk to each ticket arch and tap Ride. Steer the bumper car with the joystick. Exit takes you to the ticket arch. Play the can toss at the perya and visit the photo frame after dark. |
| Fighting | Visit the dojo, strike a practice target and try the elevated balance trail or ridge path. |

## Behavior and limits

- The server clock uses the same phase across the world. `ISLAND_DAY_MINUTES` defaults to 60. The church bell at 5:45 pm and Mass at 6 pm still use Dubai civil time. Changing their time basis requires an explicit decision.
- The harbor tracks two exclusive berths and at most 30 active session boats. An inactive lease expires after 90 seconds. This is separate from player registration, shared movement and permanent boat ownership. Localhost uses a solo harbor so Vite works without a Worker.
- The 30 farm plots have stable addresses and four beds each. Assignments, crop rules, timers, rewards, seafood sales, authoritative trading and collectible rewards are deferred. The existing starter garden and shop prototype remain separate.
- The six outer guides can be pinned to their entrance through `expedition.pinGuide(id, true)` and released with `false`. A live quest system still needs to call that hook. Aling Nena retains her existing Bayanihan interaction.
- The playable rides and practice activities are solo. The event stadium, group challenges, rankings and Game Master controls still need event logic.

## Reproducing the checks

Use Node 22.18+ or 24. Run `npm ci` and `npm run build`. The prebuild script materializes the bundled avatar. Use `npm run preview -- --host 127.0.0.1` for the local preview. With Playwright and its browsers installed separately, run the following in a second terminal.

```sh
node scripts/verify-mobile-world.mjs
npm run test:expansion
ENGINE=webkit npm run test:expansion
```

The expansion script runs the built game in touch-enabled landscape viewports. It uses a local-only starting position, simulated route movement and real button taps. `VILLAGES=farm,forest` narrows the run. Images go under `artifacts/`. Frame and JavaScript heap samples are short diagnostics. A physical Android and iPhone test is still required to establish sustained frame rate, memory pressure, heat and touch behavior.

## Consolidation and release control (2026-12-21)

**Official review URL:** https://isla-familia.client-lavorodubai.workers.dev/

- The owner has always reviewed this **production URL**; a branch preview is not an updated official game.
- Base: production main commit `921a3d6` (Git tree `82ff10e`).
- This branch integrates the world-expansion features already developed on `dev/world-expansion-v0.2`.
- Preserve production's **skater character as the default**. The chibi remains optional in the character selector.
- The Farm must show **30 individually numbered, raised parcels**, 4 beds each, and roaming chickens, ducks, goats, rabbits and carabao. Both runtime visibility and on-device appearance are release checks.
- Older experimental branches (KayKit asset integration, multiplayer foundation and graphics polish) are archived reference work, **not** automatic merges. Compare any unique licensed assets or working features against the consolidated branch and test before porting.
- Run `npm run build`, `npm run test:expansion`, visual/mobile performance checks, then compare the official review URL to the verified release candidate.
- **Do not merge into main or deploy production without explicit owner approval.** Keep this development branch as the only active integration candidate; other preview URLs are historical references.
