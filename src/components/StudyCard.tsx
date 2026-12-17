import type { CatalogEntry, LearnerProgress } from '../../shared/types.ts';
import { iconUrl } from '../lib/manifest.ts';

export function StudyCard({ lessons, progress, fairStars, onSelect }: {
  lessons: CatalogEntry[];
  progress: LearnerProgress;
  fairStars: number;
  onSelect: (lessonId: string) => void;
}) {
  const solved = new Set(progress.completedActivityIds);
  const rows = lessons.map(item => {
    const done = item.activityIds.every(id=>solved.has(id));
    const extra = Math.min(6, [...solved].filter(id=>id.startsWith(item.lessonId + '.v.')).length);
    return { item, done, count: Number(done)+extra };
  });
  return (
    <>
      <div className="record-header">
        <img alt="" className="icon" src={iconUrl('medal')}/>
        <div>
          <strong>{rows.reduce((n, r)=>n+r.count,0)} of {lessons.length*7} problems solved</strong>
          <small>{rows.filter(r=>r.done).length} lessons · {progress.earnedPrizeIds.length} trophies · {fairStars}/36 fair stars</small>
        </div>
      </div>
      <div className="record-list">
        {rows.map(({item,done,count})=>(
          <button type="button" key={item.lessonId} data-lesson-id={item.lessonId}
            aria-label={item.title+', '+count+' of 7 solved. Open lesson.'}
            onClick={()=>onSelect(item.lessonId)}>
            <img alt="" className="icon" src={iconUrl(count===7?'star':done?'check':item.icon)}/>
            <span>{item.title}</span>
            <span className="marks" aria-hidden="true">
              {Array.from({length:7},(_,i)=><i key={i} className={i<count?'filled':''}/>)}
            </span>
            <span>{count}/7</span>
          </button>
        ))}
      </div>
      <div className="mix-caption">Pick a lesson to continue. Solve its first question, then choose “Try another problem” in review to fill the six extra squares.</div>
    </>
  );
}
