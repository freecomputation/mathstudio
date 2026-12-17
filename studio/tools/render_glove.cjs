// Regenerate the transparent 44 px native cursor frames with Node 24+.
// Keep the tip at (4, 4) while the palm travels up and left.
const { writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { crc32, deflateSync } = require('node:zlib');
const dir = join(__dirname, '../ui/cursors');
mkdirSync(dir, { recursive: true });

function uint(n) {
  const n32 = Buffer.alloc(4);
  n32.writeUInt32BE(n);
  return n32;
}
function chunk(name, bytes) {
  const payload = Buffer.concat([Buffer.from(name), bytes]);
  return Buffer.concat([uint(bytes.length), payload, uint(crc32(payload))]);
}
function png(rgba) {
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR', Buffer.concat([uint(size), uint(size), Buffer.from([8,6,0,0,0])])),
    chunk('IDAT', deflateSync(rgba, {level: 9})),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const ink = '#101334', white = '#ffffff';
const colors = { '#': ink, w: white, s: '#bfc8ff', v: '#727ce1',
  b: '#1936e5', y: '#ffe12e', g: '#ed9f04' };
const size = 44;
const palm = [
  '                 wwww',
  '               wwwwwwww',
  '              wwwwwwwwww    www',
  '             swwwwwwwwww#swwwwwww',
  '            w#swwwwwwwww#swwwwwwww',
  '           www#swwwwwwwww#swwwwwwww',
  '          wwww#sswwwwwwww#swwwwwwww',
  '          wwwww#swwwwwwww#swwwwwwwww',
  '         swwwww#sswwwwwwv#wwwwwwwwww',
  '         sswwwwvvwwwwwwwwwwwwwwwwwwww',
  '         ssswwwwwwwwwwwwwwwwwwwwwwwww',
  '          sswwwwwwwwwwwwwwwwwwwwwwwww',
  '     wwww sswwwwwwwwwwwwwwwwwwwwwwwws',
  '   wwwwwwwvswwwwwwwwwwwwwwwvvwwwwwwws',
  '  wwwwwwwww#wwwwwwwwwwwwwvvwwwwwwwwss',
  ' wwwwwwwwwwwwwwwwwwwwwwwvwwwwwwwwwsss',
  ' wwwwwwwwwwwwwwwwwwwwwwwwwwwvvwwwwsss',
  ' swwwwwwwwwwwwwwwwwwwwwwwwvvwwwwwssss',
  '  sswwwwwwwwwwwwwwwwwwwwwvwwwwwsssss',
  '   sssssswwwwwwwwwwwwwwwwwwwwssssss',
  '     ssssssswwwwwwwwwwwwwwwssssss',
  '         ssssswwwwwwwwwwwssssss',
  '           ssssswwwwwwssssssss',
  '             sssssssssssssss',
  '               ssssssssss',
];
const cuff = [
  '                 #####',
  '               ##wwwww',
  '             ##wwwwwwww',
  '           ##wwwwwwwwwb',
  '          ##wwwwwwwwbbb',
  '        ##wwwwwwwwbbbww',
  '      ##wwwwwwwbbbbwwws',
  ' #####wwwwwwwbbbbwwwss',
  'wwwwwwwwwwbbbbbwwwsss',
  'wwwwwwbbbbbbwwwwss',
  'bbbbbbbbbwwwwwsss',
  'wwwwwwwwwwwssss',
  ' sssssssssss',
  '   ssssss',
];
const pin = ['  g  ', ' gyg ', 'gyyyg', ' gyg ', '  g  '];

function sprite(shift, impact) {
  // Each PNG row starts with the zero filter byte.
  const stride = 1 + size * 4;
  const rgba = Buffer.alloc(stride * size);
  function dot(x,y,color) {
    if (x < 0 || x >= size || y < 0 || y >= size) throw Error('Clipped frame');
    rgba.writeUInt32BE(parseInt(color.slice(1)+'ff',16), y*stride + 1 + x*4);
  }
  const art = Array.from({length: size}, () => []);
  const stamp = (rows, x, y) => rows.forEach((row, j) => {
    for (let i = 0; i < row.length; ++i) {
      if (colors[row[i]]) art[y + j][x + i] = colors[row[i]];
    }
  });
  // Pose the two segments of the pointing finger around its fixed tip.
  stamp(['  wwww',' wwwwww','wwwwwwww','swwwwwwww','sswwwwwwww'], 3, 3);
  const bent = Math.max(0, -shift);
  for (let y = 8; y <= 21 + shift; y++) {
    const curl = Math.round(bent * Math.max(0, 1 - Math.abs(y - 11) / 4));
    const start = y - 5 + curl;
    const length = 11 - (y === 8 ? 1 : 0);
    stamp(['sss' + 'w'.repeat(length - 3)], start, y);
  }
  stamp(palm, 3 + shift, 10 + shift);
  stamp(cuff, 17 + shift, 28 + shift);
  stamp(pin, 26 + shift, 34 + shift);

  // Step the outer ink border by a single pixel, even on diagonals.
  art.forEach((row, y) => row.forEach((_, x) => {
    for (let i = x-1; i <= x+1; i++)
      for (let j = y-1; j <= y+1; j++) dot(i,j,ink);
  }));
  if (impact) stamp(['   y    y','   g   y',' y','  g'], 0, 0);
  art.forEach((row, y) => row.forEach((color, x) => dot(x,y,color)));
  return png(rgba);
}

const poses = {idle: [0, false], press: [-2, true], down: [-3, false], rebound: [1, false]};
for (const [name, args] of Object.entries(poses)) {
  writeFileSync(join(dir,'glove-'+name+'.png'), sprite(...args));
}
