import type { Theme } from './theme.svelte';

/** The security-envelope pattern. One bit decides how each tile is turned. */

const TILE = 26; // CSS pixels
const COLORS: Record<Theme, string> = { light: '#2f4b8f', dark: '#4a65b0' };

function drawTile(size: number, flipped: boolean, color: string): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const c = tile.getContext('2d')!;
  c.strokeStyle = color;
  c.lineWidth = (size * 3) / TILE;
  const corners = flipped
    ? [[size, 0], [0, size]]
    : [[0, 0], [size, size]];
  for (const [x, y] of corners) {
    for (const radius of [0.3, 0.5, 0.7]) {
      c.beginPath();
      c.arc(x, y, size * radius, 0, Math.PI * 2);
      c.stroke();
    }
  }
  return tile;
}

/** Fills the canvas by stamping two prepared tiles, which is far cheaper than drawing arcs. */
export function drawTint(canvas: HTMLCanvasElement, bits: Uint8Array, theme: Theme): void {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  const size = Math.round(TILE * ratio);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const tiles = [false, true].map((flipped) => drawTile(size, flipped, COLORS[theme]));
  let index = 0;
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      const bit = (bits[(index >> 3) % bits.length] >> (index & 7)) & 1;
      context.drawImage(tiles[bit], x, y);
      index++;
    }
  }
}
