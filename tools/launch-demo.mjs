import fs from "node:fs";import path from "node:path";import {spawn} from "node:child_process";
import {createToolkit} from "../dist/server.js";
const root=process.cwd();const unity=path.join(root,"builds/Unity/BetterFLYUnity.exe"),godot=path.join(root,"builds/Godot/BetterFLYGodot.exe");
if(process.platform!=="win32"||!fs.existsSync(unity)||!fs.existsSync(godot))throw new Error("Windows demo builds not found. See docs/QUICKSTART.md.");
const app=createToolkit({port:9087});await app.start();console.log("Local server ready. In BOTH windows, use Connect then Quick match. Close both games to stop the server. No external traffic or account required.");
const children=[spawn(unity,["-screen-width","1000","-screen-height","640","-screen-fullscreen","0"],{cwd:path.dirname(unity),windowsHide:false,stdio:"ignore"}),spawn(godot,["--position","920,150"],{cwd:path.dirname(godot),windowsHide:false,stdio:"ignore"})];
let stopped=false;async function stop(){if(stopped)return;stopped=true;for(const c of children)if(c.exitCode===null)c.kill();await app.close();}
process.on("SIGINT",stop);process.on("SIGTERM",stop);
await Promise.all(children.map(c=>new Promise(resolve=>{c.once("exit",resolve);c.once("error",resolve)})));await stop();

