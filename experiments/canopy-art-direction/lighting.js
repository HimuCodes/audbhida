/* Illustrated sun and surface colour: stable pose proxies and contact tone.
   No projected shadows, transmission or draw-time pixel reads. */
(function(root){
  'use strict';
  var length=Math.hypot(-.55,-.84,.72);
  var sun=Object.freeze({x:-.55/length,y:-.84/length,z:.72/length});
  var sunSource=Object.freeze({x:232,y:154,radius:12,haloRadius:125});
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
  function rgb(hex){var n=parseInt(hex.slice(1),16);return[n>>16,(n>>8)&255,n&255];}
  function colour(base,target,mix,gain){
    var c=rgb(base);return 'rgb('+c.map(function(v,i){return Math.round(clamp(v*gain*(1-mix)+target[i]*mix,0,255));}).join(',')+')';
  }
  function create(atlas){
    var variants={g:[],r:[]},cachedSprites=0,cachePixels=0;
    function tones(sp,flower){
      var pixels=sp.c.getContext('2d').getImageData(0,0,sp.c.width,sp.c.height);
      var result=[];
      var recipes=flower?
        [[.88,.91,.96,0,0,2],[.94,.96,.985,0,0,1],[1,1,1,0,0,0],[1,.997,.99,0,0,0],[1,1,.98,0,0,0]]:
        [[.78,.83,.88,0,1,4],[.89,.93,.96,0,0,2],[1,1,1,0,0,0],[1,1.01,.96,6,3,0],[1.01,1.03,.92,11,6,0]];
      for(var tone=0;tone<5;tone++){
        var c=document.createElement('canvas');c.width=sp.c.width;c.height=sp.c.height;
        var g=c.getContext('2d'),image=g.createImageData(c.width,c.height),r=recipes[tone];
        var scale=c.width/sp.w;
        for(var p=0;p<pixels.data.length;p+=4){
          var x=(p/4%c.width)/scale-sp.ox,y=Math.floor(p/4/c.width)/scale-sp.oy;
          // A small attachment mark, bounded inside the original material mask.
          var contact=1-.09*Math.exp(-((x-1)*(x-1)+y*y)/8);
          for(var channel=0;channel<3;channel++)image.data[p+channel]=clamp((pixels.data[p+channel]*r[channel]+r[channel+3])*contact,0,255);
          image.data[p+3]=pixels.data[p+3];
        }
        g.putImageData(image,0,0);result.push({c:c,w:sp.w,h:sp.h,ox:sp.ox,oy:sp.oy});
        cachedSprites++;cachePixels+=c.width*c.height;
      }
      return result;
    }
    atlas.leaves.forEach(function(sp){variants.g.push(tones(sp,false));});
    atlas.flowers.forEach(function(sp){variants.r.push(tones(sp,true));});
    var wood=new Map();
    function woodPalette(base){
      if(!wood.has(base))wood.set(base,{shade:colour(base,[56,71,81],.08,.86),body:colour(base,[78,92,100],.035,1),edge:colour(base,[130,122,99],.06,.98)});
      return wood.get(base);
    }
    return Object.freeze({
      drawSun:function(ctx,scale){
        var s=sunSource;ctx.save();ctx.setTransform(scale,0,0,scale,0,0);
        // Foreground plants are drawn afterwards and cover the source naturally.
        var halo=ctx.createRadialGradient(s.x,s.y,s.radius*.65,s.x,s.y,s.haloRadius);
        halo.addColorStop(0,'rgba(255,242,202,.62)');
        halo.addColorStop(.16,'rgba(255,230,172,.29)');
        halo.addColorStop(.42,'rgba(255,229,176,.09)');
        halo.addColorStop(1,'rgba(255,232,192,0)');
        ctx.fillStyle=halo;ctx.fillRect(s.x-s.haloRadius,s.y-s.haloRadius,s.haloRadius*2,s.haloRadius*2);
        var core=ctx.createRadialGradient(s.x-2,s.y-2,1,s.x,s.y,s.radius);
        core.addColorStop(0,'#fffdf1');core.addColorStop(.78,'#fff9df');core.addColorStop(1,'#ffe9b7');
        ctx.fillStyle=core;ctx.beginPath();ctx.arc(s.x,s.y,s.radius,0,Math.PI*2);ctx.fill();ctx.restore();
      },
      organ:function(kind,index,facing,crowding){
        var exposure=clamp(.10+.95*Math.max(0,facing)-crowding*.18,0,1);
        return variants[kind][index][Math.round(exposure*4)];
      },
      wood:function(ctx,branch){
        var b=branch,colours=woodPalette(b.color);ctx.lineCap='round';ctx.lineJoin='round';
        // Preserve the accepted constant-width stroke coverage on fine twigs.
        if(Math.abs(b.w[0]-b.w[b.n-1])<1){
          ctx.strokeStyle=colours.body;ctx.lineWidth=(b.w[0]+b.w[b.n-1])*.5;
          ctx.beginPath();ctx.moveTo(b.wx[0],b.wy[0]);
          for(var node=1;node<b.n;node++)ctx.lineTo(b.wx[node],b.wy[node]);
          ctx.stroke();return;
        }
        for(var i=0;i<b.len.length;i++){
          var width=(b.w[i]+b.w[i+1])*.5,angle=b.wa[i];
          var previous=b.wa[Math.max(0,i-1)],next=b.wa[Math.min(b.len.length-1,i+1)];
          var nx=Math.sin(previous)+2*Math.sin(angle)+Math.sin(next),ny=-Math.cos(previous)-2*Math.cos(angle)-Math.cos(next);
          var norm=Math.hypot(nx,ny);nx/=norm;ny/=norm;
          var exposure=nx*sun.x+ny*sun.y;
          if(exposure<0){nx=-nx;ny=-ny;exposure=-exposure;}
          var mx=(b.wx[i]+b.wx[i+1])*.5,my=(b.wy[i]+b.wy[i+1])*.5;
          if(width<2.5)ctx.strokeStyle=colours.body;
          else{
            var gradient=ctx.createLinearGradient(mx-nx*width*.5,my-ny*width*.5,mx+nx*width*.5,my+ny*width*.5);
            gradient.addColorStop(0,colours.shade);gradient.addColorStop(.30,colours.body);gradient.addColorStop(.64,colours.body);
            gradient.addColorStop(.84,colour(b.color,[170,146,104],.045+.105*exposure,1));
            gradient.addColorStop(1,colours.edge);ctx.strokeStyle=gradient;
          }
          ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(b.wx[i],b.wy[i]);ctx.lineTo(b.wx[i+1],b.wy[i+1]);ctx.stroke();
        }
      },
      info:Object.freeze({sun:sun,sunSource:sunSource,cachedSprites:cachedSprites,cachePixels:cachePixels,cacheBytes:cachePixels*4,tones:5})
    });
  }
  root.CanopyLight=Object.freeze({create:create,sun:sun});
})(globalThis);
