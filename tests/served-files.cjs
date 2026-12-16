// Run after npm run build. Stream the generated page and actual files through
// the Node handler with no listener or learner profile.
const { createAppServer } = require('../server/app.ts');
const fs = require('node:fs');
const path = require('node:path');
const { Readable, Writable } = require('node:stream');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const dataDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'studio-serve-'));
const api = createAppServer({
  dataDir,
  distDir: path.join(root, 'dist'),
  studioDir: path.join(root, 'studio'),
});
function read(url, mime) {
  return new Promise((resolve, reject) => {
    const request = Object.assign(Readable.from([]), {url, method: 'GET', headers: {}});
    const chunks = [];
    const response = new Writable({
      write(chunk, encoding, done) { chunks.push(chunk); done(); },
    });
    response.writeHead = (status, headers) => {
      if (status !== 200 || !headers['Content-Type'].startsWith(mime)) {
        reject(new Error(url + ' served with ' + status + ' ' + headers['Content-Type']));
      }
    };
    response.on('finish', () => resolve(Buffer.concat(chunks)));
    response.on('error', reject);
    Promise.resolve(api.listeners('request')[0](request, response)).catch(reject);
  });
}
(async () => {
  const html = (await read('/', 'text/html')).toString();
  assert(html.includes('id="root"'));
  const files = Array.from(html.matchAll(/(?:href|src)="(\/[^"]+)"/g), m => m[1]);
  const mime = {'.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml'};
  assert(files.some(x => x.endsWith('.js')) && files.some(x => x.endsWith('.css')));
  for (const url of files) {
    const bytes = await read(url, mime[path.extname(url)]);
    assert(bytes.length > 0);
    if (url.endsWith('.js')) assert(bytes.includes('/studio/preview/audio/'));
  }
  for (const name of ['arcade','book','cabinet','campus','classroom','effects','observatory','workshop']) {
    const url = '/studio/preview/audio/' + name + '.mp3';
    assert.deepEqual(await read(url, 'audio/mpeg'), fs.readFileSync(path.join(root,url)));
  }
  const preview = (await read('/studio/preview/', 'text/html')).toString();
  assert(preview.includes('src="audio.js"'));
  console.log('Served production root and bundle, reference preview, and all eight MP3 files with expected MIME and bytes.');
})().finally(() => fs.rmdirSync(dataDir)).catch(error => {console.error(error); process.exitCode = 1;});
