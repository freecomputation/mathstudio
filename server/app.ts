import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AttemptSubmission, ProgressStatePatch } from '../shared/types.ts';
import { buildPracticeVariant, getCatalogResponse, getPublicLesson } from './curriculum.ts';
import { ProgressStore, sanitizeProfileId } from './store.ts';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

export interface ServerOptions {
  dataDir: string;
  studioDir: string;
  distDir?: string;
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown, extraHeaders?: Record<string, string>): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody<T>(req: http.IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > 64 * 1024) {
      throw new RangeError('Request body too large');
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text.trim()) {
    throw new RangeError('Empty JSON body');
  }
  return JSON.parse(text) as T;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function resolveProfileId(req: http.IncomingMessage, url: URL): string {
  const fromHeader = req.headers['x-mathstudio-profile'];
  if (typeof fromHeader === 'string' && fromHeader.trim()) {
    return sanitizeProfileId(fromHeader);
  }
  const fromQuery = url.searchParams.get('profileId');
  if (fromQuery) {
    return sanitizeProfileId(fromQuery);
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.mathstudio_profile) {
    return sanitizeProfileId(cookies.mathstudio_profile);
  }
  return 'default-learner';
}

function serveStaticFile(res: http.ServerResponse, rootDir: string, relPath: string): boolean {
  const resolvedRoot = path.resolve(rootDir);
  const candidate = path.resolve(resolvedRoot, relPath);
  if (candidate !== resolvedRoot && !candidate.startsWith(`${resolvedRoot}${path.sep}`)) {
    return false;
  }
  let target = candidate;
  try {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
    }
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      return false;
    }
  } catch {
    return false;
  }
  const ext = path.extname(target).toLowerCase();
  const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(target).pipe(res);
  return true;
}

export function createAppServer(options: ServerOptions): http.Server {
  const store = new ProgressStore(options.dataDir);
  const studioDir = path.resolve(options.studioDir);
  const distDir = options.distDir ? path.resolve(options.distDir) : undefined;

  return http.createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
    const pathname = decodeURIComponent(url.pathname);

    try {
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/catalog') {
        return sendJson(res, 200, getCatalogResponse());
      }

      if (method === 'GET' && pathname.startsWith('/api/lessons/')) {
        const lessonId = pathname.slice('/api/lessons/'.length);
        const lesson = getPublicLesson(lessonId);
        if (!lesson) {
          return sendJson(res, 404, { error: 'Lesson not found' });
        }
        return sendJson(res, 200, lesson);
      }

      if (method === 'POST' && pathname.startsWith('/api/lessons/') && pathname.endsWith('/variant')) {
        const lessonId = pathname.slice('/api/lessons/'.length, -'/variant'.length);
        const body = await readJsonBody<{ step?: number; excludeActivityId?: string }>(req);
        const step = Number.isInteger(body.step) ? (body.step as number) : 1;
        const variant = buildPracticeVariant(lessonId, step, body.excludeActivityId);
        if (!variant) {
          return sendJson(res, 404, { error: 'Variants unavailable for lesson' });
        }
        return sendJson(res, 200, {
          activityId: variant.activityId,
          revision: variant.revision,
          question: variant.question,
          figure: variant.figure,
          choices: variant.choices,
          hint: variant.hint,
          isVariant: true,
        });
      }

      if (method === 'GET' && pathname === '/api/progress') {
        const profileId = resolveProfileId(req, url);
        const progress = store.getProgress(profileId);
        return sendJson(res, 200, progress, {
          'Set-Cookie': `mathstudio_profile=${encodeURIComponent(progress.profileId)}; Path=/; SameSite=Lax`,
        });
      }

      if (method === 'PUT' && pathname === '/api/progress/state') {
        const profileId = resolveProfileId(req, url);
        const patch = await readJsonBody<ProgressStatePatch>(req);
        const progress = store.saveState(profileId, patch);
        return sendJson(res, 200, progress);
      }

      if (method === 'POST' && pathname === '/api/attempts') {
        const profileId = resolveProfileId(req, url);
        const submission = await readJsonBody<AttemptSubmission>(req);
        const result = store.submitAttempt(profileId, submission);
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/progress/reset') {
        const profileId = resolveProfileId(req, url);
        const progress = store.resetProgress(profileId);
        return sendJson(res, 200, progress);
      }

      if (method === 'GET' && (pathname === '/studio' || pathname.startsWith('/studio/'))) {
        const rel = pathname === '/studio' ? 'preview/index.html' : pathname.slice('/studio/'.length);
        if (serveStaticFile(res, studioDir, rel)) return;
        return sendJson(res, 404, { error: 'Studio asset not found' });
      }

      if (method === 'GET' && distDir && fs.existsSync(distDir)) {
        const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
        if (serveStaticFile(res, distDir, rel)) return;
        if (!pathname.startsWith('/api/') && serveStaticFile(res, distDir, 'index.html')) return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status = err instanceof RangeError || err instanceof SyntaxError ? 400 : 500;
      sendJson(res, status, {
        error: err instanceof Error ? err.message : 'Server error',
      });
    }
  });
}
