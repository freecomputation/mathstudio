/* Stereo instrument bank and foley. No imported samples or network requests.
   Render the same floating-point score in a browser or with the album exporter. */
(function(root){
  'use strict';
  const {random,tonesSeed,arrange}=root.StudioScore;
  const rate=32000, tau=2*Math.PI, sin=Math.sin, exp=Math.exp;
  const cache=new Map();
  const frequency=n=>440*Math.pow(2,(n-69)/12);
  // Partial ratio, strength and decay per second. Slow upper partials give
  // the tuned bars a ring; staggered detuning gives the keys two strings.
  const models={
    keys: [ .004,.34, [[1,.57,1.08],[1.0026,.25,1.2],[2.001,.28,2.2],[3.01,.14,3.5],[4.02,.07,5.4],[5.07,.085,9],[7.11,.07,19],[10.1,.035,33]] ],
    wood: [ .0018,.23, [[1,.94,4.9],[3.98,.23,22],[9.36,.13,41],[1.005,.1,4.8],[2.01,.075,9.6]] ],
    glass:[ .004,.85, [[1,.65,1.38],[1.004,.18,1.55],[2.002,.17,2.8],[2.994,.082,3],[5.14,.11,3.9],[6.78,.061,4.9],[9.11,.04,7.2]] ],
    harp: [ .002,.42, [[1,.79,2.15],[2,.36,2.72],[3.004,.16,4.7],[4.014,.049,8],[5.017,.11,10],[7.02,.045,21],[8.054,.04,40]] ],
    pluck:[ .002,.11, [[1,.81,5.15],[2,.35,8],[3,.24,11],[4,.18,13],[5,.09,18],[6,.06,20],[7,.054,22],[9,.053,30]] ],
    bass: [ .008,.12, [[1,.91,.92],[2,.42,2.22],[3,.21,3.5],[4,.095,5.1],[5,.06,7.2],[7,.04,11],[11,.03,16]] ],
    reed: [ .027,.098,[[1,.79,.37],[2,.094,.8],[3,.253,.79],[4,.055,1],[5,.099,1.25],[7,.046,2],[9,.025,2.8]] ],
    flute:[ .048,.18, [[1,.87,.32],[2,.24,.78],[3,.086,1.2],[4,.035,1.3],[5,.024,2.7]] ],
    brass:[ .031,.16, [[1,.59,.53],[2,.36,.67],[3,.22,.85],[4,.12,1.37],[5,.085,1.9],[6,.06,2.3],[7,.033,2.8]] ],
    strings:[ .31,.56, [[.994,.30,.11],[1.003,.32,.09],[1,.26,.1],[2.006,.18,.13],[1.992,.144,.14],[3.011,.154,.18],[2.985,.13,.23],[4.017,.123,.32],[5.01,.099,.34],[6.013,.064,.37],[7.01,.047,.47],[8.01,.035,.55],[10.03,.025,.6]] ]
  };
  function pitched(v,key){
    const f=frequency(key), rand=random(tonesSeed(v)+key);
    const [attack,release,partials]=models[v], wind=['flute','reed','brass'].includes(v);
    const length=({wood:1.36,pluck:1.27,harp:2.98,glass:4.7,keys:4.2,bass:5.6,strings:7.9})[v]||6.3;
    const data=new Float32Array(Math.floor(length*rate));
    // Rotation recurrence and amplitude multipliers keep the cost independent
    // of the number of times the sample is struck during a loop.
    for(const [mult,level,decay] of partials){
      const theta=tau*f*mult/rate;
      if(theta>2.36)continue;
      const decayStep=exp(-decay/rate), coeff=2*Math.cos(theta)*decayStep;
      const r2=decayStep*decayStep, phase=tau*rand();
      let y1=level*sin(phase), y0=level*sin(phase-theta)/decayStep;
      const end=Math.min(data.length,Math.ceil(8*rate/decay));
      for(let i=0;i<end;i++){
        const y=coeff*y1-r2*y0;data[i]+=y;y0=y1;y1=y;
      }
    }
    let white=0,low=0,breath=0;
    const transient=({pluck:.24,bass:.15,wood:.23,harp:.12,keys:.115,glass:.05})[v]||0;
    let pos=0;
    const out=new Float32Array(data.length);
    for(let i=0;i<data.length-2;i++){
      const t=i/rate;
      const a=Math.min(1,t/attack), attackShape=a*(2-a);
      const freqBend=wind?.004*sin(5.34*t*tau)*Math.min(1,t*2.6)-.023*exp(-t*40):v==='bass'?.049*exp(-t*40):0;
      const j=pos|0;
      if(j>=data.length-2)break;
      const tone=data[j]+(data[j+1]-data[j])*(pos-j);
      pos+=1+freqBend;
      white=rand()*2-1;low+=.43*(white-low);breath+=.1*(low-breath);
      let air=transient*exp(-t*112);
      if(wind)air=(v==='flute'?.085:.028)*(.42+.85*exp(-36*t));
      out[i]=(tone*attackShape+(low-breath)*air*Math.min(1,t*1700))*Math.min(1,(data.length-i)/1500);
    }
    return {data:out,release,key};
  }

  // Noise, body resonance and small secondary impacts. Each foley pass
  // gets its own deterministic random stream.
  function foley(v){
    const rand=random(tonesSeed(v));
    const seconds={swell:3.8,paper:.45,board:.42,slide:.24,wipe:.55,brush:.42,kick:.4,shut:.28}[v]||.16;
    const data=new Float32Array(Math.ceil(seconds*rate));
    let a=0,b=0,c=0,d=0,phase=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate,u=t/seconds,z=rand()*2-1;
      a+=.58*(z-a);b+=.25*(a-b);c+=.085*(a-c);d+=.017*(c-d);
      const soft=c-d,mid=b-c,high=a-b,hiss=z-a;
      const bell=(center,width)=>exp(-((t-center)**2)/(width*width));
      const mode=(h,k)=>sin(tau*h*t)*exp(-t*k);
      let s=0;
      switch(v){
        case 'kick': s=.92*sin(tau*(61*t+2.4*(1-exp(-t*62))))*exp(-t*13)+mid*exp(-t*183);break;
        case 'brush':s=(high*.45+mid+.11*hiss+soft*.6)*(.24*exp(-t*9)+.62*bell(.075,.055))+.27*mode(205,22);break;
        case 'shake':s=(hiss+.42*high)*bell(.042,.023)*(.62+rand()*.38);break;
        case 'swell':s=(2.3*soft+.3*mid+.04*high)*sin(Math.PI*u)**2;break;
        case 'rim':s=.67*mode(498,35)+.33*mode(927,65)+.31*mode(1721,66)+mid*exp(-t*118);break;
        case 'tick':case 'tock':{
          const n=v==='tick'?1120:809;
          s=.5*mode(n,56)+.36*mode(n*1.67,86)+high*exp(-t*177)+.15*mode(n*.42,64);break;
        }
        case 'key':s=.71*mode(437,66)+.41*mode(203,62)+.28*mode(1713,121)+a*exp(-180*t)+(.35*mid+.18*sin(tau*714*t))*bell(.041,.007);break;
        case 'latch':s=.63*mode(313,39)+.16*mode(1614,69)+.41*mode(614,77)+1.32*mid*exp(-98*t)+(mid+.2*sin(3224*t))*bell(.068,.013);break;
        case 'paper':s=(.28*high+.72*mid+soft*1.7)*(.53*bell(.035,.015)+bell(.155,.067)+.65*bell(.259,.023))*(.72+.21*sin(101*t+sin(28*t)))+(.57*soft+.24*sin(tau*(243*t-176*t*t)))*bell(.212,.045)+(.66*soft+.34*sin(913*t))*bell(.304,.021);break;
        case 'board':s=(.98*mid+.81*high+.32*hiss)*(.92*bell(.066,.036)+bell(.224,.067)+.51*bell(.34,.03))*(.68+.26*sin(174*t+7*sin(23*t)));break;
        case 'wipe':s=(1.46*soft+.51*mid+.19*high)*(.98*bell(.1,.083)+.83*bell(.315,.107));break;
        case 'slide':phase+=tau*(280+1000*u*u)/rate;s=(.39*mid+soft+.28*sin(phase))*sin(Math.PI*u)**2;break;
        case 'shut':s=.65*mode(137,21)+.33*mode(264,32)+.38*mode(501,60)+(1.5*soft+mid)*exp(-t*24);break;
        default:throw Error('Unknown sound '+v);
      }
      data[i]=s*Math.min(1,t*1400,(1-u)*12);
    }
    return {data,key:0,release:.03};
  }
  function sample(v,n){
    const key=!models[v]?0:v==='bass'?43:Math.max(48,Math.min(84,Math.round(n/9)*9));
    const name=v+key;
    if(!cache.has(name))cache.set(name,key?pitched(v,key):foley(v));
    return cache.get(name);
  }
  function strike(left,right,[v,n,when,duration,volume,pan],loop){
    const sampleData=sample(v,n), {data,key,release}=sampleData;
    const step=key?2**((n-key)/12):1;
    const gate=key?Math.round(duration*rate):data.length;
    const count=Math.min(Math.floor((data.length-1)/step),gate+Math.floor(rate*release));
    const onset=Math.round(when*rate),size=left.length;
    const gl=volume*Math.sqrt(.5-pan*.5),gr=volume*Math.sqrt(.5+pan*.5);
    const fall=1/(rate*release);
    let j=onset;
    for(let i=0;i<count;i++,j++){
      if(j>=size){if(!loop)break;j=0}
      const pos=i*step,x=pos|0;
      const a=i>gate?Math.max(0,1-(i-gate)*fall):1;
      const s=(data[x]+(data[x+1]-data[x])*(pos-x))*a*a;
      left[j]+=s*gl;right[j]+=s*gr;
    }
  }
  // A damped, four-line feedback delay network. Pre-roll the end of the
  // score to put the room in steady state across the wrap.
  function* mix(spec,loop,level){
    const N=Math.round(spec.length*rate);
    const left=new Float32Array(N),right=new Float32Array(N);
    let i=0;
    for(const n of spec.notes){
      strike(left,right,n,loop);
      if(++i%10===0)yield;
    }
    const lines=[1301,1663,1871,2161].map(k=>new Float32Array(k));
    const [a,b,c,d]=lines;
    let A=0,B=0,C=0,D=0,p=0,q=0,r=0,s=0;
    const feedback=.49+spec.room*.42;
    const start=loop?-Math.min(N,rate*2):0;
    for(let j=start;j<N;j++){
      const x=j<0?N+j:j, l=left[x],h=right[x];
      A+=(a[p]-A)*.59;B+=(b[q]-B)*.57;C+=(c[r]-C)*.6;D+=(d[s]-D)*.51;
      const sum=(A+B+C+D)*.5;
      a[p]=l+(sum-A)*feedback;b[q]=h+(sum-B)*feedback;
      c[r]=.62*(l+h)+(sum-C)*feedback;d[s]=.75*(l-h)+(sum-D)*feedback;
      if(++p===a.length)p=0;if(++q===b.length)q=0;if(++r===c.length)r=0;if(++s===d.length)s=0;
      if(j>=0){
        left[j]=level*(l+spec.room*(A+C-D)*.63);
        right[j]=level*(h+spec.room*(B+C+D)*.63);
      }
      if((j&65535)===0)yield;
    }
    return {left,right,rate};
  }
  function render(id){
    const gains={campus:.69,book:.72,classroom:.89,workshop:.85,arcade:.81,observatory:.66,cabinet:.68};
    return mix(arrange(id),true,gains[id]);
  }
  function finish(iterator){
    let result;
    do{result=iterator.next()}while(!result.done);
    return result.value;
  }
  root.StudioInstruments={render,finish,mix,rate};
})(globalThis);
