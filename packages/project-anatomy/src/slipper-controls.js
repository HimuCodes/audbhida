// Inlined inside the figure controller: all resources share its lifetime.
const packetRows=[...root.querySelectorAll('[data-packet-row]')];
const clearPacketSelection=()=>{state.selected=null;for(const row of packetRows)row.open=false;};
const paintSlipper=frame=>{
  if(id!=='slipper-zero')return;
  for(const role of svg.querySelectorAll('[data-part^="role-"]'))role.classList.toggle('is-selected',frame.selectedRoles.includes(role.dataset.part.slice(5)));
  for(const path of svg.querySelectorAll('[data-path]'))path.classList.toggle('is-selected',frame.selectedPaths.includes(path.dataset.path));
  for(const row of svg.querySelectorAll('[data-paper-row]'))row.classList.toggle('is-selected',Number(row.dataset.paperRow)===state.selected);
  if(state.selected!==null&&!playing)for(const el of svg.querySelectorAll('[data-dot],[data-trail],[data-flight],[data-radio-ring]'))attr(el,'opacity',0);
  attr(svg.querySelector('[data-paper-feed]'),'transform',`translate(0 ${frame.paperOffset})`);
  const ghost=svg.querySelector('[data-paper-ghost]'),pending=state.selected!==null&&!frame.rows[state.selected];
  attr(ghost,'opacity',pending ? .65 : 0);
  if(pending)ghost.textContent=`PREVIEW / ${PACKETS[state.selected].type} / ${state.omit&&state.selected===3?'NOT RECEIVED':'PENDING'}`;
  for(const ring of svg.querySelectorAll('[data-radio-ring]')){
    const radio=frame.radio,show=radio&&radio.sender===ring.dataset.radioRing&&radio.phase<1;
    attr(ring,'opacity',show?1-radio.phase:0);
    if(show)ring.querySelectorAll('ellipse').forEach((el,i)=>{attr(el,'rx',12+radio.phase*48+i*12);attr(el,'ry',6+radio.phase*24+i*6);});
    if(state.selected!==null&&!playing)attr(ring,'opacity',0);
  }
  for(const [index,row]of packetRows.entries()){
    row.classList.toggle('is-selected',index===state.selected);
    row.querySelector('[data-replay-packet]').disabled=state.omit&&index===3;
  }
  const chosen=PACKETS[state.selected],status=state.selected===null?'Select a packet to highlight its sender, destination and observed copy.':`${chosen.type} selected / ${state.omit&&state.selected===3?'not received':frame.rows[state.selected]?'captured':'pending'} / highlighted paths do not change capture state.`;
  root.querySelector('[data-selection]').textContent=status;
};
for(const [index,row]of packetRows.entries()){
  row.addEventListener('toggle',()=>{
    if(row.open){
      if(state.selected===index)return;
      playing=false;stopAt=duration;cancel();state.selected=index;
      for(const other of packetRows)if(other!==row)other.open=false;
    }else if(state.selected===index)state.selected=null;
    paint();
  },{signal});
  row.querySelector('[data-replay-packet]').addEventListener('click',()=>{
    const interval=packetWindow(index,state.omit);if(!interval)return;
    cancel();state.selected=index;stopAt=interval.end;time=reduced.matches?stopAt:interval.start;playing=!reduced.matches;paint();schedule();
  },{signal});
}

const dialog=root.querySelector('[data-inspect-dialog]');
let closeInspection=()=>{};
if(dialog){
  const opener=root.querySelector('[data-inspect]'),slot=root.querySelector('.drawing'),surface=dialog.querySelector('[data-pan-surface]'),stage=dialog.querySelector('[data-pan-stage]');
  const originalViewBox=svg.getAttribute('viewBox');
  let zoom=1,x=0,y=0,drag=null;
  const updateView=()=>{
    const box=stage.getBoundingClientRect(),scale=Math.min(box.width/800,box.height/500),limitX=Math.max(0,(800*scale*zoom-box.width)/2),limitY=Math.max(0,(500*scale*zoom-box.height)/2);
    x=Math.max(-limitX,Math.min(limitX,x));y=Math.max(-limitY,Math.min(limitY,y));
    attr(svg,'viewBox',`${(800-800/zoom)/2-x/(scale*zoom)} ${(500-500/zoom)/2-y/(scale*zoom)} ${800/zoom} ${500/zoom}`);
    dialog.querySelector('[data-zoom-readout]').textContent=Math.round(zoom*100)+'%';
    dialog.querySelector('[data-zoom-out]').disabled=zoom<=1;dialog.querySelector('[data-zoom-in]').disabled=zoom>=4;
  };
  const reset=()=>{zoom=1;x=0;y=0;updateView();};
  closeInspection=()=>{
    if(dialog.open)dialog.close();
    if(drag&&stage.hasPointerCapture(drag.id))stage.releasePointerCapture(drag.id);
    attr(svg,'viewBox',originalViewBox);slot.append(svg);drag=null;opener.focus({preventScroll:true});
  };
  opener.addEventListener('click',()=>{playing=false;cancel();paint();surface.append(svg);dialog.showModal();reset();dialog.querySelector('[data-inspect-close]').focus();},{signal});
  dialog.querySelector('[data-inspect-close]').addEventListener('click',closeInspection,{signal});
  dialog.addEventListener('close',()=>{if(svg.parentElement===surface)closeInspection();},{signal});
  dialog.querySelector('[data-zoom-in]').addEventListener('click',()=>{zoom=Math.min(4,zoom+.5);updateView();},{signal});
  dialog.querySelector('[data-zoom-out]').addEventListener('click',()=>{zoom=Math.max(1,zoom-.5);updateView();},{signal});
  dialog.querySelector('[data-zoom-reset]').addEventListener('click',reset,{signal});
  stage.addEventListener('pointerdown',event=>{if(zoom<=1||!event.isPrimary||event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:x,startY:y};stage.setPointerCapture(event.pointerId);},{signal});
  stage.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;x=drag.startX+event.clientX-drag.x;y=drag.startY+event.clientY-drag.y;updateView();},{signal});
  const finishDrag=event=>{if(drag?.id===event.pointerId)drag=null;};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,finishDrag,{signal});
  stage.addEventListener('keydown',event=>{const move={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[event.key];if(!move)return;event.preventDefault();x+=move[0];y+=move[1];updateView();},{signal});
  window.addEventListener('resize',()=>{if(dialog.open)updateView();},{signal});
}
