// src/image/transcode.ts
import { deflateSync } from "./node-shims.js";
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let c = 4294967295;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ c >>> 8;
  }
  return (c ^ 4294967295) >>> 0;
}
var BI_RGB = 0;
var BI_RLE8 = 1;
var BI_RLE4 = 2;
var BI_BITFIELDS = 3;
var BI_ALPHABITFIELDS = 6;
var MAX_DIM = 32767;
var MAX_PIXELS = 36e6;
function bmpToPng(bmp) {
  const px = bmpToRgba(bmp);
  return px && encodePng(px.width, px.height, px.data);
}
function bmpToRgba(bmp) {
  if (bmp.length < 26 || bmp[0] !== 66 || bmp[1] !== 77) return null;
  const dv = new DataView(bmp.buffer, bmp.byteOffset, bmp.byteLength);
  const dataOffset = dv.getUint32(10, true);
  const headerSize = dv.getUint32(14, true);
  const core = headerSize === 12;
  if (!core && headerSize < 40 || bmp.length < 14 + headerSize) return null;
  const width = core ? dv.getUint16(18, true) : dv.getInt32(18, true);
  const rawHeight = core ? dv.getInt16(20, true) : dv.getInt32(22, true);
  const bitCount = dv.getUint16(core ? 24 : 28, true);
  const compression = core ? BI_RGB : dv.getUint32(30, true);
  if (width <= 0 || rawHeight === 0) return null;
  if (width > MAX_DIM || Math.abs(rawHeight) > MAX_DIM) return null;
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  if (width * height > MAX_PIXELS) return null;
  const rle = compression === BI_RLE8 || compression === BI_RLE4;
  if (rle && (topDown || bitCount !== (compression === BI_RLE8 ? 8 : 4))) return null;
  const fields = compression === BI_BITFIELDS || compression === BI_ALPHABITFIELDS;
  let masks = null;
  if (fields) {
    if (bitCount !== 16 && bitCount !== 32 || bmp.length < 70) return null;
    const alpha = compression === BI_ALPHABITFIELDS || headerSize >= 56;
    masks = [dv.getUint32(54, true), dv.getUint32(58, true), dv.getUint32(62, true), alpha ? dv.getUint32(66, true) : 0];
  } else if (compression === BI_RGB && bitCount === 16) masks = [31744, 992, 31, 0];
  else if (compression !== BI_RGB && !rle) return null;
  if (![1, 4, 8, 16, 24, 32].includes(bitCount)) return null;
  let palette = null;
  if (bitCount <= 8) {
    const start = 14 + headerSize + (headerSize === 40 && fields ? compression === BI_ALPHABITFIELDS ? 16 : 12 : 0);
    const entry = core ? 3 : 4;
    const want = (core ? 0 : dv.getUint32(46, true)) || 1 << bitCount;
    const count = Math.min(want, 256, Math.floor((Math.min(dataOffset, bmp.length) - start) / entry));
    if (count <= 0) return null;
    palette = new Uint8Array(256 * 3);
    for (let k = 0; k < count; k++) {
      const o = start + k * entry;
      palette[k * 3] = bmp[o + 2];
      palette[k * 3 + 1] = bmp[o + 1];
      palette[k * 3 + 2] = bmp[o];
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  const putIndex = (dst, k) => {
    rgba[dst] = palette[k * 3];
    rgba[dst + 1] = palette[k * 3 + 1];
    rgba[dst + 2] = palette[k * 3 + 2];
    rgba[dst + 3] = 255;
  };
  if (rle) {
    if (dataOffset >= bmp.length) return null;
    decodeRle(bmp, dataOffset, compression === BI_RLE4, width, height, (x, y, k) => putIndex(((height - 1 - y) * width + x) * 4, k));
    return { data: rgba, width, height };
  }
  const rowStride = (width * bitCount + 31 >>> 5) * 4;
  if (dataOffset + rowStride * height > bmp.length) return null;
  const channels = masks?.map(maskChannel);
  let anyAlpha = 0;
  for (let y = 0; y < height; y++) {
    const row = dataOffset + (topDown ? y : height - 1 - y) * rowStride;
    let dst = y * width * 4;
    for (let x = 0; x < width; x++, dst += 4) {
      if (palette) {
        const bit = x * bitCount;
        putIndex(dst, bmp[row + (bit >>> 3)] >> 8 - bitCount - (bit & 7) & (1 << bitCount) - 1);
      } else if (channels) {
        const v = bitCount === 16 ? dv.getUint16(row + x * 2, true) : dv.getUint32(row + x * 4, true);
        for (let c = 0; c < 4; c++) rgba[dst + c] = channels[c](v);
      } else {
        const src = row + x * (bitCount >> 3);
        rgba[dst] = bmp[src + 2];
        rgba[dst + 1] = bmp[src + 1];
        rgba[dst + 2] = bmp[src];
        const a = bitCount === 32 ? bmp[src + 3] : 255;
        rgba[dst + 3] = a;
        anyAlpha |= a;
      }
    }
  }
  if (bitCount === 32 && !channels && anyAlpha === 0) {
    for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  }
  return { data: rgba, width, height };
}
function maskChannel(mask) {
  if (!mask) return () => 255;
  let shift = 0;
  while (!(mask >>> shift & 1)) shift++;
  const max = mask >>> shift;
  return (v) => Math.round(((v & mask) >>> shift) * 255 / max);
}
function decodeRle(b, start, four, width, height, put) {
  for (let y2 = 0; y2 < height; y2++) for (let x2 = 0; x2 < width; x2++) put(x2, y2, 0);
  const set = (x2, y2, k) => {
    if (x2 < width && y2 < height) put(x2, y2, k);
  };
  let x = 0, y = 0, i = start;
  while (i + 1 < b.length && y < height) {
    const n = b[i], v = b[i + 1];
    i += 2;
    if (n > 0) {
      for (let k = 0, m = Math.min(n, width - x); k < m; k++) set(x + k, y, four ? k & 1 ? v & 15 : v >> 4 : v);
      x += n;
    } else if (v === 0) {
      x = 0;
      y++;
    } else if (v === 1) {
      return;
    } else if (v === 2) {
      x += b[i] ?? 0;
      y += b[i + 1] ?? 0;
      i += 2;
    } else {
      for (let k = 0, m = Math.min(v, width - x); k < m; k++) set(x + k, y, four ? (b[i + (k >> 1)] ?? 0) >> (k & 1 ? 0 : 4) & 15 : b[i + k] ?? 0);
      x += v;
      const bytes = four ? v + 1 >> 1 : v;
      i += bytes + (bytes & 1);
    }
  }
}
var PNG_SIGNATURE = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
function chunk(type, data) {
  const body = new Uint8Array(4 + data.length);
  body[0] = type.charCodeAt(0);
  body[1] = type.charCodeAt(1);
  body[2] = type.charCodeAt(2);
  body[3] = type.charCodeAt(3);
  body.set(data, 4);
  const out = new Uint8Array(8 + data.length + 4);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length, false);
  out.set(body, 4);
  dv.setUint32(8 + data.length, crc32(body), false);
  return out;
}
function encodePng(width, height, rgba) {
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, width, false);
  iv.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    raw.set(rgba.subarray(y * stride, y * stride + stride), rowStart + 1);
  }
  const idat = deflateSync(raw);
  const ihdrChunk = chunk("IHDR", ihdr);
  const idatChunk = chunk("IDAT", idat);
  const iendChunk = chunk("IEND", new Uint8Array(0));
  const out = new Uint8Array(PNG_SIGNATURE.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let o = 0;
  out.set(PNG_SIGNATURE, o);
  o += PNG_SIGNATURE.length;
  out.set(ihdrChunk, o);
  o += ihdrChunk.length;
  out.set(idatChunk, o);
  o += idatChunk.length;
  out.set(iendChunk, o);
  return out;
}
function inlineImagesIntoMarkdown(markdown, images, opts) {
  const compress = opts?.compress !== false;
  const uris = /* @__PURE__ */ new Map();
  for (const img of images) {
    let bytes = img.data;
    let mime = img.mimeType;
    if (compress && mime === "image/bmp") {
      const png = bmpToPng(img.data);
      if (png) {
        bytes = png;
        mime = "image/png";
      }
    }
    uris.set(img.filename, `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`);
  }
  if (uris.size === 0) return markdown;
  let out = markdown.replace(/!\[image\]\((?:images\/)?([^()\s]+)\)/g, (m, name) => {
    const uri = uris.get(name);
    return uri !== void 0 ? `![image](${uri})` : m;
  });
  out = out.replace(/(<img\b[^>]*\bsrc=")(?:images\/)?([^"]*)(")/g, (m, pre, name, post) => {
    const uri = uris.get(name);
    return uri !== void 0 ? `${pre}${uri}${post}` : m;
  });
  return out;
}

export {
  MAX_PIXELS,
  bmpToPng,
  bmpToRgba,
  encodePng,
  inlineImagesIntoMarkdown
};
