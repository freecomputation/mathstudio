// Compile the approved, unmodified RGB master into native cursor textures.
// Run with Node 24+. No drawing commands or replacement artwork.
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { crc32, deflateSync, inflateSync } = require('node:zlib');
const { createHash } = require('node:crypto');

const dir = join(__dirname, '../ui/cursors');
const master = readFileSync(join(__dirname, '../reference/Approved-Glove.png'));
const approved = '5a15b60fb67243e2fd4f5c710334f8d78aa36ce8f0ac9b262a812db8919e73f4';
if (createHash('sha256').update(master).digest('hex') !== approved)
  throw Error('Unexpected glove master. Check studio/reference/Approved-Glove.png.');

// This specific PNG has 8-bit, non-interlaced RGB samples.
const width = master.readUInt32BE(16), height = master.readUInt32BE(20);
function pixels() {
  const parts = [];
  for (let i = 8; i < master.length;) {
    const n = master.readUInt32BE(i);
    if (master.toString('ascii', i+4, i+8) === 'IDAT') parts.push(master.subarray(i+8,i+8+n));
    i += n + 12;
  }
  const rows = inflateSync(Buffer.concat(parts));
  const stride = 3 * width;
  const rgb = Buffer.alloc(stride * height);
  for (let y = 0, i = 0, pos = 0; y < height; y++) {
    const filter = rows[pos++];
    for (let x = 0; x < stride; x++, i++) {
      const a = x >= 3 ? rgb[i-3] : 0;
      const b = y ? rgb[i-stride] : 0;
      const c = x >= 3 && y ? rgb[i-stride-3] : 0;
      let predict = 0;
      if (filter === 1) predict = a;
      if (filter === 2) predict = b;
      if (filter === 3) predict = (a+b) >> 1;
      if (filter === 4) {
        const da = Math.abs(b-c), db = Math.abs(a-c), dc = Math.abs(a+b-2*c);
        predict = da <= db && da <= dc ? a : db <= dc ? b : c;
      }
      rgb[i] = predict + rows[pos++];
    }
  }
  return rgb;
}
const rgb = pixels();
function uint(n) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(n);
  return bytes;
}
function chunk(name, bytes) {
  const data = Buffer.concat([Buffer.from(name), bytes]);
  return Buffer.concat([uint(bytes.length), data, uint(crc32(data))]);
}
function png(size, rgba) {
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR', Buffer.concat([uint(size), uint(size), Buffer.from([8,6,0,0,0])])),
    chunk('IDAT', deflateSync(rgba, {level: 9})),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Rig the index finger along its diagonal axis. The tip stays planted,
// the middle joint rises and the palm and cuff move together as one piece.
// At rest the mapping is the identity, including every step of the outline.
function texture(size, travel, bend) {
  // A 1280-square surface fits the whole 1254-square source plus recoil.
  // Sum covered samples before division to keep the navy edges free of green.
  const step = 1280 / size;
  const sums = new Uint32Array(size * size * 4);
  for (let y = 0; y < 1280; y++) {
    for (let x = 0; x < 1280; x++) {
      const joint = Math.max(0, Math.min(1, (x+y-375) / 460));
      const along = travel * joint;
      const across = bend * Math.sin(Math.PI * joint);
      const u = Math.round(x + along - across), v = Math.round(y + along + across);
      if (u < 0 || v < 0 || u >= width || v >= height) continue;
      const src = 3 * (v*width + u);
      const r = rgb[src], g = rgb[src+1], b = rgb[src+2];
      if (g > r + 18 && g > b + 2) continue;  // transparent chalkboard key
      const dest = 4 * (Math.floor(y/step)*size + Math.floor(x/step));
      sums[dest] += r;
      sums[dest+1] += g;
      sums[dest+2] += b;
      sums[dest+3]++;
    }
  }
  const stride = 1 + size * 4;
  const out = Buffer.alloc(size * stride);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y*size+x)*4, hits = sums[i+3];
      if (!hits) continue;
      const at = y*stride + 1 + x*4;
      for (let ch=0;ch<3;ch++) out[at+ch] = Math.round(sums[i+ch]/hits);
      out[at+3] = Math.round(255*hits/(step*step));
    }
  }
  return png(size, out);
}

mkdirSync(dir, {recursive: true});
const poses = {idle: [0,0], press: [50,31], down: [64,42], rebound: [-16,-7]};
for (const [name,args] of Object.entries(poses)) {
  writeFileSync(join(dir, 'glove-'+name+'.png'), texture(64, ...args));
  writeFileSync(join(dir, 'glove-'+name+'@2x.png'), texture(128, ...args));
}
