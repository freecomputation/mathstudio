import type {
  AttemptResult,
  AttemptSubmission,
  CatalogResponse,
  LearnerProgress,
  LessonPayload,
  PracticeActivity,
  ProgressStatePatch,
} from '../../shared/types.ts';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit & { profileId?: string } = {},
): Promise<T> {
  const { profileId, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (profileId) {
    mergedHeaders.set('X-MathStudio-Profile', profileId);
  }
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: mergedHeaders,
      credentials: 'same-origin',
    });
  } catch (err) {
    throw new ApiError(
      err instanceof Error ? err.message : 'Network connection failed',
      0,
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const parsed = (await response.json()) as { error?: string };
      if (parsed?.error) message = parsed.error;
    } catch {
      // Ignore parse error
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export function fetchCatalog(): Promise<CatalogResponse> {
  return requestJson<CatalogResponse>('/api/catalog');
}

export function fetchLesson(lessonId: string): Promise<LessonPayload> {
  return requestJson<LessonPayload>(`/api/lessons/${encodeURIComponent(lessonId)}`);
}

export function requestPracticeVariant(
  lessonId: string,
  step: number,
  excludeActivityId?: string,
): Promise<PracticeActivity> {
  return requestJson<PracticeActivity>(
    `/api/lessons/${encodeURIComponent(lessonId)}/variant`,
    {
      method: 'POST',
      body: JSON.stringify({ step, excludeActivityId }),
    },
  );
}

export function fetchProgress(profileId: string): Promise<LearnerProgress> {
  return requestJson<LearnerProgress>(
    `/api/progress?profileId=${encodeURIComponent(profileId)}`,
    { profileId },
  );
}

export function saveProgressState(
  profileId: string,
  patch: ProgressStatePatch,
): Promise<LearnerProgress> {
  return requestJson<LearnerProgress>('/api/progress/state', {
    method: 'PUT',
    profileId,
    body: JSON.stringify(patch),
  });
}

export function submitAttempt(
  profileId: string,
  submission: AttemptSubmission,
): Promise<AttemptResult> {
  return requestJson<AttemptResult>('/api/attempts', {
    method: 'POST',
    profileId,
    body: JSON.stringify(submission),
  });
}

export function resetProgress(profileId: string): Promise<LearnerProgress> {
  return requestJson<LearnerProgress>('/api/progress/reset', {
    method: 'POST',
    profileId,
    body: JSON.stringify({}),
  });
}
