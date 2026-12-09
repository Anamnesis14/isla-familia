# Isla Familia — Unified Visual & Mobile Upgrade

Reference: user-provided Petit Planet gameplay recording (visual inspiration only, no copied assets).

## Target
Original Filipino-inspired cozy 3D island for Android/iPhone mobile browsers. Preserve existing garden, jeepney, multiplayer, settings and world navigation features.

## Acceptance criteria
1. **Visual environment:** hand-painted grass, readable paving, detailed roofs, warm lighting, colorful vegetation, improved fountain and varied set dressing; maintain mobile frame-rate and avoid overlapping colliders.
2. **Characters:** expressive chibi proportions, face and clothing choices, idle/walk/run animation crossfades, consistent player collider, graceful model-loading fallback.
3. **Camera:** stable smooth third-person follow, right-side swipe orbit, no accidental camera input on joystick, adjustable sensitivity and zoom, avoid clipping through structures.
4. **Controls:** movement joystick lower-left; contextual Talk/Interact/Use on right; generous touch targets; multitouch support; movement relative to camera.
5. **Orientation:** attempt landscape lock on start/fullscreen where browser permits; clear manual rotation fallback. Support portrait via responsive UI, without falsely promising automatic physical device rotation.
6. **NPC introduction:** Town Hall welcome conversation, Continue/Skip, interaction radius, beginner quest, no dialogue blocking movement after dismissal.
7. **Mobile quality:** adjustable resolution, conservative draw calls and shadows, shared materials, asset compression, performance checks on Android and iPhone.
8. **Safety:** do not regress gardening, jeepney travel, multiplayer or persistent identity. No Petit Planet assets or copied artwork.

## Implementation sequence in one release
- Art and lighting pass
- Avatar improvements
- Camera and input integration
- Orientation and responsive UI
- Dialogue and onboarding
- Regression tests and real-device checks
- Merge to main only after build/test; verify Cloudflare live deployment

## Validation
Run `npm run build` (includes assets, game tests, TypeScript and Vite). Test joystick and camera simultaneously, avatar changes, garden and jeepney flows, both mobile orientations, and check Cloudflare deployment logs and live URL. Document any features not implemented rather than marking them complete.
