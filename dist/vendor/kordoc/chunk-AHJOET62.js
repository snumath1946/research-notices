import {
  inlineImagesIntoMarkdown
} from "./chunk-T3CW5OXA.js";
import {
  hwpEquationToLatex
} from "./chunk-CG6DUPWU.js";
import {
  FLAG_COMPRESSED,
  FLAG_DISTRIBUTION,
  FLAG_DRM,
  FLAG_ENCRYPTED,
  LITERAL_DOLLAR_MARK,
  LITERAL_LT_MARK,
  TAG_CHAR_SHAPE,
  TAG_CTRL_HEADER,
  TAG_EQEDIT,
  TAG_FOOTNOTE_SHAPE,
  TAG_LIST_HEADER,
  TAG_MEMO_LIST,
  TAG_PARA_HEADER,
  TAG_PARA_LINE_SEG,
  TAG_PARA_TEXT,
  TAG_SHAPE_COMPONENT,
  TAG_SHAPE_COMPONENT_CONTAINER,
  TAG_SHAPE_COMPONENT_PICTURE,
  TAG_TABLE,
  appendParaText,
  createParaTextState,
  decompressStream,
  extractEquationText,
  extractText,
  fileTimeText,
  parseDocInfo,
  parseFileHeader,
  readRecords,
  resolveLiteralLt
} from "./chunk-RCFCHOMY.js";
import {
  TOC_ENTRY_BLOCKS,
  takeTocLeaders
} from "./chunk-63UKHBUV.js";
import {
  parsePageRange
} from "./chunk-W5CMIZUB.js";
import {
  parseLenientCfb
} from "./chunk-O5YMQ22P.js";
import {
  CELL_EDGES,
  HEADING_RATIO_H1,
  HEADING_RATIO_H2,
  HEADING_RATIO_H3,
  tidyScriptTags,
  unframeLayoutTables
} from "./chunk-EWUBFEPZ.js";
import {
  MAX_COLS,
  MAX_ROWS,
  blocksToMarkdown,
  buildTable,
  captionedText,
  convertTableToText,
  dedupeRunningHeaders,
  escapeGfm,
  flattenLayoutTables,
  markNonLayoutTable,
  sanitizeText
} from "./chunk-ZMLZVD3J.js";
import {
  circledHangul,
  circledNumber,
  composeText,
  hangulOrdinal,
  romanNumeral
} from "./chunk-RJCXOE4N.js";
import {
  KordocError,
  sanitizeHref
} from "./chunk-CEYITKNO.js";

// src/memo-notes.ts
var squash = (s) => sanitizeText(s).replace(/\s+/g, "");
function blockText(b) {
  if (b.type !== "table" || !b.table) return b.text ?? "";
  return b.table.cells.flat().map((c) => c?.text ?? "").join("\n");
}
function locateMemoBlocks(blocks, memos) {
  const keys = blocks.map((b) => squash(blockText(b)));
  let from = 0;
  return memos.map((m) => {
    const k = squash(m.paragraph);
    let i = k ? keys.findIndex((t, j) => j >= from && t.includes(k)) : -1;
    if (k && i < 0) i = keys.findIndex((t) => t.includes(k));
    if (i >= 0) from = i;
    const out = { text: m.text, anchor: m.anchor, paragraph: m.paragraph, offset: m.offset };
    if (i >= 0) out.blockIndex = i;
    if (m.author !== void 0) out.author = m.author;
    if (m.createdAt !== void 0) out.createdAt = m.createdAt;
    if (m.number !== void 0) out.number = m.number;
    return out;
  });
}
function memosMarkdown(memos) {
  const one = (s) => escapeGfm(sanitizeText(s.replace(/\s*\n\s*/g, " / ")));
  const lines = memos.map((m, i) => {
    const when = m.createdAt?.replace("T", " ").replace(/(:\d\d)?Z?$/, "");
    const who = [m.author, when].filter(Boolean).join(", ");
    return `${i + 1}. ${who ? `(${one(who)}) ` : ""}\u300C${one(m.anchor)}\u300D \u2014 ${one(m.text)}`;
  });
  return `

---

**\uBA54\uBAA8**

${lines.join("\n")}
`;
}

// src/hwp5/images.ts
function detectImageMime(data) {
  if (data.length < 4) return null;
  if (data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71) return "image/png";
  if (data[0] === 255 && data[1] === 216 && data[2] === 255) return "image/jpeg";
  if (data[0] === 71 && data[1] === 73 && data[2] === 70) return "image/gif";
  if (data[0] === 66 && data[1] === 77) return "image/bmp";
  if (data[0] === 215 && data[1] === 205 && data[2] === 198 && data[3] === 154) return "image/wmf";
  if ((data[0] === 1 || data[0] === 2) && data[1] === 0 && data[2] === 9 && data[3] === 0) return "image/wmf";
  if (data[0] === 1 && data[1] === 0 && data[2] === 0 && data[3] === 0) return "image/emf";
  if (data[0] === 73 && data[1] === 73 && data[2] === 42 && data[3] === 0 || data[0] === 77 && data[1] === 77 && data[2] === 0 && data[3] === 42) return "image/tiff";
  return null;
}
function mimeExt(mime) {
  if (mime.includes("jpeg")) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("bmp")) return "bmp";
  if (mime.includes("tiff")) return "tif";
  if (mime.includes("wmf")) return "wmf";
  if (mime.includes("emf")) return "emf";
  return "bin";
}
function normalizeBinPayload(data) {
  if (detectImageMime(data)) return data;
  try {
    const inflated = decompressStream(data);
    if (inflated.length > 0) return inflated;
  } catch {
  }
  return data;
}
var BIN_ENTRY_RE = /(?:^|\/)BIN([0-9A-Fa-f]{4,8})(?:\.[^./\\]*)?$/;
var MAX_BLOCK_DEPTH = 200;
function collectImageBlocks(blocks, out, depth = 0) {
  if (depth > MAX_BLOCK_DEPTH) return;
  for (const b of blocks) {
    if (b.type === "image") out.push(b);
    if (b.table) {
      for (const row of b.table.cells) {
        for (const cell of row) {
          if (cell.blocks) collectImageBlocks(cell.blocks, out, depth + 1);
        }
      }
    }
    if (b.children) collectImageBlocks(b.children, out, depth + 1);
  }
}
var IMAGE_SENTINEL_RE = /!\[image\]\(hwp5bin:(\d+)\)/g;
function resolveImageSentinels(blocks, renamed, depth = 0) {
  if (depth > MAX_BLOCK_DEPTH) return;
  const fix = (s) => s.includes("hwp5bin:") ? s.replace(IMAGE_SENTINEL_RE, (_m, idStr) => {
    const filename = renamed.get(Number(idStr));
    return filename ? `![image](${filename})` : "[\uC774\uBBF8\uC9C0]";
  }) : s;
  for (const b of blocks) {
    if (b.text) b.text = fix(b.text);
    if (b.footnoteText) b.footnoteText = fix(b.footnoteText);
    if (b.table) {
      if (b.table.caption) b.table.caption = fix(b.table.caption);
      for (const row of b.table.cells) {
        for (const cell of row) {
          cell.text = fix(cell.text);
          if (cell.blocks) resolveImageSentinels(cell.blocks, renamed, depth + 1);
        }
      }
    }
    if (b.children) resolveImageSentinels(b.children, renamed, depth + 1);
    if (b.footnoteBlocks) resolveImageSentinels(b.footnoteBlocks, renamed, depth + 1);
  }
}
function resolveImageBlocks(binDataMap, blocks, warnings, sweepUnreferenced) {
  const imageBlocks = [];
  collectImageBlocks(blocks, imageBlocks);
  const images = [];
  const renamed = /* @__PURE__ */ new Map();
  const resolved = /* @__PURE__ */ new Map();
  let imageIndex = 0;
  for (const block of imageBlocks) {
    if (!block.text) continue;
    const storageId = parseInt(block.text, 10);
    if (isNaN(storageId)) continue;
    let img = resolved.get(storageId);
    if (img === void 0) {
      const bin = binDataMap.get(storageId);
      if (!bin) {
        warnings.push({ page: block.pageNumber, message: `BinData ${storageId} \uC5C6\uC74C`, code: "SKIPPED_IMAGE" });
        resolved.set(storageId, null);
      } else {
        const mime = detectImageMime(bin.data);
        if (!mime) {
          warnings.push({ page: block.pageNumber, message: `BinData ${storageId}: \uC54C \uC218 \uC5C6\uB294 \uC774\uBBF8\uC9C0 \uD615\uC2DD`, code: "SKIPPED_IMAGE" });
          resolved.set(storageId, null);
        } else {
          imageIndex++;
          const ext = mimeExt(mime);
          img = { filename: `image_${String(imageIndex).padStart(3, "0")}.${ext}`, data: new Uint8Array(bin.data), mime };
          resolved.set(storageId, img);
          images.push({ filename: img.filename, data: img.data, mimeType: img.mime, source: bin.name });
          renamed.set(storageId, img.filename);
        }
      }
      img = resolved.get(storageId);
    }
    if (!img) {
      const bin = binDataMap.get(storageId);
      block.type = "paragraph";
      block.text = bin ? `[\uC774\uBBF8\uC9C0: ${bin.name}]` : `[\uC774\uBBF8\uC9C0: BinData ${storageId}]`;
      continue;
    }
    block.text = img.filename;
    block.imageData = { data: img.data, mimeType: img.mime, filename: binDataMap.get(storageId).name };
  }
  if (sweepUnreferenced) {
    for (const [storageId, bin] of [...binDataMap.entries()].sort((a, b) => a[0] - b[0])) {
      if (resolved.has(storageId)) continue;
      const mime = detectImageMime(bin.data);
      if (!mime) continue;
      imageIndex++;
      const ext = mimeExt(mime);
      const filename = `image_${String(imageIndex).padStart(3, "0")}.${ext}`;
      const data = new Uint8Array(bin.data);
      images.push({ filename, data, mimeType: mime, source: bin.name });
      blocks.push({ type: "image", text: filename, imageData: { data, mimeType: mime, filename: bin.name } });
      renamed.set(storageId, filename);
    }
  }
  resolveImageSentinels(blocks, renamed);
  return images;
}
function collectHwp5BinData(fileIndex, readStream) {
  const binDataMap = /* @__PURE__ */ new Map();
  if (fileIndex) {
    for (const entry of fileIndex) {
      if (!entry?.name || !entry.content) continue;
      const match = entry.name.match(BIN_ENTRY_RE);
      if (!match) continue;
      const idx = parseInt(match[1], 16);
      const raw = readStream ? readStream(`/BinData/${entry.name}`) : Buffer.from(entry.content);
      if (!raw) continue;
      const data = normalizeBinPayload(raw);
      binDataMap.set(idx, { data, name: entry.name });
    }
  }
  return binDataMap;
}
function collectHwp5BinDataLenient(lcfb, readStream = lcfb.findStream) {
  const binDataMap = /* @__PURE__ */ new Map();
  const binRe = /^BIN([0-9A-Fa-f]{4,8})(?:\.|$)/;
  for (const e of lcfb.entries()) {
    const match = e.name.match(binRe);
    if (!match) continue;
    const idx = parseInt(match[1], 16);
    const raw = readStream(`/BinData/${e.name}`) ?? readStream(e.name);
    if (!raw) continue;
    binDataMap.set(idx, { data: normalizeBinPayload(raw), name: e.name });
  }
  return binDataMap;
}
function extractHwp5Images(fileIndex, blocks, warnings, sweepUnreferenced, readStream) {
  const binDataMap = collectHwp5BinData(fileIndex, readStream);
  if (binDataMap.size === 0) {
    resolveImageSentinels(blocks, /* @__PURE__ */ new Map());
    return [];
  }
  return resolveImageBlocks(binDataMap, blocks, warnings, sweepUnreferenced);
}
function extractHwp5ImagesLenient(lcfb, blocks, warnings, sweepUnreferenced, readStream) {
  const binDataMap = collectHwp5BinDataLenient(lcfb, readStream);
  if (binDataMap.size === 0) {
    resolveImageSentinels(blocks, /* @__PURE__ */ new Map());
    return [];
  }
  return resolveImageBlocks(binDataMap, blocks, warnings, sweepUnreferenced);
}

