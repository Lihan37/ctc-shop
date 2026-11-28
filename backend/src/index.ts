import 'dotenv/config';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { validateBackendEnv } from './lib/env';
import { db } from './lib/db';
import { handleRequest } from './app';
const config = validateBackendEnv();
const maxBytes = Math.floor(4.4 * 1024 * 1024);
const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of incoming) {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        outgoing.writeHead(413, { 'Content-Type': 'application/json' });
        outgoing.end(JSON.stringify({ error: 'Request exceeds 4 MB upload limit' }));
        return;
      }
      chunks.push(Buffer.from(chunk));
    }
    const headers = new Headers();
    for (const [key, val] of Object.entries(incoming.headers)) {
      if (val) headers.set(key, Array.isArray(val) ? val.join(', ') : val);
    }
    const method = incoming.method || 'GET';
    const req = new Request('http://ctc-backend.internal' + (incoming.url || '/'), {
      method,
      headers,
      ...(!['GET', 'HEAD'].includes(method) ? { body: new Uint8Array(Buffer.concat(chunks)) } : {}),
    });
    const response = await handleRequest(req);
    outgoing.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (key !== 'set-cookie') outgoing.setHeader(key, value);
    });
    const cookies = response.headers.getSetCookie();
    if (cookies.length) outgoing.setHeader('set-cookie', cookies);
    if (response.body) await pipeline(Readable.fromWeb(response.body as ReadableStream), outgoing);
    else outgoing.end();
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ error: 'Request could not be completed' }));
  }
});
server.requestTimeout = 30000;
server.headersTimeout = 15000;
server.listen(config.PORT, '0.0.0.0', () =>
  console.log(JSON.stringify({ event: 'listening', port: config.PORT, service: 'ctc-api' })),
);
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  server.close(async () => {
    await db.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
