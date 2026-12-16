/* Run with Node 18+ and FFmpeg with libmp3lame. No npm dependencies. */
'use strict';
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const preview=path.resolve(__dirname,'../preview');
for(const file of ['score','instruments','effects'])require(path.join(preview,file+'.js'));
const out=path.join(preview,'audio');
fs.mkdirSync(out,{recursive:true});
const archive=process.argv[2]&&path.resolve(process.argv[2]);
if(archive)for(const sub of ['Themes','Effects'])fs.mkdirSync(path.join(archive,sub),{recursive:true});
const {render,finish,rate}=StudioInstruments;
function interleave({left,right}){
  const data=new Float32Array(left.length*2);
  let peak=0;
  for(let i=0;i<left.length;i++){
    data[i*2]=left[i];data[i*2+1]=right[i];
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  }
  if(!(peak>.01&&peak<.987))throw Error('Unexpected peak '+peak);
  return Buffer.from(data.buffer);
}
function convert(raw,file,title,track=0){
  const isWav=file.endsWith('.wav');
  const args=['-loglevel','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
    ...isWav?['-c:a','pcm_s16le']:['-c:a','libmp3lame','-q:a','2','-write_xing','1'],
    '-metadata','title='+title,'-metadata','artist=Math Studio','-metadata','album=Chalk & Chimes',
    '-metadata','track='+track,file];
  const proc=spawnSync('ffmpeg',args,{input:raw});
  if(proc.status!==0)throw Error(proc.error||proc.stderr.toString());
}
const output={rate,loops:{},cues:{}};
let index=0;
for(const [id,song] of Object.entries(StudioScore.tracks)){
  const pcm=finish(render(id)),raw=interleave(pcm);
  const samples=pcm.left.length;
  if([pcm.left,pcm.right].some(c=>Math.abs(c[0]-c[samples-1])>.022))throw Error('Check loop seam '+id);
  // Put 1/4 second of handles around the loop to keep MP3 padding out
  // of the active region, including on decoders that round the last frame.
  const pad=rate/4;
  const wrapped=Buffer.concat([raw.subarray(-8*pad),raw,raw.subarray(0,8*pad)]);
  output.loops[id]={start:pad,count:samples};
  convert(wrapped,path.join(out,id+'.mp3'),song.title,++index);
  if(archive){
    // Listening versions start at the downbeat and fade over a final reprise.
    const tail=Math.floor(8*60/song.bpm*rate);
    const l=pcm.left.slice(0,tail),r=pcm.right.slice(0,tail);
    for(let i=0;i<tail;i++){
      const f=Math.cos(i/tail*Math.PI/2)**2;
      l[i]*=f;r[i]*=f;
    }
    for(let i=0;i<rate*.022;i++){const g=i/(rate*.022);pcm.left[i]*=g;pcm.right[i]*=g}
    const full=Buffer.concat([interleave(pcm),interleave({left:l,right:r})]);
    convert(full,path.join(archive,'Themes',String(index).padStart(2,'0')+'-'+id+'.mp3'),song.title,index);
  }
  console.log(id,samples);
}
const parts=[];
let start=0;
const pad=Buffer.alloc(rate*.125*8);
for(const id of Object.keys(StudioEffects.cues)){
  const pcm=StudioEffects.effect(id),raw=interleave(pcm);
  parts.push(pad,raw);start+=pad.length/8;
  output.cues[id]={start,count:pcm.left.length};
  start+=pcm.left.length;
  if(archive)convert(raw,path.join(archive,'Effects',id+'.wav'),id);
}
// Additional minor-key readings keep the two darker rooms in tune.
output.minor={};
for(const id of ['home','start','correct','retry','trophy','finish','hint','help','award','cabinet','confirm','equals','test','zoom']){
  const pcm=StudioEffects.effect(id,'workshop'),raw=interleave(pcm);
  parts.push(pad,raw);start+=pad.length/8;
  output.minor[id]={start,count:pcm.left.length};
  start+=pcm.left.length;
}
parts.push(pad);
convert(Buffer.concat(parts),path.join(out,'effects.mp3'),'Sound effects');
fs.writeFileSync(path.join(preview,'audio-map.js'),'globalThis.StudioAudioMap = '+JSON.stringify(output,null,2)+';\n');
