// src/pdf/ops.ts
var OPS = {
  dependency: 1,
  setLineWidth: 2,
  setLineCap: 3,
  setLineJoin: 4,
  setMiterLimit: 5,
  setDash: 6,
  setRenderingIntent: 7,
  setFlatness: 8,
  setGState: 9,
  save: 10,
  restore: 11,
  transform: 12,
  moveTo: 13,
  lineTo: 14,
  curveTo: 15,
  curveTo2: 16,
  curveTo3: 17,
  closePath: 18,
  rectangle: 19,
  stroke: 20,
  closeStroke: 21,
  fill: 22,
  eoFill: 23,
  fillStroke: 24,
  eoFillStroke: 25,
  closeFillStroke: 26,
  closeEOFillStroke: 27,
  endPath: 28,
  clip: 29,
  eoClip: 30,
  beginText: 31,
  endText: 32,
  setCharSpacing: 33,
  setWordSpacing: 34,
  setHScale: 35,
  setLeading: 36,
  setFont: 37,
  setTextRenderingMode: 38,
  setTextRise: 39,
  moveText: 40,
  setLeadingMoveText: 41,
  setTextMatrix: 42,
  nextLine: 43,
  showText: 44,
  showSpacedText: 45,
  nextLineShowText: 46,
  nextLineSetSpacingShowText: 47,
  setCharWidth: 48,
  setCharWidthAndBounds: 49,
  setStrokeColorSpace: 50,
  setFillColorSpace: 51,
  setStrokeColor: 52,
  setStrokeColorN: 53,
  setFillColor: 54,
  setFillColorN: 55,
  setStrokeGray: 56,
  setFillGray: 57,
  setStrokeRGBColor: 58,
  setFillRGBColor: 59,
  setStrokeCMYKColor: 60,
  setFillCMYKColor: 61,
  shadingFill: 62,
  beginInlineImage: 63,
  beginImageData: 64,
  endInlineImage: 65,
  paintXObject: 66,
  markPoint: 67,
  markPointProps: 68,
  beginMarkedContent: 69,
  beginMarkedContentProps: 70,
  endMarkedContent: 71,
  beginCompat: 72,
  endCompat: 73,
  paintFormXObjectBegin: 74,
  paintFormXObjectEnd: 75,
  beginGroup: 76,
  endGroup: 77,
  beginAnnotation: 80,
  endAnnotation: 81,
  paintImageMaskXObject: 83,
  paintImageMaskXObjectGroup: 84,
  paintImageXObject: 85,
  paintInlineImageXObject: 86,
  paintInlineImageXObjectGroup: 87,
  paintImageXObjectRepeat: 88,
  paintImageMaskXObjectRepeat: 89,
  paintSolidColorImageMask: 90,
  constructPath: 91,
  setStrokeTransparent: 92,
  setFillTransparent: 93
};
var ImageKind = { GRAYSCALE_1BPP: 1, RGB_24BPP: 2, RGBA_32BPP: 3 };
var normalizeRegex;
function normalizeUnicode(str) {
  normalizeRegex ??= /([ µ;ຳ -  Ωﬀ-ﬄﬆﬠ-זּטּ-לּמּנּ-סּףּ-פּצּ-ﮡﮤ-ﮩﮮ-ﮱﯓ-ﯜﯞ-ﯧﯪ-ﯸﯼ-ﯽﰀ-ﱝﱤ-ﳱﳵ-ﴽﶈﷴﷺ-ﷻﹱﹷﹹﹻﹽ]+)|(ﬅ+)/gu;
  return str.replaceAll(normalizeRegex, (_, p1, p2) => p1 ? p1.normalize("NFKC") : String(p2 === "\uFB05" ? "\u017Ft" : void 0));
}

// src/ocr/options.ts
import { isAbsolute } from "./node-shims.js";
function validateOcrOptions(o) {
  if (!o) return null;
  if (o.ocrLines !== void 0 && typeof o.ocrLines !== "boolean" && o.ocrLines !== "all") return `ocrLines \uB294 true\xB7false\xB7"all" \uC785\uB2C8\uB2E4 (\uBC1B\uC740 \uAC12: ${JSON.stringify(o.ocrLines)})`;
  const det = o.ocrDet;
  if (det !== void 0 && det !== "mobile" && det !== "server" && det !== "medium") {
    if (typeof det === "string" || !det || typeof det !== "object") return `ocrDet \uC740 "mobile"\xB7"server"\xB7"medium" \uB610\uB294 {path, sha256} \uC785\uB2C8\uB2E4 (\uBC1B\uC740 \uAC12: ${JSON.stringify(det)})`;
    const bad = modelFileError("ocrDet", det);
    if (bad) return bad;
  }
  const side = o.ocrDetLongSide;
  if (side !== void 0 && (typeof side !== "number" || !Number.isInteger(side) || side < 32 || side > 4096)) {
    return `ocrDetLongSide \uB294 32~4096 \uC815\uC218\uC785\uB2C8\uB2E4 (\uBC1B\uC740 \uAC12: ${JSON.stringify(side)})`;
  }
  const rec = o.ocrRec;
  if (rec !== void 0 && rec !== "handwriting" && rec !== "auto" && rec !== "printed") {
    if (typeof rec === "string") return `ocrRec \uC740 "handwriting"\xB7"auto"\xB7"printed" \uB610\uB294 {path, sha256} \uC785\uB2C8\uB2E4 (\uBC1B\uC740 \uAC12: ${JSON.stringify(rec)})`;
    const bad = modelFileError("ocrRec", rec);
    if (bad) return bad;
  }
  if (o.ocrRecDict !== void 0) {
    const bad = modelFileError("ocrRecDict", o.ocrRecDict);
    if (bad) return bad;
  }
  return null;
}
function modelFileError(key, f) {
  if (!f || typeof f !== "object" || Array.isArray(f)) return `${key} \uB294 {path, sha256} \uAC1D\uCCB4\uC785\uB2C8\uB2E4`;
  const { path, sha256, ...rest } = f;
  const extra = Object.keys(rest);
  if (extra.length) return `${key}: \uBAA8\uB974\uB294 \uD0A4 ${extra.join(", ")}`;
  if (typeof path !== "string" || !isAbsolute(path)) return `${key}.path \uB294 \uC808\uB300 \uACBD\uB85C\uC785\uB2C8\uB2E4 (\uBC1B\uC740 \uAC12: ${JSON.stringify(path)})`;
  if (typeof sha256 !== "string" || !/^[0-9a-fA-F]{64}$/.test(sha256)) return `${key}.sha256 \uC740 16\uC9C4 64\uC790\uC785\uB2C8\uB2E4`;
  return null;
}

export {
  OPS,
  ImageKind,
  normalizeUnicode,
  validateOcrOptions
};
