# WebSocket protocol v1

UTF-8 JSON text only. Request envelope:
```json
{"v":1,"id":"unique-1","type":"hello","payload":{"name":"Player"}}
```
Every server envelope has v, type, payload and optional requestId matching the command id. Push notifications omit requestId. IDs: 1–64 ASCII letters, digits, underscore or hyphen; use a new ID per logical operation, including after reconnect. Last 128 request IDs per session are deduplicated, including rejected commands. Do not retry a command with modified data using the same ID. Unknown fields are rejected.

| Command | Payload | Reply |
| --- | --- | --- |
| hello | name (1–32 characters), OR resumeToken | session.welcome: sessionId, resumeToken, name, resumed |
| room.create | game ("ttt" or "relay"), optional clockSeconds (5–600, default 60), tag (1–24 alphanumeric/_/-), private (default false) | room.created: roomId, inviteToken (empty for public) |
| room.join | roomId, optional inviteToken | ok: roomId |
| room.list | optional offset, limit (1–50), game | room.list: rooms, total, offset |
| match.find | same public options as room.create | room.created or ok |
| room.state | {} | room.state |
| match.action | TTT: cell (0–8 row-major), round, version | ok; then room.state |
| match.action | Relay: event (1–32 letters/digits/_.-), value (string up to 2048 chars, finite number, bool or null), round | ok; peer receives match.relay |
| match.resign | {} | ok; then room.state |
| match.rematch | {} | ok; then room.state |
| room.leave | {} | ok; room.closed |

Guest hello is required within 5s before other commands. The server issues a bearer resume token; only a disconnected session can resume within 20s, and token rotation invalidates the old token. Never expose it. Private rooms are excluded from listing and matchfind and require the invite token. Invite tokens are invalidated when the second player joins. Matches start when two peers join; the waiting host is X. Matchmaking matches game+clockSeconds+tag.

Snapshot payload: roomId, game, tag, clockSeconds, private, state (waiting/active/ended), version, round, board (9 characters X/O/-), turn (X/O), winner (""/X/O/draw), winning (array of cell indices), reason (line/draw/timeout/resign or empty), you (X/O), players (name, mark, connected), clockX and clockO (milliseconds), rematchCount. Use the latest version and round to send a move. Clocks are sampled; interpolate for UI only. Never assume a sent action succeeded until a valid server update. After reconnect, replace local state with the fresh snapshot. TTT moves are blocked while a peer reconnects; clocks continue. A mutual rematch resets board/clocks, increments round. On room.closed clear local room and show reason/winner. Relay peer events contain actor,event,value,round,version. No state replay for relay.

Errors use type error and payload.code: examples INVALID_JSON, INVALID_PAYLOAD, UNSUPPORTED_VERSION, UNKNOWN_COMMAND, HELLO_REQUIRED, RESUME_INVALID, ALREADY_AUTHENTICATED, ALREADY_IN_ROOM, INVITE_REQUIRED, ROOM_UNAVAILABLE, NOT_IN_ROOM, STALE_VERSION, STALE_ROUND, NOT_YOUR_TURN, CELL_OCCUPIED, MATCH_NOT_ACTIVE, PEER_RECONNECTING, REMATCH_UNAVAILABLE, RATE_LIMIT. Treat errors as potential recovery signals, not authorization. 1009 closes oversized messages; 1008 rate/handshake violations; 1011 internal error. See source for canonical validation.
