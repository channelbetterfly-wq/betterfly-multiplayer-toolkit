# Security policy

This unreleased RC is supported only for local testing. Do not expose port 9087 to the Internet. Future public releases will specify the supported version and an owner-approved private vulnerability contact. Until then, report privately to the project owner; never post resume tokens, invite tokens, exploit payloads, or sensitive logs publicly.

The server refuses non-loopback binds unless explicitly enabled, accepts only the /ws upgrade path, denies unlisted browser origins, requires hello within 5 seconds, rejects binary/oversize/invalid messages and limits connection, message, room, session and outbound buffer usage. Session and invite tokens are cryptographically random, hashed for lookup, and resume tokens rotate. No identity verification, persistence, distributed rate limit, DDoS mitigation, or authorization beyond guest rooms is claimed. Native clients require WSS outside loopback. Use TLS and trusted proxy, firewall, request limits, monitoring and independent security review before a public deployment. Origin is not authentication. Keep invite and resume tokens private; do not log them. Rate and expiry limits are memory bounds, not a guarantee of availability.

Never share real customer data or credentials in bug reports. Include version, platform, minimal synthetic reproduction and expected versus actual behavior.
