import {fail} from "./protocol.js";
export type Mark="X"|"O";
export type Outcome=Mark|"draw"|"";
export const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]] as const;
export type State={board:string;turn:Mark;winner:Outcome;winning:number[]};
export function initial():State{return {board:"---------",turn:"X",winner:"",winning:[]};}
export function other(m:Mark):Mark{return m==="X"?"O":"X";}
export function apply(state:State,actor:Mark,cell:number):State{
 if(state.winner)fail("MATCH_ENDED");if(actor!==state.turn)fail("NOT_YOUR_TURN");
 if(!Number.isInteger(cell)||cell<0||cell>8)fail("INVALID_PAYLOAD");
 if(state.board[cell]!=="-")fail("CELL_OCCUPIED");
 const board=state.board.slice(0,cell)+actor+state.board.slice(cell+1);
 const line=LINES.find(l=>l.every(i=>board[i]===actor));
 return {board,turn:other(actor),winner:line?actor:board.includes("-")?"":"draw",winning:line?[...line]:[]};
}

