# BetterFLY Multiplayer Toolkit
**Local release candidate 0.1.0-rc.1** · MIT source · Node.js / TypeScript · Unity + Godot

Make your first two-player turn-based game without creating a database, renting a server or learning an engine-specific network stack.

![Unity playing against Godot](docs/screenshots/Unity.png)

## Start here (Windows)
Requirements: Node.js 24, npm, Windows x64. The owner-local bundle contains both compiled games; you do not need either editor to try it.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run build
.\START_DEMO.cmd
```
In each of the two windows choose Connect, then Quick Match. Play X and O on the same board. The server validates every move. See [Quickstart](docs/QUICKSTART.md) for private invites and the reconnect walkthrough. For a source-only checkout build both native clients first.

## What is included
- Small self-hosted WebSocket server: rooms, matchmaking, invitations, guest sessions, reconnection, authoritative Tic-Tac-Toe, and bounded trusted relay.
- Native Unity C# and Godot 4 GDScript clients using the same versioned JSON protocol.
- Real cross-engine Tic-Tac-Toe, both directions, built and exercised on Windows.
- No database, cloud account, paid API, telemetry, in-app purchases or personal information required.

## For developers
[Protocol](docs/PROTOCOL.md) · [Unity](docs/UNITY.md) · [Godot](docs/GODOT.md) · [Architecture](docs/ARCHITECTURE.md) · [Security](SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Testing](docs/TESTING.md) · [Contributing](CONTRIBUTING.md)

This is a local RC, not a production-ready public server. Server core verified on Windows/Linux with Node 24/26; native players verified on Windows only; browser, mobile, deployment behind production TLS, persistence, accounts, voice/chat and realtime action networking are not supported or verified. Relay is not anti-cheat. No adoption or public release is claimed.

Source: [MIT](LICENSE). Dependencies and engine runtimes retain their own licenses; see [notices](THIRD_PARTY_NOTICES.md).
