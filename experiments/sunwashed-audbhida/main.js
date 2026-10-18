import { createScene } from './scene.js';
const canvas=document.querySelector('canvas'), field=document.querySelector('#field');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let at=0, playing=!reduced.matches, scene, raf=0, last=0, lastPaint=-Infinity, frames=0;
let mobile=field.clientWidth<650, seed=new URL(location.href).searchParams.get('seed')||'08E6';
function render(){if(!scene||document.hidden)return;scene.draw({at});frames++;}
function stop(){cancelAnimationFrame(raf);raf=0;last=0;}
function loop(now){raf=0;if(!playing||document.hidden||reduced.matches)return;if(last)at+=Math.min(.1,(now-last)/1000);last=now;if(now-lastPaint>=32){lastPaint=now;render();}raf=requestAnimationFrame(loop);}
function start(){if(scene&&playing&&!document.hidden&&!reduced.matches&&!raf)raf=requestAnimationFrame(loop);}
function setSeed(value){stop();seed=['08E6','10DC','202F'].includes(value)?value:'08E6';at=reduced.matches?60:0;scene?.dispose();scene=createScene(canvas,{seed},mobile);render();start();}
try {
 setSeed(seed);canvas.hidden=false;field.classList.add('enhanced');render();
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();playing=false;canvas.hidden=true;field.classList.remove('enhanced');});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{render();start();}});
 reduced.addEventListener('change',()=>{stop();playing=!reduced.matches;render();start();});
 const resize=new ResizeObserver(()=>{const next=field.clientWidth<650;if(next!==mobile){mobile=next;scene?.dispose();scene=createScene(canvas,{seed},mobile);}render();});resize.observe(field);
 window.addEventListener('pagehide',()=>{stop();resize.disconnect();scene?.dispose();},{once:true});
 // Inspection hooks only: no pointer, touch, keyboard or visible scene controls.
 window.sunwashedStudy={setSeed,seek(value){at=Math.max(0,Number(value)||0);render();},pause(){playing=false;stop();render();},play(){playing=true;start();},get state(){return{seed,at,playing,frames,reduced:reduced.matches,nodes:[],flowers:[],events:0};},metrics(){return{frames,buffers:canvas.dataset.bufferSize};}};
 field.dataset.ready='true';
} catch(error){canvas.hidden=true;field.classList.remove('enhanced');console.error(error);}
