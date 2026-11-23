import {
  TOC_LEADER
} from "./chunk-63UKHBUV.js";
import {
  KordocError
} from "./chunk-CEYITKNO.js";

// src/hwp5/record.ts
import { inflateRawSync, inflateSync } from "./node-shims.js";
var TAG_PARA_HEADER = 66;
var TAG_PARA_TEXT = 67;
var TAG_CHAR_SHAPE = 68;
var TAG_PARA_LINE_SEG = 69;
var TAG_CTRL_HEADER = 71;
var TAG_LIST_HEADER = 72;
var TAG_MEMO_LIST = 93;
var TAG_FOOTNOTE_SHAPE = 74;
var TAG_TABLE = 77;
var TAG_SHAPE_COMPONENT = 76;
var TAG_SHAPE_COMPONENT_PICTURE = 85;
var TAG_SHAPE_COMPONENT_CONTAINER = 86;
var TAG_CTRL_DATA = 87;
var TAG_EQEDIT = 88;
var TAG_ID_MAPPINGS = 17;
var TAG_BORDER_FILL = 20;
var TAG_BIN_DATA = 18;
var TAG_FACE_NAME = 19;
var TAG_DOC_CHAR_SHAPE = 21;
var TAG_NUMBERING = 23;
var TAG_BULLET = 24;
var TAG_DOC_PARA_SHAPE = 25;
var TAG_DOC_STYLE = 26;
var CHAR_LINE = 0;
var CHAR_SECTION_BREAK = 10;
var CHAR_PARA = 13;
var CHAR_TAB = 9;
var CHAR_HYPHEN = 24;
var CHAR_NBSP = 30;
var CHAR_FIXED_WIDTH = 31;
var FLAG_COMPRESSED = 1 << 0;
var FLAG_ENCRYPTED = 1 << 1;
var FLAG_DISTRIBUTION = 1 << 2;
var FLAG_DRM = 1 << 4;
var FLAG_TRACK_CHANGES = 1 << 14;
var MAX_RECORDS = 5e5;
function readRecords(data) {
  const records = [];
  let offset = 0;
  while (offset + 4 <= data.length && records.length < MAX_RECORDS) {
    const header = data.readUInt32LE(offset);
    offset += 4;
    const tagId = header & 1023;
    const level = header >> 10 & 1023;
    let size = header >> 20 & 4095;
    if (size === 4095) {
      if (offset + 4 > data.length) break;
      size = data.readUInt32LE(offset);
      offset += 4;
    }
    if (offset + size > data.length) break;
    records.push({ tagId, level, size, data: data.subarray(offset, offset + size) });
    offset += size;
  }
  return records;
}
var MAX_DECOMPRESS_SIZE = 100 * 1024 * 1024;
function decompressStream(data) {
  const opts = { maxOutputLength: MAX_DECOMPRESS_SIZE };
  if (data.length >= 2 && data[0] === 120) {
    try {
      return inflateSync(data, opts);
    } catch {
    }
  }
  return inflateRawSync(data, opts);
}
function parseFileHeader(data) {
  if (data.length < 40) throw new KordocError("FileHeader\uAC00 \uB108\uBB34 \uC9E7\uC2B5\uB2C8\uB2E4 (\uCD5C\uC18C 40\uBC14\uC774\uD2B8)");
  const sig = data.subarray(0, 32).toString("utf8").replace(/\0+$/, "");
  return {
    signature: sig,
    versionMajor: data[35],
    flags: data.readUInt32LE(36)
  };
}
function readHwpString(data, offset) {
  if (offset + 2 > data.length) return { value: "", next: data.length };
  const len = data.readUInt16LE(offset);
  const start = offset + 2;
  const end = start + len * 2;
  if (len === 0 || end > data.length) return { value: "", next: start };
  return { value: data.subarray(start, end).toString("utf16le"), next: end };
}
function fileTimeText(low, high) {
  const d = new Date(Number((BigInt(high) * 2n ** 32n + BigInt(low)) / 10000n) - 116444736e5);
  const p2 = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}Z`;
}
function parseDocInfo(records) {
  const charShapes = [];
  const paraShapes = [];
  const styles = [];
  const binData = [];
  const numberings = [];
  const bullets = [];
  const borderEdges = [];
  for (const rec of records) {
    if (rec.tagId === TAG_BORDER_FILL) {
      const seen = (k) => {
        const o = 2 + 6 * k;
        return rec.data.length >= o + 6 && rec.data[o] !== 0 && (rec.data.readUInt32LE(o + 2) & 16777215) !== 16777215;
      };
      borderEdges.push({ l: seen(0), r: seen(1), t: seen(2), b: seen(3) });
    }
    if (rec.tagId === TAG_DOC_PARA_SHAPE && rec.data.length >= 4) {
      const attr1 = rec.data.readUInt32LE(0);
      const headType = attr1 >>> 23 & 3;
      const paraLevel = attr1 >>> 25 & 7;
      const numberingId = rec.data.length >= 32 ? rec.data.readUInt16LE(30) : 0;
      paraShapes.push({ headType, paraLevel, numberingId });
    }
    if (rec.tagId === TAG_BIN_DATA && rec.data.length >= 2) {
      const attr = rec.data.readUInt16LE(0);
      const typeBits = attr & 15;
      if (typeBits === 0) {
        binData.push({ kind: "link", storageId: 0, extension: "" });
      } else {
        const storageId = rec.data.length >= 4 ? rec.data.readUInt16LE(2) : 0;
        const { value: extension } = readHwpString(rec.data, 4);
        binData.push({ kind: typeBits === 2 ? "storage" : "embed", storageId, extension });
      }
    }
    if (rec.tagId === TAG_NUMBERING && rec.data.length >= 14) {
      const levelFormats = [];
      const numberFormats = [];
      const startNumbers = [1, 1, 1, 1, 1, 1, 1];
      let offset = 0;
      for (let level = 0; level < 7; level++) {
        if (offset + 12 > rec.data.length) {
          levelFormats.push("");
          numberFormats.push(0);
          continue;
        }
        const attr = rec.data.readUInt32LE(offset);
        numberFormats.push(attr >>> 5 & 15);
        offset += 12;
        const { value, next } = readHwpString(rec.data, offset);
        levelFormats.push(value);
        offset = next;
      }
      let baseStart = 1;
      if (offset + 2 <= rec.data.length) {
        baseStart = rec.data.readUInt16LE(offset) || 1;
        offset += 2;
      }
      for (let level = 0; level < 7; level++) {
        if (offset + 4 <= rec.data.length) {
          startNumbers[level] = rec.data.readUInt32LE(offset) || 1;
          offset += 4;
        } else {
          startNumbers[level] = baseStart;
        }
      }
      numberings.push({ levelFormats, numberFormats, startNumbers });
    }
    if (rec.tagId === TAG_BULLET && rec.data.length >= 14) {
      const code = rec.data.readUInt16LE(12);
      bullets.push({ char: code > 0 ? String.fromCharCode(code) : "\u2022" });
    }
    if (rec.tagId === TAG_DOC_CHAR_SHAPE && rec.data.length >= 18) {
      if (rec.data.length >= 50) {
        const fontSize = rec.data.readUInt32LE(42);
        const attrFlags = rec.data.readUInt32LE(46);
        charShapes.push({ fontSize, attrFlags });
      } else {
        charShapes.push({ fontSize: 0, attrFlags: 0 });
      }
    }
    if (rec.tagId === TAG_DOC_STYLE && rec.data.length >= 8) {
      try {
        let offset = 0;
        const nameLen = rec.data.readUInt16LE(offset);
        offset += 2;
        const nameBytes = nameLen * 2;
        const name = nameBytes > 0 && offset + nameBytes <= rec.data.length ? rec.data.subarray(offset, offset + nameBytes).toString("utf16le") : "";
        offset += nameBytes;
        let nameKo = "";
        if (offset + 2 <= rec.data.length) {
          const nameKoLen = rec.data.readUInt16LE(offset);
          offset += 2;
          const nameKoBytes = nameKoLen * 2;
          if (nameKoBytes > 0 && offset + nameKoBytes <= rec.data.length) {
            nameKo = rec.data.subarray(offset, offset + nameKoBytes).toString("utf16le");
          }
          offset += nameKoBytes;
        }
        const type = offset < rec.data.length ? rec.data.readUInt8(offset) : 0;
        offset += 1;
        offset += 1;
        offset += 2;
        const paraShapeId = offset + 2 <= rec.data.length ? rec.data.readUInt16LE(offset) : 0;
        offset += 2;
        const charShapeId = offset + 2 <= rec.data.length ? rec.data.readUInt16LE(offset) : 0;
        styles.push({ name, nameKo, charShapeId, paraShapeId, type });
      } catch {
      }
    }
  }
  return { charShapes, paraShapes, styles, binData, numberings, bullets, borderEdges };
}
var LITERAL_DOLLAR_MARK = "\uFDD0";
var LITERAL_LT_MARK = "\uFDD1";
var LITERAL_LT_TAG = /\uFDD1(?=\/?(?:u|sup|sub)>)/g;
function resolveLiteralLt(text) {
  return text.includes(LITERAL_LT_MARK) ? text.replace(LITERAL_LT_TAG, "\\<").replaceAll(LITERAL_LT_MARK, "<") : text;
}
function createParaTextState() {
  return { text: "", ctrlIdx: 0, fieldStack: [], fieldRanges: [] };
}
function extractText(data) {
  return extractTextWithControls(data);
}
function extractTextWithControls(data, resolveControl) {
  const state = createParaTextState();
  appendParaText(state, data, resolveControl ? (_idx, id) => resolveControl(ctrlIdToDiskAscii(id)) : void 0);
  return state.text;
}
function ctrlIdToDiskAscii(id) {
  return String.fromCharCode(id & 255, id >>> 8 & 255, id >>> 16 & 255, id >>> 24 & 255);
}
var HANCOM_FOLDED_PUA_START = 40960;
var HANCOM_FOLDED_PUA_END = 42124;
var HANCOM_FOLDED_PUA_SHIFT = 983040 - 40960;
function isExtendedOnlyCtrlChar(ch) {
  return ch >= 1 && ch <= 3 || ch >= 11 && ch <= 12 || ch >= 14 && ch <= 18 || ch >= 21 && ch <= 23;
}
function appendParaText(state, data, resolveControl) {
  let result = "";
  let i = 0;
  const wbase = state.wpos ?? 0;
  const setScript = (want) => {
    const cur = state.script ?? null;
    if (cur === want) return;
    if (cur) result += `</${cur}>`;
    if (want) result += `<${want}>`;
    state.script = want;
  };
  if (state.loneHighAt !== void 0) {
    const lo = data.length >= 2 ? data.readUInt16LE(0) : 0;
    if (lo >= 56320 && lo <= 57343 && state.loneHighAt === state.text.length - 1) {
      state.text = state.text.slice(0, -1) + String.fromCharCode(state.loneHigh, lo);
      i = 2;
    }
    state.loneHighAt = void 0;
  }
  const base = state.text.length;
  const resolveAt = (byteOffset, extended) => {
    const ctrlId = data.readUInt32LE(byteOffset);
    const idx = extended ? state.ctrlIdx : -1;
    const replacement = resolveControl?.(idx, ctrlId);
    if (replacement) result += replacement;
    if (extended) state.ctrlIdx++;
  };
  while (i + 1 < data.length) {
    const ch = data.readUInt16LE(i);
    const script = state.scriptAt ? ch >= 32 ? state.scriptAt(wbase + i / 2) : null : void 0;
    if (script !== void 0 && state.script && state.script !== script) setScript(null);
    if (state.emphAt && ch >= 32) {
      const key = state.emphAt(wbase + i / 2), runs = state.emphRuns ??= [];
      if (runs.length === 0 || runs[runs.length - 1][1] !== key) runs.push([base + result.length, key]);
    }
    if (script !== void 0) setScript(script);
    i += 2;
    switch (ch) {
      // ── char 타입 (2바이트만, 확장 데이터 없음) ──
      case CHAR_LINE:
        result += "\n";
        break;
      case CHAR_SECTION_BREAK: {
        if (i + 16 <= data.length && data.readUInt16LE(i) === 11) {
          resolveAt(i + 2, true);
          i += 16;
          break;
        }
        result += "\n";
        break;
      }
      case CHAR_PARA:
        break;
      // 문단 끝
      // 하이픈(24)은 한컴이 그리지 않는다 — 한컴 PDF·rhwp export-hwpx 모두 "60g/㎡"(licbyl2 17855137,
      // 전 코퍼스 유일 출현). 실렌더가 진실이므로 방출하지 않는다 (v4.12.3, 종전 "-")
      case CHAR_HYPHEN:
        break;
      case CHAR_NBSP:
        result += "\xA0";
        break;
      // 진짜 NBSP
      case CHAR_FIXED_WIDTH:
        result += " ";
        break;
      // 고정폭 공백
      // ── inline 타입 (2바이트 + 14바이트 확장) ──
      // 확장 u16[7] 중 [2] 의 하위 바이트 = 채움 모양(0 없음·3 점선 …), 상위 = 탭 종류+1 (rhwp tab_extended 실측).
      // 채움 탭도 보통 탭 — 채움선은 글이 아니고 뒤 글(목차 쪽 번호 등)은 남긴다 (HWPX section-walker "tab" 과 같은 정책)
      // 본문 파서(tocLeaders)는 목차 항목 판정까지 채움 탭을 TOC_LEADER 표지로 받는다 (#121)
      case CHAR_TAB:
        result += state.tocLeaders && i + 6 <= data.length && (data.readUInt16LE(i + 4) & 255) !== 0 ? TOC_LEADER : "	";
        if (i + 14 <= data.length) i += 14;
        break;
      default:
        if (ch >= 1 && ch <= 31) {
          const isExtended = isExtendedOnlyCtrlChar(ch);
          const isInline = ch >= 4 && ch <= 9 || ch >= 19 && ch <= 20;
          if ((isExtended || isInline) && i + 14 <= data.length) {
            if (ch === 3) {
              state.fieldStack.push({ start: base + result.length, ctrlIdx: state.ctrlIdx });
            } else if (ch === 4) {
              const open = state.fieldStack.pop();
              if (open) {
                state.fieldRanges.push({ start: open.start, end: base + result.length, ctrlIdx: open.ctrlIdx });
              }
            }
            resolveAt(i, isExtended);
            i += 14;
          }
        } else if (ch >= 32) {
          if (ch >= HANCOM_FOLDED_PUA_START && ch <= HANCOM_FOLDED_PUA_END) {
            result += String.fromCodePoint(ch + HANCOM_FOLDED_PUA_SHIFT);
            break;
          }
          if (ch >= 55296 && ch <= 56319 && i + 1 < data.length) {
            const lo = data.readUInt16LE(i);
            if (lo >= 56320 && lo <= 57343) {
              i += 2;
              const codePoint = (ch - 55296 << 10) + (lo - 56320) + 65536;
              result += String.fromCodePoint(codePoint);
              break;
            }
          }
          if (ch >= 55296 && ch <= 57343) {
            result += "\u25A1";
            if (ch <= 56319 && i >= data.length) {
              state.loneHigh = ch;
              state.loneHighAt = base + result.length - 1;
            }
            break;
          }
          result += !state.dollarMark ? String.fromCharCode(ch) : ch === 36 ? LITERAL_DOLLAR_MARK : ch === 60 ? LITERAL_LT_MARK : String.fromCharCode(ch);
        }
        break;
    }
  }
  if (state.scriptAt) setScript(null);
  state.wpos = wbase + Math.floor(data.length / 2);
  state.text += result;
}
function extractEquationText(data) {
  if (data.length < 6) return null;
  const scriptLength = data.readUInt16LE(4);
  const scriptStart = 6;
  const scriptEnd = scriptStart + scriptLength * 2;
  if (scriptLength <= 0 || scriptEnd > data.length) return null;
  const equation = data.subarray(scriptStart, scriptEnd).toString("utf16le").replace(/\0+/g, "").trim();
  return equation || null;
}

export {
  TAG_PARA_HEADER,
  TAG_PARA_TEXT,
  TAG_CHAR_SHAPE,
  TAG_PARA_LINE_SEG,
  TAG_CTRL_HEADER,
  TAG_LIST_HEADER,
  TAG_MEMO_LIST,
  TAG_FOOTNOTE_SHAPE,
  TAG_TABLE,
  TAG_SHAPE_COMPONENT,
  TAG_SHAPE_COMPONENT_PICTURE,
  TAG_SHAPE_COMPONENT_CONTAINER,
  TAG_CTRL_DATA,
  TAG_EQEDIT,
  TAG_ID_MAPPINGS,
  TAG_FACE_NAME,
  TAG_DOC_CHAR_SHAPE,
  TAG_DOC_PARA_SHAPE,
  FLAG_COMPRESSED,
  FLAG_ENCRYPTED,
  FLAG_DISTRIBUTION,
  FLAG_DRM,
  FLAG_TRACK_CHANGES,
  readRecords,
  decompressStream,
  parseFileHeader,
  fileTimeText,
  parseDocInfo,
  LITERAL_DOLLAR_MARK,
  LITERAL_LT_MARK,
  resolveLiteralLt,
  createParaTextState,
  extractText,
  isExtendedOnlyCtrlChar,
  appendParaText,
  extractEquationText
};
