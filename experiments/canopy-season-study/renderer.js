/* One Canvas2D renderer; no optical buffers, readback or audio dependency. */
(function(root){
  'use strict';
  var W=900,H=1200,TAU=Math.PI*2;
  function random(seed){return function(){seed=seed+0x6D2B79F5|0;var t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function mix(a,b,t){var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return'rgb('+[16,8,0].map(function(s){var u=x>>s&255,v=y>>s&255;return Math.round(u+(v-u)*t);}).join(',')+')';}
  function create(canvas,seed,sheet){
    var ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return null;
    var numberSeed=SeasonalSheets.hashSeed(seed),model=SeasonalScaffold.create(numberSeed),groups=model.groups,branches=model.branches;
    var S=1,atlas=null,sky=document.createElement('canvas'),paper=root.SeasonalPaper?root.SeasonalPaper.create(seed):null,paperEnabled=true,stats={frames:0,cpuSamples:[],width:0,height:0,bytes:0,sprites:0,drawnOrgans:0,seed:seed,sheet:sheet.id};
    var allOrgans=[];
    branches.forEach(function(b){b.color=b.depth>1?sheet.palette.twig:sheet.palette.wood;b.hiColor=sheet.palette.woodLight;});
    groups.forEach(function(group,groupIndex){
      var original=group.leaves.slice(),retained=[];
      original.forEach(function(leaf,ordinal){
        var rng=random(numberSeed^Math.imul(leaf.b.id+1,0x45d9f3b)^Math.imul(ordinal+1,0x27d4eb2d));
        var visible=rng(),stage=rng(),terminal=leaf.node===leaf.b.n-1;
        leaf.along=terminal?1:.50+rng()*.48;
        leaf.off+=(rng()-.5)*.3;
        leaf.size*=.88+rng()*.24;
        if(leaf.kind==='g'){
          var pose=rng();
          leaf.si=(ordinal%8)*3+(pose<.78?0:pose<.93?1:2);
          if(visible<sheet.density.upperLeaves)retained.push(leaf);
          // Flower decisions use the original organ address, never the thinned list.
          if(rng()<.30*sheet.density.upperFlowers){
            retained.push({b:leaf.b,node:leaf.node,along:leaf.along,off:leaf.off+.45,size:leaf.size*(1.12+rng()*.32),kind:'r',si:stage<.10?16+Math.floor(rng()*4):stage<.22?12+Math.floor(rng()*4):stage>.88?20+Math.floor(rng()*4):Math.floor(rng()*12),ph:leaf.ph,f:leaf.f,amp:leaf.amp*.5});
          }
        }else if(visible<sheet.density.lowerFlowers){
          leaf.si=stage<.16?16+Math.floor(rng()*4):stage<.30?12+Math.floor(rng()*4):stage>.88?20+Math.floor(rng()*4):Math.floor(rng()*12);
          leaf.size*=1.18;
          retained.push(leaf);
        }
      });
      group.leaves=retained;allOrgans.push.apply(allOrgans,retained);
    });
    function pose(time,strength){
      for(var bi=0;bi<branches.length;bi++){
        var b=branches[bi];
        if(!strength){for(var z=0;z<b.n;z++){b.wx[z]=b.rx[z];b.wy[z]=b.ry[z];if(z<b.n-1)b.wa[z]=b.ang[z];}continue;}
        var x=b.parent?b.parent.wx[b.pNode]:b.rx[0],y=b.parent?b.parent.wy[b.pNode]:b.ry[0];
        var ref=b.parent?b.parent.wa[Math.min(b.pNode,b.parent.wa.length-1)]:0;
        b.wx[0]=x;b.wy[0]=y;
        var force=strength*(.55*Math.sin(time*.65+b.rx[0]*.003+b.ry[0]*.002)+.17*Math.sin(time*1.12+b.ph));
        var compliance=b.w[0]>14?.002:b.flex;
        for(var i=0;i<b.len.length;i++){
          var u=(i+1)/b.len.length;
          var bend=Math.max(-.025,Math.min(.025,compliance*.0018*b.len[i]*force*(.25+.75*u*u)));
          var a=ref+b.rel[i]+bend;b.wa[i]=a;ref=a;x+=Math.cos(a)*b.len[i];y+=Math.sin(a)*b.len[i];b.wx[i+1]=x;b.wy[i+1]=y;
        }
      }
    }
    function makeSprite(w,h,ox,oy,draw){
      var scale=Math.min(2,Math.max(1,S*2.2)),c=document.createElement('canvas');
      c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale);
      var g=c.getContext('2d');g.scale(scale,scale);g.translate(ox,oy);draw(g);
      return{c:c,w:w,h:h,ox:ox,oy:oy};
    }
    function paintSky(){
      sky.width=canvas.width;sky.height=canvas.height;
      var g=sky.getContext('2d'),rng=random(numberSeed^0x61a95e);
      g.fillStyle=sheet.palette.skyTop;g.fillRect(0,0,sky.width,sky.height);g.scale(S,S);
      // Broad, directional paint shapes are baked once. These are not pixel grain.
      g.fillStyle=sheet.palette.skyBottom;g.globalAlpha=sheet.id==='night-bloom'?.018:.035;
      for(var i=0;i<18;i++){
        var x=-150+rng()*1050,y=rng()*H,w=180+rng()*280,h=16+rng()*28,bend=(rng()-.5)*90;
        var angle=-.34+.32*Math.sin(y/H*3.1)+.16*Math.cos(x/W*2);
        g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w*.28,bend,w*.7,-bend*.5,w,h*.3);
        g.lineTo(w*.92,h);g.bezierCurveTo(w*.62,h-bend*.4,w*.22,h+bend*.5,5,h*.65);g.closePath();g.fill();g.restore();
      }
      g.globalAlpha=1;
    }
    function drawWood(group){
      ctx.setTransform(S,0,0,S,0,0);ctx.lineCap='round';ctx.lineJoin='round';
      group.branches.forEach(function(b){
        var n=b.n-1;
        ctx.strokeStyle=b.color;
        if(Math.abs(b.w[0]-b.w[n])<1){
          ctx.lineWidth=(b.w[0]+b.w[n])*.5;ctx.beginPath();ctx.moveTo(b.wx[0],b.wy[0]);
          for(var j=1;j<=n;j++)ctx.lineTo(b.wx[j],b.wy[j]);ctx.stroke();
        }else{
          for(var i=0;i<n;i++){ctx.lineWidth=(b.w[i]+b.w[i+1])*.5;ctx.beginPath();ctx.moveTo(b.wx[i],b.wy[i]);ctx.lineTo(b.wx[i+1],b.wy[i+1]);ctx.stroke();}
        }
        if(b.hi&&b.w[0]>=7){
          ctx.strokeStyle=mix(sheet.palette.wood,sheet.palette.woodLight,.26);
          for(var j=0;j<n;j++){
            var aj=b.wa[j],njx=Math.sin(aj),njy=-Math.cos(aj),wj=(b.w[j]+b.w[j+1])*.5;
            if(njy>0){njx=-njx;njy=-njy;}
            var oj=wj*(.12+.035*Math.sin(j*.47+b.ph));
            ctx.lineWidth=wj*(.30+.07*Math.sin(j*.73+b.ph));ctx.beginPath();ctx.moveTo(b.wx[j]+njx*oj,b.wy[j]+njy*oj);ctx.lineTo(b.wx[j+1]+njx*oj,b.wy[j+1]+njy*oj);ctx.stroke();
          }
          ctx.strokeStyle=b.hiColor;
          for(var k=0;k<n;k++){
            if(Math.sin(k*1.67+b.ph)+Math.sin(k*.37)>.85)continue;
            var angle=b.wa[k],nx=Math.sin(angle),ny=-Math.cos(angle);if(ny>0){nx=-nx;ny=-ny;}
            var width=(b.w[k]+b.w[k+1])*.5,offset=width*(.17+.055*Math.sin(k*1.7+b.ph));
            var dx=b.wx[k+1]-b.wx[k],dy=b.wy[k+1]-b.wy[k];
            ctx.lineWidth=Math.max(.5,width*(.045+.015*Math.sin(k+b.ph)));ctx.beginPath();ctx.moveTo(b.wx[k]+dx*.08+nx*offset,b.wy[k]+dy*.08+ny*offset);ctx.quadraticCurveTo(b.wx[k]+dx*.45+nx*(offset+width*.025),b.wy[k]+dy*.45+ny*(offset+width*.025),b.wx[k+1]+nx*offset,b.wy[k+1]+ny*offset);ctx.stroke();
          }
          // Short curved bark marks describe the limb's turn rather than outlining it.
          ctx.strokeStyle=sheet.palette.twig;ctx.globalAlpha=.70;
          for(var m=1;m<n;m+=3){
            var a=b.wa[m],tx=Math.cos(a),ty=Math.sin(a),normalX=-ty,normalY=tx,w=b.w[m],cx=b.wx[m],cy=b.wy[m];
            ctx.lineWidth=Math.max(.7,w*.032);ctx.beginPath();ctx.moveTo(cx+normalX*w*.31,cy+normalY*w*.31);ctx.quadraticCurveTo(cx+tx*w*.17,cy+ty*w*.17,cx-normalX*w*.27+tx*w*.09,cy-normalY*w*.27+ty*w*.09);ctx.stroke();
          }
          ctx.globalAlpha=1;
        }
      });
    }
    function drawOrgans(group,time,strength){
      for(var i=0;i<group.leaves.length;i++){
        var leaf=group.leaves[i],b=leaf.b,prev=Math.max(0,leaf.node-1),along=leaf.along;
        var x=b.wx[prev]+(b.wx[leaf.node]-b.wx[prev])*along,y=b.wy[prev]+(b.wy[leaf.node]-b.wy[prev])*along;
        if(x<-40||x>W+40||y<-40||y>H+40)continue;
        var angle=b.wa[Math.min(prev,b.wa.length-1)]+leaf.off+Math.sin(time*(1.3+leaf.f)+leaf.ph)*strength*.055;
        var sprite=(leaf.kind==='g'?atlas.leaves:atlas.flowers)[leaf.si],ca=Math.cos(angle)*leaf.size,sa=Math.sin(angle)*leaf.size;
        ctx.setTransform(S*ca,S*sa,-S*sa,S*ca,S*x,S*y);ctx.drawImage(sprite.c,-sprite.ox,-sprite.oy,sprite.w,sprite.h);
      }
    }
    function render(time,strength){
      var started=performance.now();pose(time,strength);ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(sky,0,0);
      groups.forEach(function(group){drawWood(group);drawOrgans(group,time,strength);});
      if(paperEnabled&&paper)paper.draw(ctx,canvas.width,canvas.height,sheet.id==='night-bloom');
      stats.frames++;stats.cpuSamples.push(performance.now()-started);if(stats.cpuSamples.length>180)stats.cpuSamples.shift();
    }
    function resize(width,dpr){
      var backing=Math.max(1,Math.min(960,Math.round(width*Math.min(dpr||1,1.5))));
      if(canvas.width===backing&&atlas)return;
      canvas.width=backing;canvas.height=Math.round(backing*H/W);S=backing/W;
      if(atlas)atlas.leaves.concat(atlas.flowers,atlas.petals).forEach(function(s){s.c.width=s.c.height=0;});
      atlas=SeasonalMaterials.createAtlas(makeSprite,sheet.palette);paintSky();if(paper)paper.resize(canvas.width,canvas.height);
      var sprites=atlas.leaves.concat(atlas.flowers,atlas.petals),atlasBytes=sprites.reduce(function(n,s){return n+s.c.width*s.c.height*4;},0);
      stats.width=canvas.width;stats.height=canvas.height;stats.sprites=sprites.length;stats.skyBytes=sky.width*sky.height*4;stats.paperBytes=paper?paper.info().bytes:0;stats.bytes=canvas.width*canvas.height*4+stats.skyBytes+atlasBytes+stats.paperBytes;stats.drawnOrgans=allOrgans.length;
    }
    function info(){
      var sorted=stats.cpuSamples.slice().sort(function(a,b){return a-b;});
      return Object.assign({},stats,{cpuSamples:undefined,paper:paper?Object.assign({enabled:paperEnabled},paper.info()):{enabled:false,bytes:0},branches:branches.length,segments:branches.reduce(function(n,b){return n+b.len.length;},0),cpuP50:sorted[Math.floor(sorted.length*.5)]||0,cpuP95:sorted[Math.floor(sorted.length*.95)]||0,poseBytes:branches.reduce(function(n,b){return n+b.wx.byteLength+b.wy.byteLength+b.wa.byteLength;},0)});
    }
    function attachmentError(){return branches.reduce(function(max,b){return b.parent?Math.max(max,Math.hypot(b.wx[0]-b.parent.wx[b.pNode],b.wy[0]-b.parent.wy[b.pNode])):max;},0);}
    function dispose(){if(atlas)atlas.leaves.concat(atlas.flowers,atlas.petals).forEach(function(s){s.c.width=s.c.height=0;});sky.width=sky.height=0;if(paper)paper.dispose();atlas=null;stats.cpuSamples=[];}
    return{render:render,resize:resize,info:info,dispose:dispose,setPaper:function(on){paperEnabled=Boolean(on);},attachmentError:attachmentError,layout:function(){return branches.map(function(b){return[b.parent?b.parent.id:-1,b.pNode,b.rx,b.ry];});}};
  }
  root.SeasonalCanopy=Object.freeze({create:create});
})(globalThis);
