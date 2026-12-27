// التشفير والإخفاء. الصيغة: "MQL1" | salt 16 | nonce 12 | AES-256-GCM(zlib(JSON))
const Z = '\u200b', O = '\u2060', ITER = 600000, MAGIC = [77, 81, 76, 49];
const te = new TextEncoder(), td = new TextDecoder();
const strip = s => s.replace(/[\u200b\u2060]/g, '');
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());

async function deriveKey(pw, salt) {
  const k = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, salt, obj) {
  const iv = rnd(12), z = await pipe(te.encode(JSON.stringify(obj)), new CompressionStream('deflate'));
  return cat(MAGIC, salt, iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, z)));
}
async function unseal(key, p) {
  const z = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.slice(20, 32) }, key, p.slice(32)));
  return JSON.parse(td.decode(await pipe(z, new DecompressionStream('deflate'))));
}
const saltOf = p => p.slice(4, 20);

function hide(cover, bytes) {
  const h = Array.from(bytes, x => x.toString(2).padStart(8, '0')).join('').replace(/0/g, Z).replace(/1/g, O);
  const w = strip(cover).split(' '), g = w.length - 1;
  if (!g) return w[0] + h;
  const out = [w[0]];
  for (let i = 0; i < g; i++) out.push(' ', h.slice(Math.floor(h.length * i / g), Math.floor(h.length * (i + 1) / g)), w[i + 1]);
  return out.join('');
}
function reveal(text) {
  const h = text.replace(/[^\u200b\u2060]/g, ''), n = h.length >> 3;
  if (n < 48) return null;
  const u = new Uint8Array(n);
  for (let i = 0; i < n * 8; i++) if (h[i] === O) u[i >> 3] |= 128 >> (i & 7);
  return MAGIC.every((m, i) => u[i] === m) ? u : null;
}

// ZIP بسيط من غير مكتبات
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (const x of u) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const parts = [], cd = []; let off = 0;
  const now = new Date(), dt = now.getHours() << 11 | now.getMinutes() << 5, dd = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  for (const f of files) {
    const n = te.encode(f.name), h = new DataView(new ArrayBuffer(26));
    [[0, 20], [2, 0x800], [4, 0], [6, dt], [8, dd]].forEach(([o, v]) => h.setUint16(o, v, true));
    h.setUint32(10, crc(f.data), true); h.setUint32(14, f.data.length, true); h.setUint32(18, f.data.length, true); h.setUint16(22, n.length, true);
    const H = new Uint8Array(h.buffer);
    parts.push(cat([80, 75, 3, 4], H, n, f.data));
    const t = new DataView(new ArrayBuffer(14)); t.setUint32(10, off, true);
    cd.push(cat([80, 75, 1, 2, 20, 0], H, new Uint8Array(t.buffer), n));
    off += 30 + n.length + f.data.length;
  }
  const c = cat(...cd), e = new DataView(new ArrayBuffer(18));
  e.setUint16(4, files.length, true); e.setUint16(6, files.length, true); e.setUint32(8, c.length, true); e.setUint32(12, off, true);
  return cat(...parts, c, [80, 75, 5, 6], new Uint8Array(e.buffer));
}
async function unzip(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.length); let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('zip');
  let p = v.getUint32(e + 16, true); const out = [];
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), lo = v.getUint32(p + 42, true);
    const name = td.decode(u.subarray(p + 46, p + 46 + nl)), st = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    const raw = u.slice(st, st + cs);
    if (!name.endsWith('/')) out.push({ name, data: m === 8 ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
