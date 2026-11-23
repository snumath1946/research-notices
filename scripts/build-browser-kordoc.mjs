import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const kordocDist = join(rootDir, 'node_modules/kordoc/dist');
const pakoMinPath = join(rootDir, 'node_modules/pako/dist/pako.min.js');
const cfbPath = join(rootDir, 'node_modules/cfb/cfb.js');
const jszipMinPath = join(rootDir, 'dist/vendor/jszip/jszip.min.js');
const markdownItMinPath = join(rootDir, 'dist/vendor/markdown-it/markdown-it.min.js');
const outDir = join(rootDir, 'dist/vendor/kordoc');

const ALL_CHUNKS = [
  'chunk-BVJX756H.js', 'chunk-QJWSNET3.js', 'chunk-NRHDHCJN.js', 'chunk-CEYITKNO.js',
  'chunk-OE76DPYB.js', 'chunk-N4WIRSNW.js', 'chunk-CG6DUPWU.js', 'chunk-RJCXOE4N.js',
  'chunk-AHJOET62.js', 'chunk-T3CW5OXA.js', 'chunk-RCFCHOMY.js', 'chunk-63UKHBUV.js',
  'chunk-W5CMIZUB.js', 'chunk-O5YMQ22P.js', 'chunk-EWUBFEPZ.js', 'chunk-ZMLZVD3J.js',
  'chunk-YZ3IKQLX.js', 'chunk-HS4V42R5.js', 'chunk-3UIIEZBT.js', 'chunk-5TRTCMDI.js',
  'chunk-6VSEMZ2J.js', 'chunk-A36NOLXN.js', 'chunk-OP4EPPXU.js', 'chunk-HVXDD6QZ.js',
  'chunk-G5XEBGZD.js', 'chunk-PE2Z234F.js', 'chunk-GEWICG46.js', 'parser-TCYP5RBA.js',
  'chunk-NXDACGEH.js', 'chunk-RWWLUT3Z.js', 'chunk-BDBVGJW3.js', 'chunk-RR7F4MV7.js',
  'page-range-JCP6H7KY.js'
];

function buildUmdEsmWrapper(umdCode, globalName) {
  return `const _mod = { exports: {} };
const _self = {};
(function(module, exports, window, self, globalThis) {
${umdCode}
})(_mod, _mod.exports, _self, _self, _self);
const exported = (typeof _mod.exports === 'function' || (_mod.exports && Object.keys(_mod.exports).length > 0)) ? _mod.exports : _self[${JSON.stringify(globalName)}];
export default exported;
`;
}

