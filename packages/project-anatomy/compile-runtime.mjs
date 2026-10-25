import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('./src/',import.meta.url);
export async function compileRuntime(){
  let source=await readFile(new URL('runtime.js',root),'utf8');
  for(const name of ['slipper','cable','privacy'])source=source.replace(`// ${name[0].toUpperCase()+name.slice(1)} extensions`,await readFile(new URL(name+'-controls.js',root),'utf8'));
  source=source.replace('(() => {', 'export function mountProjectFigure(root, {onActivate = () => {}} = {}) {').replace("  const root=document.querySelector('[data-anatomy]'),svg=root.querySelector('svg');","  const svg=root.querySelector('svg');");
  source=source.replace("  if(params.get('theme')==='dark')document.body.dataset.theme='dark';","  if(params.get('theme')==='dark')root.dataset.theme='dark';").replace("  if(params.get('embed')==='1')document.body.classList.add('embedded');","  if(params.get('embed')==='1')root.classList.add('embedded');");
  source=source.replace('window.anatomyFigure={','return {').replace(/\}\)\(\);\s*$/,'}');
  source=source.replace("if(params.get('autoplay')==='1')replay();","if(!root.hasAttribute('data-native-project')&&params.get('autoplay')==='1')replay();");
  source=source.replace('  let state=', '  const resources=[];\n  try {\n  let state=');
  source=source.replace('observer.observe(root);','observer.observe(root);resources.push(()=>observer.disconnect());').replace('resize.observe(root);','resize.observe(root);resources.push(()=>resize.disconnect());');
  source=source.replace("  paint();root.classList.add('enhanced');", "  root.querySelectorAll('[data-setting]').forEach(el=>{const value=state[el.dataset.setting];if(el.type==='checkbox')el.checked=!!value;else el.value=String(value);});root.querySelectorAll('[data-packet-row]').forEach(el=>el.open=false);loop.checked=false;\n  paint();root.classList.add('enhanced');");
  source=source.replace(/\}\s*$/, "  } catch(error) {lifetime.abort();resources.forEach(dispose=>dispose());root.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);throw error;}\n}");
  source=source.replace('    cancel();clearPacketSelection();','    onActivate();cancel();clearPacketSelection();').replace("play.addEventListener('click',()=>{","play.addEventListener('click',()=>{onActivate();").replace('    cancel();state.selected=index;','    onActivate();cancel();state.selected=index;');
  const imports="import {DURATION,LOADS,MODES,PACKETS,packetWindow,frameFor} from './model.mjs';\n";
  await writeFile(new URL('mount.mjs',root),'// Generated from runtime.js and *-controls.js by compile-runtime.mjs.\n'+imports+source);
  return source.replace('export function mountProjectFigure','function mountProjectFigure');
}
