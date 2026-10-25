/** Fixed walkthrough checked against Selene 17105ac9, bytecode.rs/parse.rs/vm.rs.
 * Its parser emits bytecode directly; the call tree is an explanatory view,
 * not a claim that this prototype constructs a persistent AST.
 */
export const SOURCE_LINES = ['print "hello, world!"'];
export const TOKENS = [['Name(print)','String(hello, world!)']];
export const PARSED_CALL = {kind:'call',callee:'print',argument:'hello, world!'} as const;
export const CONSTANTS = ['print','hello, world!'];
export const BYTECODE = [
  {code:'GetGlobal(0, 0)',stack:['function: print'],output:''},
  {code:'LoadConst(1, 1)',stack:['function: print','hello, world!'],output:''},
  {code:'Call(0, 1)',stack:['function: print','hello, world!'],output:'hello, world!'},
];
export const STAGE_NAMES = ['source','tokens','parser','bytecode','vm'] as const;
export type StageName = typeof STAGE_NAMES[number];
export const TOTAL_STEPS = 3 + BYTECODE.length;
export interface VmState {stage:StageName;opIndex:number;stack:string[];output:string;done:boolean}
export function vmState(step:number):VmState {
  const s=Math.max(0,Math.min(TOTAL_STEPS,Math.floor(step)));
  if(s<=3) return {stage:STAGE_NAMES[s],opIndex:-1,stack:[],output:'',done:false};
  const opIndex=s-4,op=BYTECODE[opIndex];
  return {stage:'vm',opIndex,stack:[...op.stack],output:op.output,done:s===TOTAL_STEPS};
}
export function stepForward(step:number):number{return Math.min(TOTAL_STEPS,step+1);}
export function stepBack(step:number):number{return Math.max(0,step-1);}
