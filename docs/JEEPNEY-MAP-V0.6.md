# Isla Familia V0.6 — Jeepney Mini-map and Discovered Fast Travel

## The map
- Small circular island mini-map sits at the upper right, below the Settings gear.
- Tapping it opens a **compact card**, not full-screen.
- Stylized top-down map shows the ACTUAL built world: roads, plaza, village, homes, garden, marketplace, and Dubai-inspired quarter.
- Map marker follows the player's current 3D coordinates.
- All seven stops also have small 3D signboards on the island.
- Future map districts (mountains, waterfall, beach, forest, marina) are NOT shown as finished or fast-travel destinations yet.

## Unlocks and travel
- Walk near a station once to unlock fast travel to it.
- Residences is unlocked by default as the starting/home location.
- Existing Welcome Walk progress unlocks matching stations retroactively.
- Unlocked stations appear as rideable choices in a scrollable 2-column list.
- Tap an unlocked station. A dotted route appears and a little jeepney moves along the map for 2.2 seconds.
- Local avatar movement stops temporarily during the ride.
- At the end, the character is moved to a safe outdoor arrival spot near the actual station; camera snaps to follow.
- The compact card displays an arrival confirmation and "Continue exploring".
- Unlocked stations save to this browser's localStorage; there are no server accounts or rewards.

## Design decision
The larger concept world map is the VISUAL ROADMAP, not a promise that unbuilt features are already in-game.
Continue developing neighborhoods and adding corresponding station definitions as real playable areas are built.
The game remains mobile landscape-first, standalone and single-player. Multiplayer and SMFCC Connect remain postponed.

## Acceptance tests
- The mini-map appears as a circle and follows player movement.
- The card opens and closes without filling the phone screen.
- A locked destination cannot be traveled to until physically discovered.
- Unlocks survive browser refresh.
- Ride animates dashed line and jeepney, then lands at the selected existing destination.
- Joystick right/left setting, garden, character animation and exploration continue working.
- Confirm all behavior on Android and iPhone; tool-based build tests cannot replace phone gameplay.
