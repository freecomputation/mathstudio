/** Unit transport for machines where local TCP listeners are unavailable.
 * Uses the same HTTP request handler, body parser, store and JSON serializer.
 * The default test path still covers real sockets. */
import type { Server } from 'node:http';
import { Readable } from 'node:stream';

export function localRequest(server: Server) {
  return async (url: string, options: RequestInit = {}): Promise<Response> => {
    const path = new URL(url);
    const chunks = options.body ? [Buffer.from(String(options.body))] : [];
    const request = Object.assign(Readable.from(chunks), {
      method: options.method ?? 'GET', url: path.pathname + path.search,
      headers: Object.fromEntries(new Headers(options.headers)),
    });
    return new Promise((resolve, reject) => {
      let status = 200;
      let headers: HeadersInit = {};
      const response = {
        writeHead(code: number, values: HeadersInit) { status = code; headers = values; },
        end(data: string) { resolve(new Response(data, { status, headers })); },
      };
      const handle = server.listeners('request')[0];
      Promise.resolve(Reflect.apply(handle,server,[request,response])).catch(reject);
    });
  };
}
