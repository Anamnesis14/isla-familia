# Isla Familia — Phase 2 Guest Multiplayer Preview

This update creates a real-time WebSocket room using Cloudflare Durable Objects.

Current abilities:
- Up to 30 simultaneously connected browser sessions in a single shared island.
- Guest names created locally on each device, with temporary server session IDs.
- Movement, joining, and leaving update the other players' avatars.
- Smooth interpolation on the client and basic message throttling.
- Hibernatable WebSockets to reduce idle duration charges.
- Automatic reconnection when a phone returns to the active browser tab.

IMPORTANT: This is a guest-only development preview. The public URL does NOT provide
group-only authorization, secure account registration, player ownership, or persisted
progress. Do not treat guest identities as verified members.

Manual acceptance tests:
1. Open the live game on two different phones in landscape.
2. Walk around the fountain; verify players appear and track movement.
3. Verify reversing movement and camera controls still works.
4. Background one phone; verify the other sees it leave.
5. Return to the game; verify reconnection.
6. Later, load-test up to 30 participants before any production claim.

Planned next development:
- Secure membership / private family access.
- Durable player identities and saved profiles.
- 30-player load testing; efficient area-based movement fanout.
- Disconnect, reconnect, and anti-cheat hardening.

Cloudflare docs:
https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/
https://developers.cloudflare.com/workers/static-assets/binding/

Existing game world, model assets and landscape phone controls remain intact.
