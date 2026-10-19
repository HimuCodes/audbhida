/* One analytic spatial field for branches, attached leaves and flowers. */
(function(root){
  'use strict';
  var clamp=function(value,lo,hi){return Math.max(lo,Math.min(hi,value));};
  function smooth(a,b,value){var x=clamp((value-a)/(b-a),0,1);return x*x*(3-2*x);}
  function create(seed){
    var phase=((seed>>>0)%65521)/65521*Math.PI*2,gusts=[];
    function envelope(age){return age<0||age>=3.8?0:smooth(0,.22,age)*(1-smooth(.22,3.8,age));}
    return Object.freeze({
      sample:function(x,y,time,strength){
        var force=strength*(.18+.50*Math.sin(time*.62-x*.004+y*.0017+phase)+.20*Math.sin(time*1.13-x*.002+y*.0027+phase*.7));
        for(var i=0;i<gusts.length;i++){
          var gust=gusts[i],age=time-gust.at,weight=envelope(age);
          if(!weight)continue;
          var dx=x-(gust.x+age*70),dy=y-gust.y;
          force+=gust.energy*weight*Math.exp(-(dx*dx+dy*dy)/(300*300));
        }
        return clamp(force,-2.5,2.5);
      },
      disturb:function(x,y,time,energy){
        gusts=gusts.filter(function(gust){return time-gust.at<3.8;});
        gusts.push({x:clamp(x,0,900),y:clamp(y,0,1200),at:time,energy:clamp(energy,0,1.1)});
        if(gusts.length>4)gusts.shift();
      },
      clear:function(){gusts=[];},
      count:function(time){return gusts.filter(function(gust){return time>=gust.at&&time-gust.at<3.8;}).length;}
    });
  }
  root.CanopyWind=Object.freeze({create:create});
})(globalThis);
