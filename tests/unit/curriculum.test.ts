import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProgressStore } from '../../server/store.ts';
import { describe, expect, it } from 'vitest';
import {
  LESSONS, buildPracticeVariant, buildPracticeVariantById, getPublicLesson, resolveActivityRule,
} from '../../server/curriculum.ts';
import {
  generateFractionVariant, generateDecimalVariant, parseFractionLabel, validateDiagramSpec,
} from '../../shared/mathModel.ts';
import type { PracticeActivity } from '../../shared/types.ts';

// Solve from the learner's actual diagram and prompt, independent of the key.
function solve({ figure, question }: PracticeActivity): number | string {
  const p = figure.options;
  const n = (name: string) => Number(p[name]);
  switch (figure.id) {
    case 'counting': return n('left') + n('right');
    case 'arithmetic': return n('rows') * n('columns');
    case 'fractions':
    case 'decimals': return n('filled') / n('total');
    case 'integers': return n('point');
    case 'algebra': return (n('other') - n('units')) / n('boxes');
    case 'geometry': return Math.hypot(3*n('factor'), 4*n('factor'));
    case 'trigonometry': return 10*n('factor') / 2;
    case 'probability': return n('yellow') / n('parts');
    case 'statistics': {
      const match = /is ([A-D]) than ([A-D])/.exec(question)!;
      const values = p.values as number[];
      return values['ABCD'.indexOf(match[1])] - values['ABCD'.indexOf(match[2])];
    }
    case 'functions': return n('slope');
    case 'calculus': {
      const derivative = 2*n('contact');
      if (question.includes('what does')) return derivative > 0 ? 'Rise' : derivative < 0 ? 'Fall' : 'Stay level';
      return question.includes('move 2 right') ? 2*derivative : derivative;
    }
  }
}

function value(label: string) {
  if (label.includes('/')) {
    const { numerator, denominator } = parseFractionLabel(label);
    return numerator / denominator;
  }
  const numeric = Number(label.replace('−', '-'));
  return Number.isFinite(numeric) ? numeric : label;
}

describe('Math Studio lesson bank', () => {
  it.each(LESSONS)('teaches, draws and checks $lessonId consistently', ({ lessonId }) => {
    const lesson = getPublicLesson(lessonId)!;
    const drawing = window.MathStudioDiagrams!;
    expect(lesson.workedExample.figure).not.toEqual(lesson.practice.figure);
    expect(lesson.practice).not.toHaveProperty('correctChoiceId');
    expect(lesson.practice).not.toHaveProperty('feedbackByChoiceId');
    const variants = Array.from({ length: 6 }, (_, i) => buildPracticeVariant(lessonId, i + 1)!);
    expect(new Set(variants.map(v => v.activityId)).size).toBe(6);
    expect(new Set(variants.map(v => v.correctChoiceId)).size).toBe(3);
    expect(buildPracticeVariant(lessonId, 7)).toEqual(variants[0]);
    expect(buildPracticeVariant(lessonId, 6, variants[5].activityId)).toEqual(variants[0]);

    const activities = [lesson.practice, ...variants];
    expect(new Set(activities.map(v => JSON.stringify([v.figure, v.question]))).size).toBe(7);
    for (const figure of [lesson.workedExample.figure, ...activities.map(v => v.figure)]) {
      validateDiagramSpec(figure, drawing.names);
      const svg = drawing.draw(figure.id, figure.options);
      expect(svg).toContain(drawing.describe(figure.id, figure.options));
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
    for (const card of activities) {
      const key = resolveActivityRule(card.activityId, card.revision)!;
      expect(key.choices).toEqual(card.choices);
      expect(new Set(card.choices.map(c => value(c.label))).size).toBe(3);
      const correct = card.choices.filter(c => value(c.label) === solve(card));
      expect(correct.map(c => c.id)).toEqual([key.correctChoiceId]);
      for (const choice of card.choices) expect(key.feedbackByChoiceId[choice.id]).toBeTruthy();
      expect(resolveActivityRule(card.activityId, card.revision + 1)).toBeNull();
    }
    for (const card of variants) {
      expect(buildPracticeVariantById(lessonId, card.activityId)).toEqual(card);
    }
  });

  it('reconstructs legacy fraction and decimal cards independently of the requesting step', () => {
    for (let total = 2; total <= 16; ++total) {
      for (let filled = 1; filled < total; ++filled) {
        const card = generateFractionVariant({ filled, total, variantIndex: 29 });
        expect(resolveActivityRule(card.activityId, 1)).toEqual(card);
      }
    }
    for (let filled = 1; filled <= 9; ++filled) {
      const card = generateDecimalVariant({ filled, variantIndex: 17 });
      expect(resolveActivityRule(card.activityId, 1)).toEqual(card);
    }
  });

  it('grades every fresh problem on disk and awards each trophy once for the core pair', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mathstudio-variants-'));
    try {
      const store = new ProgressStore(dir);
      const awards = new Set<string>();
      for (const { lessonId, practice } of LESSONS) {
        const profile = 'extra-' + lessonId.replace('.', '-');
        for (let step = 1; step <= 6; step++) {
          const card = buildPracticeVariant(lessonId, step)!;
          const correct = card.choices.find(c => value(c.label) === solve(card))!;
          const wrong = card.choices.find(c => c.id !== correct.id)!;
          const submit = (choiceId: string) => store.submitAttempt(profile, {
            attemptId: [card.activityId, choiceId].join('-'),
            activityId: card.activityId,
            revision: card.revision,
            choiceId,
          });
          expect(submit(wrong.id).outcome).toBe('incorrect');
          const result = submit(correct.id);
          expect(result.outcome).toBe('correct');
          expect(result.newPrizeIds).toEqual([]);
          expect(submit(correct.id).progress.revision).toBe(result.progress.revision);
          expect(store.getProgress(profile).lessons[lessonId].lastConfirmedAttempt?.activityId)
            .toBe(card.activityId);
        }
        const fresh = { activityId: practice.activityId, revision: 1, choiceId: practice.correctChoiceId };
        const result = store.submitAttempt('main', { ...fresh, attemptId: lessonId });
        for (const id of result.newPrizeIds) {
          expect(awards.has(id)).toBe(false);
          awards.add(id);
        }
        expect(store.submitAttempt('main', { ...fresh, attemptId: 'repeat-' + lessonId }).newPrizeIds)
          .toEqual([]);
      }
      expect(awards.size).toBe(6);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects a different lesson, an unknown variant, and unsafe number inputs', () => {
    expect(buildPracticeVariantById('calculus.tangent', 'fractions.equal-parts.v.5-8')).toBeNull();
    expect(buildPracticeVariantById('calculus.tangent', 'calculus.tangent.v.99')).toBeNull();
    expect(buildPracticeVariantById('calculus.tangent', 'calculus.tangent.q1')).toBeNull();
    expect(buildPracticeVariant('counting.apples', Infinity)).toBeNull();
    expect(() => parseFractionLabel('9007199254740993/2')).toThrow(RangeError);
  });
});
