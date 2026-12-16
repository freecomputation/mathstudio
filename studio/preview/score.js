/* Math Studio • original score. Each group of eight bars is one phrase.
   Digits 1–7 = major scale, a–g = next octave, 0 = leading tone below.
   One cell per eighth note, '-' sustains, '.' breathes. Chord entries give
   bass, then the actual scale steps for the inner voices (including inversions). */
(function (root) {
  'use strict';
  const changes = {
    I:[1,3,5,8,10], I6:[1,3,5,6,8], IM:[1,3,5,7,9], I3:[3,3,5,8,10],
    I5:[5,3,5,8,10], Is:[1,2,5,8,9], ii:[2,4,6,8,9], ii5:[5,4,6,8,9],
    iii:[3,3,5,7,9], IV:[4,4,6,8,10], IV6:[6,4,6,8,10], IV1:[1,4,6,8,10],
    V:[5,2,5,7,9], Vs:[5,4,5,8,9], V7:[5,4,5,7,9], Vb:[0,2,5,7,9],
    vi:[6,3,6,8,10], vi5:[5,3,6,8,10], vi7:[6,3,5,8,10], vii:[7,4,6,7,9]
  };
  const tracks = {
    campus:{
      title:'The Eight O’Clock Bell', tonic:65, bpm:114, beats:4, swing:.075, room:.22,
      lead:['reed','brass','flute','reed'],
      changes:[
        'I I3 IV V vi iii ii V7',
        'I Vb vi IV I3 ii Vs V',
        'IV iii ii IM vi vi5 ii V7',
        'I I3 IV V vi ii I5 V7'
      ],
      tune:[
        '3-5.a-65 3--.235- 6-4.6-a- 7---.5.2 3-6.a-cb 7-5--.32 4-6-54.3 2---..12',
        '3-5.a-65 2--.57b- c-a-6-5. 4---.456 5-3.2-1- 2-4-6-a. b--a5-4- 2---....',
        '6-a---.6 5-7---.5 4-6-2-4- 3---.235 6--.a-c- b-a-5--. 4-6-a-6- 7---.b.7',
        '3-5.a-65 3--.35b- a-6.4-6- 5---.572 a--.6-5. 4-2-4-6- 5--.3-a- 7-5-2-..'
      ]
    },
    book:{
      title:'Notes in the Margin', tonic:60, bpm:91, beats:3, swing:0, room:.29,
      lead:['harp','flute','keys','harp'],
      changes:[
        'IV I3 ii V iii vi ii V7',
        'I Vb vi iii IV I3 ii V7',
        'vi vi5 IV I3 ii I3 IV V',
        'IV I3 ii V iii vi ii V7'
      ],
      tune:[
        '6--5.4 3---.1 2-46-a 7----. 5--32- 3-6-a- 4---32 2---..',
        '3-5-a- b-7--5 6---.3 5----. 6--45- 3--12- 4-6-4- 2---..',
        'a---6- 5--.3- 4-6-a- 5---.. 2--46- 5-3--2 1-4-6- 7----.',
        '6--5.4 3---.1 2-46-a 7---5- 3-57-b a--.6- 4---.2 5---..'
      ]
    },
    classroom:{
      title:'Sunlight on the Abacus', tonic:60, bpm:84, beats:4, swing:.13, room:.19,
      lead:['keys','reed','wood','keys'],
      changes:[
        'I6 iii IV I3 ii vi7 ii5 V7',
        'IM iii vi7 IV I3 ii Vs V7',
        'IV I3 ii IM vi7 iii ii V7',
        'I6 iii IV I3 ii vi7 ii5 V7'
      ],
      tune:[
        '.35-6--5 3---..2. 1-4-6-.5 3--.1--- .24-6-4- 3--.5--. 4-2---.1 2---....',
        '.35-6--5 3-.57--- a--.6-5- 4---..1. 3--.5-3. 2-4---.6 5--.4-2- 2---....',
        '6---.a.6 5--.3-1- 2-4-6--4 3---..5. 6-3---.2 3-.5.7-- 6--.4-2- 5---....',
        '.35-6--5 3---..2. 1-4-6-.a 5---3--. .24-6-4- 3--.15-- 4-.2.1-- 0---..2.'
      ]
    },
    workshop:{
      title:'The Clockmaker’s Compass', tonic:55, bpm:108, beats:3, swing:0, room:.22,
      lead:['pluck','reed','harp','pluck'],
      changes:[
        'vi iii IV I3 ii vi Vs V',
        'vi iii IV IM ii I3 IV V7',
        'IV V iii vi ii I3 ii V',
        'vi iii IV I3 ii vi V vi'
      ],
      tune:[
        '6.3.6a 7--.53 4.6.a- 5---.3 2.4.6a 6--.53 4.2.5- 7---.5',
        '6.3.6a 7.5.7b a--.64 3---.. 4.6.a- 5.3.5- 6-4-1- 2---.3',
        '4-6-a- b---.7 5-7-b- c--.a- 6-4-2- 3--.5- 4-6-4- 2----.',
        '6.3.6a 7--.53 4.6.a- 5--.3- 4.2.46 a.6.3- 5-7-5- 6---..'
      ]
    },
    arcade:{
      title:'One More Spin', tonic:58, bpm:112, beats:4, swing:.115, room:.16,
      lead:['wood','reed','brass','wood'],
      changes:[
        'I6 I3 ii V7 I6 vi7 ii V7',
        'I Vb vi7 iii IV I3 ii V7',
        'ii V7 IM vi7 ii V7 I5 V',
        'I6 I3 ii V7 I6 vi7 ii V7'
      ],
      tune:[
        '5.356-.5 3--.5.3. 4.24a-.6 5---.2.4 3.5.6-a. c--a6-5. 4-2.4-6. 7---..2.',
        '3.5.a-.5 7.2.5--. 6.36a-.6 5---.3.5 6-a.6-4. 3-5.3-1. 2.4.6-a. 7---.5..',
        '4-6--.a. 7-5--.2. 3.5.7-b- a---..65 4-6--.a. 7.5.4-2. 1-3.5-a- b---.7..',
        '5.356-.5 3--.5.3. 4.24a-.6 5---.2.4 3.5.6-a. c-a.6-5. 4-2.6-4. 2---..3.'
      ]
    },
    observatory:{
      title:'The Quiet Side of Pi', tonic:62, bpm:68, beats:4, swing:0, room:.44,
      lead:['glass','flute','keys','glass'],
      changes:[
        'vi7 IV IM V vi7 IV ii Vs',
        'vi7 iii IV I3 ii vi7 IV V',
        'IM iii IV V vi7 iii ii Vs',
        'vi7 IV IM V vi7 IV ii V'
      ],
      tune:[
        '3---.56- 1-----.. 2---3-5- 2----... 6---.a5- 4-----3- 2---.46- 5----...',
        '6-----3- 5---.7-- a---6-4- 3-----.. 4---2--- 3-6---.. 1---.34- 2----...',
        '5---7--- 5-----3- 4---6-a- b-----.. a---6-3- 2---3--- 4---.62- 5----...',
        '3---.56- 1-----.. 2---3-5- 7----... 6---.a5- 4-----3- 2---.46- 5-----..'
      ]
    },
    cabinet:{
      title:'Six Little Victories', tonic:63, bpm:100, beats:4, swing:.025, room:.29,
      lead:['brass','keys','reed','brass'],
      changes:[
        'I Vb vi iii IV I3 ii V',
        'IV V I vi ii I3 IV V7',
        'vi IV IM iii ii I3 IV V',
        'I Vb vi iii IV ii I5 V7'
      ],
      tune:[
        '1--.355. 7-5---.2 3--.6-a- 5---.... 4--.6-a- 5--.3-1- 2-4-6-4- 5---..55',
        '6---4-a- 7---.5.7 a--.5-3- 6---..3. 4--.2-6- 5-3---.5 6-a-6-4- 2---....',
        '3-6---.5 4--.1-4- 3-5---.3 2---.... 2-4-6--4 3--.5-3- 1-4-6-a- 7---..55',
        '1--.355. 7-5---.2 3--.6-a- 5---..3. 4--.6-a- 6-4-2-4- 3--.5-a- 7-5-2-..'
      ]
    }
  };
  function random(seed) {
    return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
  }
  function arrange(id) {
    const song = tracks[id];
    const {tonic,bpm,beats,swing}=song, beat=60/bpm;
    const notes=[], rand=random(tonesSeed(id));
    const pitch = d => tonic+12*Math.floor((d-1)/7)+[0,2,4,5,7,9,11][(d+6)%7];
    const melody=song.tune.join(' ').split(' '), harmony=song.changes.join(' ').split(' ');
    const length=harmony.length*beat*beats;
    const levels=[1,.96,.87,1.02];
    for (let i=0;i<harmony.length;i++) {
      const phrase=i>>3, bar=i%8, turn=bar===7, b=i*beats, w=levels[phrase];
      const c=changes[harmony[i]], line=melody[i];
      if(!c || line.length!==beats*2) throw Error(id+' bar '+(i+1)+' '+line);
      // Tiny differences between the two hands; all timing is relative to the bar line.
      function note(v,n,at,dur,g,pan=0) {
        const time=(b+at+(at%1===.5?swing:0))*beat;
        notes.push([v,n,time+rand()*.012,Math.max(.045,dur*beat),g*w*(.94+rand()*.12),pan+rand()*.06-.03]);
      }
      const octave = (id==='workshop'||id==='arcade') ? 12 : 0;
      for(let j=0;j<line.length;j++){
        if('.-'.includes(line[j]))continue;
        const d='01234567abcdefg'.indexOf(line[j]);
        let k=j+1;
        while(line[k]==='-')k++;
        const dur=(k-j)*.5-(j%2?swing:0);
        const n=pitch(d)+(id==='workshop'?12:0);
        const voice=song.lead[phrase];
        const accent=(id==='workshop'||voice==='reed')?.88:1;
        note(voice,n,j/2,dur*.91,accent*(j%2?.335:.39),.08);
        if (phrase===3 && j===0 && !turn)
          note(id==='observatory'?'harp':'glass',n+12,0,dur*.75,.105,-.34);
        if(id==='campus' && phrase===1 && j%2===0)
          note('pluck',n-12,j/2,dur*.64,.115,-.23);
      }
      const root=pitch(c[0])-24, bass=root<38?root+12:root;
      const nextRoot=pitch(changes[harmony[(i+1)%harmony.length]][0])-24;
      const low=(at,dur,g=.31,n=bass)=>note('bass',n,at,dur,g,-.04);
      const chord=(v,at,dur,g,pan,shift=0,which=[1,2,3])=>which.forEach((a,j)=>
        note(v,pitch(c[a])-12+shift,at+j*.016,dur,g,pan+j*.085));
      const arp=(v,pattern,g,pan,shift=0)=>pattern.forEach((a,j)=>{
        if(a)note(v,pitch(c[a])+shift,j/2,.82,g*(j%2?.8:1),pan+j*.042);
      });
      const hit=(v,at,g,pan=0)=>note(v,0,at,.25,g,pan);
      const flourish=(v,pat,g)=>pat.forEach((a,j)=>note(v,pitch(c[a])+octave,beats-(pat.length-j)*.5,.35,g,-.35+j*.14));
      if (id==='book'){
        low(0,2.25,.22);
        arp('harp',i%2?[1,2,3,0,2,0]:[1,0,2,3,4,0],.165,-.5,-12);
        chord('strings',.08,2.75,.092,.22);
        if(bar%4===3)flourish('glass',[2,3],.12);
        if(phrase===2)note('flute',pitch(c[3]),1,1.56,.136,.35);
      } else if(id==='workshop'){
        low(0,.86,.3);
        chord('pluck',1,.32,.14,-.4,0,[1,3]);
        chord('pluck',2,.33,.115,.2,0,[2,4]);
        hit('tick',0,.105,-.56);hit('tock',1.5,.085,.52);
        if(phrase!==0 || bar%2===0)arp('harp',bar%2?[1,0,3,2,4,0]:[1,2,0,3,0,2],.107,-.44);
        if(bar%4===3)flourish('wood',[2,1,2],.156);
        chord('strings',0,2.58,phrase>1?.08:.064,.08);
      } else if(id==='observatory'){
        low(0,3.76,.26);
        chord('strings',.04,3.9,.165,-.21,0,[1,2,3,4]);
        arp('harp',bar%2?[0,2,1,0,0,3,0,0]:[1,0,2,0,3,0,4,0],.153,-.68,bar%2?0:-12);
        if(phrase>0 && bar%2)note('glass',pitch(c[3])+12,2.5,1.3,.115,.58);
        if(phrase===2)note('flute',pitch(c[2]),.5,2.6,.115,.34);
        if(bar===0||bar===4)hit('swell',0,.075,.44);
      } else if(id==='classroom'){
        low(0,1.67,.29);low(2,1.08,.2,bar%2?bass+7:bass+12);
        const comp=phrase===0||phrase===3?'harp':'keys';
        chord(comp,bar%2?.5:0,1.36,.143,-.39);
        chord(comp,2.5,.74,.107,.17,0,[2,3,4]);
        if(phrase!==2){hit('brush',1,.11,.42);hit('brush',3,.094,.4)}
        if(phrase===1 || phrase===3){hit('kick',0,.096);hit('rim',3,.052,-.45)}
        if(bar%4===3)flourish('wood',[1,2,3],.152);
        if(phrase===2)chord('strings',0,3.85,.082,.15);
      } else if(id==='arcade'){
        low(0,.82);low(1.5,.33,.205,bass+12);low(2,.85,.27,bass+7);low(3.5,.28,.17,nextRoot<38?nextRoot+12:nextRoot);
        chord('keys',.5,.45,.162,-.46);chord('keys',2.5,.51,.155,-.39);
        if(!turn)chord('pluck',1.5,.42,.14,.32,12,[1,2]);
        if(phrase!==2)for(let k=0;k<8;k++)hit('shake',k/2,k%2?.1:.055,.47);
        hit('kick',0,.16);hit('rim',1,.12,-.2);hit('kick',2,.114);hit('rim',3,.128,.13);
        if(turn||bar===3)flourish('wood',[2,3,2,1],.183);
        if(phrase===3)note('reed',pitch(c[1]),.58,1.23,.14,.34);
      } else if(id==='cabinet'){
        low(0,1.68);low(2,1,.23,bass+12);
        chord('strings',0,3.71,.116,.13);
        chord('keys',0,1.55,.143,-.43);chord('keys',2,1.42,.11,-.34,0,[2,3,4]);
        if(phrase!==2){hit('kick',0,.136);hit('brush',2,.13,.15)}
        if(bar%2)flourish('glass',[1,2,3],.101);
        if(phrase===3)note('brass',pitch(c[1])-12,0,2,.14,-.22);
      } else {
        low(0,1.27);low(2,.88,.246,bar%2?bass+7:bass+12);
        if(!turn)low(3.5,.3,.145,nextRoot<38?nextRoot+12:nextRoot);
        chord('keys',0,.92,.14,-.45);chord('keys',1.5,.41,.128,-.39);
        chord('pluck',2.5,.54,.116,.22,12,[1,2]);
        if(phrase===2||phrase===3)chord('strings',0,3.6,.09,.28);
        if(phrase!==2){
          hit('kick',0,.17);hit('brush',1,.13,.23);hit('kick',2.5,.12);hit('brush',3,.133,.21);
          for(let k=0;k<4;k++)hit('shake',k+.5,.072,-.49);
        }
        if(turn||bar===3)flourish('glass',[1,2,3],.155);
      }
    }
    return {notes,length,room:song.room};
  }
  function tonesSeed(id){return [...id].reduce((s,c)=>Math.imul(31,s)+c.charCodeAt(0)|0,42)}
  root.StudioScore={tracks,arrange,random,tonesSeed};
})(globalThis);
