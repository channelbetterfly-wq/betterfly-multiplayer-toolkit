extends Control
const BG := Color("#0f1620")
const PANEL := Color("#192431")
const BOARD := Color("#141e2a")
const STONE := Color("#263442")
const HOVER := Color("#324856")
const INK := Color("#e2eaf2")
const DIM := Color("#8fa4b5")
const MINT := Color("#74e0c9")
const GOLD := Color("#efc57a")
const WIN := Color("#274d49")
var net: ToolkitClient
var state: Dictionary = {}
var authenticated: bool = false
var endpoint: String = "ws://127.0.0.1:9087/ws"
var room_id: String = ""
var private_invite: String = ""
var status: String = "Connect to the local game server."
var qa: bool = false
var qa_out: String = ""
var qa_tag: String = "qa-cross-engine"
var qa_resume_role: String = "unity"
var qa_last_frame: String = ""
var qa_resume_started: bool = false
var qa_reconnect_at: int = -1
var snapshot_at: int = 0
var qa_start: int = 0
var qa_active: bool = false
var qa_done: bool = false
var qa_move_pending: bool = false
var qa_next: int = 0
var qa_offline: bool = false
var qa_restored: bool = false
var cells: Array[Button] = []
var status_label: Label
var connection_label: Label
var board_status: Label
var footer_status: Label
var url_input: LineEdit
var name_input: LineEdit
var room_input: LineEdit
var invite_input: LineEdit
var login: Control
var lobby: Control
var match_panel: Control
var room_label: Label
var p1: Label
var p2: Label
var note: Label
var resume_button: Button
var disconnect_button: Button
var copy_button: Button
var resign_button: Button
var rematch_button: Button
var leave_button: Button

func rect_style(color: Color, radius: int = 14) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = color
	s.set_corner_radius_all(radius)
	return s

func panel(parent: Control, pos: Vector2, dimensions: Vector2, color: Color) -> Panel:
	var n := Panel.new()
	n.position = pos
	n.size = dimensions
	n.add_theme_stylebox_override("panel", rect_style(color))
	n.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(n)
	return n

func text_label(parent: Control, pos: Vector2, dimensions: Vector2, text: String, font_size: int, color: Color = INK, center: bool = false) -> Label:
	var n := Label.new()
	n.position = pos
	n.size = dimensions
	n.text = text
	n.add_theme_font_size_override("font_size", font_size)
	n.add_theme_color_override("font_color", color)
	n.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	if center:
		n.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	n.clip_text = true
	parent.add_child(n)
	return n

func button(parent: Control, pos: Vector2, dimensions: Vector2, label: String, action: Callable, primary: bool = false, size_px: int = 16) -> Button:
	var n := Button.new()
	n.position = pos
	n.size = dimensions
	n.text = label
	n.add_theme_stylebox_override("normal", rect_style(MINT if primary else STONE))
	n.add_theme_stylebox_override("hover", rect_style(Color("#9bf2dd") if primary else HOVER))
	n.add_theme_stylebox_override("pressed", rect_style(MINT if primary else HOVER))
	n.add_theme_stylebox_override("disabled", rect_style(STONE))
	n.add_theme_color_override("font_color", BG if primary else INK)
	n.add_theme_color_override("font_hover_color", BG if primary else INK)
	n.add_theme_color_override("font_pressed_color", BG if primary else INK)
	n.add_theme_color_override("font_disabled_color", DIM)
	n.add_theme_font_size_override("font_size", size_px)
	n.pressed.connect(action)
	parent.add_child(n)
	return n

