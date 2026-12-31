import {test} from "node:test";import assert from "node:assert/strict";import {createToolkit} from "../dist/server.js";import {Client,connect,pair,ok,sleep} from "./helpers.mjs";import {initial,apply} from "../dist/tic-tac-toe.js";import https from "node:https";import net from "node:net";import fs from "node:fs";import os from "node:os";import path from "node:path";import {spawnSync} from "node:child_process";
test("exhaustive legal Tic-Tac-Toe game tree",()=>{let leaves=0,visited=0;function walk(s){visited++;if(s.winner){leaves++;return}for(let i=0;i<9;i++)if(s.board[i]==="-"){const t=apply(s,s.turn,i);assert.equal(t.board[i],s.turn);assert.equal(t.board.split("-").length,s.board.split("-").length-1);walk(t)}}walk(initial());assert.equal(leaves,255168);console.log("TTT_TREE",visited,leaves)});
const openssl=process.platform==="win32"&&fs.existsSync("C:/Program Files/Git/usr/bin/openssl.exe")?"C:/Program Files/Git/usr/bin/openssl.exe":"openssl";
const sslAvailable=spawnSync(openssl,["version"],{stdio:"ignore"}).status===0;
test("local TLS reverse proxy: trusted WSS and browser origin",{skip:!sslAvailable?"OpenSSL unavailable; install for full TLS gate":false},async()=>{const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"bft-tls-"));const kp=path.join(tmp,"key.pem"),cp=path.join(tmp,"cert.pem");
 const gen=spawnSync(openssl,["req","-x509","-newkey","rsa:2048","-nodes","-keyout",kp,"-out",cp,"-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1"],{stdio:"ignore"});assert.equal(gen.status,0);
 const app=createToolkit({port:0,origins:["https://toolkit.local"]});const back=await app.start();const cert=fs.readFileSync(cp),key=fs.readFileSync(kp);const sockets=new Set();
 const proxy=https.createServer({key,cert},(_req,res)=>{res.writeHead(404);res.end()});
 proxy.on("upgrade",(req,socket,head)=>{const upstream=net.connect(back,"127.0.0.1");sockets.add(socket);sockets.add(upstream);const close=()=>{upstream.destroy();socket.destroy();sockets.delete(socket);sockets.delete(upstream)};upstream.on("error",close);socket.on("error",close);socket.on("close",close);upstream.on("close",close);
 upstream.once("connect",()=>{let raw=req.method+" "+req.url+" HTTP/"+req.httpVersion+"\r\n";for(let i=0;i<req.rawHeaders.length;i+=2)raw+=req.rawHeaders[i]+": "+req.rawHeaders[i+1]+"\r\n";upstream.write(raw+"\r\n");if(head.length)upstream.write(head);socket.pipe(upstream);upstream.pipe(socket)})});
 await new Promise(r=>proxy.listen(0,"127.0.0.1",r));const url="wss://127.0.0.1:"+proxy.address().port+"/ws";
 try{await assert.rejects(new Client(url).open());await assert.rejects(new Client(url,{ca:cert,origin:"https://bad.local"}).open());const c=await new Client(url,{ca:cert,origin:"https://toolkit.local"}).open();await c.guest("TLS");assert.equal((await c.cmd("room.list")).type,"room.list");c.close();}finally{for(const s of sockets)s.destroy();await new Promise(r=>proxy.close(r));await app.close();fs.unlinkSync(kp);fs.unlinkSync(cp);fs.rmdirSync(tmp)}
});
test("real slow-receiver backpressure disconnects the offender",async()=>{const app=createToolkit({port:0,rate:500000,burst:100000,bufferLimit:4096,resumeMs:100,sweepMs:30});let p=await app.start();let url="ws://127.0.0.1:"+p+"/ws";
 try{const {a,b}=await pair(url,{game:"relay"});b.ws.pause();let count=0;for(;count<10000&&app.metrics().slowClosed===0;count++){const r=await a.cmd("match.action",{event:"sample",value:"x".repeat(2048),round:1});if(r.type==="error")break}
 assert(app.metrics().slowClosed>=1,"slow peer closed flag");console.log("BACKPRESSURE_MESSAGES",count);b.ws.resume();await sleep(250);assert.equal(app.metrics().rooms,0);const healthy=await connect(url,"Healthy");assert(healthy.token);
 }finally{await app.close()}
});

