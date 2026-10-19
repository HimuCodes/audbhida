// Standalone reference study. Large limbs are hand-traced from Himu's photograph.
// Image coordinates are preserved independently of the seeded fine foliage.
export const WIDTH=736, HEIGHT=1308, HALF_HEIGHT=HEIGHT/WIDTH;
export const STRIDE=16;
const TAU=Math.PI*2;
export const BRANCHES=[
  {name:'left trunk',w:[106,89,81,72,65,59,51,43,36,31,29,26,24],p:[[-36,1170],[18,1055],[56,948],[39,831],[40,726],[49,637],[48,578],[75,482],[107,392],[129,314],[170,260],[164,168],[177,-28]]},
  {name:'middle rising bough',w:[73,65,54,45,36,29,23,18,13,9,5],p:[[40,739],[104,682],[185,647],[262,595],[335,565],[407,542],[479,504],[534,473],[591,466],[657,478],[760,447]]},
  {name:'lower fork',w:[82,70,57,43,33,28,23,17,12,9,5,2],p:[[40,914],[115,922],[184,909],[228,877],[254,833],[287,820],[343,843],[393,868],[438,901],[489,915],[537,908],[557,933]]},
  {name:'lower long right twig',w:[16,13,10,8,5,2],p:[[489,915],[553,945],[599,958],[638,997],[689,1025],[750,1071]]},
  {name:'lower near fork',w:[18,13,10,7,4,1.4],p:[[318,835],[344,882],[351,927],[386,963],[427,982],[478,978]]},
  {name:'lower vertical branch',w:[25,21,16,11,7,3],p:[[231,873],[264,804],[299,754],[339,728],[377,718],[419,673]]},
  {name:'lower vertical tip',w:[6,5,3,1.2],p:[[377,718],[407,684],[418,636],[438,607]]},
  {name:'lower right crooked tip',w:[8,6,4,2,1],p:[[599,958],[594,1004],[620,1038],[600,1074],[640,1101]]},
  {name:'bottom left crossing twig',w:[19,16,13,9,6,3,1],p:[[-20,1032],[80,1035],[176,1029],[235,1032],[282,1055],[329,1066],[375,1114]]},
  {name:'bottom middle descending twig',w:[7,5,3,1],p:[[282,1055],[299,1117],[331,1169],[323,1235]]},
  {name:'middle upper fork',w:[22,18,14,10,6,3,1],p:[[479,504],[530,437],[572,389],[605,348],[640,301],[692,274],[756,244]]},
  {name:'middle right fork',w:[13,10,7,4,1.3],p:[[594,467],[621,496],[659,507],[713,501],[760,518]]},
  {name:'middle down fork',w:[24,18,13,9,5,2],p:[[407,542],[446,576],[468,612],[507,637],[551,649],[600,622]]},
  {name:'middle down right',w:[9,6,4,1],p:[[551,649],[606,635],[652,647],[708,638],[758,657]]},
  {name:'left middle lit fork',w:[33,28,22,14,9,4,1.3],p:[[52,650],[104,624],[140,594],[167,554],[202,524],[257,507],[307,485]]},
  {name:'left upper fork',w:[41,32,24,18,12,7,3,1],p:[[85,442],[123,407],[165,415],[204,394],[243,380],[278,343],[319,339],[367,336]]},
  {name:'upper inner vertical',w:[9,7,4,2,1],p:[[278,343],[288,291],[286,246],[273,206],[290,168]]},
  {name:'top right fork',w:[21,16,11,8,5,2],p:[[166,159],[204,103],[232,51],[272,40],[309,92],[350,101]]},
  {name:'top right extension',w:[9,7,4,2,1],p:[[309,92],[362,59],[407,53],[442,15],[470,-20]]},
  {name:'upper right reaching limb',w:[6,4,2,1],p:[[365,336],[421,318],[466,280],[502,237]]},
  {name:'edge left branch',w:[25,18,11,6,2],p:[[-25,541],[13,566],[44,586],[76,567],[117,534]]},
  {name:'top left fine fork',w:[12,9,5,2],p:[[160,190],[126,125],[91,77],[73,17]]},
  {name:'bottom right fine skeleton',w:[6,4,3,1],p:[[750,1170],[682,1150],[641,1101],[613,1072]]},
];
function rng(seed){let s=seed>>>0;return()=>{s=s+0x6d2b79f5|0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function hash(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(16);}
function smooth(points,spacing=12){
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
    const steps=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/spacing));
    for(let j=0;j<steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t;
      out.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)));
    }
  }return [...out,points.at(-1)];
}
function at(points,t){const i=Math.min(points.length-2,Math.floor(t*(points.length-1))),f=t*(points.length-1)-i;return points[i].map((v,k)=>v+(points[i+1][k]-v)*f);}
function world(p,z){return[p[0]*2/WIDTH-1,(HEIGHT/2-p[1])*2/WIDTH,z];}
function noise(x,y,salt=0){
  const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
  const h=(a,b)=>{let n=Math.imul(a+salt,374761393)^Math.imul(b,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
  const u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty);
  const a=h(ix,iy),b=h(ix+1,iy),c=h(ix,iy+1),d=h(ix+1,iy+1);
  return(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function coverage(x,y){
  // The photograph's open cyan channels sit below the two large boughs.
  const hole=(cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)*2);
  return Math.max(.04,Math.min(1,1.12-.88*hole(430,1125,170,225)-.72*hole(500,770,145,150)-.58*hole(700,580,120,110)-.30*hole(120,255,100,160)
    +.24*(noise(x/95,y/110,38)-.5)));
}
export function createGeometry(seed=20261019){
  const data=[],instances=[],random=rng(seed);let leaves=0,stems=0,woodVertices=0;
  const rr=(a,b)=>a+(b-a)*random();
  function vertex(p,n,uv,bend,color,kind){data.push(...p,...n,...uv,...bend,...color,kind);}
  function tube(points,widths,z,color,round=true){
    if(!round){
      for(let i=0;i<points.length-1;i++){
        const a=points[i],b=points[i+1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const corners=[];
        for(const [point,side] of [[a,-1],[a,1],[b,-1],[b,1]]){
          const t=point===a?i/(points.length-1):(i+1)/(points.length-1),w=widths[0]+(widths.at(-1)-widths[0])*t;
          corners.push(world([point[0]-Math.sin(angle)*w*side*.5,point[1]+Math.cos(angle)*w*side*.5],z));
        }
        for(const k of [0,1,2,1,3,2])vertex(corners[k],[0,0,-1],[i/(points.length-1),0],[0,0,0,0],color,0);
      }stems++;return;
    }
    const path=round?smooth(points,9):points,sides=round?8:2;
    function width(t){const i=Math.min(widths.length-2,Math.floor(t*(widths.length-1))),f=t*(widths.length-1)-i;return(widths[i]+(widths[i+1]-widths[i])*f)/WIDTH;}
    function ring(i,k){
      const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
      const a=Math.atan2(-(next[1]-prev[1]),next[0]-prev[0]),angle=k/sides*Math.PI;
      const r=width(i/(path.length-1)),n=[-Math.sin(a)*Math.cos(angle),Math.cos(a)*Math.cos(angle),-Math.sin(angle)];
      const p=world(path[i],z);return{p:p.map((v,c)=>v+n[c]*r),n,uv:[i/(path.length-1),k/sides]};
    }
    for(let i=0;i<path.length-1;i++)for(let k=0;k<sides;k++){
      const a=ring(i,k),b=ring(i,k+1),c=ring(i+1,k),d=ring(i+1,k+1);
      for(const v of [a,b,c,b,d,c])vertex(v.p,v.n,v.uv,[0,0,0,0],color,0);
    }stems++;
  }
  // Draw all authored wood into its own immutable prefix of the mesh.
  BRANCHES.forEach((b,i)=>tube(b.p,b.w,.65+(i%4)*.09,[.23,.25,.14],true));
  woodVertices=data.length/STRIDE;
  function leaf(x,y,z,angle,size,palette,phase){
    const fold=rr(-.20,.20),tilt=rr(-1.1,1.1);
    instances.push(...world([x,y],z),angle,size,tilt,fold,phase,...palette,.25);leaves++;
  }
  function foliageColour(x,y,z){
    // Slow spatial colour families prevent a high-frequency camouflage pattern.
    const raw=.12+.78*noise(x/170,y/190,9)+.15*noise(x/45,y/50,23)+.08*x/WIDTH;
    const value=.5+.5*Math.tanh((raw-.52)*5);
    const dark=[.025,.18,.012],light=[.65,.85,.08];
    return dark.map((v,i)=>v+(light[i]-v)*value);
  }
  function spray(x,y,z,size,count,angle,foreground=false){
    const length=size*count*.31,phase=(z>4.5?.7:z>3.3?2.1:z>2.3?4.2:5.6)+rr(-.06,.06),bend=rr(-.38,.38);
    const points=[];
    for(let i=0;i<=4;i++){
      const t=i/4,a=angle+bend*t;
      points.push([x+Math.cos(a)*length*t,y+Math.sin(a)*length*t]);
    }
    tube(foreground?points:[points[0],points.at(-1)],[foreground?.8:.3,.10],z,[.12,.24,.06],false);
    const colour=foliageColour(x,y,z),variation=rr(.94,1.06);
    for(let i=0;i<count;i++){
      const t=.1+i/count*.9,p=at(points,t),a=angle+bend*t;
      const sz=size*(.75+.25*Math.sin(t*Math.PI))*rr(.72,1.25);
      for(const side of [-1,1]){
        const direction=a+side*rr(.55,1.25),off=side*.5;
        leaf(p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off,z+rr(-.045,.045),direction,sz*1.18,colour.map(v=>v*variation),phase);
      }
    }
  }
  // Far compound sprays form a lace canopy, with authored clear channels.
  // Smaller leaves at greater Z establish scale without a camera-facing photo.
  for(let layer=0;layer<3;layer++){
    const step=[16,23,37][layer];
    for(let y=-35;y<HEIGHT+35;y+=step)for(let x=-35;x<WIDTH+35;x+=step){
      const px=x+rr(-step*.5,step*.5),py=y+rr(-step*.5,step*.5);
      if(random()>coverage(px,py)*[.98,.93,.90][layer])continue;
      const z=[rr(4.7,5.7),rr(3.5,4.5),rr(2.5,3.3)][layer],angle=rr(0,TAU);
      spray(px,py,z,layer===2?rr(9,13):rr(6,10),Math.floor(rr(6,10)),angle);
    }
  }
  // Near foliage follows fine side twigs rooted along the traced limbs.
  BRANCHES.forEach((b,bi)=>{
    if(bi===0)return;
    const path=smooth(b.p,14);
    for(let i=1;i<path.length-1;i++){
      if(random()>.72)continue;
      const t=i/(path.length-1),p=path[i],next=path[i+1],a=Math.atan2(next[1]-p[1],next[0]-p[0]);
      const side=random()<.5?-1:1,branchAngle=a+side*rr(.45,1.25),len=rr(25,85)*(1-.35*t);
      const end=[p[0]+Math.cos(branchAngle)*len,p[1]+Math.sin(branchAngle)*len];
      tube([p,[(p[0]+end[0])*.5+rr(-6,6),(p[1]+end[1])*.5+rr(-6,6)],end],[rr(1.1,2.2),.5,.15],1.6,[.10,.20,.055],false);
      spray(end[0],end[1],1.7,rr(10,17),Math.floor(rr(4,8)),branchAngle,true);
      if(random()<.4)spray(end[0],end[1],2.1,rr(8,13),5,branchAngle+side*.8,true);
    }
  });
  const sourceLeafStart=leaves,sourceVertexStart=data.length/STRIDE;
  const sourceRandom=rng(seed^0x58e2af31),sr=(a,b)=>a+(b-a)*sourceRandom();
  // Source-side foliage lives outside the camera, as Memory's shadow casters
  // do above its ground view. Its actual silhouettes cast broad moving pools
  // onto the pictured canopy. The photographed branch scaffold stays fixed.
  const outside=(p,r=0)=>p[0]-r>1.025||p[1]-r>HALF_HEIGHT+.025;
  for(const [cx,cy,cz] of [[1.65,2.55,6.55],[2.65,2.10,6.65],[1.30,3.45,6.4]]){
    for(let sprayIndex=0;sprayIndex<24;sprayIndex++){
      const angle=sr(0,TAU),length=sr(.30,.85),start=[cx+sr(-.26,.26),cy+sr(-.26,.26)],end=[start[0]+Math.cos(angle)*length,start[1]+Math.sin(angle)*length];
      const phase=1.3+sr(-.04,.04),depth=cz+sr(-.07,.07);
      if(outside(start,.015)&&outside(end,.015)&&(Math.min(start[0],end[0])>1.025||Math.min(start[1],end[1])>HALF_HEIGHT+.025)){
        const toImage=p=>[(p[0]+1)*WIDTH/2,HEIGHT/2-p[1]*WIDTH/2];
        tube([toImage(start),toImage(end)],[2.1,.5],depth,[.16,.23,.09],false);
      }
      for(let station=0;station<7;station++){
        const t=.12+station/7*.85,p=[start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t];
        const size=sr(64,116)*(1-.24*t),radius=size*2/WIDTH;
        if(!outside(p,radius))continue;
        for(const side of [-1,1])leaf((p[0]+1)*WIDTH/2,HEIGHT/2-p[1]*WIDTH/2,depth,(-angle+side*sr(.5,1.15)),size,[.17,.37,.04],phase);
      }
    }
  }
  return{vertices:new Float32Array(data),leafInstances:new Float32Array(instances),stride:STRIDE,leaves,stems,woodVertices,sourceLeafStart,sourceVertexStart,sourceLeaves:leaves-sourceLeafStart,branchHash:hash(JSON.stringify(BRANCHES)),seed,reference:[WIDTH,HEIGHT]};
}
