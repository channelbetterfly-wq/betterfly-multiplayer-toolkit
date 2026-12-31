import {createToolkit} from './server.js';
const host=process.env.BFT_HOST || '127.0.0.1';
const port=Number(process.env.BFT_PORT || '9087');
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('BFT_PORT must be 1..65535');
const app=createToolkit({host,port,allowRemote:process.env.BFT_ALLOW_REMOTE==='1',origins:(process.env.BFT_ORIGINS||'').split(',').filter(Boolean)});
const actual=await app.start();console.log('BetterFLY Toolkit v0.1 | ws://'+host+':'+actual+'/ws | local server');
let stopping=false;async function stop(){if(stopping)return;stopping=true;await app.close();process.exitCode=0;}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