func field(parent: Control, pos: Vector2, dimensions: Vector2, value: String, placeholder: String = "") -> LineEdit:
	var n := LineEdit.new()
	n.position = pos
	n.size = dimensions
	n.text = value
	n.placeholder_text = placeholder
	n.add_theme_stylebox_override("normal", rect_style(STONE, 9))
	n.add_theme_stylebox_override("focus", rect_style(HOVER, 9))
	n.add_theme_color_override("font_color", INK)
	n.add_theme_font_size_override("font_size", 14)
	parent.add_child(n)
	return n

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg == "--bftqa":
			qa = true
		elif arg.begins_with("--bfturl="):
			endpoint = arg.substr(9)
		elif arg.begins_with("--bftout="):
			qa_out = arg.substr(9)
		elif arg.begins_with("--bfttag="):
			qa_tag = arg.substr(9)
		elif arg.begins_with("--bftresume="):
			qa_resume_role = arg.substr(12)
	net = ToolkitClient.new()
	add_child(net)
	net.connection_changed.connect(_connection)
	net.protocol_error.connect(func(code: String): status = code; update_ui())
	net.message_received.connect(_message)
	var background := ColorRect.new()
	background.color = BG
	background.size = Vector2(1000,640)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(background)
	text_label(self,Vector2(35,21),Vector2(520,25),"BETTERFLY  /  MULTIPLAYER LAB",13,MINT)
	text_label(self,Vector2(35,49),Vector2(540,45),"Tic-Tac-Toe",31)
	text_label(self,Vector2(35,99),Vector2(550,23),"One server. Two engines. A real match.",15,DIM)
	panel(self,Vector2(806,33),Vector2(158,37),PANEL)
	connection_label = text_label(self,Vector2(806,33),Vector2(158,37),"GODOT  |  OFFLINE",14,MINT,true)
	panel(self,Vector2(35,145),Vector2(560,436),BOARD)
	panel(self,Vector2(615,145),Vector2(349,436),PANEL)
	board_status = text_label(self,Vector2(57,156),Vector2(510,28),"PLAYGROUND",14,MINT)
	for i in range(9):
		var b := button(self,Vector2(127+(i%3)*122,198+floori(i/3.0)*122),Vector2(113,113),"",func(): play_cell(i),false,64)
		cells.append(b)
	footer_status = text_label(self,Vector2(57,550),Vector2(510,22),"Server-authoritative demo  •  no cloud account",12,DIM)
	text_label(self,Vector2(634,155),Vector2(309,30),"CONNECTION",14,MINT)
	status_label = text_label(self,Vector2(634,187),Vector2(309,26),status,14,INK)
	login = Control.new()
	add_child(login)
	text_label(login,Vector2(635,221),Vector2(300,18),"Server URL",12,DIM)
	url_input = field(login,Vector2(634,242),Vector2(309,35),endpoint)
	text_label(login,Vector2(635,283),Vector2(300,18),"Your display name",12,DIM)
	name_input = field(login,Vector2(634,304),Vector2(309,35),"Godot player")
	name_input.max_length = 32
	button(login,Vector2(634,352),Vector2(309,42),"Connect",func(): net.forget_session();net.connect_server(url_input.text,name_input.text),true)
	resume_button = button(login,Vector2(634,403),Vector2(309,39),"Resume session",func():net.connect_server(url_input.text,name_input.text,true))
	lobby = Control.new()
	add_child(lobby)
	button(lobby,Vector2(634,225),Vector2(309,44),"Quick match",func(): net.send_command("match.find",opts(false)),true)
	button(lobby,Vector2(634,277),Vector2(309,38),"Create private room",func():net.send_command("room.create",opts(true)))
	text_label(lobby,Vector2(635,321),Vector2(300,18),"Room ID",12,DIM)
	room_input = field(lobby,Vector2(634,341),Vector2(309,32),"","Paste room ID")
	text_label(lobby,Vector2(635,379),Vector2(300,18),"Invitation token (private rooms)",12,DIM)
	invite_input = field(lobby,Vector2(634,399),Vector2(309,32),"","Optional token")
	button(lobby,Vector2(634,439),Vector2(150,38),"Join room",join_room,true)
	button(lobby,Vector2(793,439),Vector2(150,38),"List public",func():net.send_command("room.list"))
	match_panel = Control.new()
	add_child(match_panel)
	room_label = text_label(match_panel,Vector2(634,223),Vector2(309,25),"ROOM",12,DIM)
	panel(match_panel,Vector2(634,251),Vector2(309,42),STONE)
	panel(match_panel,Vector2(634,301),Vector2(309,42),STONE)
	p1 = text_label(match_panel,Vector2(646,251),Vector2(285,42),"",15)
	p2 = text_label(match_panel,Vector2(646,301),Vector2(285,42),"",15)
	note = text_label(match_panel,Vector2(634,351),Vector2(309,25),"",12,DIM)
	copy_button = button(match_panel,Vector2(634,377),Vector2(309,38),"Copy room + invite",func():DisplayServer.clipboard_set(room_id+" "+private_invite),true)
	resign_button = button(match_panel,Vector2(634,410),Vector2(309,37),"Resign",func():net.send_command("match.resign"))
	rematch_button = button(match_panel,Vector2(634,380),Vector2(309,42),"Rematch",func():net.send_command("match.rematch"),true)
	leave_button = button(match_panel,Vector2(634,455),Vector2(309,38),"Leave room",func():net.send_command("room.leave"))
	disconnect_button = button(self,Vector2(634,523),Vector2(309,37),"Disconnect",func():net.disconnect_server())
	text_label(self,Vector2(36,599),Vector2(570,21),"v0.1 ALPHA  •  JSON WebSocket  •  Local only",12,DIM)
	text_label(self,Vector2(636,599),Vector2(325,21),"UNITY × GODOT  /  BETTERFLY",12,DIM)
	update_ui()
	if qa:
		qa_start = Time.get_ticks_msec()
		name_input.text = "Godot QA"
		net.connect_server(endpoint,name_input.text)

