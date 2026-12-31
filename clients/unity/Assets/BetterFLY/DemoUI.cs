using System;using System.Linq;using System.IO;using UnityEngine;
namespace BetterFLY.Multiplayer {
 public sealed class DemoUI:MonoBehaviour{
  ToolkitClient net;Payload state;string url="ws://127.0.0.1:9087/ws",player="Unity player",room="",invite="",privateInvite="",status="Connect to the local game server.",transport="OFFLINE",qaOut="",qaTag="qa-cross-engine",qaResumeRole="unity";
  bool authenticated,qa,qaDone,qaResumeStarted,qaResumeConfirmed,qaWaiting,qaActive,qaMovePending,closing,qaPeerOffline;float nextAction,reconnectAt=-1,qaStart,snapshotAt;string qaLastFrame="";readonly System.Collections.Generic.Dictionary<Texture2D,GUIStyle> boxStyles=new System.Collections.Generic.Dictionary<Texture2D,GUIStyle>();
  GUIStyle heading,title,sub,small,body,button,mutedButton,input,cellX,cellO,cellEmpty,tagStyle;Texture2D panel,boardPanel,stone,hover,accent,accentHover,muted,white,win;
  Color bg=new Color32(15,22,32,255),ink=new Color32(226,234,242,255),dim=new Color32(143,164,181,255),mint=new Color32(116,224,201,255),gold=new Color32(239,197,122,255);
  void Awake(){Application.runInBackground=true;net=new ToolkitClient();net.ConnectionChanged+=up=>{transport=up?"ONLINE":"OFFLINE";authenticated=up&&authenticated;if(!up){authenticated=false;if(!closing)status="Disconnected. Reconnect within 20 seconds.";}};
   net.Error+=e=>{status=e;qaMovePending=false;};net.Message+=Handle;var args=Environment.GetCommandLineArgs();qa=args.Contains("-bftqa");for(int i=0;i<args.Length-1;i++){if(args[i]=="-bfturl")url=args[i+1];if(args[i]=="-bftout")qaOut=args[i+1];if(args[i]=="-bfttag")qaTag=args[i+1];if(args[i]=="-bftresume")qaResumeRole=args[i+1];}if(qa){qaStart=Time.realtimeSinceStartup;player="Unity QA";net.Connect(url,player);}
  }
  void Handle(Envelope e){var p=e.payload;if(p==null)return;switch(e.type){
   case "session.welcome":authenticated=true;if(!p.resumed){state=null;room="";privateInvite="";}status=p.resumed?"Session restored.":"Connected. Create or join a match.";if(qa&&p.resumed){qaResumeConfirmed=true;Log("QA_RESUME_PASS");}if(qa&&!p.resumed)net.Send("match.find",new RoomOptions(false,qaTag));break;
   case "room.created":room=p.roomId;privateInvite=p.inviteToken??"";if(qa&&!qaWaiting){qaWaiting=true;Log("QA_WAITING "+room);}break;
   case "room.state":state=p;room=p.roomId;qaMovePending=false;snapshotAt=Time.realtimeSinceStartup;if(qa&&qaResumeRole=="godot"&&p.state=="active"&&p.players!=null&&p.players.Length==2){if(p.players.Any(x=>!x.connected)&&!qaPeerOffline){qaPeerOffline=true;Log("QA_PEER_OFFLINE");}if(qaPeerOffline&&p.players.All(x=>x.connected)&&!qaResumeConfirmed){qaResumeConfirmed=true;Log("QA_PEER_RESUMED");}}status=p.state=="waiting"?"Waiting for a second player.":p.state=="ended"?"Match complete.":p.players.Any(x=>!x.connected)?"Opponent reconnecting...":p.turn==p.you?"Your turn.":"Opponent's turn.";if(qa&&p.state=="active"&&!qaActive){qaActive=true;Log("QA_ACTIVE "+p.you);}break;
   case "room.closed":status="Room closed: "+p.reason;state=null;room="";privateInvite="";qaMovePending=false;break;
   case "error":status="Server: "+p.code;qaMovePending=false;Log("SERVER_ERROR "+p.code);break;
   case "room.list":status=p.total+" public room(s).";if(p.rooms!=null&&p.rooms.Length>0){room=p.rooms[0].roomId;status+=" First room selected.";}break;
  }}
  void Log(string s){Debug.Log(s);if(qa&&qaOut.Length>0){Directory.CreateDirectory(qaOut);File.AppendAllText(Path.Combine(qaOut,"unity-qa.txt"),s+Environment.NewLine);}}
  void Update(){net.Poll();if(!qa||qaDone)return;float now=Time.realtimeSinceStartup;if(now-qaStart>50){Log("QA_FAIL timeout");qaDone=true;Application.Quit(2);return;}
   if(reconnectAt>=0&&now>=reconnectAt){reconnectAt=-1;net.Connect(url,player,true);return;}
   if(state==null||!authenticated)return; if(qaOut.Length>0&&state.board!=qaLastFrame&&state.players!=null&&state.players.Length==2){qaLastFrame=state.board;ScreenCapture.CaptureScreenshot(Path.Combine(qaOut,"unity-frame-"+state.board+".png"));nextAction=now+.8f;return;}
   if(state.state=="ended"){
    if(state.winner=="X"&&state.board=="XXXOO----"&&qaResumeConfirmed){qaDone=true;Log("QA_RESULT PASS "+state.board+" winner="+state.winner+" round="+state.round);StartCoroutine(CaptureAndExit());}
    else {qaDone=true;Log("QA_FAIL "+state.board+" "+state.winner+" resume="+qaResumeConfirmed);Application.Quit(3);}return;
   }
   if(state.state!="active")return;
   if(qaResumeRole=="unity"&&!qaResumeStarted&&state.board.StartsWith("X")){qaResumeStarted=true;closing=true;net.Disconnect();closing=false;authenticated=false;reconnectAt=now+.8f;Log("QA_RECONNECT_START");return;}
   if(state.players==null||state.players.Length!=2||state.players.Any(x=>!x.connected)||state.turn!=state.you||qaMovePending||now<nextAction)return;
   int[] plan=state.you=="X"?new[]{0,1,2}:new[]{3,4};int index=Array.Find(plan,i=>state.board[i]=='-');if(index<0||state.board[index]!='-')return;
   qaMovePending=true;nextAction=now+.65f;net.Send("match.action",new Move(index,state));
  }
  System.Collections.IEnumerator CaptureAndExit(){yield return new WaitForSecondsRealtime(.9f);if(qaOut.Length>0)ScreenCapture.CaptureScreenshot(Path.Combine(qaOut,"unity-match.png"));yield return new WaitForSecondsRealtime(1.0f);Application.Quit();}
  void OnDestroy(){closing=true;net?.Dispose();}
  Texture2D Round(Color c,int radius=14){int n=64;var tex=new Texture2D(n,n,TextureFormat.RGBA32,false);var pix=new Color[n*n];for(int y=0;y<n;y++)for(int x=0;x<n;x++){float dx=Mathf.Max(0,Mathf.Abs(x-(n-1)/2f)-(n-1)/2f+radius),dy=Mathf.Max(0,Mathf.Abs(y-(n-1)/2f)-(n-1)/2f+radius);float a=Mathf.Clamp01(radius+.5f-Mathf.Sqrt(dx*dx+dy*dy));pix[y*n+x]=new Color(c.r,c.g,c.b,c.a*a);}tex.SetPixels(pix);tex.Apply();tex.wrapMode=TextureWrapMode.Clamp;return tex;}
  GUIStyle Text(int sz,Color c,FontStyle f=FontStyle.Normal,TextAnchor anchor=TextAnchor.MiddleLeft){return new GUIStyle(GUI.skin.label){fontSize=sz,fontStyle=f,alignment=anchor,wordWrap=false,normal={textColor=c}};}
  GUIStyle Btn(Texture2D normal,Texture2D over,Color c,int size=16){var s=new GUIStyle(GUI.skin.button){fontSize=size,fontStyle=FontStyle.Bold,alignment=TextAnchor.MiddleCenter,border=new RectOffset(14,14,14,14),padding=new RectOffset(8,8,7,7)};s.normal.background=normal;s.hover.background=over;s.active.background=normal;s.focused.background=over;foreach(var st in new[]{s.normal,s.hover,s.active,s.focused})st.textColor=c;return s;}
  void Init(){if(title!=null)return;panel=Round(new Color32(25,36,49,255));boardPanel=Round(new Color32(20,30,42,255));stone=Round(new Color32(38,52,66,255));hover=Round(new Color32(50,72,86,255));accent=Round(mint);accentHover=Round(new Color32(155,242,221,255));muted=Round(new Color32(32,45,57,255));win=Round(new Color32(39,77,73,255));white=Texture2D.whiteTexture;
    heading=Text(13,mint,FontStyle.Bold);title=Text(31,ink,FontStyle.Bold);sub=Text(15,dim);small=Text(12,dim);body=Text(15,ink);tagStyle=Text(14,mint,FontStyle.Bold,TextAnchor.MiddleCenter);
    button=Btn(accent,accentHover,bg);mutedButton=Btn(stone,hover,ink);cellX=Btn(stone,hover,mint,64);cellO=Btn(stone,hover,gold,64);cellEmpty=Btn(stone,hover,dim,64);
    input=new GUIStyle(GUI.skin.textField){fontSize=14,border=new RectOffset(14,14,14,14),padding=new RectOffset(11,10,9,7)};input.normal.background=muted;input.focused.background=hover;input.normal.textColor=ink;input.focused.textColor=ink;
  }
  void Box(Rect r,Texture2D t){if(!boxStyles.TryGetValue(t,out var s)){s=new GUIStyle();s.border=new RectOffset(14,14,14,14);s.normal.background=t;boxStyles.Add(t,s);}GUI.Box(r,GUIContent.none,s); }
  void Fill(Rect r,Color c){var old=GUI.color;GUI.color=c;GUI.DrawTexture(r,white);GUI.color=old;}
  string Clip(string t,int n){if(string.IsNullOrEmpty(t))return "";return t.Length>n?t.Substring(0,n)+"...":t;}
  void Label(Rect r,string s,GUIStyle style)=>GUI.Label(r,s,style);
  bool B(Rect r,string s,bool active=true){var e=GUI.enabled;GUI.enabled=active;bool result=GUI.Button(r,s,active?button:mutedButton);GUI.enabled=e;return result;}
  bool S(Rect r,string s,bool active=true){var e=GUI.enabled;GUI.enabled=active;bool result=GUI.Button(r,s,mutedButton);GUI.enabled=e;return result;}
  string TimeText(int ms)=>TimeSpan.FromMilliseconds(Math.Max(0,ms)).ToString(@"mm\:ss"); int Clock(Payload p,string mark){int ms=mark=="X"?p.clockX:p.clockO;return p.state=="active"&&p.turn==mark?Math.Max(0,ms-(int)((Time.realtimeSinceStartup-snapshotAt)*1000)):ms;}
  void OnGUI(){Init();var old=GUI.matrix;var oldC=GUI.color;GUI.color=Color.white;GUI.matrix=Matrix4x4.identity;Fill(new Rect(0,0,Screen.width,Screen.height),bg);float scale=Mathf.Min(Screen.width/1000f,Screen.height/640f);GUI.matrix=Matrix4x4.TRS(new Vector3((Screen.width-1000*scale)/2,(Screen.height-640*scale)/2,0),Quaternion.identity,new Vector3(scale,scale,1));
   Label(new Rect(35,21,370,22),"BETTERFLY  /  MULTIPLAYER LAB",heading);Label(new Rect(35,49,550,48),"Tic-Tac-Toe",title);Label(new Rect(35,98,540,23),"One server. Two engines. A real match.",sub);
   Box(new Rect(806,33,158,37),panel);Label(new Rect(806,33,158,37),"UNITY  |  "+transport,tagStyle);
   Box(new Rect(35,145,560,436),boardPanel);Box(new Rect(615,145,349,436),panel);
   var p=state;string board=p?.board??"---------";if(board.Length!=9)board="---------";
   Label(new Rect(57,156,510,28),p==null?"PLAYGROUND":p.state=="waiting"?"WAITING FOR OPPONENT":p.state=="ended"?(p.winner=="draw"?"DRAW":p.winner+" WINS"):"ROUND "+p.round+"  /  "+p.turn+"'S TURN",heading);
   int gap=9;float size=113,ox=127,oy=198;
   for(int i=0;i<9;i++){float x=ox+(i%3)*(size+gap),y=oy+(i/3)*(size+gap);var r=new Rect(x,y,size,size);bool won=p?.winning!=null&&p.winning.Contains(i);var style=board[i]=='X'?cellX:board[i]=='O'?cellO:cellEmpty;if(won){var st=new GUIStyle(style);st.normal.background=win;style=st;}bool turn=authenticated&&p!=null&&p.state=="active"&&p.you==p.turn&&board[i]=='-'&&p.players!=null&&p.players.Length==2&&p.players.All(k=>k.connected);if(turn){if(GUI.Button(r,"",style))net.Send("match.action",new Move(i,p));}else{GUI.Box(r,board[i]=='-'?"":board[i].ToString(),style); }}
   Label(new Rect(57,550,510,22),p==null?"Server-authoritative demo  •  no cloud account":(p.you=="X"?"YOU: X":"YOU: O")+"  |  "+(p.state=="active"?"X "+TimeText(Clock(p,"X"))+"   O "+TimeText(Clock(p,"O")):Clip(status,60)),small);
   Label(new Rect(634,155,300,30),"CONNECTION",heading);
   if(!authenticated){Label(new Rect(635,188,300,18),"Server URL",small);url=GUI.TextField(new Rect(634,209,309,35),url,input);Label(new Rect(635,248,300,18),"Your display name",small);player=GUI.TextField(new Rect(634,268,309,35),player,32,input);if(B(new Rect(634,312,309,42),"Connect")){net.ForgetSession();net.Connect(url,player);}if(S(new Rect(634,364,309,39),"Resume session",net.ResumeToken.Length>0))net.Connect(url,player,true);Label(new Rect(635,413,300,25),Clip(status,43),small);}
   else{
    Label(new Rect(634,187,309,24),Clip(status,42),body);if(p==null){
      if(B(new Rect(634,225,309,44),"Quick match"))net.Send("match.find",new RoomOptions(false));
      if(S(new Rect(634,277,309,38),"Create private room"))net.Send("room.create",new RoomOptions(true));
      Label(new Rect(635,321,300,18),"Room ID",small);room=GUI.TextField(new Rect(634,341,309,32),room,input);Label(new Rect(635,379,300,18),"Invitation token (private rooms)",small);invite=GUI.TextField(new Rect(634,399,309,32),invite,input);
      if(B(new Rect(634,439,150,38),"Join room",room.Length>0)){if(invite.Length>0)net.Send("room.join",new JoinPrivate(room,invite));else net.Send("room.join",new JoinPublic(room));}if(S(new Rect(793,439,150,38),"List public"))net.Send("room.list");
    }else{
      Label(new Rect(634,223,309,25),"ROOM  "+Clip(p.roomId,25),small);if(p.players!=null){for(int i=0;i<p.players.Length&&i<2;i++){var r=new Rect(634,251+i*50,309,42);Box(r,muted);Label(new Rect(r.x+12,r.y,r.width-20,r.height),p.players[i].mark+"  "+Clip(p.players[i].name,22)+(p.players[i].connected?"":"  · offline"),body);}}
      if(p.state=="waiting"){if(privateInvite.Length>0){Label(new Rect(634,352,309,20),"Private invitation: copy and share",small);if(B(new Rect(634,377,309,38),"Copy room + invite"))GUIUtility.systemCopyBuffer=room+" "+privateInvite;}else Label(new Rect(634,357,309,25),"Waiting for compatible quick match.",small);}
      if(p.state=="active"&&S(new Rect(634,410,309,37),"Resign"))net.Send("match.resign");
      if(p.state=="ended"&&B(new Rect(634,380,309,42),"Rematch  "+p.rematchCount+"/2"))net.Send("match.rematch");
      if(S(new Rect(634,455,309,38),"Leave room"))net.Send("room.leave");
    }
    if(S(new Rect(634,523,309,37),"Disconnect"))net.Disconnect();
   }
   Label(new Rect(36,599,570,21),"v0.1 ALPHA  •  JSON WebSocket  •  Local only",small);Label(new Rect(636,599,325,21),"UNITY × GODOT  /  BETTERFLY",small);
   GUI.matrix=old;GUI.color=oldC;
  }
 }
}

