# Godot native client

Verified Godot 4.6.3 stable Windows x64, compatibility renderer. Import clients/godot/project.godot and run Demo.tscn. Export with the included Windows Desktop preset and matching engine export templates.

Copy ToolkitClient.gd to your native Godot 4 project and add it as a node:
```gdscript
var client := ToolkitClient.new()
func _ready():
    add_child(client)
    client.message_received.connect(_on_message)
    client.protocol_error.connect(func(code): print(code))
    client.connect_server("ws://127.0.0.1:9087/ws", "Player")
func _on_message(message: Dictionary):
    if message.type == "session.welcome":
        client.send_command("match.find", {"game": "ttt"})
    elif message.type == "room.state":
        # Store authoritative snapshot. Render the board; use its round/version.
        pass
```
Use send_command("match.action", {"cell": cell, "round": state.round, "version": state.version}) on a valid turn. connect_server(endpoint,name,true) resumes using the in-memory token. The node polls automatically. Handle closed/error and wait for welcome before commands. Use wss:// outside loopback. Browser/mobile exports and native remote WSS not yet verified.