function buildShimSource(pakoUmd, cfbUmd) {
  return `// Self-contained browser shims for kordoc 4.25.2 (PDF, HWPX, HWP5, DOCX, XLSX + HWPX Generator)
if (typeof globalThis.Buffer === 'undefined') {
  class MiniBuffer extends Uint8Array {
    _dv() { return new DataView(this.buffer, this.byteOffset, this.byteLength); }
    readUInt8(o = 0) { return this[o]; }
    readInt8(o = 0) { return this._dv().getInt8(o); }
    readUInt16LE(o = 0) { return this._dv().getUint16(o, true); }
    readInt16LE(o = 0) { return this._dv().getInt16(o, true); }
    readUInt32LE(o = 0) { return this._dv().getUint32(o, true); }
    readInt32LE(o = 0) { return this._dv().getInt32(o, true); }
    readBigUInt64LE(o = 0) { return this._dv().getBigUint64(o, true); }
    writeUInt8(v, o = 0) { this[o] = v & 0xff; return o + 1; }
    writeUInt16LE(v, o = 0) { this._dv().setUint16(o, v, true); return o + 2; }
    writeInt16LE(v, o = 0) { this._dv().setInt16(o, v, true); return o + 2; }
    writeUInt32LE(v, o = 0) { this._dv().setUint32(o, v >>> 0, true); return o + 4; }
    writeInt32LE(v, o = 0) { this._dv().setInt32(o, v | 0, true); return o + 4; }
    subarray(start, end) {
      const sub = super.subarray(start, end);
      Object.setPrototypeOf(sub, MiniBuffer.prototype);
      return sub;
    }
    slice(start, end) {
      const sl = super.slice(start, end);
      const out = new MiniBuffer(sl.length);
      out.set(sl);
      return out;
    }
    copy(target, targetStart = 0, sourceStart = 0, sourceEnd = this.length) {
      const sub = super.subarray(sourceStart, sourceEnd);
      target.set(sub, targetStart);
      return sub.length;
    }
    toString(enc = 'utf8', start = 0, end = this.length) {
      const sub = super.subarray(start, end);
      const e = String(enc || 'utf8').toLowerCase();
      if (e === 'base64') {
        let bin = '';
        for (let i = 0; i < sub.length; i += 32768) bin += String.fromCharCode(...sub.subarray(i, i + 32768));
        return btoa(bin);
      }
      if (e === 'hex') return [...sub].map(b => b.toString(16).padStart(2, '0')).join('');
      if (e === 'utf16le' || e === 'ucs2' || e === 'utf-16le') return new TextDecoder('utf-16le').decode(sub);
      if (e === 'latin1' || e === 'binary') {
        let s = '';
        for (let i = 0; i < sub.length; i++) s += String.fromCharCode(sub[i]);
        return s;
      }
      return new TextDecoder('utf-8').decode(sub);
    }
  }
  MiniBuffer.prototype._isBuffer = true;
  MiniBuffer.isBuffer = v => v instanceof MiniBuffer || Boolean(v && v._isBuffer);
  MiniBuffer.byteLength = (str, enc = 'utf8') => MiniBuffer.from(str, enc).length;
  MiniBuffer.from = (input, encodingOrOffset, length) => {
    if (input instanceof MiniBuffer) {
      const out = new MiniBuffer(input.length);
      out.set(input);
      return out;
    }
    if (input instanceof ArrayBuffer) {
      const view = typeof encodingOrOffset === 'number'
        ? new Uint8Array(input, encodingOrOffset, length ?? (input.byteLength - encodingOrOffset))
        : new Uint8Array(input);
      const out = new MiniBuffer(view.length);
      out.set(view);
      return out;
    }
    if (ArrayBuffer.isView(input)) {
      const view = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      const out = new MiniBuffer(view.length);
      out.set(view);
      return out;
    }
    if (typeof input === 'string') {
      const e = String(encodingOrOffset || 'utf8').toLowerCase();
      if (e === 'base64') {
        const bin = atob(input.replace(/\\s+/g, ''));
        const out = new MiniBuffer(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }
      if (e === 'utf16le' || e === 'ucs2') {
        const out = new MiniBuffer(input.length * 2);
        for (let i = 0; i < input.length; i++) {
          const code = input.charCodeAt(i);
          out[i * 2] = code & 0xff;
          out[i * 2 + 1] = code >>> 8;
        }
        return out;
      }
      const enc = new TextEncoder().encode(input);
      const out = new MiniBuffer(enc.length);
      out.set(enc);
      return out;
    }
    if (Array.isArray(input)) {
      const out = new MiniBuffer(input.length);
      out.set(input);
      return out;
    }
    return new MiniBuffer(0);
  };
  MiniBuffer.alloc = (size, fill = 0) => {
    const b = new MiniBuffer(size);
    if (fill) b.fill(typeof fill === 'number' ? fill : 0);
    return b;
  };
  MiniBuffer.allocUnsafe = size => new MiniBuffer(size);
  MiniBuffer.concat = (list, totalLength) => {
    const total = totalLength ?? list.reduce((n, b) => n + b.length, 0);
    const out = new MiniBuffer(total);
    let offset = 0;
    for (const b of list) {
      const slice = b.length + offset > total ? b.subarray(0, total - offset) : b;
      out.set(slice, offset);
      offset += slice.length;
      if (offset >= total) break;
    }
    return out;
  };
  globalThis.Buffer = MiniBuffer;
}

if (typeof globalThis.process === 'undefined') {
  globalThis.process = { env: { KORDOC_OFFLINE: '1', KORDOC_NO_HANCOM: '1' }, platform: 'browser', pid: 1, versions: {}, stderr: { write() {} }, kill() {} };
}

const _pakoMod = { exports: {} };
(function(module, exports) {
${pakoUmd}
})(_pakoMod, _pakoMod.exports);
const pako = _pakoMod.exports;

const _cfbMod = { exports: {} };
(function(module, exports) {
${cfbUmd}
})(_cfbMod, _cfbMod.exports);
const CFB = _cfbMod.exports;

// Pure-JS synchronous SHA-256 (restores Hancom HWP/PDF PUA symbols ①②③④■ in browser)
const K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);

function sha256Bytes(msg) {
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const bitLen = msg.length * 8;
  const padLen = ((msg.length + 9 + 63) & ~63);
  const buf = new Uint8Array(padLen);
  buf.set(msg);
  buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(padLen - 4, bitLen >>> 0, false);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < padLen; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => odv.setUint32(idx * 4, v, false));
  return out;
}

export function createHash(alg) {
  if (String(alg).toLowerCase() !== 'sha256') throw new Error('Unsupported hash in browser shim: ' + alg);
  const chunks = [];
  return {
    update(data) {
      chunks.push(typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength ?? data.length));
      return this;
    },
    digest(enc) {
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const merged = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { merged.set(c, off); off += c.length; }
      const raw = sha256Bytes(merged);
      if (enc === 'hex') return [...raw].map(b => b.toString(16).padStart(2, '0')).join('');
      return globalThis.Buffer ? globalThis.Buffer.from(raw) : raw;
    }
  };
}

export function randomUUID() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : Math.random().toString(36).slice(2);
}
export function createCipheriv() { throw new Error('암호화된 HWP 문서는 서버 모드에서 열어 주세요.'); }
export function createDecipheriv() { throw new Error('암호화된 HWP 문서는 서버 모드에서 열어 주세요.'); }
export function pbkdf2Sync() { throw new Error('암호화된 HWPX 문서는 서버 모드에서 열어 주세요.'); }
export function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function deflateSync(data) {
  const res = pako.deflate(data instanceof Uint8Array ? data : new Uint8Array(data));
  return globalThis.Buffer ? globalThis.Buffer.from(res) : res;
}
export function deflateRawSync(data) {
  const res = pako.deflateRaw(data instanceof Uint8Array ? data : new Uint8Array(data));
  return globalThis.Buffer ? globalThis.Buffer.from(res) : res;
}
export function inflateSync(data) {
  const res = pako.inflate(data instanceof Uint8Array ? data : new Uint8Array(data));
  return globalThis.Buffer ? globalThis.Buffer.from(res) : res;
}
export function inflateRawSync(data) {
  const res = pako.inflateRaw(data instanceof Uint8Array ? data : new Uint8Array(data));
  return globalThis.Buffer ? globalThis.Buffer.from(res) : res;
}

export const sep = '/';
export const isAbsolute = p => String(p || '').startsWith('/');
export const join = (...parts) => parts.filter(Boolean).join('/').replace(/\\/+/g, '/');
export const dirname = p => { const s = String(p || ''); const i = s.lastIndexOf('/'); return i <= 0 ? '.' : s.slice(0, i); };
export const basename = p => String(p || '').split('/').pop() || '';
export const resolve = (...parts) => '/' + join(...parts).replace(/^\\/+/, '');
export const relative = (_from, to) => String(to || '');
export const win32 = { join, dirname, basename, isAbsolute, resolve, relative, sep: '\\\\' };

export const format = (...args) => args.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ');
export const promisify = fn => (...args) => new Promise((res, rej) => fn(...args, (err, val) => err ? rej(err) : res(val)));
export const fileURLToPath = u => String(u || '');
export const homedir = () => '/tmp';
export const hostname = () => 'browser';
export const platform = () => 'browser';
export const execFile = (_cmd, _args, cb) => { if (typeof cb === 'function') cb(new Error('No child_process in browser')); };
export const createRequire = () => {
  const req = id => {
    if (id === 'cfb') return CFB;
    throw new Error('Optional module unavailable in browser: ' + id);
  };
  req.resolve = id => id;
  return req;
};
export const Readable = class {};
export const pipeline = async () => {};
const fsUnsupported = () => { throw new Error('Browser mode accepts ArrayBuffer or Uint8Array directly.'); };
export const existsSync = () => false;
export const readFile = async () => fsUnsupported();
export const mkdir = async () => {};
export const stat = async () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); };
export const unlink = async () => {};
export const rename = async () => {};
export const readdir = async () => [];
export const createReadStream = fsUnsupported;
export const createWriteStream = fsUnsupported;
export const readFileSync = fsUnsupported;
export const readlinkSync = fsUnsupported;
export const realpathSync = p => p;
`;
}

