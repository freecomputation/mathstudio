/* Math Studio art preview. No dependency on a server or application framework. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const stage = $('#stage'), footer = $('#tools'), bar = $('#bar'), panel = $('#panel');
  const items = window.studioExamples, prizes = window.studioPrizes, diagrams = window.MathStudioDiagrams;
  const key = 'mathstudio.art-preview.1';
  const icon = name => '<img class="icon" src="../ui/icons/'+name+'.svg" alt="">';
  const button = (action,label,classes='') => '<button class="'+classes+'" data-action="'+action+'">'+label+'</button>';
  const tool = (action,name,label,cls='') => button(action,icon(name)+label,cls);
  const readout = text => '<div class="readout">'+text+'</div>';
  const number = value => String(value).padStart(2,'0');
  const prize = i => '<span class="prize" style="--px:'+((i%3)*50)+'%;--py:'+(i>=3?100:0)+'%" aria-hidden="true"></span>';
  const emit = (name,detail) => document.dispatchEvent(new CustomEvent('mathstudio:'+name,{detail}));
  let saved = {};
  try { saved=JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  let current = items.findIndex(a=>a.id===saved.last);
  let scene='campus', muted=saved.muted===true, sound;
  const complete=new Set(items.filter(l=>Array.isArray(saved.finished)&&saved.finished.includes(l.id)).map(l=>l.id));
  const earned = i => complete.has(items[i*2].id)&&complete.has(items[i*2+1].id);
  const total = () => prizes.filter((_,i)=>earned(i)).length;
  let storeWorks=true;
  function save(){
    try{localStorage.setItem(key,JSON.stringify({last:items[current]?.id,finished:[...complete],muted}));}
    catch{storeWorks=false;}
  }
  function play(notes=[620],length=.08){
    if(muted)return;
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;
      sound ||= new Ctx();
      if(sound.state==='suspended')sound.resume().catch(()=>{});
      notes.forEach((n,i)=>{
        const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+i*length*.78;
        o.type='triangle';o.frequency.value=n;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.085,t+.009);
        g.gain.exponentialRampToValueAtTime(.0001,t+length);
        o.connect(g).connect(sound.destination);o.start(t);o.stop(t+length+.02);
      });
    }catch{}
  }
  function quiet(){try{window.speechSynthesis?.cancel();}catch{}}
  function describe(){
    const item=items[current];
    return item.question+' '+diagrams.describe(item.id)+' Choices. '+item.choices.join(', ')+'.';
  }
  function listen(){
    quiet();
    const line=describe();
    let fallback=()=>{if(!panel.open&&scene==='lesson')modal('Read along','<p>'+line+'</p>')};
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fallback();
    try{
      const speech=new SpeechSynthesisUtterance(line.replace(/−/g,' minus ').replace(/(\d+)\/(\d+)/g,'$1 over $2').replace(/²/g,' squared '));
      speech.lang='en-US';speech.rate=.92;
      speech.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))fallback()};
      speechSynthesis.speak(speech);
    }catch{fallback()}
  }
  function notify(text){$('#live').textContent=text;}
  function menus(){
    return {
      File:[['home','home','Title screen'],['book','book','Lesson book'],['cabinet','trophy','Trophy case'],['reset','retry','Reset progress']],
      Lessons:[['book','book','All lessons'],['lesson-0','abacus','Counting'],['lesson-2','pencil','Fractions'],['lesson-4','graph','Geometry'],['lesson-7','calculator','Algebra'],['lesson-8','play','Probability'],['lesson-10','star','Functions']],
      Tools:[['calc','calculator','Calculator'],...(scene==='lesson'?[['hint','hint','Show hint'],['zoom','graph','Enlarge figure']]:[]),['cabinet','trophy','Trophy case']],
      Sound:[['toggle',muted?'muted':'sound',muted?'Effects on':'Effects off'],...(scene==='lesson'?[['listen','book','Read aloud']]:[])],
      Help:[['help','help','How to play'],['about','info','About Math Studio']]
    };
  }
  bar.innerHTML=Object.keys(menus()).map(k=>'<button data-menu="'+k+'" aria-expanded="false">'+k+'</button>').join('');
  function fold(restore=false){
    $('.dropdown')?.remove();const b=bar.querySelector('[aria-expanded=true]');
    if(b){b.setAttribute('aria-expanded','false');if(restore)b.focus();}
  }
  function openMenu(b){
    const wasOpen=b.getAttribute('aria-expanded')==='true';fold();
    if(wasOpen)return;
    b.setAttribute('aria-expanded','true');const dd=document.createElement('div');
    dd.className='dropdown raised';dd.innerHTML=menus()[b.dataset.menu].map(a=>tool(...a)).join('');
    bar.append(dd);dd.style.left=Math.max(0,Math.min(b.offsetLeft,bar.clientWidth-dd.offsetWidth-3))+'px';
    dd.querySelector('button').focus();
  }
  bar.addEventListener('focusout',e=>{if(e.relatedTarget&&!bar.contains(e.relatedTarget))fold()});
  function modal(title,html,cls=''){
    if(panel.open)panel.close();
    panel.className='raised '+cls;$('#caption').textContent=title;
    $('#contents').innerHTML=html;
    panel.showModal();
  }
  const row=html=>'<div class="row">'+html+'</div>';
  function help(){
    modal('How to play',icon('book')+'<p>Choose a lesson in the book. Pick an answer with the mouse, tap it, or press 1, 2 or 3. Try as many times as you like.</p><p>Tap the picture to enlarge it. Use Hint for a clue, Listen to hear the question, or the arrow keys to move between lessons.</p><p>Finish a pair of lessons to earn a trophy. Choose a trophy to see its pair.</p>'+row(button('book','Lessons','raised')+button('dismiss','OK','raised')));
  }
  function renderCampus(){
    stage.innerHTML='<img class="wordmark" src="assets/wordmark.webp" alt="Math Studio"><div id="entry">'+tool('resume','play',current<0?'Start':'Continue','chunk')+'</div>';
    footer.innerHTML=tool('book','book','Lessons','wide')+tool('cabinet','trophy','Trophies','wide')+
      readout(complete.size?complete.size+' of 12 solved':'Welcome!')+tool('toggle',muted?'muted':'sound',muted?'Sound off':'Sound on','wide')+tool('help','help','Help','wide');
  }
  function renderBook(){
    stage.innerHTML=['Foundations','Explorations'].map((title,p)=>'<section class="folio '+(p?'right':'')+'"><h1>'+title+'</h1>'+
      items.slice(p*6,p*6+6).map((a,j)=>button('lesson-'+(p*6+j),icon(a.icon)+a.title+(complete.has(a.id)?'<img class="icon done" src="../ui/icons/check.svg" alt="Solved">':''))).join('')+'</section>').join('');
    footer.innerHTML=tool('home','home','Home','wide')+tool('cabinet','trophy','Trophies','wide')+readout(complete.size+' of 12 solved')+tool('help','help','Help')+tool('resume','play',current<0?'Start':'Resume','wide');
  }
  function renderCabinet(){
    stage.innerHTML=prizes.map((p,i)=>'<button class="award '+(earned(i)?'earned':'')+'" data-action="award-'+i+'" style="left:'+[23,50,77][i%3]+'%;bottom:'+(i<3?49:8)+'%" aria-label="'+p+(earned(i)?', earned':', view requirements')+'">'+prize(i)+'<span class="status">'+(earned(i)?icon('star'):'')+p+'</span></button>').join('');
    footer.innerHTML=tool('home','home','Home','wide')+tool('book','book','Lessons','wide')+readout(total()+' of 6 earned')+tool('help','help','Help')+tool('resume','play',current<0?'Start':'Resume','wide');
  }
  function award(i){
    const pair=items.slice(2*i,2*i+2);
    const id=pair.findIndex(a=>!complete.has(a.id));
    modal(prizes[i],prize(i)+'<p>'+(id===-1?'You earned this trophy!':'Earn this trophy by completing both lessons.')+'</p>'+
      pair.map((l,j)=>tool('lesson-'+(2*i+j),complete.has(l.id)?'check':l.icon,l.title,'raised pair-link')).join('')+
      row(button('dismiss','OK','raised')));
  }
  function renderLesson(){
    const a=items[current];stage.dataset.room=a.room;
    stage.innerHTML='<div class="prof" aria-hidden="true"></div><section class="board">'+
      '<h1>'+a.title+'</h1><p class="question '+(a.question.length>30?'small':'')+'">'+a.question+'</p>'+
      '<button class="figure '+(['counting','fractions','decimals','integers'].includes(a.id)?'long':'')+'" data-action="zoom" aria-label="'+diagrams.describe(a.id)+' Enlarge figure">'+diagrams.draw(a.id)+'</button>'+
      '<div class="answers">'+a.choices.map((text,i)=>button('answer-'+i,text,'chunk')).join('')+'</div></section>';
    footer.innerHTML=tool('previous','back','Back','wide')+tool('book','book','Lessons')+tool('hint','hint','Hint')+tool('calc','calculator','Calculator','calc-tool')+
      tool('listen','sound','Listen')+readout('Lesson '+(current+1)+' of '+items.length)+button('next',(current===items.length-1?'Finish':'Next')+icon('next'),'wide go');
    notify(a.title+'. '+a.question);
  }
  function show(destination,i){
    quiet();fold();if(panel.open)panel.close();
    scene=destination;
    if(Number.isInteger(i)&&i>=0&&i<items.length){current=i;save()}
    if(scene==='lesson'&&current<0){current=0;save()}
    stage.dataset.scene=scene;delete stage.dataset.room;
    ({campus:renderCampus,book:renderBook,cabinet:renderCabinet,lesson:renderLesson})[scene]();
    stage.focus({preventScroll:true});
    if(window.scrollY>0)window.scrollTo(0,0);
    emit('view',{scene,lesson:scene==='lesson'?items[current].id:null});
  }
  function feedback(style,text,symbol){
    $('.feedback')?.remove();
    const note=document.createElement('div');note.className='feedback '+style;
    note.innerHTML=icon(symbol)+'<span>'+text+'</span>';
    stage.append(note);notify(text);
  }
  function answer(i){
    if(scene!=='lesson')return;
    const a=items[current],ok=i===a.correct,id=Math.floor(current/2);
    const old=earned(id);
    document.querySelectorAll('.answers button').forEach((b,j)=>b.className='chunk'+(i===j?' chosen '+(ok?'correct':'wrong'):''));
    $('.prof').className='prof '+(ok?'win':'think');
    if(ok){
      complete.add(a.id);save();
      play([523,659,784],.15);
      feedback('success',a.why,'check');
      if(!old&&earned(id)){
        modal('Trophy earned!',prize(id)+'<p><strong>'+prizes[id]+'</strong> • '+a.why+'</p>'+row(button('cabinet','Trophies','raised')+button('dismiss','Keep going','raised')));
        emit('prize',{index:id,name:prizes[id]});
      }
    }else{
      play([392,330],.14);feedback('encourage','Try again. '+a.hint,'retry');
    }
    emit('response',{lesson:a.id,choice:i,correct:ok});
  }
  function finish(){
    const remaining=items.findIndex(l=>!complete.has(l.id));
    if(remaining===-1){
      play([523,659,784,1047],.22);
      modal('All twelve solved!',icon('medal')+'<p>Every lesson is complete. All six trophies are yours!</p>'+row(button('cabinet','Trophies','raised')+button('book','Lessons','raised')));
    }else{
      modal('End of the book',icon('book')+'<p>You solved '+complete.size+' of 12. Next up is '+items[remaining].title+'.</p>'+row(button('lesson-'+remaining,'Continue','raised')+button('book','Lessons','raised')));
    }
  }
  async function route(action){
    if(!action)return;
    if(action.startsWith('answer-'))return answer(Number(action.split('-')[1]));
    if(!['toggle','listen'].includes(action))play();
    if(action.startsWith('lesson-'))return show('lesson',Number(action.split('-')[1]));
    if(action.startsWith('award-'))return award(Number(action.split('-')[1]));
    switch(action){
      case 'dismiss':return panel.close();
      case 'resume':return show('lesson');
      case 'previous':return current===0?show('book'):show('lesson',current-1);
      case 'next':return current===items.length-1?finish():show('lesson',current+1);
      case 'home':return show('campus');
      case 'close':return scene==='campus'?modal('Math Studio','<p>You can close this tab whenever you like. '+(storeWorks?'This preview uses local progress on this device.':'Progress is available only during this visit.')+'</p>'+row(button('dismiss','OK','raised'))):show('campus');
      case 'book':case 'cabinet':return show(action);
      case 'help':return help();
      case 'about':return modal('About Math Studio',icon('abacus')+'<p>Math Studio • Art preview</p><p>Explore twelve sample activities in four rooms. Progress stays on this device. The Listen button uses your browser’s speech service.</p><p>Studio Pixel and Caveat Bold. Caveat is distributed under the SIL Open Font License.</p>'+row(button('dismiss','OK','raised')));
      case 'listen':return listen();
      case 'toggle':
        muted=!muted;quiet();save();if(!muted)play([523,784]);
        if(scene==='campus')renderCampus();
        notify(muted?'Sound effects off':'Sound effects on');return;
      case 'calc':modal('Calculator','','calculator');return window.studioCalculator($('#contents'));
      case 'zoom':return modal(items[current].title,diagrams.draw(items[current].id)+'<p>'+diagrams.describe(items[current].id)+'</p>','zoom');
      case 'hint':$('.prof').className='prof guide';feedback('',items[current].hint,'hint');emit('hint',{lesson:items[current].id});return;
      case 'maximize':
        try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
        catch{modal('Full screen','<p>Full screen is unavailable in this viewer. Open the preview in a browser and use its full screen control.</p>');}return;
      case 'reset':return modal('Reset progress?', '<p>Clear this preview’s lesson checkmarks and trophies on this device?</p>'+row(button('dismiss','Cancel','raised')+button('clear','Reset','raised')));
      case 'clear':current=-1;complete.clear();save();return show('campus');
    }
  }
  if(!document.fullscreenEnabled)$('#maximize').remove();
  document.addEventListener('click',e=>{
    const target=e.target.closest('button');
    if(target?.dataset.menu){play();return openMenu(target)}
    if(e.target===panel){
      const b=panel.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
    }
    if(!target?.closest('.dropdown'))fold();
    if(target?.dataset.action){fold();route(target.dataset.action)}
  });
  document.addEventListener('keydown',e=>{
    if(panel.open||e.ctrlKey||e.altKey||e.metaKey)return;
    if($('.dropdown')){
      if(e.key==='Escape')fold(true);
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        const entries=[...document.querySelectorAll('.dropdown button')];e.preventDefault();
        entries[(entries.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)+entries.length)%entries.length].focus();
      }return;
    }
    if(e.key==='Escape'&&scene!=='campus')return route(scene==='lesson'?'book':'home');
    if(scene!=='lesson')return;
    if(['1','2','3'].includes(e.key))return answer(+e.key-1);
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();route(e.key==='ArrowLeft'?'previous':'next');}
    if(e.key.toLowerCase()==='h')route('hint');
  });
  window.MathStudioPreview = Object.freeze({
    open(id){const i=items.findIndex(x=>x.id===id);if(i<0)throw RangeError('Unknown example');show('lesson',i)},
    screen(name){if(!['campus','book','cabinet','lesson'].includes(name))throw RangeError('Unknown screen');show(name)}
  });
  const initial=location.hash.slice(1);
  if(items.some(x=>x.id===initial))window.MathStudioPreview.open(initial);
  else show(['book','cabinet'].includes(initial)?initial:'campus');
})();
