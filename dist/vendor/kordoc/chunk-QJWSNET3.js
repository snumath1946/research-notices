import {
  loadSharp,
  rasterizePageSvg
} from "./chunk-NRHDHCJN.js";
import {
  assemblePageSvgs,
  escapeXml,
  renderHwpxPages,
  renderSectionRoots
} from "./chunk-OE76DPYB.js";
import {
  DEFAULT_PARA_GEOM,
  createXmlParser,
  hwpFaceToCssStack
} from "./chunk-N4WIRSNW.js";
import {
  detectImageMime,
  indexHwp5Tables,
  openHwp5Container,
  readHwp5BinData,
  readHwp5DocInfoRecords,
  readHwp5SectionRecords,
  readHwp5SectionStreams
} from "./chunk-AHJOET62.js";
import {
  TAG_CHAR_SHAPE,
  TAG_CTRL_HEADER,
  TAG_DOC_CHAR_SHAPE,
  TAG_DOC_PARA_SHAPE,
  TAG_FACE_NAME,
  TAG_ID_MAPPINGS,
  TAG_LIST_HEADER,
  TAG_PARA_HEADER,
  TAG_PARA_LINE_SEG,
  TAG_PARA_TEXT,
  TAG_SHAPE_COMPONENT,
  TAG_SHAPE_COMPONENT_PICTURE,
  TAG_TABLE,
  isExtendedOnlyCtrlChar,
  parseDocInfo
} from "./chunk-RCFCHOMY.js";
import {
  parsePageRange
} from "./chunk-W5CMIZUB.js";
import {
  detectFormat,
  detectZipFormat
} from "./chunk-YZ3IKQLX.js";
import {
  blocksToMarkdown
} from "./chunk-ZMLZVD3J.js";
import {
  mapPuaText
} from "./chunk-RJCXOE4N.js";
import {
  KordocError,
  escapeHtml,
  toArrayBuffer
} from "./chunk-CEYITKNO.js";

