import { createContext, toRaster, type Raster } from './image';

export type SampleName = 'memo' | 'cat' | 'plan' | 'dusk';
export const SAMPLE_NAMES: SampleName[] = ['memo', 'cat', 'plan', 'dusk'];

const WIDTH = 384;
const HEIGHT = 256;

type Painter = (c: CanvasRenderingContext2D) => void;

function fill(c: CanvasRenderingContext2D, color: string): void {
  c.fillStyle = color;
  c.fillRect(0, 0, WIDTH, HEIGHT);
}

const painters: Record<SampleName, Painter> = {
  memo(c) {
    fill(c, '#fff');
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.font = '800 92px Arial, sans-serif';
    c.fillText('4417', WIDTH / 2, 150);
    c.font = '700 30px Arial, sans-serif';
    c.fillText('PIN', WIDTH / 2, 56);
    c.fillRect(64, 186, 256, 8);
    c.fillRect(64, 208, 180, 8);
  },

  cat(c) {
    fill(c, '#e4e4e4');
    c.fillStyle = '#8a8a8a';
    c.fillRect(0, 216, WIDTH, 40);
    c.fillStyle = '#1c1c1c';
    c.strokeStyle = '#1c1c1c';
    c.beginPath(); // body
    c.ellipse(190, 176, 58, 56, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath(); // head
    c.ellipse(190, 92, 46, 40, 0, 0, Math.PI * 2);
    c.fill();
    for (const side of [-1, 1]) {
      c.beginPath(); // ears
      c.moveTo(190 + side * 44, 84);
      c.lineTo(190 + side * 42, 28);
      c.lineTo(190 + side * 10, 58);
      c.fill();
    }
    c.lineWidth = 18; // tail
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(236, 214);
    c.bezierCurveTo(320, 224, 324, 150, 286, 138);
    c.stroke();
    c.fillStyle = '#e4e4e4';
    for (const x of [172, 208]) {
      c.beginPath();
      c.ellipse(x, 90, 8, 10, 0, 0, Math.PI * 2);
      c.fill();
    }
  },

  plan(c) {
    fill(c, '#fff');
    c.fillStyle = '#c9c9c9';
    c.fillRect(32, 28, 124, 88);
    c.fillStyle = '#e6e6e6';
    c.fillRect(156, 28, 196, 124);
    c.strokeStyle = '#1a1a1a';
    c.lineWidth = 8;
    c.strokeRect(32, 28, 320, 200);
    c.beginPath();
    c.moveTo(156, 28);
    c.lineTo(156, 88);
    c.moveTo(156, 116);
    c.lineTo(156, 228);
    c.moveTo(32, 116);
    c.lineTo(108, 116);
    c.moveTo(156, 152);
    c.lineTo(272, 152);
    c.moveTo(308, 152);
    c.lineTo(352, 152);
    c.stroke();
    c.lineWidth = 12; // the spot worth hiding
    c.beginPath();
    c.moveTo(292, 176);
    c.lineTo(320, 204);
    c.moveTo(320, 176);
    c.lineTo(292, 204);
    c.stroke();
  },

  dusk(c) {
    const sky = c.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#4a4a58');
    sky.addColorStop(0.7, '#e8d8c8');
    c.fillStyle = sky;
    c.fillRect(0, 0, WIDTH, HEIGHT);
    c.fillStyle = '#fff4e0';
    c.beginPath();
    c.arc(270, 128, 26, 0, Math.PI * 2);
    c.fill();
    const hills = [
      { base: 170, height: 34, color: '#77707c' },
      { base: 206, height: 26, color: '#38343f' },
    ];
    hills.forEach(({ base, height, color }, i) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, HEIGHT);
      for (let x = 0; x <= WIDTH; x += 4) {
        c.lineTo(x, base - Math.sin(x / 47 + i * 2) * height - Math.sin(x / 19 + i) * 7);
      }
      c.lineTo(WIDTH, HEIGHT);
      c.fill();
    });
    // Sensor noise is what makes real photos hide ECB so well.
    const image = c.getImageData(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < image.data.length; i += 4) {
      for (let channel = 0; channel < 3; channel++) image.data[i + channel] += (Math.random() - 0.5) * 22;
    }
    c.putImageData(image, 0, 0);
  },
};

export function drawSample(name: SampleName): Raster {
  const context = createContext(WIDTH, HEIGHT);
  painters[name](context);
  return toRaster(context);
}
