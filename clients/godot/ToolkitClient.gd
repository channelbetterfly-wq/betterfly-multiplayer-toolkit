class_name ToolkitClient
extends Node
## Native Godot 4 text WebSocket transport; poll on the main thread.
signal connection_changed(online: bool)
signal message_received(message: Dictionary)
signal protocol_error(code: String)
var resume_token: String = ""
var online: bool = false
var _peer: WebSocketPeer
var _sent_hello: bool = false
var _name: String = ""
var _resume: bool = false
var _id: int = 0
var _prefix: String = "g"+Crypto.new().generate_random_bytes(8).hex_encode()+"-"
var _started_at: int = 0

func connect_server(endpoint: String, display_name: String, resume: bool = false) -> Error:
	disconnect_server()
	var local := RegEx.new()
	local.compile("^ws://(127[.]0[.]0[.]1|localhost):[0-9]{1,5}/")
	if local.search(endpoint) == null and not endpoint.begins_with("wss://"):
		protocol_error.emit("Use wss:// outside loopback")
		return ERR_INVALID_PARAMETER
	_name = display_name
	_resume = resume
	_peer = WebSocketPeer.new()
	_peer.inbound_buffer_size = 65536
	_peer.outbound_buffer_size = 65536
	_sent_hello = false
	_started_at = Time.get_ticks_msec()
	var err := _peer.connect_to_url(endpoint)
	if err != OK:
		protocol_error.emit(error_string(err))
		_peer = null
	return err

func disconnect_server() -> void:
	if _peer != null:
		_peer.close(1000, "client disconnect")
		_peer.poll()
		_peer = null
	online = false
	_sent_hello = false
	connection_changed.emit(false)

func forget_session() -> void:
	resume_token = ""

func send_command(kind: String, payload: Dictionary = {}) -> String:
	if not online or _peer == null:
		return ""
	_id += 1
	var id := _prefix + str(_id)
	var text := JSON.stringify({"v": 1, "id": id, "type": kind, "payload": payload})
	if text.to_utf8_buffer().size() > 16384:
		protocol_error.emit("Message too large")
		return ""
	var err := _peer.send_text(text)
	if err != OK:
		protocol_error.emit(error_string(err))
		return ""
	return id

func _process(_delta: float) -> void:
	if _peer == null:
		return
	_peer.poll()
	var state := _peer.get_ready_state()
	if state == WebSocketPeer.STATE_OPEN:
		if not _sent_hello:
			online = true
			_sent_hello = true
			connection_changed.emit(true)
			if _resume and not resume_token.is_empty():
				send_command("hello", {"resumeToken": resume_token})
			else:
				send_command("hello", {"name": _name})
		var packet_budget := 64
		while _peer != null and _peer.get_available_packet_count() > 0 and packet_budget > 0:
			packet_budget -= 1
			var packet := _peer.get_packet()
			if packet.size() > 65536 or not _peer.was_string_packet():
				disconnect_server()
				protocol_error.emit("Invalid server frame")
				return
			var data: Variant = JSON.parse_string(packet.get_string_from_utf8())
			if not data is Dictionary or data.get("v") != 1 or not data.get("payload") is Dictionary:
				continue
			if data.get("type") == "session.welcome":
				resume_token = str(data["payload"].get("resumeToken", ""))
			message_received.emit(data)
	elif state == WebSocketPeer.STATE_CLOSED or Time.get_ticks_msec() - _started_at > 6000 and not _sent_hello:
		_peer = null
		online = false
		connection_changed.emit(false)

