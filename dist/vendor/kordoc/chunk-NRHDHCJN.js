import {
  KordocError,
  OPTIONAL_DEP_INSTALL_HINT
} from "./chunk-CEYITKNO.js";

// src/render/rasterize.ts
var densityExponent = null;
var PROBE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100pt" height="100pt"><rect width="100" height="100" fill="#fff"/></svg>`;
function pngWidth(buf) {
  return buf.length >= 24 && buf[0] === 137 && buf[1] === 80 ? buf.readUInt32BE(16) : 0;
}
async function probeDensityExponent(sharp) {
  if (densityExponent !== null) return densityExponent;
  try {
    const png = await sharp(Buffer.from(PROBE_SVG), { density: 144 }).png().toBuffer();
    const k = pngWidth(png) / 100;
    const e = k > 0 ? Math.log(k) / Math.log(2) : 1;
    densityExponent = Number.isFinite(e) && e > 0.5 ? Math.round(e * 4) / 4 : 1;
  } catch {
    densityExponent = 1;
  }
  return densityExponent;
}
function densityFor(scale, exponent) {
  return 72 * Math.pow(scale, 1 / exponent);
}
async function actualSize(sharp, data, fallbackW, fallbackH) {
  const w = pngWidth(data);
  if (w > 0 && data.length >= 24) return { w, h: data.readUInt32BE(20) };
  try {
    const m = await sharp(data).metadata();
    if (m.width && m.height) return { w: m.width, h: m.height };
  } catch {
  }
  return { w: fallbackW, h: fallbackH };
}
async function loadSharp() {
  try {
    const mod = await Promise.reject(new Error("optional-unavailable-in-browser"));
    return mod.default ?? mod;
  } catch {
    throw new KordocError(
      'PNG \uB798\uC2A4\uD130\uC5D0\uB294 sharp\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4 (npm install sharp). sharp \uC5C6\uC774 \uC4F0\uB824\uBA74 format: "svg" + output_path\uB85C SVG \uD30C\uC77C \uC800\uC7A5\uC744 \uC0AC\uC6A9\uD558\uC138\uC694.' + OPTIONAL_DEP_INSTALL_HINT
    );
  }
}
async function rasterizeSvg(svg, widthPt, heightPt, options) {
  const sharp = await loadSharp();
  if (!(widthPt > 0) || !(heightPt > 0)) throw new KordocError(`\uC798\uBABB\uB41C SVG \uD06C\uAE30: ${widthPt}x${heightPt}pt`);
  const maxW = options?.maxWidthPx ?? 1400;
  const maxH = options?.maxHeightPx ?? 8e3;
  const maxBytes = options?.maxBytes ?? 4 * 1024 * 1024;
  const exponent = await probeDensityExponent(sharp);
  const render = async (scale2) => {
    const png = await sharp(Buffer.from(svg), { density: densityFor(scale2, exponent), limitInputPixels: 268402689 }).png().toBuffer();
    const { w, h } = await actualSize(sharp, png, Math.round(widthPt * scale2), Math.round(heightPt * scale2));
    return { png, widthPx: w, heightPx: h, scale: w / widthPt };
  };
  const scale = Math.min(maxW / widthPt, maxH / heightPt, 2);
  let result = await render(scale);
  if (result.png.length > maxBytes && scale > 0.25) {
    result = await render(scale / 2);
  }
  if (result.png.length > maxBytes) {
    throw new KordocError(
      `PNG\uAC00 \uC0C1\uD55C(${(maxBytes / 1024 / 1024).toFixed(0)}MB)\uC744 \uCD08\uACFC\uD569\uB2C8\uB2E4 (${(result.png.length / 1024 / 1024).toFixed(1)}MB) \u2014 format: "svg" + output_path\uB85C \uD30C\uC77C \uC800\uC7A5\uC744 \uC0AC\uC6A9\uD558\uC138\uC694`
    );
  }
  return result;
}
async function rasterizePageSvg(svg, widthPt, heightPt, options = {}) {
  const sharp = await loadSharp();
  if (!(widthPt > 0) || !(heightPt > 0)) throw new KordocError(`\uC798\uBABB\uB41C \uD398\uC774\uC9C0 \uD06C\uAE30: ${widthPt}x${heightPt}pt`);
  const maxW = options.maxWidthPx ?? 1400;
  const maxH = options.maxHeightPx ?? 4e3;
  const scale = Math.min(maxW / widthPt, maxH / heightPt, 2);
  const format = options.format ?? "png";
  const exponent = await probeDensityExponent(sharp);
  const pipeline = sharp(Buffer.from(svg), { density: densityFor(scale, exponent), limitInputPixels: 268402689 });
  const data = format === "jpeg" ? await pipeline.jpeg({ quality: options.quality ?? 85 }).toBuffer() : await pipeline.png().toBuffer();
  const { w, h } = await actualSize(sharp, data, Math.round(widthPt * scale), Math.round(heightPt * scale));
  return { data, mimeType: format === "jpeg" ? "image/jpeg" : "image/png", widthPx: w, heightPx: h, scale: w / widthPt };
}

export {
  loadSharp,
  rasterizeSvg,
  rasterizePageSvg
};
