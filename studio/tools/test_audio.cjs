// Node 18+ and FFmpeg. Verify the exact audio shipped to the game.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../preview');
for(const file of ['score','instruments','effects','audio-map'])require(root+'/'+file+'.js');
const {rate,loops,cues,minor}=StudioAudioMap;
function read(name){
  const decoded=execFileSync('ffmpeg',['-v','error','-i',root+'/audio/'+name+'.mp3',
    '-ar',String(rate),'-ac','2','-f','f32le','-'],{maxBuffer:40000000});
  return new Float32Array(decoded.buffer,decoded.byteOffset,decoded.length/4);
}
function measure(pcm,{start,count},name){
  assert((start+count)*2<=pcm.length,name+' truncated');
  let max=0,left=0,right=0;
  for(let j=start*2;j<2*(start+count);j+=2){
    left+=pcm[j]**2;right+=pcm[j+1]**2;
    max=Math.max(max,Math.abs(pcm[j]),Math.abs(pcm[j+1]));
  }
  assert(max<.999&&left/count>1e-6&&right/count>1e-6,name);
}
assert.deepEqual(Object.keys(loops),Object.keys(StudioScore.tracks));
assert.deepEqual(Object.keys(cues),Object.keys(StudioEffects.cues));
for(const [id,slice] of Object.entries(loops)){
  const pcm=read(id),score=StudioScore.arrange(id);
  assert.equal(slice.count,Math.round(score.length*rate),id);
  assert(score.notes.every(([v,...args])=>v&&args.every(Number.isFinite)),id);
  measure(pcm,slice,id);
  for(const c of [0,1]){
    const j=slice.start*2+c;
    assert(Math.abs(pcm[j]-pcm[j+2*slice.count-2])<.035,'loop edge '+id);
  }
  console.log(id,score.length.toFixed(2)+' s',score.notes.length+' notes');
}
const fx=read('effects');
let end=0;
for(const bank of [cues,minor]){
  for(const [id,region] of Object.entries(bank)){
    assert(region.start>=end,id);
    assert.equal(region.count,Math.round(StudioEffects.cues[id]*rate));
    measure(fx,region,id);
    end=region.start+region.count;
  }
}
console.log(Object.keys(cues).length+' cues, '+Object.keys(minor).length+' minor-key variants');
