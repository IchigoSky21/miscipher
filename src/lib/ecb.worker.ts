import { runImageJob, type ImageJob } from './image-job';

self.onmessage = async ({ data }: MessageEvent<{ id: number; job: ImageJob }>) => {
  const result = await runImageJob(data.job);
  self.postMessage(
    { id: data.id, result },
    { transfer: [result.data.buffer, result.stats.ids.buffer as ArrayBuffer] },
  );
};
