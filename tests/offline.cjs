const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {resolveActivityRule}=require('../server/curriculum.ts');
const html=fs.readFileSync(process.argv[2]||'Math-Studio-Local.html','utf8');
const source=Array.from(html.matchAll(/<script.*?>([\s\S]*?)<\/script>/g),m=>m[1]).find(x=>x.includes('mathstudio.offline.'));
const records=new Map();
function start(disabled=false){
 const localStorage={
   getItem(k){if(disabled)throw Error('disabled');return records.get(k)??null},
   setItem(k,v){if(disabled)throw Error('disabled');records.set(k,v)},
   removeItem(k){records.delete(k)}
 };
 const window={localStorage,fetch(){throw Error('Unexpected network request')}};
 vm.runInNewContext(source,{window,localStorage,Response,Headers,Uint8Array,TextEncoder,TextDecoder,URL,console});
 return async(url,method='GET',body,id='local-learner')=>{
    const response=await window.fetch('/api/'+url,{method,headers:{'x-mathstudio-profile':id},body:body&&JSON.stringify(body)});
    const result=await response.json();assert(response.ok,url+' '+result.error);
    return result;
 }
}
(async ()=>{
 let get=start();
 const catalog=await get('catalog');
 const stats=[];
 for(const entry of catalog.lessons){
  const id=entry.lessonId,lesson=await get('lessons/'+id);
  const seen=new Set();
  for(let step=0;step<7;step++){
   const practice=step===0?lesson.practice:await get('lessons/'+id+'/variant','POST',{step});
   assert(!practice.correctChoiceId&&!practice.feedbackByChoiceId,'no public answers');
   assert(!seen.has(practice.activityId),'duplicate '+practice.activityId);seen.add(practice.activityId);
   const rule=resolveActivityRule(practice.activityId,practice.revision);assert(rule,practice.activityId+' known');
   const state=await get('progress/state','PUT',{lessonId:id,revision:1,stage:'practice',variantStep:step,active:true});
   assert.equal(state.activeLessonId,id);
   const attempt={attemptId:'check-'+practice.activityId,activityId:practice.activityId,revision:practice.revision,choiceId:rule.correctChoiceId};
   const ok=await get('attempts','POST',attempt);assert.equal(ok.outcome,'correct');
   const replay=await get('attempts','POST',attempt);assert.equal(replay.progress.revision,ok.progress.revision);
  }
  get=start();
  const restored=await get('progress');assert.equal(restored.activeLessonId,id);
  stats.push([id,restored.lessons[id].variantStep,restored.completedActivityIds.length,restored.earnedPrizeIds.length]);
 }
 console.log(stats);
 const restored=await get('progress');assert.equal(restored.completedActivityIds.length,84);assert.equal(restored.earnedPrizeIds.length,6);
 assert.equal((await get('progress','GET',null,'empty-profile')).completedActivityIds.length,0);
 const fallback=start(true);
 const saved=await fallback('progress/state','PUT',{lessonId:'fractions.equal-parts',revision:1,stage:'explore',guidedBar:{split:true,total:5,selectedIndices:[4,0]}});
 assert.equal(saved.activeLessonId,(await fallback('progress')).activeLessonId);
 assert.equal((await start()('progress')).completedActivityIds.length,84);
 console.log('All 84 activities, reloads, profile isolation, duplicate attempts and storage fallback passed. Stored characters',Array.from(records.values()).map(x=>x.length));
})().catch(e=>{console.error(e);process.exitCode=1});
