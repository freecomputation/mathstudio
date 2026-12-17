// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';

// The cursor exporter writes unfiltered, 8-bit RGBA scanlines.
function frame(name: string, size: number) {
  const png = readFileSync(`studio/ui/cursors/glove-${name}.png`);
  expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a');
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]]).toEqual([size, size, 8, 6]);
  const chunks: Buffer[] = [];
  for (let pos = 8; pos < png.length; ) {
    const len = png.readUInt32BE(pos);
    if (png.toString('ascii', pos + 4, pos + 8) === 'IDAT') {
      chunks.push(png.subarray(pos + 8, pos + 8 + len));
    }
    pos += len + 12;
  }
  const rows = inflateSync(Buffer.concat(chunks));
  const stride = 4 * size + 1;
  expect(rows.length).toBe(size * stride);
  for (let y = 0; y < size; y++) expect(rows[y * stride]).toBe(0);
  return (x: number, y: number) => {
    const pos = y * stride + 1 + 4 * x;
    return rows.subarray(pos, pos + 4);
  };
}

test('cursor frames preserve the approved glove, fixed fingertip and open space around the thumb', () => {
  const source = readFileSync('studio/reference/Approved-Glove.png');
  expect(createHash('sha256').update(source).digest('hex'))
    .toBe('5a15b60fb67243e2fd4f5c710334f8d78aa36ce8f0ac9b262a812db8919e73f4');
  for (const scale of [1, 2]) {
    const size = 64 * scale;
    for (const pose of ['idle', 'press', 'down', 'rebound']) {
      const pixel = frame(pose + (scale === 2 ? '@2x' : ''), size);
      for (const x of [0, size - 1]) {
        for (const y of [0, size - 1]) expect(pixel(x, y)[3]).toBe(0);
      }
      const [r, g, b, a] = pixel(5 * scale, 5 * scale);
      expect(a > 127 && Math.max(r, g, b) < 140, pose + ' fingertip').toBe(true);
      if (pose !== 'idle') continue;
      for (const [x, y] of [[13, 12], [11, 37]]) {
        expect(Math.min(...pixel(x * scale, y * scale))).toBeGreaterThan(225);
      }
      expect(pixel(12 * scale, 27 * scale)[3]).toBe(0);
      // Allow one logical pixel of sampling variation around the tiny cuff details.
      const [red, green, blue] = pixel(44 * scale, 53 * scale);
      expect(red > 200 && green > 135 && blue < 95, 'gold star').toBe(true);
      const band = [56, 57, 58, 59].some(y => {
        const [r, g, b, a] = pixel(34 * scale, y * scale);
        return r < 100 && g < 120 && b > 170 && a > 200;
      });
      expect(band, 'cobalt stripe').toBe(true);
    }
  }
});
