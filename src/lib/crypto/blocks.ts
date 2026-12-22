import { BLOCK_SIZE } from './aes';

export interface BlockStats {
  /** For each block, the id of the group of identical blocks it belongs to. */
  ids: Uint32Array;
  /** Size of each group, indexed by group id. */
  counts: number[];
  total: number;
  /** Number of blocks that have at least one identical twin. */
  repeated: number;
  /** Group id of the most common block. */
  topId: number;
}

/** Groups identical 16-byte blocks. An attacker can do this without the key. */
export function analyzeBlocks(data: Uint8Array): BlockStats {
  const total = Math.floor(data.length / BLOCK_SIZE);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const ids = new Uint32Array(total);
  const counts: number[] = [];
  const seen = new Map<string, number>();

  for (let i = 0; i < total; i++) {
    const at = i * BLOCK_SIZE;
    const key = `${view.getUint32(at)},${view.getUint32(at + 4)},${view.getUint32(at + 8)},${view.getUint32(at + 12)}`;
    let id = seen.get(key);
    if (id === undefined) {
      id = counts.length;
      seen.set(key, id);
      counts.push(0);
    }
    counts[id]++;
    ids[i] = id;
  }

  let repeated = 0;
  let topId = 0;
  for (let id = 0; id < counts.length; id++) {
    if (counts[id] > 1) repeated += counts[id];
    if (counts[id] > counts[topId]) topId = id;
  }
  return { ids, counts, total, repeated, topId };
}
