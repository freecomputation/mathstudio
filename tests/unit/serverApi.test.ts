import { localRequest } from '../inProcess.ts';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppServer } from '../../server/app.ts';
import type { AttemptResult, CatalogResponse, LearnerProgress, LessonPayload } from '../../shared/types.ts';

const inProcess = process.env.MATHSTUDIO_IN_PROCESS === '1';
let baseUrl = 'http://localhost';
let request: (url: string, init?: RequestInit) => Promise<Response> = globalThis.fetch;
let tempDir = '';
let server: ReturnType<typeof createAppServer>;

beforeAll(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mathstudio-test-'));
  server = createAppServer({
    dataDir: tempDir,
    studioDir: path.resolve(process.cwd(), 'studio'),
  });
  if (inProcess) {
    request = localRequest(server);
    return;
  }
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Math Studio lesson and progress API', () => {
  it('serves catalog and public lesson payloads without leaking answer keys', async () => {
    const catRes = await request(`${baseUrl}/api/catalog`);
    expect(catRes.status).toBe(200);
    const catalog = (await catRes.json()) as CatalogResponse;
    expect(catalog.lessons.length).toBe(12);
    expect(catalog.prizes.length).toBe(6);

    const lessonRes = await request(`${baseUrl}/api/lessons/fractions.equal-parts`);
    expect(lessonRes.status).toBe(200);
    const rawText = await lessonRes.text();
    const lesson = JSON.parse(rawText) as LessonPayload;
    expect(lesson.lessonId).toBe('fractions.equal-parts');
    expect(lesson.practice.choices.map((c) => c.label)).toEqual(['1/4', '1/2', '3/4']);
    expect(rawText).not.toContain('correctChoiceId');
    expect(rawText).not.toContain('feedbackByChoiceId');
  });

  it('persists nonadjacent guided fifths marks, deduplicates attempt retries, and awards Cherry Pie only once', async () => {
    const profileId = 'test-learner-1';
    const headers = {
      'Content-Type': 'application/json',
      'X-MathStudio-Profile': profileId,
    };

    // Save nonadjacent selected positions [0, 4] in Explore
    const stateRes = await request(`${baseUrl}/api/progress/state`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        lessonId: 'fractions.equal-parts',
        revision: 1,
        stage: 'explore',
        guidedBar: { split: true, total: 5, selectedIndices: [4, 0], checked: false },
      }),
    });
    expect(stateRes.status).toBe(200);
    const savedState = (await stateRes.json()) as LearnerProgress;
    expect(savedState.lessons['fractions.equal-parts'].guidedBar?.selectedIndices).toEqual([0, 4]);

    // Wrong choice 1/4 ('a')
    const wrong1Res = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-wrong-1',
        activityId: 'fractions.equal-parts.q1',
        revision: 1,
        choiceId: 'a',
      }),
    });
    const wrong1 = (await wrong1Res.json()) as AttemptResult;
    expect(wrong1.outcome).toBe('incorrect');
    expect(wrong1.feedback.toLowerCase()).toContain('unshaded');
    expect(wrong1.completedActivityIds).toEqual([]);

    // Wrong choice 1/2 ('b')
    const wrong2Res = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-wrong-2',
        activityId: 'fractions.equal-parts.q1',
        revision: 1,
        choiceId: 'b',
      }),
    });
    const wrong2 = (await wrong2Res.json()) as AttemptResult;
    expect(wrong2.outcome).toBe('incorrect');
    expect(wrong2.feedback.toLowerCase()).toContain('pair');

    // Correct choice 3/4 ('c') -> completes fractions, no pie trophy yet
    const okFracRes = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-frac-ok',
        activityId: 'fractions.equal-parts.q1',
        revision: 1,
        choiceId: 'c',
      }),
    });
    const okFrac = (await okFracRes.json()) as AttemptResult;
    expect(okFrac.outcome).toBe('correct');
    expect(okFrac.completedActivityIds).toEqual(['fractions.equal-parts.q1']);
    expect(okFrac.newPrizeIds).toEqual([]);
    expect(okFrac.earnedPrizeIds).toEqual([]);

    // Retry exact same attemptId -> deduplicated
    const retryRes = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-frac-ok',
        activityId: 'fractions.equal-parts.q1',
        revision: 1,
        choiceId: 'c',
      }),
    });
    expect(retryRes.status).toBe(200);
    const retry = (await retryRes.json()) as AttemptResult;
    expect(retry.attemptId).toBe('att-frac-ok');
    expect(retry.completedActivityIds).toEqual(['fractions.equal-parts.q1']);

    // Complete Tenths ('a' = 0.6) -> unlocks Cherry Pie once
    const okDecRes = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-dec-ok',
        activityId: 'decimals.tenths.q1',
        revision: 1,
        choiceId: 'a',
      }),
    });
    const okDec = (await okDecRes.json()) as AttemptResult;
    expect(okDec.outcome).toBe('correct');
    expect(okDec.newPrizeIds).toEqual(['pie']);
    expect(okDec.earnedPrizeIds).toEqual(['pie']);

    // Replay Fractions with a brand new attemptId -> must NOT award second pie trophy
    const replayRes = await request(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attemptId: 'att-frac-replay',
        activityId: 'fractions.equal-parts.q1',
        revision: 1,
        choiceId: 'c',
      }),
    });
    const replay = (await replayRes.json()) as AttemptResult;
    expect(replay.newPrizeIds).toEqual([]);
    expect(replay.earnedPrizeIds).toEqual(['pie']);
  });
});
