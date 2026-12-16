import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAppServer } from './app.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';
const dataDir = path.resolve(rootDir, process.env.MATHSTUDIO_DATA_DIR ?? '.data/profiles');
const studioDir = path.resolve(rootDir, 'studio');
const distDir = path.resolve(rootDir, 'dist');

const server = createAppServer({ dataDir, studioDir, distDir });

server.listen(port, host, () => {
  console.log(`Math Studio server listening on http://${host}:${port}`);
});
