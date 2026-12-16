// Bundle the game's own API handler and grading rules for the file:// edition.
// Only the transport and profile storage differ from the Node application.
const path = require('node:path');

module.exports = async function compileBackend(root) {
  const esbuild = require(path.join(root, 'node_modules/esbuild'));

  // ProgressStore writes a temporary file and then renames it. Keep the staging
  // area in memory and commit each final profile in one localStorage write.
  const adapters = {
    'node:http': 'export default { createServer: handler => handler };',
    'node:path': 'export default { resolve: key => key, join: (...parts) => parts.join("/"), sep: "/" };',
    'node:fs': `
      const prefix = 'mathstudio.offline.v1:';
      const pending = new Map();
      const memory = new Map();
      let storage;
      try {
        const key = prefix + 'probe';
        localStorage.setItem(key, '1');
        localStorage.removeItem(key);
        storage = localStorage;
      } catch {
        // The app exposes its session-only warning when browser storage is blocked.
      }
      export default {
        mkdirSync() {},
        readFileSync(key) {
          const value = storage ? storage.getItem(prefix + key) : memory.get(key);
          if (value == null) throw Error('New learner');
          return value;
        },
        writeFileSync(key, value) { pending.set(key, value) },
        renameSync(tmp, key) {
          const value = pending.get(tmp);
          pending.delete(tmp);
          if (value === undefined) throw Error('Missing pending profile');
          if (storage) storage.setItem(prefix + key, value);
          else memory.set(key, value);
        }
      };
    `,
  };

  const entry = `
    import { createAppServer } from './server/app.ts';
    const handle = createAppServer({ dataDir: 'profiles', studioDir: 'studio' });
    const fetchResource = window.fetch.bind(window);
    window.fetch = async function (url, init = {}) {
      if (typeof url !== 'string' || !url.startsWith('/api/')) {
        return fetchResource(url, init);
      }
      const request = {
        method: init.method || 'GET',
        url,
        headers: Object.fromEntries(new Headers(init.headers)),
        async *[Symbol.asyncIterator]() {
          if (init.body != null) yield new TextEncoder().encode(String(init.body));
        }
      };
      let response;
      const target = {
        status: 200,
        writeHead(code) { this.status = code },
        end(data) {
          response = new Response(data, {
            status: this.status,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      };
      await handle(request, target);
      if (!response) throw Error('Missing local lesson response');
      return response;
    };
  `;

  // Each request above has a single body chunk. Supply only the Buffer helpers
  // used by readJsonBody, scoped to the bundle so the React code stays intact.
  const bufferShim = `
    (() => {
      const Buffer = {
        isBuffer: value => value instanceof Uint8Array,
        from: value => new TextEncoder().encode(value),
        concat: chunks => ({ toString: () => new TextDecoder().decode(chunks[0]) })
      };
  `;
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: root, sourcefile: 'offline-bridge.js' },
    platform: 'browser',
    format: 'iife',
    bundle: true,
    write: false,
    target: 'es2020',
    minify: true,
    define: { 'process.pid': '1' },
    banner: { js: bufferShim },
    footer: { js: '})();' },
    plugins: [{
      name: 'offline-backend',
      setup(build) {
        build.onResolve({ filter: /^node:/ }, args => ({ path: args.path, namespace: 'offline' }));
        build.onLoad({ filter: /.*/, namespace: 'offline' }, args => {
          const contents = adapters[args.path];
          if (!contents) throw Error('Missing offline adapter for ' + args.path);
          return { contents, loader: 'js' };
        });
      },
    }],
  });
  return result.outputFiles[0].text;
};
