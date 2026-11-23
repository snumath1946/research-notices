import {
  MAX_PIXELS
} from "./chunk-T3CW5OXA.js";
import {
  KordocError
} from "./chunk-CEYITKNO.js";

// src/image/heic.ts
var MAX_HEIC_PIXELS = 16383 * 16383;
var loading;
function loadLibheif() {
  return loading ??= Promise.reject(new Error("optional-unavailable-in-browser")).then(
    (mod) => mod.default ?? mod,
    (e) => {
      loading = void 0;
      throw new KordocError(`HEIC\xB7HEIF \uC774\uBBF8\uC9C0\uB97C \uC77D\uC73C\uB824\uBA74 optional dependency 'libheif-js' \uAC00 \uD544\uC694\uD569\uB2C8\uB2E4. \`npm install libheif-js\` \uD6C4 \uB2E4\uC2DC \uC2E4\uD589\uD558\uC138\uC694. \uC6D0\uC778: ${e.message}`);
    }
  );
}
var hasLibheif = () => loadLibheif().then(() => true, () => false);
async function heicToRgba(bytes, maxPixels = MAX_HEIC_PIXELS) {
  const libheif = (await loadLibheif())();
  const log = console.log;
  console.log = () => {
  };
  let images = [];
  try {
    images = new libheif.HeifDecoder().decode(bytes);
    const img = images.find((i) => i.is_primary()) ?? images[0];
    if (!img) throw new KordocError("HEIC\xB7HEIF \uB514\uCF54\uB529 \uC2E4\uD328: \uC774\uBBF8\uC9C0\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4");
    const width = img.get_width(), height = img.get_height();
    if (width * height > maxPixels) throw new KordocError(`HEIC\xB7HEIF \uC774\uBBF8\uC9C0\uAC00 \uB108\uBB34 \uD07D\uB2C8\uB2E4 (${width}\xD7${height})`);
    const data = new Uint8ClampedArray(width * height * 4);
    await new Promise((resolve, reject) => img.display({ data, width, height }, (out) => out ? resolve() : reject(new KordocError("HEIC\xB7HEIF \uB514\uCF54\uB529 \uC2E4\uD328"))));
    return { data: new Uint8Array(data.buffer), width, height };
  } finally {
    console.log = log;
    for (const i of images) i.free();
  }
}

// src/image/pcx.ts
function dcxPages(b) {
  if (b.length < 8 || b[0] !== 177 || b[1] !== 104 || b[2] !== 222 || b[3] !== 58) return [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), offs = [];
  for (let o = 4; o + 4 <= b.length && offs.length < 1023; o += 4) {
    const off = v.getUint32(o, true);
    if (!off) break;
    if (off >= b.length || offs.length && off <= offs[offs.length - 1]) return [];
    offs.push(off);
  }
  return offs.map((off, i) => b.subarray(off, offs[i + 1] > off ? offs[i + 1] : b.length));
}
function pcxToRgba(b) {
  if (b.length < 128 || b[0] !== 10 || b[2] !== 1) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const bits = b[3], planes = b[65], line = v.getUint16(66, true);
  const width = v.getUint16(8, true) - v.getUint16(4, true) + 1, height = v.getUint16(10, true) - v.getUint16(6, true) + 1;
  const mono = bits === 1 && [1, 2, 4].includes(planes), gray = bits === 8 && planes === 1, rgb = bits === 8 && planes === 3;
  if (!(mono || gray || rgb) || width <= 0 || height <= 0 || width * height > MAX_PIXELS || line * 8 < width * bits) return null;
  const stride = line * planes;
  if (stride * height > MAX_PIXELS * 4) return null;
  const raw = new Uint8Array(stride * height);
  let i = 128, o = 0;
  while (o < raw.length) {
    if (i >= b.length) return null;
    const c = b[i++];
    if (c < 192) {
      raw[o++] = c;
      continue;
    }
    if (i >= b.length) return null;
    raw.fill(b[i++], o, Math.min(o + (c & 63), raw.length));
    o += c & 63;
  }
  const tail = b.length - 769;
  const pal = gray ? tail >= 128 && b[tail] === 12 ? b.subarray(tail + 1) : null : b.subarray(16, 64);
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    for (let x = 0; x < width; x++) {
      const d = (y * width + x) * 4;
      if (rgb) rgba.set([raw[row + x], raw[row + line + x], raw[row + 2 * line + x], 255], d);
      else {
        let k = 0;
        if (mono) for (let p = 0; p < planes; p++) k |= (raw[row + p * line + (x >> 3)] >> 7 - (x & 7) & 1) << p;
        else k = raw[row + x];
        if (mono && planes === 1) k *= 255;
        else if (pal) {
          rgba.set([pal[k * 3], pal[k * 3 + 1], pal[k * 3 + 2], 255], d);
          continue;
        }
        rgba.set([k, k, k, 255], d);
      }
    }
  }
  return { data: rgba, width, height, dpi: v.getUint16(12, true) };
}

export {
  hasLibheif,
  heicToRgba,
  dcxPages,
  pcxToRgba
};
