# Isla Familia V1.1 — Mobile preview verification

This checklist is for the separate Cloudflare preview, not the public Worker.

## Automated gates
- GitHub Actions: `npm run build` runs asset checks, 37 game regressions, TypeScript, and Vite.
- Headless Android and iPhone landscape smoke checks: game boots; movement joystick is visible; jeepney map opens and closes; no uncaught JavaScript errors.
- Browser emulation does not prove real iPhone Safari or Android GPU performance.

## Manual device acceptance
1. Open the preview on a real Android phone and iPhone. Verify landscape prompt and manual-rotation fallback.
2. Confirm joystick remains on the **left** by default, garden actions on the right, and multitouch does not interrupt movement.
3. Verify first spawn faces **toward the town** through the welcome arch; garden HUD stays hidden until near a plot.
4. Walk/run, swipe camera, change avatars, and ensure collisions and animations behave correctly.
5. Open/close the minimap, discover stations, travel, and check the camera snaps to the arrival position.
6. Plant, water, and harvest in Family Garden; verify coins/seeds persist after reload.
7. Test graphics settings and sustained frame rate, especially on mid-range phones.
8. Test portrait fallback and compact-height landscape displays for clipping/overlap.
9. Verify preview is isolated from the public deployment before merging to main.

## Release rule
Do not merge or deploy production until preview testing passes and any issues are fixed.
