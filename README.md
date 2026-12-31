![BetterFLY Multiplayer Toolkit — One server. Two engines.](docs/media/banner.png)

# BetterFLY Multiplayer Toolkit

**A small, self-hosted multiplayer starting point for turn-based indie games.**

Use the same JSON WebSocket protocol from a native Unity C# client and a native Godot GDScript client. No database or paid multiplayer service is required for the local demo.

**MIT source**  |  **v0.1.0-alpha candidate**  |  **JSON WebSocket v1**

> Experimental source-first alpha. The independent developer onboarding test has not yet been confirmed. Voluntary feedback is welcome in [Issue #1](https://github.com/channelbetterfly-wq/betterfly-multiplayer-toolkit/issues/1). This is not a production-ready multiplayer service.

## 1. Start the server

Requirements: Node.js 24 or 26 and npm. Windows and Linux server core are tested; the reference native players are verified on Windows.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Connect to `ws://127.0.0.1:9087/ws`. The process binds only to localhost by default.

## 2. Play across engines

Open [Unity](docs/UNITY.md) and [Godot](docs/GODOT.md) demos, then Connect → Quick Match in each. The server validates moves, clocks and the winner.

![Real cross-engine Tic-Tac-Toe match](docs/media/cross-engine.gif)

*Real native Windows builds, automated demo using the same server. GIF is an edited sequence of actual player captures; no simulated interface.*

Source-only distribution: build the two Windows players using [Build from source](docs/BUILD_WINDOWS.md). [Quickstart](docs/QUICKSTART.md) includes private invitations and recovery. Have both engines installed already? Aim for your first match within 15 minutes; independent onboarding validation is still pending.

## What you get

| Toolkit | Alpha scope |
|---|---|
| Server | Rooms, compatible matchmaking, private invitations, short-lived guest reconnection |
| Game | Server-authoritative Tic-Tac-Toe, bounded relay events, clocks, resign and mutual rematch |
| Native SDKs | Unity C# and Godot 4 GDScript, versioned JSON protocol |
| Safety | Strict schemas, message limits, rate limits, heartbeat and resource limits |
| Operations | Self-hosted; in-memory state, local-first, no telemetry |

![Architecture](docs/media/architecture.png)

## Developer resources

[Quickstart](docs/QUICKSTART.md) · [Protocol](docs/PROTOCOL.md) · [Unity](docs/UNITY.md) · [Godot](docs/GODOT.md) · [Deployment](docs/DEPLOYMENT.md) · [Testing](docs/TESTING.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

## Alpha limitations

This is not a production-ready public server or a replacement for mature networking stacks. Two players per room; memory-only state; no identity verification, persistence, distributed scaling, WebGL/mobile verification, or realtime authoritative simulation. Native remote WSS is unverified. For Internet deployment, review security and TLS requirements first. The relay is not anti-cheat.

No usage or adoption claims. Unity and Godot are independent projects; no endorsement or affiliation implied.

## License

[MIT](LICENSE) for original source. See [third-party notices](THIRD_PARTY_NOTICES.md) for engine/dependency terms. Public source does not include engine binaries.