func opts(priv: bool, tag: String = "standard") -> Dictionary:
	return {"game":"ttt","clockSeconds":60,"tag":tag,"private":priv}
func join_room() -> void:
	if room_input.text.is_empty():
		return
	var args: Dictionary = {"roomId":room_input.text}
	if not invite_input.text.is_empty():
		args["inviteToken"] = invite_input.text
	net.send_command("room.join",args)
func _connection(up: bool) -> void:
	if not up:
		authenticated = false
		status = "Disconnected. Reconnect within 20 seconds."
	update_ui()
func _message(msg: Dictionary) -> void:
	var p: Dictionary = msg["payload"]
	match str(msg["type"]):
		"session.welcome":
			authenticated = true
			if not p.get("resumed",false):
				state = {}
				room_id = ""
				private_invite = ""
			elif qa and qa_resume_role=="godot":
				qa_restored = true
				log_line("QA_RESUME_PASS")
			status = "Session restored." if p.get("resumed",false) else "Connected. Create or join a match."
			if qa and not p.get("resumed",false):
				net.send_command("match.find",opts(false,qa_tag))
		"room.created":
			room_id = str(p.get("roomId",""))
			private_invite = str(p.get("inviteToken",""))
			if qa:
				log_line("QA_WAITING "+room_id)
		"room.state":
			state = p
			snapshot_at = Time.get_ticks_msec()
			room_id = str(p.get("roomId",""))
			qa_move_pending = false
			var players: Array = state.get("players",[])
			var online_count: int = players.filter(func(x):return x.get("connected",false)).size()
			if qa and p.get("state") == "active":
				if not qa_active:
					qa_active = true
					log_line("QA_ACTIVE "+str(p.get("you")))
				if qa_resume_role=="unity" and online_count<2 and not qa_offline:
					qa_offline = true
					log_line("QA_PEER_OFFLINE")
				if qa_resume_role=="unity" and qa_offline and online_count==2 and not qa_restored:
					qa_restored = true
					log_line("QA_PEER_RESUMED")
			status = "Waiting for a second player." if p.get("state")=="waiting" else "Match complete." if p.get("state")=="ended" else "Opponent reconnecting..." if online_count<2 else "Your turn." if p.get("you")==p.get("turn") else "Opponent's turn."
		"room.closed":
			state = {}
			room_id = ""
			private_invite = ""
			status = "Room closed: "+str(p.get("reason",""))
		"error":
			status = "Server: "+str(p.get("code",""))
			qa_move_pending = false
			log_line("SERVER_ERROR "+str(p.get("code","")))
		"room.list":
			var rooms: Array = p.get("rooms",[])
			status = str(p.get("total",0))+" public room(s)."
			if rooms.size()>0:
				room_input.text = str(rooms[0].get("roomId",""))
				status += " First room selected."
	update_ui()

func log_line(s: String) -> void:
	print(s)
	if qa and not qa_out.is_empty():
		var p := qa_out.path_join("godot-qa.txt")
		var f := FileAccess.open(p,FileAccess.READ_WRITE if FileAccess.file_exists(p) else FileAccess.WRITE)
		if f:
			f.seek_end()
			f.store_line(s)
			f.close()

func is_my_turn() -> bool:
	if not authenticated or state.get("state")!="active" or state.get("you")!=state.get("turn"):
		return false
	var players: Array = state.get("players",[])
	return players.size()==2 and players.all(func(x):return x.get("connected",false))

func play_cell(i: int) -> void:
	var board: String = str(state.get("board","---------"))
	if is_my_turn() and board.length()==9 and board[i]=="-":
		net.send_command("match.action",{"cell":i,"round":int(state["round"]),"version":int(state["version"])})

func format_clock(ms: int) -> String:
	var seconds := maxi(0,ms)/1000
	return "%02d:%02d" % [floori(seconds/60.0), int(seconds)%60]

