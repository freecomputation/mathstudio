import rawManifest from '../../studio/manifest.json';
import type { RoomId } from '../../shared/types.ts';

export interface ManifestFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StudioManifest {
  version: number;
  base: string;
  units: string;
  images: {
    book: { web: { path: string }; pages: ManifestFrame[]; width: number; height: number };
    cabinet: { web: { path: string }; pedestals: Array<{ x: number; y: number }>; width: number; height: number };
    campus: { web: { path: string }; logoArea: ManifestFrame; width: number; height: number };
    professor: {
      web: { path: string };
      width: number;
      height: number;
      frames: Record<'teach' | 'think' | 'guide' | 'win', ManifestFrame>;
      stage: { left: number; bottom: number; width: number };
    };
    prizes: {
      web: { path: string };
      width: number;
      height: number;
      frames: Record<'abacus' | 'pie' | 'solids' | 'scale' | 'dice' | 'telescope', ManifestFrame>;
    };
    panoramas: {
      web: { path: string };
      width: number;
      height: number;
      frames: Record<RoomId, ManifestFrame>;
    };
    classroom: { web: { path: string }; safeText: ManifestFrame; width: number; height: number };
    workshop: { web: { path: string }; safeText: ManifestFrame; width: number; height: number };
    arcade: { web: { path: string }; safeText: ManifestFrame; width: number; height: number };
    observatory: { web: { path: string }; safeText: ManifestFrame; width: number; height: number };
    wordmark: { web: { path: string }; width: number; height: number };
  };
  icons: Record<string, { path: string; size: [number, number] }>;
  figures: Record<string, { path: string; size: [number, number] }>;
  fonts: Record<'chalk' | 'pixel', { path: string }>;
}

export const manifest = rawManifest as unknown as StudioManifest;

export function resolveStudioPath(relPath: string): string {
  const clean = relPath.replace(/^\.?\//, '');
  const url = `/studio/${clean}`;
  return (globalThis as typeof globalThis & { StudioOfflineAssets?: Record<string, string> }).StudioOfflineAssets?.[url] ?? url;
}

export function iconUrl(name: string): string {
  const entry = manifest.icons[name];
  return resolveStudioPath(entry ? entry.path : `ui/icons/${name}.svg`);
}

export function imageWebUrl(key: keyof StudioManifest['images']): string {
  return resolveStudioPath(manifest.images[key].web.path);
}

const cachedImages = new Map<string, HTMLImageElement>();

export function preloadStudioImage(url: string): void {
  if (typeof Image === 'undefined') return;
  if (cachedImages.has(url)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  cachedImages.set(url, img);
}

export function preloadForState(params: {
  scene: 'campus' | 'book' | 'cabinet' | 'lesson' | 'fair';
  room?: RoomId;
  nextRoom?: RoomId;
}): void {
  const { scene, room, nextRoom } = params;
  if (scene === 'campus') {
    preloadStudioImage(imageWebUrl('campus'));
    preloadStudioImage(imageWebUrl('wordmark'));
    // Preload only the likely next destination (book)
    preloadStudioImage(imageWebUrl('book'));
    return;
  }
  if (scene === 'fair') {
    for (const key of ['arcade','professor','prizes'] as const) preloadStudioImage(imageWebUrl(key));
    return;
  }
  if (scene === 'book') {
    preloadStudioImage(imageWebUrl('book'));
    return;
  }
  if (scene === 'cabinet') {
    preloadStudioImage(imageWebUrl('cabinet'));
    preloadStudioImage(imageWebUrl('prizes'));
    return;
  }
  if (scene === 'lesson') {
    // Cache professor sheet once across lessons
    preloadStudioImage(imageWebUrl('professor'));
    if (room) {
      preloadStudioImage(imageWebUrl(room));
    }
    if (nextRoom && nextRoom !== room) {
      preloadStudioImage(imageWebUrl(nextRoom));
    }
  }
}
