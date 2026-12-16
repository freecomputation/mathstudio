import type { LearnerProgress } from '../../shared/types.ts';

const NAMESPACE = 'mathstudio.app.1';
const PROFILE_KEY = `${NAMESPACE}:profileId`;
const MUTED_KEY = `${NAMESPACE}:muted`;
const SNAPSHOT_KEY = `${NAMESPACE}:snapshot`;

let memoryProfileId: string | null = null;
let memoryMuted = false;
let memorySnapshot: LearnerProgress | null = null;
let storageHealthy: boolean | null = null;

function createFallbackId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `learner-${crypto.randomUUID()}`;
  }
  return `learner-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function probeStorage(): boolean {
  try {
    const testKey = `${NAMESPACE}:probe`;
    window.localStorage.setItem(testKey, '1');
    const val = window.localStorage.getItem(testKey);
    window.localStorage.removeItem(testKey);
    storageHealthy = val === '1';
  } catch {
    storageHealthy = false;
  }
  return storageHealthy;
}

export function isStorageAvailable(): boolean {
  if (storageHealthy === null) {
    return probeStorage();
  }
  return storageHealthy;
}

export function getOrCreateProfileId(): string {
  if (memoryProfileId) return memoryProfileId;
  try {
    const existing = window.localStorage.getItem(PROFILE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      memoryProfileId = existing;
      storageHealthy = true;
      return existing;
    }
    const created = createFallbackId();
    window.localStorage.setItem(PROFILE_KEY, created);
    memoryProfileId = created;
    storageHealthy = true;
    return created;
  } catch {
    storageHealthy = false;
    memoryProfileId = memoryProfileId ?? createFallbackId();
    return memoryProfileId;
  }
}

export function getStoredMuted(): boolean {
  try {
    const raw = window.localStorage.getItem(MUTED_KEY);
    if (raw !== null) {
      memoryMuted = raw === 'true';
    }
    storageHealthy = true;
  } catch {
    storageHealthy = false;
  }
  return memoryMuted;
}

export function setStoredMuted(muted: boolean): void {
  memoryMuted = muted;
  try {
    window.localStorage.setItem(MUTED_KEY, String(muted));
    storageHealthy = true;
  } catch {
    storageHealthy = false;
  }
}

export function readLocalSnapshot(): LearnerProgress | null {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    storageHealthy = true;
    if (!raw) return memorySnapshot;
    const parsed = JSON.parse(raw) as LearnerProgress;
    memorySnapshot = parsed;
    return parsed;
  } catch {
    storageHealthy = false;
    return memorySnapshot;
  }
}

export function writeLocalSnapshot(progress: LearnerProgress): void {
  memorySnapshot = progress;
  try {
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(progress));
    storageHealthy = true;
  } catch {
    storageHealthy = false;
  }
}

export function clearLocalSnapshot(): void {
  memorySnapshot = null;
  try {
    window.localStorage.removeItem(SNAPSHOT_KEY);
    storageHealthy = true;
  } catch {
    storageHealthy = false;
  }
}
