/* Adapted from Trace's original renderer, MIT. See /trace-assets/LICENSE.txt. */
import type {RenderInput,Settings} from './types.ts';

const TAU=Math.PI*2;
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const db=(v:number)=>`${Math.max(-90,20*Math.log10(Math.max(1e-5,v))).toFixed(1)}`;
const clock=(t:number)=>`${Math.floor(Math.max(0,t)/60)}:${String(Math.floor(Math.max(0,t)%60)).padStart(2,'0')}`;

export function renderStudy(ctx:CanvasRenderingContext2D,{time,width,height,settings:s,audio}:RenderInput):void {
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle=s.background;ctx.fillRect(0,0,width,height);
  const land=s.orientation==='landscape',scale=Math.min(width/(land?1920:1080),height/(land?1080:1920));
  ctx.scale(scale,scale);
  const W=land?1920:1080;
  const composition=s.composition??'classic',expanded=composition==='expanded',intimate=composition==='intimate';
  // Separate artboard layouts keep circles circular and leave caption zones clear.
  // Variants change the authored instrument layout, never the output aspect ratio.
  const cx=land?(expanded?690:intimate?700:710):540;
  const cy=land?(expanded?485:intimate?510:505):(expanded?775:intimate?835:820);
  const gw=land?(expanded?1160:intimate?820:1080):(expanded?940:intimate?700:920);
  const gh=land?(expanded?690:intimate?500:630):(expanded?930:intimate?660:840);
  const f=audio.at(time),pulse=clamp(f.flux),energy=clamp(f.low);
  const line=(x1:number,y1:number,x2:number,y2:number,color=s.ink,alpha=1,lw=2)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.globalAlpha=1;};
  const dot=(x:number,y:number,r=4,color=s.accent,alpha=1)=>{ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,TAU);ctx.fill();ctx.globalAlpha=1;};
  const text=(str:string,x:number,y:number,size=22,color=s.ink,alpha=.65,align:CanvasTextAlign='left',mono=true)=>{ctx.font=`400 ${size}px ${mono?'"IBM Plex Mono", monospace':'Inter, sans-serif'}`;ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.textAlign=align;ctx.fillText(str,x,y);ctx.globalAlpha=1;};
  const wave=(data:number[],x:number,y:number,w:number,h:number,color=s.ink,alpha=.6,lw=2)=>{ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.globalAlpha=alpha;ctx.beginPath();for(let i=0;i<data.length;i++){const px=x+i/(Math.max(1,data.length-1))*w,py=y+data[i]*h;i===0?ctx.moveTo(px,py):ctx.lineTo(px,py);}ctx.stroke();ctx.globalAlpha=1;};
  const left=cx-gw/2,right=cx+gw/2;
  ctx.lineCap='round';ctx.lineJoin='round';

  switch(s.preset){
    case 'trace':{
      const y=cy-(expanded?60:intimate?0:20);
      line(left,y,right,y,s.ink,.12,1.5);
      // Sample one chronological 160ms interval across contiguous cache blocks.
      // Use the actual left channel rather than cancelling opposite-phase stereo.
      const segments=audio.waveformAt?.(time,.16,512).left??f.waveL;
      const amplitude=((intimate?62:80)+energy*(expanded?100:80))*s.sensitivity;
      wave(segments,left,y,gw,amplitude,s.ink,.45,2);
      const cursor=left+gw*.53;
      ctx.save();ctx.beginPath();ctx.rect(left,cy-gh/2,cursor-left,gh);ctx.clip();wave(segments,left,y,gw,amplitude,s.accent,.85,2.5);ctx.restore();
      const cursorHeight=intimate?90:135;line(cursor,y-cursorHeight,cursor,y+cursorHeight,s.ink,.8,2);dot(cursor,y-cursorHeight,3,s.accent);
      if(s.technical){const by=cy+(expanded?gh*.35:intimate?gh*.29:270);for(let j=0;j<3;j++){const x=left+j*gw/3,w=gw/3-32,key=['low','mid','high'][j] as 'low'|'mid'|'high';const values=Array.from({length:70},(_,i)=>audio.at(time-1.4+i/69*1.4)[key]);wave(values.map(v=>-v),x,by,w,65,s.accent,.75,2);text(['low','mid','air'][j],x,by+28,17,s.ink,.5);}}
      break;
    }
    case 'phase':{
      const r=Math.min(gw*.46,gh*.43),y=cy-35;
      for(let j=1;j<=4;j++){const d=r*j/4;ctx.strokeStyle=j===4?s.accent:s.ink;ctx.globalAlpha=j===4?.35:.1;ctx.lineWidth=j===4?2.3:2;ctx.beginPath();ctx.moveTo(cx,y-d);ctx.lineTo(cx+d,y);ctx.lineTo(cx,y+d);ctx.lineTo(cx-d,y);ctx.closePath();ctx.stroke();}
      line(cx-r,y,cx+r,y,s.ink,.12,1.5);line(cx,y-r,cx,y+r,s.ink,.12,1.5);
      ctx.save();ctx.beginPath();ctx.moveTo(cx,y-r);ctx.lineTo(cx+r,y);ctx.lineTo(cx,y+r);ctx.lineTo(cx-r,y);ctx.closePath();ctx.clip();
      ctx.strokeStyle=s.accent;ctx.lineWidth=1.6;ctx.globalAlpha=.65;ctx.beginPath();
      const stereo=audio.waveformAt?.(time,.04,160)??{left:f.waveL,right:f.waveR};
      const n=Math.min(stereo.left.length,stereo.right.length),gain=r*.85*s.sensitivity;
      for(let i=0;i<n;i++){const x=cx+stereo.left[i]*gain,yy=y-stereo.right[i]*gain;i?ctx.lineTo(x,yy):ctx.moveTo(x,yy);}ctx.stroke();ctx.globalAlpha=1;
      for(let i=0;i<n;i+=3)dot(cx+stereo.left[i]*gain,y-stereo.right[i]*gain,1.6,s.ink,.25);
      ctx.restore();
      text('L',cx-r*.52,y-r*.5,20,s.ink,.5);text('R',cx+r*.52,y-r*.5,20,s.ink,.5);
      if(s.technical){const my=cy+gh*.43;text(f.correlation>.995?'mono':f.correlation<-.995?'inverted':'stereo',left,my-28,18);text(`pk ${db(f.peak)} dBFS`,right,my-28,18,s.ink,.65,'right');meter(ctx,left,my,gw,36,f.rms,s);}
      break;
    }
    case 'memory':{
      const count=expanded?7:intimate?3:5,step=gh*(expanded?.065:intimate?.07:.058),base=cy+(expanded?90:30);
      for(let i=count-1;i>=0;i--){const age=i/(count-1),old=audio.at(time-age),y=base-i*step,samples=audio.waveformAt?.(time-age,.16,512).left??old.waveL;wave(samples,left,y,gw,(intimate?70:90)*s.sensitivity,i===0?s.accent:s.ink,i===0?.65+pulse*.25:.17+(count-1-i)/(count-1)*.32,i===0?2.6:2);line(left,y,right,y,s.ink,.04,1);}
      if(s.technical){const ry=cy+gh*.39;line(left,ry,right,ry,s.ink,.15,1.3);for(let i=0;i<=4;i++){const x=left+i*gw/4;line(x,ry-5,x,ry+5,s.ink,.35,1.3);}text('−1.0 s',left,ry+32,17);text('now',right,ry+32,17,s.accent,.7,'right');}
      break;
    }
  }

  // Authored metadata zones: lower caption in portrait, right rail in landscape.
  const technicalType=s.typography==='technical';
  const titleX=land?1375:76,titleY=land?(technicalType?441:465):(technicalType?1347:1370),titleWidth=land?440:(s.technical?620:928);
  const titleSize=technicalType?34:44,artistSize=technicalType?20:22,artistY=titleY+(technicalType?49:65);
  if(s.trackText){
    ctx.font=`400 ${titleSize}px ${technicalType?'"IBM Plex Mono", monospace':'Inter, sans-serif'}`;
    const fit=(value:string,max:number)=>{if(ctx.measureText(value).width<=max)return value;const glyphs=Array.from(value);while(glyphs.length&&ctx.measureText(glyphs.join('')+'…').width>max)glyphs.pop();return glyphs.join('')+'…';};
    if(technicalType)line(titleX,titleY-45,titleX+Math.min(titleWidth,land?310:400),titleY-45,s.ink,.22,1);
    if(s.title)text(fit(s.title,titleWidth),titleX,titleY,titleSize,s.ink,.97,'left',technicalType);
    ctx.font=`400 ${artistSize}px "IBM Plex Mono", monospace`;
    if(s.artist)text(fit(s.artist,titleWidth),titleX,artistY,artistSize,s.ink,.7,'left',true);
  }
  if(s.technical){
    const bpm=s.bpm??audio.bpm;
    if(land){if(bpm)text(`${Math.round(bpm)} BPM`,titleX,titleY+145,27,s.ink,.85);text(clock(time),titleX,titleY+194,22,s.ink,.6);}
    else {if(bpm)text(`${Math.round(bpm)} BPM`,W-76,titleY,technicalType?28:40,s.ink,.92,'right',technicalType);text(clock(time),W-76,artistY,technicalType?20:23,s.ink,.75,'right');}
    if(s.preset==='trace'){text(`pk ${db(f.peak)} dBFS`,land?170:76,land?120:250,21,s.ink,.65);text(`rms ${db(f.rms)} dBFS`,land?450:430,land?120:250,21,s.ink,.65);}
  }
  ctx.restore();
}

function meter(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,value:number,s:Settings){
  const count=60,level=clamp((20*Math.log10(Math.max(1e-5,value))+60)/60);
  for(let i=0;i<count;i++){ctx.globalAlpha=i/count<level?.7:.13;ctx.fillStyle=i/count<level?s.accent:s.ink;ctx.fillRect(x+i*w/count,y,w/count-3,h);}ctx.globalAlpha=1;
}
