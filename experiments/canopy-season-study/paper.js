/* Original seeded paper tooth. Generated on resize; fixed to the sheet in motion. */
(function(root){
  'use strict';
  function random(seed){return function(){seed=seed+0x6D2B79F5|0;var t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function create(seed){
    var canvas=document.createElement('canvas'),builds=0,signature=0,edgePaths=[],generationMs=0,generationScratchBytes=0;
    var seedValue=SeasonalSheets.hashSeed(seed)^0x70617072;
    function field(cols,rows,rng){var data=new Float32Array(cols*rows);for(var i=0;i<data.length;i++)data[i]=rng()*2-1;return{cols:cols,rows:rows,data:data};}
    function sample(grid,x,y){
      var ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
      var x1=Math.min(ix+1,grid.cols-1),y1=Math.min(iy+1,grid.rows-1),d=grid.data;
      var a=d[iy*grid.cols+ix],b=d[iy*grid.cols+x1],c=d[y1*grid.cols+ix],e=d[y1*grid.cols+x1];
      return(a+(b-a)*fx)*(1-fy)+(c+(e-c)*fx)*fy;
    }
    // Three overlapping quiet ragged edges, never a blurred vignette.
    [3.2,6.2,10].forEach(function(inset,level){
      var rng=random(seedValue^Math.imul(level+1,0x45d9f3b)),p=new Path2D();p.rect(0,0,900,1200);
      var phase=rng()*Math.PI*2;
      function edge(at){return Math.max(.15,inset*(.55+.55*Math.sin(at*.024+phase)+.18*Math.sin(at*.008+phase*2))+(rng()-.5)*1.4);}
      var points=[],step=18;
      for(var x=0;x<=900;x+=step)points.push([x,edge(x)]);
      for(var y=0;y<=1200;y+=step)points.push([900-edge(y+1000),y]);
      for(var x2=900;x2>=0;x2-=step)points.push([x2,1200-edge(x2+2200)]);
      for(var y2=1200;y2>=0;y2-=step)points.push([edge(y2+3200),y2]);
      p.moveTo(points[0][0],points[0][1]);for(var k=1;k<points.length;k++)p.lineTo(points[k][0],points[k][1]);p.closePath();edgePaths.push(p);
    });
    function resize(width,height){
      if(canvas.width===width&&canvas.height===height&&builds)return;
      var started=performance.now();
      canvas.width=width;canvas.height=height;
      var ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height),pixels=image.data,rng=random(seedValue);
      var broad=field(24,32,rng),tooth=field(322,430,rng),hash=2166136261;
      for(var y=0;y<height;y++){
        var vy=y/height*1200;
        for(var x=0;x<width;x++){
          var vx=x/width*900,index=(y*width+x)*4;
          var value=Math.round(128+sample(broad,vx/40,vy/40)*4+sample(tooth,vx/2.82,vy/2.82)*18+(rng()-.5)*5);
          pixels[index]=pixels[index+1]=pixels[index+2]=value;pixels[index+3]=255;
          hash=Math.imul(hash^value,16777619);
        }
      }
      ctx.putImageData(image,0,0);
      // Sparse short fibres; the field above carries most of the tactile value.
      ctx.save();ctx.scale(width/900,height/1200);ctx.lineWidth=.35;ctx.lineCap='round';
      for(var f=0;f<1250;f++){
        var px=rng()*900,py=rng()*1200,length=.8+rng()*3.5;
        ctx.strokeStyle=f%2?'rgba(255,255,255,.10)':'rgba(0,0,0,.10)';ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+length,py+(rng()-.5)*length*.55);ctx.stroke();
      }
      ctx.restore();signature=hash>>>0;generationScratchBytes=pixels.byteLength+broad.data.byteLength+tooth.data.byteLength;generationMs=performance.now()-started;builds++;
    }
    function draw(ctx,width,height,dark){
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=dark?.24:.40;ctx.drawImage(canvas,0,0,width,height);
      ctx.globalCompositeOperation='source-over';ctx.setTransform(width/900,0,0,height/1200,0,0);ctx.fillStyle=dark?'#abb3bf':'#f8f7f5';
      for(var i=2;i>=0;i--){ctx.globalAlpha=(dark?[.18,.06,.02]:[.68,.18,.06])[i];ctx.fill(edgePaths[i],'evenodd');}
      ctx.restore();
    }
    return{resize:resize,draw:draw,dispose:function(){canvas.width=canvas.height=0;},info:function(){return{bytes:canvas.width*canvas.height*4,builds:builds,signature:signature,edgeContours:edgePaths.length,generationMs:generationMs,generationScratchTypedBytes:generationScratchBytes};}};
  }
  root.SeasonalPaper=Object.freeze({create:create});
})(globalThis);
