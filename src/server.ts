import http from "node:http";
import {randomBytes,createHash,timingSafeEqual} from "node:crypto";
import {performance} from "node:perf_hooks";
import {WebSocketServer,WebSocket,RawData} from "ws";
import {decode,shape,str,integer,name,options,opaque,fail,Rejection, type Dict,type Command,type Options} from "./protocol.js";
import {initial,apply,other,type State,type Mark,type Outcome} from "./tic-tac-toe.js";

export interface Config {host?:string;port?:number;allowRemote?:boolean;origins?:string[];maxConnections?:number;maxPerIp?:number;maxRooms?:number;maxSessions?:number;maxPayload?:number;rate?:number;burst?:number;heartbeatMs?:number;sweepMs?:number;waitingMs?:number;resumeMs?:number;activeMs?:number;endedMs?:number;handshakeMs?:number;bufferLimit?:number}
type Reply={v:1;type:string;requestId?:string;payload:Dict};
type Session={id:string;name:string;tokenHash:string;socket?:WebSocket;roomId?:string;expires:number;cache:Map<string,Reply>};
type Room={id:string;opts:Options;inviteHash?:string;players:Session[];status:"waiting"|"active"|"ended";created:number;updated:number;version:number;round:number;game:State;remaining:[number,number];turnStart:number;reason:string;rematch:Set<string>};
type Peer={session?:Session;ip:string;alive:boolean;tokens:number;last:number;timer:NodeJS.Timeout;closed:boolean};
const uid=()=>randomBytes(18).toString("base64url");
const token=()=>randomBytes(32).toString("base64url");
const hash=(v:string)=>createHash("sha256").update(v).digest("hex");
const eq=(a:string,b:string)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const message=(type:string,payload:Dict={},requestId?:string):Reply=>({v:1,type,...requestId?{requestId}:{},payload});
const loopback=new Set(["127.0.0.1","::1","localhost"]);
export function createToolkit(user:Config={}){
 const conf={host:"127.0.0.1",port:9087,allowRemote:false,origins:[] as string[],maxConnections:200,maxPerIp:24,maxRooms:100,maxSessions:400,maxPayload:16384,rate:10,burst:24,heartbeatMs:25000,sweepMs:250,waitingMs:300000,resumeMs:20000,activeMs:1800000,endedMs:120000,handshakeMs:5000,bufferLimit:128*1024,...user};
 for(const k of ["port","maxConnections","maxPerIp","maxRooms","maxSessions","maxPayload","heartbeatMs","sweepMs","waitingMs","resumeMs","activeMs","endedMs","handshakeMs","bufferLimit"] as const){const v=conf[k];if(!Number.isSafeInteger(v)||v<(k==="port"?0:1)||v>(k==="port"?65535:2147483647))throw new Error("Invalid config: "+k)}
 for(const k of ["rate","burst"] as const)if(!Number.isFinite(conf[k])||conf[k]<=0)throw new Error("Invalid config: "+k);
 if(!loopback.has(conf.host)&&!conf.allowRemote)throw new Error("Remote bind requires allowRemote:true; use WSS for public Internet");
 const sessions=new Map<string,Session>(),rooms=new Map<string,Room>(),tokens=new Map<string,Session>(),peers=new Map<WebSocket,Peer>(),ips=new Map<string,number>();
 const counters={received:0,rejected:0,moves:0,roomsCreated:0,finished:0,slowClosed:0};
 let accepting=true,started=false,tick:NodeJS.Timeout|undefined,heartbeat:NodeJS.Timeout|undefined;
 const metrics=()=>({connections:peers.size,sessions:sessions.size,rooms:rooms.size,active:[...rooms.values()].filter(r=>r.status==="active").length,...counters});
 const httpServer=http.createServer((req,res)=>{
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405,{"Allow":"GET, HEAD"});res.end();return}
  if(req.url==="/health"||req.url==="/ready"){
   const ready=accepting&&started;const body=JSON.stringify({status:req.url==="/ready"&&!ready?"not_ready":"ok",protocol:1,connections:peers.size,rooms:rooms.size});
   res.writeHead(req.url==="/ready"&&!ready?503:200,{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(req.method==="HEAD"?undefined:body);return;
  }res.writeHead(404,{"Cache-Control":"no-store"});res.end();
 });
 httpServer.headersTimeout=5000;httpServer.requestTimeout=10000;httpServer.maxConnections=conf.maxConnections+32;httpServer.keepAliveTimeout=3000;
 const wsOptions={noServer:true,maxPayload:conf.maxPayload,perMessageDeflate:false,clientTracking:false,closeTimeout:2000}; const wsServer=new WebSocketServer(wsOptions);
 function send(ws:WebSocket|undefined,m:Reply){if(!ws||ws.readyState!==WebSocket.OPEN)return;if(ws.bufferedAmount>conf.bufferLimit){counters.slowClosed++;ws.terminate();return}try{ws.send(JSON.stringify(m),err=>{if(err)ws.terminate()})}catch{ws.terminate()}}
 function notify(s:Session,m:Reply){send(s.socket,m)}
 function getRoom(s:Session):Room{let r=s.roomId?rooms.get(s.roomId):undefined;if(!r||!r.players.includes(s))fail("NOT_IN_ROOM");return r}
 function mark(r:Room,s:Session):Mark {let i=r.players.indexOf(s);if(i<0)fail("NOT_IN_ROOM");return i===0?"X":"O";}
 function time(r:Room):[number,number] {const c:[number,number]=[r.remaining[0],r.remaining[1]];if(r.status==="active"&&r.opts.game==="ttt"){const i=r.game.turn==="X"?0:1;c[i]=Math.max(0,c[i]-(performance.now()-r.turnStart))}return [Math.ceil(c[0]),Math.ceil(c[1])]}
 function snapshot(r:Room,s:Session):Dict{const c=time(r);return {roomId:r.id,game:r.opts.game,tag:r.opts.tag,clockSeconds:r.opts.clockSeconds,private:r.opts.private,state:r.status,version:r.version,round:r.round,board:r.game.board,turn:r.game.turn,winner:r.game.winner,winning:r.game.winning,reason:r.reason,you:mark(r,s),players:r.players.map((p,i)=>({name:p.name,mark:i===0?"X":"O",connected:!!p.socket})),clockX:c[0],clockO:c[1],rematchCount:r.rematch.size}}
 function publish(r:Room){for(const p of r.players)notify(p,message("room.state",snapshot(r,p)))}
 function bump(r:Room){r.version++;r.updated=Date.now();publish(r)}
 function finish(r:Room,winner:Outcome,reason:string){if(r.status!=="active")return;r.remaining=time(r);r.status="ended";r.game={...r.game,winner};r.reason=reason;r.rematch.clear();counters.finished++;bump(r)}
 function clockCheck(r:Room){if(r.status==="active"&&r.opts.game==="ttt"){const c=time(r);if(c[r.game.turn==="X"?0:1]<=0)finish(r,other(r.game.turn),"timeout")}}
 function closeRoom(r:Room,reason:string,winner:Outcome=""){if(!rooms.delete(r.id))return;for(const p of r.players){if(p.roomId===r.id)p.roomId=undefined;notify(p,message("room.closed",{roomId:r.id,reason,winner}));}}
 function discard(s:Session){if(s.socket)return;if(s.roomId){const r=rooms.get(s.roomId);if(r){const w=r.status==="active"&&r.players.length===2?other(mark(r,s)):"";closeRoom(r,"disconnect",w)}}tokens.delete(s.tokenHash);sessions.delete(s.id)}
 function create(s:Session,opt:Options):{room:Room;inviteToken?:string}{
  if(s.roomId)fail("ALREADY_IN_ROOM");if(rooms.size>=conf.maxRooms)fail("ROOM_LIMIT");const now=Date.now(),inviteToken=opt.private?token():undefined;
  const r:Room={id:uid(),opts:opt,inviteHash:inviteToken?hash(inviteToken):undefined,players:[s],status:"waiting",created:now,updated:now,version:1,round:1,game:initial(),remaining:[opt.clockSeconds*1000,opt.clockSeconds*1000],turnStart:performance.now(),reason:"",rematch:new Set()};
  rooms.set(r.id,r);s.roomId=r.id;counters.roomsCreated++;return {room:r,inviteToken};
 }
 function join(s:Session,r:Room,invite?:string){if(s.roomId)fail("ALREADY_IN_ROOM");if(r.players.includes(s))fail("ALREADY_IN_ROOM");
  if(r.status!=="waiting"||r.players.length!==1||!r.players[0]?.socket)fail("ROOM_UNAVAILABLE");if(Date.now()-r.created>=conf.waitingMs)fail("ROOM_UNAVAILABLE");
  if(r.opts.private&&(!invite||!r.inviteHash||!eq(hash(invite),r.inviteHash)))fail("INVITE_REQUIRED");
  r.players.push(s);s.roomId=r.id;r.inviteHash=undefined;r.status="active";r.turnStart=performance.now();r.version++;r.updated=Date.now();
 }
 function handle(s:Session,c:Command):{response:Reply;publish?:Room;after?:()=>void}{
  const p=c.payload;
  const ok=(extra:Dict={}):Reply=>message("ok",extra,c.id);
  switch(c.type){
   case "room.create":{const {room,inviteToken}=create(s,options(p));return {response:message("room.created",{roomId:room.id,inviteToken:inviteToken??""},c.id),publish:room}}
   case "room.join":{shape(p,["roomId","inviteToken"],["roomId"]);const r=rooms.get(str(p.roomId,64,opaque));if(!r)fail("ROOM_UNAVAILABLE");let invite=p.inviteToken===undefined?undefined:str(p.inviteToken,64,opaque);join(s,r,invite);return {response:ok({roomId:r.id}),publish:r}}
   case "room.list":{shape(p,["offset","limit","game"]);const offset=p.offset===undefined?0:integer(p.offset,0,conf.maxRooms);const limit=p.limit===undefined?50:integer(p.limit,1,50);if(p.game!==undefined&&p.game!=="ttt"&&p.game!=="relay")fail("INVALID_PAYLOAD");
    const list=[...rooms.values()].filter(r=>!r.opts.private&&r.status==="waiting"&&!!r.players[0]?.socket&&Date.now()-r.created<conf.waitingMs&&(p.game===undefined||r.opts.game===p.game));return {response:message("room.list",{rooms:list.slice(offset,offset+limit).map(r=>({roomId:r.id,game:r.opts.game,tag:r.opts.tag,clockSeconds:r.opts.clockSeconds,player:r.players[0]!.name})),total:list.length,offset},c.id)}}
   case "match.find":{const opt=options(p);if(opt.private)fail("INVALID_PAYLOAD");if(s.roomId)fail("ALREADY_IN_ROOM");
    const r=[...rooms.values()].find(r=>r.status==="waiting"&&!r.opts.private&&r.opts.game===opt.game&&r.opts.clockSeconds===opt.clockSeconds&&r.opts.tag===opt.tag&&r.players[0]?.socket&&Date.now()-r.created<conf.waitingMs);
    if(r){join(s,r);return {response:ok({roomId:r.id}),publish:r}}const created=create(s,opt);return {response:message("room.created",{roomId:created.room.id,inviteToken:""},c.id),publish:created.room}}
   case "room.leave":{shape(p,[]);const r=getRoom(s);return {response:ok(),after:()=>closeRoom(r,"left",r.status==="active"?other(mark(r,s)):"")}}
   case "match.action":{const r=getRoom(s);clockCheck(r);if(r.status!=="active")fail("MATCH_NOT_ACTIVE");if(r.players.some(m=>!m.socket))fail("PEER_RECONNECTING");
    if(r.opts.game==="relay"){shape(p,["event","value","round"],["event","value","round"]);if(integer(p.round,1,100000)!==r.round)fail("STALE_ROUND");const ev=str(p.event,32,/^[a-zA-Z0-9_.-]+$/);const value=p.value;if(!(typeof value==="string"&&value.length<=2048||typeof value==="number"&&Number.isFinite(value)||typeof value==="boolean"||value===null))fail("INVALID_PAYLOAD");r.version++;const target=r.players.find(m=>m!==s);return {response:ok(),after:()=>{if(target)notify(target,message("match.relay",{actor:mark(r,s),event:ev,value,round:r.round,version:r.version}))}}}
    shape(p,["cell","round","version"],["cell","round","version"]);if(integer(p.round,1,100000)!==r.round)fail("STALE_ROUND");if(integer(p.version,1,Number.MAX_SAFE_INTEGER)!==r.version)fail("STALE_VERSION");
    const cell=integer(p.cell,0,8),m=mark(r,s);const game=apply(r.game,m,cell);r.remaining=time(r);r.game=game;r.turnStart=performance.now();r.version++;r.updated=Date.now();counters.moves++;
    if(game.winner){r.status="ended";r.reason=game.winner==="draw"?"draw":"line";counters.finished++}return {response:ok(),publish:r}}
   case "match.resign":{shape(p,[]);const r=getRoom(s);clockCheck(r);if(r.status!=="active")fail("MATCH_NOT_ACTIVE");return {response:ok(),after:()=>finish(r,other(mark(r,s)),"resign")}}
   case "match.rematch":{shape(p,[]);const r=getRoom(s);if(r.status!=="ended"||r.players.length!==2||r.players.some(m=>!m.socket))fail("REMATCH_UNAVAILABLE");r.rematch.add(s.id);
    if(r.rematch.size===2){r.status="active";r.round++;r.game=initial();r.reason="";r.remaining=[r.opts.clockSeconds*1000,r.opts.clockSeconds*1000];r.turnStart=performance.now();r.rematch.clear()}r.version++;r.updated=Date.now();return {response:ok(),publish:r}}
   case "room.state":{shape(p,[]);const r=getRoom(s);return {response:message("room.state",snapshot(r,s),c.id)}}
   default:fail("UNKNOWN_COMMAND");
  }
 }
 function auth(ws:WebSocket,peer:Peer,c:Command){if(c.type!=="hello")fail("HELLO_REQUIRED");shape(c.payload,["name","resumeToken"]);let s:Session,raw=token();
  if(c.payload.resumeToken!==undefined){if(c.payload.name!==undefined)fail("INVALID_PAYLOAD");const oldHash=hash(str(c.payload.resumeToken,64,opaque));const old=tokens.get(oldHash);if(!old||old.socket||old.expires<=Date.now())fail("RESUME_INVALID");s=old;tokens.delete(oldHash);s.tokenHash=hash(raw);s.socket=ws;s.expires=Infinity}
  else {if(sessions.size>=conf.maxSessions)fail("SESSION_LIMIT");s={id:uid(),name:name(c.payload.name),tokenHash:hash(raw),socket:ws,expires:Infinity,cache:new Map()};sessions.set(s.id,s)}
  tokens.set(s.tokenHash,s);peer.session=s;clearTimeout(peer.timer);send(ws,message("session.welcome",{sessionId:s.id,resumeToken:raw,name:s.name,resumed:c.payload.resumeToken!==undefined},c.id));
  if(s.roomId){const r=rooms.get(s.roomId);if(r){r.version++;publish(r)}else s.roomId=undefined}
 }
 function release(ws:WebSocket,peer:Peer){if(peer.closed)return;peer.closed=true;clearTimeout(peer.timer);peers.delete(ws);const count=(ips.get(peer.ip)??1)-1;if(count<=0)ips.delete(peer.ip);else ips.set(peer.ip,count);
  const s=peer.session;if(s&&s.socket===ws){s.socket=undefined;s.expires=Date.now()+conf.resumeMs;if(s.roomId){const r=rooms.get(s.roomId);if(r)bump(r)}}}
 function receive(ws:WebSocket,peer:Peer,raw:RawData,binary:boolean){
  if(peer.closed)return;counters.received++;const now=performance.now();peer.tokens=Math.min(conf.burst,peer.tokens+(now-peer.last)*conf.rate/1000);peer.last=now;
  if(peer.tokens<1){counters.rejected++;send(ws,message("error",{code:"RATE_LIMIT"}));ws.close(1008,"rate limit");return}peer.tokens--;
  let id:string|undefined;
  try {if(binary)fail("TEXT_REQUIRED");const c=decode(raw.toString());id=c.id;
   if(!peer.session){auth(ws,peer,c);return}const s=peer.session;if(c.type==="hello")fail("ALREADY_AUTHENTICATED");
   const cached=s.cache.get(c.id);if(cached){send(ws,cached);return}
   const x=handle(s,c);s.cache.set(c.id,x.response);while(s.cache.size>128)s.cache.delete(s.cache.keys().next().value!);
   send(ws,x.response);if(x.publish)publish(x.publish);x.after?.();
  } catch(e){counters.rejected++;const code=e instanceof Rejection?e.code:"INTERNAL_ERROR";const reply=message("error",{code},id);if(id&&peer.session&&code!=="INTERNAL_ERROR"){const cache=peer.session.cache;cache.set(id,reply);while(cache.size>128)cache.delete(cache.keys().next().value!)}send(ws,reply);if(code==="INTERNAL_ERROR")ws.close(1011,"internal error")}
 }
 httpServer.on("upgrade",(req,socket,head)=>{
  const ip=req.socket.remoteAddress??"unknown",origin=req.headers.origin;
  const deny=(status:string)=>{socket.end("HTTP/1.1 "+status+"\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")};
  socket.on("error",()=>{});if(!accepting||req.url!=="/ws")return deny("404 Not Found");
  if(origin&&!conf.origins.includes(origin))return deny("403 Forbidden");
  if(peers.size>=conf.maxConnections||(ips.get(ip)??0)>=conf.maxPerIp)return deny("503 Service Unavailable");
  wsServer.handleUpgrade(req,socket,head,ws=>{
   ips.set(ip,(ips.get(ip)??0)+1);const peer:Peer={ip,alive:true,tokens:conf.burst,last:performance.now(),timer:setTimeout(()=>ws.close(1008,"handshake timeout"),conf.handshakeMs),closed:false};
   peers.set(ws,peer);ws.on("pong",()=>peer.alive=true);ws.on("message",(raw,binary)=>receive(ws,peer,raw,binary));ws.on("error",()=>{release(ws,peer);ws.terminate()});ws.on("close",()=>release(ws,peer));
  })
 });
 wsServer.on("error",()=>{});
 function sweep(){const now=Date.now();for(const s of sessions.values())if(!s.socket&&s.expires<=now)discard(s);
  for(const r of rooms.values()){if(r.status==="waiting"&&now-r.created>=conf.waitingMs)closeRoom(r,"waiting_timeout");else if(r.status==="ended"&&now-r.updated>=conf.endedMs)closeRoom(r,"ended_timeout");else if(r.status==="active"){clockCheck(r);if(r.status==="active"&&now-r.created>=conf.activeMs)finish(r,"draw","match_timeout")}}
 }
 async function start():Promise<number>{if(started)throw new Error("Already started");await new Promise<void>((resolve,reject)=>{httpServer.once("error",reject);httpServer.listen(conf.port,conf.host,()=>{httpServer.removeListener("error",reject);resolve()})});started=true;
  tick=setInterval(sweep,conf.sweepMs);heartbeat=setInterval(()=>{for(const [ws,p] of peers){if(!p.alive){ws.terminate();continue}p.alive=false;try{ws.ping()}catch{ws.terminate()}}},conf.heartbeatMs);
  const addr=httpServer.address();return typeof addr==="object"&&addr?addr.port:0
 }
 async function close(){if(!started)return;accepting=false;clearInterval(tick);clearInterval(heartbeat);for(const ws of peers.keys())ws.terminate();
  await new Promise<void>(r=>httpServer.close(()=>r()));wsServer.close();rooms.clear();sessions.clear();tokens.clear();peers.clear();ips.clear();started=false;
 }
 return {start,close,metrics,config:conf};
}

