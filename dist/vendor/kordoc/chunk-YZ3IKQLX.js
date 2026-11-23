import {
  parseLenientCfb
} from "./chunk-O5YMQ22P.js";

// src/detect.ts
import JSZip from "./jszip.esm.mjs";
function magicBytes(buffer) {
  return new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
}
function isZipFile(buffer) {
  const b = magicBytes(buffer);
  return b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4;
}
function isHwpxFile(buffer) {
  return isZipFile(buffer);
}
function isOldHwpFile(buffer) {
  const b = magicBytes(buffer);
  return b[0] === 208 && b[1] === 207 && b[2] === 17 && b[3] === 224;
}
var HWP3_PREFIX = new TextEncoder().encode("HWP Document File V3.00");
function isHwp3File(buffer) {
  if (buffer.byteLength < HWP3_PREFIX.length) return false;
  const head = new Uint8Array(buffer, 0, HWP3_PREFIX.length);
  for (let i = 0; i < HWP3_PREFIX.length; i++) {
    if (head[i] !== HWP3_PREFIX[i]) return false;
  }
  return true;
}
function isPdfFile(buffer) {
  const b = magicBytes(buffer);
  return b[0] === 37 && b[1] === 80 && b[2] === 68 && b[3] === 70;
}
var BMP_HEADER_SIZES = /* @__PURE__ */ new Set([12, 40, 52, 56, 64, 108, 124]);
function imageFormat(buffer) {
  if (buffer.byteLength < 12) return null;
  const b = new Uint8Array(buffer, 0, Math.min(128, buffer.byteLength));
  const at = (o, s) => o + s.length <= b.length && [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71) return "png";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "jpeg";
  if (at(0, "RIFF") && at(8, "WEBP")) return "webp";
  if (at(0, "II*\0") || at(0, "MM\0*") || at(0, "II+\0") || at(0, "MM\0+")) return "tiff";
  if (at(0, "GIF87a") || at(0, "GIF89a")) return "gif";
  if (at(0, "BM") && buffer.byteLength >= 26 && BMP_HEADER_SIZES.has(new DataView(buffer).getUint32(14, true))) return "bmp";
  if (b[0] === 177 && b[1] === 104 && b[2] === 222 && b[3] === 58) return "dcx";
  if (b.length >= 128 && b[0] === 10 && [0, 2, 3, 4, 5].includes(b[1]) && b[2] === 1 && [1, 2, 4, 8].includes(b[3]) && b[64] === 0 && [1, 2, 3, 4].includes(b[65])) return "pcx";
  if (at(4, "ftyp")) {
    const size = Math.min(new DataView(buffer).getUint32(0), b.length);
    const brands = [];
    for (let o = 8; o + 4 <= size; o += o === 8 ? 8 : 4) brands.push(String.fromCharCode(...b.subarray(o, o + 4)));
    if (brands.some((x) => x === "avif" || x === "avis")) return "avif";
    if (brands.some((x) => /^(?:hei[cxms]|hev[cxms]|mif1|msf1)$/.test(x))) return "heic";
  }
  return null;
}
function isImageFile(buffer) {
  return imageFormat(buffer) !== null;
}
function unsupportedImageName(buffer) {
  const b = new Uint8Array(buffer, 0, Math.min(48, buffer.byteLength));
  const at = (o, s) => o + s.length <= b.length && [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (at(0, "\0\0\0\fjP  \r\n\x87\n") || b[0] === 255 && b[1] === 79 && b[2] === 255 && b[3] === 81) return "JPEG 2000";
  if (at(0, "\0\0\0\fJXL \r\n\x87\n") || b[0] === 255 && b[1] === 10) return "JPEG XL";
  if (at(0, "8BPS")) return "PSD";
  if (b[0] === 215 && b[1] === 205 && b[2] === 198 && b[3] === 154) return "WMF";
  if (b[0] === 1 && b[1] === 0 && b[2] === 0 && b[3] === 0 && at(40, " EMF")) return "EMF";
  if (at(0, "%!PS") || b[0] === 197 && b[1] === 208 && b[2] === 211 && b[3] === 198) return "PostScript\xB7EPS";
  if (at(0, "AT&TFORM")) return "DjVu";
  return null;
}
function isHwpmlFile(buffer) {
  const bytes = new Uint8Array(buffer, 0, Math.min(512, buffer.byteLength));
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes).replace(/^\uFEFF/, "");
  return head.trimStart().startsWith("<?xml") && head.includes("<HWPML");
}
function detectFormat(buffer) {
  if (buffer.byteLength < 4) return "unknown";
  if (isHwp3File(buffer)) return "hwp3";
  if (isZipFile(buffer)) return "hwpx";
  if (isOldHwpFile(buffer)) return "hwp";
  if (isPdfFile(buffer)) return "pdf";
  if (isHwpmlFile(buffer)) return "hwpml";
  if (isImageFile(buffer)) return "image";
  return "unknown";
}
function detectOle2Format(buffer) {
  try {
    const cfb = parseLenientCfb(Buffer.from(buffer));
    const names = cfb.entries().map((e) => e.name);
    if (names.includes("Workbook") || names.includes("Book")) return "xls";
    if (names.includes("FileHeader")) return "hwp";
    if (names.some((n) => n === "DocInfo" || n.startsWith("Section"))) return "hwp";
    return "unknown";
  } catch {
    return "unknown";
  }
}
async function detectZipFormat(buffer) {
  try {
    const zip = await JSZip.loadAsync(buffer);
    if (zip.file("xl/workbook.xml")) return "xlsx";
    if (zip.file("word/document.xml")) return "docx";
    if (zip.file("ppt/presentation.xml")) return "pptx";
    if (zip.file("Contents/content.hpf") || zip.file("mimetype")) return "hwpx";
    const hasSection = Object.keys(zip.files).some((f) => f.startsWith("Contents/"));
    if (hasSection) return "hwpx";
    return "unknown";
  } catch {
    return "unknown";
  }
}

export {
  isZipFile,
  isHwpxFile,
  isOldHwpFile,
  isHwp3File,
  isPdfFile,
  imageFormat,
  isImageFile,
  unsupportedImageName,
  isHwpmlFile,
  detectFormat,
  detectOle2Format,
  detectZipFormat
};
