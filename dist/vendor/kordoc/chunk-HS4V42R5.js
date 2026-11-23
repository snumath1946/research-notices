import {
  loadSharp,
  toBuffer
} from "./chunk-3UIIEZBT.js";
import {
  MAX_PIXELS,
  bmpToRgba
} from "./chunk-T3CW5OXA.js";
import {
  OPS,
  normalizeUnicode
} from "./chunk-5TRTCMDI.js";
import {
  blocksToMarkdown
} from "./chunk-ZMLZVD3J.js";
import {
  mapPuaText,
  pairedNumber
} from "./chunk-RJCXOE4N.js";

// src/qr.ts
import { readFile } from "./node-shims.js";
import { createRequire } from "./node-shims.js";
var loading;
function loadQrReader() {
  return loading ??= (async () => {
    try {
      const zx = await Promise.reject(new Error("optional-unavailable-in-browser"));
      const wasm = await readFile(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm"));
      await zx.prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(wasm).buffer }, fireImmediately: true });
      return async (image) => {
        const input = image instanceof Uint8Array ? image : { data: new Uint8ClampedArray(image.data.buffer, image.data.byteOffset, image.data.byteLength), width: image.width, height: image.height, colorSpace: "srgb" };
        const found = await zx.readBarcodes(input, { formats: ["QRCode"] }).catch(() => []);
        return [...new Set(found.filter((r) => r.isValid && r.text).map((r) => r.text))];
      };
    } catch {
      return null;
    }
  })();
}
function imagePixelCount(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 137 && b[1] === 80 && b.length >= 24) return v.getUint32(16) * v.getUint32(20);
  if (b[0] === 66 && b[1] === 77 && b.length >= 26) return Math.abs(v.getInt32(18, true) * v.getInt32(22, true));
  if (b[0] !== 255 || b[1] !== 216) return 0;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 255) {
      i++;
      continue;
    }
    const m = b[i + 1];
    if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) return v.getUint16(i + 5) * v.getUint16(i + 7);
    if (m === 255) {
      i++;
      continue;
    }
    i += m === 1 || m >= 208 && m <= 216 ? 2 : 2 + v.getUint16(i + 2);
  }
  return 0;
}
var QR_UNAVAILABLE = {
  code: "PARTIAL_PARSE",
  message: "QR \uCF54\uB4DC\uB97C \uC77D\uC73C\uB824\uBA74 optional dependency 'zxing-wasm' \uC774 \uD544\uC694\uD569\uB2C8\uB2E4 \u2014 `npm install zxing-wasm` \uD6C4 \uB2E4\uC2DC \uC2E4\uD589\uD558\uC138\uC694"
};
async function readImageQrCodes(blocks, images, warnings) {
  const targets = [];
  const walk = (list, depth) => {
    if (!list || depth > 64) return;
    for (const b of list) {
      if (b.type === "image" && b.text) targets.push(b);
      walk(b.children, depth + 1);
      if (b.table) {
        for (const row of b.table.cells) for (const cell of row) walk(cell.blocks, depth + 1);
        walk(b.table.captionBlocks, depth + 1);
      }
    }
  };
  walk(blocks, 0);
  if (!targets.length) return false;
  const read = await loadQrReader();
  if (!read) {
    warnings.push(QR_UNAVAILABLE);
    return false;
  }
  const bytes = new Map(images?.map((i) => [i.filename, i.data]));
  const byName = /* @__PURE__ */ new Map();
  let found = false;
  for (const b of targets) {
    const name = b.text;
    if (!byName.has(name)) {
      const data = bytes.get(name) ?? b.imageData?.data;
      byName.set(name, data && imagePixelCount(data) <= MAX_PIXELS ? await read(data) : []);
    }
    const qr = byName.get(name);
    if (qr.length) {
      b.qr = qr;
      found = true;
    }
  }
  return found;
}

// src/image/wmf.ts
var PLACEABLE = 2596720087;
var STATE = /* @__PURE__ */ new Set([
  30,
  53,
  55,
  247,
  258,
  259,
  260,
  261,
  262,
  263,
  264,
  295,
  300,
  301,
  302,
  313,
  322,
  329,
  496,
  505,
  513,
  521,
  522,
  523,
  524,
  525,
  526,
  527,
  529,
  532,
  544,
  561,
  564,
  762,
  763,
  764,
  1040,
  1042,
  1045,
  1046,
  1078,
  1574,
  1791
]);
var DIB = {
  3907: { at: 22, x: 12, y: 10, w: 8, h: 6, usage: 4 },
  // STRETCHDIB
  2881: { at: 20, x: 10, y: 8, w: 6, h: 4, usage: -1 },
  // DIBSTRETCHBLT
  2368: { at: 16, x: 6, y: 4, w: 10, h: 8, usage: -1 },
  // DIBBITBLT
  3379: { at: 18, x: 8, y: 6, w: 12, h: 10, usage: 0 }
  // SETDIBTODEV
};
function scan(d) {
  if (d.length < 18) return null;
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  let o = v.getUint32(0, true) === PLACEABLE ? 22 : 0;
  if (o + 18 > d.length || v.getUint16(o, true) !== 1 && v.getUint16(o, true) !== 2 || v.getUint16(o + 2, true) !== 9) return null;
  o += 18;
  let draws = 0;
  const dibs = [];
  while (o + 6 <= d.length) {
    const size = v.getUint32(o, true) * 2, fn = v.getUint16(o + 4, true), p = o + 6;
    if (fn === 0) break;
    if (size < 6 || o + size > d.length) return null;
    const r = DIB[fn];
    if (r && size / 2 > (fn >> 8) + 3 && size > r.at + 6 + 12) {
      const dib = d.subarray(p + r.at, o + size), dv = new DataView(dib.buffer, dib.byteOffset, dib.byteLength);
      const core = dv.getUint32(0, true) === 12;
      const [dw, dh] = core ? [dv.getUint16(4, true), dv.getInt16(6, true)] : [dv.getInt32(4, true), dv.getInt32(8, true)];
      const whole = v.getInt16(p + r.x, true) === 0 && v.getInt16(p + r.y, true) === 0 && v.getInt16(p + r.w, true) === dw && v.getInt16(p + r.h, true) === Math.abs(dh);
      if (whole && (r.usage < 0 || v.getUint16(p + r.usage, true) === 0)) dibs.push(dib);
      else draws++;
    } else if (!STATE.has(fn)) draws++;
    o += size;
  }
  return { draws, dibs };
}
function dibToBmp(dib) {
  if (dib.length < 12) return null;
  const v = new DataView(dib.buffer, dib.byteOffset, dib.byteLength), hs = v.getUint32(0, true);
  let colors, entry, masks = 0;
  if (hs === 12) {
    const bpp = v.getUint16(10, true);
    colors = bpp <= 8 ? 1 << bpp : 0;
    entry = 3;
  } else if (hs >= 40 && dib.length >= 40) {
    const bpp = v.getUint16(14, true), comp = v.getUint32(16, true), used = v.getUint32(32, true);
    colors = used || (bpp <= 8 ? 1 << bpp : 0);
    entry = 4;
    if (hs === 40) masks = comp === 3 ? 12 : comp === 6 ? 16 : 0;
  } else return null;
  const bmp = new Uint8Array(14 + dib.length), bv = new DataView(bmp.buffer);
  bmp.set([66, 77]);
  bv.setUint32(2, bmp.length, true);
  bv.setUint32(10, 14 + hs + masks + colors * entry, true);
  bmp.set(dib, 14);
  return bmp;
}
function wmfBitmap(d) {
  const r = scan(d);
  return r && !r.draws && r.dibs.length === 1 ? dibToBmp(r.dibs[0]) : null;
}
function isEmptyWmf(d) {
  const r = scan(d);
  return !!r && !r.draws && !r.dibs.length;
}

// src/image/blank.ts
var BLANK_TOLERANCE = 24;
function isBlankRgba(rgba) {
  let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3], w = 255 - a;
    const r = (rgba[i] * a + 255 * w) / 255, g = (rgba[i + 1] * a + 255 * w) / 255, b = (rgba[i + 2] * a + 255 * w) / 255;
    if (r < r0) r0 = r;
    if (r > r1) r1 = r;
    if (g < g0) g0 = g;
    if (g > g1) g1 = g;
    if (b < b0) b0 = b;
    if (b > b1) b1 = b;
    if (r1 - r0 > BLANK_TOLERANCE || g1 - g0 > BLANK_TOLERANCE || b1 - b0 > BLANK_TOLERANCE) return false;
  }
  return true;
}
async function dropBlankImages(blocks, images, warnings) {
  const sharp = await loadSharp();
  const blank = /* @__PURE__ */ new Set();
  let undecided = 0;
  for (const img of images) {
    let rgba = null;
    const wmf = wmfBitmap(img.data);
    if (wmf || img.data[0] === 66 && img.data[1] === 77) rgba = bmpToRgba(wmf ?? img.data)?.data ?? null;
    else if (isEmptyWmf(img.data)) {
      blank.add(img.filename);
      continue;
    } else if (sharp && /^image\/(?:png|jpeg|gif|tiff|webp)$/.test(img.mimeType)) {
      rgba = await sharp(toBuffer(img.data), { limitInputPixels: 36e6 }).ensureAlpha().raw().toBuffer().then((b) => new Uint8Array(b.buffer, b.byteOffset, b.byteLength), () => null);
    } else if (!sharp && /^image\/(?:png|jpeg|gif|tiff|webp)$/.test(img.mimeType)) undecided++;
    if (rgba && isBlankRgba(rgba)) blank.add(img.filename);
  }
  if (undecided) warnings.push({ code: "PARTIAL_PARSE", message: `\uBE48 \uADF8\uB9BC \uD310\uC815\uC5D0 optional dependency 'sharp' \uAC00 \uD544\uC694\uD569\uB2C8\uB2E4 \u2014 \uADF8\uB9BC ${undecided}\uAC1C\uB294 \uD310\uC815\uD558\uC9C0 \uC54A\uACE0 \uB0A8\uACBC\uC2B5\uB2C8\uB2E4` });
  if (!blank.size) return false;
  for (let i = images.length - 1; i >= 0; i--) if (blank.has(images[i].filename)) images.splice(i, 1);
  const fix = (s) => s.includes("![image](") ? s.replace(/!\[image\]\(([^()\s]+)\)/g, (m, name) => blank.has(name) ? "" : m) : s;
  const walk = (list, depth) => {
    if (!list || depth > 64) return list;
    const kept2 = list.filter((b) => !(b.type === "image" && b.text && blank.has(b.text)));
    for (const b of kept2) {
      if (b.type !== "image" && b.text) b.text = fix(b.text);
      if (b.footnoteText) b.footnoteText = fix(b.footnoteText);
      if (b.children) b.children = walk(b.children, depth + 1);
      if (b.footnoteBlocks) b.footnoteBlocks = walk(b.footnoteBlocks, depth + 1);
      if (b.table) {
        if (b.table.caption) b.table.caption = fix(b.table.caption);
        for (const row of b.table.cells) for (const cell of row) {
          cell.text = fix(cell.text);
          if (cell.blocks) cell.blocks = walk(cell.blocks, depth + 1);
        }
        if (b.table.captionBlocks) b.table.captionBlocks = walk(b.table.captionBlocks, depth + 1);
      }
    }
    return kept2;
  };
  const kept = walk(blocks, 0);
  blocks.length = 0;
  for (const b of kept) blocks.push(b);
  return true;
}

