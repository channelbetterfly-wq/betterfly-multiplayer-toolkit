extends SceneTree
func _initialize():
    var c = load("res://ToolkitClient.gd").new()
    for endpoint in ["ws://localhost:9087@invalid.example/ws","ws://127.0.0.1:9087@invalid.example/ws","ws://invalid.example:9087/ws"]:
        if c.connect_server(endpoint,"Synthetic") != ERR_INVALID_PARAMETER:
            push_error("Rejected endpoint guard failed")
            c.free()
            quit(2)
            return
    c.free()
    print("GODOT LOCAL-ONLY URL GUARD PASS 3/3")
    quit()
