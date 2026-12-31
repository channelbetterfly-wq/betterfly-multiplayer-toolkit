# v0.1.0-alpha — release candidate notes

Early source-first alpha of BetterFLY Multiplayer Toolkit.

## Highlights
- A single self-hosted TypeScript/Node.js WebSocket server and native Unity/Godot reference clients.
- Two-player rooms, private invites, settings-compatible matching, rotating guest resume tokens.
- Authoritative Tic-Tac-Toe state, validated turns and clocks, bounded peer relay events.
- Native Windows cross-engine demo, real screenshots and captured match sequence.
- Additional alpha hardening: validate numeric config, bounded TCP connections/closing wait, and prevent expired turn from being overwritten by resignation. Bound Unity callbacks and Godot processing; reject ambiguous plaintext endpoint authorities.

## Install
Use Node 24/26, `npm ci --ignore-scripts`, `npm run build`, and `npm start`. Follow [Quickstart](QUICKSTART.md). Source archive contains clients and original assets, not engine runtimes. Build Windows demos with installed compatible engines.

## Read before deploying
Alpha only: local-first, single process, memory-only, two players per room. No production service, auth beyond guest tokens, mobile/WebGL verification, native remote WSS validation, or horizontal scalability. Do not expose directly on the Internet. See [Security](../SECURITY.md).

## Feedback
Once the public repository is approved and available, file reproducible bugs with engine version, OS, steps and synthetic logs. Never include invitations, resume tokens or private data. Independent onboarding feedback is especially welcome.
