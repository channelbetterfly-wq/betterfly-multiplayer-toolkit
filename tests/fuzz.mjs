import fs from "node:fs";import assert from "node:assert/strict";import {createToolkit} from "../dist/server.js";import {connect,pair,move,ok} from "./helpers.mjs";
const app=createToolkit({port:0,maxPerIp:20,rate:500000,burst:20000});const port=await app.start();const url="ws://127.0.0.1:"+port+"/ws";
let seed=91731;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed};const N=10000;let rejected=0;const start=performance.now();
try{
 const {a,b}=await pair(url);ok(await move(a,0));const f=await connect(url,"Fuzzer");
 for(let i=0;i<N;i++){const id="f"+i;const k=rand()%10;let raw;switch(k){case 0:raw="null";break;case 1:raw="[";break;case 2:raw=JSON.stringify([1,2,rand()]);break;case 3:raw=JSON.stringify({v:2,id,type:"room.list",payload:{}});break;
 case 4:raw=JSON.stringify({v:1,id,type:"room.create",payload:{game:{toString:null,valueOf:null}}});break;case 5:raw=JSON.stringify({v:1,id,type:"room.create",payload:{game:"ttt",clockSeconds:-rand()}});break;case 6:raw=JSON.stringify({v:1,id,type:"room.join",payload:{roomId:"a".repeat(24),inviteToken:"b".repeat(43)}});break;
 case 7:raw=JSON.stringify({v:1,id,type:"match.action",payload:{cell:rand()%80,version:1,round:1,winner:"X"}});break;case 8:raw=JSON.stringify({v:1,id,type:"unknown.command",payload:{}});break;default:raw=JSON.stringify({v:1,id,type:"room.list",payload:{limit:999999}})}
 f.ws.send(raw);const r=await f.wait(x=>x.type==="error",3000);assert.equal(r.type,"error");rejected++;if(i%1000===999)console.log("FUZZ",i+1,"rejected",rejected);
 }
 assert.equal((await b.state()).board,"X--------");assert.equal(app.metrics().rooms,1);ok(await move(b,4));assert.equal((await a.state()).board,"X---O----");
 const result={messages:N,rejected,seed:91731,elapsedMs:Math.round(performance.now()-start),invariants:"PASS",serverAlive:true};fs.mkdirSync("qa",{recursive:true});fs.writeFileSync("qa/fuzz-results.json",JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}finally{await app.close()}

