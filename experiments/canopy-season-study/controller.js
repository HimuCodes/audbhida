(function(){
  'use strict';
  if(!window.SeasonalSheets||!window.SeasonalMaterials||!window.SeasonalScaffold||!window.SeasonalCanopy)return;
  var params=new URLSearchParams(location.search),canvas=document.getElementById('canopy'),stage=document.getElementById('stage');
  var selected=document.getElementById('sheet'),breeze=document.getElementById('breeze'),pauseButton=document.getElementById('pause');
  var paperControl=document.getElementById('paper');paperControl.checked=params.get('paper')!=='0';
  if(!window.SeasonalPaper){paperControl.checked=false;paperControl.closest('.breeze-row').hidden=true;}
  function printLink(){document.getElementById('permalink').href='?seed='+encodeURIComponent(seed)+'&sheet='+sheet.id+'&paper='+(paperControl.checked?'1':'0');}
  var reduced=matchMedia('(prefers-reduced-motion: reduce)'),scene=null,seed='',sheet=null,raf=0,time=0,last=0,phase=0,visible=true,paused=false,disposed=false,frames=0;
  function newSeed(){var a=new Uint32Array(2);crypto.getRandomValues(a);return Array.from(a,function(n){return n.toString(16).padStart(8,'0');}).join('').toUpperCase();}
  function fresh(){
    var previous;try{previous=sessionStorage.getItem('audbhida-sheet-last');}catch{}
    var candidate=newSeed();
    for(var i=0;i<10&&SeasonalSheets.choose(candidate).id===previous;i++)candidate=newSeed();
    return candidate;
  }
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;phase=0;}
  function active(){return!disposed&&breeze.checked&&!paused&&!reduced.matches&&!document.hidden&&visible;}
  function loop(now){
    raf=0;if(!active())return;
    if(!last)last=now;
    var delta=Math.min(100,now-last);last=now;time+=delta/1000;phase+=delta;
    if(phase>=1000/30){phase%=1000/30;scene.render(time,.35);frames++;}
    raf=requestAnimationFrame(loop);
  }
  function sync(){stop();pauseButton.hidden=!breeze.checked;pauseButton.textContent=paused?'Resume':'Pause';if(active())raf=requestAnimationFrame(loop);}
  function draw(){if(!scene)return;scene.render(time,breeze.checked&&!reduced.matches?.35:0);frames++;}
  function resize(){if(!scene)return;scene.resize(stage.clientWidth,devicePixelRatio);draw();}
  function load(nextSeed,forcedSheet){
    stop();if(scene)scene.dispose();
    seed=String(nextSeed).slice(0,64);sheet=SeasonalSheets.byId(forcedSheet)||SeasonalSheets.choose(seed);time=0;
    scene=SeasonalCanopy.create(canvas,seed,sheet);if(!scene)return;
    scene.setPaper(paperControl.checked);
    selected.value=sheet.id;document.getElementById('sheet-name').textContent=sheet.name;document.getElementById('sheet-heading').textContent=sheet.name;document.getElementById('mood').textContent=sheet.mood+'.';document.getElementById('seed-label').textContent=seed;
    printLink();
    canvas.setAttribute('aria-label',sheet.name+': illustrated branches with '+sheet.mood+'. Seed '+seed+'.');stage.style.background=sheet.palette.skyTop;
    canvas.hidden=false;document.getElementById('print').hidden=true;document.getElementById('controls').hidden=false;resize();sync();
    try{sessionStorage.setItem('audbhida-sheet-last',sheet.id);}catch{}
    document.getElementById('status').textContent=sheet.name+'. New print, seed '+seed+'.';
  }
  SeasonalSheets.all().forEach(function(s){var option=document.createElement('option');option.value=s.id;option.textContent=s.name+(s.id==='signal-rare'?' · rare':'');selected.append(option);});
  document.getElementById('new-sheet').addEventListener('click',function(){load(fresh());});
  selected.addEventListener('change',function(){load(seed,selected.value);});
  breeze.addEventListener('change',function(){paused=false;draw();sync();});
  paperControl.addEventListener('change',function(){scene.setPaper(paperControl.checked);printLink();draw();});
  pauseButton.addEventListener('click',function(){paused=!paused;sync();});
  function onVisibility(){sync();}
  function onMotion(){draw();sync();}
  document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener('change',onMotion);
  var observer=new ResizeObserver(resize);observer.observe(stage);
  var intersection=new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;sync();});intersection.observe(stage);
  function dispose(){if(disposed)return;disposed=true;stop();observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',onMotion);if(scene)scene.dispose();}
  window.addEventListener('pagehide',function(e){if(e.persisted)stop();else dispose();});window.addEventListener('pageshow',function(e){if(e.persisted)sync();});
  load(params.get('seed')||fresh(),params.get('sheet'));
  if(params.has('inspect'))window.seasonStudy={
    load:load,render:function(at,wind){stop();paused=true;time=Math.max(0,Number(at)||0);scene.render(time,wind||0);},
    setPaper:function(on){paperControl.checked=Boolean(on);scene.setPaper(on);printLink();draw();},
    get state(){return Object.assign(scene.info(),{time:time,frames:frames,animating:Boolean(raf),reduced:reduced.matches,paused:paused});},
    attachmentError:function(){return scene.attachmentError();},layout:function(){return scene.layout();},dispose:dispose
  };
})();
