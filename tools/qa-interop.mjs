import fs from "node:fs";import path from "node:path";import {spawn} from "node:child_process";import {performance} from "node:perf_hooks";import assert from "node:assert/strict";import {createToolkit} from "../dist/server.js";
const root=process.cwd();const base=path.join(root,"qa","interop-"+new Date().toISOString().replace(/[:.]/g,"-"));fs.mkdirSync(base,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));const read=p=>fs.existsSync(p)?fs.readFileSync(p,"utf8"):"";const summary=[];const globalStart=performance.now();
for(const first of ["unity","godot"]){
 const folder=path.join(base,first+"-first");fs.mkdirSync(folder);const app=createToolkit({port:0});const port=await app.start();const endpoint="ws://127.0.0.1:"+port+"/ws";const processes=[];let start=performance.now();
 function launch(engine){const isUnity=engine==="unity",exe=path.join(process.env.BFT_BUILD_ROOT||path.join(root,"builds"),isUnity?"Unity":"Godot",isUnity?"BetterFLYUnity.exe":"BetterFLYGodot.exe");assert(fs.existsSync(exe),"Missing Windows build "+engine);
  const arguments_=isUnity?["-screen-width","1000","-screen-height","640","-screen-fullscreen","0","-bftqa","-bfturl",endpoint,"-bftout",folder,"-bftresume",first,"-logFile",path.join(folder,"unity-player.log")]:["--log-file",path.join(folder,"godot-player.log"),"--position","920,150","--","--bftqa","--bfturl="+endpoint,"--bftout="+folder,"--bftresume="+first];
  const proc=spawn(exe,arguments_,{cwd:path.dirname(exe),windowsHide:false,stdio:"ignore"});processes.push(proc);return proc;
 }
 try{const p=launch(first);const marker=path.join(folder,first+"-qa.txt");let deadline=Date.now()+25000;while(!read(marker).includes("QA_WAITING")&&Date.now()<deadline){if(p.exitCode!==null)break;await wait(100)}assert(read(marker).includes("QA_WAITING"),first+" did not enter waiting lobby");
  const second=first==="unity"?"godot":"unity";launch(second);deadline=Date.now()+65000;
  while(Date.now()<deadline&&!processes.every(c=>c.exitCode!==null)){await wait(100)}
  const u=read(path.join(folder,"unity-qa.txt")),g=read(path.join(folder,"godot-qa.txt"));assert(u.includes("QA_RESULT PASS XXXOO---- winner=X")&&g.includes("QA_RESULT PASS XXXOO---- winner=X"),"Interop result mismatch\n"+u+"\n"+g);
  assert(read(path.join(folder,first+"-qa.txt")).includes("QA_RESUME_PASS"),"resume failed");assert(read(path.join(folder,second+"-qa.txt")).includes("QA_PEER_RESUMED"),"peer recovery unobserved");assert(processes.every(c=>c.exitCode===0),"player nonzero exit");
  for(const name of ["unity-match.png","godot-match.png"])assert(fs.statSync(path.join(folder,name)).size>5000,"Missing screenshot");
  const details={first,second,board:"XXXOO----",winner:"X",serverMoves:app.metrics().moves,serverFinished:app.metrics().finished,elapsedSeconds:Number(((performance.now()-start)/1000).toFixed(2)),result:"PASS",screenshotDirectory:path.relative(root,folder)};
  assert.equal(details.serverMoves,5);assert.equal(details.serverFinished,1);summary.push(details);console.log("INTEROP PASS "+JSON.stringify(details));
 }finally{for(const child of processes)if(child.exitCode===null)child.kill();await app.close()}
}
const result={matches:summary,elapsedSeconds:Number(((performance.now()-globalStart)/1000).toFixed(2)),result:"PASS"};fs.writeFileSync(path.join(base,"interop-results.json"),JSON.stringify(result,null,2));console.log("INTEROP_RESULTS "+JSON.stringify(result));

