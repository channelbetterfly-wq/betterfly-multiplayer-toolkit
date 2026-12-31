export type Dict = Record<string, unknown>;
export class Rejection extends Error { constructor(public readonly code:string){super(code);} }
export function fail(code:string):never {throw new Rejection(code);}
export function object(x:unknown):Dict {if(x===null||typeof x!=="object"||Array.isArray(x)||Object.getPrototypeOf(x)!==Object.prototype)fail("INVALID_PAYLOAD");return x as Dict;}
export function shape(x:unknown, allowed:string[], required:string[]=[]):Dict {const d=object(x);for(const k of Object.keys(d))if(!allowed.includes(k))fail("INVALID_PAYLOAD");for(const k of required)if(!Object.hasOwn(d,k))fail("INVALID_PAYLOAD");return d;}
export function str(x:unknown,max:number,pattern?:RegExp):string {if(typeof x!=="string"||x.length<1||x.length>max||/[\x00-\x1f\x7f]/.test(x)||pattern&&!pattern.test(x))fail("INVALID_PAYLOAD");return x;}
export function integer(x:unknown,min:number,max:number):number {if(typeof x!=="number"||!Number.isInteger(x)||x<min||x>max)fail("INVALID_PAYLOAD");return x;}
export function bool(x:unknown):boolean {if(typeof x!=="boolean")fail("INVALID_PAYLOAD");return x;}
export const opaque=/^[A-Za-z0-9_-]{20,64}$/;
export interface Command {v:1;id:string;type:string;payload:Dict}
export function decode(raw:string):Command {let entry:unknown;try{entry=JSON.parse(raw)}catch{fail("INVALID_JSON")}const d=shape(entry,["v","id","type","payload"],["v","id","type","payload"]);if(d.v!==1)fail("UNSUPPORTED_VERSION");return {v:1,id:str(d.id,64,/^[A-Za-z0-9_-]+$/),type:str(d.type,40,/^[a-z][a-z0-9._-]+$/),payload:object(d.payload)};}
export function name(x:unknown):string {return str(x,32).trim()||fail("INVALID_PAYLOAD");}
export type GameKind="ttt"|"relay";
export interface Options {game:GameKind;clockSeconds:number;tag:string;private:boolean}
export function options(p:Dict):Options{
 shape(p,["game","clockSeconds","tag","private"],["game"]);
 const game=p.game;if(game!=="ttt"&&game!=="relay")fail("INVALID_PAYLOAD");
 const clockSeconds=p.clockSeconds===undefined?60:integer(p.clockSeconds,5,600);
 const tag=p.tag===undefined?"standard":str(p.tag,24,/^[A-Za-z0-9_-]+$/);
 const priv=p.private===undefined?false:bool(p.private);
 return {game,clockSeconds,tag,private:priv};
}


