import { isWorkersRuntime } from './lib/runtime';

export async function register() {
  // The background job worker needs SQLite, FFmpeg and a persistent disk, so it
  // only runs on the Node server. The Sites preview has none of these.
  if (process.env.NEXT_RUNTIME === 'nodejs' && !isWorkersRuntime()) {
    const { startWorker } = await import('./lib/worker');
    startWorker();
  }
}