// src/hwp5/aes.ts
var S_BOX = new Uint8Array([
  99,
  124,
  119,
  123,
  242,
  107,
  111,
  197,
  48,
  1,
  103,
  43,
  254,
  215,
  171,
  118,
  202,
  130,
  201,
  125,
  250,
  89,
  71,
  240,
  173,
  212,
  162,
  175,
  156,
  164,
  114,
  192,
  183,
  253,
  147,
  38,
  54,
  63,
  247,
  204,
  52,
  165,
  229,
  241,
  113,
  216,
  49,
  21,
  4,
  199,
  35,
  195,
  24,
  150,
  5,
  154,
  7,
  18,
  128,
  226,
  235,
  39,
  178,
  117,
  9,
  131,
  44,
  26,
  27,
  110,
  90,
  160,
  82,
  59,
  214,
  179,
  41,
  227,
  47,
  132,
  83,
  209,
  0,
  237,
  32,
  252,
  177,
  91,
  106,
  203,
  190,
  57,
  74,
  76,
  88,
  207,
  208,
  239,
  170,
  251,
  67,
  77,
  51,
  133,
  69,
  249,
  2,
  127,
  80,
  60,
  159,
  168,
  81,
  163,
  64,
  143,
  146,
  157,
  56,
  245,
  188,
  182,
  218,
  33,
  16,
  255,
  243,
  210,
  205,
  12,
  19,
  236,
  95,
  151,
  68,
  23,
  196,
  167,
  126,
  61,
  100,
  93,
  25,
  115,
  96,
  129,
  79,
  220,
  34,
  42,
  144,
  136,
  70,
  238,
  184,
  20,
  222,
  94,
  11,
  219,
  224,
  50,
  58,
  10,
  73,
  6,
  36,
  92,
  194,
  211,
  172,
  98,
  145,
  149,
  228,
  121,
  231,
  200,
  55,
  109,
  141,
  213,
  78,
  169,
  108,
  86,
  244,
  234,
  101,
  122,
  174,
  8,
  186,
  120,
  37,
  46,
  28,
  166,
  180,
  198,
  232,
  221,
  116,
  31,
  75,
  189,
  139,
  138,
  112,
  62,
  181,
  102,
  72,
  3,
  246,
  14,
  97,
  53,
  87,
  185,
  134,
  193,
  29,
  158,
  225,
  248,
  152,
  17,
  105,
  217,
  142,
  148,
  155,
  30,
  135,
  233,
  206,
  85,
  40,
  223,
  140,
  161,
  137,
  13,
  191,
  230,
  66,
  104,
  65,
  153,
  45,
  15,
  176,
  84,
  187,
  22
]);
var INV_S_BOX = new Uint8Array([
  82,
  9,
  106,
  213,
  48,
  54,
  165,
  56,
  191,
  64,
  163,
  158,
  129,
  243,
  215,
  251,
  124,
  227,
  57,
  130,
  155,
  47,
  255,
  135,
  52,
  142,
  67,
  68,
  196,
  222,
  233,
  203,
  84,
  123,
  148,
  50,
  166,
  194,
  35,
  61,
  238,
  76,
  149,
  11,
  66,
  250,
  195,
  78,
  8,
  46,
  161,
  102,
  40,
  217,
  36,
  178,
  118,
  91,
  162,
  73,
  109,
  139,
  209,
  37,
  114,
  248,
  246,
  100,
  134,
  104,
  152,
  22,
  212,
  164,
  92,
  204,
  93,
  101,
  182,
  146,
  108,
  112,
  72,
  80,
  253,
  237,
  185,
  218,
  94,
  21,
  70,
  87,
  167,
  141,
  157,
  132,
  144,
  216,
  171,
  0,
  140,
  188,
  211,
  10,
  247,
  228,
  88,
  5,
  184,
  179,
  69,
  6,
  208,
  44,
  30,
  143,
  202,
  63,
  15,
  2,
  193,
  175,
  189,
  3,
  1,
  19,
  138,
  107,
  58,
  145,
  17,
  65,
  79,
  103,
  220,
  234,
  151,
  242,
  207,
  206,
  240,
  180,
  230,
  115,
  150,
  172,
  116,
  34,
  231,
  173,
  53,
  133,
  226,
  249,
  55,
  232,
  28,
  117,
  223,
  110,
  71,
  241,
  26,
  113,
  29,
  41,
  197,
  137,
  111,
  183,
  98,
  14,
  170,
  24,
  190,
  27,
  252,
  86,
  62,
  75,
  198,
  210,
  121,
  32,
  154,
  219,
  192,
  254,
  120,
  205,
  90,
  244,
  31,
  221,
  168,
  51,
  136,
  7,
  199,
  49,
  177,
  18,
  16,
  89,
  39,
  128,
  236,
  95,
  96,
  81,
  127,
  169,
  25,
  181,
  74,
  13,
  45,
  229,
  122,
  159,
  147,
  201,
  156,
  239,
  160,
  224,
  59,
  77,
  174,
  42,
  245,
  176,
  200,
  235,
  187,
  60,
  131,
  83,
  153,
  97,
  23,
  43,
  4,
  126,
  186,
  119,
  214,
  38,
  225,
  105,
  20,
  99,
  85,
  33,
  12,
  125
]);
var RCON = new Uint8Array([1, 2, 4, 8, 16, 32, 64, 128, 27, 54]);
function gmul(a, b) {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    const hi = a & 128;
    a = a << 1 & 255;
    if (hi) a ^= 27;
    b >>= 1;
  }
  return p;
}
function expandKey(key) {
  const w = new Uint32Array(44);
  for (let i = 0; i < 4; i++) {
    w[i] = key[4 * i] << 24 | key[4 * i + 1] << 16 | key[4 * i + 2] << 8 | key[4 * i + 3];
  }
  for (let i = 4; i < 44; i++) {
    let temp = w[i - 1];
    if (i % 4 === 0) {
      temp = (temp << 8 | temp >>> 24) >>> 0;
      temp = S_BOX[temp >>> 24 & 255] << 24 | S_BOX[temp >>> 16 & 255] << 16 | S_BOX[temp >>> 8 & 255] << 8 | S_BOX[temp & 255];
      temp = (temp ^ RCON[i / 4 - 1] << 24) >>> 0;
    }
    w[i] = (w[i - 4] ^ temp) >>> 0;
  }
  return w;
}
function decryptBlock(block, roundKeys) {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = block[i];
  addRoundKey(s, roundKeys, 10);
  for (let round = 9; round >= 1; round--) {
    invShiftRows(s);
    invSubBytes(s);
    addRoundKey(s, roundKeys, round);
    invMixColumns(s);
  }
  invShiftRows(s);
  invSubBytes(s);
  addRoundKey(s, roundKeys, 0);
  return s;
}
function addRoundKey(s, w, round) {
  const base = round * 4;
  for (let c = 0; c < 4; c++) {
    const k = w[base + c];
    s[c * 4] ^= k >>> 24 & 255;
    s[c * 4 + 1] ^= k >>> 16 & 255;
    s[c * 4 + 2] ^= k >>> 8 & 255;
    s[c * 4 + 3] ^= k & 255;
  }
}
function invSubBytes(s) {
  for (let i = 0; i < 16; i++) s[i] = INV_S_BOX[s[i]];
}
function invShiftRows(s) {
  let t = s[13];
  s[13] = s[9];
  s[9] = s[5];
  s[5] = s[1];
  s[1] = t;
  t = s[2];
  s[2] = s[10];
  s[10] = t;
  t = s[6];
  s[6] = s[14];
  s[14] = t;
  t = s[3];
  s[3] = s[7];
  s[7] = s[11];
  s[11] = s[15];
  s[15] = t;
}
function invMixColumns(s) {
  for (let c = 0; c < 4; c++) {
    const i = c * 4;
    const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
    s[i] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
    s[i + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
    s[i + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
    s[i + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
  }
}
function aes128EcbDecrypt(data, key) {
  if (key.length !== 16) throw new Error("AES-128 \uD0A4\uB294 16\uBC14\uC774\uD2B8\uC5EC\uC57C \uD569\uB2C8\uB2E4");
  if (data.length % 16 !== 0) throw new Error("AES ECB \uC785\uB825\uC740 16\uBC14\uC774\uD2B8\uC758 \uBC30\uC218\uC5EC\uC57C \uD569\uB2C8\uB2E4");
  const roundKeys = expandKey(key);
  const out = new Uint8Array(data.length);
  for (let offset = 0; offset < data.length; offset += 16) {
    const block = data.subarray(offset, offset + 16);
    const decrypted = decryptBlock(block, roundKeys);
    out.set(decrypted, offset);
  }
  return out;
}

// src/hwp5/crypto.ts
var MsvcLcg = class {
  seed;
  constructor(seed) {
    this.seed = seed >>> 0;
  }
  /** 0 ~ 0x7FFF 범위 난수 반환 (MSVC rand() 호환) */
  rand() {
    this.seed = Math.imul(this.seed, 214013) + 2531011 >>> 0;
    return this.seed >>> 16 & 32767;
  }
};
function decryptDistributePayload(payload) {
  if (payload.length < 256) throw new Error("\uBC30\uD3EC\uC6A9 payload\uAC00 256\uBC14\uC774\uD2B8 \uBBF8\uB9CC\uC785\uB2C8\uB2E4");
  const seed = (payload[0] | payload[1] << 8 | payload[2] << 16 | payload[3] << 24) >>> 0;
  const lcg = new MsvcLcg(seed);
  const result = new Uint8Array(payload.subarray(0, 256));
  let i = 0;
  let n = 0;
  let key = 0;
  while (i < 256) {
    if (n === 0) {
      key = lcg.rand() & 255;
      n = (lcg.rand() & 15) + 1;
    }
    if (i >= 4) {
      result[i] ^= key;
    }
    i++;
    n--;
  }
  return result;
}
function extractAesKey(decryptedPayload) {
  const offset = 4 + (decryptedPayload[0] & 15);
  if (offset + 16 > decryptedPayload.length) {
    throw new Error("AES \uD0A4 \uCD94\uCD9C \uC2E4\uD328: \uC624\uD504\uC14B\uC774 payload \uBC94\uC704\uB97C \uCD08\uACFC\uD569\uB2C8\uB2E4");
  }
  return decryptedPayload.slice(offset, offset + 16);
}
function parseRecordHeader(data, offset) {
  if (offset + 4 > data.length) throw new Error("\uB808\uCF54\uB4DC \uD5E4\uB354 \uD30C\uC2F1 \uC2E4\uD328: \uB370\uC774\uD130 \uBD80\uC871");
  const header = (data[offset] | data[offset + 1] << 8 | data[offset + 2] << 16 | data[offset + 3] << 24) >>> 0;
  const tagId = header & 1023;
  let size = header >>> 20 & 4095;
  let headerSize = 4;
  if (size === 4095) {
    if (offset + 8 > data.length) throw new Error("\uD655\uC7A5 \uB808\uCF54\uB4DC \uD06C\uAE30 \uD30C\uC2F1 \uC2E4\uD328: \uB370\uC774\uD130 \uBD80\uC871");
    size = (data[offset + 4] | data[offset + 5] << 8 | data[offset + 6] << 16 | data[offset + 7] << 24) >>> 0;
    headerSize = 8;
  }
  return { tagId, size, headerSize };
}
var TAG_DISTRIBUTE_DOC_DATA = 16 + 12;
function decryptViewText(viewTextRaw, compressed) {
  const data = new Uint8Array(viewTextRaw);
  const rec = parseRecordHeader(data, 0);
  if (rec.tagId !== TAG_DISTRIBUTE_DOC_DATA) {
    throw new Error(`\uBC30\uD3EC\uC6A9 \uBB38\uC11C\uC758 \uCCAB \uB808\uCF54\uB4DC\uAC00 DISTRIBUTE_DOC_DATA(${TAG_DISTRIBUTE_DOC_DATA})\uAC00 \uC544\uB2D9\uB2C8\uB2E4 (\uC2E4\uC81C: ${rec.tagId})`);
  }
  const payloadStart = rec.headerSize;
  const payloadEnd = payloadStart + rec.size;
  if (payloadEnd > data.length || rec.size < 256) {
    throw new Error("\uBC30\uD3EC\uC6A9 payload\uAC00 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  const payload = data.subarray(payloadStart, payloadStart + 256);
  const decryptedPayload = decryptDistributePayload(payload);
  const aesKey = extractAesKey(decryptedPayload);
  const encryptedStart = payloadEnd;
  const encryptedData = data.subarray(encryptedStart);
  if (encryptedData.length === 0) {
    throw new Error("\uBC30\uD3EC\uC6A9 \uBB38\uC11C\uC5D0 \uC554\uD638\uD654\uB41C \uBCF8\uBB38 \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4");
  }
  const alignedLen = encryptedData.length - encryptedData.length % 16;
  if (alignedLen === 0) {
    throw new Error("\uC554\uD638\uD654\uB41C \uB370\uC774\uD130\uAC00 \uB108\uBB34 \uC9E7\uC2B5\uB2C8\uB2E4 (16\uBC14\uC774\uD2B8 \uBBF8\uB9CC)");
  }
  const alignedData = encryptedData.subarray(0, alignedLen);
  const decrypted = aes128EcbDecrypt(alignedData, aesKey);
  if (compressed) {
    try {
      return decompressStream(Buffer.from(decrypted));
    } catch {
      return Buffer.from(decrypted);
    }
  }
  return Buffer.from(decrypted);
}

// src/hwp5/pw-crypto.ts
import { createCipheriv, createHash } from "./node-shims.js";
var ENCRYPT_VERSION_OFFSET = 44;
var SUPPORTED_ENCRYPT_VERSION = 4;
var KEY_SEED = 236;
function readEncryptVersion(fileHeader) {
  if (fileHeader.length < ENCRYPT_VERSION_OFFSET + 4) return 0;
  return (fileHeader[ENCRYPT_VERSION_OFFSET] | fileHeader[ENCRYPT_VERSION_OFFSET + 1] << 8 | fileHeader[ENCRYPT_VERSION_OFFSET + 2] << 16 | fileHeader[ENCRYPT_VERSION_OFFSET + 3] << 24) >>> 0;
}
function derivePasswordKey(password) {
  const buf = Buffer.alloc(password.length * 2);
  for (let i = 0; i < password.length; i++) {
    const prev = i === 0 ? KEY_SEED : password[i - 1];
    buf[i * 2] = (prev << 1 | prev >> 7) & 255;
    buf[i * 2 + 1] = password[i];
  }
  return createHash("sha1").update(buf).digest().subarray(0, 16);
}
function padToBlock(data) {
  const rem = data.length % 16;
  if (rem === 0) return Buffer.from(data);
  const amount = 16 - rem;
  return Buffer.concat([Buffer.from(data), Buffer.alloc(amount, amount)]);
}
function shiftRegister(reg, feedbackBit) {
  for (let i = 0; i < 15; i++) {
    reg[i] = (reg[i] << 1 | reg[i + 1] >> 7) & 255;
  }
  reg[15] = (reg[15] << 1 | feedbackBit & 1) & 255;
}
function decryptAesCfb1(data, key) {
  const cipher = createCipheriv("aes-128-ecb", key, null);
  cipher.setAutoPadding(false);
  const register = new Uint8Array(16);
  const registerBuf = Buffer.alloc(16);
  const out = Buffer.alloc(data.length);
  for (let offset = 0; offset < data.length; offset += 16) {
    const len = Math.min(16, data.length - offset);
    const chunk = Buffer.alloc(16);
    data.copy(chunk, 0, offset, offset + len);
    for (let i = 0; i < 128; i++) {
      registerBuf.set(register);
      const keystreamMsb = cipher.update(registerBuf)[0];
      const byteIdx = i >> 3;
      const bitInByte = i & 7;
      const cipherBit = chunk[byteIdx] >> 7 - bitInByte & 1;
      shiftRegister(register, cipherBit);
      chunk[byteIdx] ^= (keystreamMsb & 128) >> bitInByte;
    }
    chunk.copy(out, offset, 0, len);
  }
  return out;
}
function decryptPasswordStream(raw, password) {
  const key = derivePasswordKey(Buffer.from(password, "utf8"));
  return decryptAesCfb1(padToBlock(raw), key).subarray(0, raw.length);
}
var TAG_DOCUMENT_PROPERTIES = 16;
var TAG_ID_MAPPINGS = 17;
function assertDecryptedDocInfo(data, readRecords2) {
  const wrong = () => new KordocError("\uBE44\uBC00\uBC88\uD638\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uAC70\uB098 \uC554\uD638\uD654 \uB370\uC774\uD130\uAC00 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
  let records;
  try {
    records = readRecords2(data);
  } catch {
    throw wrong();
  }
  if (records[0]?.tagId !== TAG_DOCUMENT_PROPERTIES) throw wrong();
  if (!records.some((r) => r.tagId === TAG_ID_MAPPINGS)) throw wrong();
}
function assertSupportedEncryptVersion(version) {
  if (version !== SUPPORTED_ENCRYPT_VERSION) {
    throw new KordocError(
      `\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 HWP \uC554\uD638\uD654 \uBC84\uC804\uC785\uB2C8\uB2E4 (EncryptVersion=${version}, \uC9C0\uC6D0: ${SUPPORTED_ENCRYPT_VERSION})`
    );
  }
}

// src/hwp5/page-boundary.ts
var MIDPAGE_V = 2e3;
var CTRL_ID_TBL = 1952607264;
function tableIntraBreaks(records, start, end) {
  const rowMax = /* @__PURE__ */ new Map();
  let curRow = -1;
  let prevV = Number.NEGATIVE_INFINITY;
  let resets = 0;
  const flush = () => {
    if (curRow >= 0) rowMax.set(curRow, Math.max(rowMax.get(curRow) ?? 0, resets));
    resets = 0;
    prevV = Number.NEGATIVE_INFINITY;
  };
  for (let i = start; i < end; i++) {
    const rec = records[i];
    if (rec.tagId === TAG_LIST_HEADER && rec.level === 2 && rec.data.length >= 12) {
      flush();
      curRow = rec.data.readUInt16LE(10);
    } else if (rec.tagId === TAG_PARA_LINE_SEG && rec.level === 3 && curRow >= 0) {
      for (let off = 0; off + 36 <= rec.data.length; off += 36) {
        const v = rec.data.readInt32LE(off + 4);
        if (v < prevV) resets++;
        prevV = v;
      }
    }
  }
  flush();
  let sum = 0;
  for (const v of rowMax.values()) sum += v;
  return sum;
}
function detectHwp5SectionPages(records) {
  const pageAtPara = [];
  let cur = 0;
  let prevV = Number.NEGATIVE_INFINITY;
  let prevH = Number.NEGATIVE_INFINITY;
  let first = true;
  let suppressMidReset = false;
  let parasWithSegs = 0;
  let i = 0;
  while (i < records.length) {
    const rec = records[i];
    if (rec.tagId !== TAG_PARA_HEADER || rec.level !== 0) {
      i++;
      continue;
    }
    let j = i + 1;
    while (j < records.length && records[j].level > 0) j++;
    const divideSort = rec.data.length >= 12 ? rec.data.readUInt8(11) : 0;
    const explicit = (divideSort & 4) !== 0;
    let brokeByExplicit = false;
    if (explicit && !first) {
      cur++;
      brokeByExplicit = true;
      suppressMidReset = false;
    }
    let paraFirst = true;
    let startPage = cur;
    let hadSegs = false;
    let intraAdd = 0;
    for (let k = i + 1; k < j; k++) {
      const r = records[k];
      if (r.tagId === TAG_PARA_LINE_SEG && r.level === 1) {
        hadSegs = true;
        for (let off = 0; off + 36 <= r.data.length; off += 36) {
          const v = r.data.readInt32LE(off + 4);
          const h = r.data.readInt32LE(off + 24);
          const brk = v < prevV || paraFirst && v === prevV && h <= prevH;
          if (brk && !(paraFirst && brokeByExplicit)) {
            if (paraFirst && suppressMidReset && v >= MIDPAGE_V) {
            } else {
              cur++;
            }
          }
          if (paraFirst) {
            suppressMidReset = false;
            startPage = cur;
          }
          paraFirst = false;
          prevV = v;
          prevH = h;
        }
      }
      if (r.tagId === TAG_CTRL_HEADER && r.level === 1 && r.data.length >= 4 && r.data.readUInt32LE(0) === CTRL_ID_TBL) {
        let ce = k + 1;
        while (ce < j && records[ce].level > 1) ce++;
        intraAdd += tableIntraBreaks(records, k + 1, ce);
        k = ce - 1;
      }
    }
    if (hadSegs) parasWithSegs++;
    pageAtPara.push(startPage);
    first = false;
    if (intraAdd > 0) {
      cur += intraAdd;
      suppressMidReset = true;
    }
    i = j;
  }
  return {
    pageAtPara,
    pages: cur + 1,
    usable: pageAtPara.length > 0 && parasWithSegs === pageAtPara.length
  };
}

// src/hwp5/table-ids.ts
var CTRL_ID_TBL2 = 1952607264;
function swap32(id) {
  return ((id & 255) << 24 | (id >>> 8 & 255) << 16 | (id >>> 16 & 255) << 8 | id >>> 24 & 255) >>> 0;
}
function isHwp5TableCtrl(rec) {
  if (rec.tagId !== TAG_CTRL_HEADER || rec.data.length < 4) return false;
  const id = rec.data.readUInt32LE(0);
  return id === CTRL_ID_TBL2 || swap32(id) === CTRL_ID_TBL2;
}
function indexHwp5Tables(records, base = 0) {
  const ids = /* @__PURE__ */ new Map();
  let n = 0;
  for (let i = 0; i < records.length; i++) {
    if (isHwp5TableCtrl(records[i])) {
      n++;
      ids.set(i, `t${base + n}`);
    }
  }
  return { ids, count: n };
}

// src/hwp5/numbering.ts
var NumberingState = class {
  currentId = 0;
  counters = [0, 0, 0, 0, 0, 0, 0];
  history = /* @__PURE__ */ new Map();
  /** 번호 문단 처리: 카운터 갱신 후 수준별 카운터 스냅샷 반환 */
  advance(numberingId, level) {
    const lv = Math.min(Math.max(level, 0), 6);
    if (this.currentId !== numberingId) {
      if (this.currentId !== 0) this.history.set(this.currentId, [...this.counters]);
      const saved = this.history.get(numberingId);
      if (saved) {
        this.counters = [...saved];
      } else {
        const prev = this.counters;
        this.counters = [0, 0, 0, 0, 0, 0, 0];
        for (let i = 0; i < lv; i++) this.counters[i] = prev[i];
      }
      this.currentId = numberingId;
    }
    this.counters[lv]++;
    for (let i = lv + 1; i < 7; i++) this.counters[i] = 0;
    return [...this.counters];
  }
};
function headFormatToNumFmt(code) {
  switch (code) {
    case 1:
      return "circled";
    case 2:
      return "romanUpper";
    case 3:
      return "romanLower";
    case 4:
      return "latinUpper";
    case 5:
      return "latinLower";
    case 6:
      return "circledLatinUpper";
    case 7:
      return "circledLatinLower";
    case 8:
      return "ganada";
    case 9:
      return "circledGanada";
    case 10:
      return "jamo";
    case 11:
      return "circledJamo";
    case 12:
      return "hangulNum";
    case 13:
      return "hanjaNum";
    default:
      return "digit";
  }
}
function shapeFormatToNumFmt(code) {
  return headFormatToNumFmt(code);
}
var JAMO = "\u3131\u3134\u3137\u3139\u3141\u3142\u3145\u3147\u3148\u314A\u314B\u314C\u314D\u314E";
var CIRCLED_JAMO = "\u3260\u3261\u3262\u3263\u3264\u3265\u3266\u3267\u3268\u3269\u326A\u326B\u326C\u326D";
function fromTable(n, table) {
  return n >= 1 && n <= table.length ? table[n - 1] : String(n);
}
function formatLatin(n, upper) {
  if (n <= 0) return "";
  let result = "";
  let num = n;
  while (num > 0) {
    num--;
    result = String.fromCharCode((upper ? 65 : 97) + num % 26) + result;
    num = Math.floor(num / 26);
  }
  return result;
}
function formatEastAsianNumber(n, digits, units, zero) {
  if (n === 0) return zero;
  if (n < 0 || n > 99999) return String(n);
  let result = "";
  let num = n;
  let unit = 0;
  while (num > 0) {
    const d = num % 10;
    if (d > 0) {
      const digitStr = d === 1 && unit > 0 ? "" : digits[d];
      result = digitStr + units[unit] + result;
    }
    num = Math.floor(num / 10);
    unit++;
  }
  return result;
}
var HANGUL_DIGITS = ["", "\uC77C", "\uC774", "\uC0BC", "\uC0AC", "\uC624", "\uC721", "\uCE60", "\uD314", "\uAD6C"];
var HANGUL_UNITS = ["", "\uC2ED", "\uBC31", "\uCC9C", "\uB9CC"];
var HANJA_DIGITS = ["", "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u4E03", "\u516B", "\u4E5D"];
var HANJA_UNITS = ["", "\u5341", "\u767E", "\u5343", "\u842C"];
function formatNumber(n, fmt) {
  switch (fmt) {
    case "circled":
      return n >= 1 ? circledNumber(n - 1) : String(n);
    case "romanUpper":
      return romanNumeral(n, true);
    case "romanLower":
      return romanNumeral(n, false);
    case "latinUpper":
      return formatLatin(n, true) || String(n);
    case "latinLower":
      return formatLatin(n, false) || String(n);
    case "ganada":
      return n >= 1 ? hangulOrdinal(n - 1) : String(n);
    case "circledGanada":
      return n >= 1 ? circledHangul(n - 1) : String(n);
    case "jamo":
      return fromTable(n, JAMO);
    case "circledJamo":
      return fromTable(n, CIRCLED_JAMO);
    case "circledLatinUpper":
      return n >= 1 && n <= 26 ? String.fromCodePoint(9398 + n - 1) : formatLatin(n, true) || String(n);
    case "circledLatinLower":
      return n >= 1 && n <= 26 ? String.fromCodePoint(9424 + n - 1) : formatLatin(n, false) || String(n);
    case "hangulNum":
      return formatEastAsianNumber(n, HANGUL_DIGITS, HANGUL_UNITS, "\uC601");
    case "hanjaNum":
      return formatEastAsianNumber(n, HANJA_DIGITS, HANJA_UNITS, "\u96F6");
    default:
      return String(n);
  }
}
function expandNumberingFormat(formatStr, counters, numbering) {
  let result = "";
  let i = 0;
  while (i < formatStr.length) {
    const ch = formatStr[i];
    if (ch === "^" && i + 1 < formatStr.length && formatStr[i + 1] >= "1" && formatStr[i + 1] <= "7") {
      const levelRef = formatStr.charCodeAt(i + 1) - 48;
      const idx = levelRef - 1;
      const counterVal = counters[idx] ?? 0;
      const start = numbering.startNumbers[idx] ?? 1;
      const num = counterVal > 0 ? start - 1 + counterVal : start;
      result += formatNumber(num, headFormatToNumFmt(numbering.numberFormats[idx] ?? 0));
      i += 2;
      continue;
    }
    if (ch === "^" && !/[\p{L}\p{N}]/u.test(formatStr[i + 1] ?? "")) {
      i++;
      continue;
    }
    result += ch;
    i++;
  }
  return result;
}

// src/hwp5/ir-assemble.ts
var INLINE_TABLE_MARK = "";
var INLINE_JOIN = /* @__PURE__ */ new WeakSet();
function emitParagraphBlocks(p) {
  const { headMarker, style, footnotes, footnoteBlocks, objects, pageNumber } = p;
  const blocks = [];
  const decorate = (t) => {
    let deco = style?.strike ? `~~${t}~~` : t;
    if (style?.underline) deco = `<u>${deco}</u>`;
    return deco;
  };
  if (p.text.includes(INLINE_TABLE_MARK)) {
    const segments = p.text.split(INLINE_TABLE_MARK);
    let segIdx = 0;
    let first = true;
    let lineOpen = false;
    let markerPending = !!headMarker;
    const flush = () => {
      if (segIdx >= segments.length) return;
      const s = segments[segIdx++].replace(/\$\$/g, "$ $").trim();
      if (!s) return;
      let t = decorate(s);
      if (markerPending) {
        t = `${headMarker} ${t}`;
        markerPending = false;
      }
      const block = { type: "paragraph", text: t, pageNumber };
      if (first) {
        if (style) block.style = style;
        if (footnotes.length > 0) block.footnoteText = footnotes.join("; ");
        if (footnoteBlocks) block.footnoteBlocks = footnoteBlocks;
        first = false;
      }
      if (lineOpen) INLINE_JOIN.add(block);
      lineOpen = true;
      blocks.push(block);
    };
    for (const obj of objects) {
      if (obj.table) {
        flush();
        if (obj.inline && lineOpen) for (const b of obj.blocks) INLINE_JOIN.add(b);
        lineOpen = obj.inline;
      }
      blocks.push(...obj.blocks);
    }
    while (segIdx < segments.length) flush();
    if (first && footnotes.length > 0) blocks.unshift({ type: "paragraph", text: `(\uC8FC: ${footnotes.join("; ")})`, pageNumber });
    return blocks;
  }
  const trimmed = p.text.replace(/\$\$/g, "$ $").trim();
  if (trimmed) {
    const block = {
      type: p.headingLevel > 0 ? "heading" : "paragraph",
      text: headMarker ? `${headMarker} ${trimmed}` : trimmed,
      pageNumber
    };
    if (p.headingLevel > 0) block.level = p.headingLevel;
    else if (p.spans) block.spans = headMarker ? [{ text: `${headMarker} ` }, ...p.spans] : p.spans;
    if (p.tocEntry) TOC_ENTRY_BLOCKS.add(block);
    if (style) {
      block.style = style;
      if ((style.strike || style.underline) && !block.spans) block.text = headMarker ? `${headMarker} ${decorate(trimmed)}` : decorate(trimmed);
    }
    if (footnotes.length > 0) block.footnoteText = footnotes.join("; ");
    if (footnoteBlocks) block.footnoteBlocks = footnoteBlocks;
    blocks.push(block);
  } else if (footnotes.length > 0) {
    blocks.push({ type: "paragraph", text: `(\uC8FC: ${footnotes.join("; ")})`, pageNumber });
  }
  for (const obj of objects) blocks.push(...obj.blocks);
  return blocks;
}
function tableFlatText(table) {
  const flat = convertTableToText(table.cells);
  return table.caption ? captionedText(flat, table.caption, table.captionBelow) : flat;
}
function blocksPlainText(blocks, sep) {
  const parts = [];
  for (const b of blocks) {
    if (b.type === "image") continue;
    if (b.type === "table") {
      const flat = b.table ? tableFlatText(b.table) : "";
      if (flat) parts.push(flat);
      continue;
    }
    if (b.text) {
      let t = b.text;
      if (b.footnoteText) t += ` (\uC8FC: ${b.footnoteText})`;
      parts.push(t);
    }
  }
  return parts.join(sep).trim();
}
function cellTextFromBlocks(blocks) {
  let text = "";
  const add = (part, b) => {
    text += (text ? INLINE_JOIN.has(b) ? " " : "\n" : "") + part;
  };
  let hasStructure = false;
  for (const b of blocks) {
    if (b.type === "image" && b.text) {
      add(`![image](hwp5bin:${b.text})`, b);
      hasStructure = true;
    } else if (b.type === "table" && b.table) {
      const flat = tableFlatText(b.table);
      if (flat) add(flat, b);
      hasStructure = true;
    } else if (b.text) {
      if (b.footnoteText) {
        b.text += ` (\uC8FC: ${b.footnoteText})`;
        delete b.footnoteText;
        delete b.footnoteBlocks;
        delete b.spans;
      }
      add(b.text, b);
      if (b.spans && !b.spans.some((s) => s.strike || s.underline) && !b.spans.some((s) => !(s.bold || s.italic))) delete b.spans;
      if (b.spans?.length) hasStructure = true;
    }
  }
  return { text, hasStructure };
}
function resolveCellOverlaps(cells, rows, cols) {
  const owner = /* @__PURE__ */ new Map();
  const out = [];
  for (const cell of cells) {
    const r0 = cell.rowAddr ?? 0, c0 = cell.colAddr ?? 0;
    const hit = owner.get(r0 * cols + c0);
    if (hit) {
      if (cell.blocks?.length) {
        hit.blocks = [...hit.blocks ?? (hit.text ? [{ type: "paragraph", text: hit.text }] : []), ...cell.blocks];
      }
      if (cell.text.trim()) hit.text = hit.text.trim() ? `${hit.text}
${cell.text}` : cell.text;
      continue;
    }
    const csIn = Math.max(1, Math.min(cell.colSpan, cols - c0));
    let cs = cell.colSpan;
    for (let c = c0 + 1; c < c0 + csIn; c++) if (owner.has(r0 * cols + c)) {
      cs = c - c0;
      break;
    }
    const rsIn = Math.max(1, Math.min(cell.rowSpan, rows - r0));
    let rs = cell.rowSpan;
    scan: for (let r = r0 + 1; r < r0 + rsIn; r++) {
      for (let c = c0; c < c0 + Math.min(cs, csIn); c++) if (owner.has(r * cols + c)) {
        rs = r - r0;
        break scan;
      }
    }
    const placed = cs === cell.colSpan && rs === cell.rowSpan ? cell : { ...cell, colSpan: cs, rowSpan: rs };
    for (let r = r0; r < Math.min(r0 + rs, rows); r++) for (let c = c0; c < Math.min(c0 + cs, cols); c++) owner.set(r * cols + c, placed);
    out.push(placed);
  }
  return out;
}
function buildAddressedTable(cells, rows, cols, keepAnchoredEmptyCols) {
  for (const c of cells) {
    rows = Math.max(rows, Math.min((c.rowAddr ?? 0) + 1, MAX_ROWS));
    cols = Math.max(cols, Math.min((c.colAddr ?? 0) + 1, MAX_COLS));
  }
  const placed = resolveCellOverlaps(cells, rows, cols);
  const byRow = Array.from({ length: rows }, () => []);
  for (const c of placed) {
    const r = c.rowAddr ?? 0;
    if (r < rows && (c.colAddr ?? 0) < cols) byRow[r].push(c);
  }
  const table = buildTable(byRow, { keepAnchoredEmptyCols });
  if (table.rows === 0) return null;
  for (const c of placed) {
    if (c.edges) {
      const at = table.cells[c.rowAddr ?? 0]?.[c.colAddr ?? 0];
      if (at) CELL_EDGES.set(at, c.edges);
    }
    if (!c.blocks?.length && !c.isHeader) continue;
    const target = table.cells[c.rowAddr ?? 0]?.[c.colAddr ?? 0];
    if (!target || target.text !== c.text.trim()) continue;
    if (c.blocks?.length) target.blocks = c.blocks;
    if (c.isHeader) target.isHeader = true;
  }
  return table;
}

// src/hwp5/body.ts
var MAX_NEST_DEPTH = 8;
function cid(s) {
  return (s.charCodeAt(0) << 24 | s.charCodeAt(1) << 16 | s.charCodeAt(2) << 8 | s.charCodeAt(3)) >>> 0;
}
var CTRL_TBL = cid("tbl ");
var CTRL_GSO = cid("gso ");
var CTRL_PIC = cid("$pic");
var CTRL_EQED = cid("eqed");
var CTRL_HEAD = cid("head");
var CTRL_FOOT = cid("foot");
var CTRL_FN = cid("fn  ");
var CTRL_EN = cid("en  ");
var CTRL_ATNO = cid("atno");
var CTRL_NWNO = cid("nwno");
var CTRL_PGNP = cid("pgnp");
var CTRL_PGHD = cid("pghd");
var CTRL_IDXM = cid("idxm");
var CTRL_BOKM = cid("bokm");
var CTRL_TCPS = cid("tcps");
var CTRL_TDUT = cid("tdut");
var CTRL_TCMT = cid("tcmt");
var CTRL_SECD = cid("secd");
var CTRL_COLD = cid("cold");
var CTRL_FORM = cid("form");
var CTRL_OLE = cid("ole ");
var FIELD_HLK = cid("%hlk");
var FIELD_CLK = cid("%clk");
var FIELD_UNK = cid("%unk");
var NO_SPAN_CTRLS = /* @__PURE__ */ new Set([cid("tbl "), cid("gso "), cid("eqed"), cid("form"), cid("ole "), cid("tcps"), cid("tdut"), cid("idxm")]);
var TEXT_CTRLS = /* @__PURE__ */ new Set([cid("fn  "), cid("en  "), cid("head"), cid("foot"), cid("tcmt")]);
var KNOWN_CTRL_IDS = /* @__PURE__ */ new Set([
  CTRL_TBL,
  CTRL_GSO,
  CTRL_EQED,
  CTRL_HEAD,
  CTRL_FOOT,
  CTRL_FN,
  CTRL_EN,
  CTRL_ATNO,
  CTRL_NWNO,
  CTRL_PGNP,
  CTRL_PGHD,
  CTRL_IDXM,
  CTRL_BOKM,
  CTRL_TCPS,
  CTRL_TDUT,
  CTRL_TCMT,
  CTRL_SECD,
  CTRL_COLD,
  CTRL_FORM,
  CTRL_OLE
]);
function isFieldCtrlId(id) {
  return id >>> 24 === 37;
}
function swap322(id) {
  return ((id & 255) << 24 | (id >>> 8 & 255) << 16 | (id >>> 16 & 255) << 8 | id >>> 24 & 255) >>> 0;
}
function normalizeCtrlId(raw) {
  if (KNOWN_CTRL_IDS.has(raw) || isFieldCtrlId(raw)) return raw;
  const sw = swap322(raw);
  if (KNOWN_CTRL_IDS.has(sw) || isFieldCtrlId(sw)) return sw;
  return raw;
}
function formatEquationForMarkdown(equation) {
  const normalized = hwpEquationToLatex(equation);
  if (!normalized) return "";
  return `$${normalized.replace(/\$/g, "\\$")}$`;
}
function extractEquationFromSlice(records, start, end) {
  for (let i = start; i < end; i++) {
    if (records[i].tagId !== TAG_EQEDIT) continue;
    const equation = extractEquationText(records[i].data);
    return equation ? formatEquationForMarkdown(equation) : null;
  }
  return null;
}
function createHwp5DocState() {
  return {
    numbering: new NumberingState(),
    outlineNumberingId: 0,
    autoCounters: /* @__PURE__ */ new Map(),
    noteFormats: /* @__PURE__ */ new Map(),
    headerTexts: /* @__PURE__ */ new Set(),
    tocTexts: /* @__PURE__ */ new Set(),
    headerBlocks: [],
    footerBlocks: [],
    memos: []
  };
}
function parseSection(records, docInfo, warnings, sectionNum, doc, pageMap, tableIds) {
  const ctx = {
    docInfo,
    warnings,
    sectionNum,
    doc: doc ?? createHwp5DocState(),
    depth: 0,
    page: pageMap ? pageMap.base + 1 : sectionNum,
    pageMap,
    topOrdinal: 0,
    tableIds
  };
  const memoStart = ctx.doc.memos.length;
  const blocks = parseParagraphList(records, 0, records.length, ctx);
  if (ctx.doc.memos.length > memoStart) fillMemoTexts(records, ctx.doc.memos.slice(memoStart), ctx);
  return blocks;
}
function fillMemoTexts(records, memos, ctx) {
  const texts = /* @__PURE__ */ new Map();
  for (let i = 0; i < records.length; i++) {
    if (records[i].tagId !== TAG_MEMO_LIST || records[i].data.length < 4) continue;
    const num = records[i].data.readUInt32LE(0), level = records[i].level;
    let k = i + 1;
    if (records[k]?.tagId !== TAG_LIST_HEADER || records[k].level !== level) continue;
    const paras = [];
    for (k++; k < records.length && records[k].level >= level && records[k].tagId !== TAG_MEMO_LIST; k++) {
      if (records[k].tagId !== TAG_PARA_HEADER || records[k].level !== level) continue;
      let t = "";
      for (let e = k + 1; e < records.length && records[e].level > level; e++) if (records[e].tagId === TAG_PARA_TEXT) t += extractText(records[e].data);
      t = t.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").replace(/[ \t]+/g, " ").trim();
      if (t) paras.push(t);
    }
    texts.set(num, paras.join("\n"));
  }
  for (const m of memos) if (m.number !== void 0 && texts.has(m.number)) m.text = texts.get(m.number);
}
function parseParagraphList(records, start, end, ctx) {
  const blocks = [];
  let i = start;
  while (i < end) {
    if (records[i].tagId === TAG_PARA_HEADER) {
      const baseLevel = records[i].level;
      if (baseLevel === 0 && ctx.depth === 0 && ctx.pageMap) {
        const pg = ctx.pageMap.pageAtPara[ctx.topOrdinal];
        if (pg !== void 0) ctx.page = ctx.pageMap.base + pg + 1;
        ctx.topOrdinal++;
      }
      let j = i + 1;
      while (j < end && records[j].level > baseLevel) j++;
      blocks.push(...parseParagraph(records, i, j, ctx));
      i = j;
    } else {
      i++;
    }
  }
  return blocks;
}
function parseParagraph(records, start, end, ctx) {
  const header = records[start];
  const baseLevel = header.level;
  const paraShapeId = header.data.length >= 10 ? header.data.readUInt16LE(8) : -1;
  const textRecords = [];
  const charShapeIds = [];
  const charShapeRuns = [];
  const ctrls = [];
  let i = start + 1;
  while (i < end) {
    const rec = records[i];
    if (rec.tagId === TAG_CTRL_HEADER && rec.level === baseLevel + 1 && rec.data.length >= 4) {
      const childStart = i + 1;
      let j = childStart;
      while (j < end && records[j].level > baseLevel + 1) j++;
      const idRaw = rec.data.readUInt32LE(0);
      ctrls.push({ id: normalizeCtrlId(idRaw), idRaw, data: rec.data, childStart, childEnd: j });
      i = j;
      continue;
    }
    if (rec.tagId === TAG_PARA_TEXT && rec.level === baseLevel + 1) {
      textRecords.push(rec.data);
    } else if (rec.tagId === TAG_CHAR_SHAPE && rec.level === baseLevel + 1 && rec.data.length >= 8) {
      for (let offset = 0; offset + 7 < rec.data.length; offset += 8) {
        charShapeIds.push(rec.data.readUInt32LE(offset + 4));
        charShapeRuns.push([rec.data.readUInt32LE(offset), rec.data.readUInt32LE(offset + 4)]);
      }
    }
    i++;
  }
  for (const ctrl of ctrls) {
    applyCtrlEffect(ctrl, records, ctx);
    if (ctrl.id === CTRL_TBL && ctrl.afterBlocks && ctrl.data.length >= 8 && ctrl.data.readUInt32LE(4) & 1) {
      ctrl.inlineText = INLINE_TABLE_MARK;
    }
  }
  const state = createParaTextState();
  state.dollarMark = true;
  state.tocLeaders = true;
  state.scriptAt = scriptLookup(charShapeRuns, ctx.docInfo);
  state.emphAt = emphasisLookup(charShapeRuns, ctx.docInfo);
  let inlined = false;
  const resolver = (idx, id) => {
    let ctrl = idx >= 0 && idx < ctrls.length ? ctrls[idx] : void 0;
    if (!ctrl || ctrl.idRaw !== id && ctrl.id !== id) {
      ctrl = ctrls.find((c) => !c.resolved && (c.idRaw === id || c.id === id));
    }
    if (!ctrl) return null;
    ctrl.resolved = true;
    if (ctrl.inlineText) inlined = true;
    return ctrl.inlineText ?? null;
  };
  for (const data of textRecords) {
    appendParaText(state, data, resolver);
  }
  let text = state.text;
  let fieldsApplied = false;
  const memoAnchors = [];
  if (state.fieldRanges.length > 0) {
    const ranges = [...state.fieldRanges].sort((a, b) => b.start - a.start);
    const applied = [];
    for (const r of ranges) {
      const ctrl = ctrls[r.ctrlIdx];
      if (!ctrl || r.end <= r.start) continue;
      if (ctrl.memo) {
        memoAnchors.push({ ...ctrl.memo, raw: text.slice(r.start, r.end) });
        continue;
      }
      if (applied.some(([s, e]) => r.start < e && r.end > s)) continue;
      const anchor = text.slice(r.start, r.end);
      if (ctrl.guide !== void 0) {
        if (ctx.doc.includeFieldPlaceholders) continue;
        const plain = anchor.replaceAll(LITERAL_DOLLAR_MARK, "$").replaceAll(LITERAL_LT_MARK, "<");
        if (isClickHereGuideText(plain, ctrl.guide)) {
          text = text.slice(0, r.start) + text.slice(r.end);
          applied.push([r.start, r.end]);
        }
        continue;
      }
      if (!ctrl.href) continue;
      const href = sanitizeHref(ctrl.href);
      if (!href) continue;
      if (!anchor.trim() || anchor.includes(INLINE_TABLE_MARK)) continue;
      text = text.slice(0, r.start) + `[${anchor}](${href})` + text.slice(r.end);
      applied.push([r.start, r.end]);
    }
    fieldsApplied = applied.length > 0;
  }
  if (text.includes(LITERAL_DOLLAR_MARK)) text = text.replaceAll(LITERAL_DOLLAR_MARK, "\\$");
  text = resolveLiteralLt(text);
  text = tidyScriptTags(text);
  const toc = takeTocLeaders(text);
  text = toc.text;
  const holdsText = (c) => {
    for (let k = c.childStart; k < c.childEnd; k++) {
      if (records[k].tagId !== TAG_PARA_TEXT) continue;
      const st = createParaTextState();
      appendParaText(st, records[k].data);
      if (st.text.trim()) return true;
    }
    return false;
  };
  const noSpan = ctx.plainText || inlined || fieldsApplied || toc.tocEntry || text.includes("\n") || ctrls.some((c) => NO_SPAN_CTRLS.has(c.id) || TEXT_CTRLS.has(c.id) && holdsText(c));
  const spans = !noSpan ? emphasisSpans(state, text) : void 0;
  if (memoAnchors.length) {
    const plain = (t) => resolveLiteralLt(t.replaceAll(LITERAL_DOLLAR_MARK, "$")).replace(/\\</g, "<").replace(/[ \t]+/g, " ").trim();
    const paragraph = plain(text.replaceAll(INLINE_TABLE_MARK, ""));
    for (const { raw, ...memo } of memoAnchors.reverse()) {
      const anchor = plain(raw.replaceAll(INLINE_TABLE_MARK, ""));
      ctx.doc.memos.push({ text: "", ...memo, anchor, paragraph, offset: Math.max(0, paragraph.indexOf(anchor)) });
    }
  }
  let headingLevel = 0;
  let headMarker = null;
  const ps = ctx.docInfo && paraShapeId >= 0 && paraShapeId < ctx.docInfo.paraShapes.length ? ctx.docInfo.paraShapes[paraShapeId] : null;
  if (ps && ps.headType > 0) {
    if (ps.headType === 1) {
      if (!toc.tocEntry) headingLevel = Math.min(ps.paraLevel + 1, 6);
    }
    if (ps.headType === 1 || ps.headType === 2) {
      const nid = ps.numberingId || (ps.headType === 1 ? ctx.doc.outlineNumberingId : 0);
      const numbering = nid >= 1 ? ctx.docInfo?.numberings[nid - 1] : void 0;
      if (numbering) {
        const counters = ctx.doc.numbering.advance(nid, ps.paraLevel);
        const fmt = numbering.levelFormats[Math.min(ps.paraLevel, 6)];
        if (fmt) {
          const headText = expandNumberingFormat(fmt, counters, numbering);
          if (headText) headMarker = headText;
        }
      }
    } else if (ps.headType === 3) {
      const bullet = ps.numberingId >= 1 ? ctx.docInfo?.bullets[ps.numberingId - 1] : void 0;
      if (bullet && bullet.char !== "\uFFFF") headMarker = bullet.char;
    }
  }
  if (toc.tocEntry) {
    for (const line of text.split("\n")) if (line.trim()) {
      ctx.doc.tocTexts.add(line.trim());
      if (headMarker) ctx.doc.tocTexts.add(`${headMarker} ${line.trim()}`);
    }
  }
  return emitParagraphBlocks({
    text,
    headMarker,
    headingLevel,
    tocEntry: toc.tocEntry,
    style: ctx.docInfo && charShapeIds.length > 0 ? resolveCharStyle(charShapeIds, ctx.docInfo) : void 0,
    footnotes: ctrls.filter((c) => c.footnote).map((c) => c.footnote),
    footnoteBlocks: ctrls.some((c) => c.noteHasTable) ? ctrls.flatMap((c) => c.footnote ? c.noteBlocks ?? [] : []) : void 0,
    // 컨트롤 파생 블록 (표/이미지/글상자) — 컨트롤 순서대로
    objects: ctrls.filter((c) => c.afterBlocks).map((c) => ({ blocks: c.afterBlocks, table: c.id === CTRL_TBL, inline: c.inlineText === INLINE_TABLE_MARK })),
    pageNumber: ctx.page,
    spans
  });
}
function applyCtrlEffect(ctrl, records, ctx) {
  switch (ctrl.id) {
    case CTRL_TBL: {
      const table = parseTableControl(ctrl, records, ctx);
      if (table) ctrl.afterBlocks = [{ type: "table", table, pageNumber: ctx.page }];
      return;
    }
    case CTRL_GSO: {
      const blocks = parseGsoControl(ctrl, records, ctx);
      if (blocks.length > 0) ctrl.afterBlocks = blocks;
      return;
    }
    case CTRL_EQED: {
      const eq = extractEquationFromSlice(records, ctrl.childStart, ctrl.childEnd);
      if (eq) ctrl.inlineText = eq;
      return;
    }
    case CTRL_FN:
    case CTRL_EN: {
      applyNoteEffect(ctrl, records, ctx, ctrl.id === CTRL_FN ? 1 : 2);
      return;
    }
    case CTRL_HEAD:
    case CTRL_FOOT: {
      applyHeaderFooterEffect(ctrl, records, ctx, ctrl.id === CTRL_HEAD);
      return;
    }
    case CTRL_ATNO: {
      if (ctrl.data.length >= 8) {
        const attr = ctrl.data.readUInt32LE(4);
        const type = attr & 15;
        const format = attr >>> 4 & 255;
        const stored = type !== 0 && ctrl.data.length >= 10 ? ctrl.data.readUInt16LE(8) : 0;
        const num = stored || (ctx.doc.autoCounters.get(type) ?? 1);
        ctx.doc.autoCounters.set(type, num + 1);
        const prefix = ctrl.data.length >= 14 ? wcharAt(ctrl.data, 12) : "";
        const suffix = ctrl.data.length >= 16 ? wcharAt(ctrl.data, 14) : "";
        ctrl.inlineText = `${prefix}${formatNumber(num, shapeFormatToNumFmt(format))}${suffix}`;
      }
      return;
    }
    case CTRL_NWNO: {
      if (ctrl.data.length >= 10) {
        const attr = ctrl.data.readUInt32LE(4);
        const type = attr & 15;
        const num = ctrl.data.readUInt16LE(8);
        if (num > 0) ctx.doc.autoCounters.set(type, num);
      }
      return;
    }
    case CTRL_SECD: {
      if (ctrl.data.length >= 20) {
        ctx.doc.outlineNumberingId = ctrl.data.readUInt16LE(18);
      }
      let note = 1;
      for (let i = ctrl.childStart; i < ctrl.childEnd && note <= 2; i++) {
        if (records[i].tagId !== TAG_FOOTNOTE_SHAPE || records[i].data.length < 4) continue;
        ctx.doc.noteFormats.set(note++, records[i].data.readUInt32LE(0) & 255);
      }
      return;
    }
    case CTRL_OLE: {
      ctx.warnings.push({ page: ctx.page, message: "\uC2A4\uD0B5\uB41C OLE \uAC1C\uCCB4", code: "SKIPPED_OLE" });
      return;
    }
    // 글자 겹침 — ctrl id 뒤 글자 수(WORD)·겹친 글자(WCHAR[n])·테두리 종류(BYTE, 0 = 없음). 종전엔 건너뛰어 법령 서식 원 번호(⑯·⑰)가 빠졌다
    case CTRL_TCPS: {
      const d = ctrl.data, n = d.length >= 6 ? d.readUInt16LE(4) : 0;
      if (n > 0 && d.length >= 6 + 2 * n) ctrl.inlineText = composeText(d.toString("utf16le", 6, 6 + 2 * n), (d[6 + 2 * n] ?? 0) !== 0);
      return;
    }
    // 숨은 설명/단 정의/쪽번호 위치/감추기/찾아보기/책갈피/덧말 — 본문 텍스트 없음 또는 의도적 스킵
    case CTRL_TCMT:
    case CTRL_COLD:
    case CTRL_PGNP:
    case CTRL_PGHD:
    case CTRL_IDXM:
    case CTRL_BOKM:
    case CTRL_TDUT:
    case CTRL_FORM:
      return;
    default: {
      if (isFieldCtrlId(ctrl.id)) {
        applyFieldEffect(ctrl);
        return;
      }
      const blocks = parseListHeaderParagraphs(ctrl, records, ctx);
      if (blocks.length > 0) ctrl.afterBlocks = blocks;
    }
  }
}
function wcharAt(data, offset) {
  const code = data.readUInt16LE(offset);
  return code > 0 ? String.fromCharCode(code) : "";
}
function parseListHeaderParagraphs(ctrl, records, ctx) {
  if (ctx.depth >= MAX_NEST_DEPTH) return [];
  for (let i = ctrl.childStart; i < ctrl.childEnd; i++) {
    if (records[i].tagId === TAG_LIST_HEADER) {
      return parseParagraphList(records, i + 1, ctrl.childEnd, { ...ctx, depth: ctx.depth + 1 });
    }
  }
  return [];
}
function applyNoteEffect(ctrl, records, ctx, autoType) {
  const stored = ctrl.data.length >= 8 ? ctrl.data.readUInt32LE(4) & 65535 : 0;
  const num = stored || (ctx.doc.autoCounters.get(autoType) ?? 1);
  ctx.doc.autoCounters.set(autoType, num);
  let before = "";
  let after = "";
  if (ctrl.data.length >= 12) {
    before = wcharAt(ctrl.data, 8);
    after = wcharAt(ctrl.data, 10);
  }
  const formatted = formatNumber(num, shapeFormatToNumFmt(ctx.doc.noteFormats.get(autoType) ?? 0));
  const marker = before || after ? `${before}${formatted}${after}` : `${formatted})`;
  const blocks = parseListHeaderParagraphs(ctrl, records, ctx);
  const content = blocksPlainText(blocks, " ");
  if ((ctx.doc.autoCounters.get(autoType) ?? 1) <= num) {
    ctx.doc.autoCounters.set(autoType, num + 1);
  }
  ctrl.inlineText = marker;
  if (content) ctrl.footnote = content.startsWith(marker) ? content : `${marker} ${content}`;
  if (content) {
    const kept = blocks.filter((b) => b.type !== "image");
    ctrl.noteBlocks = content.startsWith(marker) ? kept : [{ type: "paragraph", text: marker, pageNumber: ctx.page }, ...kept];
    ctrl.noteHasTable = kept.some((b) => b.type === "table" && b.table);
  }
}
function applyHeaderFooterEffect(ctrl, records, ctx, isHeader) {
  const text = blocksPlainText(parseListHeaderParagraphs(ctrl, records, ctx), "\n");
  if (!text) return;
  const key = (isHeader ? "h:" : "f:") + text;
  if (ctx.doc.headerTexts.has(key)) return;
  ctx.doc.headerTexts.add(key);
  const block = { type: "paragraph", text, pageNumber: ctx.page };
  if (isHeader) ctx.doc.headerBlocks.push(block);
  else ctx.doc.footerBlocks.push(block);
}
function applyFieldEffect(ctrl) {
  if (ctrl.id === FIELD_HLK) {
    const command = parseFieldCommand(ctrl.data);
    if (command) {
      const url = hyperlinkUrlFromCommand(command);
      if (url) ctrl.href = url;
    }
  } else if (ctrl.id === FIELD_CLK) {
    const guide = unfilledClickHereGuide(ctrl.data);
    if (guide) ctrl.guide = guide;
  } else if (ctrl.id === FIELD_UNK) {
    const command = parseFieldCommand(ctrl.data);
    if (command?.startsWith("MEMO/")) {
      const [, , num = "", low = "0", high = "0", author = ""] = command.split("/");
      const memo = {};
      if (/^\d+$/.test(num)) memo.number = Number(num);
      if (author) memo.author = author;
      if (Number(low) || Number(high)) memo.createdAt = fileTimeText(Number(low) >>> 0, Number(high) >>> 0);
      ctrl.memo = memo;
    }
  }
}
function unfilledClickHereGuide(ctrlData) {
  if (ctrlData.length < 8 || normalizeCtrlId(ctrlData.readUInt32LE(0)) !== FIELD_CLK || ctrlData.readUInt32LE(4) & 1 << 15) return void 0;
  const command = parseFieldCommand(ctrlData);
  return command ? clickHereGuide(command) : void 0;
}
function isClickHereGuideText(text, guide) {
  return text === guide || text.trimEnd() === guide;
}
function clickHereGuide(command) {
  const m = /Direction:wstring:(\d+):/.exec(command);
  if (!m) return void 0;
  const start = m.index + m[0].length;
  return command.slice(start, start + Number(m[1])) || void 0;
}
function parseFieldCommand(data) {
  if (data.length < 11) return null;
  const cmdLen = data.readUInt16LE(9);
  if (cmdLen === 0) return null;
  const start = 11;
  const end = start + cmdLen * 2;
  if (end > data.length) return null;
  return data.subarray(start, end).toString("utf16le").replace(/\0+$/, "");
}
function hyperlinkUrlFromCommand(command) {
  let url = "";
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "\\" && i + 1 < command.length) {
      url += command[i + 1];
      i++;
      continue;
    }
    if (c === ";") break;
    url += c;
  }
  url = url.trim();
  return url.length > 0 && url.length < 2e3 ? url : null;
}
var A4_HEIGHT = 84188;
function keepUnlessPageSpanning(table, cells) {
  if (!cells.some((c) => c.pageSpanning)) markNonLayoutTable(table);
}
function parseTableControl(ctrl, records, ctx) {
  if (ctx.depth >= MAX_NEST_DEPTH) return null;
  const { childStart, childEnd } = ctrl;
  const sourceId = ctx.tableIds?.get(childStart - 1);
  const directLevel = records[childStart - 1].level + 1;
  let rows = 0;
  let cols = 0;
  let tableIdx = -1;
  for (let i2 = childStart; i2 < childEnd; i2++) {
    if (records[i2].tagId === TAG_TABLE && records[i2].level === directLevel && records[i2].data.length >= 8) {
      rows = Math.min(records[i2].data.readUInt16LE(4), MAX_ROWS);
      cols = Math.min(records[i2].data.readUInt16LE(6), MAX_COLS);
      tableIdx = i2;
      break;
    }
  }
  if (tableIdx < 0) return null;
  let caption;
  let captionBelow = false;
  for (let i2 = childStart; i2 < tableIdx; i2++) {
    if (records[i2].tagId === TAG_LIST_HEADER) {
      const capBlocks = parseParagraphList(records, i2 + 1, tableIdx, { ...ctx, depth: ctx.depth + 1 });
      const capText = blocksPlainText(capBlocks, " ");
      if (capText) caption = capText;
      captionBelow = records[i2].data.length >= 12 && (records[i2].data.readUInt32LE(8) & 3) === 3;
      break;
    }
  }
  const cells = [];
  let i = tableIdx + 1;
  while (i < childEnd) {
    const rec = records[i];
    if (rec.tagId === TAG_LIST_HEADER) {
      const cellLevel = rec.level;
      let j = i + 1;
      while (j < childEnd) {
        const r = records[j];
        if (r.level < cellLevel) break;
        if (r.level === cellLevel && (r.tagId === TAG_LIST_HEADER || r.tagId === TAG_TABLE)) break;
        j++;
      }
      cells.push(parseCell(records, i, j, ctx));
      i = j;
      continue;
    }
    i++;
  }
  if (cells.length === 0) return null;
  if (cells.some((c) => c.colAddr !== void 0 && c.rowAddr !== void 0)) {
    const table2 = buildAddressedTable(cells, rows, cols, ctx.doc.keepTrailingEmptyCols);
    if (!table2) return null;
    if (caption) table2.caption = caption;
    if (caption && captionBelow) table2.captionBelow = true;
    if (sourceId) table2.sourceId = sourceId;
    keepUnlessPageSpanning(table2, cells);
    return table2;
  }
  if (rows === 0 || cols === 0) {
    rows = Math.min(cells.length, MAX_ROWS);
    cols = 1;
  }
  const cellRows = arrangeCells(rows, cols, cells);
  const table = buildTable(cellRows, { keepAnchoredEmptyCols: ctx.doc.keepTrailingEmptyCols });
  if (caption && table.rows > 0) table.caption = caption;
  if (caption && captionBelow && table.rows > 0) table.captionBelow = true;
  if (sourceId && table.rows > 0) table.sourceId = sourceId;
  keepUnlessPageSpanning(table, cells);
  return table.rows > 0 ? table : null;
}
function parseCell(records, lhIdx, end, ctx) {
  const rec = records[lhIdx];
  let colSpan = 1;
  let rowSpan = 1;
  let colAddr;
  let rowAddr;
  let isHeader = false;
  if (rec.data.length >= 16) {
    isHeader = (rec.data.readUInt16LE(6) & 4) !== 0;
    colAddr = rec.data.readUInt16LE(8);
    rowAddr = rec.data.readUInt16LE(10);
    const cs = rec.data.readUInt16LE(12);
    const rs = rec.data.readUInt16LE(14);
    if (cs > 0) colSpan = Math.min(cs, MAX_COLS);
    if (rs > 0) rowSpan = Math.min(rs, MAX_ROWS);
  }
  const blocks = ctx.depth < MAX_NEST_DEPTH ? parseParagraphList(records, lhIdx + 1, end, { ...ctx, depth: ctx.depth + 1, plainText: false }) : [];
  const { text, hasStructure } = cellTextFromBlocks(blocks);
  const cell = { text, colSpan, rowSpan, colAddr, rowAddr };
  if (hasStructure && blocks.length > 0) cell.blocks = blocks;
  if (isHeader) cell.isHeader = true;
  if (rec.data.length >= 24 && rec.data.readUInt32LE(20) > A4_HEIGHT) cell.pageSpanning = true;
  if (rec.data.length >= 34) {
    const borderFillId = rec.data.readUInt16LE(32);
    const definitions = ctx.docInfo?.borderEdges;
    const edges = borderFillId === 0 && definitions?.length ? { t: false, b: false, l: false, r: false } : definitions?.[borderFillId - 1];
    if (edges) cell.edges = edges;
  }
  return cell;
}
function arrangeCells(rows, cols, cells) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  let cellIdx = 0;
  for (let r = 0; r < rows && cellIdx < cells.length; r++) {
    for (let c = 0; c < cols && cellIdx < cells.length; c++) {
      if (grid[r][c] !== null) continue;
      const cell = cells[cellIdx++];
      grid[r][c] = cell;
      for (let dr = 0; dr < cell.rowSpan; dr++) {
        for (let dc = 0; dc < cell.colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (r + dr < rows && c + dc < cols)
            grid[r + dr][c + dc] = { text: "", colSpan: 1, rowSpan: 1 };
        }
      }
    }
  }
  return grid.map((row) => row.map((c) => c || { text: "", colSpan: 1, rowSpan: 1 }));
}
function parseGsoControl(ctrl, records, ctx) {
  if (ctx.depth >= MAX_NEST_DEPTH) return [];
  const { childStart, childEnd } = ctrl;
  const blocks = [];
  let scIdx = -1;
  for (let i = childStart; i < childEnd; i++) {
    const t = records[i].tagId;
    if (t === TAG_SHAPE_COMPONENT || t === TAG_SHAPE_COMPONENT_CONTAINER) {
      scIdx = i;
      break;
    }
  }
  const picture = scIdx >= 0 && records[scIdx].data.length >= 4 && records[scIdx].data.readUInt32LE(0) === CTRL_PIC;
  let captionBlocks = [];
  if (scIdx > childStart) {
    for (let i = childStart; i < scIdx; i++) {
      if (records[i].tagId === TAG_LIST_HEADER) {
        const cap = parseParagraphList(records, i + 1, scIdx, { ...ctx, depth: ctx.depth + 1 });
        if (picture && records[i].data.length >= 12 && (records[i].data.readUInt32LE(8) & 3) === 3) captionBlocks = cap;
        else blocks.push(...cap);
        break;
      }
    }
  }
  const scanStart = scIdx >= 0 ? scIdx + 1 : childStart;
  let textListIdx = -1;
  for (let i = scanStart; i < childEnd; i++) {
    if (records[i].tagId === TAG_LIST_HEADER) {
      textListIdx = i;
      break;
    }
  }
  const picEnd = textListIdx >= 0 ? textListIdx : childEnd;
  for (let i = scanStart; i < picEnd; i++) {
    if (records[i].tagId === TAG_SHAPE_COMPONENT_PICTURE) {
      const img = pictureToImageBlock(records[i].data, ctx);
      if (img) blocks.push(img);
    }
  }
  if (textListIdx >= 0) {
    blocks.push(...parseParagraphList(records, textListIdx + 1, childEnd, { ...ctx, depth: ctx.depth + 1, plainText: true }));
  }
  blocks.push(...captionBlocks);
  return blocks;
}
function pictureToImageBlock(data, ctx) {
  if (data.length < 73) return null;
  const binDataId = data.readUInt16LE(71);
  if (binDataId === 0) return null;
  const item = ctx.docInfo?.binData[binDataId - 1];
  if (item?.kind === "link") {
    ctx.warnings.push({ page: ctx.page, message: `\uC678\uBD80 \uC5F0\uACB0 \uC774\uBBF8\uC9C0 (binDataId ${binDataId})`, code: "SKIPPED_IMAGE" });
    return null;
  }
  const storageId = item && item.storageId > 0 ? item.storageId : binDataId;
  return { type: "image", text: String(storageId), pageNumber: ctx.page };
}
function scriptLookup(runs, docInfo) {
  if (!docInfo || !runs.length) return void 0;
  const kindOf = (id) => {
    const f = docInfo.charShapes[id]?.attrFlags ?? 0;
    return f & 1 << 15 ? "sup" : f & 1 << 16 ? "sub" : null;
  };
  if (!runs.some(([, id]) => kindOf(id))) return void 0;
  let k = -1;
  return (pos) => {
    if (k >= 0 && runs[k][0] > pos) k = -1;
    while (k + 1 < runs.length && runs[k + 1][0] <= pos) k++;
    return k >= 0 ? kindOf(runs[k][1]) : null;
  };
}
var EMPH_BOLD = 1;
var EMPH_ITALIC = 2;
var EMPH_STRIKE = 4;
var EMPH_UNDERLINE = 8;
function emphasisLookup(runs, docInfo) {
  if (!docInfo || !runs.length) return void 0;
  const keyOf = (id) => {
    const f = docInfo.charShapes[id]?.attrFlags ?? 0;
    return (f & 2 ? EMPH_BOLD : 0) | (f & 1 ? EMPH_ITALIC : 0) | (hasRealStrike(f) ? EMPH_STRIKE : 0) | (hasRealUnderline(f) ? EMPH_UNDERLINE : 0);
  };
  if (!runs.some(([, id]) => keyOf(id))) return void 0;
  let k = -1;
  return (pos) => {
    if (k >= 0 && runs[k][0] > pos) k = -1;
    while (k + 1 < runs.length && runs[k + 1][0] <= pos) k++;
    return k >= 0 ? keyOf(runs[k][1]) : 0;
  };
}
function emphasisSpans(state, text) {
  const runs = state.emphRuns;
  if (!runs?.some(([, key]) => key)) return void 0;
  const spans = [];
  for (let r = 0; r < runs.length; r++) {
    const end = r + 1 < runs.length ? runs[r + 1][0] : state.text.length;
    const raw = state.text.slice(r === 0 ? 0 : runs[r][0], end);
    const t = tidyScriptTags(resolveLiteralLt(raw.replaceAll(LITERAL_DOLLAR_MARK, "\\$")));
    if (!t) continue;
    const key = runs[r][1], last = spans[spans.length - 1];
    if (last && last.key === key) {
      last.text += t;
      continue;
    }
    spans.push({ text: t, key });
  }
  const flat = (s) => s.replace(/[ \t]+/g, " ").trim();
  if (flat(spans.map((s) => s.text).join("")) !== flat(text)) return void 0;
  const tagsPaired = (s) => ["sup", "sub"].every((t) => s.split(`<${t}>`).length === s.split(`</${t}>`).length);
  if (!spans.every((s) => tagsPaired(s.text))) return void 0;
  return spans.map(({ text: t, key }) => {
    const span = { text: t };
    if (key & EMPH_BOLD) span.bold = true;
    if (key & EMPH_ITALIC) span.italic = true;
    if (key & EMPH_STRIKE) span.strike = true;
    if (key & EMPH_UNDERLINE) span.underline = true;
    return span;
  });
}
function resolveCharStyle(charShapeIds, docInfo) {
  if (charShapeIds.length === 0 || docInfo.charShapes.length === 0) return void 0;
  const freq = /* @__PURE__ */ new Map();
  let maxCount = 0, dominantId = charShapeIds[0];
  for (const id of charShapeIds) {
    const count = (freq.get(id) || 0) + 1;
    freq.set(id, count);
    if (count > maxCount) {
      maxCount = count;
      dominantId = id;
    }
  }
  const cs = docInfo.charShapes[dominantId];
  if (!cs) return void 0;
  const style = {};
  if (cs.fontSize > 0) style.fontSize = cs.fontSize / 10;
  if (cs.attrFlags & 1) style.italic = true;
  if (cs.attrFlags & 2) style.bold = true;
  if (hasRealStrike(cs.attrFlags)) style.strike = true;
  if (hasRealUnderline(cs.attrFlags)) style.underline = true;
  return style.fontSize || style.bold || style.italic || style.strike || style.underline ? style : void 0;
}
function hasRealStrike(attrFlags) {
  const strikeBits = attrFlags >> 18 & 7;
  const shapeId = attrFlags >> 26 & 15;
  return strikeBits !== 0 && shapeId <= 12;
}
function hasRealUnderline(attrFlags) {
  return (attrFlags >> 2 & 3) === 1;
}

// src/hwp5/parser.ts
import { createRequire } from "./node-shims.js";
var require2 = createRequire(import.meta.url);
var CFB = require2("cfb");
var MAX_SECTIONS = 100;
var MAX_TOTAL_DECOMPRESS = 100 * 1024 * 1024;
function openHwp5Container(buffer, options) {
  let cfb = null;
  let lenientCfb = null;
  const warnings = [];
  try {
    cfb = CFB.parse(buffer);
  } catch {
    try {
      lenientCfb = parseLenientCfb(buffer);
      warnings.push({ message: "\uC190\uC0C1\uB41C CFB \uCEE8\uD14C\uC774\uB108 \u2014 lenient \uBAA8\uB4DC\uB85C \uBCF5\uAD6C", code: "LENIENT_CFB_RECOVERY" });
    } catch {
      throw new KordocError("CFB \uCEE8\uD14C\uC774\uB108 \uD30C\uC2F1 \uC2E4\uD328 (strict \uBC0F lenient \uBAA8\uB450)");
    }
  }
  const readRawStream = (path) => {
    if (cfb) {
      const entry = CFB.find(cfb, path);
      return entry?.content ? Buffer.from(entry.content) : null;
    }
    return lenientCfb.findStream(path);
  };
  const headerData = readRawStream("/FileHeader");
  if (!headerData) throw new KordocError("FileHeader \uC2A4\uD2B8\uB9BC \uC5C6\uC74C");
  const header = parseFileHeader(headerData);
  if (header.signature !== "HWP Document File") throw new KordocError("HWP \uC2DC\uADF8\uB2C8\uCC98 \uBD88\uC77C\uCE58");
  if (header.flags & FLAG_DRM) throw new KordocError("DRM \uBCF4\uD638\uB41C HWP\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  const encrypted = (header.flags & FLAG_ENCRYPTED) !== 0;
  if (encrypted) {
    if (!options?.password) {
      throw new KordocError("\uC554\uD638\uB85C \uBCF4\uD638\uB41C HWP \uBB38\uC11C\uC785\uB2C8\uB2E4. password \uC635\uC158\uC5D0 \uC5F4\uAE30 \uC554\uD638\uB97C \uC9C0\uC815\uD558\uC138\uC694.");
    }
    assertSupportedEncryptVersion(readEncryptVersion(headerData));
  }
  const password = encrypted ? options.password : void 0;
  const findStream = (path) => {
    const raw = readRawStream(path);
    if (!raw || !password) return raw;
    return decryptPasswordStream(raw, password);
  };
  const compressed = (header.flags & FLAG_COMPRESSED) !== 0;
  const distribution = (header.flags & FLAG_DISTRIBUTION) !== 0;
  if (encrypted) {
    const rawDocInfo = findStream("/DocInfo");
    if (!rawDocInfo) throw new KordocError("DocInfo \uC2A4\uD2B8\uB9BC \uC5C6\uC74C");
    let docInfoData;
    try {
      docInfoData = compressed ? decompressStream(rawDocInfo) : rawDocInfo;
    } catch {
      throw new KordocError("\uBE44\uBC00\uBC88\uD638\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uAC70\uB098 \uC554\uD638\uD654 \uB370\uC774\uD130\uAC00 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
    }
    assertDecryptedDocInfo(docInfoData, readRecords);
  }
  return { cfb, lenientCfb, header, compressed, distribution, encrypted, findStream, warnings };
}
function readHwp5DocInfoRecords(c) {
  try {
    const raw = c.findStream("/DocInfo");
    if (!raw) return null;
    return readRecords(c.compressed ? decompressStream(raw) : raw);
  } catch {
    return null;
  }
}
function readHwp5SectionStreams(c) {
  return c.distribution ? c.cfb ? findViewTextSections(c.cfb, c.compressed) : findViewTextSectionsLenient(c.lenientCfb, c.compressed) : c.encrypted ? findSectionsVia(c.findStream) : c.cfb ? findSections(c.cfb) : findSectionsLenient(c.lenientCfb);
}
function readHwp5SectionRecords(c, sections, warnings) {
  const out = [];
  let totalDecompressed = 0;
  for (let si = 0; si < sections.length; si++) {
    try {
      const data = !c.distribution && c.compressed ? decompressStream(Buffer.from(sections[si])) : Buffer.from(sections[si]);
      totalDecompressed += data.length;
      if (totalDecompressed > MAX_TOTAL_DECOMPRESS) throw new KordocError("\uCD1D \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (decompression bomb \uC758\uC2EC)");
      out.push(readRecords(data));
    } catch (secErr) {
      if (secErr instanceof KordocError) throw secErr;
      out.push(null);
      warnings.push({ page: si + 1, message: `\uC139\uC158 ${si + 1} \uD30C\uC2F1 \uC2E4\uD328: ${secErr instanceof Error ? secErr.message : "\uC54C \uC218 \uC5C6\uB294 \uC624\uB958"}`, code: "PARTIAL_PARSE" });
    }
  }
  return out;
}
function readHwp5BinData(c) {
  const readStream = c.encrypted ? c.findStream : void 0;
  return c.cfb ? collectHwp5BinData(c.cfb.FileIndex, readStream) : collectHwp5BinDataLenient(c.lenientCfb, readStream);
}
function parseHwp5Document(buffer, options) {
  const c = openHwp5Container(buffer, options);
  const { cfb, lenientCfb, compressed, encrypted, findStream, warnings } = c;
  const metadata = {
    version: `${c.header.versionMajor}.x`
  };
  if (cfb) extractHwp5Metadata(cfb, metadata);
  const docInfo = cfb && !encrypted ? parseDocInfoStream(cfb, compressed) : parseDocInfoFromStream(findStream("/DocInfo"), compressed);
  const sections = readHwp5SectionStreams(c);
  if (sections.length === 0) throw new KordocError("\uC139\uC158 \uC2A4\uD2B8\uB9BC\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  const sectionRecords = readHwp5SectionRecords(c, sections, warnings);
  const sectionDetects = sectionRecords.map((r) => r ? detectHwp5SectionPages(r) : null);
  const sectionTableIds = [];
  {
    let base = 0;
    for (const r of sectionRecords) {
      const ix = indexHwp5Tables(r ?? [], base);
      sectionTableIds.push(ix.ids);
      base += ix.count;
    }
  }
  const layoutPages = sectionDetects.length > 0 && sectionDetects.every((d) => d != null && d.usable);
  metadata.pageMode = layoutPages ? "layout" : "section";
  metadata.pageCount = layoutPages ? Math.max(sectionDetects.reduce((sum, d) => sum + (d?.pages ?? 0), 0), 1) : sections.length;
  const pageFilter = options?.pages ? parsePageRange(options.pages, metadata.pageCount) : null;
  if (pageFilter && !layoutPages) {
    warnings.push({ code: "PAGE_BOUNDARY_APPROXIMATE", message: "\uC870\uD310 \uCE90\uC2DC\uAC00 \uC5C6\uC5B4 pages \uD544\uD130\uB97C \uC139\uC158 \uB2E8\uC704 \uADFC\uC0AC\uB85C \uC801\uC6A9\uD588\uC2B5\uB2C8\uB2E4" });
  }
  let bodyBlocks = [];
  const doc = createHwp5DocState();
  doc.keepTrailingEmptyCols = options?.keepTrailingEmptyCols;
  doc.includeFieldPlaceholders = options?.includeFieldPlaceholders;
  let parsedSections = 0;
  let pageBase = 0;
  for (let si = 0; si < sections.length; si++) {
    const records = sectionRecords[si];
    if (!records) continue;
    const detect = sectionDetects[si];
    if (!layoutPages && pageFilter && !pageFilter.has(si + 1)) continue;
    try {
      const sectionBlocks = parseSection(
        records,
        docInfo,
        warnings,
        si + 1,
        doc,
        layoutPages ? { base: pageBase, pageAtPara: detect.pageAtPara } : void 0,
        sectionTableIds[si]
      );
      bodyBlocks.push(...sectionBlocks);
      parsedSections++;
      options?.onProgress?.(parsedSections, sections.length);
    } catch (secErr) {
      if (secErr instanceof KordocError) throw secErr;
      warnings.push({ page: si + 1, message: `\uC139\uC158 ${si + 1} \uD30C\uC2F1 \uC2E4\uD328: ${secErr instanceof Error ? secErr.message : "\uC54C \uC218 \uC5C6\uB294 \uC624\uB958"}`, code: "PARTIAL_PARSE" });
    } finally {
      pageBase += detect.pages;
    }
  }
  if (pageFilter && layoutPages) {
    bodyBlocks = bodyBlocks.filter((b) => b.pageNumber != null && pageFilter.has(b.pageNumber));
  }
  const blocks = [...doc.headerBlocks, ...bodyBlocks, ...doc.footerBlocks];
  const images = cfb ? extractHwp5Images(cfb.FileIndex, blocks, warnings, !pageFilter, encrypted ? findStream : void 0) : extractHwp5ImagesLenient(lenientCfb, blocks, warnings, !pageFilter, encrypted ? findStream : void 0);
  let flatBlocks = flattenLayoutTables(blocks);
  if (options?.layoutTables !== "keep") flatBlocks = unframeLayoutTables(flatBlocks, !!options?.keepTrailingEmptyCols);
  if (options?.dedupeRunningHeaders) {
    const deduped = dedupeRunningHeaders(flatBlocks);
    const removed = flatBlocks.length - deduped.length;
    if (removed > 0) warnings.push({ message: `\uBC18\uBCF5 \uB7EC\uB2DD \uD5E4\uB354 ${removed}\uAC1C \uC81C\uAC70`, code: "HIDDEN_TEXT_FILTERED" });
    flatBlocks = deduped;
  }
  if (docInfo) {
    detectHwp5Headings(flatBlocks, docInfo, doc.tocTexts);
  }
  const outline = flatBlocks.filter((b) => b.type === "heading" && b.level && b.text).map((b) => ({ level: b.level, text: b.text, pageNumber: b.pageNumber }));
  let markdown = blocksToMarkdown(flatBlocks, { tableFormat: options?.tableFormat });
  if (options?.inlineImages && options.images !== false && images.length > 0) {
    try {
      markdown = inlineImagesIntoMarkdown(markdown, images, { compress: true });
    } catch (inlineErr) {
      warnings.push({ message: `\uC774\uBBF8\uC9C0 \uC778\uB77C\uC778 \uC2E4\uD328 \u2014 \uC6D0\uBCF8 \uD30C\uC77C \uCC38\uC870\uB85C \uD3F4\uBC31: ${inlineErr instanceof Error ? inlineErr.message : "\uC54C \uC218 \uC5C6\uB294 \uC624\uB958"}`, code: "SKIPPED_IMAGE" });
    }
  }
  const memos = doc.memos.length ? locateMemoBlocks(flatBlocks, doc.memos) : void 0;
  return { markdown, blocks: flatBlocks, metadata, outline: outline.length > 0 ? outline : void 0, warnings: warnings.length > 0 ? warnings : void 0, images: images.length > 0 ? images : void 0, memos };
}
function parseDocInfoStream(cfb, compressed) {
  try {
    const entry = CFB.find(cfb, "/DocInfo");
    if (!entry?.content) return null;
    const data = compressed ? decompressStream(Buffer.from(entry.content)) : Buffer.from(entry.content);
    const records = readRecords(data);
    return parseDocInfo(records);
  } catch {
    return null;
  }
}
function parseDocInfoFromStream(raw, compressed) {
  if (!raw) return null;
  try {
    const data = compressed ? decompressStream(raw) : raw;
    return parseDocInfo(readRecords(data));
  } catch {
    return null;
  }
}
function detectHwp5Headings(blocks, docInfo, tocTexts) {
  let baseFontSize = 0;
  const sizeFreq = /* @__PURE__ */ new Map();
  for (const b of blocks) {
    if (b.style?.fontSize && b.text) {
      sizeFreq.set(b.style.fontSize, (sizeFreq.get(b.style.fontSize) || 0) + b.text.length);
    }
  }
  let maxWeight = 0;
  for (const [size, weight] of sizeFreq) {
    if (weight > maxWeight) {
      maxWeight = weight;
      baseFontSize = size;
    }
  }
  if (baseFontSize === 0) {
    for (const style of docInfo.styles) {
      const name = (style.nameKo || style.name).toLowerCase();
      if (name.includes("\uBC14\uD0D5") || name.includes("\uBCF8\uBB38") || name === "normal" || name === "body") {
        const cs = docInfo.charShapes[style.charShapeId];
        if (cs?.fontSize > 0) {
          baseFontSize = cs.fontSize / 10;
          break;
        }
      }
    }
  }
  if (baseFontSize <= 0) return;
  for (const block of blocks) {
    if (block.type === "heading") continue;
    if (block.type !== "paragraph" || !block.text || TOC_ENTRY_BLOCKS.has(block) || tocTexts?.has(block.text.trim())) continue;
    const text = block.text.trim();
    if (text.length === 0 || text.length > 200) continue;
    if (/^\d+$/.test(text)) continue;
    let level = 0;
    if (block.style?.fontSize && baseFontSize > 0) {
      const ratio = block.style.fontSize / baseFontSize;
      if (ratio >= HEADING_RATIO_H1) level = 1;
      else if (ratio >= HEADING_RATIO_H2) level = 2;
      else if (ratio >= HEADING_RATIO_H3) level = 3;
    }
    if (/^제\d+[장절편]\s/.test(text) && text.length <= 50) {
      if (level === 0) level = 2;
    } else if (/^제\d+(조의?\d*)\s*[\(（]/.test(text) && text.length <= 80) {
      if (level === 0) level = 3;
    }
    if (level > 0) {
      block.type = "heading";
      block.level = level;
      delete block.spans;
    }
  }
}
var VT_I2 = 2;
var VT_LPSTR = 30;
var VT_LPWSTR = 31;
var VT_FILETIME = 64;
var CODE_PAGE_LABELS = { 949: "euc-kr", 932: "shift_jis", 936: "gbk", 950: "big5", 65001: "utf-8" };
function extractHwp5Metadata(cfb, metadata) {
  try {
    const summaryEntry = CFB.find(cfb, "/HwpSummaryInformation") || CFB.find(cfb, "/SummaryInformation");
    if (!summaryEntry?.content) return;
    const data = Buffer.from(summaryEntry.content);
    if (data.length < 48) return;
    const numSets = data.readUInt32LE(24);
    if (numSets === 0) return;
    const setOffset = data.readUInt32LE(44);
    if (setOffset >= data.length - 8) return;
    const numProps = data.readUInt32LE(setOffset + 4);
    if (numProps === 0 || numProps > 100) return;
    const props = /* @__PURE__ */ new Map();
    for (let i = 0; i < numProps; i++) {
      const entryOffset = setOffset + 8 + i * 8;
      if (entryOffset + 8 > data.length) break;
      const propOffset = setOffset + data.readUInt32LE(entryOffset + 4);
      if (propOffset + 8 <= data.length) props.set(data.readUInt32LE(entryOffset), propOffset);
    }
    const cpAt = props.get(1);
    const codePage = cpAt !== void 0 && data.readUInt32LE(cpAt) === VT_I2 ? data.readUInt16LE(cpAt + 4) : 0;
    const text = (id) => {
      const at = props.get(id);
      return at === void 0 ? void 0 : readPropString(data, at, codePage);
    };
    const time = (id) => {
      const at = props.get(id);
      return at === void 0 ? void 0 : readPropFileTime(data, at);
    };
    const title = text(2), author = text(4), description = text(6) || text(3);
    if (title) metadata.title = title;
    if (author) metadata.author = author;
    if (description) metadata.description = description;
    const keywords = text(5)?.split(/[,;]/).map((k) => k.trim()).filter(Boolean);
    if (keywords?.length) metadata.keywords = keywords;
    const createdAt = time(12), modifiedAt = time(13);
    if (createdAt) metadata.createdAt = createdAt;
    if (modifiedAt) metadata.modifiedAt = modifiedAt;
  } catch {
  }
}
function readPropString(data, at, codePage) {
  const type = data.readUInt32LE(at);
  const unit = type === VT_LPWSTR ? 2 : type === VT_LPSTR ? 1 : 0;
  const count = data.readUInt32LE(at + 4);
  if (!unit || count === 0 || count > 1e4 || at + 8 + count * unit > data.length) return void 0;
  const bytes = data.subarray(at + 8, at + 8 + count * unit);
  let s;
  if (unit === 2 || codePage === 1200) s = bytes.toString("utf16le");
  else {
    const label = CODE_PAGE_LABELS[codePage] ?? (codePage >= 1250 && codePage <= 1258 ? `windows-${codePage}` : "utf-8");
    try {
      s = new TextDecoder(label).decode(bytes);
    } catch {
      s = bytes.toString("utf8");
    }
  }
  const nul = s.indexOf("\0");
  return (nul >= 0 ? s.slice(0, nul) : s).trim() || void 0;
}
function readPropFileTime(data, at) {
  if (data.readUInt32LE(at) !== VT_FILETIME || at + 12 > data.length) return void 0;
  const ticks = data.readBigUInt64LE(at + 4);
  if (ticks === 0n) return void 0;
  return new Date((Number(ticks / 10000000n) - 11644473600) * 1e3).toISOString().replace(".000Z", "Z");
}
function extractHwp5MetadataOnly(buffer) {
  const cfb = CFB.parse(buffer);
  const headerEntry = CFB.find(cfb, "/FileHeader");
  if (!headerEntry?.content) throw new KordocError("FileHeader \uC2A4\uD2B8\uB9BC \uC5C6\uC74C");
  const header = parseFileHeader(Buffer.from(headerEntry.content));
  if (header.signature !== "HWP Document File") throw new KordocError("HWP \uC2DC\uADF8\uB2C8\uCC98 \uBD88\uC77C\uCE58");
  const metadata = {
    version: `${header.versionMajor}.x`
  };
  extractHwp5Metadata(cfb, metadata);
  const sections = findSections(cfb);
  metadata.pageCount = sections.length;
  return metadata;
}
function findViewTextSections(cfb, compressed) {
  const sections = [];
  for (let i = 0; i < MAX_SECTIONS; i++) {
    const entry = CFB.find(cfb, `/ViewText/Section${i}`);
    if (!entry?.content) break;
    try {
      const decrypted = decryptViewText(Buffer.from(entry.content), compressed);
      sections.push({ idx: i, content: decrypted });
    } catch {
      break;
    }
  }
  return sections.sort((a, b) => a.idx - b.idx).map((s) => s.content);
}
function findSectionsVia(read) {
  const sections = [];
  for (let i = 0; i < MAX_SECTIONS; i++) {
    const raw = read(`/BodyText/Section${i}`);
    if (!raw) break;
    sections.push(raw);
  }
  return sections;
}
function findSections(cfb) {
  const sections = [];
  for (let i = 0; i < MAX_SECTIONS; i++) {
    const entry = CFB.find(cfb, `/BodyText/Section${i}`);
    if (!entry?.content) break;
    sections.push({ idx: i, content: Buffer.from(entry.content) });
  }
  if (sections.length === 0 && cfb.FileIndex) {
    for (const entry of cfb.FileIndex) {
      if (sections.length >= MAX_SECTIONS) break;
      if (entry.name?.startsWith("Section") && entry.content) {
        const idx = parseInt(entry.name.replace("Section", ""), 10) || 0;
        sections.push({ idx, content: Buffer.from(entry.content) });
      }
    }
  }
  return sections.sort((a, b) => a.idx - b.idx).map((s) => s.content);
}
function findSectionsLenient(lcfb) {
  const sections = [];
  let totalBytes = 0;
  for (let i = 0; i < MAX_SECTIONS; i++) {
    const raw = lcfb.findStream(`/BodyText/Section${i}`) ?? lcfb.findStream(`Section${i}`);
    if (!raw) break;
    totalBytes += raw.length;
    if (totalBytes > MAX_TOTAL_DECOMPRESS) throw new KordocError("\uCD1D \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (decompression bomb \uC758\uC2EC)");
    sections.push({ idx: i, content: raw });
  }
  if (sections.length === 0) {
    for (const e of lcfb.entries()) {
      if (sections.length >= MAX_SECTIONS) break;
      if (e.name.startsWith("Section")) {
        const idx = parseInt(e.name.replace("Section", ""), 10) || 0;
        const raw = lcfb.findStream(e.name);
        if (raw) {
          totalBytes += raw.length;
          if (totalBytes > MAX_TOTAL_DECOMPRESS) throw new KordocError("\uCD1D \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (decompression bomb \uC758\uC2EC)");
          sections.push({ idx, content: raw });
        }
      }
    }
  }
  return sections.sort((a, b) => a.idx - b.idx).map((s) => s.content);
}
function findViewTextSectionsLenient(lcfb, compressed) {
  const sections = [];
  let totalDecompressed = 0;
  for (let i = 0; i < MAX_SECTIONS; i++) {
    const raw = lcfb.findStream(`/ViewText/Section${i}`) ?? lcfb.findStream(`Section${i}`);
    if (!raw) break;
    try {
      const content = decryptViewText(raw, compressed);
      totalDecompressed += content.length;
      if (totalDecompressed > MAX_TOTAL_DECOMPRESS) throw new KordocError("\uCD1D \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (decompression bomb \uC758\uC2EC)");
      sections.push({ idx: i, content });
    } catch {
      break;
    }
  }
  return sections.sort((a, b) => a.idx - b.idx).map((s) => s.content);
}

export {
  locateMemoBlocks,
  memosMarkdown,
  detectImageMime,
  resolveImageBlocks,
  indexHwp5Tables,
  formatNumber,
  INLINE_TABLE_MARK,
  emitParagraphBlocks,
  blocksPlainText,
  cellTextFromBlocks,
  buildAddressedTable,
  unfilledClickHereGuide,
  isClickHereGuideText,
  hasRealStrike,
  hasRealUnderline,
  openHwp5Container,
  readHwp5DocInfoRecords,
  readHwp5SectionStreams,
  readHwp5SectionRecords,
  readHwp5BinData,
  parseHwp5Document,
  extractHwp5MetadataOnly
};
