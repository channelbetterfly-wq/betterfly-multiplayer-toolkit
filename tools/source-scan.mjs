import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const files=[];
for(const dir of ["src","tests","tools","clients/unity/Assets","clients/unity/Packages","clients/unity/ProjectSettings","clients/godot","docs",".github"]){
 function walk(d){for(const x of fs.readdirSync(d,{withFileTypes:true})){if(x.name===".godot")continue;const p=path.join(d,x.name);if(x.isDirectory())walk(p);else if(/\.(ts|mjs|cs|gd|json|md|asset|cfg|yml|godot|tscn)$/i.test(x.name))files.push(p)}}walk(dir)
}
const risky=[ /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /gh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{40,}/, /sk-(?:proj-|ant-)?[A-Za-z0-9_-]{30,}/, /AKIA[A-Z0-9]{16}/, /[0-9]{8,12}:[A-Za-z0-9_-]{35}/ ];
for(const file of files){if(file.endsWith("source-scan.mjs"))continue;let s=fs.readFileSync(file,"utf8");assert(!risky.some(r=>r.test(s)), "Possible secret in "+file)}
const lock=JSON.parse(fs.readFileSync("package-lock.json","utf8"));
const accepted=new Set(["MIT","Apache-2.0"]);
for(const [name,p] of Object.entries(lock.packages)){if(name)assert(accepted.has(p.license),"Unsupported/unrecorded dependency license "+name)}
console.log("SOURCE_SCAN PASS: "+files.length+" text files; dependency licenses MIT/Apache-2.0; heuristic only.");
