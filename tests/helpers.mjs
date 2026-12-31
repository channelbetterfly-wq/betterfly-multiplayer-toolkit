import {WebSocket} from "ws";import assert from "node:assert/strict";
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let seq=0;
export class Client {
 constructor(url,opts={}){this.ws=new WebSocket(url,opts);this.inbox=[];this.waiters=[];this.ws.on("message",raw=>{const x=JSON.parse(raw.toString());const i=this.waiters.findIndex(w=>w.pred(x));if(i>=0){const w=this.waiters.splice(i,1)[0];clearTimeout(w.timer);w.resolve(x)}else this.inbox.push(x)});this.ws.on("error",()=>{});}
 async open(){if(this.ws.readyState===WebSocket.OPEN)return this;await new Promise((ok,no)=>{this.ws.once("open",ok);this.ws.once("error",no)});return this}
 wait(pred,ms=2000){const i=this.inbox.findIndex(pred);if(i>=0)return Promise.resolve(this.inbox.splice(i,1)[0]);return new Promise((resolve,reject)=>{const waiter={pred,resolve,reject,timer:setTimeout(()=>{this.waiters=this.waiters.filter(w=>w!==waiter);reject(new Error("response timeout"))},ms)};this.waiters.push(waiter)})}
 async cmd(type,payload={},id="q"+(++seq)){this.ws.send(JSON.stringify({v:1,id,type,payload}));return this.wait(m=>m.requestId===id)}
 async guest(name="Player"){const r=await this.cmd("hello",{name});assert.equal(r.type,"session.welcome");this.token=r.payload.resumeToken;return r.payload}
 async state(){const r=await this.cmd("room.state");assert.equal(r.type,"room.state");return r.payload}
 close(){if(this.ws.readyState!==WebSocket.CLOSED)this.ws.terminate()}
}
export const err=(r,code)=>{assert.equal(r.type,"error");assert.equal(r.payload.code,code)};
export const ok=r=>assert.equal(r.type,"ok");
export async function connect(url,name){const c=await new Client(url).open();await c.guest(name);return c}
export async function pair(url,opt={game:"ttt",clockSeconds:60}){const a=await connect(url,"Alpha"),b=await connect(url,"Bravo");const r=await a.cmd("room.create",opt);assert.equal(r.type,"room.created");const p={roomId:r.payload.roomId};if(r.payload.inviteToken)p.inviteToken=r.payload.inviteToken;ok(await b.cmd("room.join",p));return {a,b,id:p.roomId,token:r.payload.inviteToken}}
export async function move(c,cell,id){const st=await c.state();return c.cmd("match.action",{cell,round:st.round,version:st.version},id)}