// src/page-markdown.ts
function blocksToPages(blocks, render = blocksToMarkdown) {
  const firstNumbered = blocks.find((b) => typeof b.pageNumber === "number")?.pageNumber;
  if (firstNumbered === void 0) return void 0;
  const byPage = /* @__PURE__ */ new Map();
  let current = firstNumbered;
  for (const block of blocks) {
    if (typeof block.pageNumber === "number") current = block.pageNumber;
    const bucket = byPage.get(current);
    if (bucket) bucket.push(block);
    else byPage.set(current, [block]);
  }
  const numbers = [...byPage.keys()];
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const pages = [];
  for (let pageNumber = min; pageNumber <= max; pageNumber++) {
    const pageBlocks = byPage.get(pageNumber);
    pages.push({ pageNumber, markdown: pageBlocks ? render(pageBlocks) : "" });
  }
  return pages;
}

// src/pdf/hayro.ts
var compiled;
async function wasmBytes() {
  const url = new URL("./hayro-pdf.wasm", import.meta.url);
  if (typeof fetch === "function" && (url.protocol === "http:" || url.protocol === "https:")) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("hayro-pdf.wasm 로딩 실패 (" + res.status + ")");
    return res.arrayBuffer();
  }
  const modName = "node:fs/promises";
  const fsMod = await import(/* @vite-ignore */ modName);
  return fsMod.readFile(url);
}
function module() {
  compiled ??= wasmBytes().then((b) => WebAssembly.compile(b)).catch((e) => {
    compiled = void 0;
    throw e;
  });
  return compiled;
}
var decoder = new TextDecoder();
var encoder = new TextEncoder();
var HayroOpenError = class extends Error {
  constructor(reason) {
    super(`PDF \uB97C \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4 (${reason})`);
    this.reason = reason;
  }
  reason;
};
async function openHayro(buffer) {
  const w = new WebAssembly.Instance(await module()).exports;
  const src = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const p = w.alloc(src.length) >>> 0;
  new Uint8Array(w.memory.buffer, p, src.length).set(src);
  const rc = w.open(p, src.length);
  if (rc !== 0) throw new HayroOpenError(rc === 2 ? "password" : rc === 3 ? "encryption" : "invalid");
  let alive = true;
  const bytesView = () => new Uint8Array(w.memory.buffer, w.bytes_ptr() >>> 0, w.bytes_len() >>> 0);
  const bytes = () => bytesView().slice();
  const f64 = () => {
    const p2 = w.f64_ptr() >>> 0;
    return new Float64Array(w.memory.buffer.slice(p2, p2 + (w.f64_len() >>> 0) * 8));
  };
  const text = () => decoder.decode(bytesView());
  const withStr = (s, fn) => {
    const b = encoder.encode(s), q = w.alloc(b.length) >>> 0;
    new Uint8Array(w.memory.buffer, q, b.length).set(b);
    try {
      return fn(q, b.length);
    } finally {
      w.dealloc(q, b.length);
    }
  };
  const call = (fn) => {
    if (!alive) throw new Error("\uB2EB\uD78C PDF \uBB38\uC11C\uC785\uB2C8\uB2E4");
    try {
      return fn();
    } catch (e) {
      if (e instanceof WebAssembly.RuntimeError) alive = false;
      throw e;
    }
  };
  return {
    pageCount: () => call(() => w.page_count()),
    events: (page) => call(() => {
      if (w.events(page) < 0) throw new Error(text());
      return { events: f64(), strings: text().split("") };
    }),
    pageView: (page) => call(() => {
      w.page_view(page);
      return Array.from(f64());
    }),
    pageRotate: (page) => call(() => w.page_rotate(page)),
    fontInfo: (key) => call(() => {
      withStr(key, (q, l) => w.font_info(q, l));
      return text();
    }),
    fontFile: (key) => call(() => {
      withStr(key, (q, l) => w.font_file(q, l));
      return bytes();
    }),
    image: (id) => call(() => {
      if (withStr(id, (q, l) => w.image(q, l)) !== 3) return null;
      const [width = 0, height = 0, kind = 0] = f64();
      return { width, height, kind, data: bytes() };
    }),
    info: () => call(() => {
      w.info();
      return JSON.parse(text() || "{}");
    }),
    links: (page) => call(() => {
      w.links(page);
      return JSON.parse(text() || "[]");
    }),
    close: () => {
      alive = false;
    }
  };
}

// src/pdf/hayro-meta.ts
var PDF_DOC_ENCODING = {
  24: 728,
  25: 711,
  26: 710,
  27: 729,
  28: 733,
  29: 731,
  30: 730,
  31: 732,
  128: 8226,
  129: 8224,
  130: 8225,
  131: 8230,
  132: 8212,
  133: 8211,
  134: 402,
  135: 8260,
  136: 8249,
  137: 8250,
  138: 8722,
  139: 8240,
  140: 8222,
  141: 8220,
  142: 8221,
  143: 8216,
  144: 8217,
  145: 8218,
  146: 8482,
  147: 64257,
  148: 64258,
  149: 321,
  150: 338,
  151: 352,
  152: 376,
  153: 381,
  154: 305,
  155: 322,
  156: 339,
  157: 353,
  158: 382,
  160: 8364
};
function pdfString(str) {
  if (str[0] >= "\xEF") {
    let encoding;
    if (str[0] === "\xFE" && str[1] === "\xFF") {
      encoding = "utf-16be";
      if (str.length % 2 === 1) str = str.slice(0, -1);
    } else if (str[0] === "\xFF" && str[1] === "\xFE") {
      encoding = "utf-16le";
      if (str.length % 2 === 1) str = str.slice(0, -1);
    } else if (str[0] === "\xEF" && str[1] === "\xBB" && str[2] === "\xBF") encoding = "utf-8";
    if (encoding) {
      try {
        const decoded = new TextDecoder(encoding, { fatal: true }).decode(Uint8Array.from(str, (c) => c.charCodeAt(0) & 255));
        return decoded.includes("\x1B") ? decoded.replaceAll(/\x1b[^\x1b]*(?:\x1b|$)/g, "") : decoded;
      } catch {
      }
    }
  }
  let out = "";
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 27) {
      while (++i < str.length && str.charCodeAt(i) !== 27) {
      }
      continue;
    }
    const mapped = PDF_DOC_ENCODING[code];
    out += mapped ? String.fromCharCode(mapped) : str.charAt(i);
  }
  return out;
}
function pdfInfo(doc) {
  const raw = doc.info(), info = {};
  for (const [k, v] of Object.entries(raw)) info[k] = pdfString(v);
  return info;
}
function validAbsoluteUrl(url) {
  if (!url) return void 0;
  try {
    if (url.startsWith("www.") && (url.match(/\./g)?.length ?? 0) >= 2) url = `http://${url}`;
    try {
      url = decodeURIComponent(escape(url));
    } catch {
    }
    const u = new URL(url);
    if (["http:", "https:", "ftp:", "mailto:", "tel:"].includes(u.protocol)) return u.href;
  } catch {
  }
  return void 0;
}
function jsUrl(js) {
  return /^\s*(app\.launchURL|window\.open|xfa\.host\.gotoURL)\((?:'|")([^'"]*)(?:'|")(?:,\s*(\w+)\)|\))/i.exec(js)?.[2] || void 0;
}
function pdfLinkAnnotations(doc, page) {
  return doc.links(page).map((l) => {
    let url;
    if (l.uri !== void 0) url = l.uri;
    else if (l.file !== void 0 || l.filespec !== void 0) {
      const file = l.file ?? pdfString(l.filespec).replaceAll("\\\\", "\\").replaceAll("\\/", "/").replaceAll("\\", "/");
      url = l.dest !== void 0 ? file.split("#", 1)[0] + "#" + pdfString(l.dest) : file;
    } else if (l.js !== void 0) url = jsUrl(pdfString(l.js));
    return { subtype: "Link", rect: l.rect, url: url === void 0 ? void 0 : validAbsoluteUrl(url) };
  });
}

