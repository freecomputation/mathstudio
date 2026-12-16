import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { ProgressStore } from '../../server/store.ts';
import { buildPracticeVariant } from '../../server/curriculum.ts';

describe('Saved practice', () => {
  it('persists the current example through a restart, and clears old feedback on replay', () => {
    const dir=mkdtempSync(join(tmpdir(),'practice-state-'));
    try {
      const id='fractions.equal-parts';
      const a=buildPracticeVariant(id,4)!;
      const store = new ProgressStore(dir);
      store.saveState('demo',{lessonId:id,revision:1,stage:'practice',variantStep:4});
      store.submitAttempt('demo',{activityId:a.activityId,revision:1,attemptId:'one',choiceId:a.correctChoiceId});
      const fresh=new ProgressStore(dir);
      const state=fresh.getProgress('demo').lessons[id];
      expect(state.variantStep).toBe(4);
      expect(state.lastConfirmedAttempt?.activityId).toEqual(buildPracticeVariant(id,state.variantStep!)!.activityId);
      const review=fresh.saveState('demo',{lessonId:id,revision:1,stage:'review',variantStep:4});
      expect(review.lessons[id].lastConfirmedAttempt?.outcome).toBe('correct');
      const again=fresh.saveState('demo',{lessonId:id,revision:1,stage:'introduce',variantStep:0});
      expect(again.lessons[id].lastConfirmedAttempt).toBeUndefined();
      expect(again.completedActivityIds).toEqual([a.activityId]);
      expect(()=>fresh.saveState('demo',{lessonId:id,revision:1,stage:'practice',variantStep:7})).toThrow(RangeError);
    } finally {rmSync(dir,{recursive:true,force:true})}
  });
});
