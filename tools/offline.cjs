// From the project root, run npm run build, then node tools/offline.cjs [output.html].
const path = require('node:path');
const fs = require('node:fs');
const compileBackend = require('./backend.cjs');

const mime = {
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf',
  '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff',
};
const script = source => '<script>' + source.replace(/<\/script/gi, '<\\/script') + '</script>';
const text = file => fs.readFileSync(file, 'utf8');

async function offline(root, destination) {
  const dist = path.join(root, 'dist');
  const studio = path.join(root, 'studio');
  const manifest = JSON.parse(text(path.join(studio, 'manifest.json')));
  function assetFile(url) {
    if (url.startsWith('/studio/')) return path.join(root, url);
    if (url.startsWith('/assets/')) return path.join(dist, url);
    throw Error('Unexpected asset reference ' + url);
  }
  function inline(url) {
    if (url.startsWith('data:')) return url;
    const file = assetFile(url);
    const type = mime[path.extname(file)];
    if (!type) throw Error('Unsupported file type ' + file);
    return 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
  }
  const art = {};
  for (const item of [...Object.values(manifest.images).map(item => item.web), ...Object.values(manifest.icons)]) {
    const key = '/studio/' + item.path;
    art[key] = inline(key);
  }

  const audioDir = path.join(studio, 'preview', 'audio');
  const audio = {};
  for (const id of ['campus', 'book', 'classroom', 'workshop', 'arcade', 'observatory', 'cabinet', 'effects']) {
    audio[id] = fs.readFileSync(path.join(audioDir, id + '.mp3')).toString('base64');
  }

  // Embed the production build as a classic script after the root element.
  // Relative ESM imports and module preload requests cannot run over file://.
  let main;
  let html = text(path.join(dist, 'index.html'))
    .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g, (tag, url) => {
      const source = text(assetFile(url));
      if (!tag.includes('type="module"')) return script(source);
      if (main) throw Error('Expected a single application module');
      main = source;
      return '';
    })
    .replace(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/g, (tag, url) => {
      if (tag.includes('modulepreload')) throw Error('Use a single Vite chunk for offline builds');
      if (!url.endsWith('.css')) return tag.replace(url, inline(url));
      const css = text(assetFile(url)).replace(/url\((['"]?)([^'")]+)\1\)/g, (_, _quote, file) => {
        if (file.startsWith('#')) return 'url(' + file + ')';
        return 'url("' + inline(file) + '")';
      });
      return '<style>' + css + '</style>';
    });

  if (!main || !main.includes('StudioOfflineAssets') || !main.includes('StudioAudioClips')) {
    throw Error('Run npm run build with the offline asset and music hooks before packing.');
  }
  const resources = script(
    'globalThis.StudioOfflineAssets=' + JSON.stringify(art) +
    ';globalThis.StudioAudioClips=' + JSON.stringify(audio) + ';',
  );
  const backend = script(await compileBackend(root));
  const esbuild = require(path.join(root, 'node_modules/esbuild'));
  const { code } = await esbuild.transform(main, {
    format: 'iife',
    target: 'es2020',
    minify: true,
    legalComments: 'inline',
  });
  const app = script(code);
  const license = text(path.join(studio, 'ui', 'type', 'chalk', 'OFL.txt'));
  const notice = '<script type="text/plain" id="caveat-license">' + license + '</script>';
  html = html.replace('</body>', () => resources + backend + app + notice + '\n</body>');
  if (!html.includes('globalThis.StudioOfflineAssets=')) throw Error('Unable to embed the app');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
  console.log(destination, fs.statSync(destination).size, 'bytes');
}

module.exports = offline;
if (require.main === module) {
  offline(process.cwd(), path.resolve(process.argv[2] || 'Math-Studio.html')).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