// src/render/hwp5-scene.ts
var TAG_BORDER_FILL = 20;
var TAG_PAGE_DEF = 73;
var TAG_SHAPE_COMPONENT_LINE = 78;
var TAG_SHAPE_COMPONENT_POLYGON = 82;
var TAG_SHAPE_COMPONENT_CURVE = 83;
function cid(s) {
  return (s.charCodeAt(0) << 24 | s.charCodeAt(1) << 16 | s.charCodeAt(2) << 8 | s.charCodeAt(3)) >>> 0;
}
function swap32(id) {
  return ((id & 255) << 24 | (id >>> 8 & 255) << 16 | (id >>> 16 & 255) << 8 | id >>> 24 & 255) >>> 0;
}
var CTRL_TBL = cid("tbl ");
var CTRL_GSO = cid("gso ");
var CTRL_SECD = cid("secd");
var CTRL_COLD = cid("cold");
var CTRL_EQED = cid("eqed");
var CHID_PIC = cid("$pic");
var CHID_REC = cid("$rec");
var CHID_LIN = cid("$lin");
var CHID_ELL = cid("$ell");
var CHID_POL = cid("$pol");
var CHID_CUR = cid("$cur");
var CHID_ARC = cid("$arc");
var CHID_CON = cid("$con");
var KNOWN = /* @__PURE__ */ new Set([CTRL_TBL, CTRL_GSO, CTRL_SECD, CTRL_COLD, CTRL_EQED, CHID_PIC, CHID_REC, CHID_LIN, CHID_ELL, CHID_POL, CHID_CUR, CHID_ARC, CHID_CON]);
function normId(raw) {
  if (KNOWN.has(raw)) return raw;
  const sw = swap32(raw);
  return KNOWN.has(sw) ? sw : raw;
}
function colorHex(c) {
  if (c >>> 24 !== 0) return null;
  const h = (v) => v.toString(16).padStart(2, "0").toUpperCase();
  return `#${h(c & 255)}${h(c >>> 8 & 255)}${h(c >>> 16 & 255)}`;
}
var BORDER_WIDTH_MM = [0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 1, 1.5, 2, 3, 4, 5];
var BORDER_TYPE = ["NONE", "SOLID", "DASH", "DOT", "DASH_DOT", "DASH_DOT_DOT", "LONG_DASH", "CIRCLE", "DOUBLE_SLIM", "SLIM_THICK", "THICK_SLIM", "SLIM_THICK_SLIM", "WAVE", "DOUBLE_WAVE", "THICK_3D", "THICK_3D_LIFTED", "3D", "3D_LIFTED"];
var MM_TO_PT = 2.834645;
function borderEdge(d, o) {
  const type = d[o];
  if (type === 0) return void 0;
  const mm = BORDER_WIDTH_MM[d[o + 1]] ?? 0.12;
  return { type: BORDER_TYPE[type] ?? "SOLID", widthPt: mm * MM_TO_PT, color: colorHex(d.readUInt32LE(o + 2)) ?? "#000000" };
}
function borderFillOf(d) {
  const bf = {};
  if (d.length < 26) return bf;
  const l = borderEdge(d, 2), r = borderEdge(d, 8), t = borderEdge(d, 14), b = borderEdge(d, 20);
  if (l) bf.left = l;
  if (r) bf.right = r;
  if (t) bf.top = t;
  if (b) bf.bottom = b;
  if (d.length >= 40) {
    const fillType = d.readUInt32LE(32);
    if (fillType & 1) {
      const bg = colorHex(d.readUInt32LE(36));
      if (bg) bf.fill = bg;
    }
  }
  return bf;
}
function readFaceName(d) {
  if (d.length < 3) return "";
  const len = d.readUInt16LE(1);
  const end = 3 + len * 2;
  return end <= d.length ? d.subarray(3, end).toString("utf16le") : "";
}
var PARA_ALIGNS = ["JUSTIFY", "LEFT", "RIGHT", "CENTER", "DISTRIBUTE", "DISTRIBUTE_SPACE"];
var LINE_SPACING_TYPES = ["PERCENT", "FIXED", "BETWEEN_LINES", "AT_LEAST"];
function buildHwp5RenderStyles(records) {
  const idm = records.find((r) => r.tagId === TAG_ID_MAPPINGS);
  const hangulCount = idm && idm.data.length >= 8 ? idm.data.readUInt32LE(4) : Number.POSITIVE_INFINITY;
  const faces = [];
  for (const r of records) {
    if (r.tagId !== TAG_FACE_NAME) continue;
    if (faces.length >= hangulCount) break;
    faces.push(readFaceName(r.data));
  }
  const charPr = /* @__PURE__ */ new Map();
  let ci = 0;
  for (const r of records) {
    if (r.tagId !== TAG_DOC_CHAR_SHAPE) continue;
    const d = r.data;
    const id = String(ci++);
    if (d.length < 50) {
      charPr.set(id, { height: 1e3, bold: false, italic: false, underline: false, ratio: 100, spacing: 0 });
      continue;
    }
    const face = faces[d.readUInt16LE(0)];
    const rel = d[28] || 100;
    const attr = d.readUInt32LE(46);
    const color = d.length >= 56 ? colorHex(d.readUInt32LE(52)) : null;
    const shade = d.length >= 64 ? colorHex(d.readUInt32LE(60)) : null;
    charPr.set(id, {
      height: Math.max(100, Math.round(d.readInt32LE(42) * rel / 100)),
      bold: (attr & 2) !== 0,
      italic: (attr & 1) !== 0,
      underline: (attr >>> 2 & 3) !== 0,
      ratio: d[14] || 100,
      spacing: d.readInt8(21),
      ...color && color !== "#000000" ? { color } : {},
      ...shade && shade !== "#FFFFFF" ? { shade } : {},
      ...face ? { fontFamily: hwpFaceToCssStack(face), face } : {}
    });
  }
  const paraAlign = /* @__PURE__ */ new Map();
  const paraGeom = /* @__PURE__ */ new Map();
  let pi = 0;
  for (const r of records) {
    if (r.tagId !== TAG_DOC_PARA_SHAPE) continue;
    const d = r.data;
    const id = String(pi++);
    if (d.length < 28) {
      paraAlign.set(id, "JUSTIFY");
      paraGeom.set(id, { ...DEFAULT_PARA_GEOM });
      continue;
    }
    const attr1 = d.readUInt32LE(0);
    paraAlign.set(id, PARA_ALIGNS[attr1 >>> 2 & 7] ?? "JUSTIFY");
    paraGeom.set(id, {
      // 새 꼴 레코드(54바이트+)는 줄간격 종류가 속성3 아래 5비트다 — 속성1 아래 2비트는 옛 자리표라 "최소"(3)가 비율로 읽혀
      // hwpunit 값이 % 가 됐다(변환기 header.ts 와 같은 규칙)
      lineSpacingType: LINE_SPACING_TYPES[d.length >= 54 ? d.readUInt32LE(46) & 31 : attr1 & 3] ?? "PERCENT",
      lineSpacingValue: d.length >= 54 ? d.readUInt32LE(50) : d.readInt32LE(24),
      marginLeft: d.readInt32LE(4),
      marginRight: d.readInt32LE(8),
      marginIntent: d.readInt32LE(12),
      spaceBefore: d.readInt32LE(16),
      spaceAfter: d.readInt32LE(20)
    });
  }
  const borderFill = /* @__PURE__ */ new Map();
  let bi = 0;
  for (const r of records) if (r.tagId === TAG_BORDER_FILL) borderFill.set(String(++bi), borderFillOf(r.data));
  const pnStyle = parseDocInfo(records).styles.find((st) => [st.name, st.nameKo].some((n) => n === "\uCABD \uBC88\uD638" || n === "Page Number"));
  return { charPr, paraAlign, paraGeom, borderFill, ...pnStyle ? { pageNumCharPr: String(pnStyle.charShapeId) } : {} };
}
var VREL = ["PAPER", "PAGE", "PARA", "PARA"];
var HREL = ["PAPER", "PAGE", "COLUMN", "PARA"];
var VALIGN = ["TOP", "CENTER", "BOTTOM", "TOP", "BOTTOM"];
var HALIGN = ["LEFT", "CENTER", "RIGHT", "LEFT", "RIGHT"];
var WRAP = ["SQUARE", "TOP_AND_BOTTOM", "BEHIND_TEXT", "IN_FRONT_OF_TEXT"];
function objCommon(d) {
  if (d.length < 36) return { tac: true, wrap: "SQUARE", w: 0, h: 0, posXml: `<hp:sz width="0" height="0"/><hp:pos treatAsChar="1" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>` };
  const a = d.readUInt32LE(4);
  const tac = (a & 1) !== 0;
  const w = d.readUInt32LE(16), h = d.readUInt32LE(20);
  const posXml = `<hp:sz width="${w}" height="${h}"/><hp:pos treatAsChar="${tac ? 1 : 0}" vertRelTo="${VREL[a >>> 3 & 3]}" horzRelTo="${HREL[a >>> 8 & 3]}" vertAlign="${VALIGN[a >>> 5 & 7] ?? "TOP"}" horzAlign="${HALIGN[a >>> 10 & 7] ?? "LEFT"}" vertOffset="${d.readInt32LE(8)}" horzOffset="${d.readInt32LE(12)}"/><hp:outMargin left="${d.readUInt16LE(28)}" right="${d.readUInt16LE(30)}" top="${d.readUInt16LE(32)}" bottom="${d.readUInt16LE(34)}"/>`;
  return { tac, wrap: WRAP[a >>> 21 & 7] ?? "SQUARE", w, h, posXml };
}
var FOLD_START = 40960;
var FOLD_END = 42124;
var FOLD_SHIFT = 983040 - 40960;
function textChar(ch) {
  if (ch >= FOLD_START && ch <= FOLD_END) {
    const mapped = mapPuaText(String.fromCodePoint(ch + FOLD_SHIFT));
    return /[\u{F0000}-\u{FFFFF}]/u.test(mapped) ? "" : mapped;
  }
  if (ch === 65534 || ch === 65535 || ch >= 55296 && ch <= 57343) return "\uFFFD";
  return String.fromCharCode(ch);
}
function paragraphsXml(records, start, end, level, ctx, depth) {
  if (depth > 16) return "";
  let out = "";
  let i = start;
  while (i < end) {
    const r = records[i];
    if (r.tagId === TAG_PARA_HEADER && r.level === level) {
      let j = i + 1;
      while (j < end && records[j].level > level) j++;
      out += paragraphXml(records, i, j, level, ctx, depth);
      i = j;
    } else i++;
  }
  return out;
}
function paragraphXml(records, i, j, level, ctx, depth) {
  const hdr = records[i];
  const paraShapeId = hdr.data.length >= 10 ? hdr.data.readUInt16LE(8) : 0;
  const texts = [];
  const shapes = [];
  const segs = [];
  const ctrls = [];
  let k = i + 1;
  while (k < j) {
    const r = records[k];
    if (r.level === level + 1) {
      if (r.tagId === TAG_PARA_TEXT) texts.push(r.data);
      else if (r.tagId === TAG_CHAR_SHAPE) {
        for (let o2 = 0; o2 + 8 <= r.data.length; o2 += 8) shapes.push([r.data.readUInt32LE(o2), r.data.readUInt32LE(o2 + 4)]);
      } else if (r.tagId === TAG_PARA_LINE_SEG) segs.push(r.data);
      else if (r.tagId === TAG_CTRL_HEADER && r.data.length >= 4) {
        let e = k + 1;
        while (e < j && records[e].level > level + 1) e++;
        ctrls.push({ idx: k, id: normId(r.data.readUInt32LE(0)), start: k + 1, end: e });
        k = e;
        continue;
      }
    }
    k++;
  }
  const text = texts.length === 1 ? texts[0] : Buffer.concat(texts);
  const ctrlElement = (ctrlIdx2, rawId) => {
    const id = normId(rawId);
    let c = ctrls[ctrlIdx2];
    if (!c || c.used || c.id !== id) c = ctrls.find((x) => !x.used && x.id === id);
    if (!c) return "<hp:ctrl/>";
    c.used = true;
    switch (c.id) {
      case CTRL_TBL:
        return tableXml(records, c, level, ctx, depth);
      case CTRL_GSO:
        return gsoXml(records, c, level, ctx, depth);
      case CTRL_SECD:
        return secPrXml(records, c);
      case CTRL_COLD: {
        const a = records[c.idx].data.length >= 8 ? records[c.idx].data.readUInt32LE(4) : 0;
        return `<hp:colPr colCount="${Math.max(1, a >>> 2 & 255)}"/>`;
      }
      case CTRL_EQED: {
        const oc = objCommon(records[c.idx].data);
        return `<hp:equation textWrap="${oc.wrap}">${oc.posXml}</hp:equation>`;
      }
      default:
        return "<hp:ctrl/>";
    }
  };
  const divideSort = hdr.data.length >= 12 ? hdr.data.readUInt8(11) : 0;
  const breaks = `${divideSort & 4 ? ` pageBreak="1"` : ""}${divideSort & 8 ? ` columnBreak="1"` : ""}`;
  let out = `<hp:p paraPrIDRef="${paraShapeId}" styleIDRef="0"${breaks}>`;
  let shapeIdx = 0;
  let run = [];
  let textBuf = "";
  const flushText = () => {
    if (textBuf) {
      run.push(`<hp:t>${escapeXml(textBuf)}</hp:t>`);
      textBuf = "";
    }
  };
  const openRun = (id) => {
    out += `<hp:run charPrIDRef="${id}">`;
  };
  const closeRun = () => {
    flushText();
    out += run.join("") + "</hp:run>";
    run = [];
  };
  openRun(shapes[0]?.[1] ?? 0);
  let pos = 0, ctrlIdx = 0, o = 0;
  const switchShape = () => {
    while (shapeIdx + 1 < shapes.length && pos >= shapes[shapeIdx + 1][0]) {
      shapeIdx++;
      closeRun();
      openRun(shapes[shapeIdx][1]);
    }
  };
  while (o + 1 < text.length) {
    switchShape();
    const ch = text.readUInt16LE(o);
    o += 2;
    if (ch === 13) break;
    if (ch >= 32) {
      if (ch >= 55296 && ch <= 56319 && o + 1 < text.length) {
        const lo = text.readUInt16LE(o);
        if (lo >= 56320 && lo <= 57343) {
          textBuf += String.fromCharCode(ch, lo);
          o += 2;
          pos += 2;
          continue;
        }
      }
      textBuf += textChar(ch);
      pos++;
      continue;
    }
    switch (ch) {
      case 9:
        flushText();
        run.push("<hp:tab/>");
        o += 14;
        pos += 8;
        break;
      case 10: {
        flushText();
        run.push("<hp:lineBreak/>");
        pos++;
        if (o + 16 <= text.length && text.readUInt16LE(o) === 11) {
          run.push(ctrlElement(ctrlIdx++, text.readUInt32LE(o + 2)));
          o += 16;
          pos += 8;
        }
        break;
      }
      case 0:
        flushText();
        run.push("<hp:lineBreak/>");
        pos++;
        break;
      case 30:
        flushText();
        run.push("<hp:nbSpace/>");
        pos++;
        break;
      case 31:
        flushText();
        run.push("<hp:fwSpace/>");
        pos++;
        break;
      case 24:
      case 25:
      case 26:
      case 27:
      case 28:
      case 29:
        flushText();
        run.push("<hp:hyphen/>");
        pos++;
        break;
      default: {
        const isInline = ch >= 4 && ch <= 9 || ch === 19 || ch === 20;
        if ((isExtendedOnlyCtrlChar(ch) || isInline) && o + 14 <= text.length) {
          flushText();
          if (isExtendedOnlyCtrlChar(ch)) run.push(ctrlElement(ctrlIdx++, text.readUInt32LE(o)));
          else run.push("<hp:ctrl/>");
          o += 14;
          pos += 8;
        } else pos++;
      }
    }
  }
  closeRun();
  const rest = ctrls.filter((c) => !c.used && (c.id === CTRL_TBL || c.id === CTRL_GSO || c.id === CTRL_SECD || c.id === CTRL_COLD));
  if (rest.length > 0) {
    openRun(shapes[0]?.[1] ?? 0);
    for (const c of rest) {
      const el = ctrlElement(ctrls.indexOf(c), c.id);
      run.push(el);
    }
    closeRun();
  }
  if (segs.length > 0) {
    out += "<hp:linesegarray>";
    for (const s of segs) {
      for (let off = 0; off + 36 <= s.length; off += 36) {
        out += `<hp:lineseg textpos="${s.readUInt32LE(off)}" vertpos="${s.readInt32LE(off + 4)}" vertsize="${s.readInt32LE(off + 8)}" textheight="${s.readInt32LE(off + 12)}" baseline="${s.readInt32LE(off + 16)}" spacing="${s.readInt32LE(off + 20)}" horzpos="${s.readInt32LE(off + 24)}" horzsize="${s.readInt32LE(off + 28)}" flags="${s.readUInt32LE(off + 32)}"/>`;
      }
    }
    out += "</hp:linesegarray>";
  }
  return out + "</hp:p>";
}
function secPrXml(records, c) {
  for (let k = c.start; k < c.end; k++) {
    const r = records[k];
    if (r.tagId !== TAG_PAGE_DEF || r.data.length < 36) continue;
    const d = r.data;
    const u = (o) => d.readUInt32LE(o);
    const landscape = d.length >= 40 && (u(36) & 1) === 1 ? "NARROWLY" : "WIDELY";
    return `<hp:secPr><hp:pagePr landscape="${landscape}" width="${u(0)}" height="${u(4)}"><hp:margin left="${u(8)}" right="${u(12)}" top="${u(16)}" bottom="${u(20)}" header="${u(24)}" footer="${u(28)}" gutter="${u(32)}"/></hp:pagePr></hp:secPr>`;
  }
  return "<hp:secPr/>";
}
var CELL_VALIGN = ["TOP", "CENTER", "BOTTOM", "TOP"];
function tableXml(records, c, level, ctx, depth) {
  const common = objCommon(records[c.idx].data);
  const cellLevel = level + 2;
  let tableIdx = -1;
  for (let k2 = c.start; k2 < c.end; k2++) if (records[k2].tagId === TAG_TABLE && records[k2].level === cellLevel && records[k2].data.length >= 18) {
    tableIdx = k2;
    break;
  }
  if (tableIdx < 0) return "<hp:ctrl/>";
  const t = records[tableIdx].data;
  const rows = t.readUInt16LE(4), cols = t.readUInt16LE(6);
  const inMargin = `<hp:inMargin left="${t.readUInt16LE(10)}" right="${t.readUInt16LE(12)}" top="${t.readUInt16LE(14)}" bottom="${t.readUInt16LE(16)}"/>`;
  let caption = "";
  for (let k2 = c.start; k2 < tableIdx; k2++) {
    const r = records[k2];
    if (r.tagId !== TAG_LIST_HEADER || r.level !== cellLevel || r.data.length < 22) continue;
    const d = r.data, side = ["LEFT", "RIGHT", "TOP", "BOTTOM"][d.readUInt32LE(8) & 3];
    const paras = paragraphsXml(records, k2 + 1, tableIdx, cellLevel, ctx, depth + 1);
    caption = `<hp:caption side="${side}" width="${d.readUInt32LE(12)}" gap="${d.readUInt16LE(16)}" lastWidth="${d.readUInt32LE(18)}"><hp:subList>${paras}</hp:subList></hp:caption>`;
    break;
  }
  let cells = "";
  let k = tableIdx + 1;
  while (k < c.end) {
    const r = records[k];
    if (r.tagId === TAG_LIST_HEADER && r.level === cellLevel) {
      let e = k + 1;
      while (e < c.end) {
        const x = records[e];
        if (x.level < cellLevel) break;
        if (x.level === cellLevel && (x.tagId === TAG_LIST_HEADER || x.tagId === TAG_TABLE)) break;
        e++;
      }
      cells += cellXml(records, k, e, cellLevel, ctx, depth);
      k = e;
      continue;
    }
    k++;
  }
  if (!cells) return "<hp:ctrl/>";
  const id = ctx.tableIds.get(c.idx);
  const tattr = t.readUInt32LE(0);
  const pageBreak = ["NONE", "TABLE", "CELL", "CELL"][tattr & 3];
  return `<hp:tbl${id ? ` id="${id}"` : ""} textWrap="${common.wrap}" pageBreak="${pageBreak}" repeatHeader="${tattr >>> 2 & 1}" rowCnt="${rows}" colCnt="${cols}" cellSpacing="0">${common.posXml}${inMargin}${caption}<hp:tr>${cells}</hp:tr></hp:tbl>`;
}
function cellXml(records, lh, end, cellLevel, ctx, depth) {
  const d = records[lh].data;
  if (d.length < 34) return "";
  const attr = d.readUInt32LE(4);
  const vAlign = CELL_VALIGN[attr >>> 5 & 3];
  const paras = paragraphsXml(records, lh + 1, end, cellLevel, ctx, depth + 1);
  return `<hp:tc borderFillIDRef="${d.readUInt16LE(32)}" header="${attr >>> 18 & 1}"><hp:subList vertAlign="${vAlign}">${paras}</hp:subList><hp:cellAddr colAddr="${d.readUInt16LE(8)}" rowAddr="${d.readUInt16LE(10)}"/><hp:cellSpan colSpan="${Math.max(1, d.readUInt16LE(12))}" rowSpan="${Math.max(1, d.readUInt16LE(14))}"/><hp:cellSz width="${d.readUInt32LE(16)}" height="${d.readUInt32LE(20)}"/><hp:cellMargin left="${d.readUInt16LE(24)}" right="${d.readUInt16LE(26)}" top="${d.readUInt16LE(28)}" bottom="${d.readUInt16LE(30)}"/></hp:tc>`;
}
function readShapeComp(records, idx, nested = false) {
  const d = records[idx].data;
  const b = nested ? 0 : 4;
  if (d.length < b + 32) return null;
  return { idx, chid: normId(d.readUInt32LE(b)), xoff: d.readInt32LE(b + 4), yoff: d.readInt32LE(b + 8), orgW: d.readUInt32LE(b + 16), orgH: d.readUInt32LE(b + 20), curW: d.readUInt32LE(b + 24), curH: d.readUInt32LE(b + 28) };
}
function containerChildrenXml(records, scIdx, end, ctx) {
  const childLevel = records[scIdx].level + 1;
  let out = "";
  for (let k = scIdx + 1; k < end; k++) {
    if (records[k].tagId !== TAG_SHAPE_COMPONENT || records[k].level !== childLevel) continue;
    const child = readShapeComp(records, k, true);
    if (!child) continue;
    let e = k + 1;
    while (e < end && !(records[e].tagId === TAG_SHAPE_COMPONENT && records[e].level <= childLevel)) e++;
    const sizeXml = `<hp:sz width="${child.curW}" height="${child.curH}"/><hp:offset x="${child.xoff}" y="${child.yoff}"/>`;
    out += child.chid === CHID_CON ? `<hp:container>${sizeXml}${containerChildrenXml(records, k, e, ctx)}</hp:container>` : shapeElement(records, child, k, e, sizeXml, "", ctx);
    k = e - 1;
  }
  return out;
}
function gsoXml(records, c, level, ctx, depth) {
  const common = objCommon(records[c.idx].data);
  let scIdx = -1;
  for (let k = c.start; k < c.end; k++) if (records[k].tagId === TAG_SHAPE_COMPONENT) {
    scIdx = k;
    break;
  }
  const sc = scIdx >= 0 ? readShapeComp(records, scIdx) : null;
  if (!sc) return `<hp:ole textWrap="${common.wrap}">${common.posXml}</hp:ole>`;
  let textList = -1;
  for (let k = scIdx + 1; k < c.end; k++) if (records[k].tagId === TAG_LIST_HEADER && records[k].level === level + 2) {
    textList = k;
    break;
  }
  const geomEnd = textList >= 0 ? textList : c.end;
  const drawText = textList >= 0 ? `<hp:drawText><hp:subList>${paragraphsXml(records, textList + 1, c.end, level + 2, ctx, depth + 1)}</hp:subList></hp:drawText>` : "";
  if (sc.chid === CHID_CON) return `<hp:container textWrap="${common.wrap}">${common.posXml}${containerChildrenXml(records, scIdx, geomEnd, ctx)}</hp:container>`;
  return shapeElement(records, sc, scIdx, geomEnd, common.posXml, drawText, ctx, common.wrap);
}
function shapeElement(records, sc, scIdx, end, posXml, drawText, ctx, wrap) {
  const sizes = `<hp:orgSz width="${sc.orgW}" height="${sc.orgH}"/><hp:curSz width="${sc.curW}" height="${sc.curH}"/>`;
  const wa = wrap ? ` textWrap="${wrap}"` : "";
  const find = (tag2) => {
    for (let k = scIdx + 1; k < end; k++) if (records[k].tagId === tag2) return records[k].data;
    return null;
  };
  if (sc.chid === CHID_PIC) {
    const p = find(TAG_SHAPE_COMPONENT_PICTURE);
    let img = "<hp:img/>", clip = "";
    if (p && p.length >= 73) {
      const ref = ctx.imageRef(p.readUInt16LE(71));
      img = ref ? `<hp:img binaryItemIDRef="${ref}"/>` : "<hp:img/>";
      const cl = p.readInt32LE(44), ct = p.readInt32LE(48), cr = p.readInt32LE(52), cb = p.readInt32LE(56);
      if ((cl > 0 || ct > 0 || cr > 0 || cb > 0) && sc.orgW - cr > cl && sc.orgH - cb > ct) {
        clip = `<hp:imgClip left="${Math.max(0, cl)}" top="${Math.max(0, ct)}" right="${sc.orgW - Math.max(0, cr)}" bottom="${sc.orgH - Math.max(0, cb)}"/>`;
      }
    }
    return `<hp:pic${wa}>${posXml}${sizes}<hp:imgDim dimwidth="${sc.orgW}" dimheight="${sc.orgH}"/>${clip}${img}</hp:pic>`;
  }
  const line = `<hp:lineShape color="#000000" width="12" style="SOLID"/>`;
  if (sc.chid === CHID_LIN) {
    const l = find(TAG_SHAPE_COMPONENT_LINE);
    const pts = l && l.length >= 16 ? `<hp:startPt x="${l.readInt32LE(0)}" y="${l.readInt32LE(4)}"/><hp:endPt x="${l.readInt32LE(8)}" y="${l.readInt32LE(12)}"/>` : `<hp:startPt x="0" y="0"/><hp:endPt x="${sc.orgW}" y="${sc.orgH}"/>`;
    return `<hp:line${wa}>${posXml}${sizes}${line}${pts}</hp:line>`;
  }
  if (sc.chid === CHID_POL || sc.chid === CHID_CUR) {
    const g = find(sc.chid === CHID_POL ? TAG_SHAPE_COMPONENT_POLYGON : TAG_SHAPE_COMPONENT_CURVE);
    let pts = "";
    if (g && g.length >= 2) {
      const n = Math.min(g.readInt16LE(0), 4096);
      for (let k = 0; k < n && 2 + k * 8 + 8 <= g.length; k++) pts += `<hp:pt x="${g.readInt32LE(2 + k * 8)}" y="${g.readInt32LE(6 + k * 8)}"/>`;
    }
    const tag2 = sc.chid === CHID_POL ? "polygon" : "curv";
    return `<hp:${tag2}${wa}>${posXml}${sizes}${line}${pts}${drawText}</hp:${tag2}>`;
  }
  const tag = sc.chid === CHID_REC ? "rect" : sc.chid === CHID_ELL ? "ellipse" : sc.chid === CHID_ARC ? "arc" : "ole";
  return `<hp:${tag}${wa}>${posXml}${sizes}${line}${drawText}</hp:${tag}>`;
}
function hwp5SectionToXml(records, ctx) {
  return `<hs:sec xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core">` + paragraphsXml(records, 0, records.length, 0, ctx, 0) + "</hs:sec>";
}
function renderHwp5Records(docInfo, styles, secRecords, binData, options, select, warnings = []) {
  const maxImg = options?.maxImageBytes ?? 40 * 1024 * 1024;
  const MAX_TOTAL_IMAGE_BYTES = 128 * 1024 * 1024;
  const images = /* @__PURE__ */ new Map();
  let totalImgBytes = 0;
  const imageRef = (binDataId) => {
    if (binDataId <= 0) return null;
    const item = docInfo?.binData[binDataId - 1];
    if (item?.kind === "link") return null;
    const storageId = item && item.storageId > 0 ? item.storageId : binDataId;
    const ref = `bin${storageId}`;
    if (images.has(ref)) return ref;
    const entry = binData.get(storageId);
    if (!entry) return ref;
    if (entry.data.length > maxImg) {
      warnings.push(`\uC774\uBBF8\uC9C0 ${entry.name} ${(entry.data.length / 1048576).toFixed(1)}MB \u2014 \uD55C\uB3C4 \uCD08\uACFC\uB85C \uC0DD\uB7B5`);
      return ref;
    }
    if (totalImgBytes + entry.data.length > MAX_TOTAL_IMAGE_BYTES) {
      warnings.push(`\uC774\uBBF8\uC9C0 \uB204\uC801 ${Math.round(MAX_TOTAL_IMAGE_BYTES / 1048576)}MB \uD55C\uB3C4 \uCD08\uACFC \u2014 \uC774\uD6C4 \uC0DD\uB7B5`);
      return ref;
    }
    totalImgBytes += entry.data.length;
    images.set(ref, { dataUri: `data:${detectImageMime(entry.data) ?? "image/jpeg"};base64,${entry.data.toString("base64")}` });
    return ref;
  };
  const roots = [];
  let base = 0;
  for (let si = 0; si < secRecords.length; si++) {
    const recs = secRecords[si];
    if (!recs) continue;
    const { ids, count } = indexHwp5Tables(recs, base);
    base += count;
    const xml = hwp5SectionToXml(recs, { tableIds: ids, imageRef, warnings });
    const doc = createXmlParser().parseFromString(xml, "text/xml");
    const root = doc.documentElement;
    if (!root) {
      warnings.push(`\uAD6C\uC5ED ${si} \uD569\uC131 DOM \uC0DD\uC131 \uC2E4\uD328 \u2014 \uC0DD\uB7B5`);
      continue;
    }
    roots.push({ root, index: si });
  }
  if (roots.length === 0) throw new KordocError("\uB80C\uB354\uD560 \uAD6C\uC5ED\uC774 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 HWP \uAC00 \uC190\uC0C1\uB418\uC5C8\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4");
  const r = renderSectionRoots(roots, { styles, images, warnings, reflow: !!options?.reflow, reflowMode: options?.reflowMode ?? "keep", highlights: options?.highlights });
  return assemblePageSvgs(r, "hwp", select);
}
function renderHwp5Pages(input, options, select) {
  const buf = Buffer.from(input instanceof Uint8Array ? input : new Uint8Array(input));
  const c = openHwp5Container(buf, options);
  const warnings = c.warnings.map((w) => w.message);
  const docInfoRecords = readHwp5DocInfoRecords(c);
  if (!docInfoRecords) warnings.push("DocInfo \uC5C6\uC74C \u2014 \uAE30\uBCF8 \uC2A4\uD0C0\uC77C\uB85C \uB80C\uB354");
  const styles = buildHwp5RenderStyles(docInfoRecords ?? []);
  const docInfo = docInfoRecords ? parseDocInfo(docInfoRecords) : null;
  const sections = readHwp5SectionStreams(c);
  if (sections.length === 0) throw new KordocError("\uC139\uC158 \uC2A4\uD2B8\uB9BC\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  const parseWarnings = [];
  const secRecords = readHwp5SectionRecords(c, sections, parseWarnings);
  for (const w of parseWarnings) warnings.push(w.message);
  return renderHwp5Records(docInfo, styles, secRecords, readHwp5BinData(c), options, select, warnings);
}

// src/render/document.ts
import { readFile } from "./node-shims.js";

// src/render/html.ts
function renderSceneToHtml(scene, pageSvgs, options = {}) {
  const title = escapeXml(options.title ?? "kordoc");
  const first = scene.pages.find((p) => pageSvgs.has(p.page)) ?? scene.pages[0];
  const pageSize = first ? `${first.width}pt ${first.height}pt` : "auto";
  const pages = [...pageSvgs.keys()].sort((a, b) => a - b).map((n) => {
    const meta = scene.pages.find((p) => p.page === n);
    const size = meta ? ` style="width:${meta.width}pt;height:${meta.height}pt"` : "";
    return `<div class="kordoc-page" data-page="${n}"${size}>${pageSvgs.get(n)}</div>`;
  });
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<style>
html, body { margin: 0; background: #e9e8e6; }
.kordoc-document { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px 0; }
.kordoc-page { position: relative; background: white; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
.kordoc-page > svg { display: block; width: 100%; height: 100%; }
@page { size: ${pageSize}; margin: 0; }
@media print {
  html, body { background: white; }
  .kordoc-document { gap: 0; padding: 0; }
  .kordoc-page { box-shadow: none; break-after: page; page-break-after: always; }
  .kordoc-page:last-child { break-after: auto; page-break-after: auto; }
}
</style>
</head>
<body>
<div class="kordoc-document">
${pages.join("\n")}
</div>
</body>
</html>
`;
}

// src/print/renderer.ts
import { existsSync } from "./node-shims.js";
import MarkdownIt from "./markdown-it.esm.mjs";
var PRESETS = {
  default: `
    @page { size: A4; margin: 20mm; }
    body { font-family: 'Pretendard', 'Malgun Gothic', '\uB9D1\uC740 \uACE0\uB515', sans-serif; font-size: 11pt; line-height: 1.6; color: #111; }
    h1 { font-size: 20pt; margin: 1em 0 0.5em; }
    h2 { font-size: 16pt; margin: 1em 0 0.4em; }
    h3 { font-size: 13pt; margin: 0.8em 0 0.3em; }
    p { margin: 0.4em 0; }
    table { border-collapse: collapse; margin: 0.6em 0; width: 100%; }
    th, td { border: 1px solid #555; padding: 4px 8px; text-align: left; vertical-align: top; }
    th { background: #f0f0f0; }
    code { background: #f5f5f5; padding: 1px 4px; border-radius: 2px; font-family: 'D2Coding', Consolas, monospace; }
    pre { background: #f5f5f5; padding: 8px; border-radius: 4px; overflow-x: auto; }
    blockquote { border-left: 3px solid #ccc; padding-left: 12px; color: #555; margin: 0.6em 0; }
    img { max-width: 100%; }
  `,
  "gov-formal": `
    @page { size: A4; margin: 25mm 20mm; }
    body { font-family: '\uD568\uCD08\uB86C\uBC14\uD0D5', 'HCR Batang', 'Batang', 'Malgun Gothic', serif; font-size: 11pt; line-height: 1.7; color: #000; }
    h1 { font-size: 18pt; text-align: center; margin: 0.5em 0 1em; letter-spacing: 0.05em; }
    h2 { font-size: 14pt; margin: 1em 0 0.4em; border-bottom: 1px solid #999; padding-bottom: 2px; }
    h3 { font-size: 12pt; margin: 0.8em 0 0.3em; }
    p { margin: 0.3em 0; text-indent: 1em; }
    table { border-collapse: collapse; margin: 0.8em 0; width: 100%; }
    th, td { border: 1px solid #000; padding: 5px 8px; vertical-align: top; }
    th { background: #e8e8e8; font-weight: normal; }
    blockquote { border-left: 2px solid #555; padding-left: 12px; margin: 0.6em 0; }
  `,
  compact: `
    @page { size: A4; margin: 10mm; }
    body { font-family: 'Pretendard', 'Malgun Gothic', sans-serif; font-size: 9pt; line-height: 1.4; color: #111; }
    h1 { font-size: 14pt; margin: 0.5em 0 0.3em; }
    h2 { font-size: 12pt; margin: 0.5em 0 0.3em; }
    h3 { font-size: 10pt; margin: 0.4em 0 0.2em; }
    p { margin: 0.2em 0; }
    table { border-collapse: collapse; margin: 0.3em 0; width: 100%; font-size: 8pt; }
    th, td { border: 1px solid #777; padding: 2px 4px; }
    th { background: #f0f0f0; }
  `
};
var md = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false
});
var SAFE_RAW_TAG = /^(?:<\/?(?:table|thead|tbody|tfoot|tr|th|td|u)>|<br\s*\/?>|<(?:th|td)(?: (?:colspan|rowspan)="[1-9]\d*"){1,2}>|<img src="(?:images\/(?:[^"'<>\/\s]+\/)?)?image_\d+\.(?:png|jpe?g|gif|webp|bmp)" alt="image">|<a href="(?:https?:|mailto:|tel:|#)[^"<>\s]*">|<\/a>)$/i;
function sanitizeRawHtml(raw) {
  return raw.replace(/<[^>]*>|</g, (tag) => SAFE_RAW_TAG.test(tag) ? tag : escapeHtml(tag));
}
md.renderer.rules.html_block = (tokens, idx) => sanitizeRawHtml(tokens[idx].content);
md.renderer.rules.html_inline = (tokens, idx) => sanitizeRawHtml(tokens[idx].content);
function renderHtml(markdown, options) {
  const preset = options?.preset ?? "default";
  const css = PRESETS[preset] + (options?.extraCss ?? "");
  const body = md.render(markdown);
  const watermark = options?.watermark ? `<div class="watermark">${escapeHtml(options.watermark)}</div>` : "";
  const watermarkCss = options?.watermark ? `
    .watermark {
      position: fixed;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%) rotate(-30deg);
      font-size: 80pt;
      color: rgba(0,0,0,0.08);
      pointer-events: none;
      z-index: 9999;
      white-space: nowrap;
    }` : "";
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; font-src 'self' data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>${css}${watermarkCss}</style>
</head>
<body>
${watermark}
${body}
</body>
</html>`;
}
function chromiumSandboxArgs(env = process.env, isRootLinux = process.platform === "linux" && process.getuid?.() === 0) {
  return env.KORDOC_CHROMIUM_NO_SANDBOX === "1" || isRootLinux ? ["--no-sandbox", "--disable-setuid-sandbox"] : [];
}
async function launchLockedPage(puppeteer, executablePath) {
  const browser = await puppeteer.default.launch({
    executablePath,
    headless: true,
    timeout: 9e4,
    args: chromiumSandboxArgs()
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (/^(?:data|about):/i.test(req.url())) void req.continue();
      else void req.abort();
    });
    return { browser, page };
  } catch (err) {
    await browser.close();
    throw err;
  }
}
async function htmlToPdf(html, options) {
  let puppeteer;
  try {
    puppeteer = await Promise.reject(new Error("optional-unavailable-in-browser"));
  } catch {
    throw new KordocError(
      "PDF \uC0DD\uC131\uC5D0 puppeteer-core\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4. \uC124\uCE58: npm install puppeteer-core"
    );
  }
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ?? findChromiumPath();
  if (!executablePath) {
    throw new KordocError(
      "Chromium \uC2E4\uD589 \uD30C\uC77C\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. PUPPETEER_EXECUTABLE_PATH \uD658\uACBD\uBCC0\uC218\uB97C \uC124\uC815\uD558\uC138\uC694."
    );
  }
  const { browser, page } = await launchLockedPage(puppeteer, executablePath);
  try {
    await page.setContent(html, { waitUntil: "load" });
    await page.waitForNetworkIdle({ idleTime: 500, concurrency: 0 });
    const margin = options?.margin;
    const pdf = await page.pdf({
      format: options?.pageSize ?? "A4",
      landscape: options?.orientation === "landscape",
      printBackground: true,
      margin: margin ? {
        top: toCss(margin.top),
        right: toCss(margin.right),
        bottom: toCss(margin.bottom),
        left: toCss(margin.left)
      } : void 0,
      displayHeaderFooter: !!(options?.header || options?.footer),
      headerTemplate: options?.header ?? "<div></div>",
      footerTemplate: options?.footer ?? '<div style="font-size:8pt;width:100%;text-align:center;color:#777;"><span class="pageNumber"></span>/<span class="totalPages"></span></div>'
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
function toCss(v) {
  return typeof v === "number" ? `${v}mm` : v;
}
function findChromiumPath() {
  const win = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    process.env.LOCALAPPDATA + "\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ];
  const mac = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
  ];
  const linux = ["/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium"];
  const candidates = process.platform === "win32" ? win : process.platform === "darwin" ? mac : linux;
  for (const p of candidates) {
    if (p && existsSync(p)) return p;
  }
  return null;
}
async function markdownToPdf(markdown, options) {
  const html = renderHtml(markdown, options);
  return htmlToPdf(html, options);
}
async function blocksToPdf(blocks, options) {
  const markdown = blocksToMarkdown(blocks);
  return markdownToPdf(markdown, options);
}

// src/render/pdf.ts
async function renderHtmlToPdf(html, options = {}) {
  let puppeteer;
  try {
    puppeteer = await Promise.reject(new Error("optional-unavailable-in-browser"));
  } catch {
    throw new KordocError("PDF \uB80C\uB354\uC5D0\uB294 puppeteer-core \uAC00 \uD544\uC694\uD569\uB2C8\uB2E4 (npm install puppeteer-core). SVG/HTML/PNG \uB294 Chromium \uC5C6\uC774 \uB429\uB2C8\uB2E4");
  }
  const executablePath = options.browserExecutablePath ?? process.env.PUPPETEER_EXECUTABLE_PATH ?? findChromiumPath();
  if (!executablePath) {
    throw new KordocError("Chromium \uC2E4\uD589 \uD30C\uC77C\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 browserExecutablePath \uC635\uC158 \uB610\uB294 PUPPETEER_EXECUTABLE_PATH \uD658\uACBD\uBCC0\uC218\uB97C \uC9C0\uC815\uD558\uC138\uC694");
  }
  const { browser, page } = await launchLockedPage(puppeteer, executablePath);
  try {
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

// src/render/document.ts
async function loadBuffer(input) {
  if (typeof input === "string") {
    try {
      return toArrayBuffer(await readFile(input));
    } catch (err) {
      const code = err instanceof Error && "code" in err ? err.code : void 0;
      throw new KordocError(code === "ENOENT" ? `\uD30C\uC77C\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4: ${input}` : `\uD30C\uC77C \uC77D\uAE30 \uC2E4\uD328: ${input}`);
    }
  }
  if (Buffer.isBuffer(input)) return toArrayBuffer(input);
  if (input instanceof Uint8Array) return input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
  return input;
}
async function sourceFormatOf(buffer) {
  const format = detectFormat(buffer);
  if (format === "hwpx") {
    const zip = await detectZipFormat(buffer);
    if (zip === "hwpx" || zip === "unknown") return "hwpx";
    throw new KordocError(`\uB80C\uB354 \uBBF8\uC9C0\uC6D0 \uD615\uC2DD(${zip}) \u2014 \uB808\uC774\uC544\uC6C3 \uB80C\uB354\uB294 HWPX\xB7HWP \uB9CC \uC9C0\uC6D0\uD569\uB2C8\uB2E4`);
  }
  if (format === "hwp") return "hwp";
  throw new KordocError(`\uB80C\uB354 \uBBF8\uC9C0\uC6D0 \uD615\uC2DD(${format}) \u2014 \uB808\uC774\uC544\uC6C3 \uB80C\uB354\uB294 HWPX\xB7HWP \uB9CC \uC9C0\uC6D0\uD569\uB2C8\uB2E4`);
}
async function renderDocumentToScene(input, options = {}) {
  const buffer = await loadBuffer(input);
  const source = await sourceFormatOf(buffer);
  const select = options.pages !== void 0 ? (pageCount) => {
    const set = parsePageRange(options.pages, pageCount);
    if (set.size === 0) throw new KordocError(`\uC120\uD0DD\uD55C \uD398\uC774\uC9C0\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 \uBB38\uC11C\uB294 ${pageCount}\uCABD (pages: ${JSON.stringify(options.pages)})`);
    return set;
  } : void 0;
  const renderOptions = { reflow: options.reflow ?? true, reflowMode: options.reflowMode, highlights: options.highlights, maxImageBytes: options.maxImageBytes };
  const { scene, pageSvgs } = source === "hwp" ? renderHwp5Pages(buffer, { ...renderOptions, password: options.password }, select) : await renderHwpxPages(buffer, { ...renderOptions, password: options.password }, select);
  return { scene, pageSvgs };
}
async function renderDocument(input, options) {
  const { scene, pageSvgs } = await renderDocumentToScene(input, options);
  const pageNos = [...pageSvgs.keys()].sort((a, b) => a - b);
  const sizeOf = (n) => scene.pages.find((p) => p.page === n);
  const assets = [];
  switch (options.format) {
    case "svg":
      for (const n of pageNos) {
        const p = sizeOf(n);
        assets.push({ format: "svg", page: n, data: pageSvgs.get(n), width: p.width, height: p.height, mimeType: "image/svg+xml" });
      }
      break;
    case "html":
      assets.push({ format: "html", data: renderSceneToHtml(scene, pageSvgs, { title: options.title }), mimeType: "text/html" });
      break;
    case "png":
    case "jpeg":
      for (const n of pageNos) {
        const p = sizeOf(n);
        const r = await rasterizePageSvg(pageSvgs.get(n), p.width, p.height, { format: options.format, maxWidthPx: options.maxWidthPx, quality: options.quality });
        assets.push({ format: options.format, page: n, data: r.data, width: r.widthPx, height: r.heightPx, scale: r.scale, mimeType: r.mimeType });
      }
      break;
    case "pdf": {
      const html = renderSceneToHtml(scene, pageSvgs, { title: options.title });
      assets.push({ format: "pdf", data: await renderHtmlToPdf(html, { browserExecutablePath: options.browserExecutablePath }), mimeType: "application/pdf" });
      break;
    }
    default:
      throw new KordocError(`\uC54C \uC218 \uC5C6\uB294 \uB80C\uB354 \uD3EC\uB9F7: ${String(options.format)} (svg|html|png|jpeg|pdf)`);
  }
  return { scene, assets };
}

// src/render/regions.ts
function cropRect(bbox, scale, pageWidthPx, pageHeightPx, paddingPt = 0) {
  const W = Math.max(1, Math.floor(pageWidthPx)), H = Math.max(1, Math.floor(pageHeightPx));
  const clamp = (v, hi) => Math.min(Math.max(0, v), hi);
  let left = clamp(Math.floor((bbox.x - paddingPt) * scale), W - 1);
  let top = clamp(Math.floor((bbox.y - paddingPt) * scale), H - 1);
  const right = clamp(Math.ceil((bbox.x + bbox.width + paddingPt) * scale), W);
  const bottom = clamp(Math.ceil((bbox.y + bbox.height + paddingPt) * scale), H);
  const width = Math.max(1, right - left), height = Math.max(1, bottom - top);
  if (left + width > W) left = W - width;
  if (top + height > H) top = H - height;
  return { left, top, width, height };
}
async function extractRenderedRegions(input, options = {}) {
  const { scene, pageSvgs } = await renderDocumentToScene(input, { pages: options.pages, reflow: options.reflow, reflowMode: options.reflowMode });
  const types = options.types ? new Set(options.types) : null;
  const format = options.format ?? "png";
  const wanted = scene.regions.filter((r) => (!types || types.has(r.type)) && (!options.filter || options.filter(r)));
  const byPage = /* @__PURE__ */ new Map();
  for (const r of wanted) for (const b of r.regions) if (pageSvgs.has(b.page)) (byPage.get(b.page) ?? byPage.set(b.page, []).get(b.page)).push({ region: r, bbox: b });
  if (byPage.size === 0) return [];
  const sharp = await loadSharp();
  const out = [];
  for (const [page, items] of [...byPage.entries()].sort((a, b) => a[0] - b[0])) {
    const meta = scene.pages.find((p) => p.page === page);
    if (!meta) throw new KordocError(`\uD398\uC774\uC9C0 ${page} \uBA54\uD0C0 \uC5C6\uC74C`);
    const raster = await rasterizePageSvg(pageSvgs.get(page), meta.width, meta.height, { format, maxWidthPx: options.maxWidthPx, quality: options.quality });
    for (const { region, bbox } of items) {
      const rect = cropRect(bbox, raster.scale, raster.widthPx, raster.heightPx, options.paddingPt ?? 0);
      const pipeline = sharp(raster.data).extract(rect);
      const data = format === "jpeg" ? await pipeline.jpeg({ quality: options.quality ?? 85 }).toBuffer() : await pipeline.png().toBuffer();
      out.push({ region, page, bbox, mimeType: raster.mimeType, data, widthPx: rect.width, heightPx: rect.height });
    }
  }
  const order = new Map(scene.regions.map((r, i) => [r.id, i]));
  out.sort((a, b) => order.get(a.region.id) - order.get(b.region.id) || a.page - b.page);
  return out;
}

export {
  renderHtml,
  markdownToPdf,
  blocksToPdf,
  buildHwp5RenderStyles,
  hwp5SectionToXml,
  renderHwp5Records,
  renderHwp5Pages,
  renderSceneToHtml,
  renderHtmlToPdf,
  renderDocumentToScene,
  renderDocument,
  cropRect,
  extractRenderedRegions
};
