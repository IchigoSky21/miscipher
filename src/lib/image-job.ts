import { encryptEcb } from './crypto/aes';
import { analyzeBlocks, type BlockStats } from './crypto/blocks';
import { counterBlock, encryptCtr, randomBytes } from './crypto/ctr';

export interface ImageJob {
  mode: 'wrong' | 'right';
  key: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

export interface ImageResult {
  data: Uint8Array<ArrayBuffer>;
  stats: BlockStats;
}

export async function runImageJob({ mode, key, data }: ImageJob): Promise<ImageResult> {
  const result =
    mode === 'wrong' ? encryptEcb(key, data) : await encryptCtr(key, counterBlock(randomBytes(12)), data);
  return { data: result, stats: analyzeBlocks(result) };
}

let worker: Worker | null | undefined;
let nextId = 0;
const waiting = new Map<number, { job: ImageJob; resolve: (result: ImageResult) => void }>();

function startWorker(): Worker | null {
  try {
    const created = new Worker(new URL('./ecb.worker.ts', import.meta.url), { type: 'module' });
    created.onmessage = ({ data }: MessageEvent<{ id: number; result: ImageResult }>) => {
      waiting.get(data.id)?.resolve(data.result);
      waiting.delete(data.id);
    };
    created.onerror = () => {
      // No worker available: finish everything on the main thread instead.
      created.terminate();
      worker = null;
      for (const { job, resolve } of waiting.values()) void runImageJob(job).then(resolve);
      waiting.clear();
    };
    return created;
  } catch {
    return null;
  }
}

/** Encrypts and analyses an image without blocking scrolling or taps. */
export function encryptImage(job: ImageJob): Promise<ImageResult> {
  if (worker === undefined) worker = startWorker();
  const target = worker;
  if (!target) return runImageJob(job);
  return new Promise((resolve) => {
    const id = nextId++;
    waiting.set(id, { job, resolve });
    target.postMessage({ id, job });
  });
}
