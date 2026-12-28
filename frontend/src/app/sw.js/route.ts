import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Written once while building, so every build is a new worker that replaces the old cache.
export const dynamic = 'force-static';

export async function GET() {
  const worker = await readFile(
    join(process.cwd(), 'src/service-worker/offline-worker.js'),
    'utf8',
  );
  return new Response(`const VERSION = '${randomUUID()}';\n${worker}`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