func update_ui() -> void:
	if login == null:
		return
	connection_label.text = "GODOT  |  "+("ONLINE" if net.online else "OFFLINE")
	login.visible = not authenticated
	resume_button.disabled = net.resume_token.is_empty()
	status_label.text = status
	lobby.visible = authenticated and state.is_empty()
	match_panel.visible = authenticated and not state.is_empty()
	disconnect_button.visible = authenticated
	var board: String = str(state.get("board","---------"))
	if board.length()!=9:
		board="---------"
	var winning: Array = state.get("winning",[])
	for i in range(9):
		var b := cells[i]
		var mark: String = board[i]
		b.text = "" if mark=="-" else mark
		var col := MINT if mark=="X" else GOLD if mark=="O" else DIM
		b.add_theme_color_override("font_color",col)
		b.add_theme_color_override("font_disabled_color",col)
		b.add_theme_color_override("font_hover_color",col)
		var won: bool = winning.any(func(x):return int(x)==i)
		b.add_theme_stylebox_override("normal",rect_style(WIN if won else STONE))
		b.add_theme_stylebox_override("disabled",rect_style(WIN if won else STONE))
		b.disabled = not (mark=="-" and is_my_turn())
	board_status.text = "PLAYGROUND" if state.is_empty() else "WAITING FOR OPPONENT" if state.get("state")=="waiting" else ("DRAW" if state.get("winner")=="draw" else str(state.get("winner"))+" WINS") if state.get("state")=="ended" else "ROUND "+str(int(state.get("round")))+"  /  "+str(state.get("turn"))+"'S TURN"
	footer_status.text = "Server-authoritative demo  •  no cloud account" if state.is_empty() else "YOU: "+str(state.get("you"))+"  |  "+("X "+format_clock(int(state.get("clockX",0)))+"   O "+format_clock(int(state.get("clockO",0))) if state.get("state")=="active" else status)
	if not state.is_empty():
		room_label.text = "ROOM  "+room_id
		var players: Array = state.get("players",[])
		p1.text = "Waiting..." if players.size()==0 else str(players[0].get("mark"))+"  "+str(players[0].get("name"))+("" if players[0].get("connected") else "  · offline")
		p2.text = "Waiting..." if players.size()<2 else str(players[1].get("mark"))+"  "+str(players[1].get("name"))+("" if players[1].get("connected") else "  · offline")
		copy_button.visible = state.get("state")=="waiting" and not private_invite.is_empty()
		note.text = "Share the invitation." if copy_button.visible else "Waiting for compatible match." if state.get("state")=="waiting" else ""
		resign_button.visible = state.get("state")=="active"
		rematch_button.visible = state.get("state")=="ended"
		rematch_button.text = "Rematch  "+str(int(state.get("rematchCount",0)))+"/2"

func shown_clock(mark: String) -> int:
	var ms: int = int(state.get("clockX" if mark=="X" else "clockO",0))
	return maxi(0,ms-(Time.get_ticks_msec()-snapshot_at)) if state.get("state")=="active" and state.get("turn")==mark else ms

func _process(_delta: float) -> void:
	if not state.is_empty() and state.get("state")=="active":
		footer_status.text="YOU: "+str(state.get("you"))+"  |  X "+format_clock(shown_clock("X"))+"   O "+format_clock(shown_clock("O"))
	if not qa or qa_done:
		return
	var now := Time.get_ticks_msec()
	if qa_reconnect_at>=0 and now>=qa_reconnect_at:
		qa_reconnect_at=-1
		net.connect_server(endpoint,name_input.text,true)
		return
	if now-qa_start>50000:
		qa_done=true
		log_line("QA_FAIL timeout")
		get_tree().quit(2)
		return
	var qa_board := str(state.get("board", ""))
	if not qa_out.is_empty() and qa_board.length()==9 and qa_board!=qa_last_frame and state.get("players", []).size()==2:
		qa_last_frame=qa_board
		get_viewport().get_texture().get_image().save_png(qa_out.path_join("godot-frame-"+qa_board+".png"))
		qa_next=now+800
		return
	if state.get("state")=="ended":
		qa_done=true
		if state.get("winner")=="X" and state.get("board")=="XXXOO----" and qa_restored:
			log_line("QA_RESULT PASS "+str(state.get("board"))+" winner="+str(state.get("winner"))+" round="+str(int(state.get("round"))))
			await get_tree().create_timer(0.9).timeout
			if not qa_out.is_empty():
				get_viewport().get_texture().get_image().save_png(qa_out.path_join("godot-match.png"))
			await get_tree().create_timer(0.8).timeout
			get_tree().quit()
		else:
			log_line("QA_FAIL board="+str(state.get("board"))+" winner="+str(state.get("winner"))+" reconnect="+str(qa_restored))
			get_tree().quit(3)
		return
	if qa_resume_role=="godot" and not qa_resume_started and state.get("state")=="active" and str(state.get("board","")).begins_with("X"):
		qa_resume_started=true
		net.disconnect_server()
		qa_reconnect_at=now+800
		log_line("QA_RECONNECT_START")
		return
	if not is_my_turn() or qa_move_pending or now<qa_next:
		return
	var plan: Array = [0,1,2] if state.get("you")=="X" else [3,4]
	var board: String = str(state.get("board","---------"))
	for i in plan:
		if board[i]=="-":
			qa_move_pending=true
			qa_next=now+650
			play_cell(i)
			break

