# Isla Familia V0.4 — Animated Character Pass

Remain single-player-first. Multiplayer and SMFCC Connect integration are deferred.

- Three selectable CC0 Kenney skeletal characters: Island Explorer, City Skater, City Skater (Female).
- Real idle, walk, and run animation groups with 220ms crossfade.
- Animate according to movement joystick and RUN button, preserving collision and camera behavior.
- Load only the selected 3D model; preserve procedural fallback if model cannot load.
- Save avatar preference in local browser storage without registration.
- Automated Node tests validate binary glTF, skeletal rigs, animation clips and mobile size cap.

Manual phone tests needed: avatar faces travel direction, full-body model is above terrain,
idle/walk/run transitions, switch avatars from gear Settings, reload saved selection,
welcome walk and all controls, stable FPS and mobile device heat.
