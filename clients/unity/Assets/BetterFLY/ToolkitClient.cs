using System;
using System.Collections.Concurrent;
using System.IO;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace BetterFLY.Multiplayer {
 [Serializable] public class PlayerInfo { public string name,mark; public bool connected; }
 [Serializable] public class RoomInfo { public string roomId,game,tag,player;public int clockSeconds; }
 [Serializable] public class Payload {
  public string sessionId,resumeToken,name,roomId,inviteToken,game,tag,state,board,turn,winner,you,reason,code,actor;
  public bool resumed;public int version,round,clockSeconds,clockX,clockO,rematchCount,total,offset;
  public PlayerInfo[] players; public int[] winning;public RoomInfo[] rooms;
 }
 [Serializable] public class Envelope { public int v;public string type,requestId;public Payload payload; }
 [Serializable] public class Hello {public string name;public Hello(string n){name=n;}}
 [Serializable] public class Resume {public string resumeToken;public Resume(string t){resumeToken=t;}}
 [Serializable] public class RoomOptions {public string game="ttt",tag="standard";public int clockSeconds=60;public bool @private;public RoomOptions(bool p,string t="standard"){ @private=p;tag=t;}}
 [Serializable] public class JoinPublic {public string roomId;public JoinPublic(string r){roomId=r;}}
 [Serializable] public class JoinPrivate {public string roomId,inviteToken;public JoinPrivate(string r,string t){roomId=r;inviteToken=t;}}
 [Serializable] public class Move {public int cell,round,version;public Move(int c,Payload p){cell=c;round=p.round;version=p.version;}}
 /// Native desktop transport. Poll() dispatches all callbacks on Unity's main thread.
 /// RawMessage is available for application-specific relay payloads. WebGL is not supported.
 public sealed class ToolkitClient : IDisposable {
  readonly ConcurrentQueue<Action> callbacks=new ConcurrentQueue<Action>();
  readonly SemaphoreSlim sending=new SemaphoreSlim(1,1);
  ClientWebSocket socket;CancellationTokenSource cancel;int generation;int pending;int queued;long ids;readonly string prefix="u"+Guid.NewGuid().ToString("N").Substring(0,12)+"-";
  public string ResumeToken {get;private set;}="";
  public bool Connected {get;private set;}
  public event Action<bool> ConnectionChanged; public event Action<Envelope> Message;public event Action<string> RawMessage; public event Action<string> Error;
  public void Poll(){for(int i=0;i<64&&callbacks.TryDequeue(out var a);i++){Interlocked.Decrement(ref queued);try{a();}catch(Exception e){Debug.LogException(e);}}}
  bool Enqueue(int g,Action a,bool control=false){if(Interlocked.Increment(ref queued)>256&&!control){Interlocked.Decrement(ref queued);return false;}callbacks.Enqueue(()=>{if(g==generation)a();});return true;}
  public void Connect(string endpoint,string player,bool resume=false){
   Disconnect();int g=++generation;var c=new CancellationTokenSource();cancel=c;var ws=new ClientWebSocket();socket=ws;ws.Options.KeepAliveInterval=TimeSpan.FromSeconds(15);
   if(!Uri.TryCreate(endpoint,UriKind.Absolute,out var uri)||(uri.Scheme!="ws"&&uri.Scheme!="wss")){Enqueue(g,()=>Error?.Invoke("Invalid WebSocket URL"));return;}
   if(uri.Scheme=="ws"&&!uri.IsLoopback){Enqueue(g,()=>Error?.Invoke("Use wss:// outside loopback"));return;}
   var resumeToken=ResumeToken;
   _=Task.Run(async()=>{
    try{
     using(var timeout=CancellationTokenSource.CreateLinkedTokenSource(c.Token)){timeout.CancelAfter(5000);await ws.ConnectAsync(uri,timeout.Token).ConfigureAwait(false);}
     Enqueue(g,()=>{Connected=true;ConnectionChanged?.Invoke(true);if(resume&&resumeToken.Length>0)Send("hello",new Resume(resumeToken));else Send("hello",new Hello(player));});
     byte[] buffer=new byte[4096];var utf8=new UTF8Encoding(false,true);
     while(ws.State==WebSocketState.Open&&!c.IsCancellationRequested){
      using(var ms=new MemoryStream()){
       WebSocketReceiveResult result;do{result=await ws.ReceiveAsync(new ArraySegment<byte>(buffer),c.Token).ConfigureAwait(false);if(result.MessageType==WebSocketMessageType.Close)return;if(result.MessageType!=WebSocketMessageType.Text)throw new IOException("Non-text response");ms.Write(buffer,0,result.Count);if(ms.Length>65536)throw new IOException("Response too large");}while(!result.EndOfMessage);
       string json=utf8.GetString(ms.ToArray());if(!Enqueue(g,()=>{RawMessage?.Invoke(json);var env=JsonUtility.FromJson<Envelope>(json);if(env==null||env.v!=1)return;if(env.type=="session.welcome"&&env.payload!=null)ResumeToken=env.payload.resumeToken??"";Message?.Invoke(env);}))throw new IOException("Server message queue limit");
      }
     }
    }catch(OperationCanceledException){}catch(Exception e){if(!c.IsCancellationRequested)Enqueue(g,()=>Error?.Invoke(e.GetType().Name));}
    finally{try{ws.Dispose();}catch{}Enqueue(g,()=>{Connected=false;ConnectionChanged?.Invoke(false);},true);}
   });
  }
  public string Send<T>(string type,T data){return SendJson(type,JsonUtility.ToJson(data));}
  public string Send(string type){return SendJson(type,"{}");}
  public string SendJson(string type,string payload){
   var ws=socket;var c=cancel;int g=generation;if(ws==null||c==null||!Connected||!System.Text.RegularExpressions.Regex.IsMatch(type,@"^[a-z][a-z0-9._-]{1,39}$"))return "";
   if(Interlocked.Increment(ref pending)>16){Interlocked.Decrement(ref pending);Error?.Invoke("Too many pending commands");return "";}
   string id=prefix+Interlocked.Increment(ref ids);var bytes=Encoding.UTF8.GetBytes("{\"v\":1,\"id\":\""+id+"\",\"type\":\""+type+"\",\"payload\":"+payload+"}");
   if(bytes.Length>16384){Interlocked.Decrement(ref pending);Error?.Invoke("Message too large");return "";}
   _=Task.Run(async()=>{bool locked=false;try{await sending.WaitAsync(c.Token).ConfigureAwait(false);locked=true;if(ws.State==WebSocketState.Open)await ws.SendAsync(new ArraySegment<byte>(bytes),WebSocketMessageType.Text,true,c.Token).ConfigureAwait(false);}catch(OperationCanceledException){}catch(Exception){Enqueue(g,()=>Error?.Invoke("Send failed"));}finally{if(locked)sending.Release();Interlocked.Decrement(ref pending);}});
   return id;
  }
  public void Disconnect(){generation++;while(callbacks.TryDequeue(out _))Interlocked.Decrement(ref queued);var ws=socket;socket=null;var ct=cancel;cancel=null;try{ct?.Cancel();}catch{}try{ws?.Abort();}catch{}try{ws?.Dispose();}catch{}Connected=false;ConnectionChanged?.Invoke(false);}
  public void ForgetSession(){ResumeToken="";}
  public void Dispose(){Disconnect();}
 }
}

