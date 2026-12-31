# Quickstart: your first match

Target: less than 15 minutes on a Windows machine with Node 24 and the prebuilt owner-local demo. A fresh editor installation is outside that target.

1. Extract the bundle. Open PowerShell in its root.
2. Run `npm.cmd ci --ignore-scripts`, then `npm.cmd run build`.
3. Double-click START_DEMO.cmd (or `npm.cmd run demo`). Its server binds loopback and launches both players. Leave the launcher open.
4. In Unity, Connect, then Quick Match. In Godot, Connect, then Quick Match. The first client is X.
5. Play X top-left, O middle-left, X top-middle, O center, X top-right. Both should show X wins. Choose Rematch on both to start again.
6. In an empty lobby, create a private room, copy the invitation, paste it into the other client and join. Treat the invitation as a password. Use Leave before starting a new room.
7. For reconnection use the connection controls and Resume within 20 seconds; clocks continue on the server. If the grace period expires, start a new guest session.

Default URL: ws://127.0.0.1:9087/ws. If the launcher reports an address already in use, close its previous instance or start a separate local server with BFT_PORT and enter that port in both clients. Close both players to stop its server.

No editor? Use the prebuilt local Windows bundle. Source-only checkout: [Unity](UNITY.md), [Godot](GODOT.md). Automated verification: npm run qa:interop (two real native matches, no simulated client).
