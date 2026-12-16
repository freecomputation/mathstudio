/* Sound cues share the score's instrument bank and key. A retry is a
   quiet pencil gesture, and one new trophy replaces the ordinary cadence. */
(function(root){
  'use strict';
  const {finish,mix}=root.StudioInstruments;
  const cues={
    tap:.17, menu:.2, close:.22, start:.87, home:.93, book:.58, cabinet:.93,
    next:.49, previous:.49, lesson:.59, hint:1.17, zoom:.43, help:.59,
    correct:1.19, retry:.56, trophy:2.38, finish:3.44, award:1.1, locked:.43,
    calculator:.37, digit:.16, operator:.23, equals:.64, clear:.36, erase:.58,
    split:.65, mark:.46, unmark:.36, confirm:.83, test:.91, flip:.23
  };
  function effect(id,scene='classroom',variant=0){
    if(!Object.hasOwn(cues,id))throw RangeError('Unknown cue '+id);
    const song=root.StudioScore.tracks[scene]||root.StudioScore.tracks.classroom;
    // In the two minor rooms, land the positive cues on the relative minor.
    const minor=scene==='workshop'||scene==='observatory';
    const tonic=song.tonic+(minor?-3:0);
    const base=tonic<55?tonic+12:tonic;
    const note=d=>base+Math.floor(d/7)*12+(minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11])[d%7];
    const notes=[];
    const put=(v,at,g,pan=0)=>notes.push([v,0,at,1,g,pan]);
    const chime=(v,d,t,len,g,p=0)=>notes.push([v,note(d),t,len,g,p]);
    const run=(v,degrees,at,step,g,len=.2)=>degrees.forEach((d,i)=>
      chime(v,d,at+i*step,len,g*(i===degrees.length-1?1:.88),.5*(i/(degrees.length-1)-.5)));
    const click=()=>put('key',0,.48);
    switch(id){
      case 'tap':click();break;
      case 'menu':put('latch',0,.42);put('tick',.019,.14);break;
      case 'close':put('key',0,.32);put('tock',.018,.25);break;
      case 'start':put('latch',0,.43);run('wood',[2,4,7],.02,.077,.41);chime('glass',7,.176,.25,.22);break;
      case 'home':put('shut',0,.27);run('harp',[0,4,9],.018,.087,.4);break;
      case 'book':put('latch',0,.19);put('paper',.01,.42,.16);put('shut',.301,.21);break;
      case 'cabinet':put('shut',.092,.32);put('latch',0,.48);run('glass',[4,9],.121,.073,.33);break;
      case 'next':case 'previous':{
        const p=id==='next'?.38:-.38;
        put('paper',0,.32,p);put(id==='next'?'tick':'tock',.067,.26,-p);break;
      }
      case 'lesson':put('paper',0,.35);put('tock',.184,.22);put('board',.12,.17);break;
      case 'hint':put('board',0,.39);run('glass',[4,8],.138,.137,.305,.33);chime('harp',4,.117,.31,.24);break;
      case 'zoom':put('slide',0,.39);chime('wood',9,.134,.127,.245);break;
      case 'help':click();run('wood',[2,5],.04,.1,.31);break;
      case 'correct':run('harp',[0,2,4],0,.075,.41,.34);run('glass',[4,7],.132,.117,.36,.37);break;
      case 'retry':put('board',0,.35);chime('wood',2,.01,.093,.27);chime('wood',1,.148,.117,.265);break;
      case 'trophy':case 'finish':{
        const big=id==='finish';
        put('shut',0,.19);put('brush',.56,.095);
        run('wood',[0,2,4],0,.092,.39);
        run('brass',[4,4,7,9],.221,.157,.3,.14);
        run('glass',[7,9,11,14],.479,.094,.264,.45);
        for(let d of [0,4,7]){
          chime('keys',d,.692,.73,.23,(d-4)*.09);
          if(big)chime('brass',d,1.631,.74,.216,(d-4)*.07);
        }
        if(big){
          run('harp',[11,9,8,7],1.017,.149,.35);
          run('glass',[7,11,14],1.655,.11,.28,.67);
          put('brush',1.551,.15);
        }
        break;
      }
      case 'award':put('tick',0,.24);run('glass',[4,7,9],.026,.076,.32,.32);break;
      case 'locked':put('latch',0,.45);put('shut',.091,.26);break;
      case 'calculator':click();put('latch',.068,.34);break;
      case 'digit':put('key',0,.39);put(variant%2?'tick':'tock',.009,.135);break;
      case 'operator':put('key',0,.38);put('tick',.057,.28);break;
      case 'equals':click();run('wood',[4,7],.03,.083,.32);break;
      case 'clear':put('latch',0,.33);put('shut',.05,.215);break;
      case 'erase':put('wipe',0,.48);break;
      case 'split':for(let i=0;i<5;i++)put(i%2?'tock':'tick',i*.057,.33,-.5+i*.25);break;
      case 'mark':put('board',0,.192);chime('wood',[0,1,2,4,5][variant%5],.005,.19,.35);break;
      case 'unmark':put('key',0,.26);chime('pluck',0,.015,.088,.24);break;
      case 'confirm':run('harp',[2,4,7],0,.087,.376);break;
      case 'test':put('latch',0,.38);run('glass',[2,4,7],.05,.102,.33,.26);break;
      case 'flip':put('latch',0,.37);put('key',.069,.216);break;
    }
    const pcm=finish(mix({notes,length:cues[id],room:.155},false,1));
    const end=pcm.left.length;
    for(let j=0;j<1000;j++){
      const f=(j/1000)**2;
      pcm.left[end-1-j]*=f;pcm.right[end-1-j]*=f;
    }
    return pcm;
  }
  root.StudioEffects={cues,effect};
})(globalThis);
