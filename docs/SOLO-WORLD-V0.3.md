# Isla Familia — V0.3 Solo World Visual Pass

## Decision (2026-12-09)
Build the polished, enjoyable phone-only single-player world first. Multiplayer and
SMFCC Connect sign-in/integration are **postponed**, not deleted from the roadmap.

## Implemented
- Nine original peaked roofs over existing town buildings (Town Hall, Marketplace,
  Community Hall, and six Family Homes).
- Plaza fountain stone paving, glowing lamps, flower planters and warm lighting.
- Filipino-inspired festive street details: fiesta pennants, bougainvillea, benches.
- Dubai Creek-inspired reflecting pool, boulevard lighting, desert sandstone furniture.
- Gentle distant fog, horizon shapes, ACES-compatible Babylon tone mapping, improved sunlight.
- Welcome Walk activity: four free-order landmarks with beacons, progress and an
  Island Explorer completion message. Visited spots are saved in this device's
  browser storage, NOT to a player account.
- Multiplayer client disconnected from active game bundle and /api/world returns
  HTTP 503 for this solo preview. Existing Durable Object class/binding retained
  so later multiplayer development can resume without database migration changes.

## Verification checklist
- `npm run build` must succeed in Cloudflare Builds.
- `wrangler deploy` must publish the expected GitHub commit.
- Manual phone checks on Chrome and Safari: 3D loading, textures, roofs, moving,
  touching the four location markers, browser reload retains visited locations,
  joystick direction and inverted controls, FPS/temperature, landscape layout.
- The expanded scene is **not** yet a finalized art style, optimized full map or
  finished gameplay product.

## Roadmap order
1. World graphics and layout
2. Character models, animation and controls
3. Single-player farming, fishing, gathering, building and quests
4. Solo mobile performance and usability testing
5. Restore/improve multiplayer and conduct load testing
6. Game Master, event features and SMFCC Connect integration at a later stage
