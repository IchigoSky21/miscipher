import type { Theme } from './theme.svelte';

/** Raw RGBA pixels. Width is always a multiple of 4, so one row is whole AES blocks. */
export interface Raster {
  width: number;
  height: number;
  data: Uint8Array<ArrayBuffer>;
}

export const PIXELS_PER_BLOCK = 4;
const MAX_SIDE = 512;

type Color = readonly [number, number, number];
const TINT: Color = [47, 75, 143];
const PAPER: Color = [251, 252, 254];
const NIGHT_TINT: Color = [22, 31, 62];
const NIGHT_PAPER: Color = [178, 195, 238];
const LEAK_DARK: Color = [150, 30, 22];
const LEAK_LIGHT: Color = [232, 92, 80];

export function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

export function toRaster(context: CanvasRenderingContext2D): Raster {
  const { width, height } = context.canvas;
  return { width, height, data: new Uint8Array(context.getImageData(0, 0, width, height).data) };
}

/** Decodes, shrinks and flattens an uploaded file. Rejects if it is not an image. */
export async function rasterFromFile(file: File): Promise<Raster> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(4, Math.round((bitmap.width * scale) / PIXELS_PER_BLOCK) * PIXELS_PER_BLOCK);
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const context = createContext(width, height);
  context.fillStyle = '#fff'; // transparent areas become white
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return toRaster(context);
}

/** 256 packed colors from dark to light, so painting is one lookup per pixel. */
function palette(dark: Color, light: Color): Uint32Array {
  const bytes = new Uint8ClampedArray(256 * 4);
  for (let level = 0; level < 256; level++) {
    for (let c = 0; c < 3; c++) bytes[level * 4 + c] = dark[c] + ((light[c] - dark[c]) * level) / 255;
    bytes[level * 4 + 3] = 255;
  }
  return new Uint32Array(bytes.buffer);
}
const PLAIN_COLORS: Record<Theme, Uint32Array> = {
  light: palette(TINT, PAPER),
  dark: palette(NIGHT_TINT, NIGHT_PAPER),
};
const LEAK_COLORS = palette(LEAK_DARK, LEAK_LIGHT);

/**
 * Renders raw bytes as a two-tone picture using the first byte of every pixel.
 * Blocks that share `selected` are painted red.
 */
export function render(
  { width, height, data }: Raster,
  theme: Theme,
  ids: Uint32Array | null = null,
  selected: number | null = null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(width, height);
  const out = new Uint32Array(image.data.buffer);
  const plainColors = PLAIN_COLORS[theme];
  for (let pixel = 0; pixel < out.length; pixel++) {
    const marked = ids !== null && selected !== null && ids[pixel >> 2] === selected;
    out[pixel] = (marked ? LEAK_COLORS : plainColors)[data[pixel * 4]];
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