// src/pdf/bidi.ts
var baseTypes = ["BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "S", "B", "S", "WS", "B", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "B", "B", "B", "S", "WS", "ON", "ON", "ET", "ET", "ET", "ON", "ON", "ON", "ON", "ON", "ES", "CS", "ES", "CS", "CS", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "CS", "ON", "ON", "ON", "ON", "ON", "ON", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "ON", "ON", "ON", "ON", "ON", "ON", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "ON", "ON", "ON", "ON", "BN", "BN", "BN", "BN", "BN", "BN", "B", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "BN", "CS", "ON", "ET", "ET", "ET", "ET", "ON", "ON", "ON", "ON", "L", "ON", "ON", "BN", "ON", "ON", "ET", "ET", "EN", "EN", "ON", "L", "ON", "ON", "ON", "EN", "L", "ON", "ON", "ON", "ON", "ON", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "ON", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "L", "ON", "L", "L", "L", "L", "L", "L", "L", "L"];
var arabicTypes = ["AN", "AN", "AN", "AN", "AN", "AN", "ON", "ON", "AL", "ET", "ET", "AL", "CS", "AL", "ON", "ON", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "AL", "AL", "", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "AN", "AN", "AN", "AN", "AN", "AN", "AN", "AN", "AN", "AN", "ET", "AN", "AN", "AL", "AL", "AL", "NSM", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "AL", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "AN", "ON", "NSM", "NSM", "NSM", "NSM", "NSM", "NSM", "AL", "AL", "NSM", "NSM", "ON", "NSM", "NSM", "NSM", "NSM", "AL", "AL", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "EN", "AL", "AL", "AL", "AL", "AL", "AL"];
function isOdd(i) {
  return (i & 1) !== 0;
}
function isEven(i) {
  return (i & 1) === 0;
}
function findUnequal(arr, start, value) {
  let j, jj;
  for (j = start, jj = arr.length; j < jj; ++j) {
    if (arr[j] !== value) {
      return j;
    }
  }
  return j;
}
function setValues(arr, start, end, value) {
  for (let j = start; j < end; ++j) {
    arr[j] = value;
  }
}
function reverseValues(arr, start, end) {
  for (let i = start, j = end - 1; i < j; ++i, --j) {
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
}
function createBidiText(str, isLTR, vertical = false) {
  let dir = "ltr";
  if (vertical) {
    dir = "ttb";
  } else if (!isLTR) {
    dir = "rtl";
  }
  return {
    str,
    dir
  };
}
var chars = [];
var types = [];
function bidi(str, startLevel = -1, vertical = false) {
  let isLTR = true;
  const strLength = str.length;
  if (strLength === 0 || vertical) {
    return createBidiText(str, isLTR, vertical);
  }
  chars.length = strLength;
  types.length = strLength;
  let numBidi = 0;
  let i, ii;
  for (i = 0; i < strLength; ++i) {
    chars[i] = str.charAt(i);
    const charCode = str.charCodeAt(i);
    let charType = "L";
    if (charCode <= 255) {
      charType = baseTypes[charCode];
    } else if (1424 <= charCode && charCode <= 1524) {
      charType = "R";
    } else if (1536 <= charCode && charCode <= 1791) {
      charType = arabicTypes[charCode & 255];
    } else if (1792 <= charCode && charCode <= 2220 || 64336 <= charCode && charCode <= 65023 || 65136 <= charCode && charCode <= 65279) {
      charType = "AL";
    }
    if (charType === "R" || charType === "AL" || charType === "AN") {
      numBidi++;
    }
    types[i] = charType;
  }
  if (numBidi === 0) {
    isLTR = true;
    return createBidiText(str, isLTR);
  }
  if (startLevel === -1) {
    if (numBidi / strLength < 0.3 && strLength > 4) {
      isLTR = true;
      startLevel = 0;
    } else {
      isLTR = false;
      startLevel = 1;
    }
  }
  const levels = [];
  for (i = 0; i < strLength; ++i) {
    levels[i] = startLevel;
  }
  const e = isOdd(startLevel) ? "R" : "L";
  const sor = e;
  const eor = sor;
  let lastType = sor;
  for (i = 0; i < strLength; ++i) {
    if (types[i] === "NSM") {
      types[i] = lastType;
    } else {
      lastType = types[i];
    }
  }
  lastType = sor;
  let t;
  for (i = 0; i < strLength; ++i) {
    t = types[i];
    if (t === "EN") {
      types[i] = lastType === "AL" ? "AN" : "EN";
    } else if (t === "R" || t === "L" || t === "AL") {
      lastType = t;
    }
  }
  for (i = 0; i < strLength; ++i) {
    t = types[i];
    if (t === "AL") {
      types[i] = "R";
    }
  }
  for (i = 1; i < strLength - 1; ++i) {
    if (types[i] === "ES" && types[i - 1] === "EN" && types[i + 1] === "EN") {
      types[i] = "EN";
    }
    if (types[i] === "CS" && (types[i - 1] === "EN" || types[i - 1] === "AN") && types[i + 1] === types[i - 1]) {
      types[i] = types[i - 1];
    }
  }
  for (i = 0; i < strLength; ++i) {
    if (types[i] === "EN") {
      for (let j = i - 1; j >= 0; --j) {
        if (types[j] !== "ET") {
          break;
        }
        types[j] = "EN";
      }
      for (let j = i + 1; j < strLength; ++j) {
        if (types[j] !== "ET") {
          break;
        }
        types[j] = "EN";
      }
    }
  }
  for (i = 0; i < strLength; ++i) {
    t = types[i];
    if (t === "WS" || t === "ES" || t === "ET" || t === "CS") {
      types[i] = "ON";
    }
  }
  lastType = sor;
  for (i = 0; i < strLength; ++i) {
    t = types[i];
    if (t === "EN") {
      types[i] = lastType === "L" ? "L" : "EN";
    } else if (t === "R" || t === "L") {
      lastType = t;
    }
  }
  for (i = 0; i < strLength; ++i) {
    if (types[i] === "ON") {
      const end = findUnequal(types, i + 1, "ON");
      let before = sor;
      if (i > 0) {
        before = types[i - 1];
      }
      let after = eor;
      if (end + 1 < strLength) {
        after = types[end + 1];
      }
      if (before !== "L") {
        before = "R";
      }
      if (after !== "L") {
        after = "R";
      }
      if (before === after) {
        setValues(types, i, end, before);
      }
      i = end - 1;
    }
  }
  for (i = 0; i < strLength; ++i) {
    if (types[i] === "ON") {
      types[i] = e;
    }
  }
  for (i = 0; i < strLength; ++i) {
    t = types[i];
    if (isEven(levels[i])) {
      if (t === "R") {
        levels[i] += 1;
      } else if (t === "AN" || t === "EN") {
        levels[i] += 2;
      }
    } else if (t === "L" || t === "AN" || t === "EN") {
      levels[i] += 1;
    }
  }
  let highestLevel = -1;
  let lowestOddLevel = 99;
  let level;
  for (i = 0, ii = levels.length; i < ii; ++i) {
    level = levels[i];
    if (highestLevel < level) {
      highestLevel = level;
    }
    if (lowestOddLevel > level && isOdd(level)) {
      lowestOddLevel = level;
    }
  }
  for (level = highestLevel; level >= lowestOddLevel; --level) {
    let start = -1;
    for (i = 0, ii = levels.length; i < ii; ++i) {
      if (levels[i] < level) {
        if (start >= 0) {
          reverseValues(chars, start, i);
          start = -1;
        }
      } else if (start < 0) {
        start = i;
      }
    }
    if (start >= 0) {
      reverseValues(chars, start, levels.length);
    }
  }
  for (i = 0, ii = chars.length; i < ii; ++i) {
    const ch = chars[i];
    if (ch === "<" || ch === ">") {
      chars[i] = "";
    }
  }
  return createBidiText(chars.join(""), isLTR);
}

// src/pdf/hayro-text.ts
var EV = {
  GLYPH: 1,
  SAVE: 2,
  RESTORE: 3,
  BEGIN_TEXT: 4,
  END_TEXT: 5,
  FONT: 6,
  XOBJECT: 7,
  MARK_BEGIN: 8,
  MARK_END: 9,
  CLIP_PUSH: 10,
  CLIP_POP: 11,
  RUN_END: 12,
  TEXT_MATRIX: 13,
  PATH: 20,
  IMAGE: 21,
  FORM_BEGIN: 22,
  FORM_END: 23,
  FONT_KEY: 24,
  /** ExtGState /SMask 그룹의 내용 — pdfjs 는 연산자 목록에만 끼워 넣고 글 추출은 들여다보지 않는다 */
  SMASK_BEGIN: 25,
  SMASK_END: 26,
  /** Tz(가로 비율, 퍼센트) */
  HSCALE: 27,
  /** w(선 굵기) */
  LINE_WIDTH: 28,
  /** 연산자 목록의 CTM 에 곱할 행렬(주석 appearance 앞뒤) */
  CTM: 29
};
var { GLYPH, SAVE, RESTORE, FONT, XOBJECT, MARK_BEGIN, MARK_END } = EV;
var FIXED = { 1: 32, 6: 4, 7: 2, 8: 4, 21: 11, 22: 11, 24: 2, 27: 2, 28: 2, 29: 7 };
function pathLength(ev, at) {
  const n = ev[at];
  if (n === -1) return 5;
  let k = at + 1;
  for (let s = 0; s < n; s++) {
    const op = ev[k];
    k += op === 0 || op === 1 || op === 5 ? 3 : op === 2 ? 5 : op === 3 ? 7 : 1;
  }
  return k - at;
}
function eventLength(ev, i) {
  const t = ev[i];
  if (t === EV.PATH) return 13 + pathLength(ev, i + 13);
  if (t === EV.CLIP_PUSH) return 2 + pathLength(ev, i + 2);
  return FIXED[t] ?? 1;
}
var TRACKING = 0.102;
var NOT_A_SPACE = 0.03;
var NEGATIVE = -0.2;
var IN_FLOW_MIN = 0.102;
var IN_FLOW_MAX = 0.6;
var VERTICAL_SHIFT = 0.25;
var SPECIAL_CHAR = new RegExp("^(\\s)|(\\p{Mn})|(\\p{Cf})$", "u");
var isPrivateUse = (cp) => cp >= 57344 && cp <= 63743;
function applyActualText(ev, strs) {
  const open = [];
  const actual = [];
  for (let i = 0; i < ev.length; i += eventLength(ev, i)) {
    const t = ev[i];
    if (t === MARK_BEGIN) {
      const o = ev[i + 3] ? { text: pdfString(strs[ev[i + 3] - 1] ?? ""), glyphs: [], nested: false } : null;
      if (o) {
        const outer = actual[actual.length - 1];
        if (outer) outer.nested = true;
        actual.push(o);
      }
      open.push(o);
    } else if (t === GLYPH) actual[actual.length - 1]?.glyphs.push(i);
    else if (t === MARK_END) {
      const o = open.pop();
      if (!o) continue;
      actual.pop();
      if (o.nested || !o.text || !o.glyphs.length || !o.glyphs.every((g) => isPrivateUse(ev[g + 1]))) continue;
      const chars2 = [...o.text];
      const whole = chars2.length !== o.glyphs.length;
      o.glyphs.forEach((g, k) => {
        const s = whole ? k ? "" : o.text : chars2[k];
        strs.push(s);
        ev[g + 1] = -strs.length;
      });
    }
  }
}
function hayroTextPage(doc, pageNumber) {
  const { events, strings } = doc.events(pageNumber - 1);
  applyActualText(events, strings);
  return { ...buildItems(events, strings, doc.pageView(pageNumber - 1)), events, strings };
}
function hayroFontInfo(doc, key) {
  const raw = doc.fontInfo(key);
  return raw ? JSON.parse(raw) : null;
}
var freshTci = () => ({ prev: null, width: 0, totalWidth: 0, scale: 0, height: 0, fs: 0, fontName: "" });
function unrotate(x, y, m, lx, ly, pm) {
  if (m[0] && m[1] === 0 && m[2] === 0) return m[0] > 0 ? [x, y, lx, ly] : [-x, -y, -lx, -ly];
  if (m[1] && m[0] === 0 && m[3] === 0) return m[1] > 0 ? [y, x, ly, lx] : [-y, -x, -ly, -lx];
  const inv = (u, v, k) => {
    const s = Math.hypot(k[0], k[1]);
    return [(k[0] * u + k[1] * v) / s, (k[2] * u + k[3] * v) / s];
  };
  return [...inv(x, y, m), ...inv(lx, ly, pm)];
}
var PJ = 16;
function buildItems(ev, strs, view) {
  const items = [];
  const fonts = [];
  const fontNames = /* @__PURE__ */ new Map();
  let font = null, res = null, size = 0;
  const stack = [];
  let item = null;
  let tci = freshTci();
  const last = [" ", " "];
  let lastPos = 0;
  const saveLastChar = (c) => {
    const next = (lastPos + 1) % 2;
    const r = last[lastPos] !== " " && last[next] === " ";
    last[lastPos] = c;
    lastPos = next;
    return r;
  };
  const shouldAddWhitespace = () => last[lastPos] !== " " && last[(lastPos + 1) % 2] === " ";
  const resetLastChars = () => {
    last[0] = last[1] = " ";
    lastPos = 0;
  };
  const flush = (eol2 = false) => {
    if (!item) return;
    tci.totalWidth += tci.width * tci.scale;
    const it = { str: bidi(normalizeUnicode(item.str.join(""))).str, transform: item.t, width: tci.totalWidth, height: tci.height, fontName: item.fontName };
    if (eol2) it.hasEOL = true;
    items.push(it);
    item = null;
  };
  const eol = (t) => {
    resetLastChars();
    if (item) flush(true);
    else items.push({ str: "", transform: t, width: 0, height: 0, fontName: font ?? "", hasEOL: true });
  };
  const pushWhitespace = (width) => {
    items.push({ str: " ", transform: tci.prev, width, height: 0, fontName: tci.fontName });
  };
  let maskDepth = 0, tmLive = false;
  const tciStack = [];
  for (let i = 0; i < ev.length; i += eventLength(ev, i)) {
    const type = ev[i];
    if (type === EV.SMASK_BEGIN) {
      maskDepth++;
      continue;
    }
    if (type === EV.SMASK_END) {
      maskDepth--;
      continue;
    }
    if (maskDepth) continue;
    if (type === EV.TEXT_MATRIX) {
      if (item) tmLive = true;
    } else if (type === SAVE) stack.push([font, res, size]);
    else if (type === RESTORE) {
      const [f, r, s] = stack.pop() ?? [null, null, 0];
      if (f !== font || s !== size || r !== res) flush();
      font = f;
      res = r;
      size = s;
    } else if (type === FONT) {
      const name = strs[ev[i + 1]] ?? "", s = ev[i + 2];
      const key = `hy_${name}`;
      fonts.push(key);
      if (!fontNames.has(key)) fontNames.set(key, strs[ev[i + 3]] ?? "");
      if (font && res === name && size === s) continue;
      flush();
      font = key;
      res = name;
      size = s;
    } else if (type === EV.FONT_KEY) {
      const key = strs[ev[i + 1]] ?? "";
      const prevKey = fonts[fonts.length - 1];
      if (key && prevKey !== void 0) {
        if (!fontNames.has(key)) fontNames.set(key, fontNames.get(prevKey) ?? "");
        fonts[fonts.length - 1] = key;
        if (font === prevKey) font = key;
        if (item?.fontName === prevKey) {
          item.fontName = key;
          tci.fontName = key;
        }
      }
    } else if (type === XOBJECT || type === MARK_BEGIN || type === MARK_END) flush();
    else if (type === EV.FORM_BEGIN) {
      flush();
      resetLastChars();
      tciStack.push(tci);
      tci = freshTci();
    } else if (type === EV.FORM_END) {
      flush();
      resetLastChars();
      tci = tciStack.pop() ?? freshTci();
    } else if (type === GLYPH) {
      const cp = ev[i + 1];
      const u = cp === 1114112 ? "\0" : cp > 0 ? String.fromCodePoint(cp) : cp < 0 ? strs[-cp - 1] ?? "" : String.fromCharCode(ev[i + 2]);
      const t = [ev[i + PJ], ev[i + PJ + 1], ev[i + PJ + 2], ev[i + PJ + 3], ev[i + PJ + 4], ev[i + PJ + 5]];
      const x = t[4], y = t[5], endX = ev[i + PJ + 6], endY = ev[i + PJ + 7];
      const fs = ev[i + PJ + 12], sd = ev[i + PJ + 13], sdx = ev[i + PJ + 14];
      const scale = () => Math.hypot(ev[i + PJ + 8], ev[i + PJ + 9]) * Math.hypot(ev[i + PJ + 10], ev[i + PJ + 11]);
      if (tmLive) {
        const sc = scale();
        if (sc !== tci.scale) {
          tci.totalWidth += tci.width * tci.scale;
          tci.width = 0;
          tci.scale = sc;
        }
        tmLive = false;
      }
      const cat = SPECIAL_CHAR.exec(u);
      if (!u || cat?.[1]) {
        saveLastChar(" ");
        continue;
      }
      if (cat?.[3]) continue;
      const diacritic = !!cat?.[2];
      if (!diacritic && view.length === 4 && (x + sd < view[0] || x > view[2] || y < view[1] || y > view[3])) continue;
      const prev = tci.prev;
      if (!diacritic && prev && (x !== prev[4] || y !== prev[5])) {
        const [px, py, lx, ly] = unrotate(x, y, t, prev[4], prev[5], prev);
        const advanceX = (px - lx) / tci.scale, advanceY = Math.abs(py - ly);
        const o = Math.sign(tci.width), f = tci.fs;
        if (advanceX < o * (f * NEGATIVE)) {
          if (advanceY > 0.5 * tci.height) eol(t);
          else {
            resetLastChars();
            flush();
          }
        } else if (advanceY > tci.height) eol(t);
        else {
          if (advanceX <= o * (f * NOT_A_SPACE)) resetLastChars();
          if (advanceX <= o * (f * TRACKING)) {
            if (shouldAddWhitespace()) {
              resetLastChars();
              flush();
              pushWhitespace(Math.abs(advanceX));
            } else tci.width += advanceX;
          } else if (o * (f * IN_FLOW_MIN) <= advanceX && advanceX <= o * (f * IN_FLOW_MAX)) {
            if (item) {
              resetLastChars();
              item.str.push(" ");
            }
            if (!item) {
              resetLastChars();
              pushWhitespace(Math.abs(advanceX));
            } else tci.width += advanceX;
          } else {
            flush();
            resetLastChars();
            pushWhitespace(Math.abs(advanceX));
          }
          if (advanceY > tci.height * VERTICAL_SHIFT) flush();
        }
      }
      if (!item) {
        item = { str: [], t, fontName: font ?? "" };
        tci.fontName = item.fontName;
        tci.width = tci.totalWidth = 0;
        tci.height = Math.hypot(t[2], t[3]);
        tci.scale = scale();
        tci.fs = fs;
      }
      tci.width += sdx;
      if (sdx) tci.prev = [t[0], t[1], t[2], t[3], endX, endY];
      if (saveLastChar(u)) item.str.push(" ");
      item.str.push(u);
    }
  }
  flush();
  return { items, fonts, fontNames };
}

// src/pdf/hayro-ops.ts
var UNITS_PER_EM = 1e3;
function pathArgs(ev, at) {
  const n = ev[at];
  if (n === -1) return [[OPS.rectangle], [ev[at + 1], ev[at + 2], ev[at + 3], ev[at + 4]]];
  const ops = [], coords = [];
  let k = at + 1;
  for (let s = 0; s < n; s++) {
    const op = ev[k++];
    if (op === 5 && s + 4 < n) {
      ops.push(OPS.rectangle);
      coords.push(ev[k], ev[k + 1], ev[k + 3] - ev[k], ev[k + 7] - ev[k + 1]);
      k += 12;
      s += 4;
      continue;
    }
    if (op === 0 || op === 5) {
      ops.push(OPS.moveTo);
      coords.push(ev[k++], ev[k++]);
    } else if (op === 1) {
      ops.push(OPS.lineTo);
      coords.push(ev[k++], ev[k++]);
    } else if (op === 2) {
      const cx = ev[k++], cy = ev[k++], x = ev[k++], y = ev[k++];
      const px = coords.length >= 2 ? coords[coords.length - 2] : x, py = coords.length >= 2 ? coords[coords.length - 1] : y;
      ops.push(OPS.curveTo);
      coords.push(px + 2 / 3 * (cx - px), py + 2 / 3 * (cy - py), x + 2 / 3 * (cx - x), y + 2 / 3 * (cy - y), x, y);
    } else if (op === 3) {
      ops.push(OPS.curveTo);
      coords.push(ev[k++], ev[k++], ev[k++], ev[k++], ev[k++], ev[k++]);
    } else ops.push(OPS.closePath);
  }
  return [ops, coords];
}
var PAINT = { 1: OPS.fill, 2: OPS.eoFill, 3: OPS.stroke, 4: OPS.fillStroke, 5: OPS.eoFillStroke };
function hayroOps(ev, strs) {
  const fnArray = [], argsArray = [];
  const push = (fn, args) => {
    fnArray.push(fn);
    argsArray.push(args);
  };
  let font = "", size = 0;
  const stack = [];
  let pendingTm = false;
  let run = [];
  let runTm = null;
  for (let i = 0; i < ev.length; i += eventLength(ev, i)) {
    const t = ev[i];
    switch (t) {
      case EV.SAVE:
        stack.push([font, size]);
        push(OPS.save, []);
        break;
      case EV.RESTORE: {
        const s = stack.pop();
        if (s) [font, size] = s;
        push(OPS.restore, []);
        break;
      }
      case EV.BEGIN_TEXT:
        push(OPS.beginText, []);
        break;
      case EV.END_TEXT:
        push(OPS.endText, []);
        break;
      case EV.FONT:
        font = `hy_${strs[ev[i + 1]] ?? ""}`;
        size = ev[i + 2];
        push(OPS.setFont, [font, size]);
        break;
      case EV.FONT_KEY: {
        const key = strs[ev[i + 1]] ?? "";
        if (key && fnArray[fnArray.length - 1] === OPS.setFont) {
          argsArray[argsArray.length - 1][0] = key;
          font = key;
        }
        break;
      }
      case EV.TEXT_MATRIX:
        pendingTm = true;
        break;
      case EV.GLYPH: {
        const cp = ev[i + 1], code = ev[i + 2];
        const unicode = cp === 1114112 ? "\0" : cp > 0 ? String.fromCodePoint(cp) : cp < 0 ? strs[-cp - 1] ?? "" : String.fromCharCode(code);
        if (!run.length && pendingTm) {
          const k = size ? UNITS_PER_EM / size : UNITS_PER_EM;
          runTm = [ev[i + 3] * k, ev[i + 4] * k, ev[i + 5] * k, ev[i + 6] * k, ev[i + 7], ev[i + 8]];
        }
        const gid = ev[i + 14];
        if (run.length && ev[i + 31]) run.push(ev[i + 31]);
        run.push({ unicode, originalCharCode: code, fontChar: String.fromCodePoint(57344 + gid), width: ev[i + 15], isSpace: unicode === " " });
        break;
      }
      case EV.RUN_END:
        if (runTm) push(OPS.setTextMatrix, runTm);
        if (run.length) push(OPS.showText, [run]);
        run = [];
        runTm = null;
        pendingTm = false;
        break;
      // 선 굵기는 pdf.js 처럼 콘텐츠의 w 자리에 낸다 — 선 판정은 q/Q 와 무관하게 직전 w 를 채움 괘선에도 쓴다
      case EV.LINE_WIDTH:
        push(OPS.setLineWidth, [ev[i + 1]]);
        break;
      case EV.CTM:
        push(OPS.transform, [ev[i + 1], ev[i + 2], ev[i + 3], ev[i + 4], ev[i + 5], ev[i + 6]]);
        break;
      case EV.PATH: {
        const code = ev[i + 1];
        if (code === 6) {
          const at = fnArray.length - 3, c = ev[i + 2], a2 = ev[i + 5] / 255;
          const extra = [];
          if (c >= 0) extra.push([OPS.setStrokeRGBColor, [c, ev[i + 3], ev[i + 4]]]);
          if (a2 < 1) extra.push([OPS.setGState, [[["CA", a2]]]]);
          fnArray.splice(at, 0, ...extra.map((e) => e[0]));
          argsArray.splice(at, 0, ...extra.map((e) => e[1]));
          fnArray[fnArray.length - 2] = fnArray[fnArray.length - 2] === OPS.eoFill ? OPS.eoFillStroke : OPS.fillStroke;
          break;
        }
        push(OPS.save, []);
        push(OPS.transform, [ev[i + 7], ev[i + 8], ev[i + 9], ev[i + 10], ev[i + 11], ev[i + 12]]);
        const r = ev[i + 2], g = ev[i + 3], b = ev[i + 4], a = ev[i + 5] / 255;
        const fills = code !== 3, strokes = code >= 3;
        if (r >= 0) {
          if (fills) push(OPS.setFillRGBColor, [r, g, b]);
          if (strokes) push(OPS.setStrokeRGBColor, [r, g, b]);
        }
        if (a < 1) push(OPS.setGState, [[...fills ? [["ca", a]] : [], ...strokes ? [["CA", a]] : []]]);
        push(OPS.constructPath, [...pathArgs(ev, i + 13), null]);
        push(PAINT[code] ?? OPS.endPath, []);
        push(OPS.restore, []);
        break;
      }
      case EV.CLIP_PUSH:
        push(OPS.constructPath, [...pathArgs(ev, i + 2), null]);
        push(ev[i + 1] === 1 ? OPS.eoClip : OPS.clip, []);
        push(OPS.endPath, []);
        break;
      case EV.IMAGE: {
        const w = ev[i + 1], h = ev[i + 2], a = ev[i + 3], b = ev[i + 4], c = ev[i + 5], d = ev[i + 6];
        push(OPS.save, []);
        push(OPS.transform, [a * w, b * w, -c * h, -d * h, ev[i + 7] + c * h, ev[i + 8] + d * h]);
        push(ev[i + 9] === 1 ? OPS.paintImageMaskXObject : OPS.paintImageXObject, [strs[ev[i + 10]] || null, ev[i + 1], ev[i + 2]]);
        push(OPS.restore, []);
        break;
      }
      case EV.FORM_BEGIN: {
        const m = [ev[i + 1], ev[i + 2], ev[i + 3], ev[i + 4], ev[i + 5], ev[i + 6]];
        const [x0, y0, x1, y1] = [ev[i + 7], ev[i + 8], ev[i + 9], ev[i + 10]];
        const xs = [], ys = [];
        for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
          xs.push(m[0] * px + m[2] * py + m[4]);
          ys.push(m[1] * px + m[3] * py + m[5]);
        }
        push(OPS.paintFormXObjectBegin, [[1, 0, 0, 1, 0, 0], [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]);
        break;
      }
      case EV.FORM_END:
        push(OPS.paintFormXObjectEnd, []);
        break;
    }
  }
  return { fnArray, argsArray };
}
function hayroFontData(file) {
  if (file.length < 12) return void 0;
  const dv = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const n = dv.getUint16(4);
  const tables = /* @__PURE__ */ new Map();
  for (let i = 0; i < n && 12 + 16 * i + 16 <= file.length; i++) {
    const r = 12 + 16 * i;
    tables.set(String.fromCharCode(file[r], file[r + 1], file[r + 2], file[r + 3]), [dv.getUint32(r + 8), dv.getUint32(r + 12)]);
  }
  const keep = ["head", "loca", "glyf", "maxp"].filter((t) => tables.has(t));
  if (!["head", "loca", "glyf"].every((t) => tables.has(t))) return void 0;
  const maxp = tables.get("maxp"), numGlyphs = maxp ? dv.getUint16(maxp[0] + 4) : 65535;
  const cmap = new Uint8Array(12 + 16 + 12);
  const cv = new DataView(cmap.buffer);
  cv.setUint16(2, 1);
  cv.setUint16(4, 3);
  cv.setUint16(6, 10);
  cv.setUint32(8, 12);
  cv.setUint16(12, 12);
  cv.setUint32(16, 16 + 12);
  cv.setUint32(24, 1);
  cv.setUint32(28, 57344);
  cv.setUint32(32, 57344 + Math.max(0, numGlyphs - 1));
  cv.setUint32(36, 0);
  const names = ["cmap", ...keep];
  const blobs = [cmap, ...keep.map((t) => {
    const [o, l] = tables.get(t);
    return file.subarray(o, o + l);
  })];
  let off = 12 + 16 * names.length;
  const offsets = blobs.map((b) => {
    const o = off;
    off += b.length + 3 & ~3;
    return o;
  });
  const out = new Uint8Array(off), ov = new DataView(out.buffer);
  ov.setUint32(0, 65536);
  ov.setUint16(4, names.length);
  names.forEach((t, k) => {
    const r = 12 + 16 * k;
    for (let c = 0; c < 4; c++) out[r + c] = t.charCodeAt(c);
    ov.setUint32(r + 8, offsets[k]);
    ov.setUint32(r + 12, blobs[k].length);
    out.set(blobs[k], offsets[k]);
  });
  return out;
}

// src/pdf/known-font-glyphs.ts
import { createHash } from "./node-shims.js";
var FACES = {
  "HCRDotum": 1,
  "HCRDotum-Bold": 2,
  "HCRBatang": 4,
  "HCRBatang-Bold": 8,
  "Haansoft Batang": 16,
  "Haansoft-Batang": 16,
  "Haansoft Dotum": 32,
  "Haansoft-Dotum": 32
};
var KNOWN = {
  "826331f96b451b13": [983258, 3],
  // [예]
  "1f3219ba4989a5dd": [983258, 12],
  // [예]
  "c4abdae02a0adcdc": [983258, 16],
  // [예]
  "10d5c418739e1ee5": [983258, 32],
  // [예]
  "25c7519ef8303490": [983688, 3],
  // ⓪
  "7a4d4fc73a94fd6f": [983688, 12],
  // ⓪
  "9ac1486abd17f333": [983688, 16],
  // ⓪
  "70cd3f569bae37e4": [983688, 32],
  // ⓪
  "f3fc6c0b35446527": [983689, 3],
  // ①
  "c8b18f8b6909f7eb": [983689, 12],
  // ①
  "8eb0a9d7ed539b5a": [983689, 16],
  // ①
  "ea3a316f2ca28f88": [983689, 32],
  // ①
  "56308212eb08ddc6": [983690, 3],
  // ②
  "81526da89b2a83e7": [983690, 12],
  // ②
  "57c21fc91bbd187a": [983690, 16],
  // ②
  "0a9a9842c5859d24": [983690, 32],
  // ②
  "95f624806225d322": [983691, 3],
  // ③
  "22fcf5064c432ac5": [983691, 12],
  // ③
  "845da0dfe52f7f75": [983691, 16],
  // ③
  "b4b28c8f658fff6c": [983691, 32],
  // ③
  "64ef43392a5f4907": [983692, 3],
  // ④
  "e42417ac350732cd": [983692, 12],
  // ④
  "0a7304ef03051e39": [983692, 16],
  // ④
  "38ddce9cc21efe51": [983692, 32],
  // ④
  "1b8460dc6e7b912c": [983693, 3],
  // ⑤
  "5f2fe78b05094aec": [983693, 12],
  // ⑤
  "0d490cbd51284f7e": [983693, 16],
  // ⑤
  "59cdc6f9196deb3b": [983693, 32],
  // ⑤
  "a9248e357c6d2f94": [983694, 3],
  // ⑥
  "14fd2828f84314b2": [983694, 12],
  // ⑥
  "a374bf3d8ac0390d": [983694, 16],
  // ⑥
  "9dc030a3d48eab2d": [983694, 32],
  // ⑥
  "3d4c8ecea5f954a2": [983695, 3],
  // ⑦
  "011d2e114e023812": [983695, 12],
  // ⑦
  "dccf0cd2cb2920de": [983695, 16],
  // ⑦
  "aadf43754e54c718": [983695, 32],
  // ⑦
  "19f7f2f56a38f6c7": [983696, 3],
  // ⑧
  "c705ca51164a86fa": [983696, 12],
  // ⑧
  "f0674c0791905a3b": [983696, 16],
  // ⑧
  "4c1a5d0e7a2078a2": [983696, 32],
  // ⑧
  "6171ffd64e69e3c0": [983697, 3],
  // ⑨
  "7f8640f0b5f6962b": [983697, 12],
  // ⑨
  "975feebe80392a7a": [983697, 16],
  // ⑨
  "c713cb5f4a98611e": [983697, 32],
  // ⑨
  "cadd7be654448e42": [983698, 3],
  // 0
  "0b9ec49d497d3646": [983698, 12],
  // 0
  "10a51e102f0306fb": [983698, 16],
  // 0
  "48a15e77a884ffb3": [983698, 32],
  // 0
  "c97025da583eb791": [983699, 3],
  // 1
  "488c136219610b0a": [983699, 12],
  // 1
  "213957f83bbb739f": [983699, 16],
  // 1
  "ac809cda3e4a391a": [983699, 32],
  // 1
  "9f4b5b579d0ba173": [983700, 3],
  // 2
  "b4543f3d7b21dbed": [983700, 12],
  // 2
  "cf4060ddff2fbf83": [983700, 16],
  // 2
  "b05b6b801401474b": [983700, 32],
  // 2
  "33342b2d368732ca": [983701, 3],
  // 3
  "a57db9d367b280f1": [983701, 12],
  // 3
  "cf9c97b8bdbd5dd1": [983701, 16],
  // 3
  "f7089036b51172e6": [983701, 32],
  // 3
  "823fc81e44f6c1dd": [983702, 3],
  // 4
  "288164560efc93c2": [983702, 12],
  // 4
  "b22de630fdeff95e": [983702, 16],
  // 4
  "9ef89a7f302fe895": [983702, 32],
  // 4
  "b37b1bc6f7c09d46": [983703, 3],
  // 5
  "8189971df4593c4c": [983703, 12],
  // 5
  "6d3bb5ffa7dc8373": [983703, 16],
  // 5
  "c6d92fbb5f495527": [983703, 32],
  // 5
  "254ac5477b752619": [983704, 3],
  // 6
  "abb8ec7aff98cd65": [983704, 12],
  // 6
  "b99e44219dddb1c3": [983704, 16],
  // 6
  "8ae57f96227ded7b": [983704, 32],
  // 6
  "79c4d7500ede6f6d": [983705, 3],
  // 7
  "14052a8d421cc20c": [983705, 12],
  // 7
  "26b8733c4f4cee0a": [983705, 16],
  // 7
  "67cbd258ede1d1a1": [983705, 32],
  // 7
  "823090b6d43f1253": [983706, 3],
  // 8
  "270d964bb683d135": [983706, 12],
  // 8
  "da8df7ffecee06e6": [983706, 16],
  // 8
  "9425a73553094ef8": [983706, 32],
  // 8
  "02e3297d2a71cf3f": [983707, 3],
  // 9
  "cbdf54dd95a84117": [983707, 12],
  // 9
  "cc92e0b3fa06d8a2": [983707, 16],
  // 9
  "81d62c8e9242637b": [983707, 32],
  // 9
  "18840c2b372836b1": [983728, 3],
  // ⓪
  "e2985a2dc2c729c1": [983728, 12],
  // ⓪
  "7c42aa23c1a68e32": [983728, 16],
  // ⓪
  "8bb6b32ba84d6ea0": [983728, 32],
  // ⓪
  "1b0a094dcfd7aefc": [983729, 3],
  // ①
  "75ad8123e5e01977": [983729, 12],
  // ①
  "8a4af2cf2dfe3238": [983729, 16],
  // ①
  "7828251a7a571442": [983729, 32],
  // ①
  "aae8317fb2a0107a": [983730, 3],
  // ②
  "b89bc7926f0c3f01": [983730, 12],
  // ②
  "7332dcab9d77002b": [983730, 16],
  // ②
  "8d74bcf8acd941a3": [983730, 32],
  // ②
  "8f24a5ed56b3bf1b": [983731, 3],
  // ③
  "4352941ed1545430": [983731, 12],
  // ③
  "e7cc725807eae1ae": [983731, 16],
  // ③
  "f6a21cbb2b062080": [983731, 32],
  // ③
  "9d4c236dfd7b8185": [983732, 3],
  // ④
  "04c4fa723908a3fd": [983732, 12],
  // ④
  "3956a9db6baa74ef": [983732, 16],
  // ④
  "4c850a0e2e079596": [983732, 32],
  // ④
  "de1c0ac7276ae7ae": [983733, 3],
  // ⑤
  "b153a10aa5d3636c": [983733, 12],
  // ⑤
  "8340732dc5f6a75a": [983733, 16],
  // ⑤
  "2cfe943ce9a12ec8": [983733, 32],
  // ⑤
  "520e685af87659bd": [983734, 3],
  // ⑥
  "142011df67c9b44f": [983734, 12],
  // ⑥
  "1412a79bd9ed7fdb": [983734, 16],
  // ⑥
  "ed6ad4f3954e8ceb": [983734, 32],
  // ⑥
  "0ef28db85f8cec3c": [983735, 3],
  // ⑦
  "67f0a679b7f2d027": [983735, 12],
  // ⑦
  "64760d2273d92363": [983735, 16],
  // ⑦
  "f35d358a18f7686a": [983735, 32],
  // ⑦
  "51a2cf4d6a635cb7": [983736, 3],
  // ⑧
  "a29075d7a2fb6d84": [983736, 12],
  // ⑧
  "eb19943ef67624e2": [983736, 16],
  // ⑧
  "97311736edcf72f5": [983736, 32],
  // ⑧
  "641fdd5b007be3ed": [983737, 3],
  // ⑨
  "3302bd6c6a89f170": [983737, 12],
  // ⑨
  "c70d5cf181c87ff3": [983737, 16],
  // ⑨
  "cfc718a620755cc7": [983737, 32],
  // ⑨
  "ace6bb494fed2822": [983738, 3],
  // ①
  "5e95e7c19a0a3252": [983738, 12],
  // ①
  "366c206a1a5eb7b3": [983738, 16],
  // ①
  "d774e0d5bf84b4eb": [983738, 32],
  // ①
  "3dd6397d43caff8a": [983739, 3],
  // ②
  "071ca79d1928ca6a": [983739, 12],
  // ②
  "f87edf8771950efc": [983739, 16],
  // ②
  "605e83b5db1c25e5": [983739, 32],
  // ②
  "d1b6e256036e3c3b": [983740, 3],
  // ③
  "d3b776f144feaeab": [983740, 12],
  // ③
  "2df1cac0085b70ea": [983740, 16],
  // ③
  "75a76c9c0c4f1c4b": [983740, 32],
  // ③
  "6ff861ec8f16dbfd": [983741, 3],
  // ④
  "0a8f9fca0df85993": [983741, 12],
  // ④
  "c499cc2964bd0779": [983741, 16],
  // ④
  "e205b0387cab87cf": [983741, 32],
  // ④
  "0363c022091ead97": [983742, 3],
  // ⑤
  "f273353f24dc13b3": [983742, 12],
  // ⑤
  "d654e7a8fe433226": [983742, 16],
  // ⑤
  "9e7de3de310828d5": [983742, 32],
  // ⑤
  "cfa634873e746a80": [983743, 3],
  // ⑥
  "95548e9f1f188c06": [983743, 12],
  // ⑥
  "137c82933241676c": [983743, 16],
  // ⑥
  "0c65ceb7ea70c76e": [983743, 32],
  // ⑥
  "a628f9637b3e16c6": [983744, 3],
  // ⑦
  "f7da31a2bd1a4fcb": [983744, 12],
  // ⑦
  "04eb03456ade3835": [983744, 16],
  // ⑦
  "3e2f588ec93a8c1a": [983744, 32],
  // ⑦
  "08dbe26d5e2215e3": [983745, 3],
  // ⑧
  "fb2fb5d7159da4e1": [983745, 12],
  // ⑧
  "fc5b77fcf4ba7625": [983745, 16],
  // ⑧
  "3a43e9161faff052": [983745, 32],
  // ⑧
  "9d96ee04f1fee34a": [983746, 3],
  // ⑨
  "620c1fe6557dc2e1": [983746, 12],
  // ⑨
  "ca04c951be8e90a0": [983746, 16],
  // ⑨
  "1a8d0f130913b394": [983746, 32],
  // ⑨
  "08f95e2d8f93e79c": [983747, 16],
  // 0
  "7753a030002921f3": [983747, 32],
  // 0
  "4afc19da05acec69": [983748, 32],
  // 1
  "57a8e8356417989d": [983749, 32],
  // 2
  "baf0a674c0ead6e8": [983750, 32],
  // 3
  "b5d1475bbd0f3664": [983751, 16],
  // 4
  "f11aec151661b94c": [983751, 32],
  // 4
  "85966b97f6841cea": [983752, 32],
  // 5
  "a8bea1990c0d2da7": [983753, 32],
  // 6
  "6cf70b1be4cb338a": [983754, 32],
  // 7
  "25a2a23bf0916876": [983755, 32],
  // 8
  "08c28287d2e5ca4a": [983756, 32],
  // 9
  "bb7a2a3ab48d5bfd": [983791, 3],
  // ·
  "0def640ab8b3d0dd": [983791, 12],
  // ·
  "92cde1460f8b9741": [983791, 16],
  // ·
  "bf4a39ce21068bca": [983791, 32],
  // ·
  "88bc8d90af006b6e": [983836, 15],
  // ■
  "aa4c7212192186fa": [983836, 48],
  // ■
  "4d42e9990c15cced": [983975, 15],
  // ⊟
  "6857a6fa443ea10a": [983975, 48],
  // ⊟
  "f1aba8be3af5e204": [983976, 15],
  // ⊞
  "941878859ff9044f": [983976, 48],
  // ⊞
  "0f4a7a4e4706126d": [985094, 15],
  // ┌
  "75c326411cb5667d": [985094, 48],
  // ┌
  "dda10d803b819e44": [985095, 15],
  // ┬
  "5c3d963f00d6c0eb": [985095, 48],
  // ┬
  "a8ff5c3ff51cfd3d": [985096, 15],
  // ┐
  "8500249727d63a45": [985096, 48],
  // ┐
  "8c4b57517c58ee56": [985100, 15],
  // └
  "a42ba1e406489654": [985100, 48],
  // └
  "442960c8dfd5e763": [985102, 15],
  // ┘
  "f1d0f30f61e84248": [985102, 48],
  // ┘
  "65d24bb2fe5dcf5a": [985104, 15],
  // │
  "5644629ab371a597": [985104, 48]
  // │
};
function knownFontPua(name, outline, width) {
  const face = FACES[name?.replace(/^[A-Z]{6}\+/, "") ?? ""];
  if (!face) return null;
  const hit = KNOWN[createHash("sha256").update(JSON.stringify([outline.upm, width, outline.contours])).digest("hex").slice(0, 16)];
  return hit && hit[1] & face ? hit[0] : null;
}

// src/pdf/symbol-glyphs.ts
var NO_UNICODE = "\uF000";
var u16 = (b, o) => b[o] << 8 | b[o + 1];
var i16 = (b, o) => {
  const v = u16(b, o);
  return v & 32768 ? v - 65536 : v;
};
var u32 = (b, o) => (b[o] << 24 >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
function tableDir(b) {
  const out = /* @__PURE__ */ new Map();
  if (b.length < 12) return out;
  const n = u16(b, 4);
  for (let i = 0; i < n && 12 + 16 * i + 16 <= b.length; i++) {
    const r = 12 + 16 * i;
    out.set(String.fromCharCode(b[r], b[r + 1], b[r + 2], b[r + 3]), u32(b, r + 8));
  }
  return out;
}
function glyphId(b, cmap, code) {
  const n = u16(b, cmap + 2);
  for (let i = 0; i < n; i++) {
    const off = cmap + u32(b, cmap + 4 + 8 * i + 4), fmt = u16(b, off);
    if (fmt === 4) {
      const segX2 = u16(b, off + 6), ends = off + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = u16(b, ends + 2 * s), start = u16(b, starts + 2 * s);
        if (code < start || code > end) continue;
        const delta = i16(b, deltas + 2 * s), ro = u16(b, ranges + 2 * s);
        if (!ro) return code + delta & 65535;
        const g = u16(b, ranges + 2 * s + ro + 2 * (code - start));
        return g ? g + delta & 65535 : -1;
      }
    } else if (fmt === 12) {
      const groups = u32(b, off + 12);
      for (let g = 0; g < groups; g++) {
        const r = off + 16 + 12 * g, sc = u32(b, r), ec = u32(b, r + 4);
        if (code >= sc && code <= ec) return u32(b, r + 8) + code - sc;
      }
    }
  }
  return -1;
}
function readOutline(b, code) {
  const t = tableDir(b);
  const cmap = t.get("cmap"), head = t.get("head"), loca = t.get("loca"), glyf = t.get("glyf");
  if (cmap === void 0 || head === void 0 || loca === void 0 || glyf === void 0) return null;
  const gid = glyphId(b, cmap, code);
  if (gid < 0) return null;
  const longLoca = i16(b, head + 50) === 1;
  const a = longLoca ? u32(b, loca + 4 * gid) : 2 * u16(b, loca + 2 * gid);
  const z = longLoca ? u32(b, loca + 4 * gid + 4) : 2 * u16(b, loca + 2 * gid + 2);
  if (z <= a) return null;
  const g = glyf + a, nc = i16(b, g);
  if (nc <= 0 || nc > 8) return null;
  const ends = [];
  for (let i = 0; i < nc; i++) ends.push(u16(b, g + 10 + 2 * i));
  const np = ends[nc - 1] + 1;
  if (np > 400) return null;
  let o = g + 10 + 2 * nc;
  o += 2 + u16(b, o);
  const flags = [];
  while (flags.length < np) {
    const f = b[o++];
    flags.push(f);
    if (f & 8) for (let r = b[o++]; r > 0; r--) flags.push(f);
  }
  const xs = [], ys = [];
  let x = 0, y = 0;
  for (const f of flags) {
    if (f & 2) {
      const d = b[o++];
      x += f & 16 ? d : -d;
    } else if (!(f & 16)) {
      x += i16(b, o);
      o += 2;
    }
    xs.push(x);
  }
  for (const f of flags) {
    if (f & 4) {
      const d = b[o++];
      y += f & 32 ? d : -d;
    } else if (!(f & 32)) {
      y += i16(b, o);
      o += 2;
    }
    ys.push(y);
  }
  const contours = [];
  let s = 0;
  for (const e of ends) {
    contours.push(xs.slice(s, e + 1).map((px, k) => [px, ys[s + k], !!(flags[s + k] & 1)]));
    s = e + 1;
  }
  return { contours, upm: u16(b, head + 18) || 1e3 };
}
var boxOf = (pts) => {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x1) x1 = x;
    if (x > x2) x2 = x;
    if (y < y1) y1 = y;
    if (y > y2) y2 = y;
  }
  return { x1, y1, x2, y2 };
};
var corners = (pts) => {
  const out = [];
  for (const p of pts) if (p[2] && !out.some((q) => Math.abs(q[0] - p[0]) < 2 && Math.abs(q[1] - p[1]) < 2)) out.push(p);
  return out;
};
var inside = (a, b) => a.x1 >= b.x1 && a.x2 <= b.x2 && a.y1 >= b.y1 && a.y2 <= b.y2;
function classifyOutline({ contours, upm }) {
  const boxes = contours.map(boxOf);
  const all = boxOf(contours.flat());
  const w = (all.x2 - all.x1) / upm, h = (all.y2 - all.y1) / upm;
  if (w <= 0 || h <= 0) return null;
  if (contours.length === 1) {
    const c = corners(contours[0]);
    if (c.length === 3 && contours[0].every((p) => p[2])) {
      const left = c.filter((p) => Math.abs(p[0] - all.x1) <= 0.02 * upm), right = c.filter((p) => Math.abs(p[0] - all.x2) <= 0.02 * upm);
      const midY = (all.y1 + all.y2) / 2, apexMid = (p) => Math.abs(p[1] - midY) <= 0.15 * (all.y2 - all.y1);
      if (left.length === 2 && right.length === 1 && apexMid(right[0])) return Math.max(w, h) < 0.35 ? "\u25B8" : w > h ? "\u25BA" : "\u25B6";
      return null;
    }
    if (c.length === 7 && contours[0].every((p) => p[2]) && Math.max(w, h) >= 0.6) {
      const tip = (pick, edge) => c.filter((p) => Math.abs(pick(p) - edge) <= 0.02 * upm).length === 1;
      if (h > w && tip((p) => p[1], all.y1)) return "\u2193";
      if (w > h && tip((p) => p[0], all.x2)) return "\u27A1";
    }
    return null;
  }
  if (contours.length === 2) {
    const [a, b] = boxes;
    const outer = inside(b, a) ? 0 : inside(a, b) ? 1 : -1;
    if (outer < 0) return null;
    const ob = boxes[outer], ib = boxes[1 - outer];
    const ow = ob.x2 - ob.x1, oh = ob.y2 - ob.y1;
    if (Math.min(w, h) >= 0.75 && Math.abs(ow - oh) <= 0.08 * upm && Math.abs(ib.x2 - ib.x1 - (ib.y2 - ib.y1)) <= 0.08 * upm) return "\u25A1";
    const oc = corners(contours[outer]);
    if (oc.length === 6 && corners(contours[1 - outer]).length === 6 && w <= 0.4 && h >= 0.35) {
      const has = (x, y) => oc.some((p) => Math.abs(p[0] - x) <= 0.02 * upm && Math.abs(p[1] - y) <= 0.02 * upm);
      const topLeft = has(ob.x1, ob.y2), bottomRight = has(ob.x2, ob.y1), topRight = has(ob.x2, ob.y2), bottomLeft = has(ob.x1, ob.y1);
      if (topLeft && !bottomRight && topRight && bottomLeft) return "\u300A";
      if (bottomRight && !topLeft && topRight && bottomLeft) return "\u300B";
    }
  }
  return null;
}
function restoreUnmappedGlyphs(items, fnArray, argsArray, fontObj) {
  if (!items.some((it) => typeof it.str === "string" && it.str.includes(NO_UNICODE))) return;
  const queues = /* @__PURE__ */ new Map();
  const cache = /* @__PURE__ */ new Map();
  const saved = [];
  let font = "";
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i], args = argsArray[i];
    if (fn === OPS.setFont) font = String(args[0]);
    else if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) saved.push(font);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) font = saved.pop() ?? font;
    else if (fn === OPS.showText) {
      for (const g of args[0]) {
        const glyph = g;
        if (!glyph || glyph.unicode !== NO_UNICODE || typeof glyph.fontChar !== "string") continue;
        const key = font + "\0" + glyph.fontChar + "\0" + typeof glyph.width + ":" + String(glyph.width);
        if (!cache.has(key)) {
          let sym = null;
          try {
            const source = fontObj(font), data = source?.data;
            const code = glyph.fontChar.codePointAt(0);
            const outline = data && code !== void 0 ? readOutline(data, code) : null;
            const pua = outline ? knownFontPua(source?.name, outline, glyph.width) : null;
            if (outline) sym = pua !== null ? String.fromCodePoint(pua) : classifyOutline(outline);
          } catch {
          }
          cache.set(key, sym);
        }
        let q = queues.get(font);
        if (!q) queues.set(font, q = []);
        q.push(cache.get(key) ?? NO_UNICODE);
      }
    }
  }
  for (const q of queues.values()) for (let k = 0; k < q.length; k++) {
    const pair = k + 1 < q.length ? pairedNumber(q[k], q[k + 1]) : void 0;
    if (pair !== void 0) {
      q[k] = pair;
      q[k + 1] = "";
      k++;
    } else q[k] = mapPuaText(q[k]);
  }
  const byFont = /* @__PURE__ */ new Map();
  for (const it of items) {
    if (typeof it.str !== "string" || !it.str.includes(NO_UNICODE)) continue;
    const f = it.fontName ?? "";
    let list = byFont.get(f);
    if (!list) byFont.set(f, list = []);
    list.push(it);
  }
  for (const [f, list] of byFont) {
    const q = queues.get(f);
    const want = list.reduce((n, it) => n + (it.str.match(//g)?.length ?? 0), 0);
    if (!q || q.length !== want) continue;
    let k = 0;
    for (const it of list) it.str = it.str.replace(//g, () => q[k++]);
  }
}
function spaceMappedDots(fnArray, argsArray, fontObj) {
  const out = [];
  const cache = /* @__PURE__ */ new Map();
  let ctm = [1, 0, 0, 1, 0, 0], tm = null, font = "", size = 0;
  const stack = [];
  const mul = (m, t) => [
    m[0] * t[0] + m[2] * t[1],
    m[1] * t[0] + m[3] * t[1],
    m[0] * t[2] + m[2] * t[3],
    m[1] * t[2] + m[3] * t[3],
    m[0] * t[4] + m[2] * t[5] + m[4],
    m[1] * t[4] + m[3] * t[5] + m[5]
  ];
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i], args = argsArray[i];
    if (fn === OPS.save) stack.push({ ctm: ctm.slice(), font, size });
    else if (fn === OPS.restore) {
      const s = stack.pop();
      if (s) ({ ctm, font, size } = s);
    } else if (fn === OPS.transform) ctm = mul(ctm, args);
    else if (fn === OPS.setFont) {
      font = String(args[0]);
      size = Number(args[1]) || 0;
    } else if (fn === OPS.setTextMatrix) tm = args.slice(0, 6);
    else if (fn === OPS.beginText) tm = [1, 0, 0, 1, 0, 0];
    else if (fn === OPS.showText) {
      const g = args[0][0] ?? null;
      const at = tm;
      tm = null;
      if (!at || !g || g.unicode !== " " && g.unicode !== "\xA0" || typeof g.fontChar !== "string") continue;
      const code = g.fontChar.codePointAt(0) ?? 0;
      if (code < 57344 || code > 63743) continue;
      const key = font + "\0" + code;
      if (!cache.has(key)) {
        let dot = false;
        try {
          const data = fontObj(font)?.data;
          const ol = data ? readOutline(data, code) : null;
          if (ol && ol.contours.length === 1 && ol.contours[0].length === 4 && ol.contours[0].every((p) => p[2])) {
            const b = boxOf(ol.contours[0]), u = ol.upm;
            const w = (b.x2 - b.x1) / u, h = (b.y2 - b.y1) / u, mid = (b.y1 + b.y2) / 2 / u;
            dot = w <= 0.25 && h <= 0.25 && Math.abs(w - h) <= 0.05 && mid >= 0.2 && mid <= 0.5;
          }
        } catch {
        }
        cache.set(key, dot);
      }
      if (!cache.get(key)) continue;
      const m = mul(ctm, at);
      const fs = size * Math.hypot(m[2], m[3]);
      out.push({ str: "\xB7", transform: [fs, 0, 0, fs, m[4], m[5]], width: (Number(g.width) || 0) / 1e3 * fs, height: fs });
    }
  }
  return out;
}

// src/pdf/glyph-names.ts
var NAMED = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  period: ".",
  comma: ",",
  colon: ":",
  semicolon: ";",
  hyphen: "-",
  endash: "\u2013",
  emdash: "\u2014",
  space: " ",
  parenleft: "(",
  parenright: ")",
  bracketleft: "[",
  bracketright: "]",
  slash: "/",
  ampersand: "&",
  quoteleft: "\u2018",
  quoteright: "\u2019",
  quotedblleft: "\u201C",
  quotedblright: "\u201D",
  quotesingle: "'",
  quotedbl: '"',
  bullet: "\u2022",
  openbullet: "\u25E6",
  whitebullet: "\u25E6",
  question: "?",
  exclam: "!",
  percent: "%",
  dollar: "$",
  numbersign: "#",
  asterisk: "*",
  plus: "+",
  equal: "="
};
function glyphNameText(name) {
  const dot = name.indexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const smallCaps = dot > 0 && /^(?:sc|smcp|c2sc)$/.test(name.slice(dot + 1));
  let out = "";
  for (const part of base.split("_")) {
    const uni = /^uni([0-9A-F]{4})$/.exec(part) ?? /^u([0-9A-F]{4,6})$/.exec(part);
    const code = uni ? parseInt(uni[1], 16) : void 0;
    if (code !== void 0 && (code > 1114111 || code >= 55296 && code <= 57343)) return void 0;
    const ch = /^[A-Za-z]$/.test(part) ? part : NAMED[part] ?? (code !== void 0 ? String.fromCodePoint(code) : void 0);
    if (ch === void 0) return void 0;
    out += ch;
  }
  return smallCaps ? out.toUpperCase() : out;
}
function remapControlGlyphs(items, differencesOf) {
  let changed = 0;
  for (const it of items) {
    if (!it.fontName || !/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/.test(it.text)) continue;
    const diffs = differencesOf(it.fontName);
    if (!diffs) continue;
    let out = "";
    for (const ch of it.text) {
      const code = ch.charCodeAt(0);
      const name = code < 32 && code !== 9 && code !== 10 && code !== 13 ? diffs[code] : void 0;
      out += (name && glyphNameText(name)) ?? ch;
    }
    if (out !== it.text) {
      it.text = out;
      changed++;
    }
  }
  return changed;
}
var isSmallCapName = (name) => /^[^.]+\.(?:sc|smcp|c2sc)$/.test(name);
var isRestorableCode = (code) => code < 32 || code >= 128 && code <= 159;
var TEX_CM_SYMBOL_NAMES = {
  thorn: "+",
  onequarter: "=",
  eth: "(",
  Thorn: ")",
  onehalf: "[",
  C138: "]",
  C0: "\u2212",
  C1: "\xB7",
  C2: "\xD7",
  C6: "\xB1",
  C24: "\u223C"
};
var TEX_CM_ITALIC_CODES = { 58: ".", 61: "/" };
var texCmGlyph = (face, code, name) => !face ? void 0 : /TeXCMMathsSymbols/.test(face) ? name ? TEX_CM_SYMBOL_NAMES[name] : void 0 : /TeXCMMathsItalic/.test(face) ? TEX_CM_ITALIC_CODES[code] : void 0;
function restoreNamedGlyphs(items, fnArray, argsArray, differencesOf, faceOf = () => void 0) {
  const targets = /* @__PURE__ */ new Map();
  for (const it of items) {
    if (!it.fontName || targets.has(it.fontName)) continue;
    const diffs = differencesOf(it.fontName);
    if (/TeXCMMaths(?:Symbols|Italic)/.test(faceOf(it.fontName) ?? "")) {
      targets.set(it.fontName, diffs ?? []);
      continue;
    }
    let hit = false;
    if (diffs) for (let c = 0; c < diffs.length && !hit; c++) {
      const name = diffs[c];
      hit = !!name && (isSmallCapName(name) || isRestorableCode(c) && glyphNameText(name) !== void 0);
    }
    targets.set(it.fontName, hit ? diffs : null);
  }
  if (![...targets.values()].some(Boolean)) return 0;
  const streams = /* @__PURE__ */ new Map();
  const saved = [];
  let font = "";
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i];
    if (fn === OPS.setFont) font = String(args[0]);
    else if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) saved.push(font);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) font = saved.pop() ?? font;
    else if (fn === OPS.showText && targets.get(font)) {
      let list = streams.get(font);
      if (!list) streams.set(font, list = []);
      for (const g of args[0]) if (g && typeof g === "object") list.push(g);
    }
  }
  const failed = /* @__PURE__ */ new Set();
  const outs = /* @__PURE__ */ new Map();
  const cursor = /* @__PURE__ */ new Map();
  for (const it of items) {
    const fontName = it.fontName ?? "";
    const diffs = targets.get(fontName);
    if (!diffs || failed.has(fontName) || typeof it.str !== "string") continue;
    const glyphs = streams.get(fontName) ?? [];
    const done = outs.get(fontName) ?? [];
    outs.set(fontName, done);
    const s = it.str;
    let gi = cursor.get(fontName) ?? 0, k = 0, out = "";
    while (k < s.length) {
      const g = glyphs[gi];
      if (!g) {
        if (/^\s*$/.test(s.slice(k))) {
          out += s.slice(k);
          break;
        }
        failed.add(fontName);
        break;
      }
      const code = g.originalCharCode ?? -1;
      const name = diffs[code];
      const raw = g.unicode ?? "";
      const exp = new RegExp("^\\p{Cf}$", "u").test(raw) ? "" : normalizeUnicode(raw);
      const tex = texCmGlyph(faceOf(fontName), code, name);
      if (tex !== void 0 && (exp === "" || s.startsWith(exp, k))) {
        out += tex;
        k += exp.length;
        gi++;
        continue;
      }
      const named = name && isRestorableCode(code) && (exp === "" || /^[\s\u0000-\u001f\u0080-\u009f\ufffd]$/.test(exp)) ? glyphNameText(name) : void 0;
      if (/^\s/.test(exp)) {
        if (s[k] === " ") {
          out += named ?? " ";
          k++;
        } else if (named) {
          const prev = k === 0 ? [...done].reverse().find((d) => d.out !== "") : void 0;
          if (prev) prev.out += named;
          else out += named;
        }
        gi++;
        continue;
      }
      if (exp === "") {
        out += named ?? "";
        gi++;
        continue;
      }
      if (s.startsWith(exp, k)) {
        out += named ?? (name && isSmallCapName(name) ? exp.toUpperCase() : exp);
        k += exp.length;
        gi++;
        continue;
      }
      if (s[k] === " ") {
        out += " ";
        k++;
        continue;
      }
      let j = gi + 1;
      while (j < glyphs.length && j <= gi + 8 && !s.startsWith(normalizeUnicode(glyphs[j].unicode ?? "") || "\0", k)) j++;
      if (j < glyphs.length && j <= gi + 8) {
        gi = j;
        continue;
      }
      failed.add(fontName);
      break;
    }
    cursor.set(fontName, gi);
    done.push({ item: it, out });
  }
  let changed = 0;
  for (const [fontName, done] of outs) {
    if (failed.has(fontName)) continue;
    for (const { item, out } of done) if (out !== item.str) {
      item.str = out;
      changed++;
    }
  }
  return changed;
}
function restoreUnmappedCidSpaces(items, fnArray, argsArray, fontOf) {
  const maps = /* @__PURE__ */ new Map();
  const mapOf = (font2) => {
    if (!maps.has(font2)) {
      const f = fontOf(font2);
      const m = f?.composite ? f.toUnicode?._map : void 0;
      maps.set(font2, m && m.length > 0 ? m : null);
    }
    return maps.get(font2);
  };
  const spaceWidth = /* @__PURE__ */ new Map();
  const unmapped = /* @__PURE__ */ new Map();
  const saved = [];
  let font = "";
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i];
    if (fn === OPS.setFont) font = String(args[0]);
    else if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) saved.push(font);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) font = saved.pop() ?? font;
    else if (fn === OPS.showText) {
      const map = mapOf(font);
      if (!map) continue;
      for (const raw of args[0]) {
        if (!raw || typeof raw !== "object") continue;
        const g = raw;
        const code = g.originalCharCode;
        if (code === void 0 || typeof g.width !== "number") continue;
        if (map[code] === " ") spaceWidth.set(font, Math.max(spaceWidth.get(font) ?? 0, g.width));
        else if (map[code] === void 0 && g.unicode === String.fromCharCode(code)) {
          let codes = unmapped.get(font);
          if (!codes) unmapped.set(font, codes = /* @__PURE__ */ new Map());
          const seen = codes.get(code);
          if (seen) seen.glyphs.push(g);
          else codes.set(code, { width: g.width, glyphs: [g] });
        }
      }
    }
  }
  const spaceChars = /* @__PURE__ */ new Map();
  for (const [fontName, codes] of unmapped) {
    const sw = spaceWidth.get(fontName);
    if (!sw) continue;
    const mapped = new Set(Array.from(mapOf(fontName) ?? [], (v) => v));
    const chars2 = /* @__PURE__ */ new Set();
    for (const [code, { width, glyphs }] of codes) {
      const ch = String.fromCharCode(code);
      if (width > sw * 1.5 || mapped.has(ch)) continue;
      chars2.add(ch);
      for (const g of glyphs) g.unicode = " ";
    }
    if (chars2.size) spaceChars.set(fontName, chars2);
  }
  if (!spaceChars.size) return 0;
  let changed = 0;
  for (const it of items) {
    const chars2 = it.fontName ? spaceChars.get(it.fontName) : void 0;
    if (!chars2 || typeof it.str !== "string") continue;
    let out = "";
    for (const ch of it.str) out += chars2.has(ch) ? " " : ch;
    if (out !== it.str) {
      it.str = out;
      changed++;
    }
  }
  return changed;
}

export {
  loadQrReader,
  QR_UNAVAILABLE,
  readImageQrCodes,
  wmfBitmap,
  isBlankRgba,
  dropBlankImages,
  blocksToPages,
  HayroOpenError,
  openHayro,
  pdfInfo,
  pdfLinkAnnotations,
  EV,
  eventLength,
  hayroTextPage,
  hayroFontInfo,
  hayroOps,
  hayroFontData,
  restoreUnmappedGlyphs,
  spaceMappedDots,
  remapControlGlyphs,
  restoreNamedGlyphs,
  restoreUnmappedCidSpaces
};
