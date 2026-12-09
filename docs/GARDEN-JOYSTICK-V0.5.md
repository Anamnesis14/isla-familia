# Isla Familia V0.5 — Family Garden and Two-Zone Joystick

## User-confirmed control design
- The former separate RUN button has been removed.
- A single joystick controls walking and running.
- Move the stick within the inner ring to walk; push into the outer ring to run.
- The right side is the default.
- Settings → Movement Joystick → Joystick side lets the player switch to left.
- The invert-left/right and invert-forward/back joystick options remain available.
- The camera control is unaffected. Keyboard WASD and Shift remain for development.

## Solo gameplay: Bayanihan Garden
- Four planter beds at the Filipino village, away from existing home and road colliders.
- Approach a plot to reveal an on-screen action button, opposite the joystick.
- Plant seeds → water → 15-second growth → harvest vegetables.
- Four free starter seeds. Each harvest gives one crop, two seeds and five local coins.
- First harvest has a one-time 10-coin bonus, recorded with the garden state.
- The vegetables, coins, plots and growth timestamps save in the same phone's localStorage.
- A browser refresh continues crop growth from the saved timestamp.
- No real-money economy or server-side rewards.

## Verification
- Automated node tests check ring thresholds, reversed input independence,
  crop action ordering, duplicate harvesting prevention, saves and rewards.
- Build on Cloudflare must pass tests and TypeScript/Vite before deploying.
- On-phone testing is still required: joystick on right by default, left option,
  outer-zone run behavior, camera movement, garden action button interaction,
  harvesting, persistence and performance.

## Unchanged decisions
- Single-player first, phone-only landscape.
- Multiplayer and SMFCC Connect registration/integration are postponed.
- Continue building the enjoyable, beautiful game before adding network systems.
