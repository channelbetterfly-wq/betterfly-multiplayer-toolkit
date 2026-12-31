# Unity native client

Verified Unity 6000.5.4f1, Windows x64, D3D11. Open clients/unity with Unity Hub or Editor, then open the generated demo scene. Native source build: invoke the BetterFLY build method in Assets/Editor/ToolkitBuild.cs using Unity in batch mode, or build through the Editor. The standalone player lives under builds/Unity. No proprietary assets are bundled in the source.

For your own native Unity project, copy Assets/BetterFLY/ToolkitClient.cs. Instantiate it in a MonoBehaviour, subscribe to Message, ConnectionChanged and Error, then call Poll() in Update and Dispose() when destroyed.

```csharp
using BetterFLY.Multiplayer;
ToolkitClient client = new ToolkitClient();
// Subscribe to Message BEFORE connecting.
client.Connect("ws://127.0.0.1:9087/ws", "Player");
// Once session.welcome arrives, send match.find:
// client.Send("match.find", new RoomOptions(false));
// On room.state, store payload; on player click:
// client.Send("match.action", new Move(cell, latestPayload));
```
Wait for session.welcome before sending room commands. Envelopes include typed common fields. RawMessage and SendJson let you use bounded custom relay payloads. Treat connection change separately from protocol authentication. Use Connect(endpoint, name, true) to resume using the in-memory token; no persistence. WSS required outside loopback. WebGL, IL2CPP, Android and iOS are not verified; WebGL needs a separate transport.
