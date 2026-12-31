# Architecture

Unity and Godot both connect to a single Node.js process over JSON WebSocket v1. The transport is engine-independent; the server owns all Tic-Tac-Toe state. Socket lifecycle is not player lifecycle: a guest session survives a short disconnect, a resume token rotates, and room state is republished after recovery. One session belongs to at most one room. Room states: waiting -> active -> ended; a mutual rematch begins a new round. Time uses a monotonic server clock; expiry uses wall-clock deadlines.

src/protocol.ts validates strict envelopes and fields; src/tic-tac-toe.ts is a deterministic state transition; src/server.ts owns routing, room lifecycle, validation and resource limits; src/cli.ts reads local configuration. The Unity SDK uses asynchronous ClientWebSocket and main-thread Poll(); the Godot SDK polls WebSocketPeer and emits signals. Neither client decides the outcome.

The relay mode sends primitive events only to the peer in the same room. It is an extension seam, not a generic authoritative simulation. To add an authoritative game, implement its deterministic validator and server-side state and add incompatible schema changes under a new protocol version or separately registered game. Avoid treating arbitrary client input as truth.

Single process, in-memory, two players per room. No durable state, identity provider, database, horizontal scaling, UDP, prediction or rollback. The first release intentionally solves turn-based multiplayer, not AAA networking.
