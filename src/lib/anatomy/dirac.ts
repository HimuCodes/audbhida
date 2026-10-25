/** Request shape verified against the root Dirac implementation at c1108044.
 * Examples below are authored fixtures, not provider output or private code.
 * Completion uses FIM prefix/suffix; hover uses the current line; commands
 * send the selected range plus query and any supplied diagnostics.
 */
export const CONTEXT_SOURCES = ['document prefix','document suffix','cursor line','selected code','query','diagnostics','language'] as const;
export const MODES = {
  completion:{label:'completion',method:'textDocument/completion',context:['document prefix','document suffix','language'],response:'return "hello, " + name',result:'completion item'},
  hover:{label:'hover',method:'textDocument/hover',context:['cursor line','language'],response:'Returns a greeting containing the supplied name.',result:'hover text'},
  fix:{label:'fix',method:'workspace/executeCommand · dirac.fix',context:['selected code','query','diagnostics','language'],response:'return "hello, " + name',result:'workspace edit / selected range'},
  comment:{label:'comment',method:'workspace/executeCommand · dirac.comment',context:['selected code','query','language'],response:'// greet returns a greeting for name.',result:'workspace edit / selected range'},
} as const;
export type DiracMode=keyof typeof MODES;
export const MODE_KEYS=Object.keys(MODES) as DiracMode[];
export function contextFor(mode:DiracMode):readonly string[]{return MODES[mode].context;}
export function responseFor(mode:DiracMode):string{return MODES[mode].response;}
