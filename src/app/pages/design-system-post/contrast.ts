// WCAG contrast, measured from what the browser actually renders: the computed colour goes
// through a 1px canvas, so oklch(), color-mix() and friends all end up as plain sRGB.
let ctx: CanvasRenderingContext2D | null = null;

export function rgb(color: string): [number, number, number] {
  ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx) return [0, 0, 0];
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function luminance([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function ratio(a: string, b: string): number {
  const la = luminance(rgb(a));
  const lb = luminance(rgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** The ratio between an element's text colour and its nearest painted background. */
export function textRatio(el: HTMLElement): number {
  return ratio(getComputedStyle(el).color, backgroundOf(el));
}

export function backgroundOf(el: HTMLElement): string {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const bg = getComputedStyle(n).backgroundColor;
    if (rgbaAlpha(bg) > 0) return bg;
  }
  return '#fff';
}

function rgbaAlpha(color: string): number {
  if (color === 'transparent') return 0;
  const m = color.match(/\/\s*([\d.]+)\)|rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/);
  return m ? Number(m[1] ?? m[2]) : 1;
}

export const fmt = (r: number) => `${r.toFixed(2)}:1`;
