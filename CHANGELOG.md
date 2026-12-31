# Changelog

## 0.1.0-alpha (experimental source-only prerelease)
- Harden runtime configuration, HTTP socket limits, WebSocket close deadline and clock/resignation ordering.
- Bound native client message processing and reject misleading plain-WebSocket authorities in Godot.
- Add actual cross-engine captures, visual identity, alpha release notes and GitHub templates.
- Public GitHub source and standard hosted CI; independent developer onboarding is not yet confirmed. Feedback is open in Issue #1.

## 0.1.0-rc.1 (local candidate, 2027-01-01)
- Version 1 JSON wire protocol, bounded public/private rooms, compatible matchmaking, resumable guests.
- Server-authoritative Tic-Tac-Toe with moves, clocks, resign and mutual rematch.
- Explicit non-authoritative relay for primitive application events.
- Native Unity and Godot clients and dark minimalist cross-engine demonstration.
- Automated regression, adversarial, fuzz, load and native cross-engine test tooling.
- MIT source and dependency notices. Not yet published.
