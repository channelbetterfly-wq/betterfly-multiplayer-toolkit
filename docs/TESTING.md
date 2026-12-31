# Reproduce verification

Core verified on Windows and Linux with Node 24 and 26. Native player verification on Windows x64. npm ci --ignore-scripts; npm test; npm run fuzz. The test runner covers legacy regression requirements (room membership, privacy, matching, clock/action trust, input validation), disconnect/resume/expiry, authoritative moves, duplicate IDs, backpressure, protocol framing, limits, and real TLS proxy WSS. TLS testing requires OpenSSL; if unavailable the runner reports a skip, not a pass. Fuzz sends 10,000 seeded invalid messages over actual sockets and checks a valid match survives.

Run npm run load for a 15-minute, 100-client / 50-room localhost soak. It uses test-specific limits, including a higher per-IP cap; server and virtual clients share one process. It is not a WAN or production capacity claim. Inspect qa/load-results.json and qa/fuzz-results.json. Run npm run qa:interop with actual Windows builds under builds/Unity and builds/Godot. It launches both games, performs two matches in reverse role order, verifies server moves/winner, tests disconnect/resume on each engine, captures actual screenshots and exits. Manual first-time usability evaluation is separate.

No production deployments, customer traffic, public CI, Android, WebGL or native remote WSS certification claimed.
