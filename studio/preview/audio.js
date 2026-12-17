/* One local score per scene. Try the title music at startup and retry on input.
   Consumers supply a cue name, never a DOM node or an answer key. */
(function(root){
  'use strict';
  const app=!!document.getElementById('root');
  const folder=app?'/studio/preview/audio/':'audio/';
  const key=app?'mathstudio.app.1:mix':'mathstudio.audio.1', tracks=root.StudioScore.tracks;
  const defaults={music:36,effects:60,muted:false};
  let prefs={...defaults}, persistent=true;
  const valid=n=>Number.isFinite(n)&&n>=0&&n<=100;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved){
      for(const name of ['music','effects'])if(valid(saved[name]))prefs[name]=saved[name];
      prefs.muted=saved.muted===true;
    }else prefs.muted=app?localStorage.getItem('mathstudio.app.1:muted')==='true':
      JSON.parse(localStorage.getItem('mathstudio.art-preview.1'))?.muted===true;
  }catch{persistent=false}
  const Ctx=root.AudioContext||root.webkitAudioContext;
  let ctx,music,fx,master,playing=null,loading='',generation=0,scene='campus';
  let failed=!Ctx,paused=!!document.hidden,narration=false,brief=0,watchdog=0;
  let locked=true;
  const files=root.StudioAudioMap,encoded=root.StudioAudioClips;
  const prepared=!!encoded||location.protocol==='https:'||location.protocol==='http:';
  let samples=null,pending=false;
  async function decode(id){
    let bytes;
    if(encoded){
      const raw=atob(encoded[id]);
      const data=new Uint8Array(raw.length);
      for(let n=0;n<raw.length;n++)data[n]=raw.charCodeAt(n);
      bytes=data.buffer;
    }else{
      const res=await fetch(folder+id+'.mp3');
      if(!res.ok)throw Error('Missing '+id);
      bytes=await res.arrayBuffer();
    }
    return ctx.decodeAudioData(bytes);
  }
  function preload(){
    if(!prepared||pending||!files)return;
    pending=true;
    decode('effects').then(b=>{samples=b}).catch(()=>{});
  }
  const bank=new Map(),live=new Set(),positions=new Map();
  const status=()=>({...prefs,available:!failed,persistent,scene,track:tracks[scene].title,
    playing:playing?.id||'',loading,narration,paused:paused||document.hidden});
  function ease(gain,to,seconds=.019){
    const p=gain.gain, t=ctx.currentTime;
    p.setTargetAtTime(to,t,seconds);
  }
  function volume(){
    if(!ctx)return;
    ease(master,prefs.muted||paused||document.hidden?0:1,.006);
    const duck=narration?.13:brief?.41:1;
    ease(music,prefs.music*.008*duck,duck<1?.035:.102);
    ease(fx,prefs.effects*.008*(narration?.34:1));
  }
  function lift(ms){
    clearTimeout(brief);
    brief=setTimeout(()=>{brief=0;volume()},ms);
    volume();
  }
  function speaking(value){
    clearTimeout(watchdog);narration=!!value;
    if(narration)watchdog=setTimeout(()=>speaking(false),60000);
    volume();
  }
  function ready(){
    if(ctx?.state!=='running'||paused||document.hidden||prefs.muted)return;
    locked=false;
    if(prefs.effects)preload();
    select();
  }
  function enable(gesture=false){
    if(failed||document.hidden||paused)return;
    // The first click's cue can be scheduled while resume() is still pending.
    if(gesture)locked=false;
    if(prefs.muted||!(prefs.music||prefs.effects))return;
    try{
      if(!ctx){
        ctx=new Ctx();
        master=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();
        music.connect(master);fx.connect(master);
        // This compressor only catches exceptional peaks from repeated commands.
        if(ctx.createDynamicsCompressor){
          const limiter=ctx.createDynamicsCompressor();
          limiter.threshold.value=-5;limiter.ratio.value=14;
          limiter.knee.value=2;limiter.attack.value=.001;limiter.release.value=.09;
          master.connect(limiter).connect(ctx.destination);
        }else master.connect(ctx.destination);
        music.gain.value=prefs.music*.008;fx.gain.value=prefs.effects*.008;
        ctx.addEventListener('statechange',ready);
        volume();
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted'){
        // A browser may leave the initial promise pending until a user gesture.
        // Always retry synchronously inside that gesture on the same context.
        ctx.resume().then(ready,()=>{});
      }else ready();
    }catch{
      // Some browsers restrict construction itself until the first gesture.
      if(gesture)failed=true;
    }
  }
  function buffer(pcm){
    const b=ctx.createBuffer(2,pcm.left.length,pcm.rate);
    b.getChannelData(0).set(pcm.left);b.getChannelData(1).set(pcm.right);
    return b;
  }
  function leave(seconds){
    const p=playing;
    if(!p)return;
    playing=null;
    const now=ctx.currentTime;
    positions.set(p.id,(now-p.start+p.offset)%p.duration);
    ease(p.fade,0,seconds/5);
    p.source.stop(now+seconds);
  }
  function begin(id,b,region){
    const source=ctx.createBufferSource(),fade=ctx.createGain();
    source.buffer=b;source.loop=true;
    const first=region?region.start/files.rate:0;
    const duration=region?region.count/files.rate:b.duration;
    source.loopStart=first;source.loopEnd=first+duration;
    source.connect(fade).connect(music);
    fade.gain.value=0;
    const start=ctx.currentTime,offset=positions.get(id)||0;
    leave(.48);
    source.onended=()=>{source.disconnect();fade.disconnect()};
    playing={source,fade,start,id,offset,duration};
    ease(fade,1,.122);source.start(start,first+offset);
  }
  function stopScore(){
    generation++;loading='';leave(.072);
  }
  function select(){
    if(ctx?.state!=='running'||failed||locked||paused||document.hidden||prefs.muted||!prefs.music)return;
    if(loading===scene)return;
    if(playing?.id===scene){if(loading){generation++;loading=''}return}
    const token=++generation,id=scene;
    loading=id;
    // Work in slices, keeping the current track until its replacement is ready.
    const render=root.StudioInstruments.render(id);
    function pump(){
      if(token!==generation)return;
      try{
        const end=performance.now()+7;
        do{
          const step=render.next();
          if(step.done){loading='';begin(id,buffer(step.value));return}
        }while(performance.now()<end);
        setTimeout(pump,0);
      }catch(err){
        loading='';leave(.12);console.warn('Music unavailable',id,err);
      }
    }
    if(prepared&&files?.loops[id]){
      decode(id).then(b=>{
        if(generation!==token)return;
        const region=files.loops[id];
        if(b.duration<(region.start+region.count)/files.rate)throw Error('Short file');
        begin(id,b,region);loading='';
      }).catch(()=>{if(generation===token)setTimeout(pump,0)});
    }else setTimeout(pump,0);
  }
  function room(id){
    if(!Object.hasOwn(tracks,id))return;
    scene=id;select();
  }
  function cut(channel){
    if(!channel||channel.stopped)return;
    channel.stopped=true;
    ease(channel.fade,0,.007);channel.source.stop(ctx.currentTime+.04);
    live.delete(channel);
  }
  // A fingertip compresses, then settles into a softer thump. Render this
  // short mono sample locally so the first press needn't wait for an MP3.
  function gloveBuffer(){
    const rate=32000,b=ctx.createBuffer(1,Math.round(.072*rate),rate);
    const data=b.getChannelData(0),random=root.StudioScore.random(58);
    let fast=0,slow=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate;
      fast+=.47*(random()*2-1-fast);
      slow+=.09*(fast-slow);
      const phase=2*Math.PI*(235*t+1.14*(1-Math.exp(-225*t)));
      const body=.228*Math.sin(phase)*Math.exp(-78*t);
      const contact=.105*Math.sin(2*Math.PI*1093*t)*Math.exp(-174*t);
      const cloth=(fast-slow)*(.34*Math.exp(-210*t)+.062*Math.exp(-55*t));
      data[i]=(body+contact+cloth)*Math.min(1,t*2000,(data.length-i-1)/128);
    }
    return b;
  }
  let lastGlove=-Infinity,gloveStep=0;
  function gloveTap(){
    if(prefs.muted||!prefs.effects||paused||document.hidden||failed)return;
    enable(true);
    cue('glove');
  }
  function cue(name,variant=0){
    if(failed||locked||paused||document.hidden||prefs.muted||!prefs.effects||!ctx)return;
    const glove=name==='glove';
    if(!glove&&!Object.hasOwn(root.StudioEffects.cues,name))return;
    // A plain button click after pointerdown already has its own impact.
    if(name==='tap'&&performance.now()-lastGlove<200)return;
    try{
      const id=glove?'glove':scene+':'+name+':'+variant;
      const minor=['workshop','observatory'].includes(scene)&&files?.minor?.[name];
      const slice=!glove&&samples&&(minor||files.cues[name]);
      if(!slice&&!bank.has(id)){
        if(bank.size>=24)bank.delete(bank.keys().next().value);
        bank.set(id,glove?gloveBuffer():buffer(root.StudioEffects.effect(name,scene,variant)));
      }
      const isResponse=['correct','retry','trophy','finish','hint'].includes(name);
      for(const v of live)if(v.id===id||(isResponse&&v.isResponse))cut(v);
      if(!glove&&live.size>=5)cut(live.values().next().value);
      const source=ctx.createBufferSource(),fade=ctx.createGain();
      source.buffer=slice?samples:bank.get(id);
      if(glove)source.playbackRate.value=[1,1.035,.984,1.018][gloveStep++%4];
      if(slice){
        const shifts={campus:5,book:0,classroom:0,workshop:4,arcade:-2,observatory:-1,cabinet:3};
        // Short foley remains unpitched. Transpose answer phrases with the room.
        let offset=['home','start','correct','retry','trophy','finish','hint','help','award','cabinet','confirm','equals','test','zoom'].includes(name)?shifts[scene]:0;
        if(minor)offset=scene==='workshop'?0:-5;
        if(name==='mark')offset=[0,2,4,7,9][variant%5]||0;
        if(name==='digit')offset=variant%2;
        source.playbackRate.value=2**(offset/12);
      }
      source.connect(fade).connect(fx);
      const ch={source,fade,id,isResponse};
      live.add(ch);
      source.onended=()=>{source.disconnect();fade.disconnect();live.delete(ch)};
      if(isResponse&&name!=='retry')lift(({finish:2550,trophy:1580,hint:600})[name]||780);
      if(slice){
        // stop() also caps the voice in browsers that implement duration
        // in wall seconds instead of source-buffer seconds.
        const now=ctx.currentTime;
        source.start(now,slice.start/files.rate);
        source.stop(now+slice.count/files.rate/source.playbackRate.value);
      }
      else source.start();
      if(glove)lastGlove=performance.now();
    }catch(err){console.warn('Cue unavailable',name,err)}
  }
  function set(values){
    if(typeof values.muted==='boolean')prefs.muted=values.muted;
    for(const name of ['music','effects'])if(valid(values[name]))prefs[name]=values[name];
    try{localStorage.setItem(key,JSON.stringify(prefs));persistent=true}catch{persistent=false}
    enable();
    if(ctx){
      if(!prefs.music||prefs.muted)stopScore();
      if(!prefs.effects||prefs.muted)for(const v of live)cut(v);
      volume();
      select();
    }
    return status();
  }
  function visibility(hidden){
    if(paused===hidden)return;
    paused=hidden;
    if(hidden){
      if(!ctx)return;
      for(const v of live)cut(v);
      if(loading){generation++;loading=''}
      volume();
      ctx.suspend().catch(()=>{});
    }else{
      volume();enable();
    }
  }
  document.addEventListener('visibilitychange',()=>visibility(document.hidden));
  window.addEventListener('pagehide',()=>visibility(true));
  window.addEventListener('pageshow',()=>{if(paused)visibility(document.hidden)});
  const unlock=()=>enable(true);
  document.addEventListener('click',unlock,true);
  document.addEventListener('pointerup',unlock,true);
  document.addEventListener('keydown',e=>{if(!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.repeat)unlock()},true);
  root.MathStudioAudio=Object.freeze({room,cue,gloveTap,set,status,speaking});
  enable();
})(globalThis);
