// src/image/webp.ts
function flushHeifCache(sharp) {
  const c = sharp.cache();
  sharp.cache(false);
  sharp.cache({ memory: c.memory.max, files: c.files.max, items: c.items.max });
}
var loading;
function loadSharp() {
  return loading ??= (async () => {
    try {
      const mod = await Promise.reject(new Error("optional-unavailable-in-browser"));
      return typeof mod === "function" ? mod : mod.default ?? mod;
    } catch {
      return null;
    }
  })();
}
var toBuffer = (b) => Buffer.from(b.buffer, b.byteOffset, b.byteLength);
var WEBP_OPTIONS = { lossless: true, exact: true, effort: 1, quality: 1 };
function encoder(sharp) {
  return async (rgba, width, height) => {
    const out = await sharp(toBuffer(rgba), { raw: { width, height, channels: 4 } }).webp(WEBP_OPTIONS).toBuffer();
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
  };
}
async function loadWebpEncoder() {
  const sharp = await loadSharp();
  return sharp && encoder(sharp);
}
var WEBP_UNAVAILABLE = {
  code: "PARTIAL_PARSE",
  message: "WebP \uB85C \uB0B4\uB824\uBA74 optional dependency 'sharp' \uAC00 \uD544\uC694\uD569\uB2C8\uB2E4 \u2014 PDF \uADF8\uB9BC\uC740 PNG, \uB2E4\uB978 \uD615\uC2DD\uC740 \uC6D0\uBCF8 \uADF8\uB9BC \uADF8\uB300\uB85C \uB0C8\uC2B5\uB2C8\uB2E4. `npm install sharp` \uD6C4 \uB2E4\uC2DC \uC2E4\uD589\uD558\uC138\uC694"
};

export {
  flushHeifCache,
  loadSharp,
  toBuffer,
  WEBP_OPTIONS,
  loadWebpEncoder,
  WEBP_UNAVAILABLE
};
