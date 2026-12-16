import fs from 'node:fs';
import path from 'node:path';
import type {
  AttemptResult,
  AttemptSubmission,
  GuidedBarState,
  LearnerProgress,
  LessonStage,
  ProgressStatePatch,
} from '../shared/types.ts';
import { LESSONS, PRIZES, resolveActivityRule } from './curriculum.ts';

interface StoredProfileRecord {
  progress: LearnerProgress;
  attemptsById: Record<string, Omit<AttemptResult, 'progress'>>;
}

const VALID_STAGES = new Set<LessonStage>(['introduce', 'explore', 'practice', 'review']);
const LESSON_SET = new Set(LESSONS.map((l) => l.lessonId));

export function sanitizeProfileId(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return 'default-learner';
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'default-learner';
}

function emptyProgress(profileId: string): LearnerProgress {
  return {
    profileId,
    revision: 0,
    activeLessonId: null,
    lessons: {},
    completedActivityIds: [],
    earnedPrizeIds: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeGuidedBar(input: GuidedBarState | undefined): GuidedBarState | undefined {
  if (!input) return undefined;
  const total = Number.isInteger(input.total) && input.total > 0 && input.total <= 16 ? input.total : 5;
  const rawIndices = Array.isArray(input.selectedIndices) ? input.selectedIndices : [];
  const unique = Array.from(
    new Set(rawIndices.filter((n) => Number.isInteger(n) && n >= 0 && n < total)),
  ).sort((a, b) => a - b);
  return {
    split: Boolean(input.split),
    total,
    selectedIndices: unique,
    checked: Boolean(input.checked),
  };
}

export class ProgressStore {
  private readonly dataDir: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  private fileFor(profileId: string): string {
    return path.join(this.dataDir, `${sanitizeProfileId(profileId)}.json`);
  }

  private readRecord(rawProfileId: string): StoredProfileRecord {
    const profileId = sanitizeProfileId(rawProfileId);
    const filePath = this.fileFor(profileId);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(content) as StoredProfileRecord;
      if (parsed && parsed.progress && typeof parsed.attemptsById === 'object') {
        parsed.progress.profileId = profileId;
        parsed.progress.completedActivityIds = Array.from(
          new Set(parsed.progress.completedActivityIds ?? []),
        );
        parsed.progress.earnedPrizeIds = Array.from(
          new Set(parsed.progress.earnedPrizeIds ?? []),
        );
        return parsed;
      }
    } catch {
      // Missing or unreadable file initializes a fresh learner profile.
    }
    return {
      progress: emptyProgress(profileId),
      attemptsById: {},
    };
  }

  private writeRecord(profileId: string, record: StoredProfileRecord): void {
    const filePath = this.fileFor(profileId);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(record, null, 2), 'utf8');
    fs.renameSync(tempPath, filePath);
  }

  getProgress(rawProfileId: string): LearnerProgress {
    return this.readRecord(rawProfileId).progress;
  }

  saveState(rawProfileId: string, patch: ProgressStatePatch): LearnerProgress {
    if (!patch || !LESSON_SET.has(patch.lessonId)) {
      throw new RangeError('Unknown lessonId');
    }
    if (!Number.isInteger(patch.revision) || patch.revision < 1) {
      throw new RangeError('Invalid lesson revision');
    }
    if (!VALID_STAGES.has(patch.stage)) {
      throw new RangeError('Invalid lesson stage');
    }

    const record = this.readRecord(rawProfileId);
    const now = new Date().toISOString();
    const existing = record.progress.lessons[patch.lessonId];

    if (patch.variantStep != null && (!Number.isSafeInteger(patch.variantStep) || patch.variantStep < 0 || patch.variantStep > 6)) {
      throw new RangeError('Invalid practice number');
    }
    const nextGuidedBar =
      patch.guidedBar !== undefined ? normalizeGuidedBar(patch.guidedBar) : existing?.guidedBar;

    record.progress.lessons[patch.lessonId] = {
      lessonId: patch.lessonId,
      revision: patch.revision,
      stage: patch.stage,
      variantStep: patch.variantStep ?? existing?.variantStep ?? 0,
      guidedBar: nextGuidedBar,
      lastConfirmedAttempt: patch.stage === 'introduce' || patch.stage === 'explore' ||
        (patch.variantStep != null && patch.variantStep !== (existing?.variantStep ?? 0))
        ? undefined : existing?.lastConfirmedAttempt,
      updatedAt: now,
    };

    if (patch.active !== false) {
      record.progress.activeLessonId = patch.lessonId;
    }
    record.progress.revision += 1;
    record.progress.updatedAt = now;

    this.writeRecord(record.progress.profileId, record);
    return record.progress;
  }

  submitAttempt(rawProfileId: string, submission: AttemptSubmission): AttemptResult {
    if (!submission || typeof submission.attemptId !== 'string' || !submission.attemptId.trim()) {
      throw new RangeError('attemptId is required');
    }
    if (typeof submission.activityId !== 'string' || !submission.activityId.trim()) {
      throw new RangeError('activityId is required');
    }
    if (!Number.isInteger(submission.revision) || submission.revision < 1) {
      throw new RangeError('Invalid activity revision');
    }
    if (typeof submission.choiceId !== 'string' || !submission.choiceId.trim()) {
      throw new RangeError('choiceId is required');
    }

    const record = this.readRecord(rawProfileId);
    const prior = record.attemptsById[submission.attemptId];
    if (prior) {
      if (
        prior.activityId === submission.activityId &&
        prior.revision === submission.revision &&
        prior.choiceId === submission.choiceId
      ) {
        return {
          ...prior,
          progress: record.progress,
        };
      }
      throw new RangeError('attemptId already used with different submission payload');
    }

    const rule = resolveActivityRule(submission.activityId, submission.revision);
    if (!rule) {
      throw new RangeError(`Unknown activity or revision: ${submission.activityId}@${submission.revision}`);
    }
    const validChoice = rule.choices.some((c) => c.id === submission.choiceId);
    if (!validChoice) {
      throw new RangeError(`Unknown choiceId: ${submission.choiceId}`);
    }

    const now = new Date().toISOString();
    const ok = submission.choiceId === rule.correctChoiceId;
    const outcome: 'correct' | 'incorrect' = ok ? 'correct' : 'incorrect';
    const feedback =
      rule.feedbackByChoiceId[submission.choiceId] ??
      (ok ? rule.explanation : `Try again. ${rule.hint}`);

    const completedSet = new Set(record.progress.completedActivityIds);
    const previouslyEarned = new Set(record.progress.earnedPrizeIds);

    if (ok) {
      completedSet.add(rule.activityId);
    }

    const newPrizeIds: string[] = [];
    for (const prize of PRIZES) {
      if (
        !previouslyEarned.has(prize.prizeId) &&
        prize.requiredActivityIds.every((reqId) => completedSet.has(reqId))
      ) {
        previouslyEarned.add(prize.prizeId);
        newPrizeIds.push(prize.prizeId);
      }
    }

    record.progress.completedActivityIds = Array.from(completedSet);
    record.progress.earnedPrizeIds = Array.from(previouslyEarned);

    const owningLesson = LESSONS.find(
      (l) =>
        l.practice.activityId === rule.activityId ||
        rule.activityId.startsWith(`${l.lessonId}.`),
    );
    if (owningLesson) {
      const existingLesson = record.progress.lessons[owningLesson.lessonId];
      record.progress.lessons[owningLesson.lessonId] = {
        lessonId: owningLesson.lessonId,
        revision: owningLesson.revision,
        stage: existingLesson?.stage ?? 'practice',
        variantStep: existingLesson?.variantStep ?? 0,
        guidedBar: existingLesson?.guidedBar,
        lastConfirmedAttempt: {
          attemptId: submission.attemptId,
          activityId: rule.activityId,
          revision: rule.revision,
          choiceId: submission.choiceId,
          outcome,
          feedback,
          explanation: rule.explanation,
          recordedAt: now,
        },
        updatedAt: now,
      };
      record.progress.activeLessonId = owningLesson.lessonId;
    }

    record.progress.revision += 1;
    record.progress.updatedAt = now;

    const result: AttemptResult = {
      attemptId: submission.attemptId,
      activityId: rule.activityId,
      revision: rule.revision,
      choiceId: submission.choiceId,
      outcome,
      feedback,
      explanation: rule.explanation,
      completedActivityIds: [...record.progress.completedActivityIds],
      earnedPrizeIds: [...record.progress.earnedPrizeIds],
      newPrizeIds,
      progress: record.progress,
    };

    // Only persist the receipt. A retry returns the latest profile, so a copy
    // of every previous profile would cause quadratic growth on long sessions.
    const { progress: _current, ...receipt } = result;
    record.attemptsById[submission.attemptId] = receipt;
    this.writeRecord(record.progress.profileId, record);

    return result;
  }

  resetProgress(rawProfileId: string): LearnerProgress {
    const profileId = sanitizeProfileId(rawProfileId);
    const fresh: StoredProfileRecord = {
      progress: emptyProgress(profileId),
      attemptsById: {},
    };
    this.writeRecord(profileId, fresh);
    return fresh.progress;
  }
}
