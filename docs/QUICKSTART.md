# Quickstart — first cross-engine match

Target: under 15 minutes for a developer with Node 24/26 and compatible engines installed. Editor download/import time varies. The prebuilt owner-local RC took 30.15 seconds to extract, install, build and run two automated native matches; independent human onboarding has not yet been measured.

## Source-first (Windows)

1. Download the source archive or clone the authorized public repository once available. Open a terminal in its root.
2. Run `npm ci --ignore-scripts`, then `npm run build`, then `npm start`. Leave this terminal open. Health check: http://127.0.0.1:9087/health.
3. In Unity 6000.5.4f1, open clients/unity and Assets/Scenes/ToolkitDemo.unity, then Play. In Godot 4.6.3, import clients/godot/project.godot and run Demo.tscn. Alternatively follow [Windows builds](BUILD_WINDOWS.md), stop the earlier server and run START_DEMO.cmd.
4. In each window enter a synthetic display name and the default endpoint: `ws://127.0.0.1:9087/ws`. Choose Connect, wait for the welcome, then Quick Match. First player is X.
5. Play X top-left, O middle-left, X top-middle, O center, X top-right. Both should show X wins. Select Rematch in both clients to reset.
6. Private invitation: Leave the current room in both clients; create a private room, copy invitation from the host, paste it into the other client and join. Treat the invitation as a password; avoid sharing tokens in screenshots.
7. Reconnection: disconnect one player and use Resume within 20 seconds. The match state should return while the server clock keeps running. After expiry, connect as a new guest.

## Troubleshooting

- Address already in use: stop the previous local server or set BFT_PORT to a free port, then use that URL in both clients. START_DEMO.cmd uses the default 9087 port.
- No opponent: both sessions must be authenticated and select the same game, clock and tag.
- Cannot build: verify compatible engine version, Windows build support, and Godot export template. See [Unity](UNITY.md) and [Godot](GODOT.md).
- Browser or mobile? Not verified in this alpha.
- No Unity account or editor? The public source alone cannot supply Unity editor licensing. Godot + server can still be exercised with the Godot editor and a second local client.

For automated proof run `npm test`, `npm run fuzz` and, with both Windows players built, `npm run qa:interop`.