function rewriteImports(code) {
  const nodeModules = new Set([
    'node:crypto', 'crypto', 'node:zlib', 'zlib',
    'path', 'node:path', 'util', 'node:util',
    'fs', 'node:fs', 'fs/promises', 'node:fs/promises',
    'os', 'node:os', 'stream', 'stream/promises',
    'node:module', 'module', 'child_process', 'url'
  ]);
  return code
    .replace(/^(\s*import\s+[^;]+?\s+from\s+["'])([^"']+)(["'])/gm, (m, pre, spec, post) => {
      if (spec === 'jszip') return `${pre}./jszip.esm.mjs${post}`;
      if (spec === 'markdown-it') return `${pre}./markdown-it.esm.mjs${post}`;
      return nodeModules.has(spec) ? `${pre}./node-shims.js${post}` : m;
    })
    .replace(
      /async function wasmBytes\(\)\s*\{[\s\S]*?return res\.arrayBuffer\(\);\s*\}/,
      `async function wasmBytes() {
  const url = new URL("./hayro-pdf.wasm", import.meta.url);
  if (typeof fetch === "function" && (url.protocol === "http:" || url.protocol === "https:")) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("hayro-pdf.wasm 로딩 실패 (" + res.status + ")");
    return res.arrayBuffer();
  }
  const modName = "node:fs/promises";
  const fsMod = await import(/* @vite-ignore */ modName);
  return fsMod.readFile(url);
}`
    )
    .replace(
      /function readZipEntry\(file, type, used = 0\)\s*\{[\s\S]*?\n\}/,
      `function readZipEntry(file, type, used = 0) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const declared = file._data?.uncompressedSize;
    const limit = typeof declared === "number" && declared >= 0 ? declared : Number.POSITIVE_INFINITY;
    const stream = file.internalStream("uint8array");
    stream.on("data", (chunk) => {
      size += chunk.length;
      if (used + size > MAX_DECOMPRESS_SIZE || size > limit) {
        stream.pause();
        reject(new ZipBombError("ZIP 압축 해제 크기 초과 (ZIP bomb 의심)"));
        return;
      }
      chunks.push(chunk);
    });
    stream.on("error", reject);
    stream.on("end", () => {
      const out = new Uint8Array(size);
      let at = 0;
      for (const c of chunks) {
        out.set(c, at);
        at += c.length;
      }
      resolve(type === "text" ? new TextDecoder("utf-8").decode(out) : out);
    });
    stream.resume();
  });
}`
    )
    .replace(/import\(\s*["'](?:sharp|puppeteer-core|zxing-wasm\/reader|libheif-js\/libheif-wasm\/libheif-bundle\.js|@rhwp\/core|node:fs\/promises|\.\/formula-[^"']+\.js|\.\/pdf-ocr-[^"']+\.js|\.\/image-ocr-[^"']+\.js|\.\/to-hwpx-[^"']+\.js)["']\s*\)/g, 'Promise.reject(new Error("optional-unavailable-in-browser"))')
    .replace(/\n\/\/# sourceMappingURL=.*$/gm, '');
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const [pakoUmd, cfbUmd, jszipUmd, mdItUmd] = await Promise.all([
    readFile(pakoMinPath, 'utf8'),
    readFile(cfbPath, 'utf8'),
    readFile(jszipMinPath, 'utf8'),
    readFile(markdownItMinPath, 'utf8')
  ]);

  await copyFile(join(kordocDist, 'hayro-pdf.wasm'), join(outDir, 'hayro-pdf.wasm'));
  await writeFile(join(outDir, 'node-shims.js'), buildShimSource(pakoUmd, cfbUmd), 'utf8');
  await writeFile(join(outDir, 'jszip.esm.mjs'), buildUmdEsmWrapper(jszipUmd, 'JSZip'), 'utf8');
  await writeFile(join(outDir, 'markdown-it.esm.mjs'), buildUmdEsmWrapper(mdItUmd, 'markdownit'), 'utf8');

  for (const chunk of ALL_CHUNKS) {
    const raw = await readFile(join(kordocDist, chunk), 'utf8');
    await writeFile(join(outDir, chunk), rewriteImports(raw), 'utf8');
  }

  const entry = `import './node-shims.js';
import { parse, parsePdf, parseHwpx, parseHwp, parseDocx, parseXlsx, parseXls } from './chunk-BVJX756H.js';
import { markdownToHwpx } from './chunk-A36NOLXN.js';
import { blocksToMarkdown } from './chunk-ZMLZVD3J.js';
import { VERSION } from './chunk-CEYITKNO.js';

export { VERSION, parse, parsePdf, parseHwpx, parseHwp, parseDocx, parseXlsx, parseXls, markdownToHwpx, blocksToMarkdown };

export async function parseGongmunBytes(bytes, options = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  return parse(ab, { images: false, ocr: false, htmlCellLinks: true, ...options });
}
`;
  await writeFile(join(outDir, 'kordoc-browser.mjs'), entry, 'utf8');
  console.log('Built full browser-native kordoc 4.25.2 bundle (PDF/HWPX/HWP5/DOCX/XLSX + HWPX generator) in dist/vendor/kordoc/');
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
