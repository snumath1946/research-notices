import {
  SPACE_EM_FIXED,
  charWidthEm1000,
  faceClassForGen,
  fitRatioForFewerLines,
  measureTextWidth,
  noteAttrsOf,
  noteAutoNumOf,
  noteRefMark,
  prepareWrap,
  readSectionNoteFormats,
  renderHwpxPages,
  resolveParaHeading,
  simulateWrap
} from "./chunk-OE76DPYB.js";
import {
  applySplices,
  buildMappedRangeSplices,
  buildParagraphSplices,
  buildRangeSplices,
  escapeXmlText,
  findElementEnd,
  hasPua,
  markerRunSplices,
  paraTCharMap,
  paraTText,
  puaShownMap,
  scanSectionXml
} from "./chunk-OP4EPPXU.js";
import {
  MAX_DECOMPRESS_SIZE,
  MAX_XML_DEPTH,
  MAX_ZIP_ENTRIES,
  applyPageText,
  clampSpan,
  createSectionShared,
  createXmlParser,
  extractTextFromNode,
  findChildByLocalName,
  readZipEntry
} from "./chunk-N4WIRSNW.js";
import {
  isEncryptedHwpx
} from "./chunk-HVXDD6QZ.js";
import {
  CONVERT_MAP,
  MIDDLE_CONVERT_MAP,
  hwpEquationToLatex
} from "./chunk-CG6DUPWU.js";
import {
  TOC_ENTRY_BLOCKS,
  TOC_LEADER,
  takeTocLeaders
} from "./chunk-63UKHBUV.js";
import {
  normalizedSimilarity
} from "./chunk-G5XEBGZD.js";
import {
  CELL_EDGES,
  HEADING_RATIO_H1,
  HEADING_RATIO_H2,
  HEADING_RATIO_H3,
  escapeLiteralTags,
  tidyScriptTags,
  wrapScript
} from "./chunk-EWUBFEPZ.js";
import {
  MAX_COLS,
  MAX_ROWS,
  blocksToMarkdown,
  buildTable,
  captionedText,
  cellToMarkdown,
  convertTableToText,
  escapeGfm,
  escapeHtmlCellText,
  escapeLiteralDollar,
  gfmCellMarkdown,
  hasInlineCellBlocks,
  noteSuffix,
  noteTableHtml,
  sanitizeText,
  visibleText
} from "./chunk-ZMLZVD3J.js";
import {
  circledHangul,
  circledNumber,
  composeText,
  hangulOrdinal,
  mapPuaText
} from "./chunk-RJCXOE4N.js";
import {
  BARE_URL,
  KordocError,
  VERSION,
  compareSectionPaths,
  escapeHtml,
  gfmUrlEnd,
  gfmUrlHref,
  isGfmUrl,
  isPathTraversal,
  normalizeSectionHref,
  precheckZipSize,
  sanitizeHref,
  stripDtd,
  unescapeHtml
} from "./chunk-CEYITKNO.js";

// src/hwpx/generator.ts
import JSZip2 from "./jszip.esm.mjs";

// src/hwpx/geometry.ts
var A4_W_HU = 59528;
var A4_H_HU = 84188;
var HU_PER_MM = 7200 / 25.4;
function mmToHwpunit(mm) {
  return Math.round(mm * 7200 / 25.4);
}
var BODY_WIDTH_20MM = mmToHwpunit(170);
var COVER_MEASURED_W = 48180;
var DATA_TABLE_ID_BASE = 1e3;
var CHART_TABLE_ID_BASE = 91e5;
var GJ_TABLE_ID_BASE = 92e5;
var EXTRA_TABLE_ID_BASE = 93e5;
var PIC_ID_BASE = 94e5;

// src/hwpx/gaejosik.ts
var GAEJOSIK_BULLETS = ["\u25A1", "\u25CB", "-", "\u318D"];
function gaejosikMarker(depth, bullet2 = "\u25CB") {
  if (depth === 1) return bullet2;
  return GAEJOSIK_BULLETS[Math.min(depth, GAEJOSIK_BULLETS.length - 1)];
}
function gaejosikSizes(bodyHeight, ov = {}) {
  const s = bodyHeight / 1500;
  const r = (v, pt) => pt ? Math.round(pt * 100) : Math.round(v * s);
  return {
    /** □ 대항목 — HY헤드라인M 16pt */
    dae: r(1600, ov.dae),
    /** ※ 참고 — 한양중고딕 13pt */
    cham: r(1300, ov.cham),
    /** 장 헤더(로마숫자·제목) 17pt */
    chapter: r(1700, ov.chapter),
    /** 표지 제목 30pt */
    coverTitle: r(3e3, ov.coverTitle),
    /** 표지 날짜·기관명 25pt */
    coverSub: r(2500, ov.coverSub),
    /** 목차 라벨 "목  차" 28pt */
    tocLabel: r(2800, ov.tocLabel),
    /** 목차 로마숫자 21pt(한양신명조) */
    tocRoman: r(2100, ov.tocRoman),
    /** 목차 항목 18pt */
    tocItem: r(1800, ov.tocItem),
    /** 표 셀 — 맑은 고딕 12pt (실측: 정부 양식 표) */
    table: r(1200, ov.table),
    /** 표지 장식 바 셀 빈 문단 — 6pt (실측: 바 높이 818 안에 줄높이 수납) */
    bar: r(600),
    /** 본문 첫 페이지 제목 박스 — HY헤드라인M 22pt (실측: GT3 표④) */
    bodyTitle: r(2200, ov.bodyTitle)
  };
}
function gaejosikSpaceBefore(depth, bodyHeight) {
  const s = bodyHeight / 1500;
  const ui = [300, 0, 0, 0][Math.min(depth, 3)];
  return Math.round(ui * s);
}
function gaejosikLevelIndent(depth, bodyHeight, sizes = {}, bullet2 = "\u25CB") {
  const lefts = [0, 1, 1.5, 2];
  const left = depth <= 3 ? Math.round(lefts[depth] * bodyHeight) : Math.round((2 + (depth - 3) * 0.5) * bodyHeight);
  const h = depth === 0 ? gaejosikSizes(bodyHeight, sizes).dae : bodyHeight;
  return { left, indent: -markerWidth(gaejosikMarker(depth, bullet2), h) };
}
function gaejosikChamIndent(bodyHeight, sizes = {}) {
  const cham = gaejosikSizes(bodyHeight, sizes).cham;
  return { left: Math.round(2.5 * cham), indent: -markerWidth("\u203B", cham) };
}
function gaejosikTocItemIndent(bodyHeight, sizes = {}) {
  const sz = gaejosikSizes(bodyHeight, sizes);
  const hang = markerWidth("\u2167.", sz.tocRoman);
  return { left: 2e3 + hang, indent: -hang };
}
function formatGaejosikDate(d) {
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
}
function stripChapterNumber(title) {
  return title.replace(/^\s*[□○ㅇㆍ-]\s+/u, "").replace(/^\s*(?:\d+(?:\.\d+)*|[Ⅰ-Ⅻ]+)\s*[.)]\s*/u, "").trim();
}
var GAEJOSIK_COLORS = {
  /** 장헤더 로마숫자 셀·표지 진한 바 음영 */
  primary: "#193AAA",
  /** 장헤더 셀 테두리 */
  border: "#006699",
  /** 표지 연한 바 */
  accent: "#A0B4E6",
  /** 장헤더 제목 셀 음영 */
  titleFill: "#F2F2F2",
  /** 장헤더 제목 셀 상하선 */
  titleLine: "#A6A6A6",
  /** 목차 박스 테두리 */
  tocBorder: "#514BAC",
  /** 목차 배너 라벤더 스트라이프 (실측: GT3 표②) */
  tocStripe: "#E0E5FA"
};
var GAEJOSIK_BASE_WIDTH = BODY_WIDTH_20MM;
function gaejosikBodyWidth(margins) {
  return mmToHwpunit(210 - margins.left - margins.right);
}
var CHAPTER_GEOM = { numW: 3327, gapW: 848, titleW: 43513, rowH: 2832 };
var COVER_GEOM = {
  totalW: COVER_MEASURED_W,
  topDarkW: 38219,
  topLightW: 9961,
  barH: 818,
  titleH: 11060,
  botDarkW: 10466,
  botLightW: 37714,
  botBarH: 812
};
var TOC_GEOM = { boxW: 46492, boxH: 57840 };
function chapterGeom(bodyHeight, ov = {}, bodyWidth = GAEJOSIK_BASE_WIDTH) {
  const s = gaejosikSizes(bodyHeight, ov).chapter / 1700;
  const ws = bodyWidth / GAEJOSIK_BASE_WIDTH;
  const numW = Math.round(CHAPTER_GEOM.numW * ws);
  const gapW = Math.round(CHAPTER_GEOM.gapW * ws);
  const titleW = Math.round((CHAPTER_GEOM.numW + CHAPTER_GEOM.gapW + CHAPTER_GEOM.titleW) * ws) - numW - gapW;
  return { numW, gapW, titleW, rowH: Math.round(CHAPTER_GEOM.rowH * s) };
}
function coverGeom(bodyHeight, ov = {}, bodyWidth = GAEJOSIK_BASE_WIDTH) {
  const s = gaejosikSizes(bodyHeight, ov).coverTitle / 3e3;
  const w = (v) => Math.round(v * bodyWidth / GAEJOSIK_BASE_WIDTH);
  const totalW = w(COVER_GEOM.totalW);
  return {
    ...COVER_GEOM,
    totalW,
    topDarkW: w(COVER_GEOM.topDarkW),
    topLightW: totalW - w(COVER_GEOM.topDarkW),
    botDarkW: w(COVER_GEOM.botDarkW),
    botLightW: totalW - w(COVER_GEOM.botDarkW),
    titleH: Math.round(COVER_GEOM.titleH * s)
  };
}
var TOC_BANNER_GEOM = {
  colWs: [565, 565, 1414, 13191, 1414, 565, 565],
  h: 3931
};
function tocBannerGeom(bodyHeight, ov = {}) {
  const s = gaejosikSizes(bodyHeight, ov).tocLabel / 2800;
  return { colWs: TOC_BANNER_GEOM.colWs, h: Math.round(TOC_BANNER_GEOM.h * s) };
}
var BODY_TITLE_GEOM = { barH: 600, titleH: 3566 };
function bodyTitleGeom(bodyHeight, ov = {}) {
  const s = gaejosikSizes(bodyHeight, ov).bodyTitle / 2200;
  return { barH: BODY_TITLE_GEOM.barH, titleH: Math.round(BODY_TITLE_GEOM.titleH * s) };
}

// src/hwpx/agency-styles.ts
var AGENCY_COMMON = { "report": { "docs": 1129, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 32253, "style": "para", "share": 0.37, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } };
var AGENCY_STYLES = {
  "\uAC1C\uC778\uC815\uBCF4\uBCF4\uD638\uC704\uC6D0\uD68C": { "report": { "docs": 10, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "HY\uAD81\uC11C", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 10, "fill": "#F2F2F2" } }, "press": { "paras": 455, "style": "para", "share": 0.17, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": null, "text": "#000000" } },
  "\uACBD\uCC30\uCCAD": { "report": { "docs": 4, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uBB38\uCCB4\uBD80 \uBC14\uD0D5\uCCB4", "pt": 15 }, { "font": "\uBB38\uCCB4\uBD80 \uBC14\uD0D5\uCCB4", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25E6", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 332, "style": "para", "share": 0.06, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBB38\uCCB4\uBD80 \uBC14\uD0D5\uCCB4", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#E7F4F6", "text": "#000000" } },
  "\uACE0\uC6A9\uB178\uB3D9\uBD80": { "report": { "docs": 65, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 12 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 2104, "style": "para", "share": 0.28, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD55C\uCEF4\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD55C\uCEF4\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#193657", "text": "#FFFFFF" } },
  "\uACF5\uC815\uAC70\uB798\uC704\uC6D0\uD68C": { "report": { "docs": 29, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "ref": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "p": { "font": "\uC2E0\uBA85 \uACAC\uBA85\uC870", "pt": 18 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 977, "style": "para", "share": 0.28, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uACFC\uD559\uAE30\uC220\uC815\uBCF4\uD1B5\uC2E0\uBD80": { "report": { "docs": 47, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 1365, "style": "para", "share": 0.27, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#2B2D63", "text": "#FFFFFF" } },
  "\uAD00\uC138\uCCAD": { "report": { "docs": 12, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 10 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 10 }, "bullet2": "\u25E6", "table": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12, "fill": "#F2F2F2" } }, "press": { "paras": 587, "style": "para", "share": 0.29, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": null, "text": "#000000" } },
  "\uAD50\uC721\uBD80": { "report": { "docs": 34, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 12 }, "bullet2": "\u25E6", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 654, "style": "para", "share": 0.46, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25E6" }, "band": { "fill": "#DFE6F7", "text": "#000000" } },
  "\uAD6D\uAC00\uAD50\uC721\uC704\uC6D0\uD68C": { "report": { "docs": 3, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, "bullet2": "\u25E6", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13, "fill": "#F2F2F2" } }, "press": { "paras": 46, "style": "para", "share": 0.11, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, "bullet2": "\u25E6" }, "band": { "fill": "#23236A", "text": "#FFFFFF" } },
  "\uAD6D\uAC00\uB370\uC774\uD130\uCC98": { "report": { "docs": 5, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 10, "fill": "#E1E1E1" } }, "press": { "paras": 1258, "style": "box", "share": 0.66, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#333399", "text": "#FFFFFF" } },
  "\uAD6D\uAC00\uBCF4\uD6C8\uBD80": { "report": { "docs": 10, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#F2F2F2" } }, "press": { "paras": 161, "style": "para", "share": 0.19, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#0000FF", "text": "#FFFFFF" } },
  "\uAD6D\uAC00\uC720\uC0B0\uCCAD": { "report": { "docs": 30, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "ref": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB", "table": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 623, "style": "para", "share": 0.17, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }, { "font": "\uBC14\uD0D5", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uAD6D\uBB34\uC870\uC815\uC2E4": { "report": { "docs": 25, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#F0F0F0" } }, "press": { "paras": 1206, "style": "box", "share": 0.92, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uAD6D\uBBFC\uAD8C\uC775\uC704\uC6D0\uD68C": { "report": { "docs": 3, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#FBEFD4" } }, "press": { "paras": 449, "style": "box", "share": 0.53, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "HY\uC911\uACE0\uB515", "pt": 13 }, "p": { "font": "\uBC14\uD0D5", "pt": 15 }, "bullet2": "\u3147" }, "band": { "fill": "#00468C", "text": "#FFFFFF" } },
  "\uAD6D\uBC29\uBD80": { "report": { "docs": 7, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 16 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25E6", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#ECF2FA" } }, "press": { "paras": 280, "style": "box", "share": 0.9, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 16 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13 }, "p": { "font": "\uD55C\uCEF4\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25E6" }, "band": { "fill": "#193657", "text": "#FFFFFF" } },
  "\uAD6D\uC138\uCCAD": { "report": { "docs": 9, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 13 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13, "fill": "#E7E7E7" } }, "press": { "paras": 380, "style": "box", "share": 0.93, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 15 }, "bullet2": "\u3147" }, "band": { "fill": "#3E57A5", "text": "#FFFFFF" } },
  "\uAD6D\uD1A0\uAD50\uD1B5\uBD80": { "report": { "docs": 35, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13 }, "p": { "font": "\uBC14\uD0D5", "pt": 12 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#D9D9D9" } }, "press": { "paras": 1441, "style": "box", "share": 0.9, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 12 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uAE08\uC735\uC704\uC6D0\uD68C": { "report": { "docs": 13, "levels": [{ "font": "\uBC14\uD0D5", "pt": 13 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#FFFFE5" } }, "press": { "paras": 791, "style": "para", "share": 0.33, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uAE30\uBCF8\uC0AC\uD68C\uC704\uC6D0\uD68C": { "report": null, "press": { "paras": 43, "style": "box", "share": 0.85, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": null },
  "\uAE30\uC0C1\uCCAD": { "report": { "docs": 18, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }, { "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }], "note": { "font": "\uB3CB\uC6C0\uCCB4", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 9, "fill": "#D1E8FF" } }, "press": { "paras": 314, "style": "para", "share": 0.46, "levels": [{ "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }, { "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB3CB\uC6C0\uCCB4", "pt": 12 }, "p": { "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#00468C", "text": "#FFFFFF" } },
  "\uAE30\uD68D\uC608\uC0B0\uCC98": { "report": { "docs": 5, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 16 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 422, "style": "para", "share": 0.19, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#0066FF", "text": "#FFFFFF" } },
  "\uAE30\uD6C4\uC5D0\uB108\uC9C0\uD658\uACBD\uBD80": { "report": { "docs": 92, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 2042, "style": "para", "share": 0.39, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uB18D\uB9BC\uCD95\uC0B0\uC2DD\uD488\uBD80": { "report": { "docs": 54, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 1155, "style": "para", "share": 0.22, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#0066FF", "text": "#FFFFFF" } },
  "\uB18D\uCD0C\uC9C4\uD765\uCCAD": { "report": { "docs": 128, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 15 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "ref": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 13 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 2530, "style": "para", "share": 0.43, "levels": [{ "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 15 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 15 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB3CB\uC6C0", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#1B1760", "text": "#FFFFFF" } },
  "\uBB38\uD654\uCCB4\uC721\uAD00\uAD11\uBD80": { "report": { "docs": 44, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 16 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 717, "style": "para", "share": 0.16, "levels": [{ "font": "\uBC14\uD0D5", "pt": 16 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uBC14\uD0D5", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#193657", "text": "#FFFFFF" } },
  "\uBC29\uC1A1\uBBF8\uB514\uC5B4\uD1B5\uC2E0\uC704\uC6D0\uD68C": { "report": { "docs": 11, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#D2EBEE" } }, "press": { "paras": 390, "style": "para", "share": 0.28, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uBC29\uC704\uC0AC\uC5C5\uCCAD": { "report": { "docs": 6, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u274D", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#ECF2FA" } }, "press": { "paras": 164, "style": "para", "share": 0.22, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25E6" }, "band": { "fill": "#1C3D62", "text": "#FFFFFF" } },
  "\uBC95\uBB34\uBD80": { "report": { "docs": 12, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u274D", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 361, "style": "box", "share": 0.56, "levels": [{ "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uAD74\uB9BC", "pt": 13 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u274D" }, "band": { "fill": null, "text": "#000000" } },
  "\uBC95\uC81C\uCC98": { "report": { "docs": 3, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#E3E2F2" } }, "press": { "paras": 105, "style": "para", "share": 0.17, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uBC14\uD0D5", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uBCD1\uBB34\uCCAD": { "report": null, "press": { "paras": 39, "style": "para", "share": 0.37, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB" }, "band": null },
  "\uBCF4\uAC74\uBCF5\uC9C0\uBD80": { "report": { "docs": 78, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 10 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 1725, "style": "para", "share": 0.33, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5\uCCB4", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#0066FF", "text": "#FFFFFF" } },
  "\uC0B0\uB9BC\uCCAD": { "report": { "docs": 4, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#DFE6F7" } }, "press": { "paras": 714, "style": "para", "share": 0.01, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000066", "text": "#FFFFFF" } },
  "\uC0B0\uC5C5\uD1B5\uC0C1\uBD80": { "report": { "docs": 16, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#FAFABF" } }, "press": { "paras": 401, "style": "para", "share": 0.28, "levels": [{ "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000066", "text": "#FFFFFF" } },
  "\uC0C8\uB9CC\uAE08\uAC1C\uBC1C\uCCAD": { "report": null, "press": { "paras": 181, "style": "box", "share": 0.92, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uC131\uD3C9\uB4F1\uAC00\uC871\uBD80": { "report": { "docs": 29, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#F5FCFE" } }, "press": { "paras": 639, "style": "box", "share": 0.91, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 12 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uC18C\uBC29\uCCAD": { "report": null, "press": { "paras": 224, "style": "box", "share": 0.84, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": null },
  "\uC2DD\uD488\uC758\uC57D\uD488\uC548\uC804\uCC98": { "report": { "docs": 42, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 13, "fill": "#DFE6F7" } }, "press": { "paras": 731, "style": "para", "share": 0.16, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#193657", "text": "#FFFFFF" } },
  "\uC678\uAD50\uBD80": { "report": null, "press": { "paras": 443, "style": "para", "share": 0.03, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 12 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uC6B0\uC8FC\uD56D\uACF5\uCCAD": { "report": { "docs": 20, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#D9D9D9" } }, "press": { "paras": 222, "style": "para", "share": 0.31, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#00294B", "text": "#FFFFFF" } },
  "\uC6D0\uC790\uB825\uC548\uC804\uC704\uC6D0\uD68C": { "report": null, "press": { "paras": 198, "style": "box", "share": 0.53, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uBC14\uD0D5", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#121275", "text": "#FFFFFF" } },
  "\uC778\uAD6C\uC804\uB7B5\uC704\uC6D0\uD68C": { "report": null, "press": { "paras": 82, "style": "para", "share": 0.5, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, "bullet2": "\u3147" }, "band": null },
  "\uC778\uC0AC\uD601\uC2E0\uCC98": { "report": { "docs": 8, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11 }, "p": { "font": "\uBC14\uD0D5", "pt": 15 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#D1DEEF" } }, "press": { "paras": 315, "style": "para", "share": 0.05, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#4B72E3", "text": "#FFFFFF" } },
  "\uC7AC\uC678\uB3D9\uD3EC\uCCAD": { "report": null, "press": { "paras": 67, "style": "box", "share": 0.92, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u3147" }, "band": null },
  "\uC7AC\uC815\uACBD\uC81C\uBD80": { "report": { "docs": 9, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "HY\uAD81\uC11C", "pt": 18 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#FCF5E7" } }, "press": { "paras": 513, "style": "para", "share": 0.2, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#0066FF", "text": "#FFFFFF" } },
  "\uC870\uB2EC\uCCAD": { "report": { "docs": 10, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 10 }, "p": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 12 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#D6D6D6" } }, "press": { "paras": 353, "style": "para", "share": 0.03, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#000066", "text": "#FFFFFF" } },
  "\uC911\uC18C\uBCA4\uCC98\uAE30\uC5C5\uBD80": { "report": { "docs": 23, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 12 }, "bullet2": "\u25E6", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 529, "style": "para", "share": 0.21, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25E6" }, "band": { "fill": "#DFE6F7", "text": "#000000" } },
  "\uC9C0\uC2DD\uC7AC\uC0B0\uCC98": { "report": { "docs": 42, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#FFFFAB" } }, "press": { "paras": 558, "style": "para", "share": 0.27, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#2D629C", "text": "#FFFFFF" } },
  "\uC9C8\uBCD1\uAD00\uB9AC\uCCAD": { "report": { "docs": 32, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 808, "style": "para", "share": 0.15, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uD55C\uC591\uC911\uACE0\uB515", "pt": 13 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#0066FF", "text": "#FFFFFF" } },
  "\uD1B5\uC77C\uBD80": { "report": null, "press": { "paras": 14, "style": "box", "share": 0.64, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#3A3C84", "text": "#FFFFFF" } },
  "\uD574\uC591\uACBD\uCC30\uCCAD": { "report": null, "press": { "paras": 40, "style": "box", "share": 0.57, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": null },
  "\uD574\uC591\uC218\uC0B0\uBD80": { "report": { "docs": 31, "levels": [{ "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 15 }, { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 14 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD55C\uC591\uC2E0\uBA85\uC870", "pt": 14 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 11, "fill": "#DFE6F7" } }, "press": { "paras": 652, "style": "para", "share": 0.34, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 18 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 18 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } },
  "\uD589\uC815\uC548\uC804\uBD80": { "report": { "docs": 52, "levels": [{ "font": "HY\uD5E4\uB4DC\uB77C\uC778M", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 12 }, "bullet2": "\u25CB", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#F2F2F2" } }, "press": { "paras": 1376, "style": "para", "share": 0.08, "levels": [{ "font": "\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }, { "font": "\uD568\uCD08\uB86C\uBC14\uD0D5", "pt": 15 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u25CB" }, "band": { "fill": "#000066", "text": "#FFFFFF" } },
  "\uD589\uC815\uC911\uC2EC\uBCF5\uD569\uB3C4\uC2DC\uAC74\uC124\uCCAD": { "report": { "docs": 9, "levels": [{ "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 15 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "ref": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 13 }, "bullet2": "\u3147", "table": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12, "fill": "#D9D9D9" } }, "press": { "paras": 77, "style": "para", "share": 0.14, "levels": [{ "font": "\uBC14\uD0D5", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 14 }, { "font": "\uD734\uBA3C\uBA85\uC870", "pt": 13 }], "note": { "font": "\uB9D1\uC740 \uACE0\uB515", "pt": 12 }, "p": { "font": "\uBC14\uD0D5", "pt": 14 }, "bullet2": "\u3147" }, "band": { "fill": "#000080", "text": "#FFFFFF" } }
};

// src/hwpx/agency.ts
var AGENCY_COMMON_NAME = "\uACF5\uD1B5";
var AGENCY_PRESETS = /* @__PURE__ */ new Set(["report", "plan", "ministry", "gaejosik", "press"]);
var V5_AGENCY_PRESETS = /* @__PURE__ */ new Set(["report", "plan", "ministry"]);
var GAEJOSIK_BODY_PT = 15;
function agencyNames() {
  return Object.keys(AGENCY_STYLES);
}
function findAgency(name) {
  const n = name.trim();
  return n === AGENCY_COMMON_NAME ? AGENCY_COMMON : AGENCY_STYLES[n];
}
function agencyStyle(name) {
  const s = findAgency(name);
  if (!s) throw new KordocError(`agency: \uC2E4\uCE21 \uC11C\uC2DD\uC774 \uC5C6\uB294 \uAE30\uAD00\uC785\uB2C8\uB2E4 "${name}" \u2014 ${AGENCY_COMMON_NAME} \uB610\uB294 ${agencyNames().join("\xB7")}`);
  return s;
}
function applyAgency(opts, preset) {
  if (!opts.agency?.trim()) return { opts, agency: null };
  agencyStyle(opts.agency);
  if (!AGENCY_PRESETS.has(preset)) return { opts, agency: null };
  const name = opts.agency.trim();
  const st = agencyStyle(name);
  const userBody = opts.fonts?.body ?? (opts.bodyFont ? opts.bodyFont === "gothic" ? "\uB9D1\uC740 \uACE0\uB515" : "\uD568\uCD08\uB86C\uBC14\uD0D5" : void 0);
  const userHeading = opts.fonts?.heading;
  const ptFree = opts.bodyPt === void 0;
  const fonts = { ...opts.fonts };
  const setFont = (role, font) => {
    if (role === "body" && userBody) return;
    fonts[role] ??= font;
  };
  const lvl = (f, role) => ({
    font: role === "heading" ? userHeading ?? f.font : role === "body" ? userBody ?? f.font : f.font,
    ...ptFree || role === "note" ? { pt: f.pt } : {},
    bold: false
  });
  const sameAsBody = (f, role, body) => lvl(f, role).font === body.font && (!ptFree || f.pt === body.pt);
  let levels = {};
  let bullet2;
  let bodyPt = opts.bodyPt;
  let agency = { name, refPt: null, table: null, pressStyle: null };
  if (preset === "press") {
    const ps = st.press ?? AGENCY_COMMON.press;
    setFont("body", ps.p.font);
    bodyPt ??= ps.p.pt;
    const body = { font: fonts.body ?? userBody, pt: bodyPt };
    if (!sameAsBody(ps.levels[0], "heading", body)) levels[0] = lvl(ps.levels[0], "heading");
    if (!sameAsBody(ps.levels[1], "body", body)) levels[1] = lvl(ps.levels[1], "body");
    levels[2] = lvl(ps.note, "note");
    bullet2 = ps.bullet2;
    agency = { ...agency, pressStyle: ps.style };
  } else {
    const rs = st.report ?? AGENCY_COMMON.report;
    setFont("ref", rs.ref.font);
    setFont("table", rs.table.font);
    bullet2 = rs.bullet2;
    if (V5_AGENCY_PRESETS.has(preset)) {
      setFont("body", rs.p.font);
      levels = { 0: lvl(rs.levels[0], "heading"), 1: lvl(rs.levels[1], "body"), 2: lvl(rs.levels[2], "body") };
      agency = { ...agency, refPt: ptFree ? rs.ref.pt : null, table: { pt: ptFree ? rs.table.pt : null, headerFill: rs.table.fill } };
    } else {
      setFont("body", rs.levels[1].font);
      const body = { font: fonts.body ?? userBody, pt: bodyPt ?? GAEJOSIK_BODY_PT };
      levels[0] = lvl(rs.levels[0], "heading");
      if (!sameAsBody(rs.levels[1], "body", body)) levels[1] = lvl(rs.levels[1], "body");
      if (!sameAsBody(rs.levels[2], "body", body)) levels[2] = lvl(rs.levels[2], "body");
    }
  }
  for (const [k, v] of Object.entries(opts.levels ?? {})) levels[Number(k)] = { ...levels[Number(k)], ...v };
  const band = st.band ?? AGENCY_COMMON.band;
  const merged = {
    ...opts,
    fonts,
    bodyPt,
    levels,
    bullet2: opts.bullet2 ?? bullet2,
    ...preset !== "press" ? {
      bandColor: opts.bandColor ?? band.fill ?? "#FFFFFF",
      bandTextColor: opts.bandTextColor ?? band.text
    } : {}
  };
  return { opts: merged, agency };
}
function agencyWarnings(opts, preset) {
  const name = opts.agency?.trim();
  if (!name) return [];
  if (!AGENCY_PRESETS.has(preset)) return [`agency(\uAE30\uAD00 \uC11C\uC2DD)\uB294 \uBCF4\uACE0\uC11C\xB7\uACC4\uD68D\uC11C\xB7\uC5C5\uBB34\uBCF4\uACE0\xB7\uAC1C\uC870\uC2DD\xB7\uBCF4\uB3C4\uC790\uB8CC \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`];
  const st = findAgency(name);
  if (st && preset !== "press" && !st.report) return [`agency: ${name} \uC740 \uBCF4\uACE0\uC11C\uD615 \uC2E4\uCE21 \uD45C\uBCF8\uC774 \uBAA8\uC790\uB77C \uAE30\uAD00 \uAC04 \uACF5\uD1B5 \uC11C\uC2DD\uC744 \uC500`];
  return [];
}

// src/hwpx/gen-ids.ts
var NS_SECTION = "http://www.hancom.co.kr/hwpml/2011/section";
var NS_PARA = "http://www.hancom.co.kr/hwpml/2011/paragraph";
var NS_HEAD = "http://www.hancom.co.kr/hwpml/2011/head";
var NS_CORE = "http://www.hancom.co.kr/hwpml/2011/core";
var NS_OPF = "http://www.idpf.org/2007/opf/";
var NS_HPF = "http://www.hancom.co.kr/schema/2011/hpf";
var NS_OCF = "urn:oasis:names:tc:opendocument:xmlns:container";
var CHAR_NORMAL = 0;
var CHAR_BOLD = 1;
var CHAR_ITALIC = 2;
var CHAR_BOLD_ITALIC = 3;
var CHAR_CODE = 4;
var CHAR_H1 = 5;
var CHAR_H2 = 6;
var CHAR_H3 = 7;
var CHAR_H4 = 8;
var CHAR_TABLE_HEADER = 9;
var CHAR_QUOTE = 10;
var PARA_NORMAL = 0;
var PARA_H1 = 1;
var PARA_H2 = 2;
var PARA_H3 = 3;
var PARA_H4 = 4;
var PARA_CODE = 5;
var PARA_QUOTE = 6;
var PARA_LIST = 7;
var DEFAULT_TEXT_COLOR = "#000000";
function resolveTheme(theme) {
  return {
    h1: theme?.headingColors?.[1] ?? DEFAULT_TEXT_COLOR,
    h2: theme?.headingColors?.[2] ?? DEFAULT_TEXT_COLOR,
    h3: theme?.headingColors?.[3] ?? DEFAULT_TEXT_COLOR,
    h4: theme?.headingColors?.[4] ?? theme?.headingColors?.[3] ?? DEFAULT_TEXT_COLOR,
    body: theme?.bodyColor ?? DEFAULT_TEXT_COLOR,
    quote: theme?.quoteColor ?? DEFAULT_TEXT_COLOR,
    /** quoteColor가 명시되었는지 — blockquote charPr 분기에 사용 (baseline 호환) */
    hasQuoteOption: theme?.quoteColor !== void 0,
    tableHeader: theme?.tableHeaderColor ?? theme?.bodyColor ?? DEFAULT_TEXT_COLOR,
    tableHeaderBold: !!theme?.tableHeaderBold
  };
}
function escapeXml(text) {
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function escapeTextXml(text) {
  return escapeXml(text).replace(/\u00a0/g, "<hp:nbSpace/>");
}
function headingParaPrId(level) {
  if (level === 1) return PARA_H1;
  if (level === 2) return PARA_H2;
  if (level === 3) return PARA_H3;
  return PARA_H4;
}
function headingCharPrId(level) {
  if (level === 1) return CHAR_H1;
  if (level === 2) return CHAR_H2;
  if (level === 3) return CHAR_H3;
  return CHAR_H4;
}
function charPr(id, height, bold, italic, fontId = 0, textColor = DEFAULT_TEXT_COLOR, ratioPct = 100, restFont = fontId, spacingPct = 0) {
  const boldAttr = bold ? ` bold="1"` : "";
  const italicAttr = italic ? ` italic="1"` : "";
  const effFont = fontId;
  const boldEl = bold ? `<hh:bold/>` : "";
  return `      <hh:charPr id="${id}" height="${height}" textColor="${escapeXml(textColor)}" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1"${boldAttr}${italicAttr}>
        <hh:fontRef hangul="${effFont}" latin="${effFont}" hanja="${restFont}" japanese="${restFont}" other="${restFont}" symbol="${restFont}" user="${restFont}"/>
        <hh:ratio hangul="${ratioPct}" latin="${ratioPct}" hanja="${ratioPct}" japanese="100" other="100" symbol="100" user="100"/>
        <hh:spacing hangul="${spacingPct}" latin="${spacingPct}" hanja="${spacingPct}" japanese="0" other="0" symbol="0" user="0"/>
        <hh:relSz hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>
        <hh:offset hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>${boldEl}
      </hh:charPr>`;
}
function paraPr(id, opts = {}) {
  const { align = "JUSTIFY", spaceBefore = 0, spaceAfter = 0, lineSpacing = 160, indent = 0, left = 0, right = 0, keepWord = false, keepWithNext = false, outlineLevel, autoTab = false, widowOrphan = false } = opts;
  const breakNonLatin = keepWord ? "BREAK_WORD" : "KEEP_WORD";
  const snapGrid = keepWord ? "0" : "1";
  const heading = outlineLevel !== void 0 ? `<hh:heading type="OUTLINE" idRef="0" level="${outlineLevel}"/>` : `<hh:heading type="NONE" idRef="0" level="0"/>`;
  return `      <hh:paraPr id="${id}" tabPrIDRef="${autoTab ? 1 : 0}" condense="0" fontLineHeight="0" snapToGrid="${snapGrid}" suppressLineNumbers="0" checked="0" textDir="AUTO">
        <hh:align horizontal="${align}" vertical="BASELINE"/>
        ${heading}
        <hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="${breakNonLatin}" widowOrphan="${widowOrphan ? 1 : 0}" keepWithNext="${keepWithNext ? 1 : 0}" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/>
        <hh:autoSpacing eAsianEng="0" eAsianNum="0"/>
        <hh:margin><hc:intent value="${indent}" unit="HWPUNIT"/><hc:left value="${left}" unit="HWPUNIT"/><hc:right value="${right}" unit="HWPUNIT"/><hc:prev value="${spaceBefore}" unit="HWPUNIT"/><hc:next value="${spaceAfter}" unit="HWPUNIT"/></hh:margin>
        <hh:lineSpacing type="PERCENT" value="${lineSpacing}"/>
        <hh:border borderFillIDRef="1" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/>
      </hh:paraPr>`;
}
var GONGMUN_LIST_BASE = 8;
var GONGMUN_LIST_LEVELS = 8;
var GONGMUN_CENTER = GONGMUN_LIST_BASE + GONGMUN_LIST_LEVELS;
var GONGMUN_RIGHT = GONGMUN_CENTER + 1;
var GONGMUN_TBL_CENTER = GONGMUN_RIGHT + 1;
var GONGMUN_TBL_LEFT = GONGMUN_TBL_CENTER + 1;
var GJ_CHAR_DAE = 11;
var GJ_CHAR_DAE_BOLD = 12;
var GJ_CHAR_CHAM = 13;
var GJ_CHAR_CHAM_BOLD = 14;
var GJ_CHAR_CHAPTER_NUM = 15;
var GJ_CHAR_CHAPTER_TITLE = 16;
var GJ_CHAR_COVER_TITLE = 17;
var GJ_CHAR_COVER_SUB = 18;
var GJ_CHAR_TOC_LABEL = 19;
var GJ_CHAR_TOC_ROMAN = 20;
var GJ_CHAR_TOC_ITEM = 21;
var GJ_CHAR_TABLE = 22;
var GJ_CHAR_TABLE_BOLD = 23;
var GJ_CHAR_BAR = 24;
var GJ_CHAR_BODY_TITLE = 25;
var GJ_CHAR_TITLE_BAR = 26;
var GJ_CHAR_APPROVAL = 27;
var GJ_CHAR_SRC = 28;
var GJ_CHAR_SRC_BOLD = 29;
var GJ_CHAR_COUNT = GJ_CHAR_SRC_BOLD - GJ_CHAR_DAE + 1;
var GJ_PARA_CHAM = 20;
var GJ_PARA_COVER = 21;
var GJ_PARA_TOC_ITEM = 22;
var GJ_PARA_CHAPTER = 23;
var GJ_PARA_BAR = 24;
var GONGMUN_LIST_PLAIN_BASE = 25;
var GONGMUN_PARA_APPROVAL = GONGMUN_LIST_PLAIN_BASE + GONGMUN_LIST_LEVELS;
var GONGMUN_SRC_LEFT = GONGMUN_PARA_APPROVAL + 1;
var GONGMUN_LIST_VARIANT_BASE = GONGMUN_SRC_LEFT + 1;
var GJ_BF_CHAPTER_NUM = 3;
var GJ_BF_CHAPTER_GAP = 4;
var GJ_BF_CHAPTER_TITLE = 5;
var GJ_BF_BAR_DARK = 6;
var GJ_BF_BAR_LIGHT = 7;
var GJ_BF_TOC_BOX = 8;
var GJ_BF_TOC_STRIPE = 9;
function gongmunTableHeaderBf(richAssets) {
  return richAssets ? 10 : 3;
}
function borderFillEntry(id, b, fill) {
  const side = (name, v) => v ? `        <hh:${name} type="${v[2] ?? "SOLID"}" width="${v[0]}" color="${v[1]}"/>` : `        <hh:${name} type="NONE" width="0.1 mm" color="#000000"/>`;
  let brush = "";
  if (typeof fill === "string") {
    brush = `
        <hc:fillBrush><hc:winBrush faceColor="${fill}" hatchColor="#000000" alpha="0"/></hc:fillBrush>`;
  } else if (fill) {
    const type = fill.type ?? "RADIAL";
    const colors = fill.gradient.slice(0, 2).map((c) => `<hc:color value="${c}"/>`).join("");
    brush = `
        <hc:fillBrush><hc:gradation type="${type}" angle="${fill.angle ?? 0}" centerX="0" centerY="0" step="50" colorNum="2" stepCenter="50" alpha="0">${colors}</hc:gradation></hc:fillBrush>`;
  }
  return `      <hh:borderFill id="${id}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
${side("leftBorder", b.l)}
${side("rightBorder", b.r)}
${side("topBorder", b.t)}
${side("bottomBorder", b.b)}${brush}
      </hh:borderFill>`;
}
function pageNumCtrl() {
  return `<hp:ctrl><hp:pageNum pos="BOTTOM_CENTER" formatType="DIGIT" sideChar="-"/></hp:ctrl>`;
}
function newPageNumCtrl(num = 1) {
  return `<hp:ctrl><hp:newNum num="${num}" numType="PAGE"/></hp:ctrl>`;
}
function pageHidingCtrl(hideHeader = false) {
  return `<hp:ctrl><hp:pageHiding hideHeader="${hideHeader ? 1 : 0}" hideFooter="0" hideMasterPage="0" hideBorder="0" hideFill="0" hidePageNum="1"/></hp:ctrl>`;
}
var GONGMUN_TBL_CHAR = 11;
var GONGMUN_TBL_CHAR_BOLD = 12;
var GONGMUN_TBL_PT = 1200;
var GONGMUN_TITLE_BAR_CHAR = 13;
var GONGMUN_APPROVAL_CHAR = 14;
var GONGMUN_SRC_CHAR = 15;
var GONGMUN_SRC_CHAR_BOLD = 16;
function srcCaptionPt(bodyHeight) {
  return Math.max(bodyHeight - 300, 1e3);
}
var CHAR_VARIANT_BASE = CHAR_QUOTE + 1;
function charVariantBase(richAssets, isGongmun = true) {
  if (!isGongmun) return CHAR_VARIANT_BASE;
  return richAssets ? CHAR_VARIANT_BASE + GJ_CHAR_COUNT : CHAR_VARIANT_BASE + (GONGMUN_SRC_CHAR_BOLD - GONGMUN_TBL_CHAR + 1);
}
var GONGMUN_BODY_RATIO = 95;

// src/hwpx/gen-gongmun-extra.ts
var extraTableId = EXTRA_TABLE_ID_BASE;
function resetExtraTableIds() {
  extraTableId = EXTRA_TABLE_ID_BASE;
}
function tbl(rows, w, h, cols) {
  return `<hp:tbl id="${++extraTableId}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="0" rowCnt="${rows.length}" colCnt="${cols}" cellSpacing="0" borderFillIDRef="1" noAdjust="1"><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="283" right="283" top="283" bottom="283"/><hp:inMargin left="141" right="141" top="141" bottom="141"/>` + rows.map((r) => `<hp:tr>${r}</hp:tr>`).join("") + `</hp:tbl>`;
}
function tc(opts) {
  return `<hp:tc name="${opts.name ?? ""}" header="0" hasMargin="0" protect="0" editable="1" dirty="0" borderFillIDRef="${opts.bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${opts.vAlign ?? "CENTER"}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${opts.paras}</hp:subList><hp:cellAddr colAddr="${opts.col}" rowAddr="${opts.row}"/><hp:cellSpan colSpan="${opts.colSpan ?? 1}" rowSpan="${opts.rowSpan ?? 1}"/><hp:cellSz width="${opts.w}" height="${opts.h}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
}
function para(text, paraPrId, charPrId) {
  return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"><hp:run charPrIDRef="${charPrId}"><hp:t>${escapeTextXml(text)}</hp:t></hp:run></hp:p>`;
}
var APPROVAL_COL_W = 7085;
var APPROVAL_LABEL_H = 1300;
var APPROVAL_SIGN_H = 4200;
function buildApprovalTable(labels, reg, approvalCharPr) {
  const n = labels.length;
  const w = APPROVAL_COL_W * n;
  const bfAt = (row, col) => reg.get({
    t: row === 0 ? "thick" : "thin",
    b: row === 1 ? "thick" : "thin",
    l: col === 0 ? "thick" : "thin",
    r: col === n - 1 ? "thick" : "thin"
  });
  const labelRow = labels.map(
    (label, c) => tc({ bf: bfAt(0, c), row: 0, col: c, w: APPROVAL_COL_W, h: APPROVAL_LABEL_H, paras: para(label, GONGMUN_PARA_APPROVAL, approvalCharPr) })
  ).join("");
  const signRow = labels.map(
    (_, c) => tc({ bf: bfAt(1, c), row: 1, col: c, w: APPROVAL_COL_W, h: APPROVAL_SIGN_H, paras: para("", GONGMUN_PARA_APPROVAL, approvalCharPr) })
  ).join("");
  const table2 = tbl([labelRow, signRow], w, APPROVAL_LABEL_H + APPROVAL_SIGN_H, n);
  return `<hp:p paraPrIDRef="${GONGMUN_RIGHT}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table2}</hp:run></hp:p>`;
}
function hasEndMark(lastText) {
  return /(^|\s)끝\s*\.\s*$/.test(lastText.trim());
}
function buildEndMark() {
  return para("  \uB05D.", PARA_NORMAL, CHAR_NORMAL);
}
var TITLE_BOX = { barH: 382, titleH: 2850, color: "#0080C0", gradient: ["#0080C0", "#3CBFFF"] };
function buildTitleBox(title, titleCharPr, barCharPr, bodyWidth, reg) {
  const w = bodyWidth - 280;
  const outer = { t: "thin", b: "thin", l: "thin", r: "thin" };
  const barTop = reg.get({ ...outer, fill: TITLE_BOX.color });
  const barBottom = reg.get({ ...outer, fill: { gradient: TITLE_BOX.gradient } });
  const mid = reg.get(outer);
  const barPara = para("", GJ_PARA_BAR, barCharPr);
  const rows = [
    tc({ bf: barTop, row: 0, col: 0, w, h: TITLE_BOX.barH, paras: barPara }),
    tc({ bf: mid, row: 1, col: 0, w, h: TITLE_BOX.titleH, paras: para(title, GONGMUN_TBL_CENTER, titleCharPr), name: "__kordoc_h1" }),
    tc({ bf: barBottom, row: 2, col: 0, w, h: TITLE_BOX.barH, paras: barPara })
  ];
  const table2 = tbl(rows, w, TITLE_BOX.barH * 2 + TITLE_BOX.titleH, 1);
  return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table2}</hp:run></hp:p>`;
}

// src/hwpx/fit-line.ts
var RATIOS = [100, 97, 95, 92, 90, 87, 85];
var SPACINGS = [0, -3, -5];
function safety(faceClass, approx, limit) {
  const k = faceClass.startsWith("font:") ? 0.98 : approx;
  return limit === void 0 ? k : Math.min(k, limit);
}
function fitOneLine(text, font, pt, availHu, minPt = Math.max(pt - 3, 10), minRatio = 85, safetyLimit) {
  const faceClass = faceClassForGen(font);
  const avail = availHu * safety(faceClass, 0.98, safetyLimit);
  const fits = (p, r, s) => measureTextWidth(text, p * 100, r, { spacingPct: s, faceClass }) <= avail;
  if (fits(pt, 100, 0)) return { pt, ratio: 100, spacing: 0, overflow: false };
  const ratios = RATIOS.filter((r) => r >= minRatio);
  for (let p = pt; p >= minPt; p--) {
    for (const r of ratios) for (const s of SPACINGS) {
      if (fits(p, r, s)) return { pt: p, ratio: r, spacing: s, overflow: false };
    }
  }
  return { pt: minPt, ratio: ratios[ratios.length - 1], spacing: SPACINGS[SPACINGS.length - 1], overflow: true };
}
var SQUEEZE = (() => {
  const out = [];
  for (let sp = -1; sp >= -12; sp--) out.push([100, sp]);
  for (const r of [97, 95, 92, 90, 88]) for (let sp = 0; sp >= -12; sp--) out.push([r, sp]);
  return out;
})();
var LOOSE_LIMIT = 1;
var PULL_TAIL = 0.5;
var PULL_MAX = 0.15;
var squeezeOf = (r, sp) => 1 - r / 100 * (1 + sp / 100);
var ORPHAN_RATIO = 0.22;
var ORPHAN_COST = 1.5;
var COMPRESS_COST = 10;
function worstLooseness(text, starts, firstW, contW, h, ratio, spacing, faceClass) {
  const spaceW = 0.5 * h * (ratio / 100) * (1 + spacing / 100);
  let worst = 0;
  for (let i = 0; i + 1 < starts.length; i++) {
    const seg = text.slice(starts[i], starts[i + 1]).replace(/ +$/, "");
    const slack = (i === 0 ? firstW : contW) - measureTextWidth(seg, h, ratio, { faceClass, spacingPct: spacing });
    const spaces = (seg.match(/ /g) ?? []).length;
    worst = Math.max(worst, slack / (Math.max(spaces, 1) * spaceW));
  }
  return worst;
}
function fitParagraph(text, font, pt, firstW, contW, minRatio = 88, orphanRatio = ORPHAN_RATIO, safetyLimit) {
  const faceClass = faceClassForGen(font);
  const h = pt * 100;
  const k = safety(faceClass, 0.95, safetyLimit);
  const f = firstW * k, c = contW * k;
  const ladder = [[100, 0], ...SQUEEZE.filter(([r]) => r >= minRatio)];
  const base = simulateWrap(text, f, c, h, 100, "keep", { faceClass });
  if (base.lines < 2) return null;
  const prepared = prepareWrap(text, "keep", { faceClass });
  const wraps = /* @__PURE__ */ new Map([["100:0", base]]);
  const looseness = /* @__PURE__ */ new Map();
  const wrap = (r, sp) => {
    const key = `${r}:${sp}`;
    let w = wraps.get(key);
    if (!w) {
      w = simulateWrap(text, f, c, h, r, "keep", { faceClass, spacingPct: sp, prepared });
      wraps.set(key, w);
    }
    return w;
  };
  const looseAt = (r, sp, w) => {
    const key = `${r}:${sp}`;
    let loose = looseness.get(key);
    if (loose === void 0) {
      loose = worstLooseness(text, w.starts, f, c, h, r, sp, faceClass);
      looseness.set(key, loose);
    }
    return loose;
  };
  if (base.lastLineWidth <= c * PULL_TAIL) {
    let pull = null;
    for (const [r, sp] of ladder) {
      const amt = squeezeOf(r, sp);
      if (amt > PULL_MAX + 1e-9 || pull && amt >= pull.amt - 1e-9) continue;
      const w = wrap(r, sp);
      if (w.lines < base.lines && looseAt(r, sp, w) <= LOOSE_LIMIT) pull = { r, sp, amt };
    }
    if (pull) return { ratio: pull.r, spacing: pull.sp };
  }
  let baseLines = 0;
  let best = null;
  for (const [r, sp] of ladder) {
    const w = wrap(r, sp);
    if (!best) {
      if (w.lines < 2) return null;
      baseLines = w.lines;
    }
    if (w.lines > baseLines) continue;
    const orphan = w.lines > 1 && w.lastLineWidth <= contW * orphanRatio;
    const loose = looseAt(r, sp, w);
    const cost = Math.max(0, loose - LOOSE_LIMIT) + (orphan ? ORPHAN_COST : 0) + squeezeOf(r, sp) * COMPRESS_COST;
    if (r === 100 && sp === 0 && cost === 0) return null;
    if (!best || cost < best.cost - 1e-9) best = { r, sp, cost };
  }
  return best && (best.r !== 100 || best.sp !== 0) ? { ratio: best.r, spacing: best.sp } : null;
}
var LIST_BREAK = /* @__PURE__ */ new Set([..."\xB7,\u3001/"]);
function fitCharBreaks(text, font, pt, firstW, contW, minRatio = 88, safetyLimit) {
  const faceClass = faceClassForGen(font);
  const h = pt * 100;
  const k = safety(faceClass, 0.95, safetyLimit);
  if (!text.split(/ +/).some((w) => measureTextWidth(w, h, 100, { faceClass }) > contW * k)) return null;
  const prepared = prepareWrap(text, "charAll", { faceClass });
  let best = null;
  for (const [r, sp] of [[100, 0], ...SQUEEZE.filter(([r2]) => r2 >= minRatio)]) {
    const amt = squeezeOf(r, sp);
    if (amt > PULL_MAX + 1e-9 || best && amt >= best.amt - 1e-9) continue;
    const wrapAt = (s) => simulateWrap(text, firstW * s, contW * s, h, r, "charAll", { faceClass, spacingPct: sp, prepared }).starts;
    const starts = wrapAt(1);
    if (wrapAt(0.99).join() !== starts.join() || wrapAt(1.01).join() !== starts.join()) continue;
    if (!starts.slice(1).every((s) => text[s - 1] === " " || LIST_BREAK.has(text[s - 1]))) continue;
    if (worstLooseness(text, starts, firstW, contW, h, r, sp, faceClass) > LOOSE_LIMIT) continue;
    best = { r, sp, amt };
  }
  return best ? { ratio: best.r, spacing: best.sp } : null;
}

// src/hwpx/gen-frame-seoul.ts
var frameTableId = EXTRA_TABLE_ID_BASE + 500;
function resetFrameTableIds() {
  frameTableId = EXTRA_TABLE_ID_BASE + 500;
}
var BF_NONE = 1;
function ftbl(rows, w, h, cols, opts = {}) {
  return `<hp:tbl id="${++frameTableId}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="0" rowCnt="${rows.length}" colCnt="${cols}" cellSpacing="0" borderFillIDRef="${opts.bf ?? BF_NONE}" noAdjust="1"><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="${opts.bottomGap ?? 0}"/><hp:inMargin left="140" right="140" top="140" bottom="140"/>` + rows.map((r) => `<hp:tr>${r}</hp:tr>`).join("") + `</hp:tbl>`;
}
function host(tableXml2, paraPrId, charPrId, extra = "") {
  return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"${extra}><hp:run charPrIDRef="${charPrId}">${tableXml2}</hp:run></hp:p>`;
}
function scale(cols, w) {
  const sum = cols.reduce((a, b) => a + b, 0);
  const out = cols.map((c) => Math.round(c / sum * w));
  out[out.length - 1] += w - out.reduce((a, b) => a + b, 0);
  return out;
}
function spacedOrgName(org) {
  const t = org.trim();
  if (/\s/.test(t) || [...t].length > 6) return t;
  return [...t].join("  ");
}
function coverOrgName(org) {
  const t = org.trim();
  if (/[\s○◯]/.test(t) || [...t].length > 5) return t;
  return [...t].join(" ");
}
function buildDocHeadTable(h, ctx) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 366;
  const [cLabel, cValue, cPad] = scale([6949, 35068, 7223], w);
  const center = reg.para({ align: "CENTER", lineSp: 160 });
  const left = reg.para({ align: "LEFT", lineSp: 160 });
  const c10 = reg.char({ font: frame.font, pt: 10 });
  const c10b = reg.char({ font: frame.font, pt: 10, bold: true });
  const c20b = reg.char({ font: frame.font, pt: 20, bold: true });
  const c14 = reg.char({ font: frame.font, pt: 14 });
  const bottomLine = bf.get({ t: "none", b: "thin", l: "none", r: "none" });
  const rows = [];
  let r = 0;
  if (h.slogan) {
    rows.push(tc({ bf: BF_NONE, row: r++, col: 0, w, h: 2416, colSpan: 3, paras: para(h.slogan, center, c10) }));
  }
  rows.push(
    tc({ bf: BF_NONE, row: r, col: 0, w: cLabel, h: 5608, paras: para("", center, c10) }) + tc({ bf: BF_NONE, row: r, col: 1, w: cValue, h: 5608, paras: para(spacedOrgName(h.org ?? ""), center, c20b) }) + tc({ bf: BF_NONE, row: r, col: 2, w: cPad, h: 5608, paras: para("", center, c10) })
  );
  r++;
  rows.push(tc({ bf: BF_NONE, row: r++, col: 0, w, h: 1563, colSpan: 3, paras: para("", left, c10b) }));
  const labeled = (label, value, height2, bfId) => tc({ bf: bfId, row: r, col: 0, w: cLabel, h: height2, paras: para(label, left, c14) }) + tc({ bf: bfId, row: r, col: 1, w: cValue + cPad, h: height2, colSpan: 2, paras: para(value, left, c14) });
  rows.push(labeled(" \uC218\uC2E0 ", h.to ?? "", 2097, BF_NONE));
  r++;
  rows.push(labeled("(\uACBD\uC720)", h.via ?? "", 2380, BF_NONE));
  r++;
  rows.push(labeled(" \uC81C\uBAA9 ", h.title ?? "", 2248, bottomLine));
  r++;
  const height = rows.length === 6 ? 16312 : 13896;
  return host(ftbl(rows, w, height, 3, { bottomGap: 852 }), reg.para({ align: "LEFT", lineSp: 100 }), c10);
}
function splitTitleName(s) {
  const t = s.trim();
  const i = t.lastIndexOf(" ");
  return i > 0 ? { title: t.slice(0, i).trim(), name: t.slice(i + 1).trim() } : { title: "", name: t };
}
function buildDocFootTable(f, ctx, internal) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 86;
  const GRID = 48;
  const unit = Math.floor(w / GRID);
  const c10 = reg.char({ font: frame.font, pt: 10 });
  const c11b = reg.char({ font: frame.font, pt: 11, bold: true });
  const c9b = reg.char({ font: frame.font, pt: 9, bold: true });
  const c18b = reg.char({ font: frame.font, pt: 18, bold: true });
  const c3 = reg.char({ font: frame.font, pt: 3 });
  const center = reg.para({ align: "CENTER", lineSp: 100 });
  const left = reg.para({ align: "LEFT", lineSp: 100 });
  const gray = bf.get({ t: "none", b: "none", l: "none", r: "none", fill: "#CCCCCC" });
  const spans = (widths) => {
    const sum = widths.reduce((a, b) => a + b, 0);
    const out = widths.map((x) => Math.max(1, Math.round(x / sum * GRID)));
    let diff = GRID - out.reduce((a, b) => a + b, 0);
    for (let i = out.length - 1; diff !== 0 && i >= 0; i = (i - 1 + out.length) % out.length) {
      if (diff > 0) {
        out[i]++;
        diff--;
      } else if (out[i] > 1) {
        out[i]--;
        diff++;
      }
    }
    return out;
  };
  const rows = [];
  let r = 0;
  const row = (h, specs) => {
    let col = 0;
    let xml = "";
    specs.forEach((sp, i) => {
      const last = i === specs.length - 1;
      const span = last ? GRID - col : sp.span;
      const cw = last ? w - col * unit : span * unit;
      xml += tc({ bf: sp.bf ?? BF_NONE, row: r, col, w: cw, h, colSpan: span, rowSpan: sp.rowSpan, vAlign: sp.vAlign, paras: para(sp.text, sp.pp ?? left, sp.cp ?? c10) });
      col += span;
    });
    rows.push(xml);
    r++;
  };
  {
    const [a, b, c] = spans([7981, 32099, 9440]);
    row(4042, [{ span: a, text: "" }, { span: b, text: internal ? "" : f.sender ?? "", cp: c18b, pp: center }, { span: c, text: "" }]);
  }
  if (f.recipients) {
    const [a] = spans([4843, 44677]);
    row(2880, [{ span: a, text: "\uC218\uC2E0\uC790", vAlign: "TOP" }, { span: GRID - a, text: f.recipients, vAlign: "TOP" }]);
  } else {
    row(1280, [{ span: GRID, text: "" }]);
  }
  row(1146, [{ span: GRID, text: "", cp: c3, pp: center, bf: gray }]);
  {
    const n = Math.max(f.approvers.length, 1);
    const unitW = [6909, 4625, 983];
    const titleW = (t) => Math.max(unitW[0], Math.round(measureTextWidth(t, 1e3, 100, { faceClass: "fixedPitch" })) + 280 + unit + 300);
    const widths = [];
    for (let i = 0; i < n; i++) {
      widths.push(titleW(f.approvers[i]?.title ?? ""), unitW[1]);
      if (i < n - 1) widths.push(unitW[2]);
    }
    const used = widths.reduce((a, b) => a + b, 0);
    if (used < w) widths.push(w - used);
    const sp = spans(widths);
    const top = [], bottom = [];
    let k = 0;
    for (let i = 0; i < n; i++) {
      const ap = f.approvers[i] ?? { title: "", name: "" };
      top.push({ span: sp[k++], text: ap.title, pp: center, rowSpan: 2 });
      const signSpan = sp[k++];
      top.push({ span: signSpan, text: ap.date ?? "", cp: c9b, pp: center });
      bottom.push({ span: signSpan, text: ap.name, cp: c11b, pp: center });
      if (i < n - 1) top.push({ span: sp[k++], text: "", rowSpan: 2 });
    }
    if (k < sp.length) top.push({ span: sp[k], text: "", rowSpan: 2 });
    let col = 0, xmlTop = "", xmlBottom = "";
    let bi = 0;
    top.forEach((s, i) => {
      const last = i === top.length - 1;
      const span = last ? GRID - col : s.span;
      const cw = last ? w - col * unit : span * unit;
      xmlTop += tc({ bf: BF_NONE, row: r, col, w: cw, h: s.rowSpan ? 2198 : 1100, colSpan: span, rowSpan: s.rowSpan, paras: para(s.text, s.pp ?? left, s.cp ?? c10) });
      if (!s.rowSpan) {
        const b = bottom[bi++];
        xmlBottom += tc({ bf: BF_NONE, row: r + 1, col, w: cw, h: 1098, colSpan: span, paras: para(b.text, b.pp ?? center, b.cp ?? c11b) });
      }
      col += span;
    });
    rows.push(xmlTop, xmlBottom);
    r += 2;
  }
  {
    const [a] = spans([4455, 45065]);
    const coop = f.cooperators.map((c) => `${c.title} ${c.name}`.trim()).join("      ");
    row(2700, [{ span: a, text: "\uD611\uC870\uC790" }, { span: GRID - a, text: coop }]);
  }
  row(1400, [{ span: GRID, text: "" }]);
  {
    const [a, b, c] = spans([3340, 21532, 3301, 21347]);
    row(2280, [{ span: a, text: "\uC2DC\uD589" }, { span: b, text: f.docNum ?? "" }, { span: c, text: "\uC811\uC218" }, { span: 0, text: f.receive ?? "" }]);
  }
  {
    const [a, b, c, d] = spans([1597, 3902, 21934, 761, 21326]);
    row(1280, [{ span: a, text: "\uC6B0" }, { span: b, text: f.zip ?? "" }, { span: c, text: f.address ?? "" }, { span: d, text: "/" }, { span: 0, text: f.site ?? "" }]);
  }
  {
    const sp = spans([2750, 8006, 3196, 8311, 899, 14327, 792, 11239]);
    const vals = ["\uC804\uD654", f.phone ?? "", "/\uC804\uC1A1", f.fax ?? "", "/", f.email ?? "", "/", f.disclosure ?? ""];
    row(2e3, vals.map((v, i) => ({ span: sp[i], text: v })));
  }
  row(1e3, [{ span: GRID, text: "" }]);
  const height = rows.length * 1500;
  return host(ftbl(rows, w, height, GRID), reg.para({ align: "LEFT", lineSp: 100 }), c10);
}
function buildReportTitleTable(title, contact, ctx) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 566;
  const fit = fitOneLine(title, frame.titleFont, frame.titlePt, w - 2 * 140 - 400, 20);
  const cTitle = reg.char({ font: frame.titleFont, pt: fit.pt, bold: true, ratio: fit.ratio, spacing: fit.spacing });
  const center = reg.para({ align: "CENTER", lineSp: 130 });
  const rows = [];
  const titleBf = bf.get({ t: "thick", b: contact ? "mid" : "thick", l: "none", r: "none" });
  rows.push(tc({ bf: titleBf, row: 0, col: 0, w, h: 4084, paras: para(title, center, cTitle), name: "__kordoc_h1" }));
  let h = 4084;
  if (contact) {
    const cContact = reg.char({ font: frame.contactFont, pt: frame.contactPt });
    rows.push(tc({ bf: bf.get({ t: "mid", b: "thick", l: "none", r: "none" }), row: 1, col: 0, w, h: 1943, paras: para(contact, center, cContact) }));
    h += 1943;
  }
  return { xml: host(ftbl(rows, w, h, 1, { bottomGap: 600 }), reg.para({ align: "CENTER", lineSp: 100 }), cTitle), overflow: fit.overflow };
}
var CHAPTER_BAND_DEFAULT = { color: "#003366", textColor: "#FFFFFF", numFont: "HY\uD5E4\uB4DC\uB77C\uC778M", numPt: 17 };
function buildChapterBand(roman, title, ctx, spec, before) {
  const { reg, bf } = ctx;
  const w = ctx.W;
  const numW = 3100, gap = 400, h = 2600;
  const titleW = w - numW - gap;
  const fit = fitOneLine(title, spec.titleFont, spec.titlePt, titleW - 700, spec.titlePt - 3);
  const numBf = bf.get({ t: "none", b: "none", l: "none", r: "none", fill: spec.color });
  const gapBf = bf.get({ t: "none", b: "none", l: "none", r: "none" });
  const titleBf = bf.get({ t: "none", b: "thick", l: "none", r: "none" });
  const cNum = reg.char({ font: spec.numFont, pt: spec.numPt, bold: true, color: spec.textColor });
  const cTitle = reg.char({ font: spec.titleFont, pt: fit.pt, bold: true, ratio: fit.ratio, spacing: fit.spacing });
  const center = reg.para({ align: "CENTER", lineSp: 130 });
  const left = reg.para({ align: "LEFT", lineSp: 130, left: 300 });
  const row = tc({ bf: numBf, row: 0, col: 0, w: numW, h, paras: para(roman, center, cNum), vAlign: "CENTER" }) + tc({ bf: gapBf, row: 0, col: 1, w: gap, h, paras: para("", center, cNum), vAlign: "CENTER" }) + tc({ bf: titleBf, row: 0, col: 2, w: titleW, h, paras: para(title, left, cTitle), name: "__kordoc_h2", vAlign: "CENTER" });
  return { xml: host(ftbl([row], w, h, 3, { bottomGap: 1e3 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cTitle), overflow: fit.overflow };
}
var MM05 = ["0.5 mm", "#000000"];
var BANGCHIM_BLUE = "#0000FF";
function buildBangchimTitleTable(title, subtitle, contact, ctx) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 566;
  const fit = fitOneLine(title, frame.titleFont, frame.titlePt, w - 2 * 141 - 400, 20);
  const cTitle = reg.char({ font: frame.titleFont, pt: fit.pt, bold: true, ratio: fit.ratio, spacing: fit.spacing });
  const center = reg.para({ align: "CENTER", lineSp: 120 });
  let paras = para(title, center, cTitle);
  let h = Math.round(fit.pt * 100 * 1.2) + 1400;
  if (subtitle) {
    paras += para(subtitle, center, reg.char({ font: frame.titleFont, pt: 18, bold: true, color: BANGCHIM_BLUE }));
    h += 1800;
  }
  const rows = [tc({ bf: bf.get({ t: "thick", b: contact ? "mid" : "thick", l: "none", r: "none" }), row: 0, col: 0, w, h, paras, name: "__kordoc_h1" })];
  if (contact) {
    const p = reg.para({ align: "DISTRIBUTE", lineSp: 160, left: 300 });
    rows.push(tc({ bf: bf.get({ t: "mid", b: "thick", l: "none", r: "none" }), row: 1, col: 0, w, h: 1482, paras: para(contact, p, reg.char({ font: frame.contactFont, pt: frame.contactPt })) }));
    h += 1482;
  }
  return { xml: host(ftbl(rows, w, h, 1, { bottomGap: 600 }), reg.para({ align: "CENTER", lineSp: 100 }), cTitle), overflow: fit.overflow };
}
function buildBangchimSummary(text, ctx) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 566;
  const pad = 566, left = 500;
  const avail = w - 2 * pad - left;
  const p = reg.para({ align: "JUSTIFY", lineSp: 140, left });
  const c = reg.char({ font: frame.summaryFont, pt: frame.summaryPt, bold: true });
  const bodies = text.split("\n").map((l) => l.trim().replace(/^[□■○ㅇ◦●\-–ㆍ·•]\s*/u, "")).filter(Boolean);
  let lines = 0;
  for (const b of bodies) lines += simulateWrap(b, avail, avail, frame.summaryPt * 100, 100, "keep", { faceClass: faceClassForGen(frame.summaryFont) }).lines;
  const h = lines * Math.round(frame.summaryPt * 100 * 1.4) + 2 * pad;
  const row = tc({ bf: bf.get({ t: "thick", b: "thick", l: "thick", r: "thick", fill: frame.summaryFill }), row: 0, col: 0, w, h, paras: bodies.map((b) => para(b, p, c)).join(""), name: "__kordoc_summary" }).replace('<hp:cellMargin left="141" right="141" top="141" bottom="141"/>', `<hp:cellMargin left="${pad}" right="${pad}" top="${pad}" bottom="${pad}"/>`);
  return { xml: host(ftbl([row], w, h, 1, { bottomGap: 600 }), reg.para({ align: "CENTER", lineSp: 100 }), c), lines };
}
function buildSquareChapter(label, title, ctx, st, before) {
  const { reg, bf } = ctx;
  const numW = 3223, gapW = 1414, h = 3014;
  const maxTitle = ctx.W - numW - gapW;
  const fit = fitOneLine(title, st.font, st.pt, maxTitle - 1200, st.pt - 3);
  const textW2 = measureTextWidth(title, Math.round(fit.pt * 100), fit.ratio, { faceClass: faceClassForGen(st.font), spacingPct: fit.spacing });
  const titleW = Math.min(maxTitle, Math.max(14e3, Math.round(textW2) + 1200));
  const cNum = /^[Ⅰ-Ⅻ]+$/u.test(label) ? reg.char({ font: "HY\uACAC\uBA85\uC870", pt: 19, bold: true }) : reg.char({ font: st.font, pt: st.pt });
  const cTitle = reg.char({ font: st.font, pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
  const center = reg.para({ align: "CENTER", lineSp: 150, left: 300 });
  const row = tc({ bf: bf.get({ t: MM05, b: MM05, l: MM05, r: MM05 }), row: 0, col: 0, w: numW, h, paras: para(label, center, cNum) }) + tc({ bf: bf.get({ t: "none", b: "none", l: MM05, r: "none" }), row: 0, col: 1, w: gapW, h, paras: para("", reg.para({ align: "JUSTIFY", lineSp: 160 }), cTitle) }) + tc({ bf: bf.get({ t: MM05, b: MM05, l: "none", r: "none" }), row: 0, col: 2, w: titleW, h, paras: para(title, center, cTitle), name: "__kordoc_h2" });
  const w = numW + gapW + titleW;
  return { xml: host(ftbl([row], w, h, 3, { bottomGap: 600 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cTitle), overflow: fit.overflow };
}
function buildBangchimSectionBand(n, title, ctx, before) {
  const { reg, bf } = ctx;
  const w = ctx.W - 720, numW = 3400, gapW = 565, h = 2551;
  const titleW = w - numW - gapW;
  const fit = fitOneLine(title, "HY\uACAC\uACE0\uB515", 17, titleW - 700, 14);
  const cNum = reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 16, color: "#FFFFFF" });
  const cTitle = reg.char({ font: "HY\uACAC\uACE0\uB515", pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
  const row = tc({ bf: bf.get({ t: "none", b: ["0.1 mm", "#CCCCCC"], l: "none", r: "none", fill: "#437FC1" }), row: 0, col: 0, w: numW, h, paras: para(String(n), reg.para({ align: "CENTER", lineSp: 160 }), cNum) }) + tc({ bf: bf.get({ t: "none", b: "none", l: "none", r: "none" }), row: 0, col: 1, w: gapW, h, paras: para("", reg.para({ align: "CENTER", lineSp: 160 }), cNum) }) + tc({ bf: bf.get({ t: "none", b: "none", l: "none", r: "none", fill: "#E5E5E5" }), row: 0, col: 2, w: titleW, h, paras: para(` ${title}`, reg.para({ align: "JUSTIFY", lineSp: 190 }), cTitle), name: "__kordoc_h3" });
  return { xml: host(ftbl([row], w, h, 3, { bottomGap: 600 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cTitle), overflow: fit.overflow };
}
function buildBangchimSubhead(n, title, ctx, before) {
  const { reg } = ctx;
  const mark = n >= 1 && n <= 10 ? String.fromCodePoint(10101 + n) : `${n}.`;
  const p = reg.para({ align: "JUSTIFY", lineSp: 200, before, keepWithNext: true });
  return `<hp:p paraPrIDRef="${p}" styleIDRef="0"><hp:run charPrIDRef="${reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 16, bold: true })}"><hp:t>${escapeXml(mark)} </hp:t></hp:run><hp:run charPrIDRef="${reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 16 })}"><hp:t>${escapeXml(title)}</hp:t></hp:run></hp:p>`;
}
var SENTENCE_END = /[가-힣)\]'’"”」』][.?!](?=\s+\S)/g;
var LIST_MARK = /(?:^|[\s,])[가나다라마바사아자차카타파하]$/;
function summaryWarnings(text, lines) {
  const out = [];
  if (lines > 3) out.push(`\uC694\uC57D\uBC15\uC2A4\uAC00 ${lines}\uC904\uC785\uB2C8\uB2E4 \u2014 \uBCF4\uACE0 \uBAA9\uC801\uC744 \uD55C \uBB38\uC7A5(\uC27C\uD45C \uD5C8\uC6A9) 3\uC904 \uC774\uB0B4 "\u2026\uD558\uACE0\uC790 \uD568"\uC73C\uB85C \uC904\uC774\uC138\uC694`);
  const flat = text.split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
  const sentences = 1 + [...flat.matchAll(SENTENCE_END)].filter((m) => !LIST_MARK.test(flat.slice(0, m.index + 1))).length;
  if (sentences > 1) out.push(`\uC694\uC57D\uBC15\uC2A4\uAC00 ${sentences}\uBB38\uC7A5\uC785\uB2C8\uB2E4 \u2014 \uBCF4\uACE0 \uBAA9\uC801\uC744 \uD55C \uBB38\uC7A5(\uC27C\uD45C \uD5C8\uC6A9) 3\uC904 \uC774\uB0B4 "\u2026\uD558\uACE0\uC790 \uD568"\uC73C\uB85C \uBB36\uC73C\uC138\uC694`);
  return out;
}
var SUMMARY_PAD = 1e3;
function buildSummaryBox(text, ctx) {
  const { reg, bf, frame } = ctx;
  const w = ctx.W - 566;
  const avail = w - 280 - SUMMARY_PAD * 2;
  const p = reg.para({ align: "JUSTIFY", lineSp: 160, left: SUMMARY_PAD, right: SUMMARY_PAD });
  const bodies = text.split("\n").map((l) => l.trim().replace(/^[□■○ㅇ◦●\-–ㆍ·•]\s*/u, "")).filter(Boolean);
  let lines = 0;
  const paras = bodies.map((b) => {
    const f = fitParagraph(b, frame.summaryFont, frame.summaryPt, avail, avail);
    const c = reg.char({ font: frame.summaryFont, pt: frame.summaryPt, bold: true, ratio: f?.ratio ?? 100, spacing: f?.spacing ?? 0 });
    lines += simulateWrap(b, avail * 0.995, avail * 0.995, frame.summaryPt * 100, f?.ratio ?? 100, "keep", { faceClass: faceClassForGen(frame.summaryFont), spacingPct: f?.spacing ?? 0 }).lines;
    return para(b, p, c);
  });
  const h = lines * Math.round(frame.summaryPt * 100 * 1.6) + 280 + 600;
  const box = bf.get({ t: "thick", b: "thick", l: "thick", r: "thick", fill: frame.summaryFill });
  const row = tc({ bf: box, row: 0, col: 0, w, h, paras: paras.join(""), name: "__kordoc_summary" });
  return { xml: host(ftbl([row], w, h, 1, { bottomGap: 600 }), reg.para({ align: "CENTER", lineSp: 100 }), reg.char({ font: frame.summaryFont, pt: frame.summaryPt, bold: true })), lines };
}
function buildApprovalSeoul(labels, names, ctx) {
  const { reg, bf } = ctx;
  const n = labels.length;
  const colW = Math.min(8600, Math.floor(ctx.W * 0.55 / n));
  const w = colW * n;
  const c12 = reg.char({ font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 12 });
  const c12b = reg.char({ font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 12, bold: true });
  const center = reg.para({ align: "CENTER", lineSp: 100 });
  const edge = (row, col) => bf.get({
    t: row === 0 ? "thick" : "thin",
    b: row === 1 ? "thick" : "thin",
    l: col === 0 ? "thick" : "thin",
    r: col === n - 1 ? "thick" : "thin"
  });
  const top = labels.map((l, c) => tc({ bf: edge(0, c), row: 0, col: c, w: colW, h: 1765, paras: para(l, center, c12) })).join("");
  const sign = labels.map((_, c) => tc({ bf: edge(1, c), row: 1, col: c, w: colW, h: 4200, paras: para(names?.[c] ?? "", center, c12b) })).join("");
  return host(ftbl([top, sign], w, 5965, n, { bottomGap: 600 }), reg.para({ align: "RIGHT", lineSp: 100 }), c12);
}
function buildReportCover(inp, ctx) {
  const { reg, bf, frame } = ctx;
  const out = [];
  const cv = frame.cover;
  const c12 = reg.char({ font: cv?.infoFont ?? "\uD55C\uCEF4\uB3CB\uC6C0", pt: cv?.infoValuePt ?? 12 });
  const c12b = reg.char({ font: cv?.infoFont ?? "\uD55C\uCEF4\uB3CB\uC6C0", pt: cv?.infoLabelPt ?? 12, bold: true });
  const cAppr = cv ? reg.char({ font: cv.infoFont, pt: cv.approvalPt }) : c12;
  const center = reg.para({ align: "CENTER", lineSp: 100 });
  const centerAt = (k) => cv ? reg.para({ align: "CENTER", lineSp: cv.lineSp[k] }) : center;
  const blank2 = (pt = 15) => para("", reg.para({ align: "LEFT", lineSp: 160 }), reg.char({ font: "\uD55C\uCEF4\uB3CB\uC6C0", pt }));
  const infoRows = [["\uBB38\uC11C\uBC88\uD638", inp.docInfo?.docNum ?? ""], ["\uACB0\uC7AC\uC77C\uC790", inp.docInfo?.date ?? ""], ["\uACF5\uAC1C\uC5EC\uBD80", inp.docInfo?.disclosure ?? ""], ["\uBC29\uCE68\uBC88\uD638", inp.docInfo?.policyNo ?? ""]];
  const infoW = Math.round(ctx.W * 0.36);
  const labelFont = cv?.infoFont ?? "\uD55C\uCEF4\uB3CB\uC6C0", labelPt = cv?.infoLabelPt ?? 12;
  const labelNeed = Math.ceil(measureTextWidth("\uBB38\uC11C\uBC88\uD638", labelPt * 100, 100, { faceClass: faceClassForGen(labelFont) }) * 1.05) + 2 * 140 + 200;
  const [lw0] = scale([4200, 12800], infoW);
  const lw = Math.max(lw0, labelNeed), vw = infoW - lw;
  const infoXml = ftbl(infoRows.map(
    ([l, v], r) => tc({ bf: bf.get({ t: r === 0 ? "thick" : "thin", b: r === 3 ? "thick" : "thin", l: "thick", r: "thin" }), row: r, col: 0, w: lw, h: 1850, paras: para(l, centerAt("info"), c12b) }) + tc({ bf: bf.get({ t: r === 0 ? "thick" : "thin", b: r === 3 ? "thick" : "thin", l: "thin", r: "thick" }), row: r, col: 1, w: vw, h: 1850, paras: para(v, centerAt("info"), c12) })
  ), infoW, 1850 * 4, 2);
  let line = infoXml;
  if (inp.approval && inp.approval.length) {
    const n = inp.approval.length;
    const colW = Math.min(7600, Math.floor(ctx.W * 0.5 / n));
    const edge = (row, col) => bf.get({ t: row === 0 ? "thick" : "thin", b: row === 1 ? "thick" : "thin", l: col === 0 ? "thick" : "thin", r: col === n - 1 ? "thick" : "thin" });
    const top = inp.approval.map((l, c) => tc({ bf: edge(0, c), row: 0, col: c, w: colW, h: 1765, paras: para(l, centerAt("approval"), cAppr) })).join("");
    const sign = inp.approval.map((_, c) => tc({ bf: edge(1, c), row: 1, col: c, w: colW, h: 3600, paras: para("", center, c12b) })).join("");
    line += `</hp:run><hp:run charPrIDRef="${c12}"><hp:t> </hp:t></hp:run><hp:run charPrIDRef="${c12}">` + ftbl([top, sign], colW * n, 5365, n);
  }
  out.push(`<hp:p paraPrIDRef="${reg.para({ align: "DISTRIBUTE", lineSp: 100 })}" styleIDRef="0"><hp:run charPrIDRef="${c12}">${line}</hp:run></hp:p>`);
  const barH = cv?.bar.h ?? 200;
  const lineH = (pt, k) => pt * (cv ? cv.lineSp[k] : 100);
  const fixed = 1850 * 4 + 6e3 + 2 * barH + lineH(cv?.date.pt ?? 22, "date") + (inp.org ? lineH(cv?.org.pt ?? 24, "org") : 0) + (inp.dept ? lineH(cv?.dept.pt ?? 22, "dept") : 0);
  const blankPt = inp.bodyH ? Math.min(20, Math.floor((inp.bodyH - fixed - 1e3) / 14 / 160 * 10) / 10) : 20;
  for (let i = 0; i < 4; i++) out.push(blank2(blankPt));
  const w = ctx.W - 1200;
  const bar = bf.get({ t: "none", b: "none", l: "none", r: "none", fill: cv ? { gradient: [...cv.bar.gradient], type: "LINEAR", angle: 90 } : "#1F2FD6" });
  const fit = fitOneLine(inp.title, frame.titleFont, 27, w - 800, 22);
  const cT = reg.char({ font: frame.titleFont, pt: fit.pt, bold: true, ratio: fit.ratio, spacing: fit.spacing });
  const c1 = reg.char({ font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 1 });
  const barP = reg.para({ align: "CENTER", lineSp: 70 });
  const rows = [
    tc({ bf: bar, row: 0, col: 0, w, h: barH, paras: para("", barP, c1) }),
    tc({ bf: BF_NONE, row: 1, col: 0, w, h: 6e3, paras: para(inp.title, centerAt("title"), cT), name: "__kordoc_skip" }),
    tc({ bf: bar, row: 2, col: 0, w, h: barH, paras: para("", barP, c1) })
  ];
  out.push(host(ftbl(rows, w, 6e3 + 2 * barH, 1), reg.para({ align: "CENTER", lineSp: 100 }), cT));
  for (let i = 0; i < 2; i++) out.push(blank2(blankPt));
  out.push(para(inp.date, centerAt("date"), reg.char(cv ? cv.date : { font: frame.titleFont, pt: 22, bold: true })));
  for (let i = 0; i < 8; i++) out.push(blank2(blankPt));
  if (inp.org) out.push(para(coverOrgName(inp.org), centerAt("org"), reg.char(cv ? cv.org : { font: frame.titleFont, pt: 24, bold: true })));
  if (inp.dept) out.push(para(`(${inp.dept.replace(/^\(|\)$/g, "")})`, centerAt("dept"), reg.char(cv ? cv.dept : { font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 22, bold: true })));
  return out;
}

// src/hwpx/gen-frame-seoul-front.ts
var FONT = "\uB9D1\uC740 \uACE0\uB515";
var ORANGE = "#FF9D19";
var BLUE = "#0000FF";
var O = (t) => [t, 4, 100, ORANGE];
var HEAD1 = (gap = 4) => [[" ", 4], O("\u25C6"), [" ", gap]];
var GROUPS = [
  {
    title: "1. \uC77C\uBC18\uC0AC\uD56D",
    h: 2553,
    cats: [{
      label: "\uC815\uCC45\uC77C\uBC18",
      spacing: 0,
      items: [
        { h: 3914, indent: -2076, lineSp: 150, paras: [[...HEAD1(3), ["\uC81C\uBC18 \uBC95\uADDC\uC640 \uC2E4\uD0DC, \uC2E4\uC81C \uD604\uC7A5\uC758 \uC758\uACAC \uB4F1\uC744 \uAC80\uD1A0\uD558\uC600\uC2B5\uB2C8\uAE4C?", -5, 85], ["(\uBC95\uB839, \uADDC\uCE59, \uD1B5\uACC4\xB7\uBE45\uB370\uC774\uD130, \uC2DC\uBBFC\uC758\uACAC \uB4F1)", 1, 85]]] },
        { h: 5031, indent: -2080, lineSp: 160, paras: [[...HEAD1(), ["\uC815\uCC45(\uC0AC\uC5C5) \uC9D1\uD589\uC758 \uC9C1\xB7\uAC04\uC811\uC801 \uC601\uD5A5 \uBC0F \uD6A8\uACFC\uC131\uC744 \uBD84\uC11D\uD558\uC600\uC2B5\uB2C8\uAE4C?(\uAC08\uB4F1, \uC57D\uC790, \uC77C\uC790\uB9AC, \uC548\uC804, \uD0C4\uC18C \uAC10\uCD95 \uB4F1)", -1, 95]], [["     \u203B \uC57D\uC790 : \uD558\uB2E8 \uC138\uBD80 \uAC80\uD1A0\uD56D\uBAA9 \uC810\uAC80", -13, 100, BLUE, 9]]] },
        { h: 3914, indent: -2080, lineSp: 150, paras: [[...HEAD1(), ["\uC815\uCC45\xB7\uACC4\uD68D\xB7\uC804\uC2DC\uBB3C\xB7\uD64D\uBCF4\uBB3C \uB4F1\uC774 \uC5ED\uC0AC\uC801 \uC0AC\uC2E4\uC5D0 \uBD80\uD569\uD558\uB294\uC9C0 \uAC80\uD1A0\uD558\uC600\uC2B5\uB2C8\uAE4C?", 1, 90]]] },
        { h: 2431, indent: 0, lineSp: 150, paras: [[...HEAD1(), ["\uBD88\uD544\uC694\uD55C \uC678\uAD6D\uC5B4\xB7\uC678\uB798\uC5B4 \uD45C\uD604 \uB300\uC2E0 \uBC14\uB978 \uC6B0\uB9AC\uB9D0\uC744 \uC0AC\uC6A9\uD558\uC600\uC2B5\uB2C8\uAE4C?", -2, 93]]] },
        { h: 2431, indent: 0, lineSp: 150, paras: [[...HEAD1(), ["\uC815\uCC45\xB7\uACC4\uD68D \uB4F1\uC758 \uC9C0\uC18D\uAC00\uB2A5\uC131\uC744 \uAC80\uD1A0\uD558\uC600\uC2B5\uB2C8\uAE4C?(\uACBD\uC81C\xB7\uC0AC\uD68C\xB7\uD658\uACBD \uB4F1)", -1, 95]]] }
      ]
    }]
  },
  {
    title: "2. \uC57D\uC790\uC640\uC758 \uB3D9\uD589",
    h: 3380,
    cats: [
      {
        label: "\uBAA9\uC801",
        spacing: -6,
        items: [
          { h: 2431, indent: -2212, lineSp: 150, paras: [[O("\u25C6 "), ["\uACBD\uC81C\uC801\uC73C\uB85C \uCDE8\uC57D\uD55C \uC57D\uC790\uB97C \uC9C0\uC6D0\uD558\uAE30 \uC704\uD55C \uC0AC\uC5C5\uC778\uAC00?", -4, 96]]] },
          { h: 3731, indent: -1544, lineSp: 150, paras: [[O("\u25C6"), [" ", -8], ["\uC8FC\uAC70, \uC0DD\uACC4, \uC758\uB8CC, \uAD50\uC721, \uAE30\uD0C0 \uBD84\uC57C \uC911 \uC5B4\uB290 \uAC83\uC5D0 \uD574\uB2F9\uD558\uB294\uAC00?", -11]]], note: ["\uC8FC\uAC70/\uC0DD\uACC4/\uC758\uB8CC/\uAD50\uC721/\uAE30\uD0C0", -14, 86] },
          { h: 4014, indent: -1568, indent2: -1568, lineSp: 150, paras: [[O("\u25C6"), [" ", -4], ["\uB2E8\uC21C\uC9C0\uC6D0 \uC0AC\uC5C5\uACFC \uC0AC\uB2E4\uB9AC\uC9C0\uC6D0 \uC0AC\uC5C5 \uC911 \uC5B4\uB290 \uAC83\uC5D0 \uD574\uB2F9\uD558\uB294\uAC00?", -9, 101]], [["   ", -16, 101], ["(\uB2E8\uC21C : \uC5B4\uB824\uC6C0 \uC989\uC2DC \uAC1C\uC120 / \uC0AC\uB2E4\uB9AC : \uACC4\uCE35 \uC0C1\uD5A5 \uB610\uB294 \uC548\uC815 \uC720\uB3C4)", -11, 101]]], note: ["\uB2E8\uC21C\uC9C0\uC6D0/\uC0AC\uB2E4\uB9AC\uC9C0\uC6D0"] },
          { h: 3914, indent: -1560, lineSp: 150, paras: [[O("\u25C6 "), ["\uACBD\uC81C\uC801\uC73C\uB85C \uCDE8\uC57D\uD55C \uC57D\uC790\uAC00 \uC544\uB2C8\uB77C \uD558\uB354\uB77C\uB3C4", -7], [", \uB2E4\uC591\uD55C \uBD84\uC57C\uC758 \uC0AC\uD68C\uC801 \uC57D\uC790\uB97C \uBC30\uB824\uD560 \uC218 \uC788\uB294 \uC218\uB2E8\uC744 \uD3EC\uD568\uD558\uC600\uB294\uAC00?", -4]]] }
        ]
      },
      {
        label: "\uACC4\uD68D\uC218\uB9BD",
        spacing: -6,
        items: [
          { h: 3914, indent: -1560, lineSp: 150, paras: [[O("\u25C6 "), ["\uC0AC\uC5C5 \uB300\uC0C1\uC790\uAC00 \uC27D\uACE0 \uD3B8\uB9AC\uD558\uAC8C \uC11C\uBE44\uC2A4\uB97C \uD65C\uC6A9\uD560 \uC218 \uC788\uB3C4\uB85D \uC0AC\uC5C5\uC744 \uAD6C\uC131\uD558\uC600\uB294\uAC00?", -8]]] },
          { h: 4014, indent: -1560, lineSp: 160, paras: [[O("\u25C6"), [" ", 4], ["\uCD95\uC81C\u2027\uD589\uC0AC\uACC4\uD68D\uC5D0 \uC57D\uC790 \uCC38\uC5EC \uAE30\uD68C \uD655\uB300 \uBC0F \uC57D\uC790 \uCE5C\uD654\uC801 \uD658\uACBD \uC870\uC131 \uB4F1 \uC57D\uC790\uB3D9\uD589 \uAD00\uC810\uC744 \uBC18\uC601\uD558\uC600\uB294\uAC00?     ", -8], ["\u203B ", -13, 100, void 0, 9], ["\uCD95\uC81C\xB7\uD589\uC0AC\uC5D0 \uD55C\uD568", -8]]] }
        ]
      },
      {
        label: "\uC9D1\uD589\xB7\uD64D\uBCF4",
        spacing: -6,
        items: [
          { h: 3914, indent: -1560, lineSp: 150, paras: [[O("\u25C6 "), ["\uC9D1\uD589\uACFC\uC815\uC5D0\uC11C \uBC1C\uC0DD\uD560 \uC218 \uC788\uB294 \uC5ED\uD6A8\uACFC\uB97C \uCD5C\uC18C\uD654\uD558\uAE30 \uC704\uD55C \uB300\uC548\uC744 \uACE0\uB824\uD558\uC600\uB294\uAC00?(\u2018\uC57D\uC790\u2019 \uB099\uC778\uD6A8\uACFC, \uC5ED\uCC28\uBCC4 \uB4F1)", -5]]] },
          { h: 2431, indent: -1560, lineSp: 150, paras: [[O("\u25C6 "), ["\uC0AC\uC5C5 \uB300\uC0C1\uC790\uC5D0\uAC8C \uC801\uC808\uD55C \uD64D\uBCF4 \uC218\uB2E8\uC744 \uCC44\uD0DD\uD558\uC600\uB294\uAC00?", -5]]] }
        ]
      },
      {
        label: "\uD3C9\uAC00\xB7\uD658\uB958",
        spacing: -6,
        items: [
          { h: 3914, indent: -1560, lineSp: 150, paras: [[O("\u25C6 "), ["\uC0AC\uC5C5\uD6A8\uACFC\uB97C \uCE21\uC815\uD560 \uC218 \uC788\uB294 \uC9C0\uD45C(\uC0B0\uCD9C, \uACFC\uC815, \uC131\uACFC \uB4F1)\uB294 \uB9C8\uB828\uD558\uC600\uB294\uAC00?", -12], ["\uC544\uB2D0 \uACBD\uC6B0, \uC131\uACFC\uB97C \uD3C9\uAC00\uD560 \uC218 \uC788\uB294 \uB300\uCCB4\xB7\uBCF4\uC644 \uC218\uB2E8\uC774 \uC874\uC7AC\uD558\uB294\uAC00? ", -5]]] }
        ]
      }
    ]
  }
];
var CHECKLIST_ITEMS = GROUPS.reduce((n, g) => n + g.cats.reduce((m, c) => m + c.items.length, 0), 0);
var COLS = [5781, 30517, 3130, 3130, 5960];
var W = 48518;
var LINE = (w, c) => [w, c];
var OR01 = LINE("0.1 mm", "#FFA500");
var OR07 = LINE("0.7 mm", "#FFA500");
var OR10 = LINE("1.0 mm", "#FFA500");
var OR025 = LINE("0.25 mm", "#FFA500");
var WH01 = LINE("0.1 mm", "#FFFFFF");
var WH02 = LINE("0.2 mm", "#FFFFFF");
var GOLD01 = LINE("0.1 mm", "#DE9E17");
var GRAY = "#E5E5E5";
var WHITE = "#FFFFFF";
function buildSeoulChecklist(inp, ctx) {
  const { reg, bf } = ctx;
  const runXml = (r, bold = false) => `<hp:run charPrIDRef="${reg.char({ font: FONT, pt: r[4] ?? 10, bold, spacing: r[1] ?? 0, ratio: r[2] ?? 100, ...r[3] ? { color: r[3] } : {} })}"><hp:t>${escapeTextXml(r[0])}</hp:t></hp:run>`;
  const p = (runs, spec) => `<hp:p paraPrIDRef="${reg.para(spec)}" styleIDRef="0">${runs}</hp:p>`;
  const center = (lineSp = 160) => ({ align: "CENTER", lineSp });
  const rows = [];
  const banner = bf.get({ t: "none", b: "none", l: "none", r: "none", fill: { gradient: ["#FED12E", "#FC8F00"], type: "LINEAR", angle: 90 } });
  rows.push(tc({ bf: banner, row: 0, col: 0, colSpan: 5, w: W, h: 3814, paras: p(runXml(["\u2611 \uC0AC\uC804 \uAC80\uD1A0\uD56D\uBAA9", 0, 100, "#3A2A00", 20], true), center()) }));
  const guide = [["\u261E \uD574\uB2F9\uC0AC\uD56D\uC774 \uC788\uB294 \uBD80\uBD84\uC5D0 \u2018 ", 0, 95, BLUE, 12], ["\u2019 \uD45C\uC2DC\uD558\uC2DC\uAE30 \uBC14\uB78D\uB2C8\uB2E4. ", 0, 95, BLUE, 12]];
  const guideXml = runXml(guide[0]) + runXml(["\u25A0 ", -10, 85, void 0, 12], true) + runXml(guide[1]) + `<hp:run charPrIDRef="${reg.char({ font: FONT, pt: 12, italic: true, spacing: -2, ratio: 90, color: BLUE })}"><hp:t>(</hp:t></hp:run><hp:run charPrIDRef="${reg.char({ font: FONT, pt: 12, italic: true, spacing: -2, ratio: 90, color: "#FF0000" })}"><hp:t>\u203B \uBE44\uACE0 : \uD544\uC694\uC2DC \uAC80\uD1A0\uB0B4\uC6A9 \uAE30\uC7AC</hp:t></hp:run><hp:run charPrIDRef="${reg.char({ font: FONT, pt: 12, italic: true, spacing: -2, ratio: 90, color: BLUE })}"><hp:t>)</hp:t></hp:run>`;
  rows.push(tc({ bf: bf.get({ t: "none", b: OR10, l: "none", r: "none" }), row: 1, col: 0, colSpan: 5, w: W, h: 2382, paras: p(guideXml, { align: "LEFT", lineSp: 180 }) }));
  const hdr = [
    ["\uAD6C \uBD84", 11, true, ORANGE, "DISTRIBUTE", bf.get({ t: "none", r: WH01, b: OR07, l: "none", fill: GRAY })],
    ["\uC0AC\uC804 \uAC80\uD1A0\uD56D\uBAA9 \uC810\uAC80 \uC0AC\uD56D", 15, false, void 0, "CENTER", bf.get({ l: WH01, r: GOLD01, t: OR025, b: OR07, fill: WHITE })],
    ["\uAC80\uD1A0\uC644\uB8CC", 12, false, void 0, "CENTER", bf.get({ l: GOLD01, r: GOLD01, t: "none", b: OR07, fill: WHITE })],
    ["\uD574\uB2F9\uC5C6\uC74C", 12, false, void 0, "CENTER", bf.get({ l: GOLD01, r: GOLD01, t: "none", b: OR07, fill: WHITE })],
    ["\uBE44 \uACE0", 12, false, void 0, "CENTER", bf.get({ l: GOLD01, r: "none", t: "none", b: OR07, fill: WHITE })]
  ];
  rows.push(hdr.map(([t, pt, bold, color, align, b], c) => tc({
    bf: b,
    row: 2,
    col: c,
    w: COLS[c],
    h: 3142,
    paras: p(runXml([t, 0, 100, color, pt], bold), align === "DISTRIBUTE" ? { align: "DISTRIBUTE", left: 500, right: 500, lineSp: 160 } : center(c === 1 ? 160 : 110))
  })).join(""));
  let row = 3, no = 0;
  const last = GROUPS.at(-1).cats.at(-1).items.at(-1);
  for (const g of GROUPS) {
    rows.push(tc({
      bf: bf.get({ t: WH02, b: OR01, l: "none", r: "none", fill: GRAY }),
      row,
      col: 0,
      colSpan: 5,
      w: W,
      h: g.h,
      paras: p(runXml([g.title, 0, 100, void 0, 14], true), { align: "LEFT", left: 500, right: 500, lineSp: 160 })
    }));
    row++;
    for (const cat of g.cats) {
      cat.items.forEach((it, k) => {
        no++;
        const end = it === last;
        const bottom = end ? OR10 : OR01;
        const cells = [];
        if (k === 0) {
          const h2 = cat.items.reduce((s, x) => s + x.h, 0);
          cells.push(tc({
            bf: bf.get({ t: WH02, b: cat.items.at(-1) === last ? OR10 : WH02, l: "none", r: "none", fill: GRAY }),
            row,
            col: 0,
            rowSpan: cat.items.length,
            w: COLS[0],
            h: h2,
            paras: p(runXml([cat.label, cat.spacing, 100, ORANGE, 11], true), { align: "DISTRIBUTE", left: 500, right: 500, lineSp: 160 })
          }));
        }
        const q = it.paras.map((runs, i) => p(runs.map((r) => runXml(r)).join(""), { align: "LEFT", indent: i === 0 ? it.indent : it.indent2 ?? 0, lineSp: it.lineSp })).join("");
        cells.push(tc({ bf: bf.get({ t: OR01, b: bottom, l: "none", r: OR01, fill: WHITE }), row, col: 1, w: COLS[1], h: it.h, paras: q }));
        const mark = inp.marks.get(no);
        for (const [c, on] of [[2, mark === "done"], [3, mark === "na"]]) {
          cells.push(tc({
            bf: bf.get({ t: OR01, b: bottom, l: OR01, r: OR01, fill: WHITE }),
            row,
            col: c,
            w: COLS[c],
            h: it.h,
            paras: p(on ? runXml(["\u25A0", -5, 80, void 0, 13]) : runXml(["\u25A1", 0, 100, void 0, 13]), center())
          }));
        }
        const note = inp.notes.has(no) ? [inp.notes.get(no)] : it.note ?? [""];
        cells.push(tc({ bf: bf.get({ t: OR01, b: bottom, l: OR01, r: "none", fill: WHITE }), row, col: 4, w: COLS[4], h: it.h, paras: p(runXml(note), center()) }));
        rows.push(cells.join(""));
        row++;
      });
    }
  }
  const h = 3814 + 2382 + 3142 + GROUPS.reduce((s, g) => s + g.h + g.cats.reduce((m, c) => m + c.items.reduce((a, x) => a + x.h, 0), 0), 0);
  return host(ftbl(rows, W, h, 5), reg.para({ align: "CENTER", lineSp: 100 }), reg.char({ font: FONT, pt: 10 }));
}
var TOC_PAGE_CELL = "__kordoc_tocpage_";
function buildBangchimToc(chapters, ctx, attach = []) {
  const { reg, bf } = ctx;
  const cols = [3650, 39336, 4464], w = 47450;
  const thin = ["0.12 mm", "#000000"];
  const none = bf.get({ t: "none", b: "none", l: "none", r: "none" });
  const under = bf.get({ t: "none", b: thin, l: "none", r: "none" });
  const pageBox = bf.get({ t: "none", b: thin, l: "none", r: thin });
  const pageSide = bf.get({ t: "none", b: "none", l: "none", r: thin });
  const pCenter = (lineSp) => reg.para({ align: "CENTER", lineSp });
  const blank2 = reg.char({ font: "HY\uD5E4\uB4DC\uB77C\uC778M", pt: 10 });
  const spacer = (row, h2) => cols.map((cw, c) => tc({ bf: none, row, col: c, w: cw, h: h2, paras: para("", pCenter(160), blank2) })).join("");
  const rows = [spacer(0, 1729)];
  let h = 1729;
  chapters.forEach((ch, i) => {
    if (i > 0) {
      rows.push(spacer(rows.length, 3112));
      h += 3112;
    }
    const roman = /^[Ⅰ-Ⅻ]+$/u.test(ch.label);
    const cNum = roman ? reg.char({ font: "HY\uACAC\uBA85\uC870", pt: 20, bold: true }) : reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 18 });
    const titleFont = roman ? "HY\uD5E4\uB4DC\uB77C\uC778M" : "HY\uACAC\uACE0\uB515";
    const fit = fitOneLine(ch.title, titleFont, 18, cols[1] - 400, 15);
    const cTitle = reg.char({ font: titleFont, pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
    const row = rows.length;
    rows.push(tc({ bf: none, row, col: 0, w: cols[0], h: 5859, paras: para(roman ? `${ch.label}.` : ch.label, pCenter(roman ? 150 : 160), cNum) }) + tc({ bf: under, row, col: 1, w: cols[1], h: 5859, paras: para(ch.title, reg.para({ align: roman ? "JUSTIFY" : "LEFT", lineSp: 160 }), cTitle) }) + tc({ bf: pageBox, row, col: 2, w: cols[2], h: 5859, paras: para("", pCenter(160), reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 18 })), name: `${TOC_PAGE_CELL}${i}` }));
    h += 5859;
  });
  if (attach.length) {
    rows.push(spacer(rows.length, 3112));
    h += 3112;
    const cAttach = reg.char({ font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 15, bold: true }), cPage = reg.char({ font: "HY\uACAC\uACE0\uB515", pt: 17 });
    attach.forEach((line, k) => {
      const row = rows.length, last = k === attach.length - 1;
      const body = line.replace(/\s+끝\.?\s*$/, "");
      const text = k === 0 ? body.replace(/^\s*붙\s*임\s*[:：]?\s*/, "\uBD99\uC784   ") : `       ${body.trim()}`;
      rows.push(tc({ bf: none, row, col: 0, w: cols[0], h: 3196, paras: para("", pCenter(160), blank2) }) + tc({ bf: last ? under : none, row, col: 1, w: cols[1], h: 3196, paras: para(text, reg.para({ align: "LEFT", lineSp: 160 }), cAttach) }) + tc({ bf: last ? pageBox : pageSide, row, col: 2, w: cols[2], h: 3196, paras: para("", pCenter(160), cPage), name: `${TOC_PAGE_CELL}${chapters.length + k}` }));
      h += 3196;
    });
  }
  const head = para("\uBAA9    \uCC28", reg.para({ align: "JUSTIFY", left: 3e3, before: 5e3, lineSp: 70 }), reg.char({ font: "HY\uD5E4\uB4DC\uB77C\uC778M", pt: 29, italic: true }));
  return [head, host(ftbl(rows, w, h, 3), reg.para({ align: "CENTER", lineSp: 100 }), blank2)];
}

// src/hwpx/gongmun.ts
var OFFICIAL_MARGINS = { top: 20, bottom: 15, left: 20, right: 15 };
var GAEJOSIK_MARGINS = { top: 15, bottom: 15, left: 20, right: 20 };
var SEOUL_REPORT_MARGINS = { top: 13, bottom: 13, left: 18, right: 18 };
var SEOUL_REPORT_HEADER_FOOTER = 3600;
var GAEJOSIK_HEADER_FOOTER = 4251;
var MINISTRY_MARGINS = { top: 10, bottom: 10, left: 20, right: 20 };
var MINISTRY_HEADER_FOOTER = 2835;
var PRESET_DEFAULTS = {
  // 서울시 실결재 104건 중 12pt 64건(13pt 30, 15pt 5) — 지배값을 기본으로 사용.
  official: { bodyPt: 12, lineSpacing: 160, numbering: "standard" },
  report: { bodyPt: 15, lineSpacing: 160, numbering: "report" },
  // 실측 추진계획안: □ → ㅇ → * 계층.
  plan: { bodyPt: 15, lineSpacing: 160, numbering: "report" },
  notice: { bodyPt: 15, lineSpacing: 160, numbering: "standard" },
  minutes: { bodyPt: 14, lineSpacing: 130, numbering: "standard" },
  gaejosik: { bodyPt: 15, lineSpacing: 160, numbering: "gaejosik" },
  // 보도자료 — 실측(국토부 실물): 본문 바탕 14pt 160%, □→ㅇ→*(각주) 부호
  press: { bodyPt: 14, lineSpacing: 160, numbering: "report" },
  // 중앙부처 업무보고 — 실측(재경부 2차 업무보고): 함초롬바탕 15pt, 줄피치 21.7pt(≈145%), □→ㅇ→-→*(각주)
  ministry: { bodyPt: 15, lineSpacing: 145, numbering: "report" },
  // 서울 방침서 — 실측(시장방침 「청년취업사관학교 2.0」 추진계획 외 4건): □ HY견고딕 17 · ㅇ 한컴돋움 15b · - 휴먼명조 14, 줄간격 200%
  bangchim: { bodyPt: 15, lineSpacing: 190, numbering: "report" }
};
var PRESET_ALIAS = {
  official: "official",
  \uAE30\uC548\uBB38: "official",
  \uC2DC\uD589\uBB38: "official",
  \uACF5\uBB38: "official",
  \uACF5\uBB38\uC11C: "official",
  report: "report",
  \uBCF4\uACE0\uC11C: "report",
  plan: "plan",
  \uACC4\uD68D\uC11C: "plan",
  \uACC4\uD68D: "plan",
  notice: "notice",
  \uD1B5\uC9C0: "notice",
  \uC54C\uB9BC: "notice",
  \uC548\uB0B4: "notice",
  minutes: "minutes",
  \uD68C\uC758\uB85D: "minutes",
  gaejosik: "gaejosik",
  \uAC1C\uC870\uC2DD: "gaejosik",
  \uAC1C\uC870\uC2DD\uBCF4\uACE0\uC11C: "gaejosik",
  \uC815\uBD80\uBCF4\uACE0\uC11C: "gaejosik",
  \uC815\uBD80\uD45C\uC900\uAC1C\uC870\uC2DD\uBCF4\uACE0\uC11C: "gaejosik",
  press: "press",
  \uBCF4\uB3C4\uC790\uB8CC: "press",
  ministry: "ministry",
  \uC5C5\uBB34\uBCF4\uACE0: "ministry",
  \uBD80\uCC98\uC5C5\uBB34\uBCF4\uACE0: "ministry",
  \uC911\uC559\uBD80\uCC98\uBCF4\uACE0\uC11C: "ministry",
  bangchim: "bangchim",
  \uC11C\uC6B8\uBC29\uCE68: "bangchim",
  \uBC29\uCE68\uC11C: "bangchim",
  \uBC29\uCE68: "bangchim"
};
function normalizeGongmunPreset(preset) {
  if (typeof preset !== "string") return "official";
  const key = preset.trim();
  return Object.hasOwn(PRESET_ALIAS, key) ? PRESET_ALIAS[key] : "official";
}
function usesReportFonts(preset) {
  return preset === "gaejosik" || preset === "report" || preset === "plan" || preset === "bangchim";
}
function usesAsteriskThird(preset) {
  return preset === "plan" || preset === "press";
}
function needsGaejosikAssets(gongmun) {
  return usesReportFonts(gongmun.preset) || gongmun.cover !== null || gongmun.toc;
}
function assertFiniteRange(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new KordocError(`${name} must be a finite number between ${min} and ${max}`);
  }
}
function validateGongmunOptions(opts) {
  if (opts.bodyPt !== void 0) assertFiniteRange("bodyPt", opts.bodyPt, 6, 40);
  if (opts.lineSpacing !== void 0) assertFiniteRange("lineSpacing", opts.lineSpacing, 50, 300);
  if (typeof opts.autoFit === "object" && opts.autoFit.minRatio !== void 0) {
    assertFiniteRange("autoFit.minRatio", opts.autoFit.minRatio, 50, 99);
  }
  if (typeof opts.autoFit === "object" && opts.autoFit.safety !== void 0) {
    assertFiniteRange("autoFit.safety", opts.autoFit.safety, 0.8, 1);
  }
  if (opts.margins) {
    for (const side of ["top", "bottom", "left", "right"]) {
      const value = opts.margins[side];
      assertFiniteRange(`margins.${side}`, value, 0, 200);
    }
    if (opts.margins.left + opts.margins.right >= 210) {
      throw new KordocError("margins.left + margins.right must be less than 210");
    }
    if (opts.margins.top + opts.margins.bottom >= 297) {
      throw new KordocError("margins.top + margins.bottom must be less than 297");
    }
  }
  if (opts.sizes) {
    for (const [key, value] of Object.entries(opts.sizes)) {
      if (value !== void 0) assertFiniteRange(`sizes.${key}`, value, 6, 60);
    }
  }
  if (opts.approval && opts.approval.length > 6) {
    throw new KordocError("approval must contain at most 6 labels");
  }
  if (opts.checklist && typeof opts.checklist === "object") {
    const nums = [...opts.checklist.na ?? [], ...Object.keys(opts.checklist.notes ?? {}).map(Number)];
    for (const n of nums) {
      if (!Number.isInteger(n) || n < 1 || n > CHECKLIST_ITEMS) throw new KordocError(`checklist: item number must be an integer between 1 and ${CHECKLIST_ITEMS} (got ${n})`);
    }
  }
  if (opts.levels) {
    for (const [key, st] of Object.entries(opts.levels)) {
      const depth = Number(key);
      if (!Number.isInteger(depth) || depth < 0 || depth >= GONGMUN_LEVEL_COUNT) {
        throw new KordocError(`levels: depth must be an integer between 0 and ${GONGMUN_LEVEL_COUNT - 1} (got "${key}")`);
      }
      if (!st || typeof st !== "object") throw new KordocError(`levels.${key} must be an object {font, pt, bold}`);
      if (st.pt !== void 0) assertFiniteRange(`levels.${key}.pt`, st.pt, 6, 60);
      if (st.font !== void 0 && (typeof st.font !== "string" || !st.font.trim())) {
        throw new KordocError(`levels.${key}.font must be a non-empty string`);
      }
    }
  }
}
var GONGMUN_LEVEL_COUNT = 8;
function resolveLevels(levels, bodyHeight) {
  if (!levels) return null;
  const out = {};
  for (const [key, st] of Object.entries(levels)) {
    if (st.font === void 0 && st.pt === void 0 && st.bold === void 0) continue;
    out[Number(key)] = {
      font: st.font?.trim() || null,
      height: st.pt !== void 0 ? Math.round(st.pt * 100) : bodyHeight,
      bold: !!st.bold
    };
  }
  return Object.keys(out).length > 0 ? out : null;
}
function levelMarkerHeight(g, depth) {
  return g.levels?.[depth]?.height ?? g.bodyHeight;
}
function incompatibleGongmunWarnings(opts) {
  const warns = [];
  const preset = normalizeGongmunPreset(opts.preset);
  if (opts.docHead && preset !== "official") warns.push(`doc_head(\uB450\uBB38)\uB294 \uAE30\uC548\uBB38(official) \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  if (opts.docFoot && preset !== "official") warns.push(`doc_foot(\uACB0\uBB38)\uB294 \uAE30\uC548\uBB38(official) \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  if (opts.noticeHead && preset !== "notice") warns.push(`notice_head(\uACF5\uACE0\uBC88\uD638\xB7\uBC1C\uC2E0\uBA85\uC758)\uB294 \uD1B5\uC9C0(notice) \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  if (opts.press && preset !== "press") warns.push(`press(\uBA38\uB9AC\uBC15\uC2A4\xB7\uBD80\uC81C\xB7\uB2F4\uB2F9)\uB294 \uBCF4\uB3C4\uC790\uB8CC(press) \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  if (opts.checklist && !SEOUL_REPORT_PRESETS.has(preset)) warns.push(`checklist(\uC0AC\uC804 \uAC80\uD1A0\uD56D\uBAA9 \uC810\uAC80\uD45C)\uB294 \uBCF4\uACE0\uC11C\xB7\uACC4\uD68D\uC11C\xB7\uBC29\uCE68\uC11C \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  warns.push(...agencyWarnings(opts, preset));
  const contact = opts.press?.contact;
  if (contact?.people?.length && (contact.manager || contact.phone)) warns.push("press.contact: people(\uC0AC\uB78C\uBCC4 \uD589)\uB97C \uC8FC\uBA74 manager\xB7phone(\uD55C \uD589 \uAF34)\uC740 \uBB34\uC2DC\uB428");
  if (preset === "press" && (opts.cover === true || typeof opts.cover === "object" || opts.toc === true)) {
    warns.push("\uBCF4\uB3C4\uC790\uB8CC\uB294 \uBA38\uB9AC\uBC15\uC2A4 \uC11C\uC2DD\uACFC \uC591\uB9BD \uBD88\uAC00\uB77C \uD45C\uC9C0\xB7\uBAA9\uCC28\uAC00 \uBB34\uC2DC\uB428");
  }
  if (opts.sizes && Object.keys(opts.sizes).length > 0 && !usesReportFonts(preset)) {
    warns.push(`sizes(\uAC1C\uC870\uC2DD \uC694\uC18C \uD06C\uAE30)\uB294 \uAC1C\uC870\uC2DD\xB7\uBCF4\uACE0\uC11C\xB7\uACC4\uD68D\uC11C \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B\uC5D0\uC11C \uBB34\uC2DC\uB428`);
  }
  if (opts.suppressSingle && (opts.numbering ?? PRESET_DEFAULTS[preset].numbering) !== "standard") {
    warns.push(`suppress_single(\uB2E8\uC77C \uD615\uC81C \uBD80\uD638 \uC0DD\uB7B5)\uC740 \uBC95\uC815 \uBC88\uD638(standard) \uC804\uC6A9 \u2014 '${preset}' \uD504\uB9AC\uC14B(\uBD88\uB9BF \uCCB4\uACC4)\uC5D0\uC11C \uBB34\uB3D9\uC791`);
  }
  return warns;
}
var SEOUL_REPORT_PRESETS = /* @__PURE__ */ new Set(["report", "plan", "bangchim"]);
function resolveChecklist(c, preset) {
  if (!c || !SEOUL_REPORT_PRESETS.has(preset)) return null;
  const marks = /* @__PURE__ */ new Map(), notes = /* @__PURE__ */ new Map();
  if (typeof c === "object") {
    const na = new Set(c.na ?? []);
    for (let i = 1; i <= CHECKLIST_ITEMS; i++) marks.set(i, na.has(i) ? "na" : "done");
    for (const [k, v] of Object.entries(c.notes ?? {})) notes.set(Number(k), String(v));
  }
  return { marks, notes };
}
function hexColorOption(name, value) {
  if (value === void 0) return void 0;
  const v = value.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) throw new KordocError(`${name} must be a #RRGGBB color (got "${value}")`);
  return v.toUpperCase();
}
function resolveGongmun(input) {
  validateGongmunOptions(input);
  const preset = normalizeGongmunPreset(input.preset);
  const { opts, agency } = applyAgency(input, preset);
  const d = PRESET_DEFAULTS[preset];
  const bodyPt = opts.bodyPt ?? d.bodyPt;
  const autoFitMinRatio = opts.autoFit === false ? null : typeof opts.autoFit === "object" ? Math.min(Math.max(opts.autoFit.minRatio ?? 90, 50), 99) : 90;
  const ministry = preset === "ministry";
  const coverOn = opts.cover !== void 0 ? opts.cover !== false : preset === "gaejosik" || ministry;
  const coverOpts = typeof opts.cover === "object" ? opts.cover : {};
  const gaejosik = preset === "gaejosik";
  const reportFamily = gaejosik || preset === "report" || preset === "plan" || preset === "notice" || preset === "press";
  return {
    preset,
    bodyFont: opts.bodyFont ?? "myeongjo",
    bodyHeight: Math.round(bodyPt * 100),
    lineSpacing: opts.lineSpacing ?? d.lineSpacing,
    numbering: opts.numbering ?? d.numbering,
    margins: opts.margins ?? (ministry ? MINISTRY_MARGINS : preset === "report" || preset === "plan" || preset === "bangchim" ? SEOUL_REPORT_MARGINS : reportFamily ? GAEJOSIK_MARGINS : OFFICIAL_MARGINS),
    centerTitle: opts.centerTitle ?? true,
    autoFitMinRatio,
    ...typeof opts.autoFit === "object" && opts.autoFit.safety !== void 0 ? { autoFitSafety: opts.autoFit.safety } : {},
    // 보도자료는 머리박스가 1페이지 최상단을 차지하는 서식이라 표지·목차와 양립 불가 —
    // 켜면 머리박스가 표지에 얹히고 25pt 제목·부제가 유실된다 (docHead 프리셋 게이팅과 동일 관례)
    cover: coverOn && preset !== "press" ? { date: coverOpts.date ?? null, org: coverOpts.org ?? "", ...coverOpts.dept ? { dept: coverOpts.dept } : {}, ...coverOpts.label ? { label: coverOpts.label } : {} } : null,
    bodyPtExplicit: opts.bodyPt !== void 0,
    lineSpacingExplicit: opts.lineSpacing !== void 0,
    bodyFontExplicit: opts.bodyFont !== void 0,
    summary: opts.summary?.trim() || null,
    docInfo: opts.docInfo ?? null,
    checklist: resolveChecklist(opts.checklist, preset),
    // 개조식 목차는 표지와 함께(표지 없는 개조식은 첫 쪽이 제목 상자 — 목차 쪽만 앞에 서지 않게)
    toc: preset !== "press" && (opts.toc ?? (gaejosik ? coverOn : ministry)),
    fonts: opts.fonts ?? {},
    sizes: opts.sizes ?? {},
    levels: resolveLevels(opts.levels, Math.round(bodyPt * 100)),
    // 쪽번호 — 보고서 계열 관행(실측: 2_보고서 양식·추진계획·공고문 전부 하단 중앙)
    pageNumbers: opts.pageNumbers ?? (gaejosik || ministry || preset === "report" || preset === "plan" || preset === "bangchim"),
    // 머리말·꼬리말 — 실측: 보고서 계열 15mm(GT3·t2·춘천·브라더), 공고·보도 10mm,
    // 기안문 0(실결재 41/60건 h0/f0)
    headerFooter: ministry ? MINISTRY_HEADER_FOOTER : preset === "report" || preset === "plan" || preset === "bangchim" ? SEOUL_REPORT_HEADER_FOOTER : usesReportFonts(preset) ? GAEJOSIK_HEADER_FOOTER : preset === "notice" || preset === "press" ? 2835 : 0,
    // "끝." — 기안문 규정(본문 끝 2타+"끝."). 그 외는 opt-in
    endMark: opts.endMark ?? preset === "official",
    approval: opts.approval && opts.approval.length > 0 ? opts.approval : null,
    // 본문 제목박스 — 실측(GT3·GT12): 목차 뒤 본문 시작에 제목 반복. 표지 켜진 개조식 기본
    // 표지 없는 개조식은 맨 앞 h1 하나를 이 상자로 그린다(실측: 표지 없는 □ 문서 139건 중 73건이 제목을 상자 표에)
    bodyTitleBox: opts.bodyTitleBox ?? gaejosik,
    chapterFit: opts.chapterFit ?? false,
    // h2 말머리 — 실측: 보고서 양식 □ 대항목(QA-2), 공고문 아라비아("1. 사업개요", 바이오헬스 실측)
    // v5 라운드 3: 보고서·계획서 기본 band(띠 표) — 서울 plan 7/19·교육청 7/18 실측, 실무자 요청
    h2Marker: opts.h2Marker ?? (preset === "report" || preset === "plan" ? "band" : preset === "bangchim" ? "square" : preset === "notice" ? "number" : "none"),
    // 띠 제목 색 — 실측 최다 #003366/흰 글자(계획서 띠 표 14개). 교육청형 밝은 띠는 옵션으로
    bandColor: hexColorOption("bandColor", opts.bandColor) ?? "#003366",
    bandTextColor: hexColorOption("bandTextColor", opts.bandTextColor) ?? "#FFFFFF",
    // 2단계 부호 — 실결재 기안문·공고문 ㅇ 지배(60건 중 ㅇ134:○5), 보고서 양식 계열 ○
    // v5: 서울 실결재 ㅇ(이응) 지배 — 보고서·계획서·통지·보도자료 ㅇ, 중앙부처 개조식 양식만 ○
    bullet2: opts.bullet2 ?? (preset === "gaejosik" ? "\u25CB" : "\u3147"),
    // 단일 형제 부호 생략 — 규정이지만 부호 없는 계단이 실무 눈에 어색 (실무자 QA)
    suppressSingle: opts.suppressSingle ?? false,
    // 합계 행 — 공문 표는 머리행 바로 아래가 실무 관행(구청 실무자 확인 2026-10-21, gongmunseo-reference §7.4)
    totalRow: opts.totalRow ?? null,
    docHead: preset === "official" && opts.docHead ? opts.docHead : null,
    docFoot: preset === "official" && opts.docFoot ? opts.docFoot : null,
    reportInfo: opts.reportInfo?.trim() || null,
    noticeHead: preset === "notice" && opts.noticeHead ? opts.noticeHead : null,
    // 보도자료 머리박스는 프리셋 자체가 요구 — 옵션 미지정이어도 빈 객체
    press: preset === "press" ? opts.press ?? {} : null,
    agency
  };
}
var REPORT_BULLETS = ["\u25A1", "\u25CB", "-", "\u318D"];
var ASTERISK_BULLETS = ["\u25A1", "\u25CB", "*", "\u318D"];
function standardMarker(depth, n) {
  switch (depth) {
    case 0:
      return `${n + 1}.`;
    case 1:
      return `${hangulOrdinal(n)}.`;
    case 2:
      return `${n + 1})`;
    case 3:
      return `${hangulOrdinal(n)})`;
    case 4:
      return `(${n + 1})`;
    case 5:
      return `(${hangulOrdinal(n)})`;
    case 6:
      return circledNumber(n);
    case 7:
      return circledHangul(n);
    default:
      return circledHangul(n);
  }
}
function reportMarker(depth, bullet2 = "\u25CB", asteriskThird = false) {
  const bullets = asteriskThird ? ASTERISK_BULLETS : REPORT_BULLETS;
  const m = bullets[Math.min(depth, bullets.length - 1)];
  return depth === 1 ? bullet2 : m;
}
function markerWidth(marker, bodyHeight) {
  let em = SPACE_EM_FIXED;
  for (const c of marker) em += charWidthEm1000(c.codePointAt(0));
  return Math.round(em / 1e3 * bodyHeight);
}
function levelIndent(depth, bodyHeight, numbering, sizes = {}, bullet2 = "\u25CB", asteriskThird = false, markerHeight = bodyHeight) {
  if (numbering === "gaejosik") return gaejosikLevelIndent(depth, bodyHeight, sizes, bullet2);
  const marker = numbering === "report" ? reportMarker(depth, bullet2, asteriskThird) : standardMarker(depth, 0);
  return { left: Math.round(depth * bodyHeight), indent: -markerWidth(marker, markerHeight) };
}
function computeSuppression(depths) {
  const counts = /* @__PURE__ */ new Map();
  const keys = [];
  const path = [];
  for (const depth of depths) {
    path.length = depth + 1;
    path[depth] = (path[depth] ?? 0) + 1;
    const parentKey = path.slice(0, depth).join(".") + "|" + depth;
    keys.push(parentKey);
    counts.set(parentKey, (counts.get(parentKey) ?? 0) + 1);
  }
  return keys.map((k) => (counts.get(k) ?? 0) <= 1);
}
var GongmunNumberer = class {
  constructor(numbering, bullet2 = "\u25CB", asteriskThird = false) {
    this.numbering = numbering;
    this.bullet2 = bullet2;
    this.asteriskThird = asteriskThird;
  }
  numbering;
  bullet2;
  asteriskThird;
  counts = [];
  /** depth 항목 하나에 대한 마커. suppress=true면 빈 문자열(부호 없음) */
  next(depth, suppress) {
    this.counts.length = depth + 1;
    const n = this.counts[depth] ?? 0;
    this.counts[depth] = n + 1;
    if (suppress) return "";
    if (this.numbering === "gaejosik") return gaejosikMarker(depth, this.bullet2);
    return this.numbering === "report" ? reportMarker(depth, this.bullet2, this.asteriskThird) : standardMarker(depth, n);
  }
  reset() {
    this.counts = [];
  }
};

// src/hwpx/equation-metrics.ts
var GREEK = new Set("alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega".split(" "));
var FUNCS = /* @__PURE__ */ new Set(["sin", "cos", "tan", "cot", "sec", "csc", "log", "ln", "exp", "lim", "max", "min", "det"]);
var BIG_OPS = /* @__PURE__ */ new Set(["sum", "int", "prod", "SMALLSUM", "dint", "oint", "inter", "union"]);
var ZERO_WIDTH = /* @__PURE__ */ new Set(["rm", "it", "bold", "LEFT", "RIGHT", "left", "right"]);
var SYMBOLS = /* @__PURE__ */ new Set([
  "times",
  "TIMES",
  "cdot",
  "CDOT",
  "le",
  "ge",
  "leq",
  "geq",
  "LEQ",
  "GEQ",
  "rarrow",
  "therefore",
  "THEREFORE",
  "because",
  "BECAUSE",
  "IN",
  "SUBSET",
  "CUP",
  "CAP",
  "SIM",
  "APPROX",
  "INF",
  "DEG",
  "prime",
  "ANGLE",
  "angle",
  "TRIANGLE",
  "triangle",
  "bot",
  "BOT",
  "CDOTS",
  "cdots",
  "LDOTS"
]);
var ACCENTS = /^(?:bar|vec|hat|dot|ddot|tilde|acute|grave|check|dyad|under|arch)$/;
var STACKS = /^(?:matrix|pmatrix|bmatrix|dmatrix|cases|eqalign|pile|lpile|rpile)$/;
function charWidth(c) {
  if (/[0-9]/.test(c)) return 0.5;
  if (/[a-z]/.test(c)) return 0.55;
  if (/[A-Z]/.test(c)) return 0.68;
  if (/[가-힣]/.test(c)) return 1;
  if (/[+-]/.test(c)) return 0.85;
  if (/[=<>]/.test(c)) return 0.95;
  if (/[()[\]|]/.test(c)) return 0.38;
  if (/[,.:;']/.test(c)) return 0.32;
  if (c === "`") return 0.25;
  if (c === "~") return 0.5;
  return 0.8;
}
function wordWidth(x) {
  if (x[0] === '"') return [...x.slice(1, -1)].reduce((s, c) => s + charWidth(c), 0);
  if (GREEK.has(x.toLowerCase())) return 0.62;
  if (FUNCS.has(x)) return x.length * 0.48 + 0.15;
  if (BIG_OPS.has(x)) return 1.2;
  if (SYMBOLS.has(x)) return 0.95;
  return [...x].reduce((s, c) => s + charWidth(c), 0);
}
var ATOM = (w) => ({ w, a: 0.86, d: 0.14 });
var SCRIPT_SCALE = 0.62;
function measureEquation(script) {
  let depth = 0, deepest = 0;
  for (const c of script) if (c === "{") deepest = Math.max(deepest, ++depth);
  else if (c === "}") depth--;
  if (deepest > 64) return ATOM([...script.replace(/[{}\s]/g, "")].reduce((s, c) => s + charWidth(c), 0));
  const t = [...script.matchAll(/"[^"]*"|[A-Za-z]+|\d+(?:\.\d+)?|->|<=|>=|!=|\+-|[{}^_#&`~]|[가-힣]+|\S/gu)].map((m) => m[0]);
  let i = 0;
  const combine = (items) => {
    if (items.includes(null)) {
      const rows = [[]];
      for (const x of items) x ? rows[rows.length - 1].push(x) : rows.push([]);
      const rs = rows.map((r) => combine(r)), H = rs.reduce((s, r) => s + r.a + r.d + 0.2, 0);
      return { w: Math.max(...rs.map((r) => r.w)), a: H / 2 + 0.25, d: H / 2 - 0.25 };
    }
    const bs = items;
    return bs.length ? { w: bs.reduce((s, x) => s + x.w, 0), a: Math.max(...bs.map((x) => x.a)), d: Math.max(...bs.map((x) => x.d)) } : ATOM(0);
  };
  const seq = (stop) => {
    const items = [];
    while (i < t.length && t[i] !== stop) {
      if (t[i] === "over") {
        i++;
        const num = combine(items.splice(0)), den = elem() ?? ATOM(0.5);
        items.push({ w: Math.max(num.w, den.w) + 0.25, a: num.a + num.d + 0.52, d: den.a + den.d - 0.22 });
      } else if (t[i] === "#") {
        i++;
        items.push(null);
      } else if (t[i] === "&") {
        i++;
        items.push(ATOM(0.6));
      } else {
        const e = elem();
        if (e) items.push(e);
      }
    }
    return combine(items);
  };
  const base = () => {
    const x = t[i];
    if (x === void 0) return null;
    i++;
    if (x === "{") {
      const g = seq("}");
      if (t[i] === "}") i++;
      return g;
    }
    if (x === "}") return null;
    if (ZERO_WIDTH.has(x)) return ATOM(0);
    if (x === "sqrt") {
      const arg = base() ?? ATOM(0.5);
      return { w: arg.w + 0.9, a: arg.a + 0.15, d: arg.d };
    }
    if (x === "root") {
      const n = base();
      if (t[i] !== "of") return { w: (n?.w ?? 0.5) + 0.9, a: (n?.a ?? 0.86) + 0.15, d: n?.d ?? 0.14 };
      i++;
      const arg = base() ?? ATOM(0.5);
      return { w: arg.w + 0.9 + (n ? n.w * 0.5 : 0), a: arg.a + 0.15, d: arg.d };
    }
    if (ACCENTS.test(x)) {
      const arg = base() ?? ATOM(0.5);
      return { w: arg.w, a: arg.a + 0.2, d: arg.d };
    }
    if (STACKS.test(x)) {
      const arg = base() ?? ATOM(1);
      return { w: arg.w + (x === "cases" ? 0.6 : /^[pbd]matrix$/.test(x) ? 0.8 : 0), a: arg.a, d: arg.d };
    }
    if (BIG_OPS.has(x)) return { w: 1.2, a: 1, d: 0.45 };
    return ATOM(wordWidth(x));
  };
  const elem = () => {
    let b = base();
    if (!b) return null;
    while (t[i] === "^" || t[i] === "_") {
      const sup = t[i] === "^";
      i++;
      const s = base() ?? { w: 0, a: 0, d: 0 }, h = (s.a + s.d) * SCRIPT_SCALE;
      b = sup ? { w: b.w + s.w * SCRIPT_SCALE, a: Math.max(b.a, b.a * 0.45 + h), d: b.d } : { w: b.w + s.w * SCRIPT_SCALE, a: b.a, d: Math.max(b.d, b.d * 0.4 + h) };
    }
    return b;
  };
  return seq();
}

// src/hwpx/equation-generate.ts
var MAX_EQUATION_SOURCE = 1e4;
var MAX_GROUP_DEPTH = 64;
var COMMAND_MAP = {
  // 읽기 맵의 소문자 별칭(therefore·because, #148)이 역인덱스의 이름 일치로 정준형을 빼앗지 않게 대문자를 명시
  therefore: "THEREFORE",
  because: "BECAUSE",
  alpha: "alpha",
  beta: "beta",
  gamma: "gamma",
  delta: "delta",
  epsilon: "epsilon",
  zeta: "zeta",
  eta: "eta",
  theta: "theta",
  iota: "iota",
  kappa: "kappa",
  lambda: "lambda",
  mu: "mu",
  nu: "nu",
  xi: "xi",
  pi: "pi",
  rho: "rho",
  sigma: "sigma",
  tau: "tau",
  upsilon: "upsilon",
  phi: "phi",
  chi: "chi",
  psi: "psi",
  omega: "omega",
  Gamma: "GAMMA",
  Delta: "DELTA",
  Theta: "THETA",
  Lambda: "LAMBDA",
  Xi: "XI",
  Pi: "PI",
  Sigma: "SIGMA",
  Upsilon: "UPSILON",
  Phi: "PHI",
  Psi: "PSI",
  Omega: "OMEGA",
  le: "LEQ",
  leq: "LEQ",
  ge: "GEQ",
  geq: "GEQ",
  ne: "!=",
  neq: "!=",
  pm: "+-",
  mp: "-+",
  times: "TIMES",
  cdot: "cdot",
  ast: "AST",
  circ: "CIRC",
  bullet: "BULLET",
  in: "IN",
  notin: "NOTIN",
  subset: "SUBSET",
  subseteq: "SUBSETEQ",
  supset: "SUPERSET",
  supseteq: "SUPSETEQ",
  cup: "CUP",
  cap: "SMALLINTER",
  emptyset: "EMPTYSET",
  forall: "FORALL",
  exists: "EXIST",
  infinity: "INF",
  infty: "INF",
  partial: "Partial",
  nabla: "NABLA",
  int: "int",
  iint: "dint",
  iiint: "tint",
  oint: "oint",
  sum: "sum",
  prod: "prod",
  lim: "lim",
  to: "->",
  rightarrow: "->",
  leftarrow: "larrow",
  leftrightarrow: "<->",
  Rightarrow: "RARROW",
  Leftarrow: "LARROW",
  Leftrightarrow: "LRARROW",
  cdots: "CDOTS",
  ldots: "LDOTS",
  vdots: "VDOTS",
  ddots: "DDOTS",
  // 수직 ⊥ 은 BOT(되읽기 \bot — 같은 기호), 네모 □ 는 글자 그대로(HWP5 실문서 스크립트, 되읽기 \square).
  // 없으면 따옴표 폴백 "perp"·"square" 로 글자가 찍혔다(시험지 수식 생성 왕복)
  perp: "BOT",
  square: "\u25A1"
};
var EQEDIT_FUNCTIONS = /* @__PURE__ */ new Set([
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "arcsin",
  "arccos",
  "arctan",
  "sinh",
  "cosh",
  "tanh",
  "coth",
  "log",
  "ln",
  "exp",
  "det",
  "gcd",
  "mod",
  "max",
  "min",
  "arg",
  "deg",
  "hom",
  "ker",
  "Pr"
]);
{
  const reverse = /* @__PURE__ */ new Map();
  const prefer = (name, a, b) => {
    if (a === name) return a;
    if (b === name) return b;
    const aAlpha = /^[A-Za-z]+$/.test(a);
    const bAlpha = /^[A-Za-z]+$/.test(b);
    if (aAlpha !== bAlpha) return aAlpha ? a : b;
    return a < b ? a : b;
  };
  for (const [token, latex] of Object.entries(CONVERT_MAP)) {
    const m = /^\\([A-Za-z]+)$/.exec(latex);
    if (!m) continue;
    const name = m[1];
    if (name in COMMAND_MAP) continue;
    const prev = reverse.get(name);
    reverse.set(name, prev === void 0 ? token : prefer(name, token, prev));
  }
  for (const [name, token] of reverse) COMMAND_MAP[name] = token;
}
var ACCENT_COMMANDS = {
  bar: "bar",
  overline: "bar",
  vec: "vec",
  overrightarrow: "vec",
  hat: "hat",
  widehat: "hat",
  tilde: "tilde",
  widetilde: "tilde",
  dot: "dot",
  ddot: "ddot",
  underline: "under",
  // 네모 상자 — 빈칸 문제의 ㈎·㈏ 칸(시험지 해설). 없으면 "boxed" 글자로 찍혔다
  boxed: "BOX"
};
var RESERVED_WORDS = new Set(
  [...Object.keys(CONVERT_MAP), ...Object.keys(MIDDLE_CONVERT_MAP), "over", "root", "of"].filter((w) => /^[A-Za-z]+$/.test(w))
);
function skipSpaces(input, idx) {
  while (idx < input.length && /\s/.test(input[idx])) idx++;
  return idx;
}
function normalizeEqEdit(input) {
  return input.replace(/\s+/g, " ").trim();
}
function stripMathDelimiters(input) {
  let s = input.trim();
  if (s.startsWith("$$") && s.endsWith("$$")) s = s.slice(2, -2).trim();
  if (s.startsWith("\\[") && s.endsWith("\\]")) s = s.slice(2, -2).trim();
  return s;
}
function readBalanced(input, idx, open, close) {
  let depth = 1;
  let cursor = idx + 1;
  while (cursor < input.length) {
    const ch = input[cursor];
    if (ch === "\\") {
      cursor += 2;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) depth--;
    if (depth === 0) {
      return { value: input.slice(idx + 1, cursor), next: cursor + 1 };
    }
    cursor++;
  }
  return { value: input.slice(idx + 1), next: input.length };
}
function readGroupOrToken(input, idx, depth) {
  const start = skipSpaces(input, idx);
  if (depth > MAX_GROUP_DEPTH) return { value: input.slice(start), next: input.length };
  if (input[start] === "{") {
    const group = readBalanced(input, start, "{", "}");
    return { value: convertLatexFragment(group.value, depth + 1), next: group.next };
  }
  if (input[start] === "\\") {
    const cmd = readCommand(input, start, depth + 1);
    return { value: cmd.value, next: cmd.next };
  }
  return { value: input[start] ?? "", next: Math.min(start + 1, input.length) };
}
function readCommandName(input, idx) {
  if (input[idx + 1] === "\\") return { value: "\\", next: idx + 2 };
  const match = /^[A-Za-z]+/.exec(input.slice(idx + 1));
  if (match) return { value: match[0], next: idx + 1 + match[0].length };
  return { value: input[idx + 1] ?? "", next: Math.min(idx + 2, input.length) };
}
function readCommand(input, idx, depth) {
  const name = readCommandName(input, idx);
  const command = name.value;
  if (command === "\\") return { value: "#", next: name.next };
  if (command === "frac") {
    const num = readGroupOrToken(input, name.next, depth);
    const den = readGroupOrToken(input, num.next, depth);
    return { value: `{${num.value}} over {${den.value}}`, next: den.next };
  }
  if (command === "sqrt") {
    let cursor = skipSpaces(input, name.next);
    let root = null;
    if (input[cursor] === "[") {
      const opt = readBalanced(input, cursor, "[", "]");
      root = { value: convertLatexFragment(opt.value, depth + 1), next: opt.next };
      cursor = opt.next;
    }
    const body = readGroupOrToken(input, cursor, depth);
    if (root) return { value: `root {${root.value}} of {${body.value}}`, next: body.next };
    return { value: `sqrt{${body.value}}`, next: body.next };
  }
  if (command === "begin") {
    const env = readGroupOrToken(input, name.next, depth);
    const endTag = `\\end{${env.value}}`;
    const endIdx = input.indexOf(endTag, env.next);
    if (endIdx === -1) return { value: env.value, next: env.next };
    const body = convertLatexFragment(input.slice(env.next, endIdx), depth + 1);
    const ENV_TOKEN = {
      matrix: "matrix",
      pmatrix: "pmatrix",
      bmatrix: "bmatrix",
      vmatrix: "dmatrix",
      cases: "cases",
      align: "eqalign",
      "align*": "eqalign",
      aligned: "eqalign"
    };
    const tok = ENV_TOKEN[env.value];
    if (tok) return { value: `{${tok}{${body}}}`, next: endIdx + endTag.length };
    if (env.value === "Bmatrix") {
      return { value: `LEFT { {matrix{${body}}} RIGHT }`, next: endIdx + endTag.length };
    }
    return { value: body, next: endIdx + endTag.length };
  }
  if (command === "left" || command === "right") {
    const kw = command === "left" ? "LEFT" : "RIGHT";
    const cursor = skipSpaces(input, name.next);
    let delimiter = input[cursor] ?? "";
    let next = delimiter ? cursor + 1 : cursor;
    if (delimiter === "\\") {
      const escaped = readCommandName(input, cursor);
      delimiter = escaped.value === "\\" ? "\\" : COMMAND_MAP[escaped.value] ?? escaped.value;
      next = escaped.next;
    }
    return { value: delimiter ? `${kw} ${delimiter}` : kw, next };
  }
  if (command in ACCENT_COMMANDS) {
    const body = readGroupOrToken(input, name.next, depth);
    return { value: `${ACCENT_COMMANDS[command]}{${body.value}}`, next: body.next };
  }
  if (command === ",") return { value: "`", next: name.next };
  if (command === ";" || command === ":") return { value: "~", next: name.next };
  if (command === "!") return { value: "", next: name.next };
  if (command === "mathrm" || command === "text") {
    const start = skipSpaces(input, name.next);
    if (input[start] === "{") {
      const group = readBalanced(input, start, "{", "}");
      return { value: `"${group.value}"`, next: group.next };
    }
    const tok = readGroupOrToken(input, start, depth);
    return { value: `"${tok.value}"`, next: tok.next };
  }
  const mapped = COMMAND_MAP[command];
  if (mapped !== void 0) return { value: mapped, next: name.next };
  if (EQEDIT_FUNCTIONS.has(command)) return { value: command, next: name.next };
  if (/^[A-Za-z]{2,}$/.test(command)) return { value: `"${command}"`, next: name.next };
  return { value: command, next: name.next };
}
function convertLatexFragment(input, depth) {
  if (depth > MAX_GROUP_DEPTH) return normalizeEqEdit(input);
  let out = "";
  let idx = 0;
  while (idx < input.length) {
    const ch = input[idx];
    if (ch === "\\") {
      const cmd = readCommand(input, idx, depth + 1);
      out += ` ${cmd.value} `;
      idx = cmd.next;
      continue;
    }
    if (ch === "{") {
      const group = readBalanced(input, idx, "{", "}");
      out += `{${convertLatexFragment(group.value, depth + 1)}}`;
      idx = group.next;
      continue;
    }
    if (ch === "_" || ch === "^") {
      const script = readGroupOrToken(input, idx + 1, depth);
      out += ` ${ch}{${script.value}}`;
      idx = script.next;
      continue;
    }
    if (ch === "&") {
      out += " & ";
      idx++;
      continue;
    }
    out += ch;
    idx++;
  }
  return normalizeEqEdit(out);
}
function quoteReservedKeywords(latex) {
  return latex.replace(/([_^])\s*\{\s*([A-Za-z]+)\s*\}/g, (match, op, word) => RESERVED_WORDS.has(word) ? `${op}{"${word}"}` : match);
}
function latexLikeToEqEdit(input) {
  const src = stripMathDelimiters(input);
  if (src.length > MAX_EQUATION_SOURCE) return normalizeEqEdit(src);
  return convertLatexFragment(quoteReservedKeywords(src), 0);
}
var EQ_BASE_UNIT = 1200;
function estimateEquationMetrics(script) {
  const { w, a, d } = measureEquation(script);
  return {
    width: Math.min(Math.max(Math.round(w * EQ_BASE_UNIT), 200), 4e4),
    height: Math.max(Math.round((a + d) * EQ_BASE_UNIT), 200),
    baseline: Math.round(100 * a / (a + d))
  };
}
function generateEquationXml(script, zOrder = 0, eqId = 2000000001 + zOrder) {
  const { width, height, baseline } = estimateEquationMetrics(script);
  return `<hp:equation id="${eqId}" zOrder="${zOrder}" numberingType="EQUATION" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" version="Equation Version 60" baseLine="${baseline}" textColor="#000000" baseUnit="${EQ_BASE_UNIT}" lineMode="CHAR" font="HYhwpEQ"><hp:sz width="${width}" widthRelTo="ABSOLUTE" height="${height}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="56" right="56" top="0" bottom="0"/><hp:shapeComment>\uC218\uC2DD\uC785\uB2C8\uB2E4.</hp:shapeComment><hp:script>${escapeXml(script)}</hp:script></hp:equation>`;
}
function generateEquationParagraph(input, zOrder = 0) {
  const script = latexLikeToEqEdit(input);
  return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${generateEquationXml(script, zOrder)}</hp:run></hp:p>`;
}

// src/hwpx/md-runs.ts
var HYPERLINK_FIELDID = 627600491;
var FIELD_ID_BASE = 18e8;
var FOOTNOTE_INST_BASE = 185e7;
var INLINE_EQ_ID_BASE = 19e8;
var inlineDoc = null;
function beginInlineDoc(footnotes, inlineMath = false) {
  inlineDoc = { footnotes, fieldSeq: 0, noteSeq: 0, inNote: false, inlineMath, mathSeq: 0 };
}
function endInlineDoc() {
  inlineDoc = null;
}
function extractFootnoteDefs(md) {
  const defs = /* @__PURE__ */ new Map();
  const out = md.replace(/\r\n?/g, "\n").split("\n").filter((line) => {
    const m = /^\[\^([^\]\s]+)\]:\s?(.*)$/.exec(line);
    if (!m) return true;
    defs.set(m[1], m[2].trim());
    return false;
  }).join("\n");
  return { md: defs.size > 0 ? out : md, defs };
}
function buildPrvText(blocks) {
  const lines = [];
  let bytes = 0;
  for (const b of blocks) {
    let text = b.text || (b.rows ? b.rows.map((r) => r.join(" ")).join("\n") : "");
    if (b.type === "code_block" && (b.lang || "").toLowerCase() === "chart") text = "[\uCC28\uD2B8]";
    else if (b.type === "html_table") text = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!text) continue;
    lines.push(text);
    bytes += text.length * 3;
    if (bytes > 1024) break;
  }
  return lines.join("\n").slice(0, 1024);
}
var BUNIM_HEAD = /^붙\s*임(?:\s|:|$)/;
function findMathDelim(s, from) {
  let i = s.indexOf("$$", from);
  while (i > 0) {
    let backslashes = 0;
    for (let j = i - 1; j >= 0 && s[j] === "\\"; j--) backslashes++;
    if (backslashes % 2 === 0) break;
    i = s.indexOf("$$", i + 1);
  }
  return i;
}
function parseMarkdownToBlocks(md) {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  const listStack = [];
  let inBunim = false;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      inBunim = false;
      i++;
      continue;
    }
    const mathOpen = /^\s*\$\$/.exec(line);
    if (mathOpen) {
      const afterOpen = line.slice(mathOpen[0].length);
      const closeSame = findMathDelim(afterOpen, 0);
      if (closeSame >= 0) {
        const inner = afterOpen.slice(0, closeSame).trim();
        const trailing2 = afterOpen.slice(closeSame + 2).trim();
        if (inner) blocks.push({ type: "equation", text: inner });
        if (trailing2) blocks.push({ type: "paragraph", text: trailing2 });
        i++;
        continue;
      }
      const mathLines = [];
      if (afterOpen.trim()) mathLines.push(afterOpen);
      let closed = false;
      let trailing = "";
      let j = i + 1;
      for (; j < lines.length; j++) {
        const l = lines[j];
        if (!l.trim() || /^\s*(`{3,}|~{3,})/.test(l)) break;
        const end = findMathDelim(l, 0);
        if (end >= 0) {
          const before = l.slice(0, end);
          if (before.trim()) mathLines.push(before);
          trailing = l.slice(end + 2).trim();
          closed = true;
          j++;
          break;
        }
        mathLines.push(l);
      }
      if (closed) {
        const text = mathLines.join("\n").trim();
        if (text) blocks.push({ type: "equation", text });
        if (trailing) blocks.push({ type: "paragraph", text: trailing });
        i = j;
        continue;
      }
    }
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2].trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].replace(/^ {0,3}/, "").startsWith(fence)) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code_block", text: codeLines.join("\n"), lang });
      continue;
    }
    if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ type: "heading", text: headingMatch[2].trim(), level: headingMatch[1].length });
      i++;
      continue;
    }
    if (/^<table[\s>]/i.test(line.trimStart())) {
      const htmlLines = [];
      let depth = 0;
      let closed = false;
      let j = i;
      while (j < lines.length) {
        const l = lines[j];
        htmlLines.push(l);
        depth += (l.match(/<table[\s>]/gi) ?? []).length;
        depth -= (l.match(/<\/table>/gi) ?? []).length;
        j++;
        if (depth <= 0) {
          closed = true;
          break;
        }
      }
      if (closed) {
        blocks.push({ type: "html_table", text: htmlLines.join("\n") });
        i = j;
        continue;
      }
    }
    if (line.trimStart().startsWith("|")) {
      const tableRows = [];
      let sepSeen = false;
      while (i < lines.length && lines[i].trimStart().startsWith("|")) {
        const row = lines[i];
        if (tableRows.length === 1 && !sepSeen) {
          const sepCells = row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
          if (sepCells.every((c) => /^\s*:?-+:?\s*$/.test(c))) {
            sepSeen = true;
            i++;
            continue;
          }
        }
        const cells = row.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim().replace(/\\\|/g, "|"));
        if (cells.length > 0) tableRows.push(cells);
        i++;
      }
      if (tableRows.length > 0) blocks.push({ type: "table", rows: tableRows });
      continue;
    }
    if (line.trimStart().startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && (lines[i].trimStart().startsWith("> ") || lines[i].trimStart().startsWith(">"))) {
        quoteLines.push(lines[i].replace(/^>\s?/, "").trim());
        i++;
      }
      let joined = [];
      for (const ql of quoteLines) {
        if (ql) {
          joined.push(ql);
          continue;
        }
        if (joined.length) blocks.push({ type: "blockquote", text: joined.join("\n") });
        joined = [];
      }
      if (joined.length) blocks.push({ type: "blockquote", text: joined.join("\n") });
      continue;
    }
    if (BUNIM_HEAD.test(line.trim())) inBunim = true;
    if (inBunim) {
      if (BUNIM_HEAD.test(line.trim())) {
        const prevBlock = blocks[blocks.length - 1];
        if (blocks.length && !(prevBlock.type === "paragraph" && !prevBlock.text)) {
          blocks.push({ type: "paragraph", text: "" });
        }
      }
      blocks.push({ type: "paragraph", text: line.replace(/\s+$/, "") });
      listStack.length = 0;
      i++;
      continue;
    }
    const listLine = line.replace(/^[\t ]+/, (ws) => ws.replace(/\t/g, "  "));
    const listMatch = listLine.match(/^(\s*)([-*+]|\d+[.)]) (.+)$/);
    if (listMatch) {
      if (blocks.length === 0 || blocks[blocks.length - 1].type !== "list_item") listStack.length = 0;
      const phys = listMatch[1].length;
      let indent;
      if (listStack.length === 0) {
        indent = Math.floor(phys / 2);
        for (let d = 0; d < indent; d++) listStack.push(d * 2);
        listStack.push(phys);
      } else {
        while (listStack.length > 1 && phys < listStack[listStack.length - 1]) listStack.pop();
        if (phys > listStack[listStack.length - 1]) listStack.push(phys);
        indent = listStack.length - 1;
      }
      const ordered = /\d/.test(listMatch[2]);
      blocks.push({ type: "list_item", text: listMatch[3].trim(), ordered, indent, marker: listMatch[2] });
      i++;
      continue;
    }
    blocks.push({ type: "paragraph", text: line.trim() });
    i++;
  }
  return blocks;
}
var BARE_URL_IN_MARKDOWN = new RegExp("`[^`]+`|\\]\\([^)]*\\)|<(https?:\\/\\/[^\\s<>\\x00]*)>|(" + BARE_URL + ")", "gi");
var INLINE_MATH_REGEX = /`[^`]+`|\]\([^)]*\)|(?<!\$)\$(?![\s$])([^$\n]*?[^\s$])\$(?![\d$])/g;
var MATH_SENTINEL = /(?<!\x00\d+)\x00m(\d+)\x00/;
function parseInlineMarkdown(text) {
  const literals = [];
  text = text.replace(/\x00/g, "").replace(/\\([\\`*_{}[\]()#+\-.!|<>~$=])/g, (_, c) => {
    literals.push(c);
    return `\0${literals.length - 1}\0`;
  });
  text = text.replace(BARE_URL_IN_MARKDOWN, (m, auto, url, at, s) => {
    if (auto) {
      literals.push(auto);
      return `[\0${literals.length - 1}\0](${sanitizeHref(auto)})`;
    }
    if (!url || !isGfmUrl(url, s, at + url.length)) return m;
    literals.push(url);
    return `\0${literals.length - 1}\0`;
  });
  const maths = [];
  if (inlineDoc?.inlineMath) {
    text = text.replace(INLINE_MATH_REGEX, (m, src) => {
      if (src === void 0) return m;
      maths.push(src);
      return `\0m${maths.length - 1}\0`;
    });
  }
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  text = text.replace(/~~([^~]+)~~/g, "$1");
  text = text.replace(/<u>([^<]*)<\/u>/g, "$1");
  text = text.replace(/<(sup|sub)>([^<]*)<\/\1>/g, "$2");
  let spans;
  if (inlineDoc) {
    spans = [];
    const re = /\[\^([^\]\s]+)\]|\[([^\]]*)\]\(([^)]*)\)/g;
    let last = 0;
    for (const m of text.matchAll(re)) {
      const idx = m.index;
      if (idx > last) spans.push(...emphasisSpans(text.slice(last, idx)));
      if (m[1] !== void 0) {
        const def = inlineDoc.inNote ? void 0 : inlineDoc.footnotes.get(m[1]);
        if (def !== void 0) spans.push({ text: "", bold: false, italic: false, code: false, note: def });
        else spans.push(...emphasisSpans(m[0]));
      } else {
        const anchor = m[2] || m[3];
        const href = sanitizeHref(m[3].trim()) ?? void 0;
        const sub = emphasisSpans(anchor);
        if (href) for (const s of sub) s.href = href;
        spans.push(...sub);
      }
      last = idx + m[0].length;
    }
    if (last < text.length) spans.push(...emphasisSpans(text.slice(last)));
    if (spans.length === 0) spans.push({ text, bold: false, italic: false, code: false });
  } else {
    text = text.replace(/\[([^\]]*)\]\(([^)]*)\)/g, (_, t, u) => t || u);
    spans = emphasisSpans(text);
    if (spans.length === 0) spans.push({ text, bold: false, italic: false, code: false });
  }
  if (maths.length > 0) {
    spans = spans.flatMap((span) => !MATH_SENTINEL.test(span.text) ? [span] : span.text.split(MATH_SENTINEL).flatMap((part, k) => k % 2 ? [{ ...span, text: maths[+part], math: true }] : part ? [{ ...span, text: part }] : []));
  }
  for (const span of spans) {
    if (!span.text.includes("\0")) continue;
    span.text = span.text.replace(/\x00(\d+)\x00/g, (_, i) => {
      const c = literals[+i] ?? "";
      return span.code || span.math ? "\\" + c : c;
    });
  }
  return spans;
}
var INLINE_REGEX = /(`[^`]+`|\*{3}(?=\S)(?:[^*]|\*(?!\*\*))+(?<=\S)\*{3}|\*{2}(?=\S)(?:[^*]|\*(?!\*))+(?<=\S)\*{2}|\*(?=\S)(?:[^*]|\*{2}(?:[^*]|\*(?!\*))+\*{2})+(?<=\S)\*|(?<![^\s\p{P}\p{S}\x00])(?<!_)_{2}(?=\S)[^_]+(?<=\S)_{2}(?!_)(?![^\s\p{P}\p{S}\x00])|(?<![^\s\p{P}\p{S}\x00])(?<!_)_(?=\S)[^_]+(?<=\S)_(?!_)(?![^\s\p{P}\p{S}\x00]))/gu;
function emphasisSpans(text, depth = 0) {
  const spans = [];
  let lastIdx = 0;
  for (const match of text.matchAll(INLINE_REGEX)) {
    const idx = match.index;
    if (idx > lastIdx) {
      spans.push({ text: text.slice(lastIdx, idx), bold: false, italic: false, code: false });
    }
    const raw = match[0];
    if (raw.startsWith("`")) {
      spans.push({ text: raw.slice(1, -1), bold: false, italic: false, code: true });
    } else {
      let inner;
      let bold = false;
      let italic = false;
      if (raw.startsWith("***") || raw.startsWith("___")) {
        inner = raw.slice(3, -3);
        bold = true;
        italic = true;
      } else if (raw.startsWith("**") || raw.startsWith("__")) {
        inner = raw.slice(2, -2);
        bold = true;
      } else {
        inner = raw.slice(1, -1);
        italic = true;
      }
      if (depth < 3 && /[`*_]/.test(inner)) {
        for (const child of emphasisSpans(inner, depth + 1)) {
          spans.push(child.code ? child : { ...child, bold: child.bold || bold, italic: child.italic || italic });
        }
      } else {
        spans.push({ text: inner, bold, italic, code: false });
      }
    }
    lastIdx = idx + raw.length;
  }
  if (lastIdx < text.length) {
    spans.push({ text: text.slice(lastIdx), bold: false, italic: false, code: false });
  }
  return spans;
}
function spanToCharPrId(span) {
  if (span.code) return CHAR_CODE;
  if (span.bold && span.italic) return CHAR_BOLD_ITALIC;
  if (span.bold) return CHAR_BOLD;
  if (span.italic) return CHAR_ITALIC;
  return CHAR_NORMAL;
}
function hyperlinkBeginXml(fid, href) {
  const cmd = escapeXml(href.replace(/:/g, "\\:"));
  const path = escapeXml(href);
  return `<hp:ctrl><hp:fieldBegin id="${fid}" type="HYPERLINK" name="" editable="0" dirty="0" zorder="-1" fieldid="${HYPERLINK_FIELDID}"><hp:parameters cnt="6" name=""><hp:integerParam name="Prop">0</hp:integerParam><hp:stringParam name="Command">${cmd};1;0;0</hp:stringParam><hp:stringParam name="Path">${path}</hp:stringParam><hp:stringParam name="Category">HWPHYPERLINK_TYPE_URL</hp:stringParam><hp:stringParam name="TargetType">HWPHYPERLINK_TARGET_BOOKMARK</hp:stringParam><hp:stringParam name="DocOpenType">HWPHYPERLINK_JUMP_CURRENTTAB</hp:stringParam></hp:parameters></hp:fieldBegin></hp:ctrl>`;
}
function footnoteXml(note, mapCharId) {
  const d = inlineDoc;
  const n = ++d.noteSeq;
  d.inNote = true;
  let body;
  try {
    body = generateRuns(note, CHAR_NORMAL, mapCharId);
  } finally {
    d.inNote = false;
  }
  return `<hp:ctrl><hp:footNote number="${n}" suffixChar="41" instId="${FOOTNOTE_INST_BASE + n}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="TOP" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0"><hp:p paraPrIDRef="0" styleIDRef="0"><hp:run charPrIDRef="${mapCharId ? mapCharId(CHAR_NORMAL) : CHAR_NORMAL}"><hp:ctrl><hp:autoNum num="${n}" numType="FOOTNOTE"><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/></hp:autoNum></hp:ctrl><hp:t> </hp:t></hp:run>${body}</hp:p></hp:subList></hp:footNote></hp:ctrl>`;
}
function generateRuns(text, defaultCharPr = CHAR_NORMAL, mapCharId) {
  const spans = parseInlineMarkdown(text);
  const mapped = (id) => mapCharId ? mapCharId(id) : id;
  const out = [];
  let openHref = null;
  let openFid = 0;
  const closeField = () => {
    if (openHref === null) return;
    out.push(`<hp:run charPrIDRef="${mapped(defaultCharPr)}"><hp:ctrl><hp:fieldEnd beginIDRef="${openFid}" fieldid="${HYPERLINK_FIELDID}"/></hp:ctrl></hp:run>`);
    openHref = null;
  };
  for (const span of spans) {
    if (span.note !== void 0 && inlineDoc) {
      closeField();
      out.push(`<hp:run charPrIDRef="${mapped(defaultCharPr)}">${footnoteXml(span.note, mapCharId)}</hp:run>`);
      continue;
    }
    const href = inlineDoc ? span.href ?? null : null;
    if (href !== openHref) {
      closeField();
      if (href !== null) {
        openFid = FIELD_ID_BASE + ++inlineDoc.fieldSeq;
        openHref = href;
        out.push(`<hp:run charPrIDRef="${mapped(defaultCharPr)}">${hyperlinkBeginXml(openFid, href)}</hp:run>`);
      }
    }
    const charId = span.code || span.bold || span.italic ? spanToCharPrId(span) : defaultCharPr;
    if (span.math) {
      out.push(`<hp:run charPrIDRef="${mapped(charId)}">${generateEquationXml(latexLikeToEqEdit(span.text), 0, INLINE_EQ_ID_BASE + ++inlineDoc.mathSeq)}</hp:run>`);
      continue;
    }
    out.push(`<hp:run charPrIDRef="${mapped(charId)}"><hp:t>${escapeTextXml(span.text)}</hp:t></hp:run>`);
  }
  closeField();
  return out.join("");
}
function generateParagraph(text, paraPrId = PARA_NORMAL, charPrId = CHAR_NORMAL, mapCharId, styleId = 0) {
  if (paraPrId === PARA_CODE) {
    return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_CODE}"><hp:t>${escapeXml(text)}</hp:t></hp:run></hp:p>`;
  }
  const runs = generateRuns(text, charPrId, mapCharId);
  return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="${styleId}">${runs}</hp:p>`;
}

// src/hwpx/gen-page.ts
var PAPER_MM = {
  A4: [210, 297],
  A3: [297, 420],
  B4: [257, 364],
  B5: [182, 257],
  Letter: [215.9, 279.4]
};
function resolvePage(opts) {
  if (!opts) return null;
  const { size, orientation, columns, columnGapMm, columnLine, header, footer } = opts;
  if (size === void 0 && orientation === void 0 && columns === void 0 && columnGapMm === void 0 && columnLine === void 0 && header === void 0 && footer === void 0) return null;
  let wMm = 210, hMm = 297;
  if (size !== void 0) {
    if (typeof size === "string") {
      const preset = PAPER_MM[size];
      if (!preset) throw new Error(`\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uC6A9\uC9C0 \uD504\uB9AC\uC14B: ${size} (A4\xB7A3\xB7B4\xB7B5\xB7Letter)`);
      [wMm, hMm] = preset;
    } else {
      if (!(size.widthMm > 0) || !(size.heightMm > 0) || size.widthMm > 1e3 || size.heightMm > 1e3) {
        throw new Error(`\uC6A9\uC9C0 \uCE58\uC218\uB294 0~1000mm \uBC94\uC704\uC5EC\uC57C \uD569\uB2C8\uB2E4: ${size.widthMm}\xD7${size.heightMm}`);
      }
      wMm = size.widthMm;
      hMm = size.heightMm;
    }
  }
  const cols = columns ?? 1;
  if (!Number.isInteger(cols) || cols < 1 || cols > 8) {
    throw new Error(`\uB2E4\uB2E8 \uAC1C\uC218\uB294 1~8 \uC815\uC218\uC5EC\uC57C \uD569\uB2C8\uB2E4: ${columns}`);
  }
  if (columnGapMm !== void 0 && !(columnGapMm >= 0 && columnGapMm <= 100)) {
    throw new Error(`\uB2E8 \uAC04\uACA9\uC740 0~100mm \uC5EC\uC57C \uD569\uB2C8\uB2E4: ${columnGapMm}`);
  }
  const paperHU = (mm) => Math.floor(mm * 7200 / 25.4);
  return {
    widthHU: size === void 0 ? A4_W_HU : paperHU(wMm),
    heightHU: size === void 0 ? A4_H_HU : paperHU(hMm),
    // 실측: 용지 치수는 방향과 무관하게 유지, 방향은 landscape 속성만 바뀐다
    landscape: orientation === "landscape" ? "NARROWLY" : "WIDELY",
    columns: cols,
    columnGap: columnGapMm === void 0 ? 2268 : Math.round(columnGapMm * 7200 / 25.4),
    columnLine: columnLine === true,
    header: header?.trim() ? header.trim() : null,
    footer: footer?.trim() ? footer.trim() : null
  };
}
function columnColPrXml(columns, gap = 2268, line = false) {
  const g = columns > 1 ? gap : 0;
  const open = `<hp:ctrl><hp:colPr id="" type="NEWSPAPER" layout="LEFT" colCount="${columns}" sameSz="1" sameGap="${g}"`;
  return columns > 1 && line ? `${open}><hp:colLine type="SOLID" width="0.12 mm" color="#000000"/></hp:colPr></hp:ctrl>` : `${open}/></hp:ctrl>`;
}
function headerFooterCtrl(tag, text, id, mapCharId) {
  const runs = generateRuns(text, void 0, mapCharId);
  return `<hp:ctrl><hp:${tag} id="${id}" applyPageType="BOTH"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="TOP" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0"><hp:p paraPrIDRef="0" styleIDRef="0">${runs}</hp:p></hp:subList></hp:${tag}></hp:ctrl>`;
}

// src/hwpx/gen-header.ts
function generateVersionXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hv:HCFVersion xmlns:hv="http://www.hancom.co.kr/hwpml/2011/version" tagetApplication="WORDPROCESSOR" major="5" minor="1" micro="0" buildNumber="1" os="1" xmlVersion="1.4" application="kordoc" appVersion="${VERSION}"/>`;
}
function generateContainerXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<ocf:container xmlns:ocf="${NS_OCF}" xmlns:hpf="${NS_HPF}">
  <ocf:rootfiles>
    <ocf:rootfile full-path="Contents/content.hpf" media-type="application/hwpml-package+xml"/>
  </ocf:rootfiles>
</ocf:container>`;
}
function generateManifest(chartParts = [], imageItems = [], layout = "default") {
  const chartItems = chartParts.map((p, i) => `
    <opf:item id="chart${i + 1}" href="${p.name}" media-type="application/xml"/>`).join("");
  const imgItems = imageItems.map((x) => `
    ${x}`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<opf:package xmlns:opf="${NS_OPF}" xmlns:hpf="${NS_HPF}" xmlns:hh="${NS_HEAD}">
  <opf:metadata>
    <opf:meta name="generator" content="kordoc"/>
    <opf:meta name="kordoc-layout" content="${escapeXml(layout)}"/>
  </opf:metadata>
  <opf:manifest>
    <opf:item id="header" href="Contents/header.xml" media-type="application/xml"/>
    <opf:item id="section0" href="Contents/section0.xml" media-type="application/xml"/>${chartItems}${imgItems}
  </opf:manifest>
  <opf:spine>
    <opf:itemref idref="header" linear="no"/>
    <opf:itemref idref="section0" linear="yes"/>
  </opf:spine>
</opf:package>`;
}
function assertSequentialIds(rows, label, startId) {
  for (let i = 0; i < rows.length; i++) {
    const m = rows[i].match(/\bid="(\d+)"/);
    const got = m ? Number(m[1]) : NaN;
    if (got !== startId + i) {
      throw new KordocError(
        `\uB0B4\uBD80 \uC624\uB958: ${label} id \uD30C\uD2F0\uC158 \uB4DC\uB9AC\uD504\uD2B8 \u2014 ${startId + i} \uC704\uCE58\uC5D0 id=${m ? m[1] : "?"} \uBC29\uCD9C. id \uC0C1\uC218(gen-ids)\uC640 \uC2E4\uC81C \uBC29\uCD9C \uC218\uAC00 \uC5B4\uAE0B\uB0AC\uB2E4 (GJ_CHAR_COUNT\uB958 \uCE74\uC6B4\uD2B8\xB7base \uC0B0\uC220 \uD655\uC778)`
      );
    }
  }
}
function buildCharProperties(theme, gongmun, ratioVariants = [], extraCharPrXmls = [], v5 = false) {
  const measured = !v5 && !!gongmun && usesReportFonts(gongmun.preset);
  const richAssets = !v5 && !!gongmun && needsGaejosikAssets(gongmun);
  let body = 1e3, code = 900, h1 = 1800, h2 = 1400, h3 = 1200, h4 = 1100;
  if (gongmun) {
    body = gongmun.bodyHeight;
    code = Math.max(body - 200, 900);
    h1 = Math.max(gongmun.preset === "report" || gongmun.preset === "plan" ? 2e3 : 1700, body);
    h2 = Math.max(1600, body);
    h3 = body;
    h4 = Math.min(h3, Math.max(body - 100, 1300));
  }
  const bodyFont = richAssets ? 4 : 0;
  const hFont = measured ? 3 : 1;
  const hBold = !measured;
  const bodyRatio = gongmun ? GONGMUN_BODY_RATIO : 100;
  const rows = [
    charPr(0, body, false, false, bodyFont, theme.body, bodyRatio),
    charPr(1, body, true, false, bodyFont, theme.body, bodyRatio),
    charPr(2, body, false, true, bodyFont, theme.body, bodyRatio),
    charPr(3, body, true, true, bodyFont, theme.body, bodyRatio),
    charPr(4, code, false, false, 1),
    charPr(5, h1, hBold, false, hFont, theme.h1),
    charPr(6, h2, hBold, false, hFont, theme.h2),
    charPr(7, h3, hBold, false, hFont, theme.h3),
    charPr(8, h4, hBold, false, hFont, theme.h4),
    charPr(CHAR_TABLE_HEADER, body, theme.tableHeaderBold, false, bodyFont, theme.tableHeader),
    charPr(CHAR_QUOTE, body, false, true, bodyFont, theme.quote)
  ];
  if (gongmun && !richAssets) {
    rows.push(
      charPr(11, GONGMUN_TBL_PT, false, false, bodyFont, theme.body),
      charPr(12, GONGMUN_TBL_PT, true, false, bodyFont, theme.body),
      charPr(GONGMUN_TITLE_BAR_CHAR, 100, false, false, bodyFont, theme.body),
      charPr(GONGMUN_APPROVAL_CHAR, 1e3, false, false, bodyFont, theme.body),
      // 출처행 캡션 — 본문 폰트 -3pt (실무 보고서: 표 아래 출처는 본문과 구분되는 작은 글씨)
      charPr(GONGMUN_SRC_CHAR, srcCaptionPt(body), false, false, bodyFont, theme.body),
      charPr(GONGMUN_SRC_CHAR_BOLD, srcCaptionPt(body), true, false, bodyFont, theme.body)
    );
  }
  if (richAssets) {
    const sz = gaejosikSizes(body, gongmun.sizes);
    rows.push(
      charPr(11, sz.dae, false, false, 3),
      // □ HY헤드라인M
      charPr(12, sz.dae, true, false, 3),
      // □ bold
      charPr(13, sz.cham, false, false, 5),
      // ※ 한양중고딕
      charPr(14, sz.cham, true, false, 5),
      // ※ bold
      charPr(15, sz.chapter, true, false, 4, "#FFFFFF"),
      // 장 로마숫자(흰)
      charPr(16, sz.chapter, false, false, 3),
      // 장 제목
      charPr(17, sz.coverTitle, false, false, 3),
      // 표지 제목
      charPr(18, sz.coverSub, false, false, 3),
      // 표지 날짜·기관명
      charPr(19, sz.tocLabel, true, false, 3),
      // 목  차
      charPr(20, sz.tocRoman, true, false, 6),
      // 목차 로마숫자(한양신명조)
      charPr(21, sz.tocItem, false, false, 3),
      // 목차 항목
      charPr(22, sz.table, false, false, 7),
      // 표 셀(맑은 고딕 12pt)
      charPr(23, sz.table, true, false, 7),
      // 표 셀 bold
      charPr(24, sz.bar, false, false, 4),
      // 표지 바 셀 빈 문단(6pt)
      charPr(25, sz.bodyTitle, false, false, 3),
      // 본문 제목박스(HY헤드라인M 22pt, 실측 GT3 표④)
      charPr(GJ_CHAR_TITLE_BAR, 100, false, false, 4),
      // 1페이지형 제목박스 바(1pt)
      charPr(GJ_CHAR_APPROVAL, 1e3, false, false, 7),
      // 결재란 라벨(맑은 고딕 10pt)
      charPr(GJ_CHAR_SRC, srcCaptionPt(body), false, false, 5),
      // 출처행 캡션(한양중고딕 본문-3pt)
      charPr(GJ_CHAR_SRC_BOLD, srcCaptionPt(body), true, false, 5)
      // 출처행 캡션 bold
    );
  }
  const expectedBase = charVariantBase(richAssets, !!gongmun);
  if (rows.length !== expectedBase) {
    throw new KordocError(
      `\uB0B4\uBD80 \uC624\uB958: charPr \uAE30\uBCF8 \uBE14\uB85D \uBC29\uCD9C \uC218(${rows.length}) \u2260 charVariantBase(${expectedBase}) \u2014 gen-header \uBC29\uCD9C \uD589\uACFC gen-ids \uCE74\uC6B4\uD2B8 \uC0C1\uC218\uAC00 \uC5B4\uAE0B\uB0AC\uB2E4`
    );
  }
  for (const r of ratioVariants) {
    rows.push(
      charPr(rows.length, body, false, false, bodyFont, theme.body, r),
      charPr(rows.length + 1, body, true, false, bodyFont, theme.body, r),
      charPr(rows.length + 2, body, false, true, bodyFont, theme.body, r),
      charPr(rows.length + 3, body, true, true, bodyFont, theme.body, r)
    );
  }
  rows.push(...extraCharPrXmls);
  assertSequentialIds(rows, "charPr", 0);
  return `<hh:charProperties itemCnt="${rows.length}">
${rows.join("\n")}
    </hh:charProperties>`;
}
function buildParaProperties(gongmun, listIndentVariants = []) {
  if (!gongmun) {
    const base2 = [
      paraPr(0, { keepWord: true }),
      paraPr(1, { align: "LEFT", spaceBefore: 800, spaceAfter: 200, lineSpacing: 180, outlineLevel: 0, keepWord: true }),
      paraPr(2, { align: "LEFT", spaceBefore: 600, spaceAfter: 150, lineSpacing: 170, outlineLevel: 1, keepWord: true }),
      paraPr(3, { align: "LEFT", spaceBefore: 400, spaceAfter: 100, lineSpacing: 160, outlineLevel: 2, keepWord: true }),
      paraPr(4, { align: "LEFT", spaceBefore: 300, spaceAfter: 100, lineSpacing: 160, outlineLevel: 3, keepWord: true }),
      paraPr(5, { align: "LEFT", lineSpacing: 130, indent: 400, keepWord: true }),
      paraPr(6, { align: "LEFT", lineSpacing: 150, indent: 600, keepWord: true }),
      paraPr(7, { align: "LEFT", lineSpacing: 160, indent: 600, keepWord: true })
    ];
    assertSequentialIds(base2, "paraPr", 0);
    return `<hh:paraProperties itemCnt="${base2.length}">
${base2.join("\n")}
    </hh:paraProperties>`;
  }
  const ls = gongmun.lineSpacing;
  const titleAlign = gongmun.centerTitle ? "CENTER" : "LEFT";
  const h2MarkerWidth = markerWidth(gongmun.h2Marker === "box" ? "\u25A1" : "1.", 1600);
  const h2Geom = gongmun.h2Marker !== "none" ? { spaceBefore: Math.round(gongmun.bodyHeight * 2), spaceAfter: 0, indent: -h2MarkerWidth, autoTab: true } : { spaceBefore: 600, spaceAfter: 150 };
  const h3Left = gongmun.h2Marker !== "none" ? h2MarkerWidth : 0;
  const base = [
    paraPr(0, { lineSpacing: ls, keepWord: true }),
    paraPr(1, { align: titleAlign, spaceBefore: 400, spaceAfter: 400, lineSpacing: ls, keepWord: true }),
    paraPr(2, { align: "LEFT", ...h2Geom, lineSpacing: ls, keepWord: true }),
    // h3·h4 소제목("가." "1)")은 h2(□) 대항목의 하위다 — 종전에는 left가 없어 h2 부호가
    // 내어쓰기로 왼쪽에 나간 뒤 소제목이 본문 경계에서 시작해, 실렌더상 소제목이 대항목보다
    // 왼쪽에 놓이며 계층이 사라졌다(실렌더 확인). h2 부호폭만큼 들여써 h2 제목 글자와 맞춘다.
    paraPr(3, { align: "LEFT", left: h3Left, spaceBefore: 400, spaceAfter: 100, lineSpacing: ls, keepWord: true }),
    paraPr(4, { align: "LEFT", left: h3Left + Math.round(gongmun.bodyHeight / 2), spaceBefore: 300, spaceAfter: 100, lineSpacing: ls, keepWord: true }),
    paraPr(5, { align: "LEFT", lineSpacing: 130, indent: 400, keepWord: true }),
    paraPr(6, { align: "LEFT", lineSpacing: ls, indent: 600, keepWord: true }),
    paraPr(7, { align: "LEFT", lineSpacing: ls, indent: 600, keepWord: true })
  ];
  const listAlign = gongmun.numbering === "gaejosik" || gongmun.numbering === "report" ? "LEFT" : "JUSTIFY";
  for (let d = 0; d < GONGMUN_LIST_LEVELS; d++) {
    const { left, indent } = levelIndent(d, gongmun.bodyHeight, gongmun.numbering, gongmun.sizes, gongmun.bullet2, usesAsteriskThird(gongmun.preset), levelMarkerHeight(gongmun, d));
    const sectionGap = gongmun.numbering === "gaejosik" || gongmun.numbering === "report" ? gaejosikSpaceBefore(d, gongmun.bodyHeight) : 0;
    const keepNext = (gongmun.numbering === "gaejosik" || gongmun.numbering === "report") && d === 0;
    base.push(paraPr(GONGMUN_LIST_BASE + d, { align: listAlign, lineSpacing: ls, left, indent, spaceBefore: sectionGap, keepWord: true, keepWithNext: keepNext, autoTab: true }));
  }
  base.push(paraPr(GONGMUN_CENTER, { align: "CENTER", lineSpacing: ls, keepWord: true }));
  base.push(paraPr(GONGMUN_RIGHT, { align: "RIGHT", lineSpacing: ls, keepWord: true }));
  base.push(paraPr(GONGMUN_TBL_CENTER, { align: "CENTER", lineSpacing: 130, keepWord: true }));
  base.push(paraPr(GONGMUN_TBL_LEFT, { align: "LEFT", lineSpacing: 130, keepWord: true }));
  {
    const cham = gaejosikChamIndent(gongmun.bodyHeight, gongmun.sizes);
    const toc = gaejosikTocItemIndent(gongmun.bodyHeight, gongmun.sizes);
    base.push(
      paraPr(GJ_PARA_CHAM, { align: "LEFT", lineSpacing: ls, left: cham.left, indent: cham.indent, spaceBefore: gaejosikSpaceBefore(3, gongmun.bodyHeight), keepWord: true, autoTab: true }),
      paraPr(GJ_PARA_COVER, { align: "CENTER", lineSpacing: 130, keepWord: true }),
      paraPr(GJ_PARA_TOC_ITEM, { align: "LEFT", lineSpacing: 160, left: toc.left, indent: toc.indent, spaceBefore: 1800, keepWord: true }),
      // 장 헤더는 다음 문단과 같은 쪽에 — 쪽 하단 고아 헤더 방지 (실렌더 확인 이슈)
      paraPr(GJ_PARA_CHAPTER, { align: "LEFT", lineSpacing: ls, spaceBefore: 2400, spaceAfter: 600, keepWord: true, keepWithNext: true }),
      // 표지 장식 바 셀 빈 문단 — 저줄간격(실측 71%)으로 바 높이 818 안에 수납
      paraPr(GJ_PARA_BAR, { align: "CENTER", lineSpacing: 70, keepWord: true })
    );
  }
  for (let d = 0; d < GONGMUN_LIST_LEVELS; d++) {
    const { left } = levelIndent(d, gongmun.bodyHeight, gongmun.numbering, gongmun.sizes, gongmun.bullet2, usesAsteriskThird(gongmun.preset));
    const sectionGap = gongmun.numbering === "gaejosik" || gongmun.numbering === "report" ? gaejosikSpaceBefore(d, gongmun.bodyHeight) : 0;
    base.push(paraPr(GONGMUN_LIST_PLAIN_BASE + d, { align: listAlign, lineSpacing: ls, left, indent: 0, spaceBefore: sectionGap, keepWord: true }));
  }
  base.push(paraPr(GONGMUN_PARA_APPROVAL, { align: "CENTER", lineSpacing: 100, keepWord: true }));
  base.push(paraPr(GONGMUN_SRC_LEFT, { align: "LEFT", lineSpacing: ls, keepWord: true }));
  for (let vi = 0; vi < listIndentVariants.length; vi++) {
    const { depth, widthHu } = listIndentVariants[vi];
    const { left } = levelIndent(depth, gongmun.bodyHeight, gongmun.numbering, gongmun.sizes, gongmun.bullet2, usesAsteriskThird(gongmun.preset));
    const sectionGap = gongmun.numbering === "gaejosik" || gongmun.numbering === "report" ? gaejosikSpaceBefore(depth, gongmun.bodyHeight) : 0;
    const keepNext = (gongmun.numbering === "gaejosik" || gongmun.numbering === "report") && depth === 0;
    base.push(paraPr(GONGMUN_LIST_VARIANT_BASE + vi, { align: listAlign, lineSpacing: ls, left, indent: -widthHu, spaceBefore: sectionGap, keepWord: true, keepWithNext: keepNext, autoTab: true }));
  }
  assertSequentialIds(base, "paraPr", 0);
  return `<hh:paraProperties itemCnt="${base.length}">
${base.join("\n")}
    </hh:paraProperties>`;
}
function buildParaPropertiesV5(gongmun, extra) {
  const ls = gongmun.lineSpacing;
  const base = [
    paraPr(0, { lineSpacing: ls, keepWord: true }),
    paraPr(1, { align: gongmun.centerTitle ? "CENTER" : "LEFT", spaceBefore: 400, spaceAfter: 400, lineSpacing: ls, keepWord: true }),
    paraPr(2, { align: "LEFT", spaceBefore: 600, spaceAfter: 150, lineSpacing: ls, keepWord: true }),
    paraPr(3, { align: "LEFT", spaceBefore: 400, spaceAfter: 100, lineSpacing: ls, keepWord: true }),
    paraPr(4, { align: "LEFT", spaceBefore: 300, spaceAfter: 100, lineSpacing: ls, keepWord: true }),
    paraPr(5, { align: "LEFT", lineSpacing: 130, indent: 400, keepWord: true }),
    paraPr(6, { align: "LEFT", lineSpacing: ls, indent: 600, keepWord: true }),
    paraPr(7, { align: "LEFT", lineSpacing: ls, indent: 600, keepWord: true }),
    ...extra
  ];
  assertSequentialIds(base, "paraPr", 0);
  return `<hh:paraProperties itemCnt="${base.length}">
${base.join("\n")}
    </hh:paraProperties>`;
}
function buildNumberings() {
  const heads = Array.from(
    { length: 7 },
    (_, i) => `        <hh:paraHead start="1" level="${i + 1}" align="LEFT" useInstWidth="1" autoIndent="1" widthAdjust="0" textOffsetType="PERCENT" textOffset="50" numFormat="DIGIT" charPrIDRef="4294967295" checkable="0"/>`
  ).join("\n");
  return `<hh:numberings itemCnt="1">
      <hh:numbering id="1" start="0">
${heads}
      </hh:numbering>
    </hh:numberings>`;
}
function fontEntry(id, face, weight = 6) {
  return `        <hh:font id="${id}" face="${escapeXml(face)}" type="TTF" isEmbedded="0">
          <hh:typeInfo familyType="FCAT_GOTHIC" weight="${weight}" proportion="4" contrast="0" strokeVariation="1" armStyle="1" letterform="1" midline="1" xHeight="1"/>
        </hh:font>`;
}
function staticFontNext(gongmun, v5 = false) {
  return !v5 && gongmun && needsGaejosikAssets(gongmun) ? 8 : 3;
}
function buildFontFaces(gongmun, bodyFace, extraFonts = [], v5 = false) {
  if (!v5 && gongmun && needsGaejosikAssets(gongmun)) {
    const ov = gongmun.fonts;
    const bodyDefault = usesReportFonts(gongmun.preset) ? gongmun.preset !== "gaejosik" && gongmun.bodyFont === "gothic" ? "\uB9D1\uC740 \uACE0\uB515" : "\uD734\uBA3C\uBA85\uC870" : bodyFace;
    const faces = [
      "\uD568\uCD08\uB86C\uBC14\uD0D5",
      "\uD568\uCD08\uB86C\uB3CB\uC6C0",
      "HY\uACAC\uACE0\uB515",
      ov.heading ?? "HY\uD5E4\uB4DC\uB77C\uC778M",
      ov.body ?? bodyDefault,
      ov.ref ?? "\uD55C\uC591\uC911\uACE0\uB515",
      "\uD55C\uC591\uC2E0\uBA85\uC870",
      ov.table ?? "\uB9D1\uC740 \uACE0\uB515"
    ];
    if (faces.length !== staticFontNext(gongmun)) {
      throw new Error(`fontface \uC815\uC801 \uAC1C\uC218 \uB4DC\uB9AC\uD504\uD2B8: ${faces.length} \u2260 staticFontNext ${staticFontNext(gongmun)}`);
    }
    const list2 = faces.map((f, i) => fontEntry(i, f, i === 2 || i === 3 ? 9 : 6)).concat(extraFonts.map((f, i) => fontEntry(faces.length + i, f))).join("\n");
    const langs2 = ["HANGUL", "LATIN", "HANJA", "JAPANESE", "OTHER", "SYMBOL", "USER"];
    return `<hh:fontfaces itemCnt="${langs2.length}">
` + langs2.map((l) => `      <hh:fontface lang="${l}" fontCnt="${faces.length + extraFonts.length}">
${list2}
      </hh:fontface>`).join("\n") + `
    </hh:fontfaces>`;
  }
  const list = [fontEntry(0, bodyFace), fontEntry(1, "\uD568\uCD08\uB86C\uB3CB\uC6C0"), fontEntry(2, "HY\uACAC\uACE0\uB515", 9)].concat(extraFonts.map((f, i) => fontEntry(3 + i, f))).join("\n");
  const langs = ["HANGUL", "LATIN", "HANJA", "JAPANESE", "OTHER", "SYMBOL", "USER"];
  return `<hh:fontfaces itemCnt="${langs.length}">
` + langs.map((l) => `      <hh:fontface lang="${l}" fontCnt="${3 + extraFonts.length}">
${list}
      </hh:fontface>`).join("\n") + `
    </hh:fontfaces>`;
}
function staticBorderFillItems(gongmun, v5 = false) {
  const thin = ["0.12 mm", "#000000"];
  const items = [
    borderFillEntry(1, {}),
    borderFillEntry(2, { l: thin, r: thin, t: thin, b: thin })
  ];
  if (!v5 && gongmun && needsGaejosikAssets(gongmun)) {
    const c = GAEJOSIK_COLORS;
    const edge = ["0.12 mm", c.border];
    const grayLine = ["0.1 mm", c.titleLine];
    const tocEdge = ["0.4 mm", c.tocBorder];
    items.push(
      borderFillEntry(3, { l: edge, r: edge, t: edge, b: edge }, c.primary),
      // 장 로마숫자 셀
      borderFillEntry(4, { l: edge }),
      // 장 간격 셀(좌선)
      borderFillEntry(5, { t: grayLine, b: grayLine }, c.titleFill),
      // 장 제목 셀
      borderFillEntry(6, {}, c.primary),
      // 표지 진한 바
      borderFillEntry(7, {}, c.accent),
      // 표지 연한 바
      borderFillEntry(8, { l: tocEdge, r: tocEdge, t: tocEdge, b: tocEdge }),
      // 목차 박스
      borderFillEntry(9, {}, c.tocStripe)
      // 목차 배너 라벤더 스트라이프
    );
  }
  if (gongmun) {
    items.push(borderFillEntry(items.length + 1, { l: thin, r: thin, t: thin, b: thin }, "#E6E6E6"));
  }
  return items;
}
function staticBorderFillNext(gongmun, v5 = false) {
  return staticBorderFillItems(gongmun, v5).length + 1;
}
function buildBorderFills(gongmun, extra = [], v5 = false) {
  const items = [...staticBorderFillItems(gongmun, v5), ...extra];
  assertSequentialIds(items, "borderFill", 1);
  return `<hh:borderFills itemCnt="${items.length}">
${items.join("\n")}
    </hh:borderFills>`;
}
function buildStyles(gongmun) {
  const items = [
    `<hh:style id="0" type="PARA" name="\uBC14\uD0D5\uAE00" engName="Normal" paraPrIDRef="0" charPrIDRef="0" nextStyleIDRef="0" langID="1042" lockForm="0"/>`
  ];
  if (gongmun) {
    for (let lvl = 1; lvl <= 4; lvl++) {
      items.push(`<hh:style id="${lvl}" type="PARA" name="\uAC1C\uC694 ${lvl}" engName="Outline ${lvl}" paraPrIDRef="${lvl}" charPrIDRef="${4 + lvl}" nextStyleIDRef="0" langID="1042" lockForm="0"/>`);
    }
  }
  return `<hh:styles itemCnt="${items.length}">
      ${items.join("\n      ")}
    </hh:styles>`;
}
var TAB_PROPS_GONGMUN = `<hh:tabProperties itemCnt="2">
      <hh:tabPr id="0" autoTabLeft="0" autoTabRight="0"/>
      <hh:tabPr id="1" autoTabLeft="1" autoTabRight="0"/>
    </hh:tabProperties>`;
function generateHeaderXml(theme, gongmun, ratioVariants = [], extraBorderFills = [], extraCharPrXmls = [], listIndentVariants = [], extraFonts = [], v5 = null) {
  const bodyFace = v5?.bodyFace ?? gongmun?.fonts.body ?? (gongmun?.bodyFont === "gothic" ? "\uB9D1\uC740 \uACE0\uB515" : "\uD568\uCD08\uB86C\uBC14\uD0D5");
  const charPropsXml = buildCharProperties(theme, gongmun, ratioVariants, extraCharPrXmls, !!v5);
  const paraPropsXml = v5 ? buildParaPropertiesV5(gongmun, v5.paraPrXmls) : buildParaProperties(gongmun, gongmun ? listIndentVariants : []);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hh:head xmlns:hh="${NS_HEAD}" xmlns:hp="${NS_PARA}" xmlns:hc="${NS_CORE}" version="1.4" secCnt="1">
  <hh:beginNum page="1" footnote="1" endnote="1" pic="1" tbl="1" equation="1"/>
  <hh:refList>
    ${buildFontFaces(gongmun, bodyFace, extraFonts, !!v5)}
    ${buildBorderFills(gongmun, extraBorderFills, !!v5)}
    ${charPropsXml}
    ${v5 || gongmun ? TAB_PROPS_GONGMUN : `<hh:tabProperties itemCnt="0"/>`}
    ${buildNumberings()}
    <hh:bullets itemCnt="0"/>
    ${paraPropsXml}
    ${buildStyles(gongmun)}
  </hh:refList>
  <hh:compatibleDocument targetProgram="HWP2018"><hh:layoutCompatibility/></hh:compatibleDocument>
</hh:head>`;
}

// src/hwpx/chart-gen.ts
var XML_ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
var xmlEscape = (s) => s.replace(/[&<>]/g, (c) => XML_ESC[c]);
var CHART_TYPES = {
  0: { el: "barChart", dir: "col", grp: "clustered" },
  1: { el: "barChart", dir: "col", grp: "stacked", overlap: 100 },
  2: { el: "lineChart", grp: "standard", marker: true },
  3: { el: "barChart", dir: "bar", grp: "clustered" },
  4: { el: "barChart", dir: "bar", grp: "stacked", overlap: 100 },
  5: { el: "scatterChart", scatter: true },
  6: { el: "pieChart", pie: true },
  7: { el: "pieChart", pie: true, explode: true },
  8: { el: "doughnutChart", pie: true, hole: 50 },
  9: { el: "areaChart", grp: "standard" },
  10: { el: "areaChart", grp: "stacked" },
  11: { el: "radarChart", radar: true },
  12: { el: "bar3DChart", dir: "col", grp: "clustered" },
  13: { el: "bar3DChart", dir: "col", grp: "stacked", overlap: 100 },
  14: { el: "bar3DChart", dir: "bar", grp: "clustered" },
  15: { el: "bar3DChart", dir: "bar", grp: "stacked", overlap: 100 },
  16: { el: "pie3DChart", pie: true },
  17: { el: "pie3DChart", pie: true, explode: true },
  18: { el: "area3DChart", grp: "standard" },
  19: { el: "area3DChart", grp: "stacked" }
};
var CHART_ALIAS = {
  column: 0,
  col: 0,
  \uC138\uB85C\uB9C9\uB300: 0,
  \uB9C9\uB300: 0,
  column_stacked: 1,
  \uC138\uB85C\uB9C9\uB300_\uB204\uC801: 1,
  line: 2,
  \uC120: 2,
  \uAEBE\uC740\uC120: 2,
  bar: 3,
  \uAC00\uB85C\uB9C9\uB300: 3,
  bar_stacked: 4,
  scatter: 5,
  \uBD84\uC0B0: 5,
  pie: 6,
  \uC6D0: 6,
  \uD30C\uC774: 6,
  pie_explode: 7,
  doughnut: 8,
  donut: 8,
  \uB3C4\uB11B: 8,
  area: 9,
  \uC601\uC5ED: 9,
  area_stacked: 10,
  radar: 11,
  \uBC29\uC0AC\uD615: 11,
  bar3d: 12,
  column3d: 12,
  pie3d: 16
};
function chartSpec(t) {
  if (!t) return CHART_TYPES[0];
  const key = CHART_ALIAS[t.toLowerCase()] ?? Number(t);
  return CHART_TYPES[key] ?? CHART_TYPES[0];
}
var RESERVED_KEYS = /* @__PURE__ */ new Set(["type", "cat", "size", "colors", "point_colors", "title"]);
function parseChartFence(text) {
  let type;
  let cat = null;
  let widthMm = 32250 / HU_PER_MM;
  let heightMm = 18750 / HU_PER_MM;
  let colors = null;
  let pointColors = null;
  const series = [];
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const colon = line.search(/[:：]/);
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    const keyLower = key.toLowerCase();
    if (keyLower === "type") {
      type = value;
    } else if (keyLower === "cat") {
      cat = value.split(",").map((s) => s.trim()).filter(Boolean);
    } else if (keyLower === "size") {
      const m = value.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)$/i);
      if (m) {
        const clamp = (n) => Math.min(500, Math.max(10, n));
        widthMm = clamp(Number(m[1]));
        heightMm = clamp(Number(m[2]));
      }
    } else if (keyLower === "colors") {
      colors = value.split(",").map((s) => s.trim()).filter(Boolean);
    } else if (keyLower === "point_colors") {
      pointColors = value.split(",").map((s) => s.trim()).filter(Boolean);
    } else if (keyLower === "title") {
    } else if (!RESERVED_KEYS.has(keyLower)) {
      const segs = value.replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1").split(",").map((s) => s.trim()).filter(Boolean);
      if (segs.length === 0) continue;
      const nums = segs.map(Number);
      if (nums.every((n) => Number.isFinite(n))) {
        series.push({ name: key, values: nums });
      } else {
        return null;
      }
    }
  }
  if (series.length === 0) return null;
  const spec = chartSpec(type);
  let finalSeries = spec.pie ? [series[0]] : series;
  finalSeries = finalSeries.map((s) => ({ ...s }));
  const ptLen = Math.max(cat?.length ?? 0, ...finalSeries.map((s) => s.values.length));
  const catFinal = Array.from({ length: ptLen }, (_, i) => cat?.[i] ?? `\uD56D\uBAA9 ${i + 1}`);
  if (!spec.scatter) {
    finalSeries = finalSeries.map((s) => ({ ...s, values: catFinal.map((_, i) => s.values[i] ?? 0) }));
  }
  if (spec.pie) {
    const slice = colors ?? pointColors;
    if (slice) finalSeries[0].pointColors = slice;
  } else {
    if (colors) finalSeries.forEach((s, i) => {
      s.color = colors[i % colors.length];
    });
    if (pointColors && finalSeries[0]) finalSeries[0].pointColors = pointColors;
  }
  return {
    spec,
    cat: catFinal,
    series: finalSeries,
    widthHu: Math.round(widthMm * HU_PER_MM),
    heightHu: Math.round(heightMm * HU_PER_MM)
  };
}
var colLetter = (i) => String.fromCharCode(66 + i);
function strCachePts(vals) {
  return `<c:ptCount val="${vals.length}"/>` + vals.map((v, i) => `<c:pt idx="${i}"><c:v>${xmlEscape(v)}</c:v></c:pt>`).join("");
}
function numCachePts(vals) {
  return `<c:formatCode>General</c:formatCode><c:ptCount val="${vals.length}"/>` + vals.map((v, i) => `<c:pt idx="${i}"><c:v>${Number(v) || 0}</c:v></c:pt>`).join("");
}
function chartColorFill(color) {
  if (color == null) return null;
  const c = color.trim();
  if (/^accent[1-6]$/i.test(c)) return `<a:solidFill><a:schemeClr val="${c.toLowerCase()}"/></a:solidFill>`;
  const hex = c.replace(/^#/, "").toUpperCase();
  if (/^[0-9A-F]{6}$/.test(hex)) return `<a:solidFill><a:srgbClr val="${hex}"/></a:solidFill>`;
  return null;
}
function serSpPr(color, stroke) {
  const f = chartColorFill(color);
  if (!f) return "<c:spPr/>";
  return stroke ? `<c:spPr><a:ln w="28575" cap="flat" cmpd="sng" algn="ctr">${f}<a:prstDash val="solid"/><a:round/></a:ln></c:spPr>` : `<c:spPr>${f}</c:spPr>`;
}
function dPtXml(pointColors, pie) {
  if (!pointColors?.length) return "";
  return pointColors.map((col, i) => {
    const f = chartColorFill(col);
    if (!f) return "";
    const mid = pie ? '<c:invertIfNegative val="0"/><c:bubble3D val="0"/><c:explosion val="0"/>' : '<c:bubble3D val="0"/>';
    return `<c:dPt><c:idx val="${i}"/>${mid}<c:spPr>${f}</c:spPr></c:dPt>`;
  }).join("");
}
function stdSer(idx, name, cat, values, explode, color, pointColors, stroke, pie) {
  const cl = colLetter(idx);
  return `<c:ser><c:idx val="${idx}"/><c:order val="${idx}"/><c:tx><c:strRef><c:f>Sheet1!$${cl}$1</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${xmlEscape(name)}</c:v></c:pt></c:strCache></c:strRef></c:tx>${serSpPr(color, stroke)}<c:invertIfNegative val="0"/>` + (explode ? `<c:explosion val="25"/>` : "") + dPtXml(pointColors, pie) + `<c:cat><c:strRef><c:f>Sheet1!$A$2:$A$${cat.length + 1}</c:f><c:strCache>${strCachePts(cat)}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>Sheet1!$${cl}$2:$${cl}$${values.length + 1}</c:f><c:numCache>${numCachePts(values)}</c:numCache></c:numRef></c:val></c:ser>`;
}
function scatterSer(idx, name, xvals, yvals) {
  const cl = colLetter(idx);
  return `<c:ser><c:idx val="${idx}"/><c:order val="${idx}"/><c:tx><c:strRef><c:f>Sheet1!$${cl}$1</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${xmlEscape(name)}</c:v></c:pt></c:strCache></c:strRef></c:tx><c:spPr><a:ln w="28575"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="7"/></c:marker><c:xVal><c:numRef><c:f>Sheet1!$A$2:$A$${xvals.length + 1}</c:f><c:numCache>${numCachePts(xvals)}</c:numCache></c:numRef></c:xVal><c:yVal><c:numRef><c:f>Sheet1!$${cl}$2:$${cl}$${yvals.length + 1}</c:f><c:numCache>${numCachePts(yvals)}</c:numCache></c:numRef></c:yVal></c:ser>`;
}
function catAxXml(id, pos, cross) {
  return `<c:catAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="${pos}"/><c:crossAx val="${cross}"/><c:delete val="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
}
function valAxXml(id, pos, cross) {
  return `<c:valAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="${pos}"/><c:majorGridlines/><c:numFmt formatCode="General" sourceLinked="1"/><c:crossAx val="${cross}"/><c:delete val="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`;
}
function buildChartSpaceXml(fence) {
  const { spec, cat, series } = fence;
  const NS = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"';
  const ax1 = "111111111";
  const ax2 = "222222222";
  let plot;
  if (spec.scatter) {
    const n = Math.max(0, ...series.map((s) => s.values.length));
    const xs = Array.from({ length: n }, (_, i) => {
      const c = cat[i];
      const v = Number(c);
      return c !== void 0 && c !== "" && Number.isFinite(v) ? v : i + 1;
    });
    const sers = series.map((s, i) => scatterSer(i, s.name, xs, s.values)).join("");
    plot = `<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${sers}<c:axId val="${ax1}"/><c:axId val="${ax2}"/></c:scatterChart>` + valAxXml(ax1, "b", ax2) + valAxXml(ax2, "l", ax1);
  } else if (spec.pie) {
    const s0 = series[0];
    plot = `<c:${spec.el}><c:varyColors val="1"/>${stdSer(0, s0.name, cat, s0.values, !!spec.explode, s0.color, s0.pointColors, false, true)}<c:firstSliceAng val="0"/>` + (spec.hole != null ? `<c:holeSize val="${spec.hole}"/>` : "") + `</c:${spec.el}>`;
  } else {
    const stroke = spec.el === "lineChart" || spec.el === "radarChart" || !!spec.radar;
    const sers = series.map((s, i) => stdSer(i, s.name, cat, s.values, false, s.color, s.pointColors, stroke, false)).join("");
    const horiz = spec.dir === "bar";
    let inner = "";
    if (spec.dir) inner += `<c:barDir val="${spec.dir}"/>`;
    if (spec.grp) inner += `<c:grouping val="${spec.grp}"/>`;
    if (spec.radar) inner += `<c:radarStyle val="standard"/>`;
    inner += `<c:varyColors val="0"/>${sers}`;
    if (spec.marker) inner += `<c:marker val="1"/>`;
    if (spec.el.startsWith("bar")) inner += `<c:gapWidth val="150"/><c:overlap val="${spec.overlap ?? 0}"/>`;
    inner += `<c:axId val="${ax1}"/><c:axId val="${ax2}"/>`;
    plot = `<c:${spec.el}>${inner}</c:${spec.el}>` + catAxXml(ax1, horiz ? "l" : "b", ax2) + valAxXml(ax2, horiz ? "b" : "l", ax1);
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?><c:chartSpace ${NS}><c:date1904 val="0"/><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}</c:plotArea><c:legend><c:legendPos val="r"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}
function buildChartElementXml(partName, widthHu, heightHu, id) {
  return `<hp:chart id="${id}" zOrder="0" numberingType="PICTURE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" chartIDRef="${partName}"><hp:sz width="${widthHu}" widthRelTo="ABSOLUTE" height="${heightHu}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="709" right="709" top="709" bottom="709"/></hp:chart>`;
}

// src/hwpx/gen-gongmun-fit.ts
function plainRenderText(text) {
  return parseInlineMarkdown(text).map((s) => s.text).join("");
}
function computeGongmunFitPlan(blocks, gongmun, gongmunList) {
  const minRatio = gongmun.autoFitMinRatio;
  if (minRatio === null || minRatio >= GONGMUN_BODY_RATIO) return null;
  const pageW = A4_W_HU - mmToHwpunit(gongmun.margins.left) - mmToHwpunit(gongmun.margins.right);
  const ratioByBlock = /* @__PURE__ */ new Map();
  const variants = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    let text;
    let firstW;
    let contW;
    if (block.type === "list_item" && gongmunList.items.has(i)) {
      const { marker, depth, indentVariant } = gongmunList.items.get(i);
      if (gongmun.numbering === "gaejosik" && (depth === 0 || (block.text || "").trimStart().startsWith("\u203B"))) continue;
      if (gongmun.levels?.[depth]) continue;
      const content = plainRenderText(block.text || "");
      text = marker ? `${marker} ${content}` : content;
      const li = levelIndent(depth, gongmun.bodyHeight, gongmun.numbering, gongmun.sizes, gongmun.bullet2, usesAsteriskThird(gongmun.preset));
      const left = li.left;
      const indent = marker ? indentVariant !== void 0 ? -gongmunList.indentVariants[indentVariant].widthHu : li.indent : 0;
      firstW = pageW - left - Math.max(indent, 0);
      contW = pageW - left - Math.max(-indent, 0);
    } else if (block.type === "paragraph") {
      const raw = (block.text || "").trim();
      if (/^<center>[\s\S]*<\/center>$/i.test(raw)) continue;
      if (gongmun.numbering === "gaejosik" && raw.startsWith("\u203B")) continue;
      text = plainRenderText(raw);
      firstW = contW = pageW;
    } else {
      continue;
    }
    if (!text) continue;
    const r = fitRatioForFewerLines(text, firstW, contW, gongmun.bodyHeight, GONGMUN_BODY_RATIO, minRatio);
    if (r === null) continue;
    ratioByBlock.set(i, r);
    if (!variants.includes(r)) variants.push(r);
  }
  return ratioByBlock.size > 0 ? { ratioByBlock, variants } : null;
}
function variantMapper(fit, blockIdx, base = CHAR_VARIANT_BASE) {
  const r = fit.ratioByBlock.get(blockIdx);
  if (r === void 0) return void 0;
  const vi = fit.variants.indexOf(r);
  return (id) => id >= 0 && id <= 3 ? base + vi * 4 + id : id;
}
var ORDINAL_SYLLABLES = new Set(Array.from({ length: 84 }, (_, i) => hangulOrdinal(i)));
function literalMarkerDepth(text) {
  const t = text.trimStart();
  let m;
  if ((m = /^([가-힣])\.\s+(.*)$/s.exec(t)) && ORDINAL_SYLLABLES.has(m[1])) return { depth: 1, content: m[2] };
  if (m = /^(\d{1,3})\\?\)\s+(.*)$/s.exec(t)) return { depth: 2, content: m[2] };
  if ((m = /^([가-힣])\)\s+(.*)$/s.exec(t)) && ORDINAL_SYLLABLES.has(m[1])) return { depth: 3, content: m[2] };
  if (m = /^\((\d{1,3})\)\s+(.*)$/s.exec(t)) return { depth: 4, content: m[2] };
  if ((m = /^\(([가-힣])\)\s+(.*)$/s.exec(t)) && ORDINAL_SYLLABLES.has(m[1])) return { depth: 5, content: m[2] };
  if (m = /^([①-⑳㉑-㉟㊱-㊿])\s+(.*)$/s.exec(t)) return { depth: 6, content: m[2] };
  if (m = /^([㉮-㉻])\s+(.*)$/s.exec(t)) return { depth: 7, content: m[2] };
  if (m = /^□\s+(.*)$/s.exec(t)) return { depth: 0, content: m[1] };
  if (m = /^[○ㅇ]\s+(.*)$/s.exec(t)) return { depth: 1, content: m[1] };
  if (m = /^ㆍ\s+(.*)$/s.exec(t)) return { depth: 3, content: m[1] };
  if (m = /^\\?-\s+(.*)$/s.exec(t)) return { depth: 2, content: m[1] };
  return null;
}
function reclassifyLiteralItems(blocks, depthOffset) {
  for (const b of blocks) {
    if (b.type !== "paragraph") continue;
    const raw = (b.text || "").trimStart();
    if (!raw || raw.startsWith("\u203B") || /^\*\s/.test(raw) || /^<(center|right)>/i.test(raw)) continue;
    const lit = literalMarkerDepth(raw);
    if (!lit || !lit.content.trim()) continue;
    b.type = "list_item";
    b.text = lit.content;
    b.indent = Math.max(lit.depth - depthOffset, 0);
    b.ordered = lit.depth !== 0;
  }
}
function precomputeGongmunList(blocks, gongmun) {
  const result = /* @__PURE__ */ new Map();
  const indentVariants = [];
  const variantIdx = /* @__PURE__ */ new Map();
  const variantOf = (marker, depth) => {
    if (!marker || gongmun.numbering !== "standard") return void 0;
    const h = levelMarkerHeight(gongmun, depth);
    const w = markerWidth(marker, h);
    const rep = -levelIndent(depth, gongmun.bodyHeight, gongmun.numbering, gongmun.sizes, gongmun.bullet2, usesAsteriskThird(gongmun.preset), h).indent;
    if (w === rep) return void 0;
    const key = `${depth}:${w}`;
    let vi = variantIdx.get(key);
    if (vi === void 0) {
      vi = indentVariants.length;
      indentVariants.push({ depth, widthHu: w });
      variantIdx.set(key, vi);
    }
    return vi;
  };
  const depthOffset = gongmun.numbering === "gaejosik" && blocks.some((b) => b.type === "heading" && b.level === 3) || gongmun.numbering === "standard" && gongmun.h2Marker === "number" && blocks.some((b) => b.type === "heading" && b.level === 2) ? 1 : 0;
  reclassifyLiteralItems(blocks, depthOffset);
  let i = 0;
  while (i < blocks.length) {
    if (blocks[i].type !== "list_item") {
      i++;
      continue;
    }
    const passThrough = (b) => b.type === "table" || b.type === "html_table" || b.type === "equation" || b.type === "code_block" && (b.lang || "").toLowerCase() === "chart" && parseChartFence(b.text || "") !== null;
    const run = [];
    while (i < blocks.length) {
      const b = blocks[i];
      if (b.type === "list_item") {
        run.push(i);
        i++;
        continue;
      }
      if (passThrough(b)) {
        let j = i + 1;
        while (j < blocks.length && passThrough(blocks[j])) j++;
        if (j < blocks.length && blocks[j].type === "list_item") {
          i = j;
          continue;
        }
      }
      break;
    }
    const depths = run.map((bi) => Math.min(Math.max((blocks[bi].indent || 0) + depthOffset, 0), GONGMUN_LIST_LEVELS - 1));
    const measured = usesReportFonts(gongmun.preset);
    const isRef = (bi) => measured && ((blocks[bi].text || "").trimStart().startsWith("\u203B") || blocks[bi].marker === "*");
    const activeK = run.map((_, k) => k).filter((k) => !isRef(run[k]));
    const activeDepths = activeK.map((k) => depths[k]);
    const suppress = gongmun.suppressSingle && gongmun.numbering === "standard" ? computeSuppression(activeDepths) : activeDepths.map(() => false);
    const numberer = new GongmunNumberer(gongmun.numbering, gongmun.bullet2, usesAsteriskThird(gongmun.preset));
    run.forEach((bi, k) => {
      if (isRef(run[k])) result.set(bi, { marker: "", depth: depths[k] });
    });
    activeK.forEach((k, j) => {
      const marker = numberer.next(activeDepths[j], suppress[j]);
      result.set(run[k], { marker, depth: depths[k], indentVariant: variantOf(marker, depths[k]) });
    });
  }
  return { items: result, indentVariants };
}

// src/hwpx/gongmun-typo.ts
var NBSP = "\xA0";
var OPENER_BEFORE = /[\s(\[{>「『〈《【〔‘“·/:,~—–-]/u;
function bindSpaces(s) {
  return s.replace(/(\d{4}|['’]\d{2})\. (\d{1,2})\. (\d{1,2})\.(?!\d)/g, `$1.${NBSP}$2.${NBSP}$3.`).replace(/(\d{4}|['’]\d{2})\. (\d{1,2})\.(?!\d)/g, `$1.${NBSP}$2.`).replace(/(?<![\d.])(\d{1,2})\. (\d{1,2})\.(?!\d)/g, `$1.${NBSP}$2.`).replace(/(\d{1,2}:\d{2}) ([~∼-]) (\d{1,2}:\d{2})/g, `$1${NBSP}$2${NBSP}$3`).replace(/(?<=\d\.\u00a0\d{1,2}\.) ([~∼～-]) (?=(?:\d{4}\.\u00a0)?\d{1,2}\.(?!\d))/g, `${NBSP}$1${NBSP}`).replace(/(\d(?:조|억|만|천)?) 원/g, `$1${NBSP}\uC6D0`).replace(/(?<=[가-힣A-Za-z0-9)）*.]) 등(?=(?:으로서|으로써|으로|에서|에게|까지|부터|이며|이고|이다|이나|이라|과|와|을|를|은|는|이|가|의|에|도|만)?[,，.)）」』’”]*(?:\s|$))/g, `${NBSP}\uB4F1`).replace(/(?<=[가-힣A-Za-z]) (?=\d+(?:\.\d+)?[,，](?:\s|$))/g, NBSP).replace(/(?<=\d[,，][ \u00a0]+[가-힣A-Za-z]+) (?=\d+(?:\.\d+)?[^\s,，\d]*(?:\s|$))/g, NBSP);
}
function neighbor(s, i, dir) {
  for (let k = i + dir; k >= 0 && k < s.length; k += dir) if (!/[*_~]/.test(s[k])) return s[k];
  return "";
}
function curlQuotes(s, before = "") {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== "'" && c !== '"') {
      out += c;
      continue;
    }
    const prev = neighbor(s, i, -1) || before;
    const opening = prev === "" || OPENER_BEFORE.test(prev);
    if (c === "'") {
      if (opening && /^\d{2}(?![\d'])/.test(s.slice(i + 1))) {
        out += "\u2019";
        continue;
      }
      out += opening ? "\u2018" : "\u2019";
    } else {
      out += opening ? "\u201C" : "\u201D";
    }
  }
  return out;
}
function polishGongmunText(text) {
  if (!text) return text;
  let out = "";
  for (const [i, seg] of text.split(/(`[^`]*`|\]\([^)]*\))/).entries()) {
    out += i % 2 === 1 ? seg : curlQuotes(bindSpaces(seg), out.replace(/[*_~]+$/, "").slice(-1));
  }
  return out;
}
function polishGongmunBlock(b) {
  if (b.type === "table") return b.rows ? { ...b, rows: b.rows.map((r) => r.map(polishGongmunText)) } : b;
  if (b.type === "paragraph" || b.type === "heading" || b.type === "list_item" || b.type === "blockquote") return b.text ? { ...b, text: polishGongmunText(b.text) } : b;
  return b;
}

// src/hwpx/gen-gaejosik.ts
function chapterRoman(n) {
  if (n >= 1 && n <= 12) return String.fromCodePoint(8543 + n);
  const t = [[10, "\u2169"], [9, "\u2168"], [5, "\u2164"], [4, "\u2163"], [1, "\u2160"]];
  let s = "";
  for (const [v, r] of t) while (n >= v) {
    s += r;
    n -= v;
  }
  return s;
}
function emptyPara(paraPrId = PARA_NORMAL, pageBreak = false, charPrId = CHAR_NORMAL) {
  const brk = pageBreak ? ` pageBreak="1"` : "";
  return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"${brk}><hp:run charPrIDRef="${charPrId}"><hp:t></hp:t></hp:run></hp:p>`;
}
var gjTableId = GJ_TABLE_ID_BASE;
function resetGjTableIds() {
  gjTableId = GJ_TABLE_ID_BASE;
}
function cell(opts) {
  const paras = opts.paras ?? emptyPara();
  return `<hp:tc name="${opts.name ?? ""}" header="0" hasMargin="0" protect="0" editable="1" dirty="0" borderFillIDRef="${opts.bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${opts.vertAlign ?? "CENTER"}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${paras}</hp:subList><hp:cellAddr colAddr="${opts.col}" rowAddr="${opts.row ?? 0}"/><hp:cellSpan colSpan="${opts.colSpan ?? 1}" rowSpan="1"/><hp:cellSz width="${opts.w}" height="${opts.h}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
}
function table(rows, w, h, cols, tblBf = 1, bodyWidth = GAEJOSIK_BASE_WIDTH, marginW = w) {
  const outLR = marginW + 566 > bodyWidth ? 0 : 283;
  return `<hp:tbl id="${++gjTableId}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="0" rowCnt="${rows.length}" colCnt="${cols}" cellSpacing="0" borderFillIDRef="${tblBf}" noAdjust="1"><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="${outLR}" right="${outLR}" top="283" bottom="283"/><hp:inMargin left="141" right="141" top="141" bottom="141"/>` + rows.map((r) => `<hp:tr>${r}</hp:tr>`).join("") + `</hp:tbl>`;
}
function buildGaejosikCover(title, gongmun, bodyWidth = GAEJOSIK_BASE_WIDTH) {
  const g = coverGeom(gongmun.bodyHeight, gongmun.sizes, bodyWidth);
  const sz = gaejosikSizes(gongmun.bodyHeight, gongmun.sizes);
  const innerW = g.totalW - 282;
  const titleCharPr = simulateWrap(title, innerW, innerW, sz.coverTitle, 100, "keep").lines > 2 ? GJ_CHAR_COVER_SUB : GJ_CHAR_COVER_TITLE;
  const titlePara = `<hp:p paraPrIDRef="${GJ_PARA_COVER}" styleIDRef="0"><hp:run charPrIDRef="${titleCharPr}"><hp:t>${escapeTextXml(title)}</hp:t></hp:run></hp:p>`;
  const barEmpty = emptyPara(GJ_PARA_BAR, false, GJ_CHAR_BAR);
  const topRow = cell({ bf: GJ_BF_BAR_DARK, col: 0, colSpan: 2, row: 0, w: g.topDarkW, h: g.barH, paras: barEmpty }) + cell({ bf: GJ_BF_BAR_LIGHT, col: 2, row: 0, w: g.topLightW, h: g.barH, paras: barEmpty });
  const titleRow = cell({ bf: 1, col: 0, colSpan: 3, row: 1, w: g.totalW, h: g.titleH, paras: titlePara, name: "__kordoc_h1" });
  const botRow = cell({ bf: GJ_BF_BAR_DARK, col: 0, row: 2, w: g.botDarkW, h: g.botBarH, paras: barEmpty }) + cell({ bf: GJ_BF_BAR_LIGHT, col: 1, colSpan: 2, row: 2, w: g.botLightW, h: g.botBarH, paras: barEmpty });
  const tbl2 = table([topRow, titleRow, botRow], g.totalW, g.barH + g.titleH + g.botBarH, 3, 1, bodyWidth);
  const host2 = `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${tbl2}</hp:run></hp:p>`;
  const date = gongmun.cover?.date ?? formatGaejosikDate(/* @__PURE__ */ new Date());
  const org = gongmun.cover?.org ?? "";
  const sub = (t) => `<hp:p paraPrIDRef="${GJ_PARA_COVER}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_COVER_SUB}"><hp:t>${escapeTextXml(t)}</hp:t></hp:run></hp:p>`;
  const subEmpty = emptyPara(GJ_PARA_COVER, false, GJ_CHAR_COVER_SUB);
  return [
    ...Array(5).fill(emptyPara()),
    host2,
    ...Array(5).fill(emptyPara()),
    sub(date),
    ...org ? [...Array(4).fill(subEmpty), sub(org)] : []
  ];
}
function buildTocBanner(gongmun, bodyWidth = GAEJOSIK_BASE_WIDTH) {
  const g = tocBannerGeom(gongmun.bodyHeight, gongmun.sizes);
  const bfs = [GJ_BF_BAR_DARK, 1, GJ_BF_TOC_STRIPE, 1, GJ_BF_TOC_STRIPE, 1, GJ_BF_BAR_DARK];
  const filler = emptyPara(GJ_PARA_BAR, false, GJ_CHAR_BAR);
  const label = `<hp:p paraPrIDRef="${GONGMUN_CENTER}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_TOC_LABEL}"><hp:t>\uBAA9  \uCC28</hp:t></hp:run></hp:p>`;
  const row = g.colWs.map(
    (w, c) => cell({ bf: bfs[c], col: c, w, h: g.h, paras: c === 3 ? label : filler, name: c === 3 ? "__kordoc_toc" : void 0 })
  ).join("");
  const banner = table([row], g.colWs.reduce((a, b) => a + b, 0), g.h, 7, 2, bodyWidth);
  return `<hp:p paraPrIDRef="${GJ_PARA_BAR}" styleIDRef="0" pageBreak="1"><hp:run charPrIDRef="${CHAR_NORMAL}">${banner}</hp:run></hp:p>`;
}
function buildGaejosikToc(chapters, gongmun, bodyWidth = GAEJOSIK_BASE_WIDTH) {
  const boxW = Math.round(TOC_GEOM.boxW * bodyWidth / GAEJOSIK_BASE_WIDTH);
  const label = buildTocBanner(gongmun, bodyWidth);
  const items = chapters.map(
    (title, i) => `<hp:p paraPrIDRef="${GJ_PARA_TOC_ITEM}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_TOC_ROMAN}"><hp:t>${chapterRoman(i + 1)}</hp:t></hp:run><hp:run charPrIDRef="${GJ_CHAR_TOC_ITEM}"><hp:t>. ${escapeTextXml(title)}</hp:t></hp:run></hp:p>`
  ).join("");
  const box = table(
    [cell({ bf: GJ_BF_TOC_BOX, col: 0, w: boxW, h: TOC_GEOM.boxH, paras: items, name: "__kordoc_toc" })],
    boxW,
    TOC_GEOM.boxH,
    1,
    1,
    bodyWidth
  );
  const host2 = `<hp:p paraPrIDRef="${GJ_PARA_BAR}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${box}</hp:run></hp:p>`;
  return [label, emptyPara(GJ_PARA_BAR, false, GJ_CHAR_BAR), host2];
}
function buildGaejosikBodyTitle(title, gongmun, bodyWidth = GAEJOSIK_BASE_WIDTH, repeat = true) {
  const g = coverGeom(gongmun.bodyHeight, gongmun.sizes, bodyWidth);
  const bt = bodyTitleGeom(gongmun.bodyHeight, gongmun.sizes);
  const barEmpty = emptyPara(GJ_PARA_BAR, false, GJ_CHAR_BAR);
  const titlePara = `<hp:p paraPrIDRef="${GONGMUN_CENTER}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_BODY_TITLE}"><hp:t>${escapeTextXml(title)}</hp:t></hp:run></hp:p>`;
  const topRow = cell({ bf: GJ_BF_BAR_DARK, col: 0, colSpan: 2, row: 0, w: g.topDarkW, h: bt.barH, paras: barEmpty }) + cell({ bf: GJ_BF_BAR_LIGHT, col: 2, row: 0, w: g.topLightW, h: bt.barH, paras: barEmpty });
  const titleRow = cell({ bf: 1, col: 0, colSpan: 3, row: 1, w: g.totalW, h: bt.titleH, paras: titlePara, name: repeat ? "__kordoc_skip" : "__kordoc_h1" });
  const botRow = cell({ bf: GJ_BF_BAR_DARK, col: 0, row: 2, w: g.botDarkW, h: bt.barH, paras: barEmpty }) + cell({ bf: GJ_BF_BAR_LIGHT, col: 1, colSpan: 2, row: 2, w: g.botLightW, h: bt.barH, paras: barEmpty });
  const box = table([topRow, titleRow, botRow], g.totalW, bt.barH * 2 + bt.titleH, 3, 1, bodyWidth);
  return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${box}</hp:run></hp:p>`;
}
var GJ_SUMMARY_FONT = "\uD55C\uCEF4\uB3CB\uC6C0";
var SUMMARY_PAD2 = 1e3;
var SUMMARY_CELL_MARGIN = 141;
var stripInline = (s) => s.replace(/(?<!!)\[([^\]\n]*)\]\([^)\s]*\)/g, "$1").replace(/\*\*|~~|`/g, "");
var COVER_DATE = /^\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?$/;
function coverMetaBlocks(blocks, h1, g) {
  const out = {};
  if (h1 < 0 || !g.cover || g.cover.date !== null) return out;
  const d = blocks[h1 + 1];
  const dateText = d?.type === "list_item" && d.ordered && !d.indent ? `${d.marker} ${d.text}` : d?.type === "paragraph" ? d.text : "";
  if (!COVER_DATE.test((dateText ?? "").trim())) return out;
  out.date = h1 + 1;
  out.dateText = dateText.trim();
  const o = blocks[h1 + 2], after = blocks[h1 + 3];
  const t = (o?.text ?? "").trim();
  if (!g.cover.org && o?.type === "paragraph" && t && !t.includes("\n") && [...t].length <= 40 && !/[.!?]$/.test(t) && (after?.type === "blockquote" || after?.type === "heading")) out.org = h1 + 2;
  return out;
}
function gaejosikTitleH1(blocks, g) {
  const h1 = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
  if (g.cover || h1 < 0) return h1;
  if (!g.bodyTitleBox || blocks.findIndex((b) => b.type === "heading") !== h1) return -1;
  const later = blocks.slice(h1 + 1).filter((b) => b.type === "heading");
  return later.some((b) => (b.level ?? 1) === 2) && !later.some((b) => (b.level ?? 1) === 1) ? h1 : -1;
}
function planGaejosikSummary(blocks, g, bodyWidth) {
  if (g.preset !== "gaejosik") return null;
  let text = g.summary ? polishGongmunText(g.summary) : "";
  let quoteIdx = -1;
  const h1 = gaejosikTitleH1(blocks, g);
  if (!text && h1 >= 0) {
    const meta = coverMetaBlocks(blocks, h1, g);
    const at = h1 + 1 + (meta.date !== void 0 ? 1 : 0) + (meta.org !== void 0 ? 1 : 0);
    const next = h1 >= 0 ? blocks[at] : void 0;
    if (next?.type === "blockquote" && next.text?.trim()) {
      text = next.text;
      quoteIdx = at;
    }
  }
  const paras = text.split("\n").map((l) => l.trim().replace(/^[□■○ㅇ◦●\-–ㆍ·•]\s*/u, "")).filter(Boolean);
  if (!paras.length) return null;
  const width = bodyWidth - 566;
  const avail = width - 2 * SUMMARY_CELL_MARGIN - 2 * SUMMARY_PAD2;
  const height = g.bodyHeight;
  const pt = height / 100;
  const f = paras.length === 1 ? fitParagraph(stripInline(paras[0]), GJ_SUMMARY_FONT, pt, avail, avail) : null;
  const ratio = f?.ratio ?? 100, spacing = f?.spacing ?? 0;
  const faceClass = faceClassForGen(GJ_SUMMARY_FONT);
  const lines = paras.reduce((n, p) => n + simulateWrap(stripInline(p), avail * 0.995, avail * 0.995, height, ratio, "keep", { faceClass, spacingPct: spacing }).lines, 0);
  return { paras, quoteIdx, height, ratio, spacing, lines, width, warnings: summaryWarnings(paras.join("\n"), lines) };
}
function buildGaejosikSummary(plan, charPrId, bfReg, bodyWidth) {
  const bf = bfReg.get({ t: "thick", b: "thick", l: "thick", r: "thick", fill: "#DFE6F7" });
  const pad = SUMMARY_CELL_MARGIN + SUMMARY_PAD2;
  const paras = plan.paras.map((p) => `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0">${generateRuns(p, charPrId, () => charPrId)}</hp:p>`).join("");
  const h = plan.lines * Math.round(plan.height * 1.6) + 280 + 600;
  const tcXml = `<hp:tc name="__kordoc_summary" header="0" hasMargin="1" protect="0" editable="1" dirty="0" borderFillIDRef="${bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${paras}</hp:subList><hp:cellAddr colAddr="0" rowAddr="0"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${plan.width}" height="${h}"/><hp:cellMargin left="${pad}" right="${pad}" top="${SUMMARY_CELL_MARGIN}" bottom="${SUMMARY_CELL_MARGIN}"/></hp:tc>`;
  return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table([tcXml], plan.width, h, 1, 1, bodyWidth)}</hp:run></hp:p>`;
}
var GJ_SECTION_RE = /^(\d{1,2})[.)]\s+(\S.*)$/;
var GJ_CAPTION_RE = /^[<＜]\s*[^<>＜＞]{1,60}?\s*[>＞]$/;
var GJ_UNIT_RE = /^\(\s*단위\s*[:：]/;
var GJ_SOURCE_RE = /^(?:※\s*)?(?:자료|출처)\s*[:：]/;
function gaejosikNeedsExtraChars(blocks) {
  return blocks.some((b) => b.type === "heading" && b.level === 3 && GJ_SECTION_RE.test((b.text || "").trim()) || b.type === "paragraph" && (GJ_CAPTION_RE.test((b.text || "").trim()) || GJ_UNIT_RE.test((b.text || "").trim())));
}
function buildGaejosikSection(num, title, bodyWidth, bfReg, numChar, titleChar) {
  const w = bodyWidth - 566, numW = 2835, gapW = 567, titleW = w - numW - gapW, h = 2551;
  const none = bfReg.get({ t: "none", b: "none", l: "none", r: "none" });
  const fill = bfReg.get({ t: "none", b: "none", l: "none", r: "none", fill: "#193AAA" });
  const under = bfReg.get({ t: "none", b: ["0.5 mm", "#000000"], l: "none", r: "none" });
  const numPara = `<hp:p paraPrIDRef="${GONGMUN_CENTER}" styleIDRef="0"><hp:run charPrIDRef="${numChar}"><hp:t>${escapeTextXml(num)}</hp:t></hp:run></hp:p>`;
  const titlePara = `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${titleChar}"><hp:t> ${escapeTextXml(title)}</hp:t></hp:run></hp:p>`;
  const row = cell({ bf: fill, col: 0, w: numW, h, paras: numPara }) + cell({ bf: none, col: 1, w: gapW, h }) + cell({ bf: under, col: 2, w: titleW, h, paras: titlePara, name: "__kordoc_h3n" });
  return `<hp:p paraPrIDRef="${GJ_PARA_CHAPTER}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table([row], w, h, 3, 1, bodyWidth)}</hp:run></hp:p>`;
}
var CHAPTER_FIT_PAD = 282 + 300;
function buildGaejosikChapter(n, title, gongmun, bodyWidth = GAEJOSIK_BASE_WIDTH, srcLevel = 2) {
  const g = gongmun ? chapterGeom(gongmun.bodyHeight, gongmun.sizes, bodyWidth) : chapterGeom(1500, {}, bodyWidth);
  const titleW = gongmun?.chapterFit ? Math.min(g.titleW, Math.ceil(measureTextWidth(
    ` ${title} `,
    gaejosikSizes(gongmun.bodyHeight, gongmun.sizes).chapter,
    100,
    { faceClass: faceClassForGen(gongmun.fonts.heading ?? "HY\uD5E4\uB4DC\uB77C\uC778M") }
  )) + CHAPTER_FIT_PAD) : g.titleW;
  const numPara = `<hp:p paraPrIDRef="${GONGMUN_CENTER}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_CHAPTER_NUM}"><hp:t>${chapterRoman(n)}</hp:t></hp:run></hp:p>`;
  const titlePara = `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${GJ_CHAR_CHAPTER_TITLE}"><hp:t> ${escapeTextXml(title)}</hp:t></hp:run></hp:p>`;
  const row = cell({ bf: GJ_BF_CHAPTER_NUM, col: 0, w: g.numW, h: g.rowH, paras: numPara }) + cell({ bf: GJ_BF_CHAPTER_GAP, col: 1, w: g.gapW, h: g.rowH }) + cell({ bf: GJ_BF_CHAPTER_TITLE, col: 2, w: titleW, h: g.rowH, paras: titlePara, name: `__kordoc_h${Math.min(Math.max(srcLevel, 1), 6)}` });
  const tbl2 = table([row], g.numW + g.gapW + titleW, g.rowH, 3, 1, bodyWidth, g.numW + g.gapW + g.titleW);
  return `<hp:p paraPrIDRef="${GJ_PARA_CHAPTER}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${tbl2}</hp:run></hp:p>`;
}

// src/roundtrip/markdown-units.ts
function splitMarkdownUnits(md) {
  const lines = md.split("\n");
  const units = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.trim().startsWith("<table>")) {
      const collected2 = [];
      let depth = 0;
      while (i < lines.length) {
        const l = lines[i];
        collected2.push(l);
        depth += (l.match(/<table>/g) || []).length;
        depth -= (l.match(/<\/table>/g) || []).length;
        i++;
        if (depth <= 0) break;
      }
      units.push({ kind: "html-table", raw: collected2.join("\n"), lines: collected2 });
      continue;
    }
    if (line.trimStart().startsWith("|")) {
      const collected2 = [];
      while (i < lines.length && lines[i].trimStart().startsWith("|")) {
        collected2.push(lines[i]);
        i++;
      }
      units.push({ kind: "gfm-table", raw: collected2.join("\n"), lines: collected2 });
      continue;
    }
    if (/^-{3,}\s*$/.test(line.trim())) {
      units.push({ kind: "separator", raw: line.trim(), lines: [line.trim()] });
      i++;
      continue;
    }
    if (/^!\[image\]\([^)]*\)\s*$/.test(line.trim())) {
      units.push({ kind: "image", raw: line.trim(), lines: [line.trim()] });
      i++;
      continue;
    }
    const collected = [];
    while (i < lines.length && lines[i].trim() && !lines[i].trimStart().startsWith("|") && !lines[i].trim().startsWith("<table>")) {
      collected.push(lines[i].trim());
      i++;
    }
    units.push({ kind: "text", raw: collected.join("\n"), lines: collected });
  }
  return units;
}
function alignUnits(a, b) {
  const m = a.length, n = b.length;
  if (m * n > 4e6) {
    const result2 = [];
    let pre = 0;
    while (pre < m && pre < n && a[pre] === b[pre]) {
      result2.push([pre, pre]);
      pre++;
    }
    let suf = 0;
    while (suf < m - pre && suf < n - pre && a[m - 1 - suf] === b[n - 1 - suf]) suf++;
    const aMid = m - pre - suf, bMid = n - pre - suf;
    if (aMid === bMid) {
      for (let i2 = 0; i2 < aMid; i2++) result2.push([pre + i2, pre + i2]);
    } else {
      for (let i2 = 0; i2 < aMid; i2++) result2.push([pre + i2, null]);
      for (let j2 = 0; j2 < bMid; j2++) result2.push([null, pre + j2]);
    }
    for (let s = suf - 1; s >= 0; s--) result2.push([m - 1 - s, n - 1 - s]);
    return result2;
  }
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i2 = 1; i2 <= m; i2++) {
    for (let j2 = 1; j2 <= n; j2++) {
      dp[i2][j2] = a[i2 - 1] === b[j2 - 1] ? dp[i2 - 1][j2 - 1] + 1 : Math.max(dp[i2 - 1][j2], dp[i2][j2 - 1]);
    }
  }
  const matches = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1] + 1) {
      matches.push([i - 1, j - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) i--;
    else if (dp[i - 1][j] < dp[i][j - 1]) j--;
    else if (i - j >= m - n) i--;
    else j--;
  }
  matches.reverse();
  const result = [];
  let ai = 0, bi = 0;
  const flushGap = (aEnd, bEnd) => {
    if (aEnd - ai === bEnd - bi) {
      while (ai < aEnd) result.push([ai++, bi++]);
      return;
    }
    while (ai < aEnd && bi < bEnd) {
      const sim = normalizedSimilarity(a[ai], b[bi]);
      if (sim >= 0.4) {
        if (aEnd - ai > bEnd - bi && bestSimInRange(a, ai + 1, ai + (aEnd - ai) - (bEnd - bi), b[bi]) > sim) {
          result.push([ai++, null]);
        } else if (bEnd - bi > aEnd - ai && bestSimInRange(b, bi + 1, bi + (bEnd - bi) - (aEnd - ai), a[ai]) > sim) {
          result.push([null, bi++]);
        } else {
          result.push([ai++, bi++]);
        }
      } else if (aEnd - ai >= bEnd - bi) result.push([ai++, null]);
      else result.push([null, bi++]);
    }
    while (ai < aEnd) result.push([ai++, null]);
    while (bi < bEnd) result.push([null, bi++]);
  };
  for (const [pi, pj] of matches) {
    flushGap(pi, pj);
    result.push([ai++, bi++]);
  }
  flushGap(m, n);
  return result;
}
function bestSimInRange(arr, from, to, target) {
  let best = 0;
  for (let k = from; k <= to && k < arr.length; k++) {
    const s = normalizedSimilarity(arr[k], target);
    if (s > best) best = s;
  }
  return best;
}
function noScriptTags(text) {
  return text.replace(/(?<!\\)<\/?su[bp]>/g, "");
}
function normForMatch(text) {
  return sanitizeText(unescapeItemHead(text).replace(/\\\$/g, "$").replace(/\\(?=<\/?(?:u|sup|sub)>)/g, "")).replace(/\s+/g, " ").trim();
}
function unescapeGfm(text) {
  return unescapeItemHead(text).replace(AUTOLINK, "$1").replace(/\\([~*_`|#<$\\>=-])/g, "$1");
}
function unescapeItemHead(text) {
  return text.replace(/^([ \t]*)\\([-+*])(?=\s|$)/gm, "$1$2").replace(/^([ \t]*)(\d{1,9})\\([.)])(?=\s|$)/gm, "$1$2$3");
}
var AUTOLINK = /(?<!\\)<(https?:\/\/[^\s<>]*)>/gi;
function summarize(text) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 80 ? t.slice(0, 77) + "..." : t;
}
function replicateGfmTable(table2) {
  const { cells, rows: numRows, cols: numCols } = table2;
  if (numRows === 0 || numCols === 0) return null;
  if (numRows === 1 && numCols === 1) return null;
  if (numCols === 1) return null;
  const display = Array.from({ length: numRows }, (_, r) => Array.from({ length: numCols }, (_2, c) => ({ text: "", gridR: r, gridC: c })));
  const skip = /* @__PURE__ */ new Set();
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      if (skip.has(`${r},${c}`)) continue;
      const cell2 = cells[r]?.[c];
      if (!cell2) continue;
      display[r][c] = {
        text: gfmCellMarkdown(cellToMarkdown(cell2, "<br>")),
        gridR: r,
        gridC: c
      };
      for (let dr = 0; dr < cell2.rowSpan; dr++) {
        for (let dc = 0; dc < cell2.colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (r + dr < numRows && c + dc < numCols) skip.add(`${r + dr},${c + dc}`);
        }
      }
      c += cell2.colSpan - 1;
    }
  }
  const uniqueRows = [];
  for (let r = 0; r < display.length; r++) {
    const row = display[r];
    if (row.every((cell2) => cell2.text === "") && row.some((_, c) => skip.has(`${r},${c}`))) continue;
    uniqueRows.push(row);
  }
  return uniqueRows.length > 0 ? uniqueRows : null;
}
function isInlineColumnTable(table2) {
  return table2.cols === 1 && table2.cells.some((row) => !!row[0] && hasInlineCellBlocks(row[0]));
}
function replicateColumnTable(table2) {
  const inline = isInlineColumnTable(table2);
  const out = [];
  for (let r = 0; r < table2.rows; r++) {
    const cell2 = table2.cells[r]?.[0];
    if (!cell2) continue;
    const md = inline ? cellToMarkdown(cell2, "\n") : escapeGfm(sanitizeText(cell2.text));
    for (const line of md.split("\n").map((l) => l.trim()).filter(Boolean)) out.push({ line, gridR: r });
  }
  return out;
}
function parseGfmTable(lines) {
  const rows = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const cells = trimmed.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    if (cells.length === 0) continue;
    if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    rows.push(cells);
  }
  return rows;
}
function unescapeGfmCell(text) {
  return text.replace(/(?<!\\)<br\s*\/?>/gi, "\n").replace(AUTOLINK, "$1").replace(/\\\|/g, "|").replace(/\\([~*_`#<$\\>=-])/g, "$1");
}
function replicateCellInnerHtml(cell2) {
  if (cell2.blocks?.length) {
    return cell2.blocks.map((b) => {
      if (b.type === "table" && b.table) {
        const cap = b.table.caption ? sanitizeText(b.table.caption) : "";
        return (cap ? escapeHtmlCellText(cap) + "<br>" : "") + replicateTableToHtml(b.table);
      }
      if (b.type === "image" && b.text) return `<img src="${escapeHtml(b.text, true)}" alt="image">`;
      const note = noteTableHtml(b);
      const t = (sanitizeText(visibleText(b)) + (note ? "" : noteSuffix(b))).trim();
      return ((t ? escapeHtmlCellText(t).replace(/\n/g, "<br>") : "") + note).trim();
    }).filter(Boolean).join("<br>");
  }
  return escapeHtmlCellText(sanitizeText(cell2.text)).replace(/\n/g, "<br>");
}
function replicateTableToHtml(table2) {
  const rows = replicateHtmlTable(table2);
  const lines = ["<table>"];
  for (let r = 0; r < rows.length; r++) {
    const tag = rows[r].tag;
    const rowHtml = rows[r].cells.map((cell2) => {
      const attrs = [];
      if (cell2.colSpan > 1) attrs.push(`colspan="${cell2.colSpan}"`);
      if (cell2.rowSpan > 1) attrs.push(`rowspan="${cell2.rowSpan}"`);
      const attrStr = attrs.length ? " " + attrs.join(" ") : "";
      return `<${tag}${attrStr}>${cell2.inner}</${tag}>`;
    });
    lines.push(`<tr>${rowHtml.join("")}</tr>`);
  }
  lines.push("</table>");
  return lines.join("\n");
}
function replicateHtmlTable(table2) {
  const { cells, rows: numRows, cols: numCols } = table2;
  const skip = /* @__PURE__ */ new Set();
  const result = [];
  for (let r = 0; r < numRows; r++) {
    const tag = r === 0 ? "th" : "td";
    const rowCells = [];
    for (let c = 0; c < numCols; c++) {
      if (skip.has(`${r},${c}`)) continue;
      const cell2 = cells[r]?.[c];
      if (!cell2) continue;
      for (let dr = 0; dr < cell2.rowSpan; dr++) {
        for (let dc = 0; dc < cell2.colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (r + dr < numRows && c + dc < numCols) skip.add(`${r + dr},${c + dc}`);
        }
      }
      rowCells.push({
        inner: replicateCellInnerHtml(cell2),
        colSpan: cell2.colSpan,
        rowSpan: cell2.rowSpan,
        gridR: r,
        gridC: c
      });
    }
    result.push({ tag, cells: rowCells });
  }
  return result;
}
function parseHtmlTable(raw) {
  const re = /<(\/?)(table|tr|td|th)((?:"[^"]*"|'[^']*'|[^>"'])*?)>/gi;
  let depth = 0;
  let currentRow = null;
  let cellStart = -1;
  let cellInfo = null;
  const rows = [];
  let m;
  while ((m = re.exec(raw)) !== null) {
    const isClose = m[1] === "/";
    const tag = m[2].toLowerCase();
    const attrs = m[3] || "";
    if (tag === "table") {
      depth += isClose ? -1 : 1;
      if (depth < 0) return null;
      continue;
    }
    if (depth !== 1) continue;
    if (tag === "tr") {
      if (!isClose) currentRow = [];
      else if (currentRow) {
        rows.push({ tag: rows.length === 0 ? "th" : "td", cells: currentRow });
        currentRow = null;
      }
    } else {
      if (!isClose) {
        const cs = parseInt(attrs.match(/colspan\s*=\s*["']?(\d+)/i)?.[1] || "1", 10);
        const rs = parseInt(attrs.match(/rowspan\s*=\s*["']?(\d+)/i)?.[1] || "1", 10);
        cellStart = m.index + m[0].length;
        cellInfo = { colSpan: clampSpan(isNaN(cs) ? 1 : cs, MAX_COLS), rowSpan: clampSpan(isNaN(rs) ? 1 : rs, MAX_ROWS) };
      } else if (cellStart >= 0 && cellInfo && currentRow) {
        currentRow.push({ inner: raw.slice(cellStart, m.index), colSpan: cellInfo.colSpan, rowSpan: cellInfo.rowSpan });
        cellStart = -1;
        cellInfo = null;
      }
    }
  }
  if (depth !== 0) return null;
  return rows;
}
var AUTONUM_PREFIX_RE = /^(?:[0-9０-９a-zA-Z가-힣]{1,6}[.)\]:]|[([][0-9０-９a-zA-Z가-힣]{1,6}[)\]][.:]?|[ⅰ-ⅹⅠ-Ⅹ①-⑮][.)\]:]?)$/u;
function stripHeadMarker(blockText, edited) {
  const raw = blockText.split(" ", 1)[0];
  const shown = sanitizeText(raw);
  if (!shown) return { text: edited };
  const toks = edited.split(" ");
  if (toks[0] === shown || toks[0] === raw) return { text: toks.slice(1).join(" ") };
  const k = toks.findIndex((t) => t === shown || t === raw);
  if (k > 0) return { text: [...toks.slice(0, k), ...toks.slice(k + 1)].join(" "), note: "\uBB38\uB2E8 \uBA38\uB9AC \uAE30\uD638(\uAE00\uBA38\uB9AC\uD45C\xB7\uC790\uB3D9 \uBC88\uD638) \uC55E\uC5D0 \uB123\uC740 \uAE00\uC740 \uAE30\uD638 \uB4A4\uC5D0 \uB123\uC74C \u2014 \uAE30\uD638\uB294 \uBB38\uB2E8 \uBAA8\uC591" };
  if (AUTONUM_PREFIX_RE.test(toks[0])) return { text: toks.slice(1).join(" "), note: "\uC790\uB3D9 \uBC88\uD638\uB294 \uBB38\uB2E8 \uBAA8\uC591\uC774\uB77C \uBC14\uAFBC \uBC88\uD638\uB294 \uBC18\uC601\uD558\uC9C0 \uC54A\uC74C \u2014 \uAE00\uB9CC \uC801\uC6A9" };
  return { text: edited, note: "\uBB38\uB2E8 \uBA38\uB9AC \uAE30\uD638(\uAE00\uBA38\uB9AC\uD45C\xB7\uC790\uB3D9 \uBC88\uD638)\uB294 \uBB38\uB2E8 \uBAA8\uC591\uC774\uB77C \uC9C0\uC6B0\uC9C0 \uC54A\uC74C \u2014 \uAE00\uB9CC \uC801\uC6A9" };
}
function stripShownHeadMarker(blockText, plain3) {
  const shown = sanitizeText(blockText.split(" ", 1)[0]);
  return shown && plain3.startsWith(shown + " ") ? plain3.slice(shown.length + 1) : plain3;
}
function htmlCellInnerToLines(inner) {
  let hadNonText = false;
  let work = inner;
  const imgSrcs = [];
  if (/<table[\s>]/i.test(work)) {
    hadNonText = true;
    work = removeNestedTables(work);
  }
  if (/<img\s/i.test(work)) {
    hadNonText = true;
    work = work.replace(/<img\s(?:"[^"]*"|'[^']*'|[^>"'])*?>/gi, (tag) => {
      const m = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      const src = m?.[1] ?? m?.[2];
      if (src) imgSrcs.push(unescapeHtml(src));
      return "";
    });
  }
  work = work.replace(/<a href="([^"]*)">([\s\S]*?)<\/a>/g, (_, h, t) => {
    const text = unescapeHtml(t);
    return gfmUrlEnd(text) === text.length && sanitizeHref(gfmUrlHref(text)) === unescapeHtml(h) ? t : `[${t}](${h})`;
  });
  const lines = work.split(/<br\s*\/?>/gi).map((s) => unescapeHtml(s).trim()).filter((s) => s.length > 0);
  return { lines, hadNonText, imgSrcs };
}
function splitCellByTopLevelTables(html) {
  const tables = extractTopLevelTables(html);
  const texts = [];
  let rest = html;
  for (const t of tables) {
    const i = rest.indexOf(t);
    texts.push(rest.slice(0, i));
    rest = rest.slice(i + t.length);
  }
  texts.push(rest);
  return { texts, tables };
}
function extractTopLevelTables(html) {
  const result = [];
  let depth = 0;
  let start = -1;
  const re = /<(\/?)table(?:[\s>]|>)/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] !== "/") {
      if (depth === 0) start = m.index;
      depth++;
    } else {
      depth--;
      if (depth === 0 && start >= 0) {
        result.push(html.slice(start, m.index + m[0].length));
        start = -1;
      }
      if (depth < 0) depth = 0;
    }
  }
  return result;
}
function removeNestedTables(html) {
  let result = "";
  let depth = 0;
  const re = /<(\/?)table(?:[\s>]|>)/gi;
  let last = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] !== "/") {
      if (depth === 0) result += html.slice(last, m.index);
      depth++;
    } else {
      depth--;
      if (depth === 0) last = m.index + m[0].length;
      if (depth < 0) depth = 0;
    }
  }
  if (depth === 0) result += html.slice(last);
  return result;
}
var LAYOUT_MODE_MISMATCH = '\uD3B8\uC9D1 \uB9C8\uD06C\uB2E4\uC6B4\uC774 \uAE30\uBCF8(\uBCF4\uC774\uB294 \uB300\uB85C) \uCD9C\uB825\uC5D0\uC11C \uB098\uC654\uC2B5\uB2C8\uB2E4. \uC774 \uBB38\uC11C\uC5D0\uB294 \uD14C\uB450\uB9AC\uAC00 \uC548 \uBCF4\uC774\uB294 \uD2C0 \uD45C\uAC00 \uC788\uC5B4 \uADF8 \uCD9C\uB825\uC73C\uB85C\uB294 \uC6D0\uBCF8 \uC704\uCE58\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 `kordoc <\uC6D0\uBCF8> --keep-layout-tables`(API: parse(\uC6D0\uBCF8, { layoutTables: "keep" }))\uB85C \uBF51\uC740 \uB9C8\uD06C\uB2E4\uC6B4\uC744 \uACE0\uCCD0 \uB2E4\uC2DC \uD328\uCE58\uD558\uC138\uC694';
function editedFromWideCols(trimmedMarkdown, wideMarkdown, editedMarkdown) {
  if (trimmedMarkdown === wideMarkdown) return false;
  const skeleton = (raw) => {
    if (raw.startsWith("<table")) return raw.replace(/<(t[dh])((?:"[^"]*"|[^>"])*)>[\s\S]*?<\/\1>/g, "<$1$2></$1>");
    if (raw.startsWith("|")) return raw.split("\n").map((l) => l.split(/(?<!\\)\|/).map(() => "").join("|")).join("\n");
    return null;
  };
  const shapes = (md) => new Set(splitMarkdownUnits(md).map((u) => skeleton(u.raw)).filter((s) => s !== null));
  const trimmed = shapes(trimmedMarkdown), wide = shapes(wideMarkdown);
  let t = 0, w = 0;
  for (const u of splitMarkdownUnits(editedMarkdown)) {
    const s = skeleton(u.raw);
    if (s === null) continue;
    if (trimmed.has(s)) t++;
    if (wide.has(s)) w++;
  }
  return w > t;
}
function editedFromVisual(keepMarkdown, visualMarkdown, editedMarkdown) {
  if (keepMarkdown === visualMarkdown) return false;
  const keep = new Set(splitMarkdownUnits(keepMarkdown).map((u) => u.raw));
  const visual = new Set(splitMarkdownUnits(visualMarkdown).map((u) => u.raw));
  let k = 0, v = 0;
  for (const u of splitMarkdownUnits(editedMarkdown)) {
    if (keep.has(u.raw)) k++;
    if (visual.has(u.raw)) v++;
  }
  return v > k;
}

// src/hwpx/gen-table-bf.ts
var THIN = ["0.12 mm", "#000000"];
var THICK = ["0.4 mm", "#000000"];
var DOUBLE = ["0.5 mm", "#000000", "DOUBLE_SLIM"];
var MID = ["0.15 mm", "#000000"];
var EDGE = { thin: THIN, thick: THICK, double: DOUBLE, mid: MID };
function sideOf(kind) {
  if (Array.isArray(kind)) return kind;
  return kind === "none" ? void 0 : EDGE[kind];
}
function edgeKey(kind) {
  return Array.isArray(kind) ? kind.join("/") : kind;
}
var TableBfRegistry = class {
  constructor(nextId) {
    this.nextId = nextId;
  }
  nextId;
  map = /* @__PURE__ */ new Map();
  xmls = [];
  get(spec) {
    const fillKey = typeof spec.fill === "string" ? spec.fill : spec.fill ? `${spec.fill.type ?? "RADIAL"}@${spec.fill.angle ?? 0}:${spec.fill.gradient.join("-")}` : "";
    const key = `${edgeKey(spec.t)}|${edgeKey(spec.b)}|${edgeKey(spec.l)}|${edgeKey(spec.r)}|${fillKey}`;
    const hit = this.map.get(key);
    if (hit !== void 0) return hit;
    const id = this.nextId++;
    this.map.set(key, id);
    this.xmls.push(
      borderFillEntry(id, { t: sideOf(spec.t), b: sideOf(spec.b), l: sideOf(spec.l), r: sideOf(spec.r) }, spec.fill)
    );
    return id;
  }
  /** 등록된 borderFill XML 목록 (등록 순서 = id 순서) */
  emit() {
    return this.xmls;
  }
  get count() {
    return this.xmls.length;
  }
};
function dataCellSpec(opts) {
  const { row, rowEnd, col, colEnd, rowCnt, colCnt, headerRows, fill } = opts;
  const isTop = row === 0;
  const isBottom = rowEnd === rowCnt - 1;
  const isHeaderBottom = headerRows > 0 && rowEnd === headerRows - 1;
  const isBelowHeader = headerRows > 0 && row === headerRows;
  return {
    t: isTop ? "thick" : isBelowHeader ? "double" : "thin",
    b: isBottom ? "thick" : isHeaderBottom ? "double" : "thin",
    l: col === 0 ? "thick" : "thin",
    r: colEnd === colCnt - 1 ? "thick" : "thin",
    fill
  };
}

// src/hwpx/gen-profile.ts
function normalizeAnchor(s) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 24);
}
function normalizeRowAnchor(cells) {
  const j = cells.map(normalizeAnchor).join("|");
  return /[\p{L}\p{N}]/u.test(j) ? j.slice(0, 64) : "";
}
function takeProfile(remap, rows, cols, anchor, seq, rowAnchor = "") {
  if (!remap) return null;
  for (const t of remap.tables) {
    if (t.used) continue;
    if (t.rows !== rows || t.cols !== cols) continue;
    if (t.anchor && anchor) {
      if (t.anchor !== anchor) continue;
    } else if (t.anchorRow && rowAnchor) {
      if (t.anchorRow !== rowAnchor) continue;
    } else if (t.index !== seq) {
      continue;
    }
    t.used = true;
    return t;
  }
  return null;
}
function parseHu(s) {
  if (s == null) return void 0;
  const n = parseInt(String(s).trim(), 10);
  return Number.isFinite(n) ? n : void 0;
}
function edgeXml(tag, d) {
  return d ? `<hh:${tag} type="${escapeXml(d.type)}" width="${escapeXml(d.width)}" color="${escapeXml(d.color)}"/>` : `<hh:${tag} type="NONE" width="0.1 mm" color="#000000"/>`;
}
function borderFillDefToXml(id, def) {
  const fill = def.fill?.faceColor ? `<hh:fillBrush><hh:winBrush faceColor="${escapeXml(def.fill.faceColor)}" hatchColor="#000000" alpha="0"/></hh:fillBrush>` : "";
  return `      <hh:borderFill id="${id}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        ${edgeXml("leftBorder", def.leftBorder)}
        ${edgeXml("rightBorder", def.rightBorder)}
        ${edgeXml("topBorder", def.topBorder)}
        ${edgeXml("bottomBorder", def.bottomBorder)}${fill ? `
        ${fill}` : ""}
      </hh:borderFill>`;
}
var LEGACY_PROFILE_FONT_MAX = 2;
function profileCharPrXml(id, def, namedFontId) {
  const height = Math.max(parseHu(def.height_hwpunit) ?? 1e3, 100);
  const color = escapeXml(def.textColor ?? "#000000");
  let font = 0;
  let restFont = 0;
  if (namedFontId != null) {
    font = namedFontId;
    restFont = font;
  } else {
    const rawFont = def.fontRef_hangul != null ? parseInt(def.fontRef_hangul, 10) || 0 : 0;
    font = rawFont >= 0 && rawFont <= LEGACY_PROFILE_FONT_MAX ? rawFont : 0;
    restFont = font;
  }
  const boldAttr = def.bold ? ` bold="1"` : "";
  const italicAttr = def.italic ? ` italic="1"` : "";
  const underline = def.underline ? `
        <hh:underline type="BOTTOM" shape="SOLID" color="${color}"/>` : "";
  return `      <hh:charPr id="${id}" height="${height}" textColor="${color}" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1"${boldAttr}${italicAttr}>
        <hh:fontRef hangul="${font}" latin="${font}" hanja="${restFont}" japanese="${restFont}" other="${restFont}" symbol="${restFont}" user="${restFont}"/>
        <hh:ratio hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>
        <hh:spacing hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>
        <hh:relSz hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>
        <hh:offset hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>${underline}
      </hh:charPr>`;
}
function buildProfileRemap(profile, charPrBase, borderFillBase = 3, fontBase = 3) {
  const remap = { borderFillXmls: [], charPrXmls: [], fontFaces: [], tables: [] };
  let bfNext = borderFillBase;
  let charNext = charPrBase;
  const fontIds = /* @__PURE__ */ new Map();
  const fontIdOf = (name) => {
    let id = fontIds.get(name);
    if (id == null) {
      id = fontBase + remap.fontFaces.length;
      remap.fontFaces.push(name);
      fontIds.set(name, id);
    }
    return id;
  };
  for (const t of profile.tables) {
    const localBf = {};
    for (const [key, def] of Object.entries(t.used_border_fills ?? {})) {
      const gid = bfNext++;
      remap.borderFillXmls.push(borderFillDefToXml(gid, def));
      localBf[key] = gid;
    }
    const localChar = {};
    for (const [key, def] of Object.entries(t.used_char_prs ?? {})) {
      const gid = charNext++;
      remap.charPrXmls.push(profileCharPrXml(gid, def, def.fontName_hangul ? fontIdOf(def.fontName_hangul) : void 0));
      localChar[key] = gid;
    }
    let colWidths;
    if (t.col_widths_hwpunit && t.col_widths_hwpunit.length === t.cols) {
      const parsed = t.col_widths_hwpunit.map(parseHu);
      if (parsed.every((n) => n != null)) colWidths = parsed;
    }
    const tr = {
      index: t.table_index,
      rows: t.rows,
      cols: t.cols,
      // 재정규화 — 추출기는 정규화해 담지만 손편집된 프로필 JSON도 같은 키 공간으로
      anchor: t.anchor_text ? normalizeAnchor(t.anchor_text) : void 0,
      anchorRow: t.anchor_row ? normalizeRowAnchor(t.anchor_row.split("|")) || void 0 : void 0,
      width: parseHu(t.width_hwpunit),
      colWidths,
      cellBf: /* @__PURE__ */ new Map(),
      cellChar: /* @__PURE__ */ new Map(),
      cellH: /* @__PURE__ */ new Map()
    };
    for (const cell2 of t.cells) {
      const k = `${cell2.row},${cell2.col}`;
      if (cell2.borderFillIDRef != null && cell2.borderFillIDRef in localBf) {
        tr.cellBf.set(k, localBf[cell2.borderFillIDRef]);
      }
      if (cell2.charPrIDRef != null && cell2.charPrIDRef in localChar) {
        tr.cellChar.set(k, localChar[cell2.charPrIDRef]);
      }
      const h = parseHu(cell2.height_hwpunit);
      if (h != null) tr.cellH.set(k, h);
    }
    remap.tables.push(tr);
  }
  return remap;
}

// src/hwpx/gen-image.ts
var PLACEHOLDER_BMP = Uint8Array.from([
  66,
  77,
  58,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  54,
  0,
  0,
  0,
  40,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  4,
  0,
  0,
  0,
  19,
  11,
  0,
  0,
  19,
  11,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  255,
  255,
  255,
  0
]);
var PLACEHOLDER_PNG = Uint8Array.from([
  137,
  80,
  78,
  71,
  13,
  10,
  26,
  10,
  0,
  0,
  0,
  13,
  73,
  72,
  68,
  82,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  8,
  6,
  0,
  0,
  0,
  31,
  21,
  196,
  137,
  0,
  0,
  0,
  11,
  73,
  68,
  65,
  84,
  120,
  156,
  99,
  0,
  1,
  0,
  0,
  5,
  0,
  1,
  13,
  10,
  45,
  180,
  0,
  0,
  0,
  0,
  73,
  69,
  78,
  68,
  174,
  66,
  96,
  130
]);
var IMAGE_EXT_MIME = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff"
};
function sniffImage(b) {
  if (b.length >= 8 && b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71) return { mime: "image/png", ext: "png" };
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length >= 6 && b[0] === 71 && b[1] === 73 && b[2] === 70) return { mime: "image/gif", ext: "gif" };
  if (b.length >= 2 && b[0] === 66 && b[1] === 77) return { mime: "image/bmp", ext: "bmp" };
  return null;
}
function probeImageSize(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    if (b[0] === 137 && b[1] === 80) {
      return { w: dv.getUint32(16), h: dv.getUint32(20) };
    }
    if (b[0] === 255 && b[1] === 216) {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 255) {
          i++;
          continue;
        }
        const marker = b[i + 1];
        if (marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204) {
          return { w: dv.getUint16(i + 7), h: dv.getUint16(i + 5) };
        }
        i += 2 + dv.getUint16(i + 2);
      }
      return null;
    }
    if (b[0] === 71 && b[1] === 73) {
      return { w: dv.getUint16(6, true), h: dv.getUint16(8, true) };
    }
    if (b[0] === 66 && b[1] === 77) {
      return { w: dv.getUint32(18, true), h: Math.abs(dv.getInt32(22, true)) };
    }
  } catch {
  }
  return null;
}
var PX_TO_HU = 75;
var MAX_IMG_W_HU = 48189;
var ImageRegistry = class {
  /** @param supplied url → 실데이터 바이트 (markdownToHwpx images 옵션) */
  constructor(supplied) {
    this.supplied = supplied;
  }
  supplied;
  byUrl = /* @__PURE__ */ new Map();
  ids = /* @__PURE__ */ new Set();
  names = /* @__PURE__ */ new Set();
  parts = [];
  picSeq = 0;
  binSeq = 0;
  /** url 등록(중복 시 기존 파트) — 수용 불가면 null */
  take(url) {
    const cached = this.byUrl.get(url);
    if (cached !== void 0) return cached;
    const real = this.takeReal(url);
    if (real) {
      this.byUrl.set(url, real);
      return real;
    }
    let part = null;
    const m = /^([A-Za-z0-9._-]+)\.([A-Za-z0-9]+)$/.exec(url);
    const mime = m ? IMAGE_EXT_MIME[m[2].toLowerCase()] : void 0;
    if (m && mime && !url.includes("..")) {
      let itemId = m[1].replace(/[^A-Za-z0-9_]/g, "_");
      let n = 1;
      while (this.ids.has(itemId)) itemId = `${m[1].replace(/[^A-Za-z0-9_]/g, "_")}_${n++}`;
      this.ids.add(itemId);
      let name = `BinData/${url}`;
      let suffix = 1;
      while (this.names.has(name)) name = `BinData/${m[1]}_${suffix++}.${m[2]}`;
      this.names.add(name);
      part = {
        name,
        itemId,
        mime,
        data: m[2].toLowerCase() === "bmp" ? PLACEHOLDER_BMP : PLACEHOLDER_PNG
      };
      this.parts.push(part);
    }
    this.byUrl.set(url, part);
    return part;
  }
  /** 실데이터 등록 — images 맵 바이트·data: URI. 포맷 미상(webp 등)은 null → placeholder 폴백 */
  takeReal(url) {
    let bytes = this.supplied?.get(url);
    if (!bytes && url.startsWith("data:")) {
      const m = /^data:image\/[a-z+]+;base64,([A-Za-z0-9+/=\s]+)$/i.exec(url);
      if (m) {
        try {
          bytes = new Uint8Array(Buffer.from(m[1].replace(/\s+/g, ""), "base64"));
        } catch {
        }
      }
    }
    if (!bytes || bytes.length === 0) return null;
    const sniffed = sniffImage(bytes);
    if (!sniffed) return null;
    const safe = /^([A-Za-z0-9._-]+)\.([A-Za-z0-9]+)$/.exec(url);
    const base = safe && !url.includes("..") ? safe[1] : `image${++this.binSeq}`;
    let itemId = base.replace(/[^A-Za-z0-9_]/g, "_");
    let n = 1;
    while (this.ids.has(itemId) || this.names.has(`BinData/${itemId}.${sniffed.ext}`)) itemId = `${base.replace(/[^A-Za-z0-9_]/g, "_")}_${n++}`;
    this.ids.add(itemId);
    this.names.add(`BinData/${itemId}.${sniffed.ext}`);
    const dim = probeImageSize(bytes);
    let wHU, hHU;
    if (dim && dim.w > 0 && dim.h > 0) {
      wHU = dim.w * PX_TO_HU;
      hHU = dim.h * PX_TO_HU;
      if (wHU > MAX_IMG_W_HU) {
        hHU = Math.round(hHU * (MAX_IMG_W_HU / wHU));
        wHU = MAX_IMG_W_HU;
      }
    }
    const part = { name: `BinData/${itemId}.${sniffed.ext}`, itemId, mime: sniffed.mime, data: bytes, wHU, hHU };
    this.parts.push(part);
    return part;
  }
  /** manifest <opf:item> 조각들 (실측: isEmbeded="1") */
  manifestItems() {
    return this.parts.map((p) => `<opf:item id="${p.itemId}" href="${p.name}" media-type="${p.mime}" isEmbeded="1"/>`);
  }
  /** 인라인 <hp:pic> XML — 실측 저장본 미러, treatAsChar=1 (셀·문단 안 배치) */
  inlinePicXml(part) {
    const id = PIC_ID_BASE + ++this.picSeq;
    const w = part.wHU ?? 1130;
    const h = part.hHU ?? 1130;
    return `<hp:pic id="${id}" zOrder="0" numberingType="PICTURE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="${id}" reverse="0" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core"><hp:offset x="0" y="0"/><hp:orgSz width="${w}" height="${h}"/><hp:curSz width="${w}" height="${h}"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="${Math.floor(w / 2)}" centerY="${Math.floor(h / 2)}" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${w}" y="0"/><hc:pt2 x="${w}" y="${h}"/><hc:pt3 x="0" y="${h}"/></hp:imgRect><hp:imgClip left="0" right="${w}" top="0" bottom="${h}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="${w}" dimheight="${h}"/><hc:img binaryItemIDRef="${part.itemId}" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:effects/><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/></hp:pic>`;
  }
};
var MD_IMAGE_RE = /!\[[^\]]*\]\(([^)\s]+)\)/g;
function splitImageRefs(text) {
  const urls = [];
  const out = text.replace(MD_IMAGE_RE, (_, url) => {
    urls.push(url);
    return "";
  });
  return { text: out, urls };
}

// src/hwpx/gen-table.ts
var TABLE_ID_BASE = DATA_TABLE_ID_BASE;
var tableIdCounter = TABLE_ID_BASE;
function nextTableId() {
  return ++tableIdCounter;
}
function resetTableIds() {
  tableIdCounter = TABLE_ID_BASE;
}
var curFace = "hcr";
var DATA_TABLE_INSET = 1800;
function tablePosXml(float, right) {
  return float ? `<hp:pos treatAsChar="0" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="${right ? "RIGHT" : "LEFT"}" vertOffset="0" horzOffset="0"/>` : `<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="0" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>`;
}
function tableOutMarginXml(float, charHeight) {
  const bottom = float ? Math.round(charHeight * 1.6) : 0;
  return `<hp:outMargin left="0" right="0" top="0" bottom="${bottom}"/>`;
}
var FLOAT_TBL_ATTRS = ` textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None"`;
function anchorOfMarkdownCell(cell2) {
  return normalizeAnchor(cell2.replace(/!\[[^\]]*\]\([^)]*\)/g, ""));
}
function anchorOfHtmlCell(inner) {
  const noNested = inner.replace(/<table[\s\S]*?<\/table>/gi, "");
  const { lines } = htmlCellInnerToLines(noNested);
  return normalizeAnchor(lines.join(""));
}
function profileColWidths(tp, colCnt) {
  if (!tp) return null;
  if (tp.colWidths && tp.colWidths.length === colCnt) return tp.colWidths;
  if (tp.width) return Array(colCnt).fill(Math.floor(tp.width / colCnt));
  return null;
}
var CELL_PAD = 1200;
var HTML_CELL_LINK = /(?<!!)(\[[^[\]\n]*\]\((?:https?:|mailto:|tel:|#)[^)\s]*\))/gi;
var escapeMarkdown = (s) => s.replace(/[\\`*_{}[\]()#+\-.!|~<>$]/g, "\\$&");
function htmlCellRuns(text, charPr2) {
  const parts = text.split(HTML_CELL_LINK);
  if (parts.length === 1) return `<hp:run charPrIDRef="${charPr2}"><hp:t>${escapeTextXml(text)}</hp:t></hp:run>`;
  return generateRuns(parts.map((p, i) => i % 2 ? p.replace(/^\[([^[\]\n]*)\]/, (_, l) => `[${escapeMarkdown(l)}]`) : escapeMarkdown(p)).join(""), charPr2);
}
function markdownCellLines(text) {
  return text.split(/<br\s*\/?>/i).map((seg) => {
    if (!/[\\`*_!\[<~\x00]/.test(seg)) return seg.trim();
    return parseInlineMarkdown(seg.replace(/!\[[^\]]*\]\([^)]*\)/g, "")).map((span) => span.text).join("").trim();
  });
}
function markdownTableLines(rows) {
  const cache = /* @__PURE__ */ new Map();
  return rows.map((row) => row.map((cell2) => {
    let lines = cache.get(cell2);
    if (!lines) {
      lines = markdownCellLines(cell2);
      cache.set(cell2, lines);
    }
    return lines;
  }));
}
function cellContentWidth(lines, charHeight) {
  let max = 0;
  for (const seg of lines) {
    const w = measureTextWidth(seg.trim(), charHeight, 100, { faceClass: curFace });
    if (w > max) max = w;
  }
  return max;
}
function cellMinWordWidth(lines, charHeight) {
  let max = 0;
  for (const seg of lines) {
    for (const word of seg.trim().split(/[ \t]+/)) {
      const w = measureTextWidth(word, charHeight, 100, { faceClass: curFace });
      if (w > max) max = w;
    }
  }
  return max;
}
var REMARK_HEAD = /^(비고|비고란|비고사항|참고|참고사항|출처|(관련|법적|추진)?근거|근거법령|담당(자|부서)?|연락처)$/u;
var CONTENT_HEAD = /(내용|사항|실적|계획|방안|사유|개요|설명|임무|역할|현황|성과)$/u;
var REMARK_SHARE = 0.25;
var CONTENT_WEIGHT = 2;
function colRoles(headers, markdown = true) {
  const clean = headers.map((h) => markdown ? markdownCellLines(h ?? "").join("").replace(/\s+/g, "") : (h ?? "").replace(/!\[[^\]]*\]\([^)\s]+\)/g, "").replace(/\*\*|__|`|\s+/g, ""));
  const roles = clean.map((h) => REMARK_HEAD.test(h) ? "remark" : h.length <= 12 && CONTENT_HEAD.test(h) ? "content" : null);
  const last = roles.length - 1;
  if (roles.length >= 3 && roles.includes("content") && roles[last] === null) roles[last] = "remark";
  return roles;
}
function colSlack(faceClass) {
  return faceClass.startsWith("font:") ? 1.03 : 1.12;
}
function computeColWidths(colMax, totalWidth, colMinWord = [], roles = [], slack = 1.12) {
  const colCnt = colMax.length;
  const minW = Math.min(Math.max(2e3, Math.round(totalWidth * 0.06)), Math.floor(totalWidth / colCnt));
  const cap = Math.round(totalWidth * 0.8);
  const capOf = colMax.map((_, i) => roles[i] === "remark" ? Math.min(cap, Math.max(Math.round(totalWidth * REMARK_SHARE), (colMinWord[i] ?? 0) + CELL_PAD)) : cap);
  const raw = colMax.map((w, i) => Math.min(Math.max(w + CELL_PAD, minW), capOf[i]));
  const wgt = raw.map((r, i) => roles[i] === "content" ? r * CONTENT_WEIGHT : r);
  const floor = raw.map((r, i) => Math.min(Math.max(minW, (colMinWord[i] ?? 0) + CELL_PAD), r, capOf[i]));
  const widths = Array(colCnt).fill(0);
  const free = new Set(raw.map((_, i) => i));
  let budget = totalWidth;
  let sumFloorFree = floor.reduce((a, b) => a + b, 0);
  for (const i of [...raw.keys()].sort((a, b) => raw[a] - raw[b])) {
    if (free.size <= 1) break;
    const fixed = roles[i] === "remark" ? Math.min(Math.round(raw[i] * slack), capOf[i]) : Math.round(raw[i] * slack);
    if (budget - fixed < sumFloorFree - floor[i]) break;
    widths[i] = fixed;
    free.delete(i);
    budget -= fixed;
    sumFloorFree -= floor[i];
  }
  const sumFreeRaw = [...free].reduce((a, i) => a + raw[i], 0);
  if (budget > sumFreeRaw * 1.6) {
    const sumRaw = raw.reduce((a, b) => a + b, 0);
    const sumWgt = wgt.reduce((a, b) => a + b, 0);
    for (let i = 0; i < colCnt; i++) widths[i] = Math.min(capOf[i], Math.round(raw[i]) + Math.floor(wgt[i] / sumWgt * (totalWidth - sumRaw)));
    free.clear();
  } else {
    for (; ; ) {
      const sum2 = [...free].reduce((a, i) => a + wgt[i], 0);
      const short = [...free].filter((i) => wgt[i] / sum2 * budget < floor[i]);
      if (short.length === 0) break;
      const shortSum = short.reduce((a, i) => a + floor[i], 0);
      const scale2 = Math.min(1, (budget - (free.size - short.length) * minW) / shortSum);
      for (const i of short) {
        widths[i] = Math.max(minW, Math.floor(floor[i] * scale2));
        free.delete(i);
        budget -= widths[i];
      }
      if (free.size === 0) break;
    }
    const sum = [...free].reduce((a, i) => a + wgt[i], 0);
    for (const i of free) widths[i] = Math.min(capOf[i], Math.floor(wgt[i] / sum * budget));
  }
  let rem = totalWidth - widths.reduce((a, b) => a + b, 0);
  const order = [...raw.keys()].sort((a, b) => wgt[b] - wgt[a]);
  for (let k = 0, skipped = 0; rem > 0; k = (k + 1) % colCnt, rem--) {
    while (widths[order[k]] >= capOf[order[k]] && skipped < colCnt) {
      skipped++;
      k = (k + 1) % colCnt;
    }
    skipped = 0;
    widths[order[k]]++;
  }
  for (let k = 0, spins = 0; rem < 0; k = (k + 1) % colCnt, rem++) {
    while (widths[order[k]] <= 1 && spins < colCnt) {
      spins++;
      k = (k + 1) % colCnt;
    }
    if (widths[order[k]] <= 1) break;
    spins = 0;
    widths[order[k]]--;
  }
  return widths;
}
function estimateRowHeight(cellWidths, widths, charHeight) {
  let maxLines = 1;
  cellWidths.forEach((cell2, c) => {
    const usable = Math.max((widths[c] ?? widths[widths.length - 1]) - CELL_PAD, 1e3);
    let lines = 0;
    for (const w of cell2) lines += Math.max(1, Math.ceil(w / usable));
    if (lines > maxLines) maxLines = lines;
  });
  return maxLines * Math.round(charHeight * 1.6) + 282;
}
function requiredTableWidth(rows, charHeight, faceClass = "hcr") {
  const prev = curFace;
  curFace = faceClass;
  const colCnt = Math.max(...rows.map((r) => r.length), 1);
  const colMax = Array(colCnt).fill(0);
  for (const row of markdownTableLines(rows)) row.forEach((cell2, c) => {
    const w = cellContentWidth(cell2, charHeight);
    if (w > colMax[c]) colMax[c] = w;
  });
  curFace = prev;
  return colMax.reduce((a, w) => a + Math.round((w + CELL_PAD) * colSlack(faceClass)), 0);
}
var TOTAL_LABEL_RE = /^(?:합\s*계|총\s*계|계|총\s*합\s*계)$/;
function resolveTotalRow(setting, hasProfile) {
  return setting ?? (hasProfile ? "keep" : "top");
}
function placeTotalRow(rows, position) {
  if (position === "keep" || rows.length < 3) return rows;
  const label = (r) => (r.find((c) => c.trim()) ?? "").replace(/[*_`]/g, "").trim();
  const hits = rows.map((r, i) => i > 0 && TOTAL_LABEL_RE.test(label(r)) ? i : -1).filter((i) => i > 0);
  if (hits.length !== 1) return rows;
  const at = hits[0], to = position === "top" ? 1 : rows.length - 1;
  if (at === to) return rows;
  const out = rows.filter((_, i) => i !== at);
  out.splice(to, 0, rows[at]);
  return out;
}
function generateTable(rows, theme, style = null, remap = null, seq = 0, images = null) {
  curFace = style?.faceClass ?? "hcr";
  const rowCnt = rows.length;
  const colCnt = Math.max(...rows.map((r) => r.length), 1);
  const reg = style?.bfRegistry ?? null;
  const totalW = style ? reg ? style.totalWidth - DATA_TABLE_INSET : style.totalWidth : 44e3;
  const measureH = style?.charHeight ?? 1e3;
  const rowAnchor = normalizeRowAnchor((rows[0] ?? []).map((c) => c.replace(/!\[[^\]]*\]\([^)]*\)/g, "")));
  const prof = takeProfile(remap, rowCnt, colCnt, anchorOfMarkdownCell(rows[0]?.[0] ?? ""), seq, rowAnchor);
  const colMax = Array(colCnt).fill(0);
  const colMaxBody = Array(colCnt).fill(0);
  const colMinWord = Array(colCnt).fill(0);
  const cellLines = markdownTableLines(rows);
  const cellWidths = cellLines.map((row) => row.map((lines) => lines.map((line) => measureTextWidth(line, measureH, 100, { faceClass: curFace }))));
  cellLines.forEach((row, r) => row.forEach((cell2, c) => {
    const w = cellWidths[r][c].reduce((max, width) => Math.max(max, width), 0);
    if (w > colMax[c]) colMax[c] = w;
    if (r > 0 && w > colMaxBody[c]) colMaxBody[c] = w;
    const mw = cellMinWordWidth(cell2, measureH);
    if (mw > colMinWord[c]) colMinWord[c] = mw;
  }));
  const roles = style ? colRoles(rows[0] ?? []) : [];
  const colWidths = profileColWidths(prof, colCnt) ?? computeColWidths(colMax, totalW, colMinWord, roles, colSlack(curFace));
  const colCentered = colWidths.map((w, c) => roles[c] !== "content" && colMaxBody[c] + CELL_PAD <= w);
  const labelCol0 = !!reg && colCnt === 2 && colCentered[0] && rows.every((r) => (r[0] ?? "").replace(/\*\*|__|`/g, "").length <= 12);
  const tblId = nextTableId();
  const useHeaderStyle = !style && (theme.tableHeader !== theme.body || theme.tableHeaderBold);
  const mapId = style ? (id) => id === CHAR_NORMAL ? style.charPr : id === CHAR_BOLD ? style.boldCharPr : id : void 0;
  const rowHeights = cellWidths.map((row) => style ? estimateRowHeight(row, colWidths, measureH) : 1500);
  const trElements = rows.map((row, rowIdx) => {
    const cells = row.length < colCnt ? [...row, ...Array(colCnt - row.length).fill("")] : row;
    const isHeaderRow = rowIdx === 0;
    const cellH = rowHeights[rowIdx];
    const baseCharPr = style ? style.charPr : CHAR_NORMAL;
    const headerCharPr = isHeaderRow && useHeaderStyle ? CHAR_TABLE_HEADER : baseCharPr;
    const tdElements = cells.map((cell2, colIdx) => {
      const k = `${rowIdx},${colIdx}`;
      const isLabelCell = labelCol0 && colIdx === 0;
      const defaultCharPr = style ? reg && (isHeaderRow || isLabelCell) ? style.boldCharPr : style.charPr : isHeaderRow ? headerCharPr : baseCharPr;
      const cellCharPr = prof?.cellChar.get(k) ?? defaultCharPr;
      const centered = isHeaderRow || colCentered[colIdx];
      const paraPrId = style ? centered ? style.tblCenterParaPr ?? style.centerParaPr : reg ? style.tblLeftParaPr ?? PARA_NORMAL : PARA_NORMAL : PARA_NORMAL;
      const p = cell2.split(/<br\s*\/?>/i).map((seg) => {
        let picRuns = "";
        if (images) {
          const { text: rest, urls } = splitImageRefs(seg);
          if (urls.length > 0) {
            const pics = urls.map((u) => {
              const part = images.take(u);
              return part ? images.inlinePicXml(part) : null;
            });
            if (pics.every(Boolean)) {
              seg = rest;
              picRuns = `<hp:run charPrIDRef="${cellCharPr}">${pics.join("")}</hp:run>`;
            }
          }
        }
        const runs = generateRuns(seg, cellCharPr, prof?.cellChar.has(k) ? void 0 : mapId);
        const body = (runs || (picRuns ? "" : `<hp:run charPrIDRef="${cellCharPr}"><hp:t></hp:t></hp:run>`)) + picRuns;
        return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0">${body}</hp:p>`;
      }).join("");
      const bf = prof?.cellBf.get(k) ?? (reg ? reg.get(dataCellSpec({
        row: rowIdx,
        rowEnd: rowIdx,
        col: colIdx,
        colEnd: colIdx,
        rowCnt,
        colCnt,
        headerRows: 1,
        fill: isHeaderRow ? style.headerFill ?? "#E6E6E6" : isLabelCell ? style.labelFill ?? "#E7E7E7" : void 0
      })) : style && isHeaderRow ? style.headerBf : 2);
      const h = prof?.cellH.get(k) ?? cellH;
      return `<hp:tc name="" header="${isHeaderRow ? 1 : 0}" hasMargin="0" protect="0" editable="1" dirty="0" borderFillIDRef="${bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${style ? "CENTER" : "TOP"}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${p}</hp:subList><hp:cellAddr colAddr="${colIdx}" rowAddr="${rowIdx}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${colWidths[colIdx]}" height="${h}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
    }).join("");
    return `<hp:tr>${tdElements}</hp:tr>`;
  }).join("");
  const tblW = colWidths.reduce((a, b) => a + b, 0);
  const tblH = rowHeights.reduce((a, b) => a + b, 0);
  const hostPr = reg && style?.rightParaPr !== void 0 ? style.rightParaPr : 0;
  const float = rowCnt >= 2;
  const tblInner = `<hp:sz width="${tblW}" widthRelTo="ABSOLUTE" height="${tblH}" heightRelTo="ABSOLUTE" protect="0"/>` + tablePosXml(float, hostPr !== 0) + tableOutMarginXml(float, measureH) + `<hp:inMargin left="510" right="510" top="141" bottom="141"/>` + trElements;
  const tbl2 = `<hp:tbl id="${tblId}" zOrder="0" numberingType="TABLE"${float ? FLOAT_TBL_ATTRS : ""} pageBreak="CELL" repeatHeader="${style ? 1 : 0}" rowCnt="${rowCnt}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="2" noShading="0">${tblInner}</hp:tbl>`;
  return `<hp:p paraPrIDRef="${hostPr}" styleIDRef="0"><hp:run charPrIDRef="0">${tbl2}</hp:run></hp:p>`;
}
function layoutHtmlRows(rows) {
  const occupied = /* @__PURE__ */ new Set();
  const placed = [];
  let colCnt = 0;
  for (let r = 0; r < rows.length; r++) {
    let c = 0;
    for (const cell2 of rows[r].cells) {
      while (occupied.has(`${r},${c}`)) c++;
      const colSpan = clampSpan(cell2.colSpan, MAX_COLS);
      const rowSpan = clampSpan(cell2.rowSpan, MAX_ROWS);
      placed.push({ r, c, colSpan, rowSpan, inner: cell2.inner, isHeader: rows[r].tag === "th" });
      for (let dr = 0; dr < rowSpan; dr++) {
        for (let dc = 0; dc < colSpan; dc++) occupied.add(`${r + dr},${c + dc}`);
      }
      c += colSpan;
      colCnt = Math.max(colCnt, c);
    }
  }
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < colCnt; c++) {
      if (!occupied.has(`${r},${c}`)) {
        placed.push({ r, c, colSpan: 1, rowSpan: 1, inner: "", isHeader: rows[r].tag === "th" });
        occupied.add(`${r},${c}`);
      }
    }
  }
  placed.sort((a, b) => a.r - b.r || a.c - b.c);
  return { placed, rowCnt: rows.length, colCnt };
}
function generateHtmlTableXml(rawHtml, theme, totalWidth = 44e3, style = null, remap = null, seq = 0, images = null, nested = false) {
  const rows = parseHtmlTable(rawHtml);
  if (!rows || rows.length === 0) return null;
  const { placed, rowCnt, colCnt } = layoutHtmlRows(rows);
  if (rowCnt === 0 || colCnt === 0) return null;
  const measureH = style?.charHeight ?? 1e3;
  curFace = style?.faceClass ?? "hcr";
  const first = placed.find((p) => p.r === 0 && p.c === 0) ?? placed[0];
  const row0 = Array.from({ length: colCnt }, () => "");
  for (const cell2 of placed) {
    if (cell2.r === 0 && cell2.c < colCnt) row0[cell2.c] = anchorOfHtmlCell(cell2.inner);
  }
  const prof = takeProfile(remap, rowCnt, colCnt, first ? anchorOfHtmlCell(first.inner) : "", seq, normalizeRowAnchor(row0));
  const colMax = Array(colCnt).fill(0);
  const colMaxBody = Array(colCnt).fill(0);
  const colMinWord = Array(colCnt).fill(0);
  const cellParsed = placed.map((cell2) => htmlCellInnerToLines(cell2.inner));
  const cellLines = cellParsed.map((p) => p.lines);
  placed.forEach((cell2, i) => {
    const w = Math.max(...cellLines[i].map((l) => measureTextWidth(l.trim(), measureH, 100, { faceClass: curFace })), 0) / cell2.colSpan;
    const mw = cell2.colSpan === 1 ? cellMinWordWidth(cellLines[i].flatMap((line) => line.replace(/!\[[^\]]*\]\([^)\s]+\)/g, "").replace(/\*\*|__|`/g, "").split(/<br\s*\/?>/i)), measureH) : 0;
    for (let dc = 0; dc < cell2.colSpan; dc++) {
      const c = cell2.c + dc;
      if (w > colMax[c]) colMax[c] = w;
      if (!cell2.isHeader && w > colMaxBody[c]) colMaxBody[c] = w;
      if (dc === 0 && mw > colMinWord[c]) colMinWord[c] = mw;
    }
  });
  const headers = Array.from({ length: colCnt }, () => "");
  for (const [i, cell2] of placed.entries()) if (cell2.r === 0 && cell2.c < colCnt) headers[cell2.c] = cellLines[i].join(" ");
  const roles = style ? colRoles(headers, false) : [];
  const colWidths = profileColWidths(prof, colCnt) ?? computeColWidths(colMax, totalWidth, colMinWord, roles, colSlack(curFace));
  const colCentered = colWidths.map((w, c) => roles[c] !== "content" && colMaxBody[c] + CELL_PAD <= w);
  const cellH = style ? Math.round(measureH * 1.6) + 282 : 1500;
  const tblW = colWidths.reduce((a, b) => a + b, 0);
  const tblId = nextTableId();
  const useHeaderStyle = !style && (theme.tableHeader !== theme.body || theme.tableHeaderBold);
  const spanW = (cell2) => colWidths.slice(cell2.c, cell2.c + cell2.colSpan).reduce((a, b) => a + b, 0);
  const reg = style?.bfRegistry ?? null;
  let htmlHeaderRows = 0;
  while (htmlHeaderRows < rows.length && rows[htmlHeaderRows].tag === "th") htmlHeaderRows++;
  const tableRowHeights = Array(rowCnt).fill(cellH);
  const meta = placed.map((cell2, i) => {
    const rowSpan = Math.min(cell2.rowSpan, rowCnt - cell2.r);
    const lines = cellLines[i];
    let nestedH = 0;
    const { texts: segTexts, tables: nestedTables } = splitCellByTopLevelTables(cell2.inner);
    const nestedXmls = nestedTables.map((nested2) => {
      const sw = spanW(cell2);
      const nestedW = Math.max(Math.min(Math.max(sw - 1020, 4e3), sw - 282), 500);
      const nestedXml = generateHtmlTableXml(nested2, theme, nestedW, style ? { ...style, totalWidth: nestedW } : null, null, 0, null, true);
      if (nestedXml) {
        const szH = nestedXml.match(/<hp:sz [^>]*height="(\d+)"/)?.[1];
        nestedH += (szH ? Number(szH) : (nested2.match(/<tr[\s>]/gi) ?? []).length * cellH) + 300;
      }
      return nestedXml;
    });
    const segLines = segTexts.map((t) => htmlCellInnerToLines(t).lines);
    const usable = Math.max(spanW(cell2) - CELL_PAD, 1e3);
    let wrapLines = 0;
    for (const line of lines) wrapLines += Math.max(1, Math.ceil(measureTextWidth(line.trim(), measureH, 100, { faceClass: curFace }) / usable));
    const lineH = style ? Math.round(measureH * 1.6) : 800;
    const contentH = Math.max(cellH * rowSpan, Math.max(wrapLines, 1) * lineH + nestedH);
    const cellHeight = Math.max(prof?.cellH.get(`${cell2.r},${cell2.c}`) ?? 0, contentH);
    const perRow = Math.ceil(cellHeight / rowSpan);
    for (let r = cell2.r; r < cell2.r + rowSpan; r++) tableRowHeights[r] = Math.max(tableRowHeights[r], perRow);
    return { cell: cell2, rowSpan, lines, nestedXmls, segLines, imgSrcs: cellParsed[i].imgSrcs };
  });
  const tcXmls = meta.map(({ cell: cell2, rowSpan, nestedXmls, segLines, imgSrcs }) => {
    const k = `${cell2.r},${cell2.c}`;
    const isHeader = cell2.isHeader;
    const baseCharPr = style ? style.charPr : CHAR_NORMAL;
    const headerCharPr = isHeader && useHeaderStyle ? CHAR_TABLE_HEADER : baseCharPr;
    const defaultCharPr = style && reg && isHeader ? style.boldCharPr : isHeader ? headerCharPr : baseCharPr;
    const charPrId = prof?.cellChar.get(k) ?? defaultCharPr;
    const centered = isHeader || colCentered[cell2.c];
    const paraPrId = style ? centered ? reg ? style.tblCenterParaPr ?? style.centerParaPr : style.centerParaPr : reg ? style.tblLeftParaPr ?? PARA_NORMAL : PARA_NORMAL : PARA_NORMAL;
    const picUrls = images ? [...imgSrcs] : [];
    const paras = [];
    const pushTextLine = (line) => {
      let text = line;
      if (images) {
        const { text: rest, urls } = splitImageRefs(text);
        if (urls.length > 0) {
          picUrls.push(...urls);
          text = rest;
        }
      }
      if (!images || text.trim() || picUrls.length === 0) {
        paras.push(`<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0">${htmlCellRuns(text, charPrId)}</hp:p>`);
      }
    };
    segLines.forEach((seg, si) => {
      for (const line of seg) pushTextLine(line);
      const nestedXml = nestedXmls[si];
      if (nestedXml) {
        paras.push(`<hp:p paraPrIDRef="0" styleIDRef="0"><hp:run charPrIDRef="0">${nestedXml}</hp:run></hp:p>`);
      }
    });
    if (images && picUrls.length > 0) {
      const pics = picUrls.map((u) => {
        const part = images.take(u);
        return part ? images.inlinePicXml(part) : null;
      }).filter(Boolean);
      if (pics.length > 0) {
        paras.push(`<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"><hp:run charPrIDRef="${charPrId}">${pics.join("")}</hp:run></hp:p>`);
      }
    }
    if (paras.length === 0) {
      paras.push(`<hp:p paraPrIDRef="${paraPrId}" styleIDRef="0"><hp:run charPrIDRef="${charPrId}"><hp:t></hp:t></hp:run></hp:p>`);
    }
    let cellHeight = 0;
    for (let r = cell2.r; r < cell2.r + rowSpan; r++) cellHeight += tableRowHeights[r];
    const rowEnd = cell2.r + rowSpan - 1;
    const bf = prof?.cellBf.get(k) ?? (reg ? reg.get(dataCellSpec({
      row: cell2.r,
      rowEnd,
      col: cell2.c,
      colEnd: cell2.c + cell2.colSpan - 1,
      rowCnt,
      colCnt,
      headerRows: htmlHeaderRows,
      fill: isHeader ? style.headerFill ?? "#E6E6E6" : void 0
    })) : style && isHeader ? style.headerBf : 2);
    return `<hp:tc name="" header="${isHeader ? 1 : 0}" hasMargin="0" protect="0" editable="1" dirty="0" borderFillIDRef="${bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${style ? "CENTER" : "TOP"}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${paras.join("")}</hp:subList><hp:cellAddr colAddr="${cell2.c}" rowAddr="${cell2.r}"/><hp:cellSpan colSpan="${cell2.colSpan}" rowSpan="${rowSpan}"/><hp:cellSz width="${spanW(cell2)}" height="${cellHeight}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
  });
  const trXmls = [];
  for (let r = 0; r < rowCnt; r++) {
    const rowTcs = tcXmls.filter((_, i) => placed[i].r === r);
    trXmls.push(`<hp:tr>${rowTcs.join("")}</hp:tr>`);
  }
  const tableH = tableRowHeights.reduce((sum, height) => sum + height, 0);
  const float = !nested && rowCnt >= 2;
  return `<hp:tbl id="${tblId}" zOrder="0" numberingType="TABLE"${float ? FLOAT_TBL_ATTRS : ""} pageBreak="CELL" repeatHeader="${style ? 1 : 0}" rowCnt="${rowCnt}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="2" noShading="0"><hp:sz width="${tblW}" widthRelTo="ABSOLUTE" height="${tableH}" heightRelTo="ABSOLUTE" protect="0"/>` + tablePosXml(float, !!reg && style?.rightParaPr !== void 0) + tableOutMarginXml(float, measureH) + `<hp:inMargin left="510" right="510" top="141" bottom="141"/>` + trXmls.join("") + `</hp:tbl>`;
}

// src/hwpx/gen-docframe.ts
function docframeIds(base) {
  return { org: base, sender: base + 1, foot: base + 2, small: base + 3, pressLabel: base + 4, pressHead: base + 5, pressTitle: base + 6, pressSub: base + 7, pressContact: base + 8 };
}
function docframeActive(g) {
  return !!(g.docHead || g.docFoot || g.reportInfo || g.noticeHead || g.press);
}
function docframeCharPrXmls(base, richAssets) {
  const body = richAssets ? 4 : 0;
  const ids = docframeIds(base);
  return [
    charPr(ids.org, 1800, true, false, body),
    charPr(ids.sender, 2200, true, false, body),
    charPr(ids.foot, 900, false, false, body),
    charPr(ids.small, 1200, false, false, body),
    charPr(ids.pressLabel, 2e3, true, false, body),
    charPr(ids.pressHead, 1e3, true, false, body),
    charPr(ids.pressTitle, 2500, true, false, body),
    charPr(ids.pressSub, 1500, true, false, body),
    charPr(ids.pressContact, 1e3, false, false, body)
  ];
}
function blank() {
  return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}"><hp:t></hp:t></hp:run></hp:p>`;
}
function isInternalApproval(to) {
  return !!to && /^\s*내\s*부\s*결\s*재/.test(to);
}
function buildReportInfo(g, ids) {
  return para(g.reportInfo, GONGMUN_RIGHT, ids.small);
}
function buildNoticeHead(g) {
  const n = g.noticeHead;
  return n.no ? [para(n.no, PARA_NORMAL, CHAR_BOLD), blank()] : [];
}
function buildNoticeFoot(g) {
  const n = g.noticeHead;
  const out = [];
  if (n.date) out.push(blank(), para(n.date, GONGMUN_RIGHT, CHAR_NORMAL));
  if (n.sender) out.push(blank(), para(n.sender, GONGMUN_RIGHT, CHAR_BOLD));
  return out;
}
var PRESS_LABEL_H = 3200;
var PRESS_HEAD_H = 900;
function buildPressHead(g, ids, bodyWidth, reg) {
  const p = g.press;
  const w = bodyWidth - 280;
  const thick = { t: "thick", b: "thick", l: "thick", r: "thick" };
  const rows = [tc({ bf: reg.get({ ...thick, b: "thin" }), row: 0, col: 0, w, h: PRESS_LABEL_H, paras: para("\uBCF4\uB3C4\uC790\uB8CC", GONGMUN_TBL_CENTER, ids.pressLabel) })];
  const headLine = [
    p.release ? `\uBCF4\uB3C4\uC2DC\uC810 : ${p.release}` : "",
    p.distribute ? `\uBC30\uD3EC : ${p.distribute}` : ""
  ].filter(Boolean).join(" / ");
  if (headLine) rows.push(tc({ bf: reg.get({ ...thick, t: "thin" }), row: 1, col: 0, w, h: PRESS_HEAD_H, paras: para(headLine, GONGMUN_TBL_CENTER, ids.pressHead) }));
  const table2 = tbl(rows, w, PRESS_LABEL_H + (headLine ? PRESS_HEAD_H : 0), 1);
  return [`<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table2}</hp:run></hp:p>`, blank()];
}
var PRESS_PEOPLE_RATIO = [6236, 15167, 6081, 5605, 5605, 9003];
var PRESS_PEOPLE_ROW_H = 1800;
function buildPressPeople(dept, people, ids, w, reg) {
  const total = PRESS_PEOPLE_RATIO.reduce((a, b) => a + b, 0);
  const ws = PRESS_PEOPLE_RATIO.map((r) => Math.floor(w * r / total));
  ws[ws.length - 1] += w - ws.reduce((a, b) => a + b, 0);
  const n = people.length, last = n - 1;
  const bf = (label, col, row, rows2 = 1) => reg.get({
    t: row === 0 ? "thick" : "thin",
    b: row + rows2 - 1 === last ? "thick" : "thin",
    l: col === 0 ? "thick" : "thin",
    r: col === ws.length - 1 ? "thick" : "thin",
    fill: label ? "#E6E6E6" : void 0
  });
  const cell2 = (label, col, row, text, rowSpan = 1) => tc({
    bf: bf(label, col, row, rowSpan),
    row,
    col,
    w: ws[col],
    h: PRESS_PEOPLE_ROW_H * rowSpan,
    rowSpan,
    paras: para(text, GONGMUN_TBL_CENTER, label ? ids.pressHead : ids.pressContact)
  });
  const rows = people.map((p, i) => [
    ...i === 0 ? [cell2(true, 0, 0, "\uB2F4\uB2F9 \uBD80\uC11C", n), cell2(false, 1, 0, dept, n)] : [],
    cell2(true, 2, i, p.role ?? "\uB2F4\uB2F9\uC790"),
    cell2(false, 3, i, p.title ?? ""),
    cell2(false, 4, i, p.name ?? ""),
    cell2(false, 5, i, p.phone ?? "")
  ].join(""));
  return tbl(rows, w, PRESS_PEOPLE_ROW_H * n, ws.length);
}
function buildPressContact(g, ids, bodyWidth, reg) {
  const c = g.press?.contact;
  const people = (c?.people ?? []).filter((p) => p.role || p.title || p.name || p.phone);
  if (!c || !c.dept && !c.manager && !c.phone && people.length === 0) return [];
  const w = bodyWidth - 280;
  if (people.length > 0) {
    return [blank(), `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${buildPressPeople(c.dept ?? "", people, ids, w, reg)}</hp:run></hp:p>`];
  }
  const cells = [["\uB2F4\uB2F9 \uBD80\uC11C", c.dept ?? ""], ["\uB2F4\uB2F9\uC790", c.manager ?? ""], ["\uC5F0\uB77D\uCC98", c.phone ?? ""]];
  const labelW = Math.round(w * 0.14);
  const valueW = Math.round(w / 3) - labelW;
  let col = 0;
  const row = cells.flatMap(([label, value], i) => {
    const bf = (first) => reg.get({
      t: "thick",
      b: "thick",
      l: first && i === 0 ? "thick" : "thin",
      r: !first && i === cells.length - 1 ? "thick" : "thin",
      fill: first ? "#E6E6E6" : void 0
    });
    return [
      tc({ bf: bf(true), row: 0, col: col++, w: labelW, h: 1100, paras: para(label, GONGMUN_TBL_CENTER, ids.pressHead) }),
      tc({ bf: bf(false), row: 0, col: col++, w: valueW, h: 1100, paras: para(value, GONGMUN_TBL_CENTER, ids.pressContact) })
    ];
  });
  const table2 = tbl([row.join("")], w, 1100, cells.length * 2);
  return [blank(), `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${table2}</hp:run></hp:p>`];
}

// src/hwpx/gen-section.ts
function generateSecPr(gongmun, page = null) {
  const m = gongmun ? {
    top: mmToHwpunit(gongmun.margins.top),
    bottom: mmToHwpunit(gongmun.margins.bottom),
    left: mmToHwpunit(gongmun.margins.left),
    right: mmToHwpunit(gongmun.margins.right),
    header: 0,
    footer: 0
  } : { top: 8504, bottom: 4252, left: 5670, right: 4252, header: 2835, footer: 2835 };
  if (gongmun) {
    m.header = gongmun.headerFooter;
    m.footer = gongmun.headerFooter;
  }
  const secPr = `<hp:secPr textDirection="HORIZONTAL" spaceColumns="1134" tabStop="8000" outlineShapeIDRef="1" memoShapeIDRef="0" textVerticalWidthHead="0" masterPageCnt="0"><hp:grid lineGrid="0" charGrid="0" wonggojiFormat="0"/><hp:startNum pageStartsOn="BOTH" page="0" pic="0" tbl="0" equation="0"/><hp:visibility hideFirstHeader="0" hideFirstFooter="0" hideFirstMasterPage="0" border="SHOW_ALL" fill="SHOW_ALL" hideFirstPageNum="0" hideFirstEmptyLine="0" showLineNumber="0"/><hp:pagePr landscape="${page?.landscape ?? "WIDELY"}" width="${page?.widthHU ?? A4_W_HU}" height="${page?.heightHU ?? A4_H_HU}" gutterType="LEFT_ONLY"><hp:margin header="${m.header}" footer="${m.footer}" gutter="0" left="${m.left}" right="${m.right}" top="${m.top}" bottom="${m.bottom}"/></hp:pagePr><hp:footNotePr><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/><hp:noteLine length="-1" type="SOLID" width="0.12 mm" color="#000000"/><hp:noteSpacing betweenNotes="283" belowLine="567" aboveLine="850"/><hp:numbering type="CONTINUOUS" newNum="1"/><hp:placement place="EACH_COLUMN" beneathText="0"/></hp:footNotePr><hp:endNotePr><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/><hp:noteLine length="14692344" type="SOLID" width="0.12 mm" color="#000000"/><hp:noteSpacing betweenNotes="0" belowLine="567" aboveLine="850"/><hp:numbering type="CONTINUOUS" newNum="1"/><hp:placement place="END_OF_DOCUMENT" beneathText="0"/></hp:endNotePr></hp:secPr>`;
  const colPr = columnColPrXml(page?.columns ?? 1, page?.columnGap, page?.columnLine);
  const hf = (page?.header ? headerFooterCtrl("header", page.header, 1) : "") + (page?.footer ? headerFooterCtrl("footer", page.footer, 2) : "");
  return secPr + colPr + hf + (gongmun?.pageNumbers ? pageNumCtrl() : "");
}
var SectionOpener = class {
  constructor(gongmun, page = null) {
    this.gongmun = gongmun;
    this.page = page;
  }
  gongmun;
  page;
  pending = true;
  /** 아직 secPr를 나를 첫 문단이 안 나왔는가 */
  get isFirst() {
    return this.pending;
  }
  /** 일반 문단 XML의 첫 run에 secPr 주입 (소비) */
  inject(xml) {
    this.pending = false;
    return xml.replace(
      /<hp:run charPrIDRef="(\d+)">/,
      `<hp:run charPrIDRef="$1">${generateSecPr(this.gongmun, this.page)}`
    );
  }
  /**
   * 표·차트·수식처럼 첫 run에 직접 못 싣는 블록 앞에 secPr 전용 빈 문단을 방출 (소비).
   * 이미 소비됐으면 아무것도 안 한다.
   */
  emitCarrier(paraXmls) {
    if (!this.pending) return;
    this.pending = false;
    const secRun = `<hp:run charPrIDRef="0">${generateSecPr(this.gongmun, this.page)}<hp:t></hp:t></hp:run>`;
    paraXmls.push(`<hp:p paraPrIDRef="0" styleIDRef="0">${secRun}</hp:p>`);
  }
  /** 빈 문서 폴백 — secPr를 실은 빈 단락 XML */
  emptyDoc() {
    this.pending = false;
    return `<hp:p paraPrIDRef="0" styleIDRef="0"><hp:run charPrIDRef="0">${generateSecPr(this.gongmun, this.page)}<hp:t></hp:t></hp:run></hp:p>`;
  }
};
function buildPreamble(blocks, ctx) {
  const { gongmun, dfIds, bfReg, tableStyle, richAssets, gjBodyW } = ctx;
  const preamble = [];
  let hasFrontPages = false;
  let bodyTitled = false;
  if (gongmun?.reportInfo && dfIds) {
    preamble.push(buildReportInfo(gongmun, dfIds));
  }
  if (gongmun?.approval && bfReg) {
    preamble.push(buildApprovalTable(gongmun.approval, bfReg, richAssets ? GJ_CHAR_APPROVAL : GONGMUN_APPROVAL_CHAR));
  }
  if (gongmun?.noticeHead && dfIds) {
    preamble.push(...buildNoticeHead(gongmun));
  }
  if (gongmun?.press && dfIds && bfReg && tableStyle) {
    preamble.push(...buildPressHead(gongmun, dfIds, tableStyle.totalWidth, bfReg));
  }
  const plainTitleIdx = ctx.gaejosik && gongmun && !gongmun.cover ? gaejosikTitleH1(blocks, gongmun) : -1;
  if (plainTitleIdx >= 0) ctx.coverH1Idx = plainTitleIdx;
  if (gongmun && (gongmun.cover || gongmun.toc || plainTitleIdx >= 0)) {
    const h1Idx = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
    let coverTitle = plainTitleIdx >= 0 ? (blocks[plainTitleIdx].text || "").trim() : "";
    const hide = (xml, hideHeader) => gongmun.pageNumbers ? xml.replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl(hideHeader)}`) : xml;
    if (gongmun.cover && h1Idx >= 0) {
      coverTitle = (blocks[h1Idx].text || "").trim();
      const meta = coverMetaBlocks(blocks, h1Idx, gongmun);
      const cover = {
        ...gongmun.cover,
        date: meta.dateText ?? gongmun.cover.date,
        org: meta.org !== void 0 ? (blocks[meta.org].text || "").trim() : gongmun.cover.org
      };
      for (const i of [meta.date, meta.org]) if (i !== void 0) ctx.coverMetaIdxs.add(i);
      const coverPart = buildGaejosikCover(coverTitle, { ...gongmun, cover }, gjBodyW);
      coverPart[0] = hide(coverPart[0], true);
      preamble.push(...coverPart);
      ctx.coverH1Idx = h1Idx;
      hasFrontPages = true;
    }
    ctx.gjChapterIdxs = blocks.map((b, i) => b.type === "heading" && (b.level ?? 1) <= 2 && i !== ctx.coverH1Idx ? i : -1).filter((i) => i >= 0);
    if (gongmun.toc && ctx.gjChapterIdxs.length > 0) {
      const chapters = ctx.gjChapterIdxs.map((i) => stripChapterNumber(blocks[i].text || ""));
      const tocPart = buildGaejosikToc(chapters, gongmun, gjBodyW);
      tocPart[0] = hide(tocPart[0], false);
      preamble.push(...tocPart);
      hasFrontPages = true;
    }
    if (gongmun.bodyTitleBox && coverTitle && (hasFrontPages || plainTitleIdx >= 0)) {
      const box = buildGaejosikBodyTitle(coverTitle, gongmun, gjBodyW, plainTitleIdx < 0);
      preamble.push(hasFrontPages ? box.replace(/^<hp:p /, `<hp:p pageBreak="1" `) : box);
      bodyTitled = true;
    }
  }
  if (ctx.gjSummary && bfReg) {
    const box = buildGaejosikSummary(ctx.gjSummary.plan, ctx.gjSummary.charPrId, bfReg, gjBodyW);
    if (bodyTitled) preamble[preamble.length - 1] += `
  ${box}`;
    else preamble.push(hasFrontPages ? box.replace(/^<hp:p /, `<hp:p pageBreak="1" `) : box);
  }
  if (gongmun && !ctx.gaejosik && ctx.coverH1Idx < 0 && bfReg && (gongmun.preset === "report" || gongmun.preset === "plan" || gongmun.preset === "notice")) {
    ctx.titleBoxH1Idx = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
  } else if (gongmun?.press && ctx.coverH1Idx < 0 && dfIds) {
    ctx.pressH1Idx = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
  }
  if (preamble.length > 0) {
    preamble[0] = ctx.opener.inject(preamble[0].replace(` pageBreak="1"`, ""));
    ctx.pendingPageBreak = hasFrontPages && !preamble[preamble.length - 1].includes(`pageBreak="1"`);
    ctx.pendingNewNum = !!gongmun.pageNumbers && hasFrontPages;
    ctx.paraXmls.push(...preamble);
  }
}
function markedParagraph(marker, content, paraPrId, charPrId, halfEm, mapCharId, styleId = 0) {
  const cid = mapCharId ? mapCharId(charPrId) : charPrId;
  const run = `<hp:run charPrIDRef="${cid}"><hp:t>${escapeTextXml(marker)}<hp:tab width="${Math.round(halfEm)}" leader="0" type="1"/></hp:t></hp:run>`;
  return `<hp:p paraPrIDRef="${paraPrId}" styleIDRef="${styleId}">${run}${generateRuns(content, charPrId, mapCharId)}</hp:p>`;
}
function refParagraph(text, ctx) {
  const m = /^(※|\*(?=\s))\s*/.exec(text);
  const [mk, rest] = m ? [m[1], text.slice(m[0].length)] : ["\u203B", text];
  return markedParagraph(mk, rest, GJ_PARA_CHAM, GJ_CHAR_CHAM, ctx.gongmun.bodyHeight / 2, ctx.chamMap);
}
function renderHeading(block, blockIdx, ctx) {
  const { gongmun, dfIds, tableStyle, bfReg, measured, richAssets, gjBodyW } = ctx;
  if (gongmun && blockIdx === ctx.coverH1Idx) return "";
  if (gongmun && blockIdx === ctx.pressH1Idx && dfIds) {
    const parts = [generateParagraph((block.text || "").trim(), GONGMUN_CENTER, dfIds.pressTitle)];
    for (const s of gongmun.press?.sub ?? []) {
      parts.push(generateParagraph(`- ${s} -`, GONGMUN_CENTER, dfIds.pressSub));
    }
    return parts.join("\n  ");
  }
  if (gongmun && blockIdx === ctx.titleBoxH1Idx && tableStyle && bfReg) {
    return buildTitleBox(
      (block.text || "").trim(),
      measured ? GJ_CHAR_BODY_TITLE : CHAR_H1,
      richAssets ? GJ_CHAR_TITLE_BAR : GONGMUN_TITLE_BAR_CHAR,
      tableStyle.totalWidth,
      bfReg
    );
  }
  if (ctx.gaejosik) {
    const lvl = block.level || 1;
    if (lvl <= 2) {
      const no = ctx.gjChapterIdxs.indexOf(blockIdx);
      ctx.chapterNo = no >= 0 ? no + 1 : ctx.chapterNo + 1;
      return buildGaejosikChapter(ctx.chapterNo, stripChapterNumber(block.text || ""), gongmun, gjBodyW, lvl);
    } else if (lvl === 3) {
      const sec = GJ_SECTION_RE.exec((block.text || "").trim());
      if (sec && ctx.gjChars && bfReg) return buildGaejosikSection(sec[1], sec[2], gjBodyW, bfReg, ctx.gjChars.sectionNum, GJ_CHAR_DAE);
      return markedParagraph(
        "\u25A1",
        block.text || "",
        GONGMUN_LIST_BASE,
        GJ_CHAR_DAE,
        gongmun.bodyHeight / 2,
        (id) => id === CHAR_BOLD ? GJ_CHAR_DAE_BOLD : id
      );
    }
    return markedParagraph(gongmun.bullet2, block.text || "", GONGMUN_LIST_BASE + 1, CHAR_NORMAL, gongmun.bodyHeight / 2);
  }
  const pId = headingParaPrId(block.level || 1);
  const cId = headingCharPrId(block.level || 1);
  const styleId = gongmun ? Math.min(block.level || 1, 4) : 0;
  if (gongmun && (block.level || 1) === 2 && gongmun.h2Marker !== "none") {
    const title = stripChapterNumber(block.text || "");
    const mk = gongmun.h2Marker === "box" ? "\u25A1" : `${++ctx.h2Seq}.`;
    if (mk.length > 2) return generateParagraph(`${mk} ${title}`, pId, cId, void 0, styleId);
    return markedParagraph(mk, title, pId, cId, gongmun.bodyHeight / 2, void 0, styleId);
  }
  return generateParagraph(block.text || "", pId, cId, void 0, styleId);
}
function renderParagraph(block, blockIdx, ctx, prevType = null) {
  const { gongmun, measured, fit, vBase } = ctx;
  if (ctx.images) {
    const { text: rest, urls } = splitImageRefs(block.text || "");
    if (urls.length > 0 && !rest.trim()) {
      const pics = urls.map((u) => {
        const part = ctx.images.take(u);
        return part ? ctx.images.inlinePicXml(part) : null;
      });
      if (pics.every(Boolean)) {
        return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${pics.join("")}</hp:run></hp:p>`;
      }
    }
  }
  const pTrim = (block.text || "").trimStart();
  if (measured && (pTrim.startsWith("\u203B") || /^\*\s/.test(pTrim))) {
    return refParagraph((block.text || "").trim(), ctx);
  }
  if (ctx.gjChars) {
    const t = pTrim.trim();
    if (GJ_CAPTION_RE.test(t)) return generateParagraph(t, GONGMUN_CENTER, ctx.gjChars.caption);
    if (GJ_UNIT_RE.test(t)) return generateParagraph(t, GONGMUN_RIGHT, ctx.gjChars.unit);
  }
  const ctr = gongmun && /^<center>([\s\S]*)<\/center>$/i.exec((block.text || "").trim());
  const rgt = gongmun ? /^<right>([\s\S]*)<\/right>$/i.exec((block.text || "").trim())?.[1] ?? (prevType === "table" && GJ_SOURCE_RE.test(pTrim.trim()) ? pTrim : null) : null;
  if (ctr) return generateParagraph(ctr[1].trim(), GONGMUN_CENTER);
  if (rgt !== null) {
    const t = rgt.trim();
    const isSrc = /^(출처|자료)\s*[::]/.test(t);
    const srcChar = ctx.richAssets ? GJ_CHAR_SRC : GONGMUN_SRC_CHAR;
    const srcBold = ctx.richAssets ? GJ_CHAR_SRC_BOLD : GONGMUN_SRC_CHAR_BOLD;
    const h = isSrc ? srcCaptionPt(gongmun.bodyHeight) : gongmun.bodyHeight;
    const fits = measureTextWidth(t, h, isSrc ? 100 : GONGMUN_BODY_RATIO) <= ctx.gjBodyW + 0.5;
    const paraId = fits ? GONGMUN_RIGHT : GONGMUN_SRC_LEFT;
    if (!isSrc) return generateParagraph(t, paraId);
    return generateParagraph(t, paraId, srcChar, (id) => id === CHAR_BOLD ? srcBold : id);
  }
  return generateParagraph(block.text || "", PARA_NORMAL, CHAR_NORMAL, fit ? variantMapper(fit, blockIdx, vBase) : void 0);
}
function renderCodeBlock(block, blockIdx, ctx) {
  if (ctx.chartParts !== null && (block.lang || "").toLowerCase() === "chart") {
    const fence = parseChartFence(block.text || "");
    if (fence) {
      const partName = `Chart/chart${ctx.chartParts.length + 1}.xml`;
      ctx.chartParts.push({ name: partName, xml: buildChartSpaceXml(fence) });
      const chartEl = buildChartElementXml(partName, fence.widthHu, fence.heightHu, CHART_TABLE_ID_BASE + blockIdx);
      ctx.opener.emitCarrier(ctx.paraXmls);
      return `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}">${chartEl}</hp:run></hp:p>`;
    }
  }
  const codeLines = (block.text || "").split("\n");
  return codeLines.map((line) => generateParagraph(line || " ", PARA_CODE)).join("\n  ");
}
function renderEquation(block, blockIdx, ctx) {
  ctx.opener.emitCarrier(ctx.paraXmls);
  return generateEquationParagraph(block.text || "", blockIdx);
}
function renderBlockquote(block, ctx) {
  if (ctx.measured) {
    const t = (block.text || "").replace(/\n+/g, " ").trim();
    return t ? refParagraph(t, ctx) : "";
  }
  const quoteChar = ctx.theme.hasQuoteOption ? CHAR_QUOTE : CHAR_NORMAL;
  return (block.text || "").split("\n").map((line) => generateParagraph(line, PARA_QUOTE, quoteChar)).join("\n  ");
}
function renderListItem(block, blockIdx, ctx) {
  const { gongmun, gongmunList, measured, fit, vBase, dfIds } = ctx;
  if (gongmun && gongmunList) {
    const info = gongmunList.items.get(blockIdx);
    const depth = info?.depth ?? 0;
    const marker2 = info?.marker ?? "";
    const content = block.text || "";
    if (measured && content.trimStart().startsWith("\u203B")) {
      return refParagraph(content.trim(), ctx);
    }
    if (measured && block.marker === "*") {
      return refParagraph(`* ${content.trim()}`, ctx);
    }
    const listParaPr = marker2 ? info?.indentVariant !== void 0 ? GONGMUN_LIST_VARIANT_BASE + info.indentVariant : GONGMUN_LIST_BASE + depth : GONGMUN_LIST_PLAIN_BASE + depth;
    let listCharPr = gongmun.numbering === "report" && depth === 0 ? CHAR_BOLD : CHAR_NORMAL;
    let mapId = fit ? variantMapper(fit, blockIdx, vBase) : void 0;
    if (measured && depth === 0 && gongmun.numbering !== "standard") {
      listCharPr = GJ_CHAR_DAE;
      mapId = (id) => id === CHAR_BOLD ? GJ_CHAR_DAE_BOLD : id;
    }
    if (gongmun.preset === "press") {
      if (depth === 0) listCharPr = CHAR_NORMAL;
      if (depth >= 2 && dfIds) {
        listCharPr = dfIds.small;
        mapId = void 0;
      }
    }
    const lv = ctx.levelIds?.[depth];
    if (lv) {
      listCharPr = lv.normal;
      mapId = (id) => id === CHAR_BOLD ? lv.bold : id === CHAR_NORMAL ? lv.normal : id;
    }
    return marker2 ? markedParagraph(marker2, content, listParaPr, listCharPr, gongmun.bodyHeight / 2, mapId) : generateParagraph(content, listParaPr, listCharPr, mapId);
  }
  const indent = block.indent || 0;
  let marker;
  if (block.marker) {
    marker = `${block.marker} `;
    ctx.prevWasOrdered = !!block.ordered;
  } else if (block.ordered) {
    ctx.orderedCounters[indent] = (ctx.orderedCounters[indent] || 0) + 1;
    for (const k of Object.keys(ctx.orderedCounters)) {
      if (+k > indent) delete ctx.orderedCounters[+k];
    }
    marker = `${ctx.orderedCounters[indent]}. `;
    ctx.prevWasOrdered = true;
  } else {
    marker = "\xB7 ";
    if (ctx.prevWasOrdered) {
      for (const k of Object.keys(ctx.orderedCounters)) delete ctx.orderedCounters[+k];
    }
    ctx.prevWasOrdered = false;
  }
  const indentPrefix = "  ".repeat(indent);
  const markerRun = `<hp:run charPrIDRef="${CHAR_NORMAL}"><hp:t>${escapeTextXml(indentPrefix + marker)}</hp:t></hp:run>`;
  return `<hp:p paraPrIDRef="${PARA_LIST}" styleIDRef="0">${markerRun}${generateRuns(block.text || "")}</hp:p>`;
}
function renderHr(ctx) {
  return ctx.gongmun ? `<hp:p paraPrIDRef="${PARA_NORMAL}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_NORMAL}"><hp:t></hp:t></hp:run></hp:p>` : `<hp:p paraPrIDRef="0" styleIDRef="0"><hp:run charPrIDRef="0"><hp:t>\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500</hp:t></hp:run></hp:p>`;
}
function renderTable(block, ctx) {
  if (!block.rows) return "";
  ctx.opener.emitCarrier(ctx.paraXmls);
  const rows = ctx.gongmun ? placeTotalRow(block.rows, resolveTotalRow(ctx.gongmun.totalRow, !!ctx.remap)) : block.rows;
  return generateTable(rows, ctx.theme, ctx.tableStyle, ctx.remap, ctx.tableSeq++, ctx.images);
}
function renderHtmlTable(block, ctx) {
  const { tableStyle, bfReg } = ctx;
  const htmlW = tableStyle ? bfReg ? tableStyle.totalWidth - DATA_TABLE_INSET : tableStyle.totalWidth : 44e3;
  const tbl2 = generateHtmlTableXml(block.text || "", ctx.theme, htmlW, tableStyle, ctx.remap, ctx.tableSeq++, ctx.images);
  if (tbl2) {
    ctx.opener.emitCarrier(ctx.paraXmls);
    return `<hp:p paraPrIDRef="${tableStyle && bfReg ? GONGMUN_RIGHT : 0}" styleIDRef="0"><hp:run charPrIDRef="0">${tbl2}</hp:run></hp:p>`;
  }
  const plain3 = (block.text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return plain3 ? generateParagraph(plain3) : "";
}
function appendPostamble(blocks, ctx) {
  const { gongmun, dfIds, bfReg, tableStyle, paraXmls } = ctx;
  if (gongmun?.noticeHead && dfIds) {
    paraXmls.push(...buildNoticeFoot(gongmun));
  }
  if (gongmun?.endMark && paraXmls.length > 0) {
    const lastBlock = [...blocks].reverse().find((b) => (b.text || "").trim() || b.type === "table" && b.rows?.length);
    const lastText = lastBlock && (lastBlock.type === "paragraph" || lastBlock.type === "list_item") ? lastBlock.text || "" : "";
    if (!hasEndMark(lastText)) paraXmls.push(buildEndMark());
  }
  if (gongmun?.press && dfIds && bfReg && tableStyle) {
    paraXmls.push(...buildPressContact(gongmun, dfIds, tableStyle.totalWidth, bfReg));
  }
}
function blocksToSectionXml(blocks, theme, gongmun, gongmunList = gongmun ? precomputeGongmunList(blocks, gongmun) : null, fit = null, chartParts = null, bfReg = null, remap = null, dfIds = null, images = null, page = null, levelIds = null, gjSummary = null, gjChars = null) {
  resetTableIds();
  resetGjTableIds();
  resetExtraTableIds();
  const measured = !!gongmun && usesReportFonts(gongmun.preset);
  const richAssets = !!gongmun && needsGaejosikAssets(gongmun);
  const ctx = {
    theme,
    gongmun,
    gongmunList,
    fit,
    chartParts,
    bfReg,
    remap,
    dfIds,
    images,
    levelIds,
    gjSummary,
    gjChars,
    gaejosik: gongmun?.preset === "gaejosik",
    measured,
    richAssets,
    vBase: charVariantBase(richAssets, !!gongmun),
    // 공문서 표 스타일 — 본문 폭 맞춤 + 실측 정부 양식(헤더 음영·실측 프리셋 맑은 고딕 12pt)
    // bfReg가 있으면 실측 테두리 위계(외곽 0.4/내부 0.12/헤더 이중선)·셀 문단·우측 배치 적용
    tableStyle: gongmun ? {
      totalWidth: mmToHwpunit(210 - gongmun.margins.left - gongmun.margins.right),
      // 표 셀 크기 — 실측: 실측 프리셋 맑은 고딕 12pt(22·23), 비실측도 12pt(11·12,
      // 실결재 지배값 — 본문 크기 셀은 열폭 부족으로 서술 열 세로 신장, v4.0.2 QA)
      charPr: richAssets ? GJ_CHAR_TABLE : GONGMUN_TBL_CHAR,
      boldCharPr: richAssets ? GJ_CHAR_TABLE_BOLD : GONGMUN_TBL_CHAR_BOLD,
      charHeight: richAssets ? gaejosikSizes(gongmun.bodyHeight, gongmun.sizes).table : GONGMUN_TBL_PT,
      headerBf: gongmunTableHeaderBf(richAssets),
      centerParaPr: GONGMUN_CENTER,
      tblCenterParaPr: GONGMUN_TBL_CENTER,
      tblLeftParaPr: GONGMUN_TBL_LEFT,
      bfRegistry: bfReg ?? void 0,
      rightParaPr: GONGMUN_RIGHT
    } : null,
    // 개조식 장식표(표지·목차·장헤더·제목박스) 폭 스케일용 본문폭 — margins 오버라이드 대응
    gjBodyW: gongmun ? gaejosikBodyWidth(gongmun.margins) : GAEJOSIK_BASE_WIDTH,
    chamMap: (id) => id === CHAR_BOLD ? GJ_CHAR_CHAM_BOLD : id,
    opener: new SectionOpener(gongmun, page),
    paraXmls: [],
    // 표 방출 순번 — 생성 성공 여부와 무관하게 '시도' 기준으로 센다. 실패한 표가 이후
    // 표들의 순번을 밀면 앵커 없는 프로필(손편집·구버전)의 table_index 매칭이 어긋난다.
    tableSeq: 0,
    chapterNo: 0,
    h2Seq: 0,
    // h2 말머리 'number' 모드 아라비아 순번 (QA-2)
    coverH1Idx: -1,
    coverMetaIdxs: /* @__PURE__ */ new Set(),
    titleBoxH1Idx: -1,
    pressH1Idx: -1,
    gjChapterIdxs: [],
    pendingPageBreak: false,
    pendingNewNum: false,
    // 순서 있는 목록 카운터 — indent 레벨별 별도 유지. 다른 블록 만나면 해당 레벨 리셋.
    orderedCounters: {},
    prevWasOrdered: false,
    prevBlockType: null
  };
  buildPreamble(blocks, ctx);
  for (let blockIdx = 0; blockIdx < blocks.length; blockIdx++) {
    const block = blocks[blockIdx];
    if (ctx.coverMetaIdxs.has(blockIdx)) continue;
    if (block.type !== "list_item" || !block.ordered) {
      if (ctx.prevWasOrdered) {
        for (const k of Object.keys(ctx.orderedCounters)) delete ctx.orderedCounters[+k];
      }
      ctx.prevWasOrdered = false;
    }
    let xml = "";
    const prevType = ctx.prevBlockType;
    ctx.prevBlockType = block.type;
    switch (block.type) {
      case "heading":
        xml = renderHeading(block, blockIdx, ctx);
        break;
      case "paragraph":
        xml = renderParagraph(block, blockIdx, ctx, prevType);
        break;
      case "code_block":
        xml = renderCodeBlock(block, blockIdx, ctx);
        break;
      case "equation":
        xml = renderEquation(block, blockIdx, ctx);
        break;
      case "blockquote":
        xml = blockIdx === ctx.gjSummary?.plan.quoteIdx ? "" : renderBlockquote(block, ctx);
        break;
      case "list_item":
        xml = renderListItem(block, blockIdx, ctx);
        break;
      case "hr":
        xml = renderHr(ctx);
        break;
      case "table":
        xml = renderTable(block, ctx);
        break;
      case "html_table":
        xml = renderHtmlTable(block, ctx);
        break;
    }
    if (!xml) continue;
    if (ctx.opener.isFirst && block.type !== "table") {
      xml = ctx.opener.inject(xml);
    }
    if (ctx.pendingPageBreak) {
      xml = xml.replace(/^<hp:p /, `<hp:p pageBreak="1" `);
      ctx.pendingPageBreak = false;
    }
    if (ctx.pendingNewNum) {
      xml = xml.replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${newPageNumCtrl(1)}`);
      ctx.pendingNewNum = false;
    }
    ctx.paraXmls.push(xml);
  }
  appendPostamble(blocks, ctx);
  if (ctx.paraXmls.length === 0) {
    ctx.paraXmls.push(ctx.opener.emptyDoc());
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hs:sec xmlns:hs="${NS_SECTION}" xmlns:hp="${NS_PARA}">
  ${ctx.paraXmls.join("\n  ")}
</hs:sec>`;
}

// src/hwpx/gen-levels.ts
function levelDepths(g) {
  return g.levels ? Object.keys(g.levels).map(Number).sort((a, b) => a - b) : [];
}
function levelFontFaces(g) {
  const out = [];
  for (const d of levelDepths(g)) {
    const f = g.levels[d].font;
    if (f && !out.includes(f)) out.push(f);
  }
  return out;
}
function levelCharIds(g, base) {
  const depths = levelDepths(g);
  if (depths.length === 0) return null;
  const ids = {};
  depths.forEach((d, i) => {
    ids[d] = { normal: base + i * 2, bold: base + i * 2 + 1 };
  });
  return ids;
}
function levelCharPrXmls(g, base, fontBase, bodyFontId) {
  const ids = levelCharIds(g, base);
  if (!ids) return [];
  const faces = levelFontFaces(g);
  const out = [];
  for (const d of levelDepths(g)) {
    const st = g.levels[d];
    const fontId = st.font ? fontBase + faces.indexOf(st.font) : bodyFontId;
    out.push(charPr(ids[d].normal, st.height, st.bold, false, fontId, void 0, GONGMUN_BODY_RATIO, fontId));
    out.push(charPr(ids[d].bold, st.height, true, false, fontId, void 0, GONGMUN_BODY_RATIO, fontId));
  }
  return out;
}

// src/hwpx/style-registry.ts
var StyleRegistry = class {
  /**
   * @param charBase  첫 charPr id (정적 charPr 블록 다음)
   * @param paraBase  첫 paraPr id
   * @param fontBase  첫 append 글꼴 id (정적 fontface 다음 — HANGUL·LATIN에만 append)
   * @param staticFonts 정적 fontface 목록 (id 순) — 같은 이름이면 정적 id 재사용
   */
  constructor(charBase, paraBase, fontBase, staticFonts = []) {
    this.charBase = charBase;
    this.paraBase = paraBase;
    this.fontBase = fontBase;
    staticFonts.forEach((f, i) => {
      if (!this.fonts.has(f)) this.fonts.set(f, i);
    });
  }
  charBase;
  paraBase;
  fontBase;
  chars = /* @__PURE__ */ new Map();
  charXmls = [];
  paras = /* @__PURE__ */ new Map();
  paraXmls = [];
  fonts = /* @__PURE__ */ new Map();
  fontList = [];
  font(face) {
    const hit = this.fonts.get(face);
    if (hit !== void 0) return hit;
    const id = this.fontBase + this.fontList.length;
    this.fonts.set(face, id);
    this.fontList.push(face);
    return id;
  }
  char(spec) {
    const key = `${spec.font}|${spec.pt}|${spec.bold ? 1 : 0}|${spec.italic ? 1 : 0}|${spec.ratio ?? 100}|${spec.spacing ?? 0}|${spec.color ?? "#000000"}`;
    const hit = this.chars.get(key);
    if (hit !== void 0) return hit;
    const id = this.charBase + this.charXmls.length;
    const fontId = this.font(spec.font);
    this.charXmls.push(charPr(id, Math.round(spec.pt * 100), !!spec.bold, !!spec.italic, fontId, spec.color ?? "#000000", spec.ratio ?? 100, fontId, spec.spacing ?? 0));
    this.chars.set(key, id);
    return id;
  }
  para(spec) {
    const key = `${spec.align ?? "JUSTIFY"}|${spec.left ?? 0}|${spec.right ?? 0}|${spec.indent ?? 0}|${spec.before ?? 0}|${spec.after ?? 0}|${spec.lineSp ?? 160}|${spec.keepWithNext ? 1 : 0}|${spec.keepWord === false ? 0 : 1}|${spec.autoTab ? 1 : 0}|${spec.widowOrphan ? 1 : 0}`;
    const hit = this.paras.get(key);
    if (hit !== void 0) return hit;
    const id = this.paraBase + this.paraXmls.length;
    this.paraXmls.push(paraPr(id, {
      align: spec.align ?? "JUSTIFY",
      left: spec.left ?? 0,
      right: spec.right ?? 0,
      indent: spec.indent ?? 0,
      spaceBefore: spec.before ?? 0,
      spaceAfter: spec.after ?? 0,
      lineSpacing: spec.lineSp ?? 160,
      keepWithNext: !!spec.keepWithNext,
      keepWord: spec.keepWord !== false,
      autoTab: !!spec.autoTab,
      widowOrphan: !!spec.widowOrphan
    }));
    this.paras.set(key, id);
    return id;
  }
  get charPrXmls() {
    return this.charXmls;
  }
  get paraPrXmls() {
    return this.paraXmls;
  }
  /** append 글꼴(정적 목록 제외) — fontBase부터 순서대로 */
  get extraFonts() {
    return this.fontList;
  }
};
function inlineMapper(reg, base, emphasisColor) {
  const norm = reg.char({ font: base.font, pt: base.pt, bold: base.bold, ratio: base.ratio, spacing: base.spacing, color: base.color });
  const emColor = emphasisColor ?? base.color;
  return (id) => {
    if (id === CHAR_BOLD) return reg.char({ font: base.font, pt: base.pt, bold: true, ratio: base.ratio, spacing: base.spacing, color: emColor });
    if (id === CHAR_ITALIC) return reg.char({ font: base.font, pt: base.pt, bold: base.bold, italic: true, ratio: base.ratio, spacing: base.spacing, color: base.color });
    if (id === CHAR_BOLD_ITALIC) return reg.char({ font: base.font, pt: base.pt, bold: true, italic: true, ratio: base.ratio, spacing: base.spacing, color: emColor });
    if (id === CHAR_NORMAL) return norm;
    return id;
  };
}

// src/hwpx/gongmun-scheme.ts
var SEOUL_FRAME = {
  font: "\uAD74\uB9BC\uCCB4",
  titleFont: "HY\uD5E4\uB4DC\uB77C\uC778M",
  titlePt: 25,
  contactFont: "\uD734\uBA3C\uBA85\uC870",
  contactPt: 12,
  summaryFont: "\uD55C\uCEF4\uB3CB\uC6C0",
  summaryPt: 15,
  summaryFill: "#DFE6F7"
};
var SEOUL_TABLE = { font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 12, headerFill: "#DFE6F7", labelFill: "#F2F2F2" };
function gaejosikMarkerOf(bullet2) {
  return (depth) => depth === 0 ? "\u25A1" : depth === 1 ? bullet2 : depth === 2 ? "-" : "\u318D";
}
function seoulGaejosikScheme(bodyPt = 15, lineSp = 180, bullet2 = "\u3147") {
  const d = bodyPt - 15;
  const lv = (font, pt, bold, leadTa, extra = {}) => ({ font, pt: pt + d, bold, leadTa, ...extra });
  return {
    kind: "gaejosik",
    lineSp,
    body: lv("\uD55C\uCEF4\uB3CB\uC6C0", 15, false, 0),
    levels: [
      lv("HY\uACAC\uACE0\uB515", 17, true, 0, { oneLine: true, keepWithNext: true, blankBefore: true }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 15, true, 1),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 3),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 4),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 5),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 6),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 7),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 8)
    ],
    // ※·출처는 본문보다 작게(실측 14~15 혼재, 실무자 요청으로 13 — 한 단계 아래로 확실히 구분)
    ref: lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 0),
    sub: lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 2),
    attach: lv("\uD55C\uCEF4\uB3CB\uC6C0", 15, false, 0),
    chapter: lv("HY\uD5E4\uB4DC\uB77C\uC778M", 20, false, 0, { oneLine: true, keepWithNext: true }),
    marker: gaejosikMarkerOf(bullet2),
    table: { ...SEOUL_TABLE, pt: SEOUL_TABLE.pt + d },
    frame: SEOUL_FRAME,
    blankBetweenTop: false
  };
}
var MINISTRY_FRAME = {
  font: "\uD568\uCD08\uB86C\uBC14\uD0D5",
  titleFont: "HY\uD5E4\uB4DC\uB77C\uC778M",
  titlePt: 32,
  contactFont: "\uD568\uCD08\uB86C\uBC14\uD0D5",
  contactPt: 12,
  summaryFont: "\uD568\uCD08\uB86C\uBC14\uD0D5",
  summaryPt: 13,
  summaryFill: "#FFF7CC"
};
function ministryScheme(bodyPt = 15, lineSp = 145) {
  const d = bodyPt - 15;
  const lv = (font, pt, bold, leadTa, extra = {}) => ({ font, pt: pt + d, bold, leadTa, ...extra });
  return {
    kind: "gaejosik",
    lineSp,
    body: lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 0),
    levels: [
      // □ 는 한 줄 강제 안 함 — 실측 □ 문장의 절반이 두 줄(pg3·pg6). 앞 빈 줄은 스킴 공통 로직(BOX_BLANK_HU)
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 0, { keepWithNext: true, blankBefore: true }),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 1),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 3),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 4),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 5),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 6),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 7),
      lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 8)
    ],
    // * 각주 — 맑은 고딕 12(n=124), 선두 4칸 공백 ≈ ㅇ 본문 시작(x80)에 맞춘다
    ref: lv("\uB9D1\uC740 \uACE0\uB515", 12, false, 3),
    sub: lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 2),
    attach: lv("\uD568\uCD08\uB86C\uBC14\uD0D5", 15, false, 0),
    chapter: lv("HY\uD5E4\uB4DC\uB77C\uC778M", 16, false, 0, { oneLine: true, keepWithNext: true }),
    marker: (depth) => depth === 0 ? "\u25A1" : depth === 1 ? "\u3147" : depth === 2 ? "-" : "\u318D",
    table: { font: "\uB9D1\uC740 \uACE0\uB515", pt: 12 + d, headerFill: "#DFE6F7", labelFill: "#F2F2F2" },
    frame: MINISTRY_FRAME,
    blankBetweenTop: false
  };
}
var BANGCHIM_FRAME = {
  font: "\uD55C\uCEF4\uB3CB\uC6C0",
  titleFont: "HY\uD5E4\uB4DC\uB77C\uC778M",
  titlePt: 26,
  contactFont: "\uD734\uBA3C\uBA85\uC870",
  contactPt: 12,
  summaryFont: "\uD55C\uCEF4\uB3CB\uC6C0",
  summaryPt: 15,
  summaryFill: "#DFE6F7",
  // 간이기안 표지 — 방침서 16건: 문서정보 굴림체(16건) 이름칸 10 굵게(11건)·값칸 9, 결재선 굴림체 9(15건 중 11)·8,
  // 제목 띠 그라데이션 #3057B9→#A0B4E6(15건) 높이 663(11건), 날짜 HY견명조 21b(13건), 기관 HY헤드라인M 26b(11건), 부서 HY견명조 22(14건 중 12)
  cover: {
    infoFont: "\uAD74\uB9BC\uCCB4",
    infoLabelPt: 10,
    infoValuePt: 9,
    approvalPt: 9,
    bar: { gradient: ["#3057B9", "#A0B4E6"], h: 663 },
    date: { font: "HY\uACAC\uBA85\uC870", pt: 21, bold: true },
    org: { font: "HY\uD5E4\uB4DC\uB77C\uC778M", pt: 26, bold: true },
    // 부서 자간 20%(12건 중 8 — 10·0·-10 은 1~2건)
    dept: { font: "HY\uACAC\uBA85\uC870", pt: 22, bold: false, spacing: 20 },
    // 줄간격 — 문서정보 160(16건)·결재선 130(16건)·제목 120(최다 5건)·날짜 170(11)·기관 170(12)·부서 190(11)
    lineSp: { info: 160, approval: 130, title: 120, date: 170, org: 170, dept: 190 }
  }
};
function seoulBangchimScheme(bodyPt = 15, lineSp = 190) {
  const d = bodyPt - 15;
  const lv = (font, pt, bold, leadTa, extra = {}) => ({ font, pt: pt + d, bold, leadTa, ...extra });
  return {
    kind: "gaejosik",
    lineSp,
    body: lv("HY\uACAC\uACE0\uB515", 16, true, 0),
    levels: [
      lv("HY\uACAC\uACE0\uB515", 17, false, 0, { oneLine: true, keepWithNext: true, blankBefore: true }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 15, true, 1),
      lv("\uD734\uBA3C\uBA85\uC870", 14, false, 3),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 4, { align: "LEFT", lineSp: 180 }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 5, { align: "LEFT", lineSp: 180 }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 6, { align: "LEFT", lineSp: 180 }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 7, { align: "LEFT", lineSp: 180 }),
      lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 8, { align: "LEFT", lineSp: 180 })
    ],
    ref: lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 0, { align: "LEFT" }),
    sub: lv("\uD55C\uCEF4\uB3CB\uC6C0", 13, false, 2),
    attach: lv("\uD55C\uCEF4\uB3CB\uC6C0", 15, true, 0),
    chapter: lv("HY\uACAC\uACE0\uB515", 20, false, 0, { oneLine: true, keepWithNext: true }),
    marker: (depth) => depth === 0 ? "\u25A1" : depth === 1 ? "\u3147" : depth === 2 ? "-" : "\u25B8",
    table: { ...SEOUL_TABLE, pt: SEOUL_TABLE.pt + d },
    frame: BANGCHIM_FRAME,
    blankBetweenTop: false
  };
}
function bangchimNumbered(s) {
  const levels = s.levels.map((l) => ({ ...l }));
  levels[2] = { ...levels[2], leadTa: 2 };
  levels[3] = { ...levels[2], leadTa: 4 };
  return { ...s, levels, marker: (depth, n) => depth >= 2 ? "-" : s.marker(depth, n) };
}
function seoulLegalScheme(bodyFont = "\uAD74\uB9BC\uCCB4", bodyPt = 12, lineSp = 160) {
  const lv = (leadTa, extra = {}) => ({ font: bodyFont, pt: bodyPt, bold: false, leadTa, ...extra });
  return {
    kind: "legal",
    lineSp,
    body: lv(0),
    levels: [0, 2, 4, 6, 8, 10, 12, 14].map((t) => lv(t)),
    ref: lv(0),
    sub: lv(2),
    attach: lv(0),
    chapter: { font: bodyFont, pt: bodyPt + 2, bold: true, leadTa: 0, keepWithNext: true },
    marker: (depth, n) => standardMarker(depth, n),
    table: { ...SEOUL_TABLE, pt: Math.min(SEOUL_TABLE.pt, bodyPt) },
    frame: SEOUL_FRAME,
    blankBetweenTop: false
  };
}
function applySchemeOverrides(s, g) {
  const out = { ...s, levels: s.levels.map((l) => ({ ...l })), body: { ...s.body }, ref: { ...s.ref }, table: { ...s.table } };
  if (g.agency?.refPt) out.ref.pt = g.agency.refPt;
  if (g.agency?.table) {
    if (g.agency.table.pt) out.table.pt = g.agency.table.pt;
    out.table.headerFill = g.agency.table.headerFill;
  }
  if (g.fonts.heading) {
    out.levels[0].font = g.fonts.heading;
    out.chapter = { ...out.chapter, font: g.fonts.heading };
  }
  if (g.fonts.body) {
    out.body.font = g.fonts.body;
    if (s.kind === "legal") for (const l of out.levels) l.font = g.fonts.body;
    else out.levels[1].font = g.fonts.body;
  }
  if (g.fonts.ref) out.ref.font = g.fonts.ref;
  if (g.fonts.table) out.table.font = g.fonts.table;
  if (g.levels) {
    for (const [k, st] of Object.entries(g.levels)) {
      const l = out.levels[Number(k)];
      if (!l) continue;
      if (st.font) l.font = st.font;
      if (st.height !== g.bodyHeight) l.pt = st.height / 100;
      l.bold = st.bold;
    }
  }
  return out;
}
function taHu(pt) {
  return Math.round(pt * 50);
}
function pickScheme(g, bodyHasBoxMarkers, numbered = false) {
  if (g.preset === "bangchim") {
    const s = seoulBangchimScheme(g.bodyPtExplicit ? g.bodyHeight / 100 : 15, g.lineSpacingExplicit ? g.lineSpacing : 190);
    return applySchemeOverrides(numbered ? bangchimNumbered(s) : s, g);
  }
  if (g.preset === "ministry") {
    return applySchemeOverrides(ministryScheme(g.bodyPtExplicit ? g.bodyHeight / 100 : 15, g.lineSpacingExplicit ? g.lineSpacing : 145), g);
  }
  const gaejosik = g.numbering !== "standard" || bodyHasBoxMarkers;
  const base = gaejosik ? seoulGaejosikScheme(g.bodyPtExplicit ? g.bodyHeight / 100 : 15, g.lineSpacingExplicit ? g.lineSpacing : 180, g.bullet2) : seoulLegalScheme(g.fonts.body ?? (g.bodyFontExplicit ? g.bodyFont === "gothic" ? "\uB9D1\uC740 \uACE0\uB515" : "\uD568\uCD08\uB86C\uBC14\uD0D5" : "\uAD74\uB9BC\uCCB4"), g.bodyPtExplicit ? g.bodyHeight / 100 : 12, g.lineSpacingExplicit ? g.lineSpacing : 160);
  return applySchemeOverrides(base, g);
}

// src/hwpx/outline.ts
var BOX_MARKERS = {
  "\u25A1": 0,
  "\u25A0": 0,
  "\u2751": 0,
  "\u274F": 0,
  "\u3141": 0,
  "\u25CB": 1,
  "\u3147": 1,
  "\u25E6": 1,
  "\u25CF": 1,
  "\u274D": 1,
  "\u25CE": 1,
  "-": 2,
  "\u2013": 2,
  "\u2015": 2,
  "\u2014": 2,
  "\u3161": 2,
  "\u2023": 2,
  "\u25AA": 2,
  "\u25AB": 2,
  "\u318D": 3,
  "\xB7": 3,
  "\u2022": 3,
  "\u2219": 3
};
var LEGAL_RE = /^(\d{1,2}\.|[가-힣]\.|\d{1,2}\)|[가-힣]\)|\(\d{1,2}\)|\([가-힣]\)|[①-⑳]|[㉮-㉻])\s+/u;
var KEEP_MARKERS = { "\u21D2": 0, "\u21B3": 1, "\u261E": 0, "\u25B8": 3 };
var KEEP_RE = /^([❶-❿➊-➓⇒↳☞▸])\s*/u;
var BOX_RE = /^([□■❑❏ㅁ○ㅇ◦●❍◎\-–―—ㅡ‣▪▫ㆍ·•∙])\s+/u;
var BOX_TIGHT_RE = /^([□■ㅇ○])(?=[「『‘“(（[【])/u;
var REF_RE = /^(※|＊|\*(?=\s))\s*/u;
var BUNIM_RE = /^붙\s*임(?:\s|:|$)/;
var SOURCE_RE = /^(출처|자료|근거|참고)\s*[:：]/;
var CHAPTER_LABEL_RE = /^([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]+|\d{1,2}|[가-하])[.)]\s+/u;
var LAW_CODE_RE = /((?:법률|기본법|특별법|법|령|규칙|조례|규정|고시|훈령|예규|지침)[」』]?)\s*\((\d{5,8})\)/gu;
function stripLawCodes(text) {
  return text.replace(LAW_CODE_RE, "$1").replace(/[,，]?\s*\(?\bDT_[A-Z0-9_]+\)?/g, "").replace(/\s*\((?:법정동|행정동|시군구|지역)?\s*코드\s*[\d-]+\)/g, "").replace(/[,，]\s*[가-힣A-Za-z·]*\s*MCP\s*(?:조회|호출|응답)(?=\s*(?:[),，.;]|$))/gm, "").replace(/\s*\(\s*[가-힣A-Za-z·]*\s*MCP\s*(?:조회|호출|응답)\s*\)/g, "").replace(/\s+([,，.])/g, "$1").replace(/[,，]\s*$/g, "").replace(/ {2,}/g, " ").trim();
}
function legalMarkerDepth(marker) {
  if (/^\d{1,2}\.$/.test(marker)) return 0;
  if (/^[가-힣]\.$/.test(marker)) return 1;
  if (/^\d{1,2}\)$/.test(marker)) return 2;
  if (/^[가-힣]\)$/.test(marker)) return 3;
  if (/^\(\d{1,2}\)$/.test(marker)) return 4;
  if (/^\([가-힣]\)$/.test(marker)) return 5;
  if (/^[①-⑳]$/u.test(marker)) return 6;
  return 7;
}
function parseLeadingMarker(text, keepMarkers = false) {
  const t = text.replace(/^[\s　]+/, "").replace(/^\\(?=-\s)/, "").replace(/^(\d{1,2})\\(?=[.)]\s)/, "$1").replace(/^(\*\*|__)([□■ㅇ○◦●❍◎▸※-])\1(?=\s|$)/u, "$2").replace(/^(\*\*|__)([□■ㅇ○◦●❍◎▸※-])\s*(?=\S)/u, "$2 $1");
  const ref = REF_RE.exec(t);
  if (ref) return { kind: "ref", depth: 0, marker: ref[1], rest: t.slice(ref[0].length).trim() };
  if (keepMarkers) {
    const keep = KEEP_RE.exec(t);
    if (keep) return { kind: "keep", depth: KEEP_MARKERS[keep[1]] ?? 0, marker: keep[1], rest: t.slice(keep[0].length).trim() };
  }
  const box = BOX_RE.exec(t) ?? BOX_TIGHT_RE.exec(t);
  if (box) return { kind: "box", depth: BOX_MARKERS[box[1]] ?? 3, marker: box[1], rest: t.slice(box[0].length).trim() };
  const legal = LEGAL_RE.exec(t);
  if (legal) return { kind: "legal", depth: legalMarkerDepth(legal[1]), marker: legal[1], rest: t.slice(legal[0].length).trim() };
  return { kind: null, depth: 0, marker: "", rest: t };
}
function numberClass(marker) {
  return marker.replace(/\d{1,2}/, "1").replace(/[가-힣]/, "\uAC00").replace(/[①-⑳]/u, "\u2460").replace(/[㉮-㉻]/u, "\u326E");
}
function numberRanks(blocks) {
  const order = [];
  for (const b of blocks) {
    if (b.type !== "list_item" && b.type !== "paragraph") continue;
    const lm = parseLeadingMarker((b.text ?? "").trim());
    if (lm.kind === "box" && lm.depth <= 1) return null;
    const m = b.type === "list_item" && b.ordered ? b.marker : lm.kind === "legal" ? lm.marker : null;
    if (m && !order.includes(numberClass(m))) order.push(numberClass(m));
  }
  return order.length >= 2 ? new Map(order.map((c, i) => [c, i])) : null;
}
function buildOutline(blocks, opts) {
  const nodes = [];
  let title = null;
  let chapters = 0;
  let headingDepth = -1;
  let lastItemDepth = -1;
  let seenBody = false;
  let hasBoxMarkers = false;
  let listBase = -1;
  let listIndent = 0;
  let lastExplicitDepth = -1;
  const pushItem = (depth, text, legalMarker, fromHeading = false, marker, explicit = true) => {
    nodes.push({ kind: "item", depth, text, ...legalMarker ? { legalMarker } : {}, ...fromHeading ? { fromHeading: true } : {}, ...marker ? { marker } : {} });
    lastItemDepth = depth;
    seenBody = true;
    if (explicit) {
      lastExplicitDepth = depth;
      listBase = -1;
    }
  };
  const keep = !!opts.keepMarkers;
  const ranks = opts.numbered ? numberRanks(blocks) : null;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    switch (b.type) {
      case "heading": {
        const lvl = b.level ?? 1;
        const raw = stripLawCodes((b.text ?? "").trim());
        if (lvl === 1 && title === null && opts.consumeTitle) {
          title = stripChapterNumber(raw) || raw;
          break;
        }
        if (lvl <= 2) {
          const label = CHAPTER_LABEL_RE.exec(raw)?.[1];
          nodes.push({ kind: "chapter", text: stripChapterNumber(raw) || raw, index: ++chapters, ...label ? { label } : {} });
          lastExplicitDepth = -1;
          listBase = -1;
          headingDepth = opts.gaejosik ? -1 : 0;
          lastItemDepth = opts.gaejosik ? -1 : 0;
          seenBody = true;
          break;
        }
        if (opts.headingFrames) {
          const lm2 = parseLeadingMarker(raw, keep);
          nodes.push({ kind: "heading", level: lvl, text: lm2.kind === "legal" || lm2.kind === "keep" ? lm2.rest : raw });
          lastItemDepth = -1;
          lastExplicitDepth = -1;
          listBase = -1;
          seenBody = true;
          break;
        }
        const depth = Math.min(lvl - 3, 7);
        const lm = parseLeadingMarker(raw);
        pushItem(depth, lm.kind ? lm.rest : raw, void 0, true);
        headingDepth = depth;
        break;
      }
      case "list_item": {
        const text = stripLawCodes((b.text ?? "").trim());
        const lm = parseLeadingMarker(text, keep);
        if (SOURCE_RE.test(lm.kind === "box" || lm.kind === "legal" ? lm.rest : text)) {
          nodes.push({ kind: "ref", depth: lastItemDepth + 1, text: lm.kind ? lm.rest : text });
          break;
        }
        if (b.marker === "*" && !/^\*/.test(text) && opts.gaejosik) {
          nodes.push({ kind: "ref", depth: lastItemDepth + 1, text });
          break;
        }
        if (lm.kind === "ref") {
          nodes.push({ kind: "ref", depth: lastItemDepth + 1, text: lm.rest });
          break;
        }
        if (ranks && b.ordered && b.marker) {
          pushItem(Math.min(ranks.get(numberClass(b.marker)) ?? 0, 7), text, void 0, false, b.marker);
          break;
        }
        if (lm.kind === "box") {
          hasBoxMarkers = true;
          pushItem(lm.depth, lm.rest);
          break;
        }
        if (lm.kind === "keep") {
          pushItem(lm.depth, lm.rest, void 0, false, lm.marker);
          break;
        }
        if (lm.kind === "legal" && opts.gaejosik) {
          pushItem(Math.max(lastItemDepth, 0), lm.rest, lm.marker);
          break;
        }
        let base = headingDepth >= 0 ? headingDepth + 1 : 0;
        let indent = b.indent ?? 0;
        if (opts.headingFrames || opts.listUnderMarker) {
          if (listBase < 0) {
            listBase = lastExplicitDepth + 1;
            listIndent = lastExplicitDepth >= 0 ? indent : 0;
          }
          base = listBase;
          indent = Math.max(0, indent - listIndent);
        }
        pushItem(Math.min(base + indent, 7), lm.kind === "legal" ? lm.rest : text, void 0, false, void 0, false);
        break;
      }
      case "paragraph": {
        const text = stripLawCodes((b.text ?? "").trim()).replace(/^\*\*(붙\s*임[^*]*)\*\*$/, "$1");
        if (!text) break;
        if (BUNIM_RE.test(text) || nodes.length && nodes[nodes.length - 1].kind === "attach" && /^\s/.test(b.text ?? "")) {
          nodes.push({ kind: "attach", text: b.text ?? "" });
          break;
        }
        const ctr = /^<center>([\s\S]*)<\/center>$/i.exec(text);
        if (ctr) {
          nodes.push({ kind: "para", depth: 0, text: ctr[1].trim(), align: "CENTER" });
          break;
        }
        const rgt = /^<right>([\s\S]*)<\/right>$/i.exec(text);
        if (rgt) {
          nodes.push({ kind: "para", depth: 0, text: rgt[1].trim(), align: "RIGHT" });
          break;
        }
        const lm = parseLeadingMarker(text, keep);
        if (lm.kind === "ref") {
          nodes.push({ kind: "ref", depth: lastItemDepth + 1, text: lm.rest });
          break;
        }
        if (SOURCE_RE.test(lm.kind ? lm.rest : text)) {
          nodes.push({ kind: "ref", depth: lastItemDepth + 1, text: lm.kind ? lm.rest : text });
          break;
        }
        if (lm.kind === "box") {
          hasBoxMarkers = true;
          pushItem(lm.depth, lm.rest);
          break;
        }
        if (lm.kind === "keep") {
          pushItem(lm.depth, lm.rest, void 0, false, lm.marker);
          break;
        }
        if (lm.kind === "legal") {
          if (ranks) pushItem(Math.min(ranks.get(numberClass(lm.marker)) ?? 0, 7), lm.rest, void 0, false, lm.marker);
          else if (opts.gaejosik) pushItem(Math.max(lastItemDepth, 0), lm.rest, lm.marker);
          else pushItem(lm.depth, lm.rest);
          break;
        }
        nodes.push({ kind: "para", depth: 0, text });
        seenBody = true;
        lastExplicitDepth = -1;
        listBase = -1;
        break;
      }
      case "blockquote": {
        const lines = stripLawCodes(b.text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
        if (!lines.length) break;
        if (opts.quoteBox || opts.summaryFromQuote && !seenBody) nodes.push({ kind: "summary", text: lines.join("\n") });
        else nodes.push({ kind: "ref", depth: lastItemDepth + 1, text: lines.join(" ").replace(/^※\s*/, "") });
        break;
      }
      default:
        nodes.push({ kind: "block", depth: lastItemDepth, block: b });
        seenBody = true;
    }
  }
  return { title, nodes, hasBoxMarkers, numbered: !!ranks, chapters };
}

// src/hwpx/gen-marker.ts
function markerLayout(font, pt, leadTa, marker) {
  const left = leadTa * taHu(pt);
  if (!marker) return { left, hang: 0, markerW: 0 };
  const markerW = Math.round(measureTextWidth(marker, pt * 100, 100, { faceClass: faceClassForGen(font) }));
  return { left, hang: markerW + taHu(pt), markerW };
}
function markerRunXml(marker, charPr2, lay) {
  return `<hp:run charPrIDRef="${charPr2}"><hp:t>${escapeTextXml(marker)}<hp:tab width="${lay.hang - lay.markerW}" leader="0" type="1"/></hp:t></hp:run>`;
}

// src/hwpx/gen-frame-ministry.ts
var MINISTRY = {
  blue: "#0000FF",
  headFont: "HY\uD5E4\uB4DC\uB77C\uC778M",
  bandFont: "HY\uC911\uACE0\uB515",
  bodyFont: "\uD568\uCD08\uB86C\uBC14\uD0D5",
  refFont: "\uB9D1\uC740 \uACE0\uB515",
  cover: { barDark: "#0C3DCA", barLight: "#0A33A9", barH: 590, titleH: 9500, titlePt: 32, datePt: 24, labelW: 7470, labelH: 2240, labelPt: 14 },
  toc: { labelPt: 24, labelColor: "#000080", chapterPt: 17, subPt: 15, border: ["0.7 mm", "#999999"] },
  // 원본은 위·아래 #D6EAFE·가운데 흰 3색 그라데이션 — 한글 gradation 은 2색만 안전(gen-ids)해서 위→아래 2색으로
  chapter: { h: 2650, pt: 16, fill: ["#D6EAFE", "#FFFFFF"], line: ["0.5 mm", "#0000FF", "DOUBLE_SLIM"] },
  section: { numW: 2970, h: 2340, pt: 15, fill: "#3057B9", border: ["0.4 mm", "#000000"], underline: ["0.5 mm", "#000000"] },
  subhead: { h: 2410, pt: 15, fill: "#203A7B" },
  item: { h: 2350, pt: 15, fill: "#E8F7FC", line: ["0.4 mm", "#00ACFF"] },
  summary: { fill: "#FFF7CC", pt: 13, refPt: 11 },
  attach: { labelW: 6130, gap: 590, h: 2630, pt: 16, fill: "#0066FF", thick: ["0.4 mm", "#000000"] }
};
var NONE = "none";
var KEYWORD_RE = /^(\([^()\n]{1,24}\)|\[[^[\]\n]{1,24}\])\s*/u;
function ministryRuns(marker, text, ctx, base, keywordColor, emphasisColor) {
  const { reg } = ctx;
  const baseId = reg.char(base);
  const mapper = inlineMapper(reg, base, emphasisColor);
  let out = marker ? `<hp:run charPrIDRef="${baseId}"><hp:t>${escapeTextXml(marker + " ")}</hp:t></hp:run>` : "";
  const m = KEYWORD_RE.exec(text);
  if (m) {
    const kw = reg.char({ ...base, bold: true, color: keywordColor ?? base.color });
    out += `<hp:run charPrIDRef="${kw}"><hp:t>${escapeTextXml(m[1] + " ")}</hp:t></hp:run>`;
    text = text.slice(m[0].length);
  }
  return out + generateRuns(text, baseId, mapper);
}
function plain(text) {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}
function textW(text, font, pt) {
  return measureTextWidth(text, pt * 100, 100, { faceClass: faceClassForGen(font) });
}
function buildMinistryCover(inp, ctx) {
  const { reg, bf } = ctx;
  const c = MINISTRY.cover;
  const out = [];
  const blank2 = (pt = 15) => para("", reg.para({ align: "LEFT", lineSp: 145 }), reg.char({ font: MINISTRY.bodyFont, pt }));
  const center = reg.para({ align: "CENTER", lineSp: 130 });
  if (inp.label) {
    const red = ["0.12 mm", "#FF0000"];
    const box = bf.get({ t: red, b: red, l: red, r: red });
    const cL = reg.char({ font: MINISTRY.bodyFont, pt: c.labelPt, color: "#FF0000" });
    const cell2 = tc({ bf: box, row: 0, col: 0, w: c.labelW, h: c.labelH, paras: para(inp.label, center, cL) });
    out.push(host(ftbl([cell2], c.labelW, c.labelH, 1), reg.para({ align: "RIGHT", lineSp: 100 }), cL));
  } else {
    out.push(blank2());
  }
  for (let i = 0; i < 6; i++) out.push(blank2());
  const w = ctx.W - 566;
  const barTop = bf.get({ t: NONE, b: NONE, l: NONE, r: NONE, fill: c.barDark });
  const barBot = bf.get({ t: NONE, b: NONE, l: NONE, r: NONE, fill: c.barLight });
  const fit = fitOneLine(inp.title, MINISTRY.headFont, c.titlePt, w - 800, 24);
  const cT = reg.char({ font: MINISTRY.headFont, pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
  const c1 = reg.char({ font: MINISTRY.bodyFont, pt: 1 });
  const barP = reg.para({ align: "CENTER", lineSp: 70 });
  const rows = [
    tc({ bf: barTop, row: 0, col: 0, w, h: c.barH, paras: para("", barP, c1) }),
    tc({ bf: 1, row: 1, col: 0, w, h: c.titleH, paras: para(inp.title, center, cT), name: "__kordoc_h1" }),
    tc({ bf: barBot, row: 2, col: 0, w, h: c.barH, paras: para("", barP, c1) })
  ];
  out.push(host(ftbl(rows, w, c.barH * 2 + c.titleH, 1), reg.para({ align: "CENTER", lineSp: 100 }), cT));
  for (let i = 0; i < 13; i++) out.push(blank2());
  out.push(para(inp.date, center, reg.char({ font: MINISTRY.bodyFont, pt: c.datePt })));
  if (inp.org) {
    for (let i = 0; i < 3; i++) out.push(blank2());
    out.push(para(inp.org, center, reg.char({ font: MINISTRY.headFont, pt: c.datePt })));
  }
  return out;
}
function buildMinistryToc(chapters, ctx) {
  const { reg, bf } = ctx;
  const t = MINISTRY.toc;
  const w = ctx.W - 1200;
  const pad = 2e3;
  const cLabel = reg.char({ font: MINISTRY.headFont, pt: t.labelPt, color: t.labelColor });
  const cCh = reg.char({ font: MINISTRY.headFont, pt: t.chapterPt });
  const cSub = reg.char({ font: MINISTRY.headFont, pt: t.subPt });
  const pLabel = reg.para({ align: "LEFT", lineSp: 130, left: pad, before: 1200, after: 2400 });
  const pCh = reg.para({ align: "LEFT", lineSp: 130, left: pad, before: 2e3 });
  const pSub = reg.para({ align: "LEFT", lineSp: 130, left: pad + 1400, before: 1200 });
  const paras = [para("\uBAA9  \uCC28", pLabel, cLabel)];
  let h = 1200 + Math.round(t.labelPt * 130) + 2400;
  let roman = 0;
  for (const ch of chapters) {
    if (ch.attach) {
      paras.push(para(`[\uBCC4\uCCA8] ${stripAttachPrefix(ch.title)}`, pCh, cCh));
    } else {
      roman++;
      paras.push(para(`${romanOf(roman)}. ${ch.title}`, pCh, cCh));
    }
    h += 2e3 + Math.round(t.chapterPt * 130);
    for (let i = 0; i < ch.subs.length; i++) {
      paras.push(para(`${i + 1}. ${ch.subs[i]}`, pSub, cSub));
      h += 1200 + Math.round(t.subPt * 130);
    }
  }
  h = Math.max(h + 3e3, TOC_MIN_H);
  const box = bf.get({ t: t.border, b: t.border, l: t.border, r: t.border });
  const cell2 = tc({ bf: box, row: 0, col: 0, w, h, paras: paras.join(""), vAlign: "TOP", name: "__kordoc_toc" });
  const hostP = reg.para({ align: "CENTER", lineSp: 100 });
  return [host(ftbl([cell2], w, h, 1), hostP, cCh, ` pageBreak="1"`)];
}
var TOC_MIN_H = 62e3;
function stripAttachPrefix(title) {
  return title.replace(/^\[?\s*별\s*첨\s*\]?\s*[:：]?\s*/u, "");
}
function romanOf(n) {
  if (n >= 1 && n <= 12) return String.fromCodePoint(8543 + n);
  const t = [[10, "\u2169"], [9, "\u2168"], [5, "\u2164"], [4, "\u2163"], [1, "\u2160"]];
  let s = "";
  for (const [v, r] of t) while (n >= v) {
    s += r;
    n -= v;
  }
  return s;
}
function buildMinistryChapterBand(roman, title, ctx, before) {
  const { reg, bf } = ctx;
  const c = MINISTRY.chapter;
  const w = ctx.W;
  const text = `${roman}. ${plain(title)}`;
  const fit = fitOneLine(text, MINISTRY.headFont, c.pt, w - 1400, c.pt - 2);
  const band = bf.get({ t: c.line, b: c.line, l: NONE, r: NONE, fill: { gradient: [...c.fill], type: "LINEAR", angle: 90 } });
  const cT = reg.char({ font: MINISTRY.headFont, pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
  const p = reg.para({ align: "LEFT", lineSp: 130, left: 500 });
  const cell2 = tc({ bf: band, row: 0, col: 0, w, h: c.h, paras: para(text, p, cT), name: "__kordoc_h2" });
  return { xml: host(ftbl([cell2], w, c.h, 1, { bottomGap: 800 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cT), overflow: fit.overflow };
}
function buildMinistrySectionBand(n, title, ctx, before) {
  const { reg, bf } = ctx;
  const s = MINISTRY.section;
  const t = plain(title);
  const titleW = Math.min(ctx.W - s.numW, Math.max(6e3, textW(t, MINISTRY.headFont, s.pt) + 1600));
  const numBf = bf.get({ t: s.border, b: s.border, l: s.border, r: s.border, fill: s.fill });
  const titleBf = bf.get({ t: NONE, b: s.underline, l: NONE, r: NONE });
  const cNum = reg.char({ font: MINISTRY.headFont, pt: s.pt, color: "#FFFFFF" });
  const cT = reg.char({ font: MINISTRY.headFont, pt: s.pt });
  const center = reg.para({ align: "CENTER", lineSp: 130 });
  const left = reg.para({ align: "LEFT", lineSp: 130, left: 300 });
  const row = tc({ bf: numBf, row: 0, col: 0, w: s.numW, h: s.h, paras: para(String(n), center, cNum) }) + tc({ bf: titleBf, row: 0, col: 1, w: titleW, h: s.h, paras: para(t, left, cT), name: "__kordoc_h3" });
  return host(ftbl([row], s.numW + titleW, s.h, 2, { bottomGap: 900 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cT);
}
function buildMinistrySubheadBox(n, title, ctx, before) {
  const { reg, bf } = ctx;
  const s = MINISTRY.subhead;
  const text = `${n}. ${plain(title)}`;
  const w = Math.min(ctx.W, textW(text, MINISTRY.headFont, s.pt) + 1400);
  const box = bf.get({ t: NONE, b: NONE, l: NONE, r: NONE, fill: s.fill });
  const cT = reg.char({ font: MINISTRY.headFont, pt: s.pt, color: "#FFFFFF" });
  const p = reg.para({ align: "LEFT", lineSp: 130, left: 400 });
  const cell2 = tc({ bf: box, row: 0, col: 0, w, h: s.h, paras: para(text, p, cT), name: "__kordoc_h4" });
  return host(ftbl([cell2], w, s.h, 1, { bottomGap: 900 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cT);
}
function buildMinistryItemBand(n, text, ctx, before) {
  const { reg, bf } = ctx;
  const s = MINISTRY.item;
  const w = ctx.W;
  const band = bf.get({ t: s.line, b: s.line, l: NONE, r: NONE, fill: s.fill });
  const base = { font: MINISTRY.bandFont, pt: s.pt, bold: false };
  const f = fitOneLine(plain(text), MINISTRY.bandFont, s.pt, w - 1800, s.pt);
  const styled = f.overflow || f.ratio === 100 && f.spacing === 0 ? base : { ...base, ratio: f.ratio, spacing: f.spacing };
  const runs = ministryRuns(circledNumber(n - 1), text, ctx, styled, MINISTRY.blue, MINISTRY.blue);
  const p = reg.para({ align: "LEFT", lineSp: 130, left: 300 });
  const cell2 = tc({ bf: band, row: 0, col: 0, w, h: s.h, paras: `<hp:p paraPrIDRef="${p}" styleIDRef="0">${runs}</hp:p>`, name: "__kordoc_h5" });
  return host(ftbl([cell2], w, s.h, 1, { bottomGap: 700 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), reg.char(base));
}
function buildMinistrySummaryBox(text, ctx) {
  const { reg, bf } = ctx;
  const s = MINISTRY.summary;
  const w = ctx.W - 600;
  const avail = w - 280 - 600;
  const lay = markerLayout(MINISTRY.bodyFont, s.pt, 0, "\u25AA");
  const pItem = reg.para({ align: "LEFT", lineSp: 140, left: 300, right: 300, indent: -lay.hang, autoTab: true });
  const pRef = reg.para({ align: "LEFT", lineSp: 130, left: 300 + lay.hang, right: 300 });
  const baseItem = { font: MINISTRY.bodyFont, pt: s.pt, bold: false };
  const cRef = reg.char({ font: MINISTRY.refFont, pt: s.refPt });
  let h = 0;
  const paras = text.split("\n").map((raw) => raw.trim()).filter(Boolean).map((line) => {
    const isRef = /^(\*|※)/.test(line);
    if (isRef) {
      h += Math.round(s.refPt * 100 * 1.3) * simulateWrap(line, avail - lay.hang, avail - lay.hang, s.refPt * 100, 100, "keep", { faceClass: faceClassForGen(MINISTRY.refFont) }).lines;
      return `<hp:p paraPrIDRef="${pRef}" styleIDRef="0">${generateRuns(line, cRef, inlineMapper(reg, { font: MINISTRY.refFont, pt: s.refPt, bold: false }))}</hp:p>`;
    }
    const body = line.replace(/^[▪■□○ㅇ●\-–ㆍ·•]\s*/u, "");
    h += Math.round(s.pt * 100 * 1.4) * simulateWrap(plain(body), avail - lay.hang, avail - lay.hang, s.pt * 100, 100, "keep", { faceClass: faceClassForGen(MINISTRY.bodyFont) }).lines;
    return `<hp:p paraPrIDRef="${pItem}" styleIDRef="0">${markerRunXml("\u25AA", reg.char(baseItem), lay)}${ministryRuns("", body, ctx, baseItem, MINISTRY.blue)}</hp:p>`;
  });
  h += 280 + 600;
  const box = bf.get({ t: "thin", b: "thin", l: "thin", r: "thin", fill: s.fill });
  const cell2 = tc({ bf: box, row: 0, col: 0, w, h, paras: paras.join(""), vAlign: "TOP", name: "__kordoc_summary" });
  return host(ftbl([cell2], w, h, 1, { bottomGap: 900 }), reg.para({ align: "CENTER", lineSp: 100, before: 400 }), reg.char(baseItem));
}
function buildMinistryAttachBand(title, ctx, before) {
  const { reg, bf } = ctx;
  const a = MINISTRY.attach;
  const w = ctx.W;
  const titleW = w - a.labelW - a.gap;
  const labelBf = bf.get({ t: "thin", b: a.thick, l: "thin", r: a.thick, fill: a.fill });
  const gapBf = bf.get({ t: NONE, b: NONE, l: NONE, r: NONE });
  const titleBf = bf.get({ t: "thin", b: a.thick, l: "thin", r: a.thick });
  const t = stripAttachPrefix(plain(title));
  const fit = fitOneLine(t, MINISTRY.headFont, a.pt, titleW - 800, a.pt - 3);
  const cLabel = reg.char({ font: MINISTRY.headFont, pt: a.pt, color: "#FFFFFF" });
  const cT = reg.char({ font: MINISTRY.headFont, pt: fit.pt, ratio: fit.ratio, spacing: fit.spacing });
  const center = reg.para({ align: "CENTER", lineSp: 130 });
  const row = tc({ bf: labelBf, row: 0, col: 0, w: a.labelW, h: a.h, paras: para("\uBCC4 \uCCA8", center, cLabel) }) + tc({ bf: gapBf, row: 0, col: 1, w: a.gap, h: a.h, paras: para("", center, cT) }) + tc({ bf: titleBf, row: 0, col: 2, w: titleW, h: a.h, paras: para(t, center, cT), name: "__kordoc_h2" });
  return host(ftbl([row], w, a.h, 3, { bottomGap: 900 }), reg.para({ align: "LEFT", lineSp: 100, before, keepWithNext: true }), cT);
}
function isAttachHeading(text) {
  return /^\[?\s*별\s*첨\s*\]?/u.test(text.trim());
}

// src/hwpx/gen-gongmun.ts
var V5_PRESETS = /* @__PURE__ */ new Set(["official", "report", "plan", "notice", "minutes", "ministry", "bangchim"]);
function usesV5Engine(preset) {
  return V5_PRESETS.has(preset);
}
var ROMAN = ["\u2160", "\u2161", "\u2162", "\u2163", "\u2164", "\u2165", "\u2166", "\u2167", "\u2168", "\u2169", "\u216A", "\u216B"];
function chapterLabel(index, style) {
  return style === "roman" ? `${ROMAN[(index - 1) % 12]}.` : `${index}.`;
}
function plain2(text) {
  return parseInlineMarkdown(text).map((span) => span.math ? `$${span.text}$` : span.text).join("");
}
function buildGongmunSectionV5(blocks, gongmun, deps, theme) {
  resetTableIds();
  resetFrameTableIds();
  const { reg, bfReg, remap, images, page } = deps;
  const warnings = [];
  const g = gongmun;
  const preset = g.preset;
  const isBangchim = preset === "bangchim";
  const isReport = preset === "report" || preset === "plan" || isBangchim;
  const isMinistry = preset === "ministry";
  const W2 = mmToHwpunit(210 - g.margins.left - g.margins.right);
  let bangchimSub = null, bangchimContact = null;
  if (isBangchim) {
    const h1 = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
    let k = h1 + 1;
    while (h1 >= 0 && k < blocks.length && k <= h1 + 2) {
      const b = blocks[k], t = (b.text ?? "").trim();
      if (b.type !== "paragraph" && b.type !== "list_item") break;
      const sub = b.type === "list_item" ? `- ${t}` : t;
      if (!bangchimSub && /^-\s*\S.*\s-$/.test(sub) && sub.length < 60) bangchimSub = sub;
      else if (!bangchimContact && /☎/.test(t)) bangchimContact = t;
      else break;
      k++;
    }
    if (k > h1 + 1) blocks = [...blocks.slice(0, h1 + 1), ...blocks.slice(k)];
  }
  const pre = buildOutline(blocks, isMinistry ? { gaejosik: true, consumeTitle: true, summaryFromQuote: true, quoteBox: true, headingFrames: true, keepMarkers: true } : { gaejosik: true, consumeTitle: true, summaryFromQuote: isReport, ...isBangchim ? { headingFrames: true, keepMarkers: true, numbered: true } : {} });
  const scheme = pickScheme(g, pre.hasBoxMarkers, pre.numbered);
  const gaejosik = scheme.kind === "gaejosik";
  const raw = gaejosik ? pre : buildOutline(blocks, { gaejosik: false, consumeTitle: true, summaryFromQuote: false });
  const outline = { ...raw, title: raw.title && polishGongmunText(raw.title), nodes: raw.nodes.map(polishNode) };
  const frame = { reg, bf: bfReg, frame: scheme.frame, W: W2 };
  const lineHu = (st) => Math.round(st.pt * 100 * ((st.lineSp ?? scheme.lineSp) / 100));
  const paras = [];
  let pendingPageBreak = false;
  let tocMarks = false;
  const tblCharPr = reg.char({ font: scheme.table.font, pt: scheme.table.pt });
  const tableStyle = {
    totalWidth: W2,
    charPr: tblCharPr,
    boldCharPr: reg.char({ font: scheme.table.font, pt: scheme.table.pt, bold: true }),
    charHeight: scheme.table.pt * 100,
    headerBf: bfReg.get({ t: "thin", b: "thin", l: "thin", r: "thin", fill: scheme.table.headerFill }),
    centerParaPr: reg.para({ align: "CENTER", lineSp: scheme.lineSp }),
    tblCenterParaPr: reg.para({ align: "CENTER", lineSp: 130 }),
    tblLeftParaPr: reg.para({ align: "LEFT", lineSp: 130 }),
    bfRegistry: bfReg,
    rightParaPr: reg.para({ align: "RIGHT", lineSp: scheme.lineSp }),
    headerFill: scheme.table.headerFill,
    labelFill: scheme.table.labelFill,
    faceClass: faceClassForGen(scheme.table.font)
  };
  let frontKind = "start";
  const pushSummary = (t) => {
    frontKind = "summary";
    const box = (isBangchim ? buildBangchimSummary : buildSummaryBox)(polishGongmunText(t), frame);
    warnings.push(...summaryWarnings(t, box.lines));
    paras.push(box.xml);
  };
  const docTitle = polishGongmunText(g.docHead?.title ?? outline.title ?? "");
  const reportInfo = g.reportInfo && polishGongmunText(g.reportInfo);
  if (preset === "official") {
    if (g.docHead) paras.push(buildDocHeadTable({ ...g.docHead, title: docTitle }, frame));
    else if (outline.title) paras.push(generateParagraph(outline.title, reg.para({ align: "CENTER", lineSp: scheme.lineSp, after: lineHu(scheme.body) }), reg.char({ font: scheme.body.font, pt: scheme.body.pt + 2, bold: true }), void 0, 1));
    if (reportInfo) paras.push(generateParagraph(reportInfo, reg.para({ align: "RIGHT", lineSp: scheme.lineSp }), reg.char({ font: scheme.body.font, pt: 12 })));
    if (g.approval) paras.push(buildApprovalSeoul(g.approval, null, frame));
  } else if (isMinistry) {
    if (g.cover) {
      const cover = buildMinistryCover({ title: docTitle, date: g.cover.date ?? formatGaejosikDate(/* @__PURE__ */ new Date()), org: g.cover.org || void 0, label: g.cover.label }, frame);
      if (g.pageNumbers) cover[0] = cover[0].replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl()}`);
      paras.push(...cover);
      pendingPageBreak = true;
    }
    if (g.toc && outline.chapters > 0) {
      const tocChapters = [];
      for (const n of outline.nodes) {
        if (n.kind === "chapter") tocChapters.push({ title: plain2(n.text), subs: [], attach: isAttachHeading(n.text) });
        else if (n.kind === "heading" && n.level === 3 && tocChapters.length) tocChapters[tocChapters.length - 1].subs.push(plain2(n.text));
      }
      const toc = buildMinistryToc(tocChapters, frame);
      if (g.pageNumbers) toc[0] = toc[0].replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl()}`);
      paras.push(...toc);
      pendingPageBreak = true;
    }
    if (!g.cover && !g.toc && docTitle) {
      paras.push(generateParagraph(docTitle, reg.para({ align: "CENTER", lineSp: scheme.lineSp, after: lineHu(scheme.body) }), reg.char({ font: scheme.frame.titleFont, pt: 20 }), void 0, 1));
      frontKind = "title";
    }
  } else if (isReport) {
    if (g.cover) {
      const cover = buildReportCover({
        title: docTitle,
        date: g.cover.date ?? formatGaejosikDate(/* @__PURE__ */ new Date()).replace(/\s\d+\.$/, "."),
        org: g.cover.org || void 0,
        dept: g.cover.dept,
        docInfo: g.docInfo ?? void 0,
        approval: g.approval ?? void 0,
        bodyH: (page?.heightHU ?? 84188) - mmToHwpunit(g.margins.top) - mmToHwpunit(g.margins.bottom) - 2 * g.headerFooter
      }, frame);
      if (g.pageNumbers) cover[0] = cover[0].replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl()}`);
      paras.push(...cover);
      pendingPageBreak = true;
    } else if (g.approval) {
      paras.push(buildApprovalSeoul(g.approval, null, frame));
    }
    if (g.checklist) {
      let xml = buildSeoulChecklist(g.checklist, frame);
      if (g.pageNumbers) xml = xml.replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl()}`);
      paras.push(pendingPageBreak ? xml.replace(/^<hp:p /, `<hp:p pageBreak="1" `) : xml);
      pendingPageBreak = true;
    }
    if (g.toc && outline.chapters > 0) {
      const chs = outline.nodes.filter((n) => n.kind === "chapter").map((n) => ({ label: n.label ?? chapterLabel(n.index, "roman").replace(/\.$/, ""), title: n.label ? plain2(n.text).replace(CHAPTER_LABEL_RE, "") : plain2(n.text) }));
      const toc = buildBangchimToc(chs, frame, outline.nodes.filter((n) => n.kind === "attach").map((n) => n.text));
      if (g.pageNumbers) toc[0] = toc[0].replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${pageHidingCtrl()}`);
      if (pendingPageBreak) toc[0] = toc[0].replace(/^<hp:p /, `<hp:p pageBreak="1" `);
      paras.push(...toc);
      tocMarks = true;
      pendingPageBreak = true;
    }
    if (docTitle) {
      const t = isBangchim ? buildBangchimTitleTable(docTitle, bangchimSub, reportInfo ?? bangchimContact, frame) : buildReportTitleTable(docTitle, reportInfo, frame);
      if (t.overflow) warnings.push(`\uC81C\uBAA9\uC774 \uAE38\uC5B4 \uD55C \uC904\uC5D0 \uB2F4\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4(20pt\xB7\uC7A5\uD3C9 85%\uAE4C\uC9C0 \uCD95\uC18C) \u2014 \uC81C\uBAA9\uC744 \uC904\uC774\uC138\uC694: "${docTitle.slice(0, 30)}\u2026"`);
      const bodyMark = tocMarks ? "<!--kordoc-toc:body-->" : "";
      if (pendingPageBreak) {
        paras.push(bodyMark + t.xml.replace(/^<hp:p /, `<hp:p pageBreak="1" `).replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${newPageNumCtrl(1)}`));
        pendingPageBreak = false;
      } else paras.push(bodyMark + t.xml);
      frontKind = "title";
    }
    if (!docTitle && reportInfo) paras.push(generateParagraph(reportInfo, reg.para({ align: "RIGHT", lineSp: scheme.lineSp }), reg.char({ font: scheme.body.font, pt: 12 })));
    if (g.summary) pushSummary(g.summary);
    else if (!outline.nodes.some((n) => n.kind === "summary")) warnings.push('\uBCF4\uACE0\uC11C \uC694\uC57D\uBC15\uC2A4\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 \uC81C\uBAA9 \uC9C1\uD6C4 \uC778\uC6A9\uBB38(>)\uC5D0 \uBCF4\uACE0 \uBAA9\uC801\uC744 \uD55C \uBB38\uC7A5(\uC27C\uD45C \uD5C8\uC6A9) 3\uC904 \uC774\uB0B4 "\u2026\uD558\uACE0\uC790 \uD568"\uC73C\uB85C \uB123\uAC70\uB098 summary \uC635\uC158\uC744 \uC9C0\uC815\uD558\uC138\uC694');
  } else {
    if (g.noticeHead) paras.push(...buildNoticeHead(g));
    if (g.approval) paras.push(buildApprovalSeoul(g.approval, null, frame));
    if (outline.title) paras.push(generateParagraph(outline.title, reg.para({ align: "CENTER", lineSp: scheme.lineSp, before: 400, after: lineHu(scheme.body) }), reg.char({ font: scheme.frame.titleFont, pt: 20, bold: true }), void 0, 1));
  }
  const numberer = new GongmunNumberer("standard", g.bullet2);
  const itemDepths = outline.nodes.filter((n) => n.kind === "item" && !n.legalMarker).map((n) => n.depth);
  const suppress = !gaejosik && g.suppressSingle ? computeSuppression(itemDepths) : null;
  let itemSeq = 0;
  const BOX_BLANK_HU = 1e3;
  const BOX_GAP_AFTER_BAND = 1200;
  const BAND_BEFORE_HU = 2e3;
  let prevKind = frontKind;
  let prevItemDepth = -1;
  let nextNode;
  let tableSeq = 0;
  let tocChapter = 0, tocAttach = 0;
  let sectionSeq = 0, subheadSeq = 0, itemBandSeq = 0;
  let pendingNewPageNum = isMinistry && (!!g.cover || !!g.toc);
  let chapterStyle = g.h2Marker === "box" || g.h2Marker === "number" || g.h2Marker === "none" || g.h2Marker === "band" || g.h2Marker === "square" ? g.h2Marker : "roman";
  if (!gaejosik) chapterStyle = "number";
  const leadLeft = (depth, pt) => (scheme.levels[Math.min(depth, 7)]?.leadTa ?? 0) * taHu(pt);
  const renderItem = (node, styleId = 0) => {
    const depth = Math.min(node.depth, 7);
    const sub = gaejosik && node.legalMarker;
    const st = sub ? { ...scheme.sub, leadTa: (() => {
      const d = node.legalMarker ? legalDepthOf(node.legalMarker) : 0;
      return 2 * d;
    })() } : scheme.levels[depth];
    let marker;
    if (sub) marker = node.legalMarker;
    else if (gaejosik) marker = scheme.marker(depth, 0);
    else {
      const sup = suppress ? suppress[itemSeq] : false;
      marker = numberer.next(depth, sup);
      itemSeq++;
    }
    const mk = (isMinistry || isBangchim) && node.marker ? node.marker : marker;
    const lay = markerLayout(st.font, st.pt, st.leadTa, mk);
    const textW2 = W2 - lay.left - lay.hang;
    let ratio = 100, spacing = 0, charBreaks = false;
    if (st.oneLine) {
      const fit = fitOneLine(plain2(node.text), st.font, st.pt, textW2, st.pt, 90, g.autoFitSafety);
      if (fit.overflow) warnings.push(`\u25A1 \uD56D\uBAA9\uC774 \uD55C \uC904\uC5D0 \uB2F4\uAE30\uC9C0 \uC54A\uC544 \uB450 \uC904\uB85C \uAEBE\uC785\uB2C8\uB2E4 \u2014 \uBB38\uC7A5\uC744 \uC904\uC774\uC138\uC694(\uC7A5\uD3C9 90%\xB7\uC790\uAC04 -5 \uB85C\uB3C4 \uCD08\uACFC): "${node.text.slice(0, 30)}\u2026"`);
      else {
        ratio = fit.ratio;
        spacing = fit.spacing;
      }
    } else {
      const t = plain2(node.text);
      const cb = fitCharBreaks(t, st.font, st.pt, textW2, textW2, g.autoFitMinRatio ?? 101, g.autoFitSafety);
      const f = cb ?? (g.autoFitMinRatio !== null ? fitParagraph(t, st.font, st.pt, textW2, textW2, g.autoFitMinRatio, void 0, g.autoFitSafety) : null);
      if (f) {
        ratio = f.ratio;
        spacing = f.spacing;
      }
      charBreaks = !!cb;
    }
    const base = { font: st.font, pt: st.pt, bold: st.bold, ratio, spacing };
    const consecutiveBox = prevKind === "item" && prevItemDepth === 0 && depth === 0;
    const afterBand = depth === 0 && (prevKind === "chapter" && (chapterStyle === "band" || chapterStyle === "square") || prevKind === "title" && !!st.blankBefore);
    const before = afterBand ? BOX_GAP_AFTER_BAND : st.blankBefore && !consecutiveBox && prevKind !== "chapter" && prevKind !== "start" && prevKind !== "summary" ? BOX_BLANK_HU : 0;
    const keepNext = !!st.keepWithNext && !!nextNode && (nextNode.kind === "item" && nextNode.depth > depth || nextNode.kind === "ref");
    const paraSpec = { align: st.align ?? "JUSTIFY", left: lay.left, indent: -lay.hang, before, lineSp: st.lineSp ?? scheme.lineSp, keepWithNext: keepNext, keepWord: !charBreaks, autoTab: lay.hang > 0, widowOrphan: true };
    const markerRun = mk ? markerRunXml(mk, reg.char({ font: st.font, pt: st.pt, bold: st.bold }), lay) : "";
    if (isMinistry) {
      const paraId2 = reg.para({ ...paraSpec, after: 600 });
      const runs = markerRun + ministryRuns("", node.text, frame, base, depth === 0 ? MINISTRY.blue : null);
      return `<hp:p paraPrIDRef="${paraId2}" styleIDRef="${styleId}">${runs}</hp:p>`;
    }
    const paraId = reg.para(paraSpec);
    return `<hp:p paraPrIDRef="${paraId}" styleIDRef="${styleId}">${markerRun}${generateRuns(node.text, reg.char(base), inlineMapper(reg, base))}</hp:p>`;
  };
  const renderRef = (node) => {
    const st = scheme.ref;
    const marker = isMinistry ? "*" : "\u203B";
    const lay = markerLayout(st.font, st.pt, 0, marker);
    const left = isMinistry ? st.leadTa * taHu(st.pt) : leadLeft(node.depth, st.pt);
    const textW2 = W2 - left - lay.hang;
    const t = plain2(node.text);
    const cb = fitCharBreaks(t, st.font, st.pt, textW2, textW2, g.autoFitMinRatio ?? 101, g.autoFitSafety);
    const f = cb ?? (g.autoFitMinRatio !== null ? fitParagraph(t, st.font, st.pt, textW2, textW2, g.autoFitMinRatio, void 0, g.autoFitSafety) : null);
    const base = { font: st.font, pt: st.pt, bold: st.bold, ratio: f?.ratio ?? 100, spacing: f?.spacing ?? 0 };
    const paraId = reg.para({ align: st.align ?? "JUSTIFY", left, indent: -lay.hang, after: isMinistry ? 400 : 0, lineSp: isMinistry ? 130 : st.lineSp ?? scheme.lineSp, keepWord: !cb, autoTab: true, widowOrphan: true });
    const markerRun = markerRunXml(marker, reg.char({ font: st.font, pt: st.pt, bold: st.bold }), lay);
    return `<hp:p paraPrIDRef="${paraId}" styleIDRef="0">${markerRun}${generateRuns(node.text, reg.char(base), inlineMapper(reg, base))}</hp:p>`;
  };
  const renderPara = (node) => {
    const st = scheme.body;
    if (images) {
      const { text: rest, urls } = splitImageRefs(node.text);
      if (urls.length > 0 && !rest.trim()) {
        const pics = urls.map((u) => {
          const part = images.take(u);
          return part ? images.inlinePicXml(part) : null;
        });
        if (pics.every(Boolean)) return `<hp:p paraPrIDRef="${reg.para({ align: "CENTER", lineSp: scheme.lineSp })}" styleIDRef="0"><hp:run charPrIDRef="${reg.char({ font: st.font, pt: st.pt })}">${pics.join("")}</hp:run></hp:p>`;
      }
    }
    if (isReport && !node.align) {
      const t = plain2(node.text);
      const cap = GJ_CAPTION_RE.test(t) ? { font: "\uD55C\uCEF4\uB3CB\uC6C0", pt: 13, bold: true, align: "CENTER" } : /^【[^】]{1,30}】/.test(t) ? { font: "HY\uD5E4\uB4DC\uB77C\uC778M", pt: 15, bold: false, align: "LEFT" } : GJ_UNIT_RE.test(t) ? { font: scheme.table.font, pt: scheme.table.pt - 2, bold: false, align: "RIGHT" } : null;
      if (cap) {
        const base2 = { font: cap.font, pt: cap.pt, bold: cap.bold };
        return generateParagraph(node.text, reg.para({ align: cap.align, lineSp: scheme.lineSp, keepWithNext: true }), reg.char(base2), inlineMapper(reg, base2));
      }
    }
    let ratio = 100, spacing = 0, charBreaks = false;
    if (!node.align) {
      const t = plain2(node.text);
      const cb = fitCharBreaks(t, st.font, st.pt, W2, W2, g.autoFitMinRatio ?? 101, g.autoFitSafety);
      const f = cb ?? (g.autoFitMinRatio !== null ? fitParagraph(t, st.font, st.pt, W2, W2, g.autoFitMinRatio, void 0, g.autoFitSafety) : null);
      if (f) {
        ratio = f.ratio;
        spacing = f.spacing;
      }
      charBreaks = !!cb;
    }
    const base = { font: st.font, pt: st.pt, bold: st.bold, ratio, spacing };
    const paraId = reg.para({ align: node.align ?? "JUSTIFY", lineSp: scheme.lineSp, keepWord: !charBreaks, widowOrphan: true });
    return generateParagraph(node.text, paraId, reg.char(base), inlineMapper(reg, base));
  };
  const renderChapter = (node) => {
    const st = scheme.chapter;
    if (isMinistry) {
      sectionSeq = 0;
      subheadSeq = 0;
      itemBandSeq = 0;
      const first = prevKind === "start" || prevKind === "title";
      const xml = isAttachHeading(node.text) ? buildMinistryAttachBand(node.text, frame, 0) : (() => {
        const band = buildMinistryChapterBand(romanOf(node.index), node.text, frame, 0);
        if (band.overflow) warnings.push(`\uC7A5 \uC81C\uBAA9\uC774 \uB760 \uD55C \uC904\uC5D0 \uB2F4\uAE30\uC9C0 \uC54A\uC544 \uCD95\uC18C\uD588\uC2B5\uB2C8\uB2E4 \u2014 \uC81C\uBAA9\uC744 \uC904\uC774\uC138\uC694: "${node.text.slice(0, 30)}\u2026"`);
        return band.xml;
      })();
      return first ? xml : xml.replace(/^<hp:p /, `<hp:p pageBreak="1" `);
    }
    if (chapterStyle === "square") {
      sectionSeq = 0;
      subheadSeq = 0;
      const before2 = prevKind === "start" || prevKind === "title" ? 0 : prevKind === "summary" ? BOX_GAP_AFTER_BAND : BAND_BEFORE_HU;
      const title = node.label ? plain2(node.text).replace(CHAPTER_LABEL_RE, "") : plain2(node.text);
      const box = buildSquareChapter(node.label ?? chapterLabel(node.index, "roman").replace(/\.$/, ""), title, frame, st, before2);
      if (box.overflow) warnings.push(`\uC7A5 \uC81C\uBAA9\uC774 \uD55C \uC904\uC5D0 \uB2F4\uAE30\uC9C0 \uC54A\uC544 \uCD95\uC18C\uD588\uC2B5\uB2C8\uB2E4 \u2014 \uC81C\uBAA9\uC744 \uC904\uC774\uC138\uC694: "${node.text.slice(0, 30)}\u2026"`);
      return box.xml;
    }
    if (chapterStyle === "band") {
      const before2 = prevKind === "start" || prevKind === "title" ? 0 : prevKind === "summary" ? BOX_GAP_AFTER_BAND : BAND_BEFORE_HU;
      const band = buildChapterBand(chapterLabel(node.index, "roman").replace(/\.$/, ""), plain2(node.text), frame, { ...CHAPTER_BAND_DEFAULT, color: g.bandColor, textColor: g.bandTextColor, titleFont: st.font, titlePt: st.pt }, before2);
      if (band.overflow) warnings.push(`\uC7A5 \uC81C\uBAA9\uC774 \uB760 \uD45C \uD55C \uC904\uC5D0 \uB2F4\uAE30\uC9C0 \uC54A\uC544 \uCD95\uC18C\uD588\uC2B5\uB2C8\uB2E4 \u2014 \uC81C\uBAA9\uC744 \uC904\uC774\uC138\uC694: "${node.text.slice(0, 30)}\u2026"`);
      return band.xml;
    }
    const label = chapterStyle === "none" ? "" : chapterLabel(node.index, chapterStyle === "number" ? "number" : "roman");
    const text = label ? `${label} ${node.text}` : node.text;
    const fit = fitOneLine(plain2(text), st.font, st.pt, W2, st.pt - 2, void 0, g.autoFitSafety);
    const base = { font: st.font, pt: fit.pt, bold: st.bold, ratio: fit.ratio, spacing: fit.spacing };
    const before = prevKind === "start" || prevKind === "title" || prevKind === "summary" ? 0 : lineHu(scheme.body);
    const paraId = reg.para({ align: "LEFT", before, after: Math.round(lineHu(scheme.body) * 0.3), lineSp: st.lineSp ?? scheme.lineSp, keepWithNext: true });
    return generateParagraph(text, paraId, reg.char(base), inlineMapper(reg, base), 2);
  };
  const renderAttach = (node, first) => {
    const st = scheme.attach;
    let text = node.text;
    if (/^\s*붙\s*임/.test(text)) text = text.replace(/^\s*붙\s*임\s*[:：]?\s*/, "\uBD99\uC784  ");
    else text = text.replace(/\s+$/, "");
    const paraId = reg.para({ align: "LEFT", before: first ? lineHu(scheme.body) : 0, lineSp: st.lineSp ?? scheme.lineSp });
    const base = { font: st.font, pt: st.pt, bold: st.bold };
    return generateParagraph(text, paraId, reg.char(base), inlineMapper(reg, base));
  };
  const renderBlock = (node, idx) => {
    const b = node.block;
    switch (b.type) {
      case "table": {
        if (!b.rows) return "";
        let style = tableStyle;
        const face = faceClassForGen(scheme.table.font);
        const avail = W2 - DATA_TABLE_INSET;
        for (const pt of [scheme.table.pt, scheme.table.pt - 1, scheme.table.pt - 2]) {
          if (pt < 9) break;
          if (requiredTableWidth(b.rows, pt * 100, face) <= avail || pt === scheme.table.pt - 2) {
            if (pt !== scheme.table.pt) style = { ...tableStyle, charPr: reg.char({ font: scheme.table.font, pt }), boldCharPr: reg.char({ font: scheme.table.font, pt, bold: true }), charHeight: pt * 100 };
            break;
          }
        }
        return generateTable(placeTotalRow(b.rows, resolveTotalRow(g.totalRow, !!remap)), theme, style, remap, tableSeq++, images);
      }
      case "html_table": {
        const tbl2 = generateHtmlTableXml(b.text || "", theme, tableStyle.totalWidth - DATA_TABLE_INSET, tableStyle, remap, tableSeq++, images);
        if (tbl2) return `<hp:p paraPrIDRef="${tableStyle.rightParaPr}" styleIDRef="0"><hp:run charPrIDRef="${tblCharPr}">${tbl2}</hp:run></hp:p>`;
        const txt = (b.text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        return txt ? renderPara({ kind: "para", depth: 0, text: txt }) : "";
      }
      case "code_block": {
        if ((b.lang || "").toLowerCase() === "chart") {
          const fence = parseChartFence(b.text || "");
          if (fence) {
            const partName = `Chart/chart${deps.chartParts.length + 1}.xml`;
            deps.chartParts.push({ name: partName, xml: buildChartSpaceXml(fence) });
            const el = buildChartElementXml(partName, fence.widthHu, fence.heightHu, CHART_TABLE_ID_BASE + idx);
            return `<hp:p paraPrIDRef="${tableStyle.centerParaPr}" styleIDRef="0"><hp:run charPrIDRef="${tblCharPr}">${el}</hp:run></hp:p>`;
          }
        }
        return (b.text || "").split("\n").map((line) => `<hp:p paraPrIDRef="${PARA_CODE}" styleIDRef="0"><hp:run charPrIDRef="${CHAR_CODE}"><hp:t>${escapeXml(line || " ")}</hp:t></hp:run></hp:p>`).join("\n  ");
      }
      case "equation":
        return generateEquationParagraph(b.text || "", idx);
      case "hr":
        return `<hp:p paraPrIDRef="${reg.para({ lineSp: scheme.lineSp })}" styleIDRef="0"><hp:run charPrIDRef="${reg.char({ font: scheme.body.font, pt: scheme.body.pt })}"><hp:t></hp:t></hp:run></hp:p>`;
      default:
        return "";
    }
  };
  let lastTextNode = null;
  let prevAttach = false;
  let lastItemFromHeading = false;
  outline.nodes.forEach((node, idx) => {
    nextNode = outline.nodes[idx + 1];
    let xml = "";
    switch (node.kind) {
      case "title":
        break;
      case "summary":
        if (isMinistry) {
          xml = buildMinistrySummaryBox(node.text, frame);
          break;
        }
        if (isReport && !g.summary) {
          pushSummary(node.text);
          prevKind = node.kind;
          return;
        }
        xml = renderRef({ kind: "ref", depth: 0, text: node.text });
        break;
      case "heading": {
        const before = prevKind === "chapter" || prevKind === "heading" || prevKind === "start" ? 0 : BAND_BEFORE_HU;
        if (isBangchim) {
          if (node.level <= 3) {
            const band = buildBangchimSectionBand(++sectionSeq, plain2(node.text), frame, before);
            if (band.overflow) warnings.push(`\uC808 \uC81C\uBAA9\uC774 \uB760 \uD55C \uC904\uC5D0 \uB2F4\uAE30\uC9C0 \uC54A\uC544 \uCD95\uC18C\uD588\uC2B5\uB2C8\uB2E4 \u2014 \uC81C\uBAA9\uC744 \uC904\uC774\uC138\uC694: "${node.text.slice(0, 30)}\u2026"`);
            xml = band.xml;
          } else xml = buildBangchimSubhead(++subheadSeq, node.text, frame, prevKind === "heading" ? 0 : Math.round(before / 2));
          lastItemFromHeading = true;
          lastTextNode = node;
          break;
        }
        if (node.level <= 3) {
          subheadSeq = 0;
          itemBandSeq = 0;
          xml = buildMinistrySectionBand(++sectionSeq, node.text, frame, before);
        } else if (node.level === 4) {
          itemBandSeq = 0;
          xml = buildMinistrySubheadBox(++subheadSeq, node.text, frame, before);
        } else xml = buildMinistryItemBand(++itemBandSeq, node.text, frame, before);
        lastItemFromHeading = true;
        lastTextNode = node;
        break;
      }
      case "chapter":
        lastItemFromHeading = true;
        if (!gaejosik) {
          xml = renderItem({ kind: "item", depth: 0, text: node.text }, 2);
        } else if (chapterStyle === "box") {
          xml = renderItem({ kind: "item", depth: 0, text: node.text });
        } else xml = renderChapter(node);
        lastTextNode = node;
        break;
      case "item":
        xml = renderItem(node);
        lastTextNode = node;
        lastItemFromHeading = !!node.fromHeading;
        break;
      case "ref":
        xml = renderRef(node);
        lastTextNode = node;
        break;
      // 마크다운 리스트 사이에 본문 문단이 끼면 번호 재시작(리스트 run 종료). 헤딩(##/###)에서 온
      // 항목은 그 아래 서술 문단이 내용이므로 번호를 잇는다 (기안문 "1. 개요 / 내용 / 2. 성과")
      case "para":
        xml = renderPara(node);
        if (!node.align && !lastItemFromHeading) numberer.reset();
        lastTextNode = node;
        break;
      case "attach":
        xml = renderAttach(node, !prevAttach);
        lastTextNode = node;
        break;
      case "block":
        xml = renderBlock(node, idx);
        if (node.block.type === "table" || node.block.type === "html_table") lastTextNode = node;
        break;
    }
    prevAttach = node.kind === "attach";
    if (!xml) return;
    if (pendingPageBreak) {
      xml = xml.replace(/^<hp:p /, `<hp:p pageBreak="1" `);
      pendingPageBreak = false;
    }
    if (pendingNewPageNum) {
      xml = xml.replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${newPageNumCtrl(1)}`);
      pendingNewPageNum = false;
    }
    if (tocMarks && node.kind === "chapter") xml = `<!--kordoc-toc:${tocChapter++}-->${xml}`;
    else if (tocMarks && node.kind === "attach") xml = `<!--kordoc-toc:${outline.chapters + tocAttach++}-->${xml}`;
    paras.push(xml);
    prevKind = node.kind;
    if (node.kind === "item") prevItemDepth = node.depth;
    else if (node.kind === "chapter" && gaejosik && chapterStyle === "box") prevItemDepth = 0;
  });
  if (g.noticeHead) paras.push(...buildNoticeFoot(g));
  if (g.endMark && paras.length > 0) {
    const lastText = lastTextNode && (lastTextNode.kind === "item" || lastTextNode.kind === "para" || lastTextNode.kind === "attach" || lastTextNode.kind === "ref") ? lastTextNode.text : "";
    if (!hasEndMark(lastText)) {
      const st = scheme.body;
      paras.push(generateParagraph("  \uB05D.", reg.para({ align: "LEFT", lineSp: scheme.lineSp }), reg.char({ font: st.font, pt: st.pt })));
    }
  }
  if (preset === "official" && g.docFoot) {
    const f = g.docFoot;
    const approvers = (f.approvers ?? [f.drafter, f.reviewer, f.approver].filter((x) => !!x)).map(splitTitleName);
    const cooperators = (f.cooperator ? f.cooperator.split(/[,、·]/).map((s) => s.trim()).filter(Boolean) : []).map(splitTitleName);
    paras.push(buildDocFootTable({
      sender: f.sender,
      approvers,
      cooperators,
      recipients: f.recipients,
      docNum: f.docNum,
      receive: f.receive,
      zip: f.zip,
      address: f.address,
      site: f.site,
      phone: f.phone,
      fax: f.fax,
      email: f.email,
      disclosure: f.disclosure
    }, frame, isInternalApproval(g.docHead?.to)));
  }
  if (paras.length === 0) paras.push(`<hp:p paraPrIDRef="0" styleIDRef="0"><hp:run charPrIDRef="0"><hp:t></hp:t></hp:run></hp:p>`);
  paras[0] = paras[0].replace(/<hp:run charPrIDRef="(\d+)">/, `<hp:run charPrIDRef="$1">${generateSecPr(g, page)}`);
  return {
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hs:sec xmlns:hs="${NS_SECTION}" xmlns:hp="${NS_PARA}">
  ${paras.join("\n  ")}
</hs:sec>`,
    warnings,
    scheme
  };
}
function polishNode(n) {
  if (n.kind === "block") {
    const b = n.block;
    return b.type === "table" && b.rows ? { ...n, block: { ...b, rows: b.rows.map((r) => r.map(polishGongmunText)) } } : n;
  }
  return { ...n, text: polishGongmunText(n.text) };
}
function legalDepthOf(marker) {
  if (/^\d{1,2}\.$/.test(marker)) return 0;
  if (/^[가-힣]\.$/.test(marker)) return 1;
  if (/^\d{1,2}\)$/.test(marker)) return 2;
  if (/^[가-힣]\)$/.test(marker)) return 3;
  if (/^\(\d{1,2}\)$/.test(marker)) return 4;
  if (/^\([가-힣]\)$/.test(marker)) return 5;
  return 6;
}

// src/hwpx/toc-pages.ts
var MARK = /<!--kordoc-toc:(\w+)-->/g;
async function fillTocPages(sectionXml, build, warnings) {
  const final = sectionXml.replace(MARK, "");
  if (!final.includes(`name="${TOC_PAGE_CELL}`)) return final;
  const targets = /* @__PURE__ */ new Map();
  for (const m of sectionXml.matchAll(/<!--kordoc-toc:(\w+)--><hp:p /g)) {
    const head = sectionXml.slice(m.index, m.index + 4e3);
    const tbl2 = /<hp:tbl id="(\d+)"/.exec(head), txt = head.indexOf("<hp:t>");
    targets.set(m[1], { table: tbl2 && (txt < 0 || tbl2.index < txt) ? tbl2[1] : void 0, para: `kordoc-toc-${m[1]}` });
  }
  let pages;
  try {
    const measure = sectionXml.replace(/<!--kordoc-toc:(\w+)--><hp:p /g, '<hp:p id="kordoc-toc-$1" ');
    const { scene } = await renderHwpxPages(await build(measure), { reflow: true }, () => /* @__PURE__ */ new Set());
    pages = /* @__PURE__ */ new Map();
    for (const [mark, t] of targets) {
      const r = scene.regions.find((g) => t.table ? g.type === "table" && g.sourceId === t.table : g.type === "paragraph" && g.sourceId === t.para);
      if (r) pages.set(mark, r.page);
    }
  } catch (e) {
    warnings?.push(`\uBAA9\uCC28 \uCABD \uBC88\uD638\uB97C \uC7AC\uC9C0 \uBABB\uD574 \uBE44\uC6CC \uB461\uB2C8\uB2E4(${e instanceof Error ? e.message : String(e)})`);
    return final;
  }
  const bodyAt = sectionXml.indexOf("<!--kordoc-toc:body-->");
  const restart = bodyAt >= 0 && /^<!--kordoc-toc:body--><hp:p [^>]*>(?:(?!<\/hp:run>)[\s\S])*?<hp:newNum /.test(sectionXml.slice(bodyAt, bodyAt + 2e3));
  const base = restart && pages.has("body") ? pages.get("body") - 1 : 0;
  let missing = 0;
  const out = final.replace(new RegExp(`(<hp:tc name="${TOC_PAGE_CELL}(\\d+)"[\\s\\S]*?<hp:t>)(</hp:t>)`, "g"), (all, pre, n, end) => {
    const p = pages.get(n);
    if (p === void 0) {
      missing++;
      return all;
    }
    return `${pre}${p - base}${end}`;
  });
  if (missing) warnings?.push(`\uBAA9\uCC28 \uCABD \uBC88\uD638 ${missing}\uCE78\uC744 \uC7AC\uC9C0 \uBABB\uD574 \uBE44\uC6CC \uB461\uB2C8\uB2E4`);
  return out;
}

// src/hwpx/paste-clean.ts
var INVISIBLE = /[\u200b\u200c\u2060\ufeff]/g;
var CITATION_TAG = /[ \t]?【[^【】†\n]*†[^【】\n]*】/g;
var ESCAPED_BOLD = /(?<![\\*])\\\*\\\*(?=[^\s\\*<])([^\\\n<]+?)(?<=[^\s\\*>])\\\*\\\*(?!\\\*)/g;
function cleanPastedMarkdown(md) {
  let removed = 0;
  let fence = null;
  const count = (re, s, to) => s.replace(re, (...a) => {
    removed++;
    return typeof to === "string" ? to : to(...a);
  });
  const lines = md.split("\n").map((line) => {
    const f = line.match(/^\s*(```+|~~~+)/);
    if (f) {
      fence = fence === null ? f[1][0] : fence === f[1][0] ? null : fence;
      return line;
    }
    if (fence !== null) return line;
    let out = count(INVISIBLE, line, "");
    out = count(CITATION_TAG, out, "");
    return count(ESCAPED_BOLD, out, (_m, inner) => `**${inner}**`);
  });
  return { md: lines.join("\n"), removed };
}

// src/roundtrip/border-variants.ts
var SIDE_RE = (side) => new RegExp(`<hh:${side}Border\\b[^>]*/>`);
function createBorderVariants(headerXml, nextId) {
  const defs = /* @__PURE__ */ new Map();
  for (const m of headerXml.matchAll(/<hh:borderFill\b[^>]*\bid="(\d+)"[^>]*>[\s\S]*?<\/hh:borderFill>/g)) defs.set(+m[1], m[0]);
  const memo = /* @__PURE__ */ new Map();
  const added = [];
  const sides = (id) => {
    const def = defs.get(id);
    if (!def) return null;
    const out = {};
    for (const side of ["left", "right", "top", "bottom"]) {
      const m = def.match(SIDE_RE(side));
      if (!m) return null;
      out[side] = m[0];
    }
    return out;
  };
  return {
    sides,
    variant(id, change) {
      const cur = sides(id);
      if (!cur) return id;
      const want = Object.entries(change).map(([side, el]) => [side, el.replace(/<hh:\w+Border\b/, `<hh:${side}Border`)]).filter(([side, el]) => el !== cur[side]);
      if (!want.length) return id;
      const key = `${id}|${want.map(([s, el]) => s + el).join("|")}`;
      const hit = memo.get(key);
      if (hit !== void 0) return hit;
      const nid = nextId();
      let def = defs.get(id).replace(/\bid="\d+"/, `id="${nid}"`);
      for (const [side, el] of want) def = def.replace(SIDE_RE(side), el);
      defs.set(nid, def);
      memo.set(key, nid);
      added.push(def);
      return nid;
    },
    added: () => added
  };
}
function appendBorderFills(headerXml, defs) {
  if (!defs.length) return headerXml;
  const close = headerXml.indexOf("</hh:borderFills>");
  if (close < 0) return headerXml;
  const out = headerXml.slice(0, close) + defs.join("") + headerXml.slice(close);
  return out.replace(/(<hh:borderFills\b[^>]*\bitemCnt=")(\d+)"/, (_, a, n) => `${a}${+n + defs.length}"`);
}

// src/roundtrip/table-insert.ts
var TABLE_USABLE_WIDTH = 44e3;
var TABLE_ROW_HEIGHT = 1500;
function collectMaxNumericId(xmls) {
  let max = -1;
  for (const xml of xmls) {
    for (const m of xml.matchAll(/\bid(?:Ref)?="(\d{1,10})"/g)) {
      const v = parseInt(m[1], 10);
      if (!isNaN(v) && v > max) max = v;
    }
  }
  return max;
}
function cellBorderFillXml(id) {
  return `<hh:borderFill id="${id}" threeD="0" shadow="0" centerLine="0" breakCellSeparateLine="0"><hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/><hh:leftBorder type="SOLID" width="0.12 mm" color="#000000"/><hh:rightBorder type="SOLID" width="0.12 mm" color="#000000"/><hh:topBorder type="SOLID" width="0.12 mm" color="#000000"/><hh:bottomBorder type="SOLID" width="0.12 mm" color="#000000"/><hh:diagonal type="NONE" width="0.1 mm" color="#000000"/><hh:fillInfo/></hh:borderFill>`;
}
function injectCellBorderFill(headerXml, newId) {
  const openM = headerXml.match(/<hh:borderFills\b([^>]*)>/);
  if (!openM || openM.index === void 0) return null;
  const closeIdx = headerXml.indexOf("</hh:borderFills>");
  if (closeIdx < 0) return null;
  const splices = [];
  const itemCntM = openM[1].match(/\bitemCnt="(\d+)"/);
  if (itemCntM && itemCntM.index !== void 0) {
    const cnt = parseInt(itemCntM[1], 10);
    const attrStart = openM.index + "<hh:borderFills".length + itemCntM.index;
    const valStart = attrStart + itemCntM[0].indexOf('"') + 1;
    const valEnd = valStart + String(cnt).length;
    splices.push({ start: valStart, end: valEnd, replacement: String(cnt + 1) });
  }
  splices.push({ start: closeIdx, end: closeIdx, replacement: cellBorderFillXml(newId) });
  return { borderFillId: newId, headerSplices: splices };
}
function cellPlainText(raw) {
  let t = unescapeGfmCell(raw);
  t = t.replace(/\*\*\*([^*]+)\*\*\*/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
  return t.replace(/\s*\n\s*/g, " ").trim();
}
function buildTableParagraphXml(rows, opts) {
  const { borderFillId, outerParaPrId, cellParaPrId, cellCharPrId, tableId } = opts;
  const rowCnt = rows.length;
  const colCnt = Math.max(...rows.map((r) => r.length), 1);
  const cellW = Math.floor(TABLE_USABLE_WIDTH / colCnt);
  const cellH = TABLE_ROW_HEIGHT;
  const tblW = cellW * colCnt;
  const tblH = cellH * rowCnt;
  const trElements = rows.map((row, rowIdx) => {
    const cells = row.length < colCnt ? [...row, ...Array(colCnt - row.length).fill("")] : row;
    const isHeaderRow = rowIdx === 0;
    const tdElements = cells.map((cell2, colIdx) => {
      const text = escapeXmlText(cellPlainText(cell2));
      const cellP = `<hp:p paraPrIDRef="${cellParaPrId}" styleIDRef="0"><hp:run charPrIDRef="${cellCharPrId}"><hp:t>${text}</hp:t></hp:run></hp:p>`;
      return `<hp:tc name="" header="${isHeaderRow ? 1 : 0}" hasMargin="0" protect="0" editable="1" dirty="0" borderFillIDRef="${borderFillId}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="TOP" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${cellP}</hp:subList><hp:cellAddr colAddr="${colIdx}" rowAddr="${rowIdx}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${cellW}" height="${cellH}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
    }).join("");
    return `<hp:tr>${tdElements}</hp:tr>`;
  }).join("");
  const tblInner = `<hp:sz width="${tblW}" widthRelTo="ABSOLUTE" height="${tblH}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="0" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="510" right="510" top="141" bottom="141"/>` + trElements;
  const tbl2 = `<hp:tbl id="${tableId}" zOrder="0" numberingType="TABLE" pageBreak="CELL" repeatHeader="0" rowCnt="${rowCnt}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="${borderFillId}" noShading="0">${tblInner}</hp:tbl>`;
  return `<hp:p paraPrIDRef="${outerParaPrId}" styleIDRef="0"><hp:run charPrIDRef="${cellCharPrId}">${tbl2}</hp:run></hp:p>`;
}

// src/roundtrip/inline-edit.ts
var ESCAPABLE = /* @__PURE__ */ new Set(["~", "*", "_", "`", "|", "#", "<", "$", "\\", ">", "-", "="]);
var isWs = (c) => c !== void 0 && /\s/.test(c);
var EMPH_BOLD = 1;
var EMPH_ITALIC = 2;
var EMPH_STRIKE = 4;
var EMPH_UNDERLINE = 8;
var EMPH_SUP = 16;
var EMPH_SUB = 32;
function parseEmphasis(text) {
  text = unescapeItemHead(text);
  const toks = [];
  const pushText = (s, code = false) => {
    const last = toks[toks.length - 1];
    if (last && last.kind === "text" && !!last.code === code) last.text += s;
    else toks.push({ kind: "text", text: s, code });
  };
  for (let i = 0; i < text.length; ) {
    const c = text[i];
    if (c === "\\" && ESCAPABLE.has(text[i + 1])) {
      pushText(text[i + 1]);
      i += 2;
      continue;
    }
    if (c === "`") {
      const close = text.indexOf("`", i + 1);
      if (close > i + 1) {
        pushText(text.slice(i + 1, close), true);
        i = close + 1;
        continue;
      }
    }
    if (text.startsWith("<u>", i)) {
      toks.push({ kind: "u-open", text: "<u>" });
      i += 3;
      continue;
    }
    if (text.startsWith("</u>", i)) {
      toks.push({ kind: "u-close", text: "</u>" });
      i += 4;
      continue;
    }
    if (text.startsWith("~~", i)) {
      toks.push({ kind: "strike", text: "~~" });
      i += 2;
      continue;
    }
    if (c === "*") {
      let j = i;
      while (text[j] === "*") j++;
      toks.push({ kind: "star", text: text.slice(i, j), n: j - i });
      i = j;
      continue;
    }
    pushText(c);
    i++;
  }
  const charBefore = (k) => {
    const t = toks[k - 1];
    return t?.kind === "text" ? t.text[t.text.length - 1] : t ? "x" : void 0;
  };
  const charAfter = (k) => {
    const t = toks[k + 1];
    return t?.kind === "text" ? t.text[0] : t ? "x" : void 0;
  };
  const stack = [];
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.kind === "text") continue;
    const top = stack.length ? toks[stack[stack.length - 1]] : void 0;
    const canClose = t.kind === "u-close" || (t.kind === "star" || t.kind === "strike") && charBefore(k) !== void 0 && !isWs(charBefore(k));
    const matches = top && (t.kind === "u-close" && top.kind === "u-open" || t.kind === "strike" && top.kind === "strike" || t.kind === "star" && top.kind === "star" && top.n === t.n);
    if (canClose && matches) {
      top.paired = true;
      top.opener = true;
      t.paired = true;
      stack.pop();
      continue;
    }
    const canOpen = t.kind === "u-open" || (t.kind === "star" || t.kind === "strike") && charAfter(k) !== void 0 && !isWs(charAfter(k));
    if (canOpen) stack.push(k);
  }
  const segs = [], marks = [], kinds = [];
  let cur = "";
  const open = [];
  const kindOf = (t) => t.kind === "u-open" || t.kind === "u-close" ? EMPH_UNDERLINE : t.kind === "strike" ? EMPH_STRIKE : ((t.n ?? 0) & 2 ? EMPH_BOLD : 0) | ((t.n ?? 0) & 1 ? EMPH_ITALIC : 0);
  const push = (s) => {
    segs.push(s);
    marks.push(open.length > 0);
    kinds.push(open.reduce((a, b) => a | b, 0));
  };
  const cut = () => {
    if (cur) push(cur);
    cur = "";
  };
  for (const t of toks) {
    if (t.kind !== "text" && t.paired) {
      cut();
      if (t.opener) open.push(kindOf(t));
      else open.pop();
      continue;
    }
    if (t.code) {
      cut();
      push(t.text);
      continue;
    }
    cur += t.text;
  }
  cut();
  return { plain: segs.join(""), segs, marks, kinds };
}
var SUP_OPEN = "\uFDD0";
var SUP_CLOSE = "\uFDD1";
var SUB_OPEN = "\uFDD2";
var SUB_CLOSE = "\uFDD3";
function styledInline(text) {
  const marked = text.replace(/(\\*)<(\/?)(sup|sub)>/g, (m, bs, close, tag) => bs.length % 2 ? m : bs + (tag === "sup" ? close ? SUP_CLOSE : SUP_OPEN : close ? SUB_CLOSE : SUB_OPEN));
  const em = parseEmphasis(marked);
  const segs = [], flags = [];
  let script = 0;
  em.segs.forEach((seg, k) => {
    let cur = "";
    const cut = () => {
      if (!cur) return;
      const f = em.kinds[k] | script;
      if (segs.length && flags[flags.length - 1] === f) segs[segs.length - 1] += cur;
      else {
        segs.push(cur);
        flags.push(f);
      }
      cur = "";
    };
    for (const c of seg) {
      if (c === SUP_OPEN || c === SUB_OPEN) {
        cut();
        script = c === SUP_OPEN ? EMPH_SUP : EMPH_SUB;
      } else if (c === SUP_CLOSE || c === SUB_CLOSE) {
        cut();
        script = 0;
      } else cur += c;
    }
    cut();
  });
  return { plain: segs.join(""), segs, flags };
}
function alignToRaw(raw, norm) {
  const pos = new Array(norm.length);
  let j = 0;
  for (let i = 0; i < norm.length; i++) {
    for (; ; ) {
      if (j >= raw.length) return null;
      const a = norm[i], b = raw[j];
      if (a === b || isWs(a) && isWs(b)) break;
      if (isWs(b)) {
        j++;
        continue;
      }
      return null;
    }
    pos[i] = j++;
  }
  if (raw.slice(j).trim() !== "") return null;
  return pos;
}
function commonEnds(a, b) {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return { p, s };
}
function restyledKept(o, n, oPlain, nPlain) {
  const of = flagsPerChar(o.segs, o.flags), nf = flagsPerChar(n.segs, n.flags);
  const { p, s } = commonEnds(oPlain, nPlain);
  for (let i = 0; i < p; i++) if (of[i] !== nf[i]) return true;
  for (let i = 1; i <= s; i++) if (of[of.length - i] !== nf[nf.length - i]) return true;
  return false;
}
function wordHunks(a, b, tailFirst = true) {
  const words = (s) => [...s.matchAll(/\S+/g)].map((m2) => ({ w: m2[0], s: m2.index, e: m2.index + m2[0].length }));
  const A = words(a), B = words(b);
  const n = A.length, m = B.length;
  const raw = [];
  if (n * m > 4e6) raw.push({ s: 0, e: a.length, text: b, t: 0 });
  else {
    const dp = new Uint32Array((n + 1) * (m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      dp[i * (m + 1) + j] = A[i].w === B[j].w ? dp[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + j + 1]);
    }
    const matches = [];
    for (let i = 0, j = 0; i < n && j < m; ) {
      if (A[i].w === B[j].w) {
        matches.push([i, j]);
        i++;
        j++;
      } else if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + j + 1]) i++;
      else j++;
    }
    matches.push([n, m]);
    let pi = -1, pj = -1;
    for (const [ni, nj] of matches) {
      if (ni > pi + 1 || nj > pj + 1) {
        const s = pi >= 0 ? A[pi].e : 0;
        const e = ni < n ? A[ni].s : a.length;
        const bs = pj >= 0 ? B[pj].e : 0;
        const be = nj < m ? B[nj].s : b.length;
        raw.push({ s, e, text: b.slice(bs, be), t: bs });
      }
      pi = ni;
      pj = nj;
    }
  }
  const out = [];
  for (const h of raw) {
    const o = a.slice(h.s, h.e);
    let p = 0, q = 0;
    const tail = () => {
      while (q < o.length - p && q < h.text.length - p && o[o.length - 1 - q] === h.text[h.text.length - 1 - q]) q++;
    };
    const head = () => {
      while (p < o.length - q && p < h.text.length - q && o[p] === h.text[p]) p++;
    };
    if (tailFirst) {
      tail();
      head();
    } else {
      head();
      tail();
    }
    if (o.length - p - q === 0 && h.text.length - p - q === 0) continue;
    out.push({ s: h.s + p, e: h.e - q, text: h.text.slice(p, h.text.length - q), t: h.t + p });
  }
  return out;
}
function alignedTextEdits(raw, origNorm, newNorm, origSegs, newSegs) {
  const shown = hasPua(raw) ? puaShownMap(raw) : null;
  if (!shown || shown.text === raw) return alignedShownEdits(raw, origNorm, newNorm, origSegs, newSegs);
  const edits = alignedShownEdits(shown.text, origNorm, newNorm, origSegs, newSegs);
  if (!edits) return null;
  const n = shown.text.length;
  const inside = (s) => s > 0 && s < n && shown.from[s] === shown.from[s - 1];
  if (edits.some((e) => inside(e.start) || inside(e.end))) return null;
  const at = (s) => s < n ? shown.from[s] : n ? shown.to[n - 1] : raw.length;
  return edits.map((e) => ({ ...e, start: at(e.start), end: e.end > e.start ? shown.to[e.end - 1] : at(e.start) }));
}
function alignedShownEdits(raw, origNorm, newNorm, origSegs, newSegs) {
  if (!origNorm) return null;
  const pos = alignToRaw(raw, origNorm);
  if (!pos) return null;
  const ranges = [];
  const diffInto = (o, n, base, nbase) => {
    if (o === n) return;
    for (const h of wordHunks(o, n, false)) ranges.push({ a: base + h.s, b: base + h.e, text: h.text, at: nbase + h.t });
  };
  if (origSegs && newSegs && origSegs.length === newSegs.length && origSegs.length > 1 && origSegs.join("") === origNorm && newSegs.join("") === newNorm) {
    let base = 0, nbase = 0;
    for (let k = 0; k < origSegs.length; k++) {
      diffInto(origSegs[k], newSegs[k], base, nbase);
      base += origSegs[k].length;
      nbase += newSegs[k].length;
    }
  } else {
    diffInto(origNorm, newNorm, 0, 0);
  }
  const at = (a) => a < pos.length ? pos[a] : pos[pos.length - 1] + 1;
  const endOf = (r) => {
    if (r.b <= r.a) return at(r.a);
    let e = pos[r.b - 1] + 1;
    if (isWs(origNorm[r.b - 1])) while (e < raw.length && isWs(raw[e]) && (r.b >= pos.length || e < pos[r.b])) e++;
    return e;
  };
  return ranges.map((r) => ({ start: at(r.a), end: endOf(r), text: r.text, at: r.at }));
}
function flagsPerChar(segs, flags) {
  const out = [];
  segs.forEach((seg, k) => {
    for (let i = 0; i < seg.length; i++) out.push(flags[k]);
  });
  return out;
}
function runOpenAt(xml, from, pos) {
  const stack = [];
  for (const m of xml.slice(from, pos).matchAll(/<(\/?)(?:(\w+):)?run\b[^>]*?(\/?)>/g)) {
    if (m[3]) continue;
    if (m[1]) stack.pop();
    else stack.push({ start: from + m.index, tag: m[0], prefix: m[2] ?? "" });
  }
  return stack[stack.length - 1];
}
function styleSplice(sp, text, at, para2, xml, style) {
  const run = runOpenAt(xml, para2.start, sp.start);
  const charPr2 = run ? /\bcharPrIDRef="(\d{1,10})"/.exec(run.tag)?.[1] : void 0;
  const runFlags = charPr2 !== void 0 ? style.flagsOf(charPr2) : void 0;
  if (!run || charPr2 === void 0 || runFlags === void 0) return null;
  const pieces = [];
  for (let k2 = 0; k2 < text.length; k2++) {
    const f = style.flags[at + k2] ?? 0;
    const want = runFlags & ~style.known | f;
    let id = charPr2;
    if (want !== runFlags) {
      const v = style.variant(charPr2, want);
      if (v === void 0) style.missed = (style.missed ?? 0) + 1;
      else id = v;
    }
    const last = pieces[pieces.length - 1];
    if (last && last.charPr === id) last.text += text[k2];
    else pieces.push({ text: text[k2], charPr: id });
  }
  if (pieces.every((p) => p.charPr === charPr2)) return null;
  const P = run.prefix ? `${run.prefix}:` : "";
  const t = para2.tRanges.find((r) => !r.selfClosing && r.contentStart <= sp.start && sp.start <= r.contentEnd);
  if (!t) return null;
  const tOpen = xml.slice(xml.lastIndexOf("<", t.contentStart - 1), t.contentStart);
  const runWith = (id, body) => `${run.tag.replace(/\bcharPrIDRef="\d{1,10}"/, `charPrIDRef="${id}"`)}<${P}t>${escapeXmlText(body)}</${P}t></${P}run>`;
  const tail = `</${P}t></${P}run>`;
  let k = pieces.length;
  while (k > 0 && pieces[k - 1].charPr !== charPr2) k--;
  if (k < pieces.length && sp.end === t.contentEnd && xml.startsWith(tail, sp.end)) {
    const head = pieces.slice(0, k);
    const out = [{ start: sp.start, end: sp.end, replacement: inline(head) }];
    out.push({ start: sp.end + tail.length, end: sp.end + tail.length, replacement: pieces.slice(k).map((p) => runWith(p.charPr, p.text)).join("") });
    return out;
  }
  return [{ start: sp.start, end: sp.end, replacement: inline(pieces) }];
  function inline(list) {
    return list.map((p) => p.charPr === charPr2 ? escapeXmlText(p.text) : `</${P}t></${P}run>${runWith(p.charPr, p.text)}${run.tag}${tOpen}`).join("");
  }
}
function minimalTextSplices(para2, xml, origPlain, newPlain, origSegs, newSegs, style) {
  const raw = paraTText(para2, xml);
  const map = raw === null || hasPua(raw) ? paraTCharMap(para2, xml) : null;
  const edits = alignedTextEdits(map ? map.text : raw, origPlain, newPlain, origSegs, newSegs);
  if (!edits || edits.length === 0) return null;
  const out = [];
  for (const e of edits) {
    const sp = map ? buildMappedRangeSplices(map, e.start, e.end, e.text) : buildRangeSplices(para2, xml, e.start, e.end, e.text);
    if (!sp) return null;
    const styled = style && e.text && e.at !== void 0 ? styleSplice(sp[0], e.text, e.at, para2, xml, style) : null;
    out.push(...styled ?? [sp[0]], ...sp.slice(1));
  }
  return out;
}

// src/hwpx/styles.ts
function isRealStrikeShape(shape) {
  switch (shape) {
    case "SOLID":
    case "DASH":
    case "DOT":
    case "DASH_DOT":
    case "DASH_DOT_DOT":
    case "LONG_DASH":
    case "CIRCLE":
    case "DOUBLE_SLIM":
    case "SLIM_THICK":
    case "THICK_SLIM":
    case "SLIM_THICK_SLIM":
    case "WAVE":
    case "DOUBLE_WAVE":
      return true;
    default:
      return false;
  }
}
function isColorEmphasis(charPrOpenTag) {
  return /\bshadeColor="(?!none"|#FFFFFF")[^"]+"/i.test(charPrOpenTag) || /\btextColor="(?!#000000"|none")[^"]+"/i.test(charPrOpenTag);
}
async function extractHwpxStyles(zip, decompressed) {
  const result = {
    charProperties: /* @__PURE__ */ new Map(),
    styles: /* @__PURE__ */ new Map(),
    numberings: /* @__PURE__ */ new Map(),
    bullets: /* @__PURE__ */ new Map(),
    paraHeadings: /* @__PURE__ */ new Map(),
    paraIndents: /* @__PURE__ */ new Map(),
    borderEdges: /* @__PURE__ */ new Map()
  };
  const headerPaths = ["Contents/header.xml", "header.xml", "Contents/head.xml", "head.xml"];
  for (const hp of headerPaths) {
    const hpLower = hp.toLowerCase();
    const file = zip.file(hp) || Object.values(zip.files).find((f) => f.name.toLowerCase() === hpLower) || null;
    if (!file) continue;
    try {
      const xml = await readZipEntry(file, "text", decompressed?.total);
      if (decompressed) {
        decompressed.total += xml.length * 2;
        if (decompressed.total > MAX_DECOMPRESS_SIZE) throw new KordocError("ZIP \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
      }
      const parser = createXmlParser();
      const doc = parser.parseFromString(stripDtd(xml), "text/xml");
      if (!doc.documentElement) continue;
      const domDoc = doc;
      parseCharProperties(domDoc, result.charProperties);
      parseStyleElements(domDoc, result.styles);
      parseNumberings(domDoc, result.numberings);
      parseBullets(domDoc, result.bullets);
      parseParaHeadings(domDoc, result.paraHeadings);
      parseParaIndents(domDoc, result.paraIndents);
      parseBorderEdges(domDoc, result.borderEdges);
      break;
    } catch {
      continue;
    }
  }
  if (result.borderEdges.size > 0 && !result.borderEdges.has("0")) result.borderEdges.set("0", { t: false, b: false, l: false, r: false });
  return result;
}
function parseCharProperties(doc, map) {
  const tagNames = ["hh:charPr", "charPr", "hp:charPr"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || el.getAttribute("IDRef") || "";
      if (!id) continue;
      const prop = {};
      const height = el.getAttribute("height");
      if (height) {
        const parsedHeight = parseInt(height, 10);
        if (!isNaN(parsedHeight) && parsedHeight > 0) {
          prop.fontSize = parsedHeight / 100;
        }
      }
      const bold = el.getAttribute("bold");
      if (bold === "true" || bold === "1") prop.bold = true;
      const italic = el.getAttribute("italic");
      if (italic === "true" || italic === "1") prop.italic = true;
      const kids = el.childNodes;
      for (let j = 0; j < (kids?.length ?? 0); j++) {
        const k = kids[j];
        if (k.nodeType !== 1) continue;
        const localTag = (k.tagName || "").replace(/^[^:]+:/, "");
        if (localTag === "bold") prop.bold = true;
        else if (localTag === "italic") prop.italic = true;
        else if (localTag === "strikeout") {
          const shape = k.getAttribute("shape") || "";
          if (isRealStrikeShape(shape)) prop.strike = true;
        } else if (localTag === "supscript") prop.script = "sup";
        else if (localTag === "subscript") prop.script = "sub";
        else if (localTag === "underline") {
          if (k.getAttribute("type") === "BOTTOM") prop.underline = true;
        }
      }
      const fontFaces = el.getElementsByTagName("*");
      for (let j = 0; j < fontFaces.length; j++) {
        const ff = fontFaces[j];
        const localTag = (ff.tagName || "").replace(/^[^:]+:/, "");
        if (localTag === "fontface" || localTag === "fontRef") {
          const face = ff.getAttribute("face") || ff.getAttribute("FontFace");
          if (face) {
            prop.fontName = face;
            break;
          }
        }
      }
      map.set(id, prop);
    }
  }
}
function parseStyleElements(doc, map) {
  const tagNames = ["hh:style", "style", "hp:style"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || el.getAttribute("IDRef") || String(i);
      const name = el.getAttribute("name") || el.getAttribute("engName") || "";
      const charPrId = el.getAttribute("charPrIDRef") || void 0;
      const paraPrId = el.getAttribute("paraPrIDRef") || void 0;
      map.set(id, { name, charPrId, paraPrId });
    }
  }
}
function parseNumberings(doc, map) {
  const tagNames = ["hh:numbering", "numbering"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || "";
      if (!id) continue;
      const def = { heads: /* @__PURE__ */ new Map() };
      const children = el.childNodes;
      for (let j = 0; j < children.length; j++) {
        const ch = children[j];
        if (ch.nodeType !== 1) continue;
        const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
        if (tag !== "paraHead") continue;
        const level = parseInt(ch.getAttribute("level") || "", 10);
        if (isNaN(level) || level < 1 || level > 10) continue;
        const start = parseInt(ch.getAttribute("start") || "1", 10);
        def.heads.set(level, {
          numFormat: ch.getAttribute("numFormat") || "DIGIT",
          text: ch.textContent || "",
          start: isNaN(start) ? 1 : start
        });
      }
      if (def.heads.size > 0) map.set(id, def);
    }
    if (map.size > 0) break;
  }
}
function parseBullets(doc, map) {
  const tagNames = ["hh:bullet", "bullet"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || "";
      const char = el.getAttribute("char") || "";
      if (id && char) map.set(id, char);
    }
    if (map.size > 0) break;
  }
}
function parseParaIndents(doc, map) {
  const tagNames = ["hh:paraPr", "paraPr"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || "";
      if (!id) continue;
      const margin = findChildByLocalName(el, "margin");
      if (!margin) continue;
      const readHu = (name) => {
        const child = findChildByLocalName(margin, name);
        const v = parseInt(child?.getAttribute("value") || child?.textContent || "", 10);
        return Number.isFinite(v) ? v : 0;
      };
      const left = readHu("left");
      const intent = readHu("intent");
      if (left !== 0 || intent !== 0) map.set(id, { left, intent });
    }
    if (map.size > 0) break;
  }
}
function parseBorderEdges(doc, map) {
  const tagNames = ["hh:borderFill", "borderFill"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || "";
      if (!id) continue;
      const seen = (name) => {
        const b = findChildByLocalName(el, name);
        if (!b) return false;
        const type = b.getAttribute("type") || "NONE";
        const color = (b.getAttribute("color") || "#000000").toUpperCase();
        return type !== "NONE" && color !== "#FFFFFF";
      };
      map.set(id, { t: seen("topBorder"), b: seen("bottomBorder"), l: seen("leftBorder"), r: seen("rightBorder") });
    }
    if (map.size > 0) break;
  }
}
function parseParaHeadings(doc, map) {
  const tagNames = ["hh:paraPr", "paraPr"];
  for (const tagName of tagNames) {
    const elements = doc.getElementsByTagName(tagName);
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const id = el.getAttribute("id") || "";
      if (!id) continue;
      const heading = findChildByLocalName(el, "heading");
      if (!heading) continue;
      const type = heading.getAttribute("type") || "NONE";
      if (type !== "NUMBER" && type !== "BULLET" && type !== "OUTLINE") continue;
      const level = parseInt(heading.getAttribute("level") || "0", 10);
      map.set(id, {
        type,
        idRef: heading.getAttribute("idRef") || "0",
        level: isNaN(level) ? 0 : Math.max(0, Math.min(level, 9))
      });
    }
    if (map.size > 0) break;
  }
}
function detectHwpxHeadings(blocks, styleMap, tocTexts) {
  if (blocks.some((b) => b.type === "heading")) return;
  let baseFontSize = 0;
  const sizeFreq = /* @__PURE__ */ new Map();
  for (const b of blocks) {
    if (b.style?.fontSize) {
      sizeFreq.set(b.style.fontSize, (sizeFreq.get(b.style.fontSize) || 0) + 1);
    }
  }
  let maxCount = 0;
  for (const [size, count] of sizeFreq) {
    if (count > maxCount) {
      maxCount = count;
      baseFontSize = size;
    }
  }
  for (const block of blocks) {
    if (block.type !== "paragraph" || !block.text || TOC_ENTRY_BLOCKS.has(block) || tocTexts?.has(block.text.trim())) continue;
    const text = block.text.trim();
    if (text.length === 0 || text.length > 200 || /^\d+$/.test(text)) continue;
    let level = 0;
    if (baseFontSize > 0 && block.style?.fontSize) {
      const ratio = block.style.fontSize / baseFontSize;
      if (ratio >= HEADING_RATIO_H1) level = 1;
      else if (ratio >= HEADING_RATIO_H2) level = 2;
      else if (ratio >= HEADING_RATIO_H3) level = 3;
    }
    const compactText = text.replace(/\s+/g, "");
    if (/^제\d+[조장절편]/.test(compactText) && text.length <= 50) {
      if (level === 0) level = 3;
    }
    if (level > 0) {
      block.type = "heading";
      block.level = level;
    }
  }
}

// src/roundtrip/structure-edit.ts
var LINESEG_RE = /<(\w+:)?linesegarray\b[^>]*?(?:\/>|>[\s\S]*?<\/\1linesegarray>)/g;
var OBJECT_RE = /<(?:\w+:)?(?:secPr|ctrl|tbl|pic|container|rect|ellipse|arc|polygon|curve|line|connectLine|textart|ole|equation|chart|video|drawText|switch)\b/;
var SYMBOL_FAMILY = {
  "\u25CB": "\u25CB",
  "\u3147": "\u25CB",
  "\u25E6": "\u25CB",
  "\u274D": "\u25CB",
  "o": "\u25CB",
  "\u25CF": "\u25CF",
  "-": "-",
  "\u2013": "-",
  "\u2015": "-",
  "\u2014": "-",
  "\uFF0D": "-",
  "\xB7": "\u318D",
  "\u318D": "\u318D",
  "\u2219": "\u318D",
  "\u2022": "\u318D",
  "\u25A1": "\u25A1",
  "\u25A0": "\u25A0",
  "\u25C7": "\u25C7",
  "\u25C6": "\u25C6",
  "\u25A3": "\u25A3",
  "\u203B": "\u203B",
  "*": "*",
  "\u25B6": "\u25B6",
  "\u25B7": "\u25B7",
  "\u25BA": "\u25B6",
  "\u25B8": "\u25B8",
  "\u25AA": "\u25AA",
  "\u2713": "\u2713",
  "\u21D2": "\u21D2",
  "\u21B3": "\u21B3"
};
function markerClass(plain3, headingLevel) {
  const t = plain3.replace(/^\s+/, "");
  let cls = "";
  const sym = SYMBOL_FAMILY[t[0]];
  if (sym && (t.length === 1 || /\s/.test(t[1]))) cls = sym;
  else if (/^붙\s*임(?:\s|$)/.test(t)) cls = "\uBD99\uC784";
  else if (/^[❶-❿]/.test(t)) cls = "\u2776";
  else if (/^[①-⑳]/.test(t)) cls = "\u2460";
  else if (/^[㉮-㉻]/.test(t)) cls = "\u326E";
  else if (/^[Ⅰ-Ⅻ][.\s]/.test(t)) cls = "\u2160.";
  else {
    const m = /^(\(?)(\d{1,2}|[가나다라마바사아자차카타파하])([.)])(?=\s|$)/.exec(t);
    if (m) cls = `${m[1]}${/\d/.test(m[2]) ? "N" : "K"}${m[3]}`;
  }
  return headingLevel ? `h${headingLevel}:${cls}` : cls;
}
function topLevelParagraphs(xml) {
  const root = /<(?:\w+:)?sec\b[^>]*>/.exec(xml);
  if (!root) return [];
  const out = [];
  let pos = root.index + root[0].length;
  const pRe = /<(?:\w+:)?p(?=[\s>/])/y;
  for (; ; ) {
    const lt = xml.indexOf("<", pos);
    if (lt < 0 || xml.startsWith("</", lt)) break;
    const end = findElementEnd(xml, lt);
    if (end < 0) break;
    pRe.lastIndex = lt;
    if (pRe.test(xml)) out.push({ start: lt, end });
    pos = end;
  }
  return out;
}
function containingTopParagraph(tops, pos) {
  let lo = 0, hi = tops.length - 1;
  while (lo <= hi) {
    const mid = lo + hi >> 1;
    if (tops[mid].end <= pos) lo = mid + 1;
    else if (tops[mid].start > pos) hi = mid - 1;
    else return tops[mid];
  }
  return void 0;
}
function isRemovableParagraph(fragment) {
  const open = fragment.slice(0, fragment.indexOf(">") + 1);
  if (/\b(?:pageBreak|columnBreak)="1"/.test(open)) return false;
  return !OBJECT_RE.test(fragment.slice(open.length));
}
function keepBreaks(clone, targetOpen) {
  let out = clone;
  for (const attr of ["pageBreak", "columnBreak"]) {
    if (!new RegExp(`\\b${attr}="1"`).test(targetOpen)) continue;
    out = new RegExp(`^<[^>]*?\\b${attr}=`).test(out) ? out.replace(new RegExp(`^(<[^>]*?)\\b${attr}="0"`), `$1${attr}="1"`) : out.replace(/^<([\w:]+)/, `<$1 ${attr}="1"`);
  }
  return out;
}
function charStyles(headerXml, sectionXmls) {
  const marked = /* @__PURE__ */ new Set(), emphasis = /* @__PURE__ */ new Set();
  const keyOf = /* @__PURE__ */ new Map(), heightOf = /* @__PURE__ */ new Map(), byKey = /* @__PURE__ */ new Map();
  for (const m of headerXml.matchAll(/<hh:charPr\b[^>]{0,4096}>/g)) {
    const id = /\bid="(\d{1,10})"/.exec(m[0])?.[1];
    if (!id) continue;
    const close = headerXml.indexOf("</hh:charPr>", m.index);
    const body = m[0].endsWith("/>") || close < 0 ? m[0] : headerXml.slice(m.index, close);
    const strike = /<hh:strikeout\b[^>]{0,512}\bshape="(\w{1,20})"/.exec(body)?.[1];
    if (/<hh:(?:bold|italic)\b|\s(?:bold|italic)="(?:1|true)"/.test(body) || /<hh:underline\b[^>]{0,512}\btype="BOTTOM"/.test(body) || strike !== void 0 && isRealStrikeShape(strike)) marked.add(id);
    if (marked.has(id) || isColorEmphasis(m[0])) emphasis.add(id);
    const key = body.replace(/\sid="\d{1,10}"/, "").replace(/\s(?:bold|italic|textColor|shadeColor)="[^"]{0,64}"/g, "").replace(/<hh:(?:bold|italic|underline|strikeout)\b[^>]{0,512}>/g, "");
    keyOf.set(id, key);
    heightOf.set(id, /\bheight="(\d{1,10})"/.exec(m[0])?.[1] ?? "");
    if (!emphasis.has(id) && !byKey.has(key)) byKey.set(key, id);
  }
  const used = /* @__PURE__ */ new Map();
  for (const xml of sectionXmls) {
    for (const m of xml.matchAll(/<(?:\w+:)?run\b[^>]{0,512}?\bcharPrIDRef="(\d{1,10})"[^>]{0,512}>\s*<(?:\w+:)?t>([^<]{1,4096})/g)) {
      if (!emphasis.has(m[1])) used.set(m[1], (used.get(m[1]) ?? 0) + m[2].length);
    }
  }
  const common = /* @__PURE__ */ new Map();
  for (const [id, n] of used) {
    const h = heightOf.get(id) ?? "", cur = common.get(h);
    if (cur === void 0 || n > used.get(cur)) common.set(h, id);
  }
  const plain3 = /* @__PURE__ */ new Map();
  for (const id of emphasis) {
    const p = byKey.get(keyOf.get(id)) ?? common.get(heightOf.get(id));
    if (p) plain3.set(id, p);
  }
  return { marked, emphasis, plain: plain3 };
}
function pickDonor(donors, cls, near, exclude) {
  let best;
  for (const d of donors) {
    if (d.cls !== cls || d.unitIdx === exclude) continue;
    if (!best || Math.abs(d.unitIdx - near) < Math.abs(best.unitIdx - near)) best = d;
  }
  return best;
}
function cloneParagraphXml(xml, donor, newPlain, newSegs, newMarks, chars) {
  const end = findElementEnd(xml, donor.para.start);
  if (end < 0) return null;
  let frag = xml.slice(donor.para.start, end);
  if (!isRemovableParagraph(frag.replace(/\b(?:pageBreak|columnBreak)="1"/, ""))) return null;
  const restyle = !!chars && !!newMarks && !!donor.marks && !(donor.segs.length === newSegs.length && donor.marks.every((m, i) => m === newMarks[i]));
  let markedCharPr = "";
  if (restyle) {
    let best = 0;
    for (const m of frag.matchAll(/<(?:\w+:)?run\b[^>]{0,512}?\bcharPrIDRef="(\d{1,10})"[^>]{0,512}>/g)) {
      if (m[0].endsWith("/>") || !chars.marked.has(m[1])) continue;
      const n = frag.slice(m.index + m[0].length, findElementEnd(frag, m.index)).replace(/<[^>]*>/g, "").replace(/\s/g, "").length;
      if (n > best) {
        best = n;
        markedCharPr = m[1];
      }
    }
    frag = frag.replace(/(<(?:\w+:)?run\b[^>]{0,512}?\bcharPrIDRef=")(\d{1,10})"/g, (m, open, id) => chars.plain.has(id) ? `${open}${chars.plain.get(id)}"` : m);
  }
  const para2 = scanSectionXml(frag, donor.sectionIndex).bodyParagraphs[0];
  if (!para2 || para2.start !== 0) return null;
  const splices = minimalTextSplices(para2, frag, donor.plain, newPlain, donor.segs, newSegs) ?? markerRunSplices(para2, frag, newPlain) ?? buildParagraphSplices(para2, newPlain, frag);
  if (splices === null) return null;
  const out = applySplices(frag, splices).replace(LINESEG_RE, "").replace(/^(<[^>]*?)\bpageBreak="1"/, '$1pageBreak="0"').replace(/^(<[^>]*?)\bcolumnBreak="1"/, '$1columnBreak="0"');
  if (!restyle || !markedCharPr || !newMarks.some(Boolean)) return out;
  return markedRuns(out, donor.sectionIndex, newPlain, newSegs, newMarks, markedCharPr) ?? out;
}
function markedRuns(clone, sectionIndex, plain3, segs, marks, charPr2) {
  const para2 = scanSectionXml(clone, sectionIndex).bodyParagraphs[0];
  const raw = para2 ? paraTText(para2, clone) : null;
  const pos = raw !== null ? alignToRaw(raw, plain3) : null;
  if (!para2 || !pos) return null;
  const ts = para2.tRanges.filter((t) => !t.selfClosing);
  const P = para2.runPrefix ? `${para2.runPrefix}:` : "";
  const locate = (r, isEnd) => {
    let off = 0;
    for (const t of ts) {
      const len = t.contentEnd - t.contentStart;
      if (r < off + len || isEnd && r === off + len) return { at: t.contentStart + r - off, run: clone.lastIndexOf(`<${P}run`, t.contentStart) };
      off += len;
    }
    return null;
  };
  const splices = [];
  for (let k = 0, a = 0; k < segs.length; a += segs[k].length, k++) {
    const lead = /^\s*/.exec(segs[k])[0].length, len = segs[k].trim().length;
    if (!marks[k] || !len) continue;
    const s = locate(pos[a + lead], false), e = locate(pos[a + lead + len - 1] + 1, true);
    if (!s || !e || s.run < 0 || s.run !== e.run) return null;
    const runOpen = clone.slice(s.run, clone.indexOf(">", s.run) + 1);
    splices.push({ start: s.at, end: s.at, replacement: `</${P}t></${P}run>${runOpen.replace(/\bcharPrIDRef="\d{1,10}"/, `charPrIDRef="${charPr2}"`)}<${P}t>` });
    splices.push({ start: e.at, end: e.at, replacement: `</${P}t></${P}run>${runOpen}<${P}t>` });
  }
  return applySplices(clone, splices).replace(/<(\w+:)?run\b[^>]{0,512}><\1t><\/\1t><\/\1run>/g, "");
}
function editedInline(raw) {
  let text = raw.split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
  const hm = /^(#{1,6})\s+/.exec(text);
  if (hm) text = text.slice(hm[0].length);
  return { ...parseEmphasis(text), level: hm ? hm[1].length : void 0 };
}
function createStructureEditor(env) {
  const tops = env.scans.map((s) => topLevelParagraphs(s.xml));
  const removed = env.scans.map(() => []);
  const loc = (oi) => {
    const u = env.origUnits[oi];
    const block = env.origBlocks[u.blockIdx];
    if (!block) return void 0;
    if (block.type === "table") {
      const ord = env.obTableOrdinals.get(u.blockIdx);
      const t = ord !== void 0 && env.obTableOrdinals.size === env.scanTables.length ? env.scanTables[ord] : void 0;
      return t ? { sectionIndex: t.sectionIndex, pos: t.start } : void 0;
    }
    const para2 = env.paraMap.get(u.blockIdx)?.para;
    return para2 ? { sectionIndex: para2.sectionIndex, pos: para2.start } : void 0;
  };
  const topOf = (oi) => {
    const l = loc(oi);
    const top = l && containingTopParagraph(tops[l.sectionIndex], l.pos);
    return top && { sectionIndex: l.sectionIndex, ...top };
  };
  const isRemoved = (sectionIndex, pos) => removed[sectionIndex].some((r) => pos >= r.start && pos < r.end);
  const touched = (sectionIndex, start, end) => env.sectionSplices[sectionIndex].some((s) => s.start < end && s.end > start && !(s.start === s.end && (s.start === start || s.start === end)));
  const donors = [];
  env.origUnits.forEach((u, oi) => {
    if (u.kind !== "text" || u.fragment || u.role) return;
    const block = env.origBlocks[u.blockIdx];
    if (!block || block.type !== "paragraph" && block.type !== "heading" || block.footnoteText || block.text?.includes("\n")) return;
    const m = env.paraMap.get(u.blockIdx);
    if (!m?.para || m.para.kind !== "body" || m.prefixStripped || m.noteMarks?.length) return;
    const top = topOf(oi);
    const xml = env.scans[m.para.sectionIndex].xml;
    if (!top || top.start !== m.para.start || !isRemovableParagraph(xml.slice(top.start, top.end).replace(/\b(?:pageBreak|columnBreak)="1"/, ""))) return;
    const { plain: plain3, segs, marks } = parseEmphasis(env.inlineOf(oi));
    if (!plain3.trim()) return;
    donors.push({ cls: markerClass(plain3, block.type === "heading" ? block.level : void 0), unitIdx: oi, sectionIndex: m.para.sectionIndex, para: m.para, plain: plain3, segs, marks });
  });
  const donorOf = new Map(donors.map((d) => [d.unitIdx, d]));
  const chooseDonor = (cls, near) => {
    const same = pickDonor(donors, cls, near) ?? (cls.startsWith("h") ? pickDonor(donors, cls.slice(cls.indexOf(":") + 1), near) : void 0);
    if (same) return same;
    let before;
    for (const d of donors) {
      if (d.unitIdx < near) before = d;
      else return before ?? d;
    }
    return before;
  };
  const skip = (reason, before, after) => {
    env.skipped.push({ reason, ...before !== void 0 ? { before: summarize(before) } : {}, ...after !== void 0 ? { after: summarize(after) } : {} });
    return 0;
  };
  const firstEdit = env.scans.map(() => Infinity);
  const mark = (sectionIndex, pos) => {
    firstEdit[sectionIndex] = Math.min(firstEdit[sectionIndex], pos);
  };
  return {
    /**
     * 구조 편집 뒤 최상위 문단의 줄 배치 캐시 제거 splice — 문단이 늘거나 줄면 뒤 문단 캐시의 세로 위치(vertpos)가 낡는다.
     * 캐시를 믿고 그리는 뷰어(kordoc render)가 낡은 자리에 그려 붙임 줄이 다음 쪽 한가운데로 밀렸다(견본 재작성 실측).
     * 첫 구조 편집 앞 문단과 글을 고친 문단(패처가 따로 지운다)은 건드리지 않는다
     */
    staleCacheSplices(sectionIndex) {
      const from = firstEdit[sectionIndex];
      if (from === Infinity) return [];
      const xml = env.scans[sectionIndex].xml;
      const out = [];
      for (const top of tops[sectionIndex]) {
        if (top.start < from || touched(sectionIndex, top.start, top.end)) continue;
        const c = ownCacheSplice(xml, top.start, top.end);
        if (c) out.push(c);
      }
      return out;
    },
    /** 부호가 바뀐 글 수정 — 새 부호를 단 견본 문단을 복제해 그 자리를 갈아 끼운다. 해당 없으면 null(일반 수정으로) */
    restyle(oi, edited) {
      const own = donorOf.get(oi);
      if (!own || edited.kind !== "text") return null;
      const ed = editedInline(edited.raw);
      const cls = markerClass(ed.plain, ed.level);
      if (cls === own.cls) return null;
      const donor = pickDonor(donors, cls, oi, oi);
      if (!donor) return null;
      const top = topOf(oi);
      if (touched(top.sectionIndex, top.start, top.end)) return null;
      const clone = cloneParagraphXml(env.scans[donor.sectionIndex].xml, donor, ed.plain, ed.segs, ed.marks, env.chars);
      if (clone === null) return null;
      const xml = env.scans[top.sectionIndex].xml;
      env.sectionSplices[top.sectionIndex].push({ start: top.start, end: top.end, replacement: keepBreaks(clone, xml.slice(top.start, xml.indexOf(">", top.start) + 1)) });
      removed[top.sectionIndex].push(top);
      mark(top.sectionIndex, top.start);
      return 1;
    },
    remove(oi) {
      const u = env.origUnits[oi];
      if (u.kind === "image" || u.kind === "separator") return skip("\uC774\uBBF8\uC9C0/\uAD6C\uBD84\uC120 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uC6D0\uBCF8 \uC720\uC9C0", u.raw);
      if (u.fragment || u.role) return skip("\uBB38\uB2E8 \uC77C\uBD80(\uAC15\uC81C \uC904\uBC14\uAFC8 \uC870\uAC01\xB7\uD45C \uCEA1\uC158) \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uC6D0\uBCF8 \uC720\uC9C0", u.raw);
      const top = topOf(oi);
      if (!top) return skip("\uC0AD\uC81C\uD560 \uBB38\uB2E8 \uC704\uCE58\uB97C \uCC3E\uC9C0 \uBABB\uD568 (\uBA38\uB9AC\uB9D0\xB7\uAE00\uC0C1\uC790\xB7\uD45C \uC548 \uC601\uC5ED) \u2014 \uC6D0\uBCF8 \uC720\uC9C0", u.raw);
      if (isRemoved(top.sectionIndex, top.start)) return 0;
      const xml = env.scans[top.sectionIndex].xml;
      const block = env.origBlocks[u.blockIdx];
      let rest = xml.slice(top.start, top.end);
      if (block?.type === "table") {
        const l = loc(oi);
        const tEnd = findElementEnd(xml, l.pos);
        rest = xml.slice(top.start, l.pos) + xml.slice(tEnd, top.end);
        if (/<(?:\w+:)?t>[^<]*\S/.test(rest)) return skip("\uD45C \uC0AD\uC81C \uBBF8\uC9C0\uC6D0 \u2014 \uD45C\uC640 \uAC19\uC740 \uBB38\uB2E8\uC5D0 \uAE00\uC774 \uC788\uC74C", u.raw);
      } else {
        const para2 = env.paraMap.get(u.blockIdx)?.para;
        if (!para2 || para2.kind !== "body" || para2.start !== top.start) return skip("\uBCF8\uBB38 \uBC16(\uD45C \uCE78\xB7\uAE00\uC0C1\uC790) \uBB38\uB2E8 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uC6D0\uBCF8 \uC720\uC9C0", u.raw);
      }
      if (!isRemovableParagraph(rest) || touched(top.sectionIndex, top.start, top.end)) {
        const para2 = block?.type !== "table" ? env.paraMap.get(u.blockIdx)?.para : void 0;
        const splices = para2 && !touched(top.sectionIndex, top.start, top.end) ? buildParagraphSplices(para2, "", xml) : null;
        if (!splices) return skip("\uAC1C\uCCB4\xB7\uAD6C\uC5ED \uC815\uC758\uAC00 \uB4E0 \uBB38\uB2E8\uC774\uB77C \uC0AD\uC81C \uBBF8\uC9C0\uC6D0 \u2014 \uC6D0\uBCF8 \uC720\uC9C0", u.raw);
        env.sectionSplices[top.sectionIndex].push(...splices);
        env.skipped.push({ reason: "\uAC1C\uCCB4\xB7\uAD6C\uC5ED \uC815\uC758\xB7\uCABD \uB098\uB214\uC774 \uB4E0 \uBB38\uB2E8 \u2014 \uBB38\uB2E8\uC740 \uB450\uACE0 \uAE00\uB9CC \uBE44\uC6C0", before: summarize(u.raw), partial: true });
        return 1;
      }
      env.sectionSplices[top.sectionIndex].push({ start: top.start, end: top.end, replacement: "" });
      removed[top.sectionIndex].push(top);
      mark(top.sectionIndex, top.start);
      return 1;
    },
    insert(edited, lastOi) {
      if (edited.kind === "image" || edited.kind === "separator") return skip("\uC774\uBBF8\uC9C0/\uAD6C\uBD84\uC120 \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0", void 0, edited.raw);
      if (edited.kind === "html-table") return skip("\uBCD1\uD569\uD45C(HTML) \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0 \u2014 GFM \uD45C(| \uD5E4\uB354 | \u2026 |)\uB85C \uC4F0\uAC70\uB098 \uC6D0\uBCF8 \uD45C\uB97C \uACE0\uCCD0 \uC4F0\uC138\uC694", void 0, edited.raw);
      let at;
      for (let k = lastOi ?? -1; k >= 0 && !at; k--) {
        const top = topOf(k);
        if (top) at = { sectionIndex: top.sectionIndex, pos: top.end, near: k + 0.5 };
      }
      if (!at) {
        for (let k = 0; k < env.origUnits.length && !at; k++) {
          const top = topOf(k);
          if (!top) continue;
          if (OBJECT_RE.test(env.scans[top.sectionIndex].xml.slice(top.start, top.end))) return skip("\uBB38\uC11C \uB9E8 \uC55E(\uAD6C\uC5ED \uC815\uC758 \uBB38\uB2E8 \uC55E) \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uCCAB \uBE14\uB85D \uB4A4\uC5D0 \uC4F0\uC138\uC694", void 0, edited.raw);
          at = { sectionIndex: top.sectionIndex, pos: top.start, near: k - 0.5 };
        }
      }
      if (!at) return skip("\uCD94\uAC00\uD560 \uC790\uB9AC\uB97C \uCC3E\uC9C0 \uBABB\uD568", void 0, edited.raw);
      const xml = env.scans[at.sectionIndex].xml;
      let fragment;
      if (edited.kind === "gfm-table") {
        const near = chooseDonor("", at.near);
        const prId = near ? Number(/paraPrIDRef="(\d+)"/.exec(xml.slice(near.para.start, near.para.start + 400))?.[1] ?? 0) : 0;
        const built = env.tableXml(edited, prId);
        if (typeof built !== "string") return skip(built.reason, void 0, edited.raw);
        fragment = built;
      } else {
        const ed = editedInline(edited.raw);
        if (!ed.plain.trim()) return 0;
        const donor = chooseDonor(markerClass(ed.plain, ed.level), at.near);
        if (!donor) return skip("\uC11C\uC2DD\uC744 \uBE4C\uB9B4 \uBCF8\uBB38 \uBB38\uB2E8\uC774 \uC5C6\uC5B4 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0", void 0, edited.raw);
        fragment = cloneParagraphXml(env.scans[donor.sectionIndex].xml, donor, ed.plain, ed.segs, ed.marks, env.chars);
        if (fragment === null) return skip("\uACAC\uBCF8 \uBB38\uB2E8 \uBCF5\uC81C \uC2E4\uD328 \u2014 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0", void 0, edited.raw);
      }
      env.sectionSplices[at.sectionIndex].push({ start: at.pos, end: at.pos, replacement: fragment });
      mark(at.sectionIndex, at.pos);
      return 1;
    }
  };
}
function pairTablesInGaps(pairs, a, b) {
  const isTable = (k) => k === "gfm-table" || k === "html-table";
  const out = [];
  let gap = [];
  const flush = () => {
    const A = gap.filter((p) => p[0] !== null).map((p) => p[0]);
    const B = gap.filter((p) => p[1] !== null).map((p) => p[1]);
    gap = [];
    const matches = [];
    let bj = 0;
    for (const ai of A) {
      if (!isTable(a[ai].kind)) continue;
      let k = bj;
      while (k < B.length && b[B[k]].kind !== a[ai].kind) k++;
      if (k < B.length) {
        matches.push([ai, B[k]]);
        bj = k + 1;
      }
    }
    let ia = 0, ib = 0;
    for (const [ma, mb] of matches) {
      while (A[ia] !== ma) out.push([A[ia++], null]);
      while (B[ib] !== mb) out.push([null, B[ib++]]);
      out.push([A[ia++], B[ib++]]);
    }
    while (ia < A.length) out.push([A[ia++], null]);
    while (ib < B.length) out.push([null, B[ib++]]);
  };
  for (const p of pairs) {
    if (p[0] !== null && p[1] !== null) {
      flush();
      out.push(p);
    } else gap.push(p);
  }
  flush();
  return out;
}
function ownCacheSplice(xml, start, end) {
  const head = xml.slice(start, xml.lastIndexOf("</", end - 1)).trimEnd();
  const close = /<\/(\w+:)?linesegarray>$/.exec(head);
  const open = close ? head.lastIndexOf(`<${close[1] ?? ""}linesegarray`) : -1;
  return open >= 0 ? { start: start + open, end: start + head.length, replacement: "" } : null;
}
function restructureCellLines(cellParas, newLines, scans, sectionSplices, norm) {
  cellParas = cellParas.filter((p) => !p.inTextbox);
  if (cellParas.length === 0) return null;
  const sectionIndex = cellParas[0].sectionIndex;
  const xml = scans[sectionIndex].xml;
  const nonEmpty = cellParas.filter((p) => norm(p.text) !== "");
  const olds = nonEmpty.length ? nonEmpty : [cellParas[0]];
  const range = (p) => ({ start: p.start, end: findElementEnd(xml, p.start) });
  if (olds.some((p) => range(p).end < 0)) return null;
  const donors = olds.flatMap((p, i) => {
    const r = range(p);
    if (!isRemovableParagraph(xml.slice(r.start, r.end).replace(/\b(?:pageBreak|columnBreak)="1"/, ""))) return [];
    const plain3 = norm(p.text);
    return [{ cls: markerClass(plain3), unitIdx: i, sectionIndex, para: p, plain: plain3, segs: [plain3] }];
  });
  if (donors.length === 0) return null;
  const pairs = nonEmpty.length ? alignUnits(olds.map((p) => norm(p.text)), newLines.map(norm)) : newLines.map((_, k) => k === 0 ? [0, 0] : [null, k]);
  const out = [];
  let first = Infinity, remaining = cellParas.length, lastOld = null;
  for (const [oi, ei] of pairs) {
    if (oi !== null && ei !== null) {
      lastOld = oi;
      const p = olds[oi], line = newLines[ei];
      if (norm(p.text) === norm(line)) continue;
      const cls = markerClass(line);
      const r = range(p);
      const donor = cls !== markerClass(norm(p.text)) && isRemovableParagraph(xml.slice(r.start, r.end).replace(/\b(?:pageBreak|columnBreak)="1"/, "")) ? pickDonor(donors, cls, oi, oi) : void 0;
      const clone = donor ? cloneParagraphXml(xml, donor, line, [line]) : null;
      if (clone !== null) {
        out.push({ start: r.start, end: r.end, replacement: keepBreaks(clone, xml.slice(r.start, xml.indexOf(">", r.start) + 1)) });
        first = Math.min(first, r.start);
        continue;
      }
      const sp = minimalTextSplices(p, xml, norm(p.text), line) ?? buildParagraphSplices(p, line, xml);
      if (sp === null) return null;
      out.push(...sp);
    } else if (oi !== null) {
      lastOld = oi;
      const p = olds[oi], r = range(p);
      if (remaining > 1 && isRemovableParagraph(xml.slice(r.start, r.end))) {
        out.push({ start: r.start, end: r.end, replacement: "" });
        remaining--;
        first = Math.min(first, r.start);
      } else {
        const sp = buildParagraphSplices(p, "", xml);
        if (sp === null) return null;
        out.push(...sp);
      }
    } else if (ei !== null) {
      const line = newLines[ei];
      if (!norm(line)) continue;
      const near = lastOld === null ? -0.5 : lastOld + 0.5;
      const donor = pickDonor(donors, markerClass(line), near) ?? pickDonor(donors, "", near) ?? pickDonor(donors, donors[0].cls, near);
      const clone = donor && cloneParagraphXml(xml, donor, line, [line]);
      if (!clone) return null;
      const at = lastOld === null ? olds[0].start : range(olds[lastOld]).end;
      out.push({ start: at, end: at, replacement: clone });
      first = Math.min(first, at);
    }
  }
  if (first !== Infinity) {
    for (const p of cellParas) {
      const r = range(p);
      if (r.start < first || out.some((s) => s.start < r.end && s.end > r.start)) continue;
      const c = ownCacheSplice(xml, r.start, r.end);
      if (c) out.push(c);
    }
  }
  sectionSplices[sectionIndex].push(...out);
  return 1;
}

// src/hwpx/template-zip.ts
import JSZip from "./jszip.esm.mjs";

// src/hwpx/zip-sections.ts
import { inflateRawSync } from "./node-shims.js";

// src/hwpx/section-shape.ts
var DELETABLE_OBJECT_TAGS = /* @__PURE__ */ new Set([
  "tbl",
  "pic",
  "shape",
  "drawingObject",
  "drawText",
  "caption",
  "rect",
  "ellipse",
  "polygon",
  "line",
  "arc",
  "curve",
  "connectLine",
  "container"
]);
function collectImageRefs(el, refs, depth = 0) {
  if (depth > MAX_XML_DEPTH) return;
  const tag = (el.tagName || el.localName || "").replace(/^[^:]+:/, "");
  const ref = el.getAttribute("binaryItemIDRef") || (["img", "imgRect", "imgClip"].includes(tag) ? el.getAttribute("href") : "");
  if (ref) refs.add(ref);
  const children = el.childNodes;
  for (let i = 0; i < (children?.length ?? 0); i++) {
    const child = children[i];
    if (child.nodeType === 1) collectImageRefs(child, refs, depth + 1);
  }
}
function markDeletedObjects(node, deletedObjects, refs) {
  let deleteDepth = 0;
  const walk = (parent, depth) => {
    if (depth > MAX_XML_DEPTH) return;
    const children = parent.childNodes;
    for (let i = 0; i < (children?.length ?? 0); i++) {
      const child = children[i];
      if (child.nodeType !== 1) continue;
      const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
      if (tag === "deleteBegin") {
        deleteDepth++;
        continue;
      }
      if (tag === "deleteEnd") {
        if (deleteDepth > 0) deleteDepth--;
        continue;
      }
      if (deleteDepth > 0 && DELETABLE_OBJECT_TAGS.has(tag)) {
        deletedObjects.add(child);
        collectImageRefs(child, refs);
        continue;
      }
      if (tag === "switch") {
        const branch = findChildByLocalName(child, "case") ?? findChildByLocalName(child, "default");
        if (branch) walk(branch, depth + 1);
      } else if (tag !== "hiddenComment" && tag !== "shapeComment" && tag !== "parameters") walk(child, depth + 1);
    }
  };
  walk(node, 0);
}
function inIndependentDeletionStory(track, extract) {
  const hostDeleteDepth = track.deleteDepth;
  track.deleteDepth = 0;
  try {
    return extract();
  } finally {
    track.deleteDepth = hostDeleteDepth;
  }
}
function extractImageRef(el, depth = 0, deletedObjects) {
  if (depth > MAX_XML_DEPTH) return null;
  const children = el.childNodes;
  if (!children) return null;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType !== 1 || deletedObjects?.has(child)) continue;
    const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
    if (tag === "imgRect" || tag === "img" || tag === "imgClip") {
      const ref = child.getAttribute("binaryItemIDRef") || child.getAttribute("href") || "";
      if (ref) return ref;
    }
    const nested = extractImageRef(child, depth + 1, deletedObjects);
    if (nested) return nested;
  }
  const directRef = el.getAttribute("binaryItemIDRef") || "";
  if (directRef) return directRef;
  return null;
}
function userShapeComment(el) {
  const commentEl = findChildByLocalName(el, "shapeComment");
  if (!commentEl) return void 0;
  const text = extractTextFromNode(commentEl);
  if (!text) return void 0;
  if (/^그림입니다/.test(text)) return void 0;
  if (/^(?:모서리가 둥근 |둥근 )?[^\n]{1,20}입니다\.?$/.test(text)) return void 0;
  return text;
}
function findDescendant(node, targetTag, depth = 0, deletedObjects) {
  if (depth > 5) return null;
  const children = node.childNodes;
  if (!children) return null;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType !== 1 || deletedObjects?.has(child)) continue;
    const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
    if (tag === targetTag) return child;
    const found = findDescendant(child, targetTag, depth + 1, deletedObjects);
    if (found) return found;
  }
  return null;
}
function findTopLevelTbls(el, out, deletedObjects, depth = 0) {
  if (depth > MAX_XML_DEPTH) return;
  const kids = el.childNodes;
  if (!kids) return;
  for (let i = 0; i < kids.length; i++) {
    const ch = kids[i];
    if (ch.nodeType !== 1 || deletedObjects.has(ch)) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag === "tbl") {
      out.push(ch);
      continue;
    }
    findTopLevelTbls(ch, out, deletedObjects, depth + 1);
  }
}

// src/hwpx/section-nodes.ts
function findKordocMarkedCell(el, depth) {
  if (depth > 6) return null;
  const children = el.childNodes;
  if (!children) return null;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType !== 1) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag === "tc") {
      const name = ch.getAttribute("name") || "";
      if (name.startsWith("__kordoc_")) return { cell: ch, name };
      continue;
    }
    if (tag === "tbl" && depth > 0) continue;
    const found = findKordocMarkedCell(ch, depth + 1);
    if (found) return found;
  }
  return null;
}
function hasPageAutoNum(el, depth = 0) {
  if (depth > 10) return false;
  const children = el.childNodes;
  if (!children) return false;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType !== 1) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag === "autoNum" && ch.getAttribute?.("numType") === "PAGE") return true;
    if (hasPageAutoNum(ch, depth + 1)) return true;
  }
  return false;
}
var OBJECT_TAGS = /* @__PURE__ */ new Set(["tbl", "pic", "shape", "drawingObject", "drawText"]);
function hasObjectDescendant(node, depth = 0) {
  if (depth > MAX_XML_DEPTH) return false;
  const kids = node.childNodes;
  if (!kids) return false;
  for (let i = 0; i < kids.length; i++) {
    const ch = kids[i];
    if (ch.nodeType !== 1) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (OBJECT_TAGS.has(tag)) return true;
    if (hasObjectDescendant(ch, depth + 1)) return true;
  }
  return false;
}
function isInlineTbl(tbl2) {
  return findChildByLocalName(tbl2, "pos")?.getAttribute("treatAsChar") === "1";
}
var FORM_CAPTION_MIN_WIDTH = 2300;
function formButtonText(el, radio) {
  const checked = el.getAttribute("value") === "CHECKED";
  const mark = radio ? checked ? "\u25CF" : "\u25CB" : checked ? "\u2611" : "\u2610";
  const width = Number(findChildByLocalName(el, "sz")?.getAttribute("width") ?? 0);
  const caption = (el.getAttribute("caption") ?? "").trim();
  return caption && width >= FORM_CAPTION_MIN_WIDTH ? `${mark} ${caption}` : mark;
}
var PH_OPEN = "";
var PH_CLOSE = "";
function clickHereGuide(fieldBegin) {
  if ((fieldBegin.getAttribute("type") || "").toUpperCase() !== "CLICK_HERE") return void 0;
  if (fieldBegin.getAttribute("dirty") === "1") return void 0;
  const children = findChildByLocalName(fieldBegin, "parameters")?.childNodes;
  if (!children) return void 0;
  let fromCommand;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType !== 1) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag !== "stringParam") continue;
    const name = ch.getAttribute("name");
    if (name === "Direction") return ch.textContent || void 0;
    if (name === "Command") {
      const cmd = ch.textContent || "";
      const m = /Direction:wstring:(\d+):/.exec(cmd);
      if (m) fromCommand = cmd.slice(m.index + m[0].length, m.index + m[0].length + Number(m[1])) || void 0;
    }
  }
  return fromCommand;
}
function extractHyperlinkHref(fieldBegin) {
  if ((fieldBegin.getAttribute("type") || "").toUpperCase() !== "HYPERLINK") return void 0;
  const params = findChildByLocalName(fieldBegin, "parameters");
  if (!params) return void 0;
  const children = params.childNodes;
  if (!children) return void 0;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType !== 1) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag !== "stringParam" || ch.getAttribute("name") !== "Path") continue;
    let url = (ch.textContent || "").trim();
    if (!url) continue;
    url = url.replace(/^https?:\/\/(?=https?:\/\/)/i, "");
    const safe = sanitizeHref(url);
    if (safe) return safe;
  }
  return void 0;
}
function isInDeletedRange(ctx) {
  return (ctx?.shared.track.deleteDepth ?? 0) > 0;
}
function runHasOnlyText(run) {
  const kids = run.childNodes;
  for (let i = 0; i < (kids?.length ?? 0); i++) {
    const k = kids[i];
    if (k.nodeType !== 1) continue;
    const t = (k.tagName || k.localName || "").replace(/^[^:]+:/, "");
    if (t !== "t" && t !== "linesegarray") return false;
  }
  return true;
}
function withPrefixSpan(spans, prefix) {
  return prefix ? [{ text: prefix + " " }, ...spans] : spans;
}
function stripPlaceholderMarks(s) {
  return s.includes(PH_OPEN) || s.includes(PH_CLOSE) ? s.replace(/[\x1C\x1D]/g, "") : s;
}

// src/hwpx/table-build.ts
function buildTableWithCellMeta(state, keepAnchoredEmptyCols, keepEmptyParagraphs) {
  const table2 = buildTable(state.rows, { keepAnchoredEmptyCols, keepEmptyParagraphs });
  if (state.caption) table2.caption = state.caption;
  if (state.caption && state.captionBelow) table2.captionBelow = true;
  if (state.sourceId) table2.sourceId = state.sourceId;
  if (state.captionBlocks?.length) table2.captionBlocks = state.captionBlocks;
  const anchors = [];
  {
    const covered = /* @__PURE__ */ new Set();
    for (let r = 0; r < table2.rows; r++) {
      for (let c = 0; c < table2.cols; c++) {
        if (covered.has(`${r},${c}`)) continue;
        const cell2 = table2.cells[r]?.[c];
        if (!cell2) continue;
        for (let dr = 0; dr < cell2.rowSpan; dr++) {
          for (let dc = 0; dc < cell2.colSpan; dc++) {
            if (dr === 0 && dc === 0) continue;
            if (r + dr < table2.rows && c + dc < table2.cols) covered.add(`${r + dr},${c + dc}`);
          }
        }
        anchors.push(cell2);
        c += cell2.colSpan - 1;
      }
    }
  }
  const srcCount = state.rows.reduce((s, r) => s + r.length, 0);
  const ordinalReliable = anchors.length === srcCount;
  for (const row of state.rows) {
    for (const src of row) {
      if (!src.edges || src.rowAddr === void 0 || src.colAddr === void 0) continue;
      const cand = table2.cells[src.rowAddr]?.[src.colAddr];
      if (cand && anchors.includes(cand)) CELL_EDGES.set(cand, src.edges);
    }
  }
  const claimed = /* @__PURE__ */ new Set();
  let flatIdx = -1;
  for (const row of state.rows) {
    for (const src of row) {
      flatIdx++;
      const needsBlocks = !!src.blocks && src.blocks.length > 0 && (src.hasStructure || src.blocks.some((b) => b.spans || b.footnoteText));
      if (!needsBlocks && !src.isHeader) continue;
      let target;
      const trimmed = keepEmptyParagraphs ? src.text : src.text.trim();
      if (src.rowAddr !== void 0 && src.colAddr !== void 0) {
        const cand = table2.cells[src.rowAddr]?.[src.colAddr];
        if (cand && cand.text === trimmed && !claimed.has(cand)) target = cand;
      }
      if (!target) {
        outer: for (const irRow of table2.cells) {
          for (const cand of irRow) {
            if (!claimed.has(cand) && cand.text === trimmed && cand.colSpan === src.colSpan && cand.rowSpan === src.rowSpan) {
              target = cand;
              break outer;
            }
          }
        }
      }
      if (!target && ordinalReliable) {
        const cand = anchors[flatIdx];
        if (cand && !claimed.has(cand)) target = cand;
      }
      if (!target) continue;
      claimed.add(target);
      if (needsBlocks) target.blocks = src.blocks;
      if (src.isHeader) target.isHeader = true;
    }
  }
  return table2;
}
function completeTable(newTable, tableStack, blocks, ctx) {
  const parentTable = tableStack.length > 0 ? tableStack.pop() : null;
  if (newTable.rows.every((r) => r.length === 0)) {
    if (newTable.caption) blocks.push({ type: "paragraph", text: newTable.caption, pageNumber: ctx.page });
    return parentTable;
  }
  const ir = buildTableWithCellMeta(newTable, ctx.shared.keepTrailingEmptyCols, ctx.shared.keepEmptyParagraphs);
  const block = { type: "table", table: ir, pageNumber: ctx.page };
  if (parentTable?.cell) {
    const cell2 = parentTable.cell;
    (cell2.blocks ??= []).push(block);
    cell2.hasStructure = true;
    let flat = convertTableToText(newTable.rows);
    if (newTable.caption) flat = captionedText(flat, newTable.caption, newTable.captionBelow);
    if (flat) {
      const inlineJoin = newTable.inline === true && cell2.lineOpen === true;
      cell2.text += (cell2.text ? inlineJoin ? " " : "\n" : "") + flat;
      cell2.lineOpen = newTable.inline === true;
    }
  } else {
    blocks.push(block);
  }
  return parentTable;
}

// src/hwpx/page-boundary.ts
var MIDPAGE_V = 2e3;
var localName = (el) => {
  const n = el.nodeName;
  const i = n.indexOf(":");
  return i >= 0 ? n.slice(i + 1) : n;
};
var childElements = (parent) => {
  const out = [];
  for (let c = parent.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 1) out.push(c);
  }
  return out;
};
var numAttr = (el, name) => {
  const v = el.getAttribute(name);
  const n = v == null ? NaN : Number(v);
  return Number.isFinite(n) ? n : 0;
};
var findDescendant2 = (root, local2, maxDepth = 8) => {
  if (maxDepth < 0) return null;
  for (const c of childElements(root)) {
    if (localName(c) === local2) return c;
    const found = findDescendant2(c, local2, maxDepth - 1);
    if (found) return found;
  }
  return null;
};
function linesegsOf(p) {
  const lsa = childElements(p).find((c) => localName(c) === "linesegarray");
  return lsa ? childElements(lsa).filter((s) => localName(s) === "lineseg") : [];
}
function cellFlowResets(subList) {
  let prevV = Number.NEGATIVE_INFINITY;
  let resets = 0;
  for (const p of childElements(subList)) {
    if (localName(p) !== "p") continue;
    for (const s of linesegsOf(p)) {
      const v = numAttr(s, "vertpos");
      if (v < prevV) resets++;
      prevV = v;
    }
  }
  return resets;
}
function tableIntraBreaks(tbl2) {
  const rowMax = /* @__PURE__ */ new Map();
  for (const tr of childElements(tbl2)) {
    if (localName(tr) !== "tr") continue;
    for (const tc2 of childElements(tr)) {
      if (localName(tc2) !== "tc") continue;
      const addr = childElements(tc2).find((e) => localName(e) === "cellAddr");
      const row = addr ? numAttr(addr, "rowAddr") : 0;
      const sub = childElements(tc2).find((e) => localName(e) === "subList");
      if (!sub) continue;
      const r = cellFlowResets(sub);
      rowMax.set(row, Math.max(rowMax.get(row) ?? 0, r));
    }
  }
  let sum = 0;
  for (const v of rowMax.values()) sum += v;
  return sum;
}
function detectHwpxSectionPages(root) {
  const colPr = findDescendant2(root, "colPr");
  const multiCol = colPr ? numAttr(colPr, "colCount") > 1 : false;
  const paraPage = /* @__PURE__ */ new Map();
  let cur = 0;
  let prevV = Number.NEGATIVE_INFINITY;
  let prevH = Number.NEGATIVE_INFINITY;
  let first = true;
  let suppressMidReset = false;
  let topParas = 0;
  let parasWithSegs = 0;
  for (const p of childElements(root)) {
    if (localName(p) !== "p") continue;
    topParas++;
    const explicit = p.getAttribute("pageBreak") === "1";
    let brokeByExplicit = false;
    if (explicit && !first) {
      cur++;
      brokeByExplicit = true;
      suppressMidReset = false;
    }
    const segs = linesegsOf(p);
    if (segs.length > 0) parasWithSegs++;
    let paraFirst = true;
    let startPage = cur;
    for (const s of segs) {
      const v = numAttr(s, "vertpos");
      const h = numAttr(s, "horzpos");
      const brk = v < prevV ? !multiCol || h <= prevH : paraFirst && v === prevV && h <= prevH;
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
    paraPage.set(p, startPage);
    first = false;
    let add = 0;
    for (const r of childElements(p)) {
      if (localName(r) !== "run") continue;
      for (const t of childElements(r)) {
        if (localName(t) === "tbl") add += tableIntraBreaks(t);
      }
    }
    if (add > 0) {
      cur += add;
      suppressMidReset = true;
    }
  }
  return {
    paraPage,
    pages: cur + 1,
    usable: topParas > 0 && parasWithSegs === topParas
  };
}

// src/hwpx/run-spans.ts
var KORDOC_CHAR_CODE = "4";
var KORDOC_PARA_QUOTE = "6";
function spanModeOf(layout) {
  if (layout === "default") return "kordoc";
  if (layout === "gongmun") return "gongmun";
  if (!layout) return "foreign";
  return null;
}
function fieldMarksOnly(ctrl) {
  const kids = ctrl.childNodes;
  let any = false;
  for (let i = 0; i < (kids?.length ?? 0); i++) {
    const k = kids[i];
    if (k.nodeType !== 1) continue;
    const tag = (k.tagName || k.localName || "").replace(/^[^:]+:/, "");
    if (tag !== "fieldBegin" && tag !== "fieldEnd") return false;
    if (tag === "fieldBegin" && clickHereGuide(k) !== void 0) return false;
    any = true;
  }
  return any;
}
function extractRunSpans(para2, ctx, mode, requireMixed) {
  const styleMap = ctx.styleMap;
  if (!styleMap) return null;
  const spans = [];
  let styled = false;
  const kids = para2.childNodes;
  if (!kids) return null;
  for (let i = 0; i < kids.length; i++) {
    const child = kids[i];
    if (child.nodeType !== 1) continue;
    const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
    if (tag === "linesegarray") continue;
    if (tag !== "run" && tag !== "r") return null;
    let text = "";
    const rkids = child.childNodes;
    for (let j = 0; j < (rkids?.length ?? 0); j++) {
      const rc = rkids[j];
      if (rc.nodeType !== 1) continue;
      const rtag = (rc.tagName || rc.localName || "").replace(/^[^:]+:/, "");
      if (rtag === "t") {
        const tkids = rc.childNodes;
        for (let k = 0; k < (tkids?.length ?? 0); k++) {
          const tk = tkids[k];
          if (tk.nodeType === 3 || tk.nodeType === 4) text += escapeLiteralTags(escapeLiteralDollar(tk.textContent || ""));
          else if (tk.nodeType === 1) {
            const ttag = (tk.tagName || tk.localName || "").replace(/^[^:]+:/, "");
            if (ttag === "tab" || ttag === "fwSpace" || ttag === "hwSpace" || ttag === "nbSpace") text += " ";
            else return null;
          }
        }
      } else if (rtag === "secPr" || rtag === "colPr") {
      } else if (rtag === "ctrl") {
        if (!fieldMarksOnly(rc) && extractTextFromNode(rc)) return null;
      } else {
        return null;
      }
    }
    if (!text) continue;
    const prId = child.getAttribute("charPrIDRef") ?? "";
    const cp = styleMap.charProperties.get(prId);
    const span = { text };
    if (mode !== "foreign" && prId === KORDOC_CHAR_CODE) span.code = true;
    else {
      if (cp?.script) span.text = wrapScript(text, cp.script);
      if (cp?.bold) span.bold = true;
      if (cp?.italic) span.italic = true;
      if (cp?.strike) span.strike = true;
      if (cp?.underline) span.underline = true;
    }
    if (span.bold || span.italic || span.strike || span.underline || span.code) styled = true;
    spans.push(span);
  }
  if (!styled || spans.length === 0) return null;
  const merged = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && !!last.bold === !!s.bold && !!last.italic === !!s.italic && !!last.strike === !!s.strike && !!last.underline === !!s.underline && !!last.code === !!s.code) {
      last.text += s.text;
    } else {
      merged.push(s);
    }
  }
  if (requireMixed && !merged.some((s) => s.strike || s.underline) && !merged.some((s) => !(s.bold || s.italic || s.code))) return null;
  for (const s of merged) s.text = tidyScriptTags(s.text);
  return merged;
}
function gongmunDepthFromIndent(para2, left, ctx) {
  const styleMap = ctx.styleMap;
  if (!styleMap) return null;
  let unit = 0;
  const kids = para2.childNodes;
  for (let i = 0; i < (kids?.length ?? 0); i++) {
    const child = kids[i];
    if (child.nodeType !== 1) continue;
    const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
    if (tag !== "run" && tag !== "r") continue;
    const size = styleMap.charProperties.get(child.getAttribute("charPrIDRef") ?? "")?.fontSize;
    if (size) unit = size * 100;
    break;
  }
  if (!unit) return null;
  const r = left / unit;
  const nearInt = Math.round(r);
  const depth = Math.abs(r - nearInt) < 0.2 ? nearInt : Math.round(2 * r - 1);
  return depth >= 1 && depth < 8 ? depth : null;
}

// src/hwpx/section-walker.ts
function parseSectionXml(xml, styleMap, warnings, sectionNum, shared) {
  const parser = createXmlParser(warnings);
  const doc = parser.parseFromString(stripDtd(xml), "text/xml");
  if (!doc.documentElement) return [];
  const ctx = { styleMap, warnings, sectionNum, shared: shared ?? createSectionShared() };
  ctx.shared.track.deleteDepth = 0;
  const detect = detectHwpxSectionPages(doc.documentElement);
  const ps = ctx.shared.pageState;
  if (!detect.usable) ps.allUsable = false;
  ctx.paraPage = detect.paraPage;
  ctx.pageBase = ps.base;
  ctx.page = ps.base + 1;
  ps.base += detect.pages;
  for (const tagName of ["hp:secPr", "secPr"]) {
    const els = doc.getElementsByTagName(tagName);
    if (els.length > 0) {
      const v = els[0].getAttribute("outlineShapeIDRef");
      if (v) ctx.outlineNumId = v;
      break;
    }
  }
  ctx.noteFormats = readSectionNoteFormats(doc.documentElement);
  const blocks = [];
  walkSection(doc.documentElement, blocks, null, [], ctx);
  return blocks;
}
function walkSection(node, blocks, tableCtx, tableStack, ctx, depth = 0) {
  if (depth > MAX_XML_DEPTH) return;
  const children = node.childNodes;
  if (!children) return;
  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    if (el.nodeType !== 1) continue;
    if (ctx.shared.track.deletedObjects.has(el)) continue;
    const tag = el.tagName || el.localName || "";
    const localTag = tag.replace(/^[^:]+:/, "");
    switch (localTag) {
      case "tbl": {
        if (!tableCtx) {
          const chan = kordocTableChannel(el, ctx);
          if (chan) {
            if (chan.kind === "heading" && chan.text) {
              blocks.push({ type: "heading", level: chan.level, text: chan.text, pageNumber: ctx.page });
            } else if (chan.kind === "quote" && chan.text) {
              blocks.push({ type: "paragraph", text: chan.text, quote: true, pageNumber: ctx.page });
            }
            break;
          }
        }
        if (tableCtx) tableStack.push(tableCtx);
        const newTable = { rows: [], currentRow: [], cell: null, sourceId: el.getAttribute("id") ?? void 0 };
        inIndependentDeletionStory(ctx.shared.track, () => walkSection(el, blocks, newTable, tableStack, ctx, depth + 1));
        tableCtx = completeTable(newTable, tableStack, blocks, ctx);
        break;
      }
      // 표/도표 캡션 — IRTable.caption으로 보존 (v3.0, 기존 무음 드롭 수정)
      case "caption": {
        const cap = inIndependentDeletionStory(ctx.shared.track, () => collectSubListContent(el, ctx));
        if (cap.text) {
          if (tableCtx) {
            tableCtx.caption = (tableCtx.caption ? tableCtx.caption + "\n" : "") + cap.text;
            if (cap.hasStructure) (tableCtx.captionBlocks ??= []).push(...cap.blocks);
            if (el.getAttribute("side") === "BOTTOM") tableCtx.captionBelow = true;
          } else {
            blocks.push({ type: "paragraph", text: cap.text, pageNumber: ctx.page });
          }
        }
        break;
      }
      case "tr":
        if (tableCtx) {
          tableCtx.currentRow = [];
          walkSection(el, blocks, tableCtx, tableStack, ctx, depth + 1);
          tableCtx.rows.push(tableCtx.currentRow);
          tableCtx.currentRow = [];
        }
        break;
      case "tc":
        if (tableCtx) {
          tableCtx.cell = { text: "", colSpan: 1, rowSpan: 1 };
          if (el.getAttribute("header") === "1" || el.getAttribute("header") === "true") tableCtx.cell.isHeader = true;
          const edges = ctx.styleMap?.borderEdges.get(el.getAttribute("borderFillIDRef") ?? "");
          if (edges) tableCtx.cell.edges = edges;
          walkSection(el, blocks, tableCtx, tableStack, ctx, depth + 1);
          if (tableCtx.cell) {
            tableCtx.currentRow.push(tableCtx.cell);
            tableCtx.cell = null;
          }
        }
        break;
      case "cellAddr":
        if (tableCtx?.cell) {
          const ca = parseInt(el.getAttribute("colAddr") || "", 10);
          const ra = parseInt(el.getAttribute("rowAddr") || "", 10);
          if (!isNaN(ca)) tableCtx.cell.colAddr = ca;
          if (!isNaN(ra)) tableCtx.cell.rowAddr = ra;
        }
        break;
      case "cellSpan":
        if (tableCtx?.cell) {
          const rawCs = parseInt(el.getAttribute("colSpan") || "1", 10);
          const cs = isNaN(rawCs) ? 1 : rawCs;
          const rawRs = parseInt(el.getAttribute("rowSpan") || "1", 10);
          const rs = isNaN(rawRs) ? 1 : rawRs;
          tableCtx.cell.colSpan = clampSpan(cs, MAX_COLS);
          tableCtx.cell.rowSpan = clampSpan(rs, MAX_ROWS);
        }
        break;
      case "p": {
        const paraPg = ctx.paraPage?.get(el);
        if (paraPg !== void 0 && ctx.pageBase !== void 0) ctx.page = ctx.pageBase + paraPg + 1;
        const { text: rawText, href, footnote, footnoteBlocks, style, segments, placeholderSpans, tocEntry } = extractParagraphInfo(el, ctx.styleMap, ctx);
        let text = rawText;
        let headingLevel;
        const ph = resolveParaHeading(el, ctx);
        if (text) {
          if (ph?.prefix) text = ph.prefix + " " + text;
          headingLevel = tocEntry ? void 0 : ph?.headingLevel;
          if (tocEntry) {
            for (const line of text.split("\n")) if (line.trim()) ctx.shared.tocTexts.add(line.trim());
          }
        }
        if (segments) {
          const cell2 = tableCtx?.cell ?? null;
          if (cell2) cell2.lineOpen = false;
          const segs = [...segments];
          if (ph?.prefix) {
            const fi = segs.findIndex((s) => s);
            if (fi >= 0) segs[fi] = ph.prefix + " " + segs[fi];
          }
          let segIdx = 0;
          let first = true;
          let lastCellBlock;
          const flush = () => {
            const s = segs[segIdx++];
            if (!s) return;
            const block = { type: "paragraph", text: s, pageNumber: ctx.page };
            if (cell2) lastCellBlock = block;
            if (first && !cell2) {
              first = false;
              if (style) block.style = style;
              if (href) block.href = href;
              if (footnote) block.footnoteText = footnote;
              if (footnoteBlocks) block.footnoteBlocks = footnoteBlocks;
            }
            if (cell2) {
              cell2.text += (cell2.text ? cell2.lineOpen ? " " : "\n" : "") + s;
              cell2.lineOpen = true;
              (cell2.blocks ??= []).push(block);
            } else blocks.push(block);
          };
          tableCtx = walkParagraphChildren(el, blocks, tableCtx, tableStack, ctx, depth + 1, flush);
          while (segIdx < segs.length) flush();
          if (footnote && cell2) {
            cell2.text += (cell2.text ? "\n" : "") + `(\uC8FC: ${footnote})`;
            if (lastCellBlock) lastCellBlock.footnoteText = footnote;
            if (lastCellBlock && footnoteBlocks) lastCellBlock.footnoteBlocks = footnoteBlocks;
          }
          break;
        }
        if (text) {
          if (tableCtx?.cell) {
            const cell2 = tableCtx.cell;
            cell2.text += (cell2.text || cell2.paraSeen ? "\n" : "") + (footnote ? `${text} (\uC8FC: ${footnote})` : text);
            cell2.paraSeen = true;
            const cellBlock = { type: "paragraph", text, pageNumber: ctx.page };
            if (footnote) cellBlock.footnoteText = footnote;
            if (footnoteBlocks) cellBlock.footnoteBlocks = footnoteBlocks;
            const cellSpanMode = spanModeOf(ctx.shared.kordocLayout);
            if (cellSpanMode && !ph?.prefix) {
              const spans = extractRunSpans(el, ctx, cellSpanMode, cellSpanMode !== "kordoc");
              if (spans && spans.map((s) => s.text).join("").replace(/[ \t]+/g, " ").trim() === text) {
                cellBlock.spans = spans;
              }
            }
            if (!cellBlock.spans && placeholderSpans) cellBlock.spans = withPrefixSpan(placeholderSpans, ph?.prefix);
            (cell2.blocks ??= []).push(cellBlock);
          } else if (!tableCtx) {
            if (ctx.shared.kordocLayout && /^─{10,}$/.test(text)) {
              blocks.push({ type: "separator", pageNumber: ctx.page });
              tableCtx = walkParagraphChildren(el, blocks, tableCtx, tableStack, ctx, depth + 1);
              break;
            }
            const block = { type: headingLevel ? "heading" : "paragraph", text, pageNumber: ctx.page };
            if (headingLevel) block.level = headingLevel;
            if (tocEntry) TOC_ENTRY_BLOCKS.add(block);
            if (style) block.style = style;
            if (href) block.href = href;
            if (footnote) block.footnoteText = footnote;
            if (footnoteBlocks) block.footnoteBlocks = footnoteBlocks;
            const ind = ctx.styleMap?.paraIndents.get(el.getAttribute("paraPrIDRef") ?? "");
            if (ind) {
              const eff = ind.left + Math.max(0, ind.intent);
              if (eff > 0) block.indent = eff;
            }
            if (ctx.shared.kordocLayout === "gongmun" && block.indent && /^(?:-|\d{1,3}\)) /.test(text)) {
              const depth2 = gongmunDepthFromIndent(el, block.indent, ctx);
              if (depth2) block.listDepth = depth2;
            }
            const spanMode = spanModeOf(ctx.shared.kordocLayout);
            if (!headingLevel && spanMode) {
              if (!ph?.prefix) {
                const spans = extractRunSpans(el, ctx, spanMode, spanMode === "gongmun");
                if (spans && spans.map((s) => s.text).join("").replace(/[ \t]+/g, " ").trim() === text) {
                  block.spans = spans;
                }
              }
              if (spanMode !== "foreign" && el.getAttribute("paraPrIDRef") === KORDOC_PARA_QUOTE) block.quote = true;
            }
            if (!headingLevel && !block.spans && placeholderSpans) block.spans = withPrefixSpan(placeholderSpans, ph?.prefix);
            if (headingLevel && placeholderSpans) {
              const shown = withPrefixSpan(placeholderSpans.filter((s) => !s.placeholder), ph?.prefix).map((s) => s.text).join("").trim();
              if (shown) block.text = shown;
              else {
                block.type = "paragraph";
                delete block.level;
                block.spans = withPrefixSpan(placeholderSpans, ph?.prefix);
              }
            }
            blocks.push(block);
          } else {
            blocks.push({ type: "paragraph", text, pageNumber: ctx.page });
          }
        } else if (ctx.shared.keepEmptyParagraphs && !hasObjectDescendant(el)) {
          if (tableCtx?.cell) {
            const cell2 = tableCtx.cell;
            if (cell2.text || cell2.paraSeen) cell2.text += "\n";
            cell2.paraSeen = true;
            cell2.lineOpen = false;
            (cell2.blocks ??= []).push({ type: "paragraph", text: "", pageNumber: ctx.page });
          } else if (!tableCtx) {
            blocks.push({ type: "paragraph", text: "", pageNumber: ctx.page });
          }
        }
        tableCtx = walkParagraphChildren(el, blocks, tableCtx, tableStack, ctx, depth + 1);
        break;
      }
      // 이미지/그림/글상자 — 이미지·텍스트·캡션 병행 추출
      case "pic":
      case "shape":
      case "drawingObject": {
        if (tableCtx?.cell) {
          const sink = [];
          handleShape(el, sink, ctx);
          mergeBlocksIntoCell(tableCtx.cell, sink);
        } else {
          handleShape(el, blocks, ctx);
        }
        break;
      }
      // 메모 — 본문 혼입 차단 (v3.0)
      case "memogroup":
      case "memo": {
        if (ctx.warnings && extractTextFromNode(el)) {
          ctx.warnings.push({ page: ctx.page, message: "\uBA54\uBAA8 \uD14D\uC2A4\uD2B8 \uBCF8\uBB38 \uC81C\uC678: memogroup", code: "HIDDEN_TEXT_FILTERED" });
        }
        break;
      }
      default:
        walkSection(el, blocks, tableCtx, tableStack, ctx, depth + 1);
        break;
    }
  }
}
function handleShape(el, sink, ctx) {
  const capEl = findChildByLocalName(el, "caption");
  if (capEl) markDeletedObjects(capEl, ctx.shared.track.deletedObjects, ctx.shared.track.deletedImageRefs);
  const imgRef = extractImageRef(el, 0, ctx.shared.track.deletedObjects);
  const drawTextChild = findDescendant(el, "drawText", 0, ctx.shared.track.deletedObjects);
  if (imgRef) {
    const block = { type: "image", text: imgRef, pageNumber: ctx.page };
    const alt = userShapeComment(el);
    if (alt) block.footnoteText = alt;
    sink.push(block);
  }
  if (drawTextChild) {
    extractDrawTextBlocks(drawTextChild, sink, ctx);
  }
  if (capEl) {
    const capText = collectSubListText(capEl, ctx);
    if (capText) sink.push({ type: "paragraph", text: capText, pageNumber: ctx.page });
  }
  if (!imgRef && !drawTextChild && ctx.warnings && ctx.sectionNum) {
    const localTag = (el.tagName || el.localName || "").replace(/^[^:]+:/, "");
    ctx.warnings.push({ page: ctx.page, message: `\uC2A4\uD0B5\uB41C \uC694\uC18C: ${localTag}`, code: "SKIPPED_IMAGE" });
  }
}
function mergeBlocksIntoCell(cell2, sink) {
  for (const b of sink) {
    if ((b.type === "paragraph" || b.type === "heading") && b.text) {
      cell2.text += (cell2.text ? "\n" : "") + b.text + (b.footnoteText ? ` (\uC8FC: ${b.footnoteText})` : "");
      (cell2.blocks ??= []).push(b);
    } else if (b.type === "image" || b.type === "table") {
      if (b.type === "image" && b.text) {
        cell2.text += (cell2.text ? "\n" : "") + `![image](${b.text})`;
      }
      ;
      (cell2.blocks ??= []).push(b);
      cell2.hasStructure = true;
    }
  }
}
function kordocTableChannel(tblEl, ctx) {
  const found = findKordocMarkedCell(tblEl, 0);
  if (!found) return null;
  const m = found.name.match(/^__kordoc_(?:h([1-6])(n)?|(toc|skip)|(summary))$/);
  if (!m) return null;
  if (m[3]) return { kind: "skip" };
  const text = collectSubListText(found.cell, ctx).trim();
  if (m[4]) return { kind: "quote", text };
  if (m[2]) {
    const first = Array.from(found.cell.parentNode?.childNodes ?? []).find((c) => c.nodeType === 1 && (c.tagName || "").replace(/^[^:]+:/, "") === "tc");
    const num = first && first !== found.cell ? collectSubListText(first, ctx).trim() : "";
    return { kind: "heading", level: Number(m[1]), text: /^\d{1,2}$/.test(num) ? `${num}. ${text}` : text };
  }
  return { kind: "heading", level: Number(m[1]), text };
}
function collectSubListText(el, ctx, depth = 0) {
  return inIndependentDeletionStory(ctx.shared.track, () => collectSubListContent(el, ctx, depth).text);
}
function collectSubListContent(el, ctx, depth = 0, sep = "\n") {
  const out = { text: "", blocks: [], hasStructure: false };
  if (depth > 10) return out;
  const parts = [];
  const children = el.childNodes;
  if (!children) return out;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType !== 1 || ctx.shared.track.deletedObjects.has(ch)) continue;
    const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
    if (tag === "p" || tag === "para") {
      let t = extractParagraphInfo(ch, ctx.styleMap, ctx).text;
      const ph = resolveParaHeading(ch, ctx);
      if (t && ph?.prefix) t = ph.prefix + " " + t;
      if (t) {
        parts.push(t);
        out.blocks.push({ type: "paragraph", text: t, pageNumber: ctx.page });
      }
      const tbls = [];
      findTopLevelTbls(ch, tbls, ctx.shared.track.deletedObjects);
      for (const tbl2 of tbls) {
        const built = buildSubListTable(tbl2, ctx, depth);
        if (built.text) parts.push(built.text);
        if (built.block) {
          out.blocks.push(built.block);
          out.hasStructure = true;
        }
      }
      for (const t2 of drawTextParaTexts(ch, ctx)) {
        parts.push(t2);
        out.blocks.push({ type: "paragraph", text: t2, pageNumber: ctx.page });
      }
    } else if (tag === "tbl") {
      const built = buildSubListTable(ch, ctx, depth);
      if (built.text) parts.push(built.text);
      if (built.block) {
        out.blocks.push(built.block);
        out.hasStructure = true;
      }
    } else {
      const sub = collectSubListContent(ch, ctx, depth + 1, sep);
      if (sub.text) parts.push(sub.text);
      out.blocks.push(...sub.blocks);
      if (sub.hasStructure) out.hasStructure = true;
    }
  }
  out.text = parts.join(sep).trim();
  return out;
}
function drawTextParaTexts(para2, ctx) {
  const out = [];
  const visit = (node, depth, inDrawText) => {
    if (depth > MAX_XML_DEPTH) return;
    const kids = node.childNodes;
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (ch.nodeType !== 1 || ctx.shared.track.deletedObjects.has(ch)) continue;
      const tag = (ch.tagName || ch.localName || "").replace(/^[^:]+:/, "");
      if (tag === "tbl" || tag === "footNote" || tag === "endNote") continue;
      if (tag === "drawText") {
        if (!inDrawText) visit(ch, depth + 1, true);
        continue;
      }
      if (inDrawText && (tag === "p" || tag === "para")) {
        let t = extractParagraphInfo(ch, ctx.styleMap, ctx).text.trim();
        const ph = resolveParaHeading(ch, ctx);
        if (t && ph?.prefix) t = ph.prefix + " " + t;
        if (t) out.push(t);
        continue;
      }
      visit(ch, depth + 1, inDrawText);
    }
  };
  visit(para2, 0, false);
  return out;
}
function buildSubListTable(el, ctx, depth) {
  const sink = [];
  const st = { rows: [], currentRow: [], cell: null, sourceId: el.getAttribute("id") ?? void 0 };
  walkSection(el, sink, st, [], ctx, depth + 1);
  let flat = convertTableToText(st.rows);
  if (st.caption) flat = captionedText(flat, st.caption, st.captionBelow);
  const built = [];
  completeTable(st, [], built, ctx);
  return { text: flat, block: built.find((b) => b.type === "table") ?? null };
}
function walkParagraphChildren(node, blocks, tableCtx, tableStack, ctx, depth = 0, onTbl) {
  if (depth > MAX_XML_DEPTH) return tableCtx;
  const children = node.childNodes;
  if (!children) return tableCtx;
  const walkChildren = (parent, d, inShape = false) => {
    if (d > MAX_XML_DEPTH) return;
    const kids = parent.childNodes;
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i];
      if (el.nodeType !== 1) continue;
      if (ctx.shared.track.deletedObjects.has(el)) continue;
      const tag = el.tagName || el.localName || "";
      const localTag = tag.replace(/^[^:]+:/, "");
      if (localTag === "tbl") {
        if (onTbl) onTbl();
        if (!tableCtx) {
          const chan = kordocTableChannel(el, ctx);
          if (chan) {
            if (chan.kind === "heading" && chan.text) {
              blocks.push({ type: "heading", level: chan.level, text: chan.text, pageNumber: ctx.page });
            } else if (chan.kind === "quote" && chan.text) {
              blocks.push({ type: "paragraph", text: chan.text, quote: true, pageNumber: ctx.page });
            }
            continue;
          }
        }
        if (tableCtx) tableStack.push(tableCtx);
        const newTable = { rows: [], currentRow: [], cell: null, inline: isInlineTbl(el), sourceId: el.getAttribute("id") ?? void 0 };
        inIndependentDeletionStory(ctx.shared.track, () => walkSection(el, blocks, newTable, tableStack, ctx, d + 1));
        tableCtx = completeTable(newTable, tableStack, blocks, ctx);
      } else if (localTag === "caption" && !inShape) {
        const cap = inIndependentDeletionStory(ctx.shared.track, () => collectSubListContent(el, ctx));
        if (cap.text) {
          if (tableCtx?.cell) mergeBlocksIntoCell(tableCtx.cell, [{ type: "paragraph", text: cap.text, pageNumber: ctx.page }]);
          else if (tableCtx) {
            tableCtx.caption = (tableCtx.caption ? tableCtx.caption + "\n" : "") + cap.text;
            if (cap.hasStructure) (tableCtx.captionBlocks ??= []).push(...cap.blocks);
            if (el.getAttribute("side") === "BOTTOM") tableCtx.captionBelow = true;
          } else blocks.push({ type: "paragraph", text: cap.text, pageNumber: ctx.page });
        }
      } else if (localTag === "pic" || localTag === "shape" || localTag === "drawingObject") {
        if (tableCtx?.cell) {
          const sink = [];
          handleShape(el, sink, ctx);
          mergeBlocksIntoCell(tableCtx.cell, sink);
        } else {
          handleShape(el, blocks, ctx);
        }
      } else if (localTag === "drawText") {
        if (tableCtx?.cell) {
          const sink = [];
          extractDrawTextBlocks(el, sink, ctx);
          mergeBlocksIntoCell(tableCtx.cell, sink);
        } else {
          extractDrawTextBlocks(el, blocks, ctx);
        }
      } else if (localTag === "r" || localTag === "run" || localTag === "ctrl") {
        walkChildren(el, d + 1, inShape);
      } else if (localTag === "rect" || localTag === "ellipse" || localTag === "polygon" || localTag === "line" || localTag === "arc" || localTag === "curve" || localTag === "connectLine" || localTag === "container") {
        walkChildren(el, d + 1, true);
      }
    }
  };
  walkChildren(node, depth);
  return tableCtx;
}
function extractDrawTextBlocks(drawTextNode, blocks, ctx) {
  inIndependentDeletionStory(ctx.shared.track, () => extractDrawTextStory(drawTextNode, blocks, ctx));
}
function extractDrawTextStory(drawTextNode, blocks, ctx) {
  const children = drawTextNode.childNodes;
  if (!children) return;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType !== 1) continue;
    const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
    if (tag === "subList" || tag === "p" || tag === "para") {
      if (tag === "subList") {
        extractDrawTextStory(child, blocks, ctx);
      } else {
        const info = extractParagraphInfo(child, ctx.styleMap, ctx);
        let text = info.text.trim();
        const ph = resolveParaHeading(child, ctx);
        if (text) {
          if (ph?.prefix) text = ph.prefix + " " + text;
          const block = { type: "paragraph", text, style: info.style ?? void 0, pageNumber: ctx.page };
          if (info.href) block.href = info.href;
          if (info.footnote) block.footnoteText = info.footnote;
          if (info.footnoteBlocks) block.footnoteBlocks = info.footnoteBlocks;
          blocks.push(block);
        }
        walkParagraphChildren(child, blocks, null, [], ctx);
      }
    }
  }
}
function memoOf(fieldBegin, ctx) {
  if ((fieldBegin.getAttribute("type") || "").toUpperCase() !== "MEMO") return void 0;
  const params = {};
  const kids = findChildByLocalName(fieldBegin, "parameters")?.childNodes;
  for (let i = 0; i < (kids?.length ?? 0); i++) {
    const ch = kids[i];
    if (ch.nodeType === 1 && ch.getAttribute("name")) params[ch.getAttribute("name")] = (ch.textContent || "").trim();
  }
  const lines = [];
  const kids2 = findChildByLocalName(fieldBegin, "subList")?.childNodes;
  for (let i = 0; i < (kids2?.length ?? 0); i++) {
    const p = kids2[i];
    if (p.nodeType !== 1 || (p.tagName || p.localName || "").replace(/^[^:]+:/, "") !== "p") continue;
    const t = extractParagraphInfo(p, ctx.styleMap, ctx).text;
    if (t) lines.push(t.replace(/\\([$<])/g, "$1"));
  }
  const num = Number(params.Number);
  const memo = { text: lines.join("\n") };
  if (params.Author) memo.author = params.Author;
  if (params.CreateDateTime) memo.createdAt = params.CreateDateTime;
  if (params.Number !== void 0 && Number.isFinite(num)) memo.number = num;
  return memo;
}
function extractParagraphInfo(para2, styleMap, ctx) {
  let text = "";
  let href;
  let footnote;
  let noteBlocks;
  let noteHasTable = false;
  let charPrId;
  const linkRanges = [];
  const openFields = [];
  const memos = [];
  const onFieldBegin = (el) => {
    const url = extractHyperlinkHref(el);
    if (url) {
      linkRanges.push({ url, start: text.length });
      openFields.push({ rangeIdx: linkRanges.length - 1 });
      if (!href) href = url;
    } else if (ctx && (el.getAttribute("type") || "").toUpperCase() === "MEMO") {
      const memo = ctx.shared.memos.seen.has(el) ? void 0 : memoOf(el, ctx);
      ctx.shared.memos.seen.add(el);
      openFields.push(memo ? { memo, start: text.length } : {});
    } else {
      const guide = clickHereGuide(el);
      openFields.push(guide ? { guide, start: text.length } : {});
    }
  };
  const onFieldEnd = () => {
    const open = openFields.pop();
    if (open?.memo && open.start !== void 0) memos.push({ ...open.memo, raw: text.slice(open.start) });
    if (open?.rangeIdx !== void 0) linkRanges[open.rangeIdx].end = text.length;
    if (open?.guide !== void 0 && open.start !== void 0) {
      const value = text.slice(open.start).replace(/\\([$<])/g, "$1");
      if (value && (value === open.guide || value.trimEnd() === open.guide)) {
        text = text.slice(0, open.start) + PH_OPEN + text.slice(open.start) + PH_CLOSE;
      }
    }
  };
  const addNote = (noteEl, tag) => {
    if (isInDeletedRange(ctx)) return;
    const endnote = tag === "endNote" || tag === "en";
    text += noteRefMark(noteAttrsOf(noteEl), endnote ? ctx?.noteFormats?.endnote : ctx?.noteFormats?.footnote);
    const sub = ctx ? collectSubListContent(noteEl, ctx, 0, " ") : void 0;
    const noteText = sub ? sub.text : extractTextFromNode(noteEl);
    if (noteText) footnote = (footnote ? footnote + "; " : "") + noteText;
    if (sub) {
      (noteBlocks ??= []).push(...sub.blocks);
      if (sub.hasStructure) noteHasTable = true;
    }
  };
  const handleCtrl = (ctrlEl) => {
    const kids = ctrlEl.childNodes;
    if (!kids) return;
    for (let j = 0; j < kids.length; j++) {
      const k = kids[j];
      if (k.nodeType !== 1) continue;
      const ktag = (k.tagName || k.localName || "").replace(/^[^:]+:/, "");
      if (isInDeletedRange(ctx) && DELETABLE_OBJECT_TAGS.has(ktag)) {
        ctx.shared.track.deletedObjects.add(k);
        collectImageRefs(k, ctx.shared.track.deletedImageRefs);
        continue;
      }
      switch (ktag) {
        // 머리말/꼬리말 — 문서당 1회 수집, 본문 앞/뒤 배치
        // 페이지 번호 크롬(autoNum PAGE + 문자 없는 잔여 텍스트, 예: "- 1 -")은 본문 정보가
        // 아니므로 방출하지 않는다
        case "header":
        case "footer": {
          if (!ctx || isInDeletedRange(ctx)) break;
          const t = collectSubListText(k, ctx);
          if (t && hasPageAutoNum(k) && !new RegExp("\\p{L}", "u").test(t)) break;
          if (t) {
            const bucket = ktag === "header" ? ctx.shared.pageText.headers : ctx.shared.pageText.footers;
            if (!bucket.includes(t)) bucket.push(t);
          }
          break;
        }
        // 각주/미주 — 개체 자리에 참조 부호, 본문은 해당 문단의 footnote로 인라인 보존
        case "footNote":
        case "endNote":
          addNote(k, ktag);
          break;
        // 하이퍼링크 — fieldBegin type=HYPERLINK의 Path 파라미터 (extent 오프셋 추적)
        case "fieldBegin":
          onFieldBegin(k);
          break;
        case "fieldEnd":
          onFieldEnd();
          break;
        // 변경추적 — 삭제 구간(deleteBegin~End)의 텍스트는 출력 제외 (최종본 상태 재현)
        case "deleteBegin":
          if (ctx) ctx.shared.track.deleteDepth++;
          break;
        case "deleteEnd":
          if (ctx && ctx.shared.track.deleteDepth > 0) ctx.shared.track.deleteDepth--;
          break;
        case "insertBegin":
        case "insertEnd":
          break;
        // 삽입분은 최종본에 포함
        // 숨은 설명 — 본문 혼입 차단
        case "hiddenComment": {
          if (ctx?.warnings && extractTextFromNode(k)) {
            ctx.warnings.push({ page: ctx.page, message: "\uC228\uC740 \uC124\uBA85 \uD14D\uC2A4\uD2B8 \uC81C\uC678: hiddenComment", code: "HIDDEN_TEXT_FILTERED" });
          }
          break;
        }
        // 자동번호 — 주석 머리 번호("1)"·"문1）")·캡션 번호("<그림 1>")만 그린다. 쪽번호 등은 종전대로 미방출
        case "autoNum":
          if (!isInDeletedRange(ctx)) text += noteAutoNumOf(k);
          break;
        // 콘텐츠 없는 제어 요소 — 스킵
        case "bookmark":
        case "pageNum":
        case "pageNumCtrl":
        case "pageHiding":
        case "newNum":
        case "indexmark":
        case "colPr":
          break;
        // 캡션 — walkParagraphChildren의 caption 분기가 보존하므로 손실 경고 대상 아님
        case "caption":
          break;
        // 미지원 요소 — 텍스트를 가졌으면 무음 손실 대신 경고
        default: {
          if (ctx?.warnings && extractTextFromNode(k)) {
            ctx.warnings.push({ page: ctx.page, message: `\uBBF8\uC9C0\uC6D0 \uC81C\uC5B4 \uC694\uC18C\uC758 \uD14D\uC2A4\uD2B8 \uC190\uC2E4: ${ktag}`, code: "UNSUPPORTED_ELEMENT" });
          }
        }
      }
    }
  };
  const walk = (node, depth = 0) => {
    if (depth > MAX_XML_DEPTH) return;
    const children = node.childNodes;
    if (!children) return;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.nodeType === 3 || child.nodeType === 4) {
        const t = child.textContent || "";
        if (child.nodeType === 3 && !/\S/.test(t) && (node.localName ?? "").replace(/^[^:]+:/, "") !== "t") continue;
        if (isInDeletedRange(ctx)) {
          if (t && ctx && !ctx.shared.track.warned) {
            ctx.shared.track.warned = true;
            ctx.warnings?.push({ page: ctx.page, message: "\uBCC0\uACBD\uCD94\uC801 \uC0AD\uC81C \uD14D\uC2A4\uD2B8 \uCD9C\uB825 \uC81C\uC678", code: "HIDDEN_TEXT_FILTERED" });
          }
        } else {
          text += escapeLiteralTags(escapeLiteralDollar(t.replace(/\x1E/g, "")));
        }
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = (child.tagName || child.localName || "").replace(/^[^:]+:/, "");
      if (isInDeletedRange(ctx) && DELETABLE_OBJECT_TAGS.has(tag)) {
        ctx.shared.track.deletedObjects.add(child);
        collectImageRefs(child, ctx.shared.track.deletedImageRefs);
        continue;
      }
      switch (tag) {
        case "t":
          walk(child, depth + 1);
          break;
        // 자식 순회 (tab 등 하위 요소 처리)
        // 탭 — 채움(leader≠0, 목차 점선) 탭도 보통 탭. 채움선은 글이 아니라 내지 않고 뒤 글은 남긴다(PDF tab-leaders 가
        // 점 채움을 탭 하나로 바꾸고 쪽 번호를 남기는 것과 같다). 종전엔 채움 탭 뒤를 쪽 번호로 보고 잘라, 목차 쪽 번호만이 아니라
        // 일정표 "사용자 의견조사 ····· '26년 8~9월"(gate-fill 36646162)의 일정, 줄바꿈 뒤 다음 목차 항목
        // "<참고2> 직종별사업체노동력조사 개요"(rhwp issue6044)까지 사라졌다
        // (채움 탭은 목차 항목 판정까지 TOC_LEADER 표지로 들고 가다 보통 탭으로 바꾼다 — toc-entry.ts)
        case "tab":
          text += /^(?:|0|NONE)$/i.test(child.getAttribute("leader") ?? "") ? "	" : TOC_LEADER;
          break;
        case "br":
          if ((child.getAttribute("type") || "line") === "line") text += "\n";
          break;
        case "lineBreak":
          text += "\n";
          break;
        // 강제 줄바꿈 — ref 추출기·소스맵 스캐너와 동일 모델
        // 고정폭·묶음 빈칸 — 묶음 빈칸(nbSpace)을 빠뜨리면 "2026.<nbSpace/>9." 가 "2026.9." 로 붙는다
        case "fwSpace":
        case "hwSpace":
        case "nbSpace":
          text += " ";
          break;
        // 테이블 자체는 walkSection에서 처리 — 글자취급(inline) 표만 경계 마커를 남겨
        // 표 앞뒤 텍스트를 문서 순서대로 분할 방출할 수 있게 한다 (#49/#50).
        // float·페이지 앵커 표는 텍스트 흐름 불참(reflow 모델 정합) — 종전대로 텍스트 뒤 방출
        case "tbl":
          if (isInlineTbl(child)) text += "";
          break;
        // 글자 겹치기 — 겹친 글은 composeText 속성에 있어 종전엔 통째로 빠졌다(법령 서식 원 번호 ⑯·⑰, 시험지 네모 번호 10)
        case "compose":
          if (!isInDeletedRange(ctx)) text += escapeLiteralTags(escapeLiteralDollar(composeText(child.getAttribute("composeText") ?? "", (child.getAttribute("circleType") ?? "CHAR") !== "CHAR")));
          break;
        // 양식 선택 상자·라디오 단추 — 한컴이 그리는 상자 기호와 캡션 글 (종전엔 통째로 빠졌다: form-002 "원천기술형"·서울 결재 "부분공개")
        // 지운 구간의 양식 단추·수식은 글처럼 내지 않는다 (최종본)
        case "checkBtn":
        case "radioBtn":
          if (!isInDeletedRange(ctx)) text += formButtonText(child, tag === "radioBtn");
          break;
        // 하이퍼링크
        case "hyperlink": {
          const url = child.getAttribute("url") || child.getAttribute("href") || "";
          if (url) {
            const safe = sanitizeHref(url);
            if (safe) href = safe;
          }
          walk(child, depth + 1);
          break;
        }
        // 각주/미주
        case "footNote":
        case "endNote":
        case "fn":
        case "en":
          addNote(child, tag);
          break;
        // 대체 표현 묶음 — 한컴은 지원하는 hp:case 하나만 그린다(차트, 없으면 hp:default 의 OLE).
        // 둘 다 순회하면 같은 캡션이 두 번 나온다 (1790387 [그림 5] 이중 방출)
        case "switch": {
          const branch = findChildByLocalName(child, "case") ?? findChildByLocalName(child, "default");
          if (branch) walk(branch, depth + 1);
          break;
        }
        // 제어 요소 — 선별 순회 (머리말/꼬리말/각주/하이퍼링크/변경추적, v3.0)
        case "ctrl":
          handleCtrl(child);
          break;
        // run 직계 fieldBegin (비표준 경로) — 하이퍼링크 URL·extent 추적
        case "fieldBegin":
          onFieldBegin(child);
          break;
        // run 직계 변경추적 마커 (비표준 경로)
        case "deleteBegin":
          if (ctx) ctx.shared.track.deleteDepth++;
          break;
        case "deleteEnd":
          if (ctx && ctx.shared.track.deleteDepth > 0) ctx.shared.track.deleteDepth--;
          break;
        case "insertBegin":
        case "insertEnd":
          break;
        case "fieldEnd":
          onFieldEnd();
          break;
        case "parameters":
        case "stringParam":
        case "integerParam":
        case "boolParam":
        case "floatParam":
        case "secPr":
        // 섹션 속성 (페이지 설정 등)
        case "colPr":
        // 다단 속성
        case "linesegarray":
        case "lineseg":
        // 레이아웃 정보
        // 도형/이미지 요소 — 대체텍스트("사각형입니다." 등) 누출 방지 (walkParagraphChildren에서 처리)
        case "pic":
        case "shape":
        case "drawingObject":
        case "shapeComment":
        case "drawText":
          break;
        // 수식: <hp:equation> 내부의 <hp:script> 에 HULK-style equation
        // 스크립트가 담겨 있음. hml-equation-parser 로 LaTeX 변환 후 `$...$`
        // 로 래핑. 실패/빈 스크립트면 무시 (대체 텍스트 누출 방지).
        case "equation": {
          if (isInDeletedRange(ctx)) break;
          const script = findChildByLocalName(child, "script");
          const raw = script ? extractTextFromNode(script) : "";
          if (raw.trim()) {
            try {
              const latex = hwpEquationToLatex(raw).trim();
              if (latex) text += " $" + latex.replace(/\$/g, "\\$") + "$ ";
            } catch {
              if (ctx?.warnings) {
                ctx.warnings.push({
                  page: ctx.page,
                  message: `\uC218\uC2DD LaTeX \uBCC0\uD658 \uC2E4\uD328 \u2014 \uC218\uC2DD \uD14D\uC2A4\uD2B8 \uC81C\uC678: ${raw.trim().slice(0, 40)}`,
                  code: "PARTIAL_PARSE"
                });
              }
            }
          }
          break;
        }
        // run 요소 — hp:r 은 charPrIDRef 를 문단 대표 스타일로. 첨자 글자 모양이면 이 run 이 더한 글을 <sup>·<sub> 로
        // (개체·각주 등 컨트롤을 품은 run·필드 경계가 걸친 run 은 글 위치가 섞여 감싸지 않는다)
        case "r":
        case "run": {
          const runCharPr = child.getAttribute("charPrIDRef");
          if (tag === "r" && runCharPr && !charPrId) charPrId = runCharPr;
          const script = runCharPr ? styleMap?.charProperties.get(runCharPr)?.script : void 0;
          const start = text.length, nLinks = linkRanges.length, nOpen = openFields.length;
          walk(child, depth + 1);
          if (script && linkRanges.length === nLinks && openFields.length === nOpen && runHasOnlyText(child)) {
            const added = text.slice(start);
            if (added && !/[\x1E\n$]/.test(added)) text = text.slice(0, start) + wrapScript(added, script);
          }
          break;
        }
        default:
          walk(child, depth + 1);
          break;
      }
    }
  };
  walk(para2);
  {
    const applied = [];
    const closed = linkRanges.filter((r) => r.end !== void 0 && r.end > r.start).sort((a, b) => b.start - a.start);
    for (const r of closed) {
      if (applied.some(([s, e]) => r.start < e && r.end > s)) continue;
      const anchor = text.slice(r.start, r.end);
      if (!anchor.trim() || /[\n\x1E\[\]]/.test(anchor)) continue;
      text = text.slice(0, r.start) + `[${anchor}](${r.url})` + text.slice(r.end);
      applied.push([r.start, r.end]);
    }
    if (applied.length) href = void 0;
  }
  text = tidyScriptTags(text);
  const toc = takeTocLeaders(text);
  text = toc.text;
  const tocEntry = toc.tocEntry;
  const cleanParaText = (raw) => {
    let t = raw.replace(/[ \t]+/g, " ").trim();
    if (/^그림입니다\.?\s*원본\s*그림의\s*(이름|크기)/.test(t)) t = "";
    t = t.replace(/그림입니다\.?\s*원본\s*그림의\s*(이름|크기)[^\n]*(\n[^\n]*원본\s*그림의\s*(이름|크기)[^\n]*)*/g, "").trim();
    return t.replace(/^(?:모서리가 둥근 |둥근 )?(?:사각형|직사각형|정사각형|원|타원|삼각형|선|직선|곡선|화살표|오각형|육각형|팔각형|별|십자|구름|마름모|도넛|평행사변형|사다리꼴|개체|그리기\s?개체|묶음\s?개체|글상자|표|그림|OLE\s?개체)\s?입니다\.?$/gm, "").trim();
  };
  let segments;
  if (text.includes("")) {
    segments = text.split("").map((s) => cleanParaText(stripPlaceholderMarks(s)));
    text = text.replace(/\x1E/g, "");
  }
  let cleanText = cleanParaText(segments ? stripPlaceholderMarks(text) : text);
  let placeholderSpans;
  if (cleanText.includes(PH_OPEN)) {
    placeholderSpans = [];
    for (const part of cleanText.split(/(\x1C[^\x1C\x1D]*\x1D)/)) {
      if (!part) continue;
      if (part.startsWith(PH_OPEN)) placeholderSpans.push({ text: part.slice(1, -1), placeholder: true });
      else placeholderSpans.push({ text: stripPlaceholderMarks(part) });
    }
    cleanText = stripPlaceholderMarks(cleanText);
    if (ctx?.shared.includeFieldPlaceholders || !placeholderSpans.some((s) => s.placeholder && s.text)) placeholderSpans = void 0;
  }
  let style;
  if (styleMap && charPrId) {
    const charProp = styleMap.charProperties.get(charPrId);
    if (charProp) {
      style = {};
      if (charProp.fontSize) style.fontSize = charProp.fontSize;
      if (charProp.bold) style.bold = true;
      if (charProp.italic) style.italic = true;
      if (charProp.fontName) style.fontName = charProp.fontName;
      if (!style.fontSize && !style.bold && !style.italic) style = void 0;
    }
  }
  for (const open of openFields) if (open.memo && open.start !== void 0) memos.push({ ...open.memo, raw: text.slice(open.start) });
  if (memos.length && ctx) {
    const unescape = (s) => s.replace(/\\([$<])/g, "$1");
    const paragraph = unescape(cleanText);
    for (const { raw, ...memo } of memos) {
      const anchor = unescape(stripPlaceholderMarks(raw).replace(/\x1E/g, "").replace(/[ \t]+/g, " ").trim());
      ctx.shared.memos.list.push({ ...memo, anchor, paragraph, offset: Math.max(0, paragraph.indexOf(anchor)) });
    }
  }
  return { text: cleanText, href, footnote, footnoteBlocks: noteHasTable ? noteBlocks : void 0, style, segments, placeholderSpans, ...tocEntry ? { tocEntry } : {} };
}

// src/hwpx/zip-sections.ts
function extractFromBrokenZip(buffer, options) {
  const data = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let pos = 0;
  const blocks = [];
  const warnings = [
    { code: "BROKEN_ZIP_RECOVERY", message: "\uC190\uC0C1\uB41C ZIP \uAD6C\uC870 \u2014 Local File Header \uAE30\uBC18 \uBCF5\uAD6C \uBAA8\uB4DC" }
  ];
  let totalDecompressed = 0;
  let entryCount = 0;
  let sectionNum = 0;
  const shared = createSectionShared();
  while (pos < data.length - 30) {
    if (data[pos] !== 80 || data[pos + 1] !== 75 || data[pos + 2] !== 3 || data[pos + 3] !== 4) {
      pos++;
      while (pos < data.length - 30) {
        if (data[pos] === 80 && data[pos + 1] === 75 && data[pos + 2] === 3 && data[pos + 3] === 4) break;
        pos++;
      }
      continue;
    }
    if (++entryCount > MAX_ZIP_ENTRIES) break;
    const method = view.getUint16(pos + 8, true);
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    if (nameLen > 1024 || extraLen > 65535) {
      pos += 30 + nameLen + extraLen;
      continue;
    }
    const fileStart = pos + 30 + nameLen + extraLen;
    if (fileStart + compSize > data.length) break;
    if (compSize === 0 && method !== 0) {
      pos = fileStart;
      continue;
    }
    const nameBytes = data.slice(pos + 30, pos + 30 + nameLen);
    const name = new TextDecoder().decode(nameBytes);
    if (isPathTraversal(name)) {
      pos = fileStart + compSize;
      continue;
    }
    const fileData = data.slice(fileStart, fileStart + compSize);
    pos = fileStart + compSize;
    if (!name.toLowerCase().includes("section") || !name.endsWith(".xml")) continue;
    try {
      let content;
      if (method === 0) {
        content = new TextDecoder().decode(fileData);
      } else if (method === 8) {
        const decompressed = inflateRawSync(Buffer.from(fileData), { maxOutputLength: MAX_DECOMPRESS_SIZE });
        content = new TextDecoder().decode(decompressed);
      } else {
        continue;
      }
      totalDecompressed += content.length * 2;
      if (totalDecompressed > MAX_DECOMPRESS_SIZE) throw new KordocError("\uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC");
      sectionNum++;
      const secBlocks = parseSectionXml(content, void 0, warnings, sectionNum, shared);
      for (const b of secBlocks) b.pageNumber = sectionNum;
      blocks.push(...secBlocks);
    } catch {
      continue;
    }
  }
  if (blocks.length === 0) throw new KordocError("\uC190\uC0C1\uB41C HWPX\uC5D0\uC11C \uC139\uC158 \uB370\uC774\uD130\uB97C \uBCF5\uAD6C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  applyPageText(blocks, shared);
  const markdown = blocksToMarkdown(blocks, { tableFormat: options?.tableFormat });
  return { markdown, blocks, warnings: warnings.length > 0 ? warnings : void 0 };
}
async function readKordocLayout(zip) {
  const file = zip.file("Contents/content.hpf") ?? zip.file("content.hpf");
  if (!file) return null;
  try {
    const xml = await readZipEntry(file, "text");
    if (!/<opf:meta\b[^>]*name="generator"[^>]*content="kordoc"/.test(xml)) return null;
    return xml.match(/<opf:meta\b[^>]*name="kordoc-layout"[^>]*content="([^"]*)"/)?.[1] ?? null;
  } catch {
    return null;
  }
}
async function resolveSectionPaths(zip) {
  const manifestPaths = ["Contents/content.hpf", "content.hpf"];
  for (const mp of manifestPaths) {
    const mpLower = mp.toLowerCase();
    const file = zip.file(mp) || Object.values(zip.files).find((f) => f.name.toLowerCase() === mpLower) || null;
    if (!file) continue;
    const xml = await readZipEntry(file, "text");
    const paths = parseSectionPathsFromManifest(xml);
    if (paths.length > 0) return paths;
  }
  const sectionFiles = zip.file(/[Ss]ection\d+\.xml$/);
  return sectionFiles.map((f) => f.name).sort(compareSectionPaths);
}
function parseSectionPathsFromManifest(xml) {
  const parser = createXmlParser();
  const doc = parser.parseFromString(stripDtd(xml), "text/xml");
  const opf = "http://www.idpf.org/2007/opf/";
  const namespacedItems = doc.getElementsByTagNameNS(opf, "item");
  const namespacedSpine = doc.getElementsByTagNameNS(opf, "itemref");
  const items = namespacedItems.length ? namespacedItems : doc.getElementsByTagName("opf:item");
  const spine = namespacedSpine.length ? namespacedSpine : doc.getElementsByTagName("opf:itemref");
  const idToHref = /* @__PURE__ */ new Map();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const id = item.getAttribute("id") || "";
    const href = normalizeSectionHref(item.getAttribute("href") || "");
    if (id && href) idToHref.set(id, href);
  }
  if (spine.length > 0) {
    const ordered = [];
    for (let i = 0; i < spine.length; i++) {
      const href = idToHref.get(spine[i].getAttribute("idref") || "");
      if (href) ordered.push(href);
    }
    if (ordered.length > 0) return ordered;
  }
  return Array.from(idToHref.values()).sort(compareSectionPaths);
}

// src/hwpx/template-zip.ts
var MAX_XML = 32 * 1024 * 1024;
async function readText(zip, name, budget) {
  const s = await readZipEntry(zip.file(name), "text", budget.used);
  budget.used += s.length;
  return s;
}
function assertWellFormed(xml, name) {
  if (xml.length > MAX_XML) throw new KordocError(`\uACAC\uBCF8 ${name} \uC774 \uB108\uBB34 \uD07D\uB2C8\uB2E4 (${(xml.length / 1048576).toFixed(1)}MB)`);
  if (/<!DOCTYPE/i.test(xml)) throw new KordocError(`\uACAC\uBCF8 ${name} \uC5D0 DOCTYPE \uC774 \uC788\uC2B5\uB2C8\uB2E4 \u2014 \uD55C\uAE00 \uC800\uC7A5\uBCF8\uC774 \uC544\uB2D9\uB2C8\uB2E4`);
  const issues = [];
  createXmlParser(issues).parseFromString(xml, "text/xml");
  if (issues.some((w) => !/경고/.test(w.message))) throw new KordocError(`\uACAC\uBCF8 ${name} XML \uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4: ${issues[0].message}`);
}
async function loadTemplateZip(template) {
  const buf = template instanceof Uint8Array ? template.buffer.slice(template.byteOffset, template.byteOffset + template.byteLength) : template;
  precheckZipSize(buf, MAX_DECOMPRESS_SIZE, MAX_ZIP_ENTRIES);
  let zip;
  try {
    zip = await JSZip.loadAsync(buf);
  } catch {
    throw new KordocError("\uACAC\uBCF8\uC774 HWPX(zip)\uAC00 \uC544\uB2D9\uB2C8\uB2E4 \u2014 \uD55C\uAE00\uC5D0\uC11C .hwpx \uB85C \uC800\uC7A5\uD55C \uD30C\uC77C\uC744 \uC4F0\uC138\uC694 (.hwp \uB294 kordoc \uC73C\uB85C \uBA3C\uC800 \uBCC0\uD658)");
  }
  const names = Object.keys(zip.files);
  if (names.length > MAX_ZIP_ENTRIES) throw new KordocError("\uACAC\uBCF8 ZIP \uC5D4\uD2B8\uB9AC \uC218 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
  const bad = names.find((n) => n.split("/").includes("..") || n.startsWith("/") || n.includes("\\") || /^[A-Za-z]:/.test(n));
  if (bad) throw new KordocError(`\uACAC\uBCF8 ZIP \uC5D0 \uD5C8\uC6A9\uD558\uC9C0 \uC54A\uB294 \uACBD\uB85C\uAC00 \uC788\uC2B5\uB2C8\uB2E4: ${bad.slice(0, 80)}`);
  const budget = { used: 0 };
  const manifest = zip.file("META-INF/manifest.xml");
  if (manifest && isEncryptedHwpx(await readText(zip, "META-INF/manifest.xml", budget))) {
    throw new KordocError("\uC554\uD638\uAC00 \uAC78\uB9B0 \uACAC\uBCF8\uC785\uB2C8\uB2E4 \u2014 \uD55C\uAE00\uC5D0\uC11C \uC554\uD638\uB97C \uD480\uACE0 \uC800\uC7A5\uD55C \uD30C\uC77C\uC744 \uC4F0\uC138\uC694");
  }
  const sections = await resolveSectionPaths(zip);
  if (!sections.length || !zip.file(sections[0]) || !zip.file("Contents/header.xml")) {
    throw new KordocError("\uACAC\uBCF8 HWPX \uC5D0 Contents/header.xml \uB610\uB294 section0.xml \uC774 \uC5C6\uC2B5\uB2C8\uB2E4");
  }
  const sectionXmls = [];
  for (const [i, name] of sections.entries()) {
    if (!zip.file(name)) throw new KordocError(`\uACAC\uBCF8 HWPX \uC5D0 ${name} \uC774 \uC5C6\uC2B5\uB2C8\uB2E4`);
    const xml = await readText(zip, name, budget);
    if (i === 0) assertWellFormed(xml, name);
    else try {
      assertWellFormed(xml, name);
    } catch {
      sectionXmls.push("");
      continue;
    }
    sectionXmls.push(xml);
  }
  const headerXml = await readText(zip, "Contents/header.xml", budget);
  assertWellFormed(headerXml, "header.xml");
  const masterXmls = [];
  for (const name of names) if (/^Contents\/masterpage\d*\.xml$/i.test(name)) masterXmls.push(await readText(zip, name, budget));
  return { zip, sections, sectionXmls, headerXml, masterXmls, budget };
}
var escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
async function packTemplateZip(t, p) {
  const { zip, sections, budget } = t;
  const names = Object.keys(zip.files);
  const nameSet = new Set(names);
  const hpfName = zip.file("Contents/content.hpf") ? "Contents/content.hpf" : names.find((n) => /content\.hpf$/i.test(n));
  let hpf = hpfName ? await readText(zip, hpfName, budget) : "";
  const drop = /* @__PURE__ */ new Set([...sections.slice(1), "Preview/PrvImage.png"]);
  const resolveHref = (href) => nameSet.has(href) ? href : nameSet.has(`Contents/${href}`) ? `Contents/${href}` : href;
  const refs = /* @__PURE__ */ new Set();
  for (const xml of [p.newSection, p.headerXml, ...t.masterXmls]) for (const m of xml.matchAll(/\bbinaryItemIDRef="([^"]{1,256})"/g)) refs.add(m[1]);
  const ITEM_RE = /<opf:item\b[^>]{0,4096}>/g;
  for (const m of hpf.matchAll(ITEM_RE)) {
    const id = /\bid="([^"]{0,256})"/.exec(m[0])?.[1] ?? "", name = resolveHref(/\bhref="([^"]{0,1024})"/.exec(m[0])?.[1] ?? "");
    if (/^BinData\//i.test(name) && !refs.has(id)) drop.add(name);
  }
  if (hpf) {
    const droppedIds = /* @__PURE__ */ new Set();
    hpf = hpf.replace(ITEM_RE, (tag) => {
      if (!drop.has(resolveHref(/\bhref="([^"]{0,1024})"/.exec(tag)?.[1] ?? ""))) return tag;
      const id = /\bid="([^"]{0,256})"/.exec(tag)?.[1];
      if (id) droppedIds.add(id);
      return "";
    });
    hpf = hpf.replace(/<opf:itemref\b[^>]{0,4096}?\bidref="([^"]{0,256})"[^>]{0,4096}?\/>/g, (tag, id) => droppedIds.has(id) ? "" : tag);
    if (p.title) hpf = hpf.replace(/<opf:title>[^<]{0,65536}<\/opf:title>|<opf:title\/>/, `<opf:title>${escapeXml(p.title)}</opf:title>`);
  }
  const replaced = /* @__PURE__ */ new Map([
    [sections[0], p.newSection],
    ["Contents/header.xml", p.headerXml],
    ["Preview/PrvText.txt", p.prvText]
  ]);
  if (hpfName) replaced.set(hpfName, hpf);
  const dropRes = [...drop].map((n) => new RegExp(`rdf:(?:about|resource)="${escRe(n)}"`));
  const out = new JSZip();
  out.file("mimetype", "application/hwp+zip", { compression: "STORE" });
  for (const name of names) {
    const f = zip.files[name];
    if (f.dir || name === "mimetype" || drop.has(name)) continue;
    if (replaced.has(name)) {
      out.file(name, replaced.get(name), { compression: "DEFLATE" });
      replaced.delete(name);
      continue;
    }
    const bytes = await readZipEntry(f, "uint8array", budget.used);
    budget.used += bytes.length;
    let data = bytes;
    if (name === "settings.xml") data = new TextDecoder().decode(bytes).replace(/<ha:CaretPosition\b[^>]{0,1024}\/>/, `<ha:CaretPosition listIDRef="0" paraIDRef="0" pos="0"/>`);
    if (name === "META-INF/container.rdf" && drop.size) {
      data = new TextDecoder().decode(bytes).replace(
        /<rdf:Description\b[^>]{0,1024}>(?:(?!<\/rdf:Description>)[\s\S]){0,8192}<\/rdf:Description>/g,
        (block) => dropRes.some((re) => re.test(block)) ? "" : block
      );
    }
    out.file(name, data, { compression: "DEFLATE" });
  }
  for (const [name, data] of replaced) out.file(name, data, { compression: "DEFLATE" });
  return out.generateAsync({ type: "arraybuffer" });
}

// src/hwpx/template-scan.ts
var local = (name) => name.replace(/^[^:]+:/, "");
var OPEN_TAG = /<([\w.-]+(?::[\w.-]+)?)(?:"[^"]*"|'[^']*'|[^>"'/]|\/(?!>))*(\/?)>/y;
function elementAt(xml, lt) {
  OPEN_TAG.lastIndex = lt;
  const m = OPEN_TAG.exec(xml);
  if (!m) return null;
  const openEnd = lt + m[0].length;
  if (m[2] === "/") return { name: m[1], start: lt, openEnd, end: openEnd, selfClosing: true };
  const end = findElementEnd(xml, lt);
  return end < 0 ? null : { name: m[1], start: lt, openEnd, end, selfClosing: false };
}
function childElements2(xml, el) {
  if (el.selfClosing) return [];
  const out = [];
  const closeAt = el.end - `</${el.name}>`.length;
  let pos = el.openEnd;
  while (pos < closeAt) {
    const lt = xml.indexOf("<", pos);
    if (lt < 0 || lt >= closeAt || xml.startsWith("</", lt)) break;
    if (xml.startsWith("<!--", lt) || xml.startsWith("<?", lt)) {
      const gt = xml.indexOf(">", lt);
      if (gt < 0) break;
      pos = gt + 1;
      continue;
    }
    const ch = elementAt(xml, lt);
    if (!ch) break;
    out.push(ch);
    pos = ch.end;
  }
  return out;
}
var childBy = (xml, el, name) => childElements2(xml, el).filter((c) => local(c.name) === name);
function removeElements(xml, names) {
  const splices = [];
  const re = new RegExp(`<(?:\\w+:)?(?:${names.join("|")})(?=[\\s/>])`, "g");
  let m;
  while ((m = re.exec(xml)) !== null) {
    const el = elementAt(xml, m.index);
    if (!el) break;
    splices.push({ start: el.start, end: el.end, replacement: "" });
    re.lastIndex = el.end;
  }
  return splices.length ? applySplices(xml, splices) : xml;
}
var ENTITY = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
function decodeXml(s) {
  return s.replace(/&(#x[0-9a-f]{1,8}|#\d{1,10}|\w{1,10});/gi, (m, e) => {
    if (e[0] !== "#") return ENTITY[e] ?? m;
    const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isInteger(cp) && cp >= 0 && cp <= 1114111 ? String.fromCodePoint(cp) : "\uFFFD";
  });
}
var maxOf = (xs) => xs.reduce((a, b) => b > a ? b : a, 0);
var INLINE_CH = { tab: "	", fwSpace: " ", nbSpace: "\xA0", lineBreak: "\n", hyphen: "-" };
function parsePara(xml, p) {
  const runs = [];
  for (const r of childBy(xml, p, "run")) {
    const charPr2 = /\bcharPrIDRef="(\d+)"/.exec(xml.slice(r.start, r.openEnd))?.[1] ?? "0";
    const parts = [];
    for (const c of childElements2(xml, r)) {
      const name = local(c.name);
      const toks = [];
      if (name === "t" && !c.selfClosing) {
        for (const piece of xml.slice(c.openEnd, c.end - `</${c.name}>`.length).split(/(<[^>]{1,4096}>)/)) {
          if (!piece) continue;
          if (piece[0] === "<") toks.push({ s: INLINE_CH[local(/^<\/?([^\s/>]+)/.exec(piece)?.[1] ?? "")] ?? "", xml: piece });
          else toks.push({ s: decodeXml(piece), xml: null });
        }
      }
      parts.push({ name, el: c, toks });
    }
    runs.push({ charPr: charPr2, el: r, parts });
  }
  return { el: p, runs };
}
function paraPlain(m) {
  return m.runs.map((r) => r.parts.map((p) => p.toks.map((t) => t.s).join("")).join("")).join("");
}
var FAMILY_ROLE = {
  "\u25A1": "L0",
  "\u25A0": "L0",
  "\u25CB": "L1",
  "\u25CF": "L1",
  "-": "L2",
  "\u25AA": "L2",
  "\u318D": "L3",
  "\u25B8": "L3",
  "\u203B": "ref"
};
var SYM_EXTRA = new RegExp("^(?:\\p{S}|[\u3010\u3014\u3008\u300A])$", "u");
var SUBTITLE_RE = /^-\s.*\s-$/u;
function lineRole(plain3) {
  const t = mapPuaText(plain3.replace(/^[\s　]+/, ""));
  if (!t || SUBTITLE_RE.test(t.trim())) return null;
  const cls = markerClass(t);
  if (FAMILY_ROLE[cls]) return FAMILY_ROLE[cls];
  if (cls && !/^[(]?[NK][.)]$|^[①❶㉮]$|^Ⅰ\.$|^붙임$/.test(cls)) return `sym:${cls}`;
  const ch = String.fromCodePoint(t.codePointAt(0));
  return SYM_EXTRA.test(ch) && !/^[□■○●※]$/.test(ch) ? `sym:${ch}` : null;
}
function isMarkerChar(ch) {
  return markerClass(`${ch} `) !== "" || SYM_EXTRA.test(ch);
}
function dropNonChars(text) {
  return text.replace(/[￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}
function bodyText(text) {
  return escapeTextXml(dropNonChars(text).replace(/\t/g, " ")).replace(/\n/g, "<hp:lineBreak/>");
}
function resetBreaks(pXml) {
  const end = pXml.indexOf(">") + 1;
  return pXml.slice(0, end).replace(/\b(pageBreak|columnBreak)="1"/g, '$1="0"') + pXml.slice(end);
}
function isSafePart(xml, part) {
  if (part.name !== "ctrl") return false;
  const kids = childElements2(xml, part.el);
  return kids.length === 1 && local(kids[0].name) === "colPr";
}
function fillParagraph(pXml, text, opts = {}) {
  const p = elementAt(pXml, 0);
  if (!p) return pXml;
  const m = parsePara(pXml, p);
  const plain3 = paraPlain(m);
  const ws = /^[\s　]*/.exec(plain3)[0].length;
  let prefixLen = ws, mStart = -1, mLen = 0;
  if (opts.marker && ws < plain3.length) {
    const cp = String.fromCodePoint(plain3.codePointAt(ws));
    if (isMarkerChar(mapPuaText(cp))) {
      mStart = ws;
      mLen = cp.length;
      prefixLen = ws + mLen + /^[\s　]*/.exec(plain3.slice(ws + mLen))[0].length;
    }
  }
  if (opts.glyph && mStart < 0) text = `${opts.glyph} ${text}`;
  const objLimit = mStart >= 0 ? mStart : ws;
  let bodyCharPr = "", bestN = 0, plainCharPr = "", plainN = 0, markerCharPr = "", pos = 0;
  for (const run of m.runs) {
    let n = 0;
    for (const part of run.parts) for (const tok of part.toks) {
      for (let i = 0; i < tok.s.length; i++, pos++) {
        if (pos === mStart) markerCharPr = run.charPr;
        if (pos >= prefixLen && tok.xml === null && /\S/.test(tok.s[i])) n++;
      }
    }
    if (n > bestN) {
      bestN = n;
      bodyCharPr = run.charPr;
    }
    if (n > plainN && !opts.avoid?.has(run.charPr)) {
      plainN = n;
      plainCharPr = run.charPr;
    }
  }
  if (plainCharPr) bodyCharPr = plainCharPr;
  if (!bodyCharPr) bodyCharPr = markerCharPr || m.runs.at(-1)?.charPr || "0";
  const bodyRun = text ? `<hp:run charPrIDRef="${bodyCharPr}"><hp:t>${bodyText(text)}</hp:t></hp:run>` : `<hp:run charPrIDRef="${bodyCharPr}"/>`;
  let out = "";
  let inserted = false;
  pos = 0;
  for (const run of m.runs) {
    if (inserted) break;
    let inner = "";
    for (const part of run.parts) {
      if (part.name !== "t") {
        if (pos <= objLimit && isSafePart(pXml, part)) inner += pXml.slice(part.el.start, part.el.end);
        continue;
      }
      let t = "";
      for (const tok of part.toks) {
        if (pos >= prefixLen) break;
        if (tok.xml !== null) {
          if (tok.s) {
            t += tok.xml;
            pos += tok.s.length;
          }
          continue;
        }
        let take = tok.s.slice(0, prefixLen - pos);
        if (opts.glyph && mStart >= pos && mStart < pos + take.length) {
          take = take.slice(0, mStart - pos) + opts.glyph + take.slice(mStart - pos + mLen);
        }
        pos += Math.min(tok.s.length, prefixLen - pos);
        t += escapeTextXml(take);
      }
      if (t) inner += `<hp:t>${t}</hp:t>`;
    }
    if (inner) out += `<hp:run charPrIDRef="${run.charPr}">${inner}</hp:run>`;
    if (pos >= prefixLen) {
      out += bodyRun;
      inserted = true;
    }
  }
  if (!inserted) out += bodyRun;
  const open = pXml.slice(0, p.openEnd);
  return (opts.keepBreak ? open : resetBreaks(open)) + out + `</${p.name}>`;
}
var attrNum = (tag, name) => Number(new RegExp(`\\b${name}="(-?\\d{1,10})"`).exec(tag)?.[1] ?? 0);
function paraMaxH(m, heights) {
  let max = 0;
  for (const r of m.runs) {
    if (r.parts.some((p) => p.toks.some((t) => t.xml === null && /\S/.test(t.s)))) max = Math.max(max, heights.get(r.charPr) ?? 0);
  }
  return max;
}
function tableInfo(xml, tbl2, heights) {
  const open = xml.slice(tbl2.start, tbl2.openEnd);
  const trs = childBy(xml, tbl2, "tr");
  const cells = [];
  for (const tr of trs) {
    for (const tc2 of childBy(xml, tr, "tc")) {
      const kids = childElements2(xml, tc2);
      const tag = (n) => {
        const k = kids.find((c) => local(c.name) === n);
        return k ? xml.slice(k.start, k.openEnd) : "";
      };
      const sub = kids.find((c) => local(c.name) === "subList");
      const paras = sub ? childBy(xml, sub, "p") : [];
      const models = paras.map((p) => parsePara(xml, p));
      const addr = tag("cellAddr"), span = tag("cellSpan"), sz2 = tag("cellSz");
      cells.push({
        el: tc2,
        paras,
        row: attrNum(addr, "rowAddr"),
        col: attrNum(addr, "colAddr"),
        rowSpan: Math.max(1, attrNum(span, "rowSpan")),
        colSpan: Math.max(1, attrNum(span, "colSpan")),
        width: attrNum(sz2, "width"),
        height: attrNum(sz2, "height"),
        text: models.map(paraPlain).join("\n").trim(),
        maxH: maxOf(models.map((mm) => paraMaxH(mm, heights))),
        paraPr: paras[0] ? /\bparaPrIDRef="(\d+)"/.exec(xml.slice(paras[0].start, paras[0].openEnd))?.[1] ?? "0" : "0"
      });
    }
  }
  const sz = childElements2(xml, tbl2).find((c) => local(c.name) === "sz");
  return {
    el: tbl2,
    trs,
    cells,
    rowCnt: attrNum(open, "rowCnt"),
    colCnt: attrNum(open, "colCnt"),
    width: sz ? attrNum(xml.slice(sz.start, sz.openEnd), "width") : cells.filter((c) => c.row === 0).reduce((a, c) => a + c.width, 0)
  };
}
function hostTable(xml) {
  const p = elementAt(xml, 0);
  if (!p) return null;
  for (const r of childBy(xml, p, "run")) for (const c of childElements2(xml, r)) if (local(c.name) === "tbl") return c;
  return null;
}
function isContactCell(c) {
  const first = c.text.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return CONTACT_RE.test(first);
}
function isHeadBox(c) {
  const lines = c.text.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.length >= 3 && !isContactCell(c) && /\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\./.test(c.text);
}
var BAND_LABEL_RE = /^[<＜\[［]?(참고|별첨|붙임)\d*[>＞\]］]?$/u;
var CHAPTER_LABEL_RE2 = /^[\[［]?([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]+|\d{1,2}|[가-하])[.)\]］]?$/u;
var CONTACT_RE = /☎|담당자?\s*[:：]|\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\./u;
var squash = (s) => s.replace(/\s+/g, "");
function isBandTable(t) {
  const first = t.cells.find((c) => c.row === 0 && c.col === 0);
  return t.rowCnt === 1 && t.colCnt >= 2 && t.colCnt <= 4 && !!first && BAND_LABEL_RE.test(squash(first.text));
}
function isChapterTable(t) {
  const first = t.cells.find((c) => c.row === 0 && c.col === 0);
  return t.rowCnt === 1 && t.colCnt >= 2 && t.colCnt <= 4 && !!first && CHAPTER_LABEL_RE2.test(squash(first.text)) && t.cells.some((c) => c !== first && c.text.trim() !== "");
}
var PAGE_CTRLS = /* @__PURE__ */ new Set(["colPr", "header", "footer", "pageNum"]);
var FIRST_PAGE_CTRLS = /* @__PURE__ */ new Set(["pageHiding", "newNum", "pageNumCtrl"]);
var UNSAFE_CTRLS = /* @__PURE__ */ new Set(["fieldBegin", "fieldEnd", "bookmark", "footNote", "endNote"]);
var DEFAULT_COLPR = `<hp:ctrl><hp:colPr id="" type="NEWSPAPER" layout="LEFT" colCount="1" sameSz="1" sameGap="0"/></hp:ctrl>`;
var PROTO_MAX = 64 * 1024;
var TABLE_PROTO_MAX = 1024 * 1024;
function charHeights(headerXml) {
  const out = /* @__PURE__ */ new Map();
  for (const m of headerXml.matchAll(/<hh:charPr\b[^>]{0,4096}>/g)) {
    const id = /\bid="(\d{1,10})"/.exec(m[0])?.[1], h = /\bheight="(\d{1,10})"/.exec(m[0])?.[1];
    if (id && h) out.set(id, Number(h));
  }
  return out;
}
function paraAligns(headerXml) {
  const out = /* @__PURE__ */ new Map();
  for (const m of headerXml.matchAll(/<hh:paraPr\b[^>]{0,4096}>/g)) {
    const id = /\bid="(\d{1,10})"/.exec(m[0])?.[1];
    if (!id) continue;
    const close = headerXml.indexOf("</hh:paraPr>", m.index);
    const body = headerXml.slice(m.index, close < 0 ? m.index + m[0].length : close);
    out.set(id, /<hh:align\b[^>]{0,512}\bhorizontal="(\w{1,20})"/.exec(body)?.[1] ?? "JUSTIFY");
  }
  return out;
}
function styleKey(xml, m) {
  const plain3 = paraPlain(m);
  let prefix = /^[\s　]*/.exec(plain3)[0].length;
  const cp = plain3.codePointAt(prefix);
  if (cp !== void 0 && isMarkerChar(mapPuaText(String.fromCodePoint(cp)))) prefix += String.fromCodePoint(cp).length + /^[\s　]*/.exec(plain3.slice(prefix + String.fromCodePoint(cp).length))[0].length;
  let best = "", bestN = 0, pos = 0;
  for (const r of m.runs) {
    let n = 0;
    for (const part of r.parts) for (const tok of part.toks) for (let i = 0; i < tok.s.length; i++, pos++) if (pos >= prefix && tok.xml === null && /\S/.test(tok.s[i])) n++;
    if (n > bestN) {
      bestN = n;
      best = r.charPr;
    }
  }
  return `${/\bparaPrIDRef="(\d+)"/.exec(xml.slice(m.el.start, m.el.openEnd))?.[1] ?? "0"}/${best || m.runs.at(-1)?.charPr || "0"}`;
}
var DRAWING = /* @__PURE__ */ new Set(["pic", "rect", "ellipse", "arc", "polygon", "curve", "line", "connectLine", "container", "textart", "ole", "equation", "chart", "video"]);
var TOC_HEAD = /^(목차|차례|contents)$/i;
var CHAPTER_LINE = /^(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|(?:I{1,3}|IV|VI{0,3}|IX|X)\s*[.．]|제\s*\d+\s*장)/;
function isTocBox(infos, i) {
  const lines = (infos[i].tbl?.cells[0]?.text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines[0] && TOC_HEAD.test(lines[0].replace(/\s+/g, ""))) return true;
  const prev = infos[i - 1];
  if (prev && TOC_HEAD.test((prev.tbl ? prev.tbl.cells.map((c) => c.text).join("") : prev.plain).replace(/\s+/g, ""))) return true;
  return lines.filter((l) => CHAPTER_LINE.test(l)).length >= 2;
}
function scanTemplate(sectionXml, headerXml) {
  const heights = charHeights(headerXml);
  let secPr = "", headCharPr = "0";
  const ctrls = [];
  const seen = /* @__PURE__ */ new Set();
  const infos = topLevelParagraphs(sectionXml).map(({ start, end }, idx) => {
    const frag = sectionXml.slice(start, end);
    const p = elementAt(frag, 0);
    if (!p) return { xml: "", tbl: null, plain: "", role: null, maxH: 0, drawing: true, objs: 1, style: "" };
    const cut = [];
    for (const r of childBy(frag, p, "run")) {
      for (const c of childElements2(frag, r)) {
        const nm = local(c.name);
        if (nm === "secPr") {
          if (!secPr) {
            secPr = frag.slice(c.start, c.end);
            headCharPr = /\bcharPrIDRef="(\d+)"/.exec(frag.slice(r.start, r.openEnd))?.[1] ?? "0";
          }
          cut.push({ start: c.start, end: c.end, replacement: "" });
        } else if (UNSAFE_CTRLS.has(nm)) {
          cut.push({ start: c.start, end: c.end, replacement: "" });
        } else if (nm === "ctrl") {
          const k = childElements2(frag, c)[0];
          const kind = k ? local(k.name) : "";
          if (UNSAFE_CTRLS.has(kind)) {
            cut.push({ start: c.start, end: c.end, replacement: "" });
            continue;
          }
          if (!PAGE_CTRLS.has(kind) && !FIRST_PAGE_CTRLS.has(kind)) continue;
          const key = kind + (/\bapplyPageType="(\w{1,20})"/.exec(frag.slice(k.start, k.openEnd))?.[1] ?? "");
          if ((PAGE_CTRLS.has(kind) || idx === 0) && !seen.has(key)) {
            seen.add(key);
            ctrls.push(frag.slice(c.start, c.end));
          }
          cut.push({ start: c.start, end: c.end, replacement: "" });
        }
      }
    }
    const xml = removeElements(cut.length ? applySplices(frag, cut) : frag, ["linesegarray"]);
    const pEl = elementAt(xml, 0);
    const model = parsePara(xml, pEl);
    const objs = model.runs.flatMap((r) => r.parts.filter((pt) => pt.name !== "t" && !(pt.name === "ctrl" && isSafePart(xml, pt))));
    const plain3 = paraPlain(model);
    const tbls = objs.filter((o) => o.name === "tbl");
    const tbl2 = tbls.length === 1 && !plain3.trim() && objs.length === 1 ? tableInfo(xml, tbls[0].el, heights) : null;
    return {
      xml,
      tbl: tbl2,
      plain: plain3,
      objs: objs.length,
      style: styleKey(xml, model),
      role: objs.length ? null : lineRole(plain3),
      maxH: tbl2 ? maxOf(tbl2.cells.filter((c) => !isContactCell(c)).map((c) => c.maxH)) : paraMaxH(model, heights),
      drawing: objs.some((o) => DRAWING.has(o.name)) || tbls.length > 1
    };
  });
  if (!secPr) throw new Error("\uACAC\uBCF8 section0 \uC5D0 \uAD6C\uC5ED \uC815\uC758(secPr)\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 \uD55C\uAE00\uC5D0\uC11C \uC800\uC7A5\uD55C HWPX \uC778\uC9C0 \uD655\uC778\uD558\uC138\uC694");
  if (!seen.has("colPr")) ctrls.unshift(DEFAULT_COLPR);
  const protos = /* @__PURE__ */ new Map();
  const set = (k, i) => {
    if (protos.has(k) || infos[i].xml.length > (k === "table" ? TABLE_PROTO_MAX : PROTO_MAX)) return;
    protos.set(k, infos[i].xml);
  };
  let bodyStart = infos.findIndex((x) => x.role !== null && !x.role.startsWith("sym:") || x.tbl !== null && (isBandTable(x.tbl) || isChapterTable(x.tbl)));
  if (bodyStart < 0) bodyStart = infos.length;
  const head = infos.slice(0, bodyStart).map((x, i) => ({ x, i })).filter(({ x }) => !x.drawing && (x.tbl ? x.tbl.cells.some((c) => c.text) : x.plain.trim()));
  let titleIdx = -1;
  for (const { x, i } of head) if (x.maxH > 0 && (titleIdx < 0 || x.maxH > infos[titleIdx].maxH)) titleIdx = i;
  let contactInTitle = false, headBox = false;
  if (titleIdx >= 0) {
    set("title", titleIdx);
    const t = infos[titleIdx].tbl;
    contactInTitle = !!t && t.cells.some(isContactCell);
    headBox = !!t && t.cells.some(isHeadBox);
  }
  const subIdx = head.find(({ x, i }) => i !== titleIdx && !x.tbl && x.objs === 0 && SUBTITLE_RE.test(mapPuaText(x.plain.trim())))?.i ?? -1;
  if (subIdx >= 0) set("subtitle", subIdx);
  const summaryIdx = head.find(({ x, i }) => i > titleIdx && x.tbl?.rowCnt === 1 && x.tbl.colCnt === 1 && !CONTACT_RE.test(x.tbl.cells[0]?.text ?? "") && !isTocBox(infos, i))?.i ?? -1;
  if (summaryIdx >= 0) set("summary", summaryIdx);
  const contactIdx = contactInTitle ? -1 : head.find(({ x, i }) => i !== titleIdx && i !== summaryIdx && i !== subIdx && (x.tbl ? x.tbl.cells.some(isContactCell) : CONTACT_RE.test(x.plain)))?.i ?? -1;
  if (contactIdx >= 0) set("contact", contactIdx);
  const dataTables = [];
  const byRole = /* @__PURE__ */ new Map();
  let firstBand = -1;
  let bandItem = null;
  infos.forEach((x, i) => {
    if (i === titleIdx || i === summaryIdx || i === contactIdx || i === subIdx || x.drawing) return;
    if (x.tbl) {
      if (isBandTable(x.tbl)) {
        set("band", i);
        if (firstBand < 0) firstBand = i;
      } else if (isChapterTable(x.tbl)) set("chapter", i);
      else if (x.tbl.rowCnt >= 2 && x.tbl.colCnt >= 2) dataTables.push(i);
      return;
    }
    if (x.objs) return;
    if (x.role) {
      ;
      (byRole.get(x.role) ?? byRole.set(x.role, []).get(x.role)).push(i);
      if (firstBand >= 0 && !bandItem) bandItem = x.role;
    } else if (x.plain.trim() && i >= bodyStart) (byRole.get("body") ?? byRole.set("body", []).get("body")).push(i);
  });
  const charUse = /* @__PURE__ */ new Map(), paraUse = /* @__PURE__ */ new Map();
  for (const m of sectionXml.matchAll(/\bcharPrIDRef="(\d{1,10})"/g)) charUse.set(m[1], (charUse.get(m[1]) ?? 0) + 1);
  for (const m of sectionXml.matchAll(/\bparaPrIDRef="(\d{1,10})"/g)) paraUse.set(m[1], (paraUse.get(m[1]) ?? 0) + 1);
  const use = (i) => charUse.get(infos[i].style.split("/")[1]) ?? 0;
  const puse = (i) => paraUse.get(infos[i].style.split("/")[0]) ?? 0;
  const shaded = new Set([...headerXml.matchAll(/<hh:charPr\b[^>]{0,4096}>/g)].filter((m) => !/\bshadeColor="(?:none|#FFFFFF)?"/i.test(m[0]) && /\bshadeColor="/.test(m[0])).map((m) => /\bid="(\d{1,10})"/.exec(m[0])?.[1] ?? ""));
  const plainCh = (i) => shaded.has(infos[i].style.split("/")[1]) ? 0 : 1;
  for (const [role, idxs] of byRole) {
    const count = /* @__PURE__ */ new Map();
    for (const i of idxs) count.set(infos[i].style, (count.get(infos[i].style) ?? 0) + 1);
    for (const i of [...idxs].sort((a, b) => count.get(infos[b].style) - count.get(infos[a].style) || plainCh(b) - plainCh(a) || puse(b) - puse(a) || use(b) - use(a) || a - b)) {
      set(role, i);
      if (protos.has(role)) break;
    }
  }
  const clean = dataTables.find((i) => {
    const t = infos[i].tbl;
    const head0 = t.cells.filter((c) => c.row === 0);
    return t.rowCnt >= 3 && head0.length === t.colCnt && head0.every((c) => c.text && c.rowSpan === 1);
  });
  if (clean !== void 0) set("table", clean);
  if (!protos.has("table")) for (const i of dataTables) set("table", i);
  const emphasis = new Set([...headerXml.matchAll(/<hh:charPr\b[^>]{0,4096}>/g)].filter((m) => isColorEmphasis(m[0])).map((m) => /\bid="(\d{1,10})"/.exec(m[0])?.[1] ?? ""));
  return { protos, head: secPr + ctrls.join(""), headCharPr, contactInTitle, headBox, emphasis, bandItem, heights, aligns: paraAligns(headerXml) };
}

// src/hwpx/gen-from-template.ts
var GLYPH = ["\u25A1", "\u25CB", "-", "\xB7"];
var DATE_RE = /^\(?\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?(?:\s*\([^)]{0,20}\))?\)?$/u;
var DATE_IN_RE = /\d{4}\.\s*\d{1,2}\./;
var CONTACT_LINE_RE = /☎|담당자?\s*[:：]/u;
var ROLE_KW_RE = /(담당|주무관|팀장|과장|국장|실장|센터장|소장|부장|계장)/u;
var ROMAN2 = ["\u2160", "\u2161", "\u2162", "\u2163", "\u2164", "\u2165", "\u2166", "\u2167", "\u2168", "\u2169", "\u216A", "\u216B"];
var BAND_TITLE_RE = /^[<＜\[［]?(참고|별첨|붙임)\s*(\d{0,3})[>＞\]］]?[.:：)]?\s*(.*)$/u;
var OBJ_TAG_RE = /<hp:(tbl|pic|rect|ellipse|arc|polygon|curve|line|connectLine|container|textart|ole|equation|chart|video)\b[^>]{0,4096}>/g;
var MAX_OUTPUT = 64 * 1024 * 1024;
var maxOf2 = (xs, floor = 0) => xs.reduce((a, b) => b > a ? b : a, floor);
function plainInline(text) {
  return dropNonChars(parseInlineMarkdown(text).map((s) => s.text).join(""));
}
function gridFromRows(rows) {
  const colCnt = maxOf2(rows.map((r) => r.length), 1);
  const cells = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < colCnt; c++) cells.push({ r, c, rs: 1, cs: 1, lines: (row[c] ?? "").split(/<br\s*\/?>/i).map((l) => plainInline(l.trim())) });
  });
  return { rowCnt: rows.length, colCnt, cells };
}
function gridFromHtml(html) {
  const rows = parseHtmlTable(html);
  if (!rows || rows.length === 0) return null;
  const taken = /* @__PURE__ */ new Set();
  const cells = [];
  let colCnt = 0;
  rows.forEach((row, r) => {
    let c = 0;
    for (const cell2 of row.cells) {
      while (taken.has(`${r},${c}`)) c++;
      const rs = Math.min(Math.max(1, cell2.rowSpan), rows.length - r);
      let cs = Math.max(1, cell2.colSpan);
      for (let dc = 1; dc < cs; dc++) if (taken.has(`${r},${c + dc}`)) {
        cs = dc;
        break;
      }
      const lines = htmlCellInnerToLines(cell2.inner).lines.map(plainInline);
      cells.push({ r, c, rs, cs, lines: lines.length ? lines : [""] });
      for (let dr = 0; dr < rs; dr++) for (let dc = 0; dc < cs; dc++) taken.add(`${r + dr},${c + dc}`);
      c += cs;
      colCnt = Math.max(colCnt, c);
    }
  });
  if (!colCnt) return null;
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < colCnt; c++) {
    if (!taken.has(`${r},${c}`)) cells.push({ r, c, rs: 1, cs: 1, lines: [""] });
  }
  cells.sort((a, b) => a.r - b.r || a.c - b.c);
  return { rowCnt: rows.length, colCnt, cells };
}
function splitContact(line) {
  const out = [];
  let rest = line.trim();
  const d = /^\(?\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?(?:\s*\([^)]{0,20}\))?\)?[,，]?/u.exec(rest);
  if (d) {
    out.push(d[0].replace(/[,，]$/, ""));
    rest = rest.slice(d[0].length).replace(/^\s*[|｜]?\s*/, "").trim();
  }
  if (/[|｜]/.test(rest)) return [...out, ...rest.split(/\s*[|｜]\s*/).map((s) => s.trim()).filter(Boolean)];
  out.push(...rest.split(/(?<=☎\s{0,3}[\d-]{1,20})[\s,，]+/u).map((s) => s.trim()).filter(Boolean));
  return out;
}
function fillCells(xml, edits) {
  return applySplices(xml, edits.filter((e) => e.cell.paras.length).map(({ cell: cell2, lines, post, raw }) => {
    const first = xml.slice(cell2.paras[0].start, cell2.paras[0].end);
    const direct = raw?.(first);
    return {
      start: cell2.paras[0].start,
      end: cell2.paras[cell2.paras.length - 1].end,
      replacement: direct ?? (lines.length ? lines : [""]).map((l) => post ? post(fillParagraph(first, l)) : fillParagraph(first, l)).join("")
    };
  }));
}
function replaceCellValue(pXml, oldValue, newValue) {
  const needle = escapeTextXml(oldValue);
  const at = pXml.indexOf(needle);
  if (!oldValue || at < 0 || pXml.indexOf(needle, at + 1) >= 0) return null;
  if (pXml.lastIndexOf("<", at) > pXml.lastIndexOf(">", at)) return null;
  return pXml.slice(0, at) + bodyText(newValue) + pXml.slice(at + needle.length);
}
function defaultPara(text) {
  return `<hp:p id="0" paraPrIDRef="0" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="0">${text ? `<hp:t>${bodyText(text)}</hp:t>` : ""}</hp:run></hp:p>`;
}
function bodyPara(ctx, text) {
  const body = ctx.scan.protos.get("body");
  return body ? fillParagraph(body, text, { avoid: ctx.scan.emphasis }) : defaultPara(text);
}
function levelPara(ctx, depth, text, glyph) {
  if (depth > 3) ctx.notes.add("template: \uACAC\uBCF8 \uD56D\uBAA9\uC740 4\uB2E8\uACC4(\xB7)\uAE4C\uC9C0 \u2014 \uB354 \uAE4A\uC740 \uD56D\uBAA9\uC740 4\uB2E8\uACC4 \uC11C\uC2DD\uC73C\uB85C \uC37C\uC2B5\uB2C8\uB2E4");
  const d = Math.max(0, Math.min(depth, 3));
  for (const k of [d, d - 1, d + 1, d - 2, d + 2, d - 3, d + 3]) {
    const proto = k >= 0 && k <= 3 ? ctx.scan.protos.get(`L${k}`) : void 0;
    if (!proto) continue;
    if (k !== d) ctx.missing.add(`${GLYPH[d]} \uD56D\uBAA9`);
    return fillParagraph(proto, text, { marker: true, glyph: glyph ?? (k === d ? void 0 : GLYPH[d]), avoid: ctx.scan.emphasis });
  }
  ctx.missing.add(`${GLYPH[d]} \uD56D\uBAA9`);
  return bodyPara(ctx, `${glyph ?? GLYPH[d]} ${text}`);
}
function rolePara(ctx, role, text) {
  if (/^L[0-3]$/.test(role)) return levelPara(ctx, Number(role[1]), text);
  const proto = ctx.scan.protos.get(role);
  return proto ? fillParagraph(proto, text, { marker: true, avoid: ctx.scan.emphasis }) : levelPara(ctx, 1, text);
}
function symbolPara(ctx, text) {
  const role = lineRole(text);
  if (!role?.startsWith("sym:")) return null;
  const proto = ctx.scan.protos.get(role);
  if (!proto) return null;
  const ch = role.slice(4);
  return fillParagraph(proto, text.replace(/^\s+/, "").slice(ch.length).trim(), { marker: true, avoid: ctx.scan.emphasis });
}
function bandXml(proto, label, title) {
  const el = hostTable(proto);
  const info = tableInfo(proto, el, /* @__PURE__ */ new Map());
  const first = info.cells.find((c) => c.row === 0 && c.col === 0);
  const titleCell = info.cells.filter((c) => c !== first).sort((a, b) => b.width - a.width)[0];
  const m = /^(\s{0,8}[\[［<＜]?)(?:[^\s\]］>＞.)]{1,20})([.)]?[\]］>＞]?\s{0,8})$/u.exec(first.text);
  const lab = m ? `${m[1]}${label}${m[2]}` : label;
  const lead = /^\s*/.exec(titleCell?.text ?? "")?.[0] ?? "";
  return fillCells(proto, info.cells.map((c) => ({ cell: c, lines: [c === first ? lab : c === titleCell ? lead + title : ""] })));
}
function chapterPara(ctx, node) {
  const text = plainInline(node.text);
  const band = BAND_TITLE_RE.exec(text);
  const { protos } = ctx.scan;
  if (band) {
    const proto = protos.get("band") ?? protos.get("chapter");
    return { xml: proto ? bandXml(proto, `${band[1]}${band[2]}`, band[3]) : levelPara(ctx, 0, text), shift: false, band: true };
  }
  const chap = protos.get("chapter");
  if (chap) {
    const el = hostTable(chap);
    const first = el ? tableInfo(chap, el, /* @__PURE__ */ new Map()).cells.find((c) => c.row === 0 && c.col === 0)?.text.trim() ?? "" : "";
    const auto = /^[\[［(]?\d/.test(first) ? String(node.index) : /^[\[［(]?[가-하]/.test(first) ? "\uAC00\uB098\uB2E4\uB77C\uB9C8\uBC14\uC0AC\uC544\uC790\uCC28\uCE74\uD0C0\uD30C\uD558"[(node.index - 1) % 14] : ROMAN2[(node.index - 1) % ROMAN2.length];
    if (!node.label && auto === ROMAN2[(node.index - 1) % ROMAN2.length] && node.index > ROMAN2.length) ctx.notes.add(`template: \uC7A5\uC774 ${ROMAN2.length}\uAC1C\uB97C \uB118\uC5B4 \uBC88\uD638(\u2160~\u216B)\uAC00 \uB2E4\uC2DC \uB3D5\uB2C8\uB2E4 \u2014 ## \uC81C\uBAA9\uC5D0 \uBC88\uD638\uB97C \uC9C1\uC811 \uC4F0\uC138\uC694`);
    return { xml: resetBreaks(bandXml(chap, node.label ?? auto, text)), shift: false, band: false };
  }
  return { xml: levelPara(ctx, 0, text), shift: true, band: false };
}
var isTotalLabel = (s) => TOTAL_LABEL_RE.test(s.replace(/[*_`]/g, "").trim());
function tableXml(ctx, grid) {
  const proto = ctx.scan.protos.get("table");
  if (!proto) {
    ctx.missing.add("\uB370\uC774\uD130 \uD45C");
    return fallbackTable(ctx, grid);
  }
  const el = hostTable(proto);
  const info = tableInfo(proto, el, ctx.scan.heights);
  const byRow = /* @__PURE__ */ new Map();
  for (const c of info.cells) byRow.set(c.row, [...byRow.get(c.row) ?? [], c]);
  const tplTotalRow = [...byRow].find(([r, cells]) => r > 0 && isTotalLabel(cells.find((c) => c.col === 0)?.text ?? ""))?.[0];
  const gByRow = /* @__PURE__ */ new Map();
  for (const g of grid.cells) gByRow.set(g.r, [...gByRow.get(g.r) ?? [], g]);
  const mdTotal = (r) => r > 0 && isTotalLabel((gByRow.get(r) ?? []).find((g) => g.lines.join("").trim())?.lines.join("") ?? "");
  const rowKind = (r) => r === 0 ? "header" : tplTotalRow !== void 0 && mdTotal(r) ? "total" : "body";
  const colKind = (c, cs) => c === 0 ? "first" : c + cs === grid.colCnt ? "last" : "middle";
  const fits = {
    first: (c) => c.col === 0,
    last: (c) => c.col + c.colSpan === info.colCnt && c.col > 0,
    middle: (c) => c.col > 0 && c.col + c.colSpan < info.colCnt
  };
  const memo = /* @__PURE__ */ new Map();
  const pick = (rk, ck, pos = "first") => {
    const key = `${rk}|${ck}|${pos}`;
    const hit = memo.get(key);
    if (hit) return hit;
    const n = info.rowCnt;
    const body = [...Array(n).keys()].slice(1).filter((r) => r !== tplTotalRow);
    const prefer = pos === "mid" ? body.filter((r) => r > 1 && r < n - 1) : pos === "last" ? body.filter((r) => r === n - 1) : [];
    const rows = rk === "header" ? [...Array(n).keys()] : rk === "total" ? [tplTotalRow, ...body] : [...prefer, ...body, 0];
    const order = ck === "middle" ? ["middle", "last", "first"] : ck === "last" ? ["last", "middle", "first"] : ["first", "middle", "last"];
    let found;
    for (const k of order) {
      for (const r of rows) {
        found = byRow.get(r)?.find(fits[k]);
        if (found) break;
      }
      if (found) break;
    }
    memo.set(key, found ?? info.cells[0]);
    return found ?? info.cells[0];
  };
  const bodyCell = pick("body", "middle");
  const charH = ctx.scan.heights.get(/\bcharPrIDRef="(\d+)"/.exec(proto.slice(bodyCell.el.start, bodyCell.el.end))?.[1] ?? "") ?? 1e3;
  const colMax = Array(grid.colCnt).fill(0);
  const colMinWord = Array(grid.colCnt).fill(0);
  for (const g of grid.cells) {
    const w = maxOf2(g.lines.map((l) => measureTextWidth(l, charH, 100))) / g.cs;
    for (let c = g.c; c < g.c + g.cs; c++) colMax[c] = Math.max(colMax[c], w);
    if (g.cs === 1) colMinWord[g.c] = maxOf2(g.lines.flatMap((l) => l.split(/[ \t]+/)).map((wd) => measureTextWidth(wd, charH, 100)), colMinWord[g.c]);
  }
  const headers = Array.from({ length: grid.colCnt }, (_, c) => (gByRow.get(0) ?? []).find((g) => g.c === c)?.lines.join("") ?? "");
  const widths = computeColWidths(colMax, info.width || 42e3, colMinWord, colRoles(headers, false));
  const rowH = Array.from({ length: grid.rowCnt }, (_, r) => pick(rowKind(r), "first").height || 1500);
  const trs = Array.from({ length: grid.rowCnt }, (_, r) => (gByRow.get(r) ?? []).map((g) => {
    const pc = pick(rowKind(g.r), colKind(g.c, g.cs), g.r <= 1 ? "first" : g.r + g.rs - 1 === grid.rowCnt - 1 ? "last" : "mid");
    const tcXml = proto.slice(pc.el.start, pc.el.end);
    let tc2 = applySplices(tcXml, pc.paras.length ? [{
      start: pc.paras[0].start - pc.el.start,
      end: pc.paras[pc.paras.length - 1].end - pc.el.start,
      replacement: g.lines.map((l) => fillParagraph(proto.slice(pc.paras[0].start, pc.paras[0].end), l)).join("")
    }] : []);
    const w = widths.slice(g.c, g.c + g.cs).reduce((a, b) => a + b, 0);
    const h = rowH.slice(g.r, g.r + g.rs).reduce((a, b) => a + b, 0);
    if (g.r > 0) tc2 = placeRowBorders(ctx, proto, tc2, info, byRow, g.r, g.r + g.rs - 1 === grid.rowCnt - 1, colKind(g.c, g.cs), fits);
    tc2 = tc2.replace(/<hp:cellAddr\b[^>]{0,1024}\/>/, `<hp:cellAddr colAddr="${g.c}" rowAddr="${g.r}"/>`).replace(/<hp:cellSpan\b[^>]{0,1024}\/>/, `<hp:cellSpan colSpan="${g.cs}" rowSpan="${g.rs}"/>`).replace(/<hp:cellSz\b[^>]{0,1024}\/>/, `<hp:cellSz width="${w}" height="${h}"/>`);
    return tc2;
  }).join(""));
  const tblXml = proto.slice(info.el.start, info.el.end);
  const firstTr = info.trs[0].start - info.el.start, lastTr = info.trs[info.trs.length - 1].end - info.el.start;
  const tblW = widths.reduce((a, b) => a + b, 0), tblH = rowH.reduce((a, b) => a + b, 0);
  const headPart = removeElements(tblXml.slice(0, firstTr), ["cellzoneList", "caption", "shapeComment"]).replace(/\browCnt="\d+"/, `rowCnt="${grid.rowCnt}"`).replace(/\bcolCnt="\d+"/, `colCnt="${grid.colCnt}"`).replace(/(<hp:sz\b[^>]{0,1024}?)\bwidth="\d+"/, `$1width="${tblW}"`).replace(/(<hp:sz\b[^>]{0,1024}?)\bheight="\d+"/, `$1height="${tblH}"`);
  const tbl2 = headPart + trs.map((t) => `<hp:tr>${t}</hp:tr>`).join("") + tblXml.slice(lastTr);
  return resetBreaks(proto.slice(0, info.el.start) + tbl2 + proto.slice(info.el.end));
}
function placeRowBorders(ctx, proto, tc2, info, byRow, row, isLast, ck, fits) {
  const m = /^<hp:tc\b[^>]{0,4096}?\bborderFillIDRef="(\d+)"/.exec(tc2);
  if (!m) return tc2;
  const id = Number(m[1]);
  const bfOf = (r) => {
    const c = byRow.get(r)?.find(fits[ck]) ?? byRow.get(r)?.[0];
    const b = c && /^<hp:tc\b[^>]{0,4096}?\bborderFillIDRef="(\d+)"/.exec(proto.slice(c.el.start, c.el.end));
    return b ? ctx.borders.sides(Number(b[1])) : null;
  };
  const own = ctx.borders.sides(id);
  if (!own) return tc2;
  const lastTpl = info.rowCnt - 1;
  let inner;
  for (let r = 2; r <= lastTpl && !inner; r++) inner = bfOf(r)?.top;
  if (!inner) inner = info.rowCnt > 2 ? bfOf(1)?.bottom : ck === "last" ? own.left : own.right;
  if (!inner) return tc2;
  const top = row === 1 ? bfOf(1)?.top ?? own.top : inner;
  const bottom = isLast ? bfOf(lastTpl)?.bottom ?? own.bottom : inner;
  const nid = ctx.borders.variant(id, { top, bottom });
  return nid === id ? tc2 : tc2.slice(0, m.index + m[0].length - m[1].length - 1) + nid + tc2.slice(m.index + m[0].length - 1);
}
function fallbackTable(ctx, grid) {
  ctx.fallbackBf.used = true;
  const at = new Map(grid.cells.map((g) => [`${g.r},${g.c}`, g.lines.join(" ")]));
  const rows = Array.from({ length: grid.rowCnt }, (_, r) => Array.from({ length: grid.colCnt }, (_2, c) => at.get(`${r},${c}`) ?? ""));
  return buildTableParagraphXml(rows, { borderFillId: ctx.fallbackBf.id, outerParaPrId: 0, cellParaPrId: 0, cellCharPrId: 0, tableId: 0 });
}
function undistribute(ctx, pXml) {
  const id = /\bparaPrIDRef="(\d+)"/.exec(pXml.slice(0, pXml.indexOf(">")))?.[1];
  if (!id || !/^DISTRIBUTE/.test(ctx.scan.aligns.get(id) ?? "")) return pXml;
  let alt = ctx.centered.get(id);
  if (!alt) {
    alt = String(ctx.nextParaPr++);
    ctx.centered.set(id, alt);
  }
  return pXml.replace(/\bparaPrIDRef="\d+"/, `paraPrIDRef="${alt}"`);
}
function headBoxSplice(ctx, proto, cell2, title, box) {
  const paras = cell2.paras.map((p) => {
    const xml = proto.slice(p.start, p.end), m = parsePara(proto, p);
    return { xml, text: paraPlain(m).trim(), h: paraMaxH(m, ctx.scan.heights) };
  });
  const live = paras.map((p, i) => ({ ...p, i })).filter((p) => p.text);
  const titleAt = live.reduce((a, b) => b.h > a.h ? b : a, live[0]).i;
  const dateAt = live.find((p) => p.i > titleAt && /\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\./.test(p.text))?.i ?? -1;
  const senderAt = dateAt >= 0 ? live.filter((p) => p.i > dateAt).at(-1)?.i ?? -1 : -1;
  const intro = [...box?.intro ?? []];
  const introSlots = live.filter((p) => p.i > titleAt && p.i !== dateAt && p.i !== senderAt).map((p) => p.i);
  const text = (i) => {
    if (!paras[i].text) return null;
    if (i === titleAt) return title;
    if (i < titleAt) return box?.sub?.replace(/^-\s*|\s*-$/g, "") ?? "";
    if (i === dateAt) return box?.date ?? "";
    if (i === senderAt) return box?.sender ?? "";
    const k = introSlots.indexOf(i);
    return k === introSlots.length - 1 ? intro.splice(0).join(" ") : intro.shift() ?? "";
  };
  const replacement = paras.map((p, i) => {
    const t = text(i);
    return t === null ? p.xml : fillParagraph(p.xml, t, { avoid: ctx.scan.emphasis });
  }).join("");
  return { start: cell2.paras[0].start, end: cell2.paras[cell2.paras.length - 1].end, replacement };
}
function titleXml(ctx, title, contact, box = null) {
  const proto = ctx.scan.protos.get("title");
  const el = hostTable(proto);
  if (!el) return fillParagraph(proto, title, { avoid: ctx.scan.emphasis });
  const info = tableInfo(proto, el, ctx.scan.heights);
  const contactCells = info.cells.filter(isContactCell);
  const titleCell = info.cells.filter((c) => !contactCells.includes(c) && c.text).sort((a, b) => b.maxH - a.maxH)[0] ?? info.cells[0];
  if (isHeadBox(titleCell)) return resetBreaks(applySplices(proto, [headBoxSplice(ctx, proto, titleCell, title, box)]));
  const contactRows = new Set(contactCells.map((c) => c.row));
  const slots = info.cells.filter((c) => c !== titleCell && contactRows.has(c.row)).sort((a, b) => a.row - b.row || a.col - b.col);
  const edits = [{ cell: titleCell, lines: [title] }, ...assignContacts(ctx, slots, contact)];
  return resetBreaks(fillCells(proto, edits));
}
function assignContacts(ctx, slots, contact) {
  const texts = matchContactPieces(slots.map((c) => c.text), contact);
  const kept = slots.filter((c, i) => contact && texts[i] && texts[i] === c.text).map((c) => c.text.trim());
  if (kept.length) ctx.warnings.push(`template: \uC6D0\uACE0\uC5D0 \uC5C6\uB294 \uB2F4\uB2F9 \uC904 \uCE78\uC740 \uACAC\uBCF8 \uADF8\uB300\uB85C \uB460 \u2014 ${kept.join(", ")}`);
  if (slots.length === 1) return [{ cell: slots[0], lines: [texts[0]], post: (p) => undistribute(ctx, p) }];
  return slots.flatMap((cell2, i) => {
    const next = texts[i];
    if (next === cell2.text) return [];
    const before = LABELLED_RE.exec(cell2.text.trim()), after = LABELLED_RE.exec(next.trim());
    const swap = before && after && before[1].trim() === after[1].trim() ? [before[3], after[3]] : !before && !after && DATE_IN_RE.test(cell2.text) && next ? [cell2.text.trim(), next.trim()] : null;
    return [{ cell: cell2, lines: [next], ...swap ? { raw: (first) => replaceCellValue(first, swap[0], swap[1]) } : {} }];
  });
}
var LABELLED_RE = /^(.+?)([\s　]*[:：][\s　]*)(\S.*)$/u;
function parseContactPiece(piece) {
  const m = LABELLED_RE.exec(piece.trim());
  if (m) {
    const kw = ROLE_KW_RE.exec(m[1])?.[1];
    return kw ? { kw, label: m[1].trim(), value: m[3].trim() } : null;
  }
  const k = ROLE_KW_RE.exec(piece);
  if (!k) return null;
  const end = (k.index ?? 0) + k[1].length;
  const value = piece.slice(end).trim();
  return value ? { kw: k[1], label: piece.slice(0, end).trim(), value } : null;
}
var STAFF_KW = /* @__PURE__ */ new Set(["\uB2F4\uB2F9", "\uC8FC\uBB34\uAD00"]);
function matchContactPieces(slotTexts, contact) {
  const out = slotTexts.map(() => "");
  if (!contact || !slotTexts.length) return out;
  if (slotTexts.length > 1) {
    const done = matchRoleSlots(slotTexts, splitContact(contact));
    if (done) return done;
  }
  const pieces = slotTexts.length === 1 ? [splitContact(contact).join("  ")] : splitContact(contact);
  const free = slotTexts.map((_, i) => i);
  const take = (pred) => {
    const k = free.findIndex(pred);
    return k >= 0 ? free.splice(k, 1)[0] : void 0;
  };
  const kw = (s) => ROLE_KW_RE.exec(s)?.[1] ?? "";
  const isDate = (i) => DATE_IN_RE.test(slotTexts[i]);
  const claimed = new Set(pieces.map(kw).filter(Boolean));
  let last;
  for (const piece of pieces) {
    const k = kw(piece);
    const at = (DATE_RE.test(piece) ? take(isDate) : k ? take((i) => kw(slotTexts[i]) === k) : void 0) ?? take((i) => !isDate(i) && !claimed.has(kw(slotTexts[i]))) ?? take(() => true);
    if (at !== void 0) {
      out[at] = piece;
      last = at;
    } else if (last !== void 0) out[last] += `  ${piece}`;
  }
  return out;
}
function matchRoleSlots(slotTexts, pieces) {
  const slots = slotTexts.map((t) => {
    const date = DATE_IN_RE.test(t) && !ROLE_KW_RE.test(t);
    const m = LABELLED_RE.exec(t.trim());
    return { date, kw: m ? ROLE_KW_RE.exec(m[1])?.[1] ?? null : null, label: m?.[1].trim() ?? "", sep: m?.[2] ?? " : " };
  });
  if (slots.some((s) => !s.date && !s.kw)) return null;
  const out = slotTexts.slice();
  for (const piece of pieces) {
    if (DATE_RE.test(piece)) {
      const i2 = slots.findIndex((s) => s.date);
      if (i2 >= 0) out[i2] = piece;
      continue;
    }
    const entry = parseContactPiece(piece);
    if (!entry) return null;
    const i = slots.findIndex((s) => s.kw === entry.kw);
    if (i < 0) return null;
    out[i] = `${STAFF_KW.has(entry.kw) ? slots[i].label : entry.label}${slots[i].sep}${entry.value}`;
  }
  return out;
}
function contactXml(ctx, contact) {
  const proto = ctx.scan.protos.get("contact");
  if (!proto) return bodyPara(ctx, contact);
  const el = hostTable(proto);
  if (!el) return undistribute(ctx, fillParagraph(proto, contact));
  const info = tableInfo(proto, el, ctx.scan.heights);
  return resetBreaks(fillCells(proto, assignContacts(ctx, info.cells.filter((c) => c.text || info.cells.length === 1), contact)));
}
function summaryXml(ctx, text) {
  const proto = ctx.scan.protos.get("summary");
  const lines = text.split("\n").map((l) => plainInline(l.trim())).filter(Boolean);
  if (!proto) ctx.missing.add("\uC694\uC57D \uC0C1\uC790");
  if (!proto) return ctx.scan.protos.get("ref") ? fillParagraph(ctx.scan.protos.get("ref"), lines.join(" "), { marker: true, avoid: ctx.scan.emphasis }) : bodyPara(ctx, lines.join(" "));
  const info = tableInfo(proto, hostTable(proto), ctx.scan.heights);
  return resetBreaks(fillCells(proto, [{ cell: info.cells[0], lines }]));
}
function emitBody(ctx, blocks, head) {
  const outline = buildOutline(blocks, { gaejosik: true, consumeTitle: true, summaryFromQuote: true, listUnderMarker: true, keepMarkers: true });
  const out = [];
  const { protos } = ctx.scan;
  const title = outline.title;
  if (title && !protos.get("title")) ctx.missing.add("\uC81C\uBAA9\uD45C");
  if (title) out.push(protos.get("title") ? titleXml(ctx, plainInline(title), ctx.scan.contactInTitle ? head.contact : null, head.box ?? null) : levelPara(ctx, 0, plainInline(title)));
  if (head.sub) {
    const sub = protos.get("subtitle");
    out.push(sub ? fillParagraph(sub, plainInline(head.sub), { avoid: ctx.scan.emphasis }) : bodyPara(ctx, plainInline(head.sub)));
  }
  if (head.contact && !(title && protos.get("title") && ctx.scan.contactInTitle)) out.push(contactXml(ctx, plainInline(head.contact)));
  let shift = 0;
  let inBand = false;
  for (const node of outline.nodes) {
    switch (node.kind) {
      case "title":
        break;
      case "summary":
        out.push(summaryXml(ctx, node.text));
        break;
      case "chapter": {
        const r = chapterPara(ctx, node);
        out.push(r.xml);
        shift = r.shift && !outline.hasBoxMarkers ? 1 : 0;
        inBand = r.band;
        break;
      }
      case "item": {
        const text = plainInline(node.text);
        const depth = node.depth + shift;
        if (node.legalMarker) {
          out.push(levelPara(ctx, depth + 1, text, node.legalMarker));
          break;
        }
        if (node.marker && node.marker !== "\u25B8") {
          out.push(symbolPara(ctx, `${node.marker} ${text}`) ?? levelPara(ctx, depth, text, node.marker));
          break;
        }
        if (inBand && !node.fromHeading && node.marker !== "\u25B8") {
          const base = ctx.scan.bandItem ?? "L1";
          const k = /^L[0-3]$/.test(base) ? Number(base[1]) : 0;
          out.push(depth === 0 ? rolePara(ctx, base, text) : levelPara(ctx, Math.max(1, k + depth), text));
          break;
        }
        out.push(levelPara(ctx, node.marker === "\u25B8" ? 3 : depth, text));
        break;
      }
      case "ref": {
        const text = plainInline(node.text);
        const ref = protos.get("ref");
        out.push(ref ? fillParagraph(ref, text, { marker: true, avoid: ctx.scan.emphasis }) : bodyPara(ctx, `\u203B ${text}`));
        break;
      }
      case "heading":
        out.push(levelPara(ctx, node.level - 3 + shift, plainInline(node.text)));
        break;
      case "para": {
        const text = plainInline(node.text);
        if (node.align) ctx.notes.add("template: <center>\xB7<right> \uC815\uB82C\uC740 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uACAC\uBCF8 \uBB38\uB2E8 \uC815\uB82C\uC744 \uB530\uB985\uB2C8\uB2E4");
        out.push(symbolPara(ctx, text) ?? bodyPara(ctx, text));
        break;
      }
      case "attach":
        out.push(bodyPara(ctx, plainInline(node.text)));
        break;
      case "block": {
        const b = node.block;
        if (b.type === "table" && b.rows?.length) {
          const g = gridFromRows(placeTotalRow(b.rows, ctx.totalRow));
          const first = g.cells[0]?.lines.join("").replace(/\s+/g, "") ?? "";
          if (g.rowCnt === 1 && g.colCnt >= 2 && g.colCnt <= 4 && BAND_LABEL_RE.test(first) && (protos.get("band") ?? protos.get("chapter"))) {
            const rest = g.cells.slice(1).map((c) => c.lines.join(" ")).join(" ").trim();
            out.push(bandXml(protos.get("band") ?? protos.get("chapter"), first.replace(/[<＜>＞\[［\]］]/g, ""), rest));
            inBand = true;
          } else out.push(tableXml(ctx, g));
        } else if (b.type === "html_table") {
          const g = gridFromHtml(b.text ?? "");
          if (g) out.push(tableXml(ctx, g));
        } else if (b.type === "code_block") {
          if ((b.lang ?? "").toLowerCase() === "chart") {
            ctx.notes.add("template: \uCC28\uD2B8(```chart)\uB294 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uADF8\uB9AC\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4 \u2014 \uAC74\uB108\uB700");
            break;
          }
          for (const line of (b.text ?? "").split("\n")) out.push(bodyPara(ctx, line));
        } else if (b.type === "equation") {
          ctx.notes.add("template: \uC218\uC2DD\uC740 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uAE00\uC790 \uADF8\uB300\uB85C \uB461\uB2C8\uB2E4");
          out.push(bodyPara(ctx, b.text ?? ""));
        } else if (b.type === "hr") {
          ctx.notes.add("template: \uAD6C\uBD84\uC120(---)\uC740 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uB123\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
        }
        break;
      }
    }
  }
  return out;
}
function takeHeadLines(blocks, headBox = false) {
  const h1 = blocks.findIndex((b) => b.type === "heading" && (b.level ?? 1) === 1);
  let contact = null, date = null, sub = null;
  const drop = /* @__PURE__ */ new Set();
  if (h1 < 0) return { blocks, contact, sub, box: null };
  if (headBox) {
    const lines = [];
    for (let k = h1 + 1; k < blocks.length && lines.length < 8; k++) {
      const b = blocks[k];
      if (b.type !== "paragraph" && !(b.type === "list_item" && /^\d{4}$/.test(String(b.marker ?? "").replace(/\.$/, "")))) break;
      const t = plainInline((b.type === "list_item" ? `${b.marker} ${b.text ?? ""}` : b.text ?? "").trim());
      if (lineRole(t) !== null && !/^\d/.test(t)) break;
      lines.push(t);
      drop.add(k);
    }
    const si = lines.findIndex((l) => SUBTITLE_RE.test(l) && l.length < 60);
    const di = lines.findIndex((l) => /^\(?\d{4}\.\s*[\d○]{1,2}\.\s*[\d○]{1,2}\.?/.test(l));
    const sender = di >= 0 && di < lines.length - 1 && lines.at(-1).length <= 40 ? lines.at(-1) : null;
    const intro = lines.filter((_, i) => i !== di && i !== si && !(sender !== null && i === lines.length - 1));
    return { blocks: blocks.filter((_, i) => !drop.has(i)), contact, sub: null, box: { sub: si >= 0 ? lines[si] : null, intro, date: di >= 0 ? lines[di] : null, sender } };
  }
  for (let k = h1 + 1; k < blocks.length && k <= h1 + 4; k++) {
    const b = blocks[k];
    if (b.type !== "paragraph" && b.type !== "list_item" && b.type !== "blockquote") break;
    if (b.type === "blockquote") continue;
    const t = (b.type === "list_item" ? `${b.marker ?? "-"} ${b.text ?? ""}` : b.text ?? "").trim();
    const marked = lineRole(t) !== null && !/^\d/.test(t);
    if (!sub && SUBTITLE_RE.test(t) && t.length < 60) sub = t;
    else if (!contact && !marked && CONTACT_LINE_RE.test(t)) contact = t;
    else if (!date && DATE_RE.test(t)) date = t;
    else break;
    drop.add(k);
  }
  if (date) contact = !contact ? date : /[|｜]/.test(contact) ? `${date} | ${contact}` : `${date} ${contact}`;
  return { blocks: blocks.filter((_, i) => !drop.has(i)), contact, sub, box: null };
}
function appendHeader(ctx) {
  let headerXml = ctx.headerXml;
  if (ctx.fallbackBf.used) {
    const inj = injectCellBorderFill(headerXml, ctx.fallbackBf.id);
    if (inj) headerXml = applySplices(headerXml, inj.headerSplices);
  }
  headerXml = appendBorderFills(headerXml, ctx.borders.added());
  if (ctx.centered.size) {
    let added = "";
    for (const [from, to] of [...ctx.centered].sort((a, b) => Number(a[1]) - Number(b[1]))) {
      const m = new RegExp(`<hh:paraPr\\b[^>]{0,4096}?\\bid="${from}"`).exec(headerXml);
      const close = m ? headerXml.indexOf("</hh:paraPr>", m.index) : -1;
      if (!m || close < 0) continue;
      added += headerXml.slice(m.index, close + "</hh:paraPr>".length).replace(/\bid="\d+"/, `id="${to}"`).replace(/(<hh:align\b[^>]{0,512}?\bhorizontal=")DISTRIBUTE(?:_SPACE)?"/, '$1CENTER"');
    }
    const end = headerXml.indexOf("</hh:paraProperties>");
    if (added && end >= 0) {
      const n = (added.match(/<hh:paraPr\b/g) ?? []).length;
      headerXml = headerXml.slice(0, end) + added + headerXml.slice(end);
      headerXml = headerXml.replace(/(<hh:paraProperties\b[^>]{0,1024}?\bitemCnt=")(\d+)"/, (_, a, c) => `${a}${Number(c) + n}"`);
    }
  }
  return headerXml;
}
function pickBodySection(sectionXmls, headerXml) {
  let best = { index: 0, xml: sectionXmls[0], scan: scanTemplate(sectionXmls[0], headerXml) };
  for (let i = 1; i < sectionXmls.length; i++) {
    if (!sectionXmls[i]) continue;
    let scan;
    try {
      scan = scanTemplate(sectionXmls[i], headerXml);
    } catch {
      continue;
    }
    if (scan.protos.size > best.scan.protos.size) best = { index: i, xml: sectionXmls[i], scan };
  }
  return best;
}
async function markdownToHwpxFromTemplate(markdown, template, warnings = [], totalRow) {
  const tz = await loadTemplateZip(template);
  const { headerXml, sections } = tz;
  const { index: bodyIdx, xml: sectionXml, scan } = pickBodySection(tz.sectionXmls, headerXml);
  const pasted = cleanPastedMarkdown(markdown);
  if (pasted.removed > 0) warnings.push(`\uBD99\uC5EC\uB123\uAE30 \uD754\uC801 ${pasted.removed}\uAC1C \uC815\uB9AC (\uBCF4\uC774\uC9C0 \uC54A\uB294 \uAE00\uC790\xB7\uC778\uC6A9 \uD45C\uC2DC\xB7\uC774\uC2A4\uCF00\uC774\uD504\uB41C \uAD75\uAC8C)`);
  const { md, defs } = extractFootnoteDefs(pasted.md);
  if (defs.size) warnings.push(`template: \uAC01\uC8FC ${defs.size}\uAC1C\uB294 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uB123\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  const parsed = parseMarkdownToBlocks(md).map(polishGongmunBlock);
  const imageOnly = parsed.filter((b) => b.type === "paragraph" && /^!\[[^\]]*\]\([^)]*\)$/.test((b.text ?? "").trim()));
  if (imageOnly.length) warnings.push(`template: \uADF8\uB9BC ${imageOnly.length}\uAC1C\uB294 \uACAC\uBCF8 \uBAA8\uB4DC\uC5D0\uC11C \uB123\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  const inlineImages = parsed.filter((b) => !imageOnly.includes(b) && /!\[[^\]]*\]\([^)]*\)/.test(b.text ?? "")).length;
  if (inlineImages) warnings.push(`template: \uAE00 \uC904 \uC548 \uADF8\uB9BC ${inlineImages}\uAC1C\uB294 \uB300\uCCB4 \uAE00(alt)\uB85C \uB123\uC5C8\uC2B5\uB2C8\uB2E4`);
  const { blocks, contact, sub, box } = takeHeadLines(parsed.filter((b) => !imageOnly.includes(b)), scan.headBox);
  const maxId = (re) => maxOf2([...headerXml.matchAll(re)].map((m) => Number(m[1])));
  const fallbackBfId = maxId(/<hh:borderFill\b[^>]{0,4096}?\bid="(\d{1,10})"/g) + 1;
  let nextBf = fallbackBfId;
  const ctx = {
    scan,
    headerXml,
    warnings,
    fallbackBf: { id: fallbackBfId, used: false },
    borders: createBorderVariants(headerXml, () => nextBf++),
    centered: /* @__PURE__ */ new Map(),
    nextParaPr: maxId(/<hh:paraPr\b[^>]{0,4096}?\bid="(\d{1,10})"/g) + 1,
    missing: /* @__PURE__ */ new Set(),
    notes: /* @__PURE__ */ new Set(),
    // 합계 행은 맨 위가 공문 관행 — 견본은 머리행·본문행 서식(칸 좌표 서식이 아님)이라 프로필과 달리 옮겨도 된다
    totalRow: resolveTotalRow(totalRow, false)
  };
  beginInlineDoc(/* @__PURE__ */ new Map());
  let paras;
  try {
    paras = emitBody(ctx, blocks, { contact, sub, box });
  } finally {
    endInlineDoc();
  }
  if (!paras.length) paras.push(defaultPara(""));
  if (ctx.missing.size) warnings.push(`template: \uACAC\uBCF8\uC5D0 ${[...ctx.missing].join("\xB7")} \uC11C\uC2DD\uC774 \uC5C6\uC5B4 \uAC00\uAE4C\uC6B4 \uC11C\uC2DD\uC73C\uB85C \uB300\uC2E0\uD588\uC2B5\uB2C8\uB2E4`);
  warnings.push(...ctx.notes);
  const first = elementAt(paras[0], 0);
  paras[0] = paras[0].slice(0, first.openEnd) + `<hp:run charPrIDRef="${scan.headCharPr}">${scan.head}</hp:run>` + paras[0].slice(first.openEnd);
  const objIds = [sectionXml, ...tz.masterXmls].flatMap((xml) => [...xml.matchAll(OBJ_TAG_RE)]).flatMap((m) => [/\bid="(\d{1,10})"/.exec(m[0])?.[1], /\binstid="(\d{1,10})"/.exec(m[0])?.[1]]).map((v) => Number(v ?? 0));
  let nextId = 1 + maxOf2(objIds);
  let z = 1 + maxOf2([...scan.head.matchAll(OBJ_TAG_RE)].map((m) => Number(/\bzOrder="(\d{1,10})"/.exec(m[0])?.[1] ?? -1)), -1);
  const body = paras.join("").replace(OBJ_TAG_RE, (tag) => tag.replace(/\bid="\d*"/, () => `id="${nextId++}"`).replace(/\binstid="\d*"/, () => `instid="${nextId++}"`).replace(/\bzOrder="-?\d+"/, () => `zOrder="${z++}"`));
  if (body.length > MAX_OUTPUT) throw new KordocError(`\uC0DD\uC131 \uBCF8\uBB38\uC774 \uB108\uBB34 \uD07D\uB2C8\uB2E4 (${(body.length / 1048576).toFixed(1)}MB) \u2014 \uC6D0\uACE0\uB97C \uB098\uB220 \uB9CC\uB4DC\uC138\uC694`);
  const tops = topLevelParagraphs(sectionXml);
  const newSection = sectionXml.slice(0, tops[0]?.start ?? sectionXml.lastIndexOf("</")) + body + sectionXml.slice(tops.at(-1)?.end ?? sectionXml.lastIndexOf("</"));
  let newHeader = appendHeader(ctx);
  if (sections.length > 1) {
    warnings.push(`template: \uACAC\uBCF8\uC758 \uAD6C\uC5ED ${sections.length}\uAC1C \uC911 ${bodyIdx + 1}\uBC88\uC9F8 \uAD6C\uC5ED(\uBCF8\uBB38) \uC11C\uC2DD\uB9CC \uC501\uB2C8\uB2E4`);
    newHeader = newHeader.replace(/(<(?:\w+:)?head\b[^>]{0,4096}?\bsecCnt=")\d+"/, (_, open) => `${open}1"`);
  }
  const title = blocks.find((b) => b.type === "heading" && (b.level ?? 1) === 1)?.text ?? null;
  return packTemplateZip(tz, { newSection, headerXml: newHeader, title: title && plainInline(title), prvText: buildPrvText(blocks) });
}

// src/hwpx/generator.ts
async function markdownToHwpx(markdown, options) {
  if (options?.template) {
    const clash = ["gongmun", "profile", "page"].filter((k) => options[k] !== void 0);
    if (clash.length) throw new Error(`template(\uBD80\uC11C \uC11C\uC2DD \uACAC\uBCF8)\uC740 ${clash.join("\xB7")} \uC635\uC158\uACFC \uD568\uAED8 \uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 \uCABD\xB7\uAE00\uAF34\xB7\uD45C \uC11C\uC2DD\uC740 \uACAC\uBCF8\uC774 \uC815\uD569\uB2C8\uB2E4`);
    if (options.images) options.warnings?.push("template: \uACAC\uBCF8 \uBAA8\uB4DC\uB294 \uC774\uBBF8\uC9C0 \uC784\uBCA0\uB4DC\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4 \u2014 images \uBB34\uC2DC");
    if (options.inlineMath) options.warnings?.push("template: \uACAC\uBCF8 \uBAA8\uB4DC\uB294 \uC778\uB77C\uC778 \uC218\uC2DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4 \u2014 \uAE00\uC790 \uADF8\uB300\uB85C");
    if (options.theme) options.warnings?.push("template: \uACAC\uBCF8 \uBAA8\uB4DC\uB294 theme \uC744 \uC4F0\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4 \u2014 \uAE00\uAF34\xB7\uC0C9\uC740 \uACAC\uBCF8\uC774 \uC815\uD569\uB2C8\uB2E4");
    return markdownToHwpxFromTemplate(markdown, options.template, options.warnings, options.totalRow);
  }
  const theme = resolveTheme(options?.theme);
  const gongmun = options?.gongmun ? resolveGongmun(options.gongmun) : null;
  const page = resolvePage(options?.page);
  const pasted = cleanPastedMarkdown(markdown);
  if (pasted.removed > 0) options?.warnings?.push(`\uBD99\uC5EC\uB123\uAE30 \uD754\uC801 ${pasted.removed}\uAC1C \uC815\uB9AC (\uBCF4\uC774\uC9C0 \uC54A\uB294 \uAE00\uC790\xB7\uC778\uC6A9 \uD45C\uC2DC\xB7\uC774\uC2A4\uCF00\uC774\uD504\uB41C \uAD75\uAC8C)`);
  const { md, defs } = extractFootnoteDefs(pasted.md);
  beginInlineDoc(defs, options?.inlineMath === true);
  try {
    if (gongmun && usesV5Engine(gongmun.preset)) {
      const blocks2 = parseMarkdownToBlocks(md);
      const staticBfEnd2 = staticBorderFillNext(gongmun, true);
      const charBase = charVariantBase(false, true);
      const fontBase = staticFontNext(gongmun, true);
      const remap2 = options?.profile ? buildProfileRemap(options.profile, charBase, staticBfEnd2, fontBase) : null;
      const bfReg2 = new TableBfRegistry(staticBfEnd2 + (remap2?.borderFillXmls.length ?? 0));
      const reg = new StyleRegistry(charBase + (remap2?.charPrXmls.length ?? 0), 8, fontBase + (remap2?.fontFaces.length ?? 0), ["\uD568\uCD08\uB86C\uBC14\uD0D5", "\uD568\uCD08\uB86C\uB3CB\uC6C0", "HY\uACAC\uACE0\uB515"]);
      const chartParts2 = [];
      const supplied2 = options?.images ? new Map(Object.entries(options.images).map(([k, v]) => [k, v instanceof Uint8Array ? v : new Uint8Array(v)])) : void 0;
      const images2 = new ImageRegistry(supplied2);
      const res = buildGongmunSectionV5(blocks2, gongmun, { reg, bfReg: bfReg2, remap: remap2, images: images2, page, chartParts: chartParts2 }, theme);
      if (options?.warnings) options.warnings.push(...res.warnings);
      if (remap2 && remap2.tables.length > 0 && remap2.tables.every((t) => !t.used)) {
        console.warn(`[kordoc] format profile: \uD504\uB85C\uD544 \uD45C ${remap2.tables.length}\uAC1C\uAC00 \uBB38\uC11C \uD45C\uC640 \uB9E4\uCE6D\uB418\uC9C0 \uC54A\uC544 \uBBF8\uC801\uC6A9 (\uD589\xB7\uC5F4/\uCCAB \uC140 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58)`);
      }
      const headerXml = generateHeaderXml(
        theme,
        gongmun,
        [],
        [...remap2?.borderFillXmls ?? [], ...bfReg2.emit()],
        [...remap2?.charPrXmls ?? [], ...reg.charPrXmls],
        [],
        [...remap2?.fontFaces ?? [], ...reg.extraFonts],
        { paraPrXmls: reg.paraPrXmls, bodyFace: "\uD568\uCD08\uB86C\uBC14\uD0D5" }
      );
      const pack = (sectionXml2) => {
        const zip2 = new JSZip2();
        zip2.file("mimetype", "application/hwp+zip", { compression: "STORE" });
        zip2.file("version.xml", generateVersionXml(), { compression: "STORE" });
        zip2.file("META-INF/container.xml", generateContainerXml());
        zip2.file("Contents/content.hpf", generateManifest(chartParts2, images2.manifestItems(), "gongmun"));
        for (const part of images2.parts) zip2.file(part.name, part.data);
        zip2.file("Contents/header.xml", headerXml);
        zip2.file("Contents/section0.xml", sectionXml2);
        for (const part of chartParts2) zip2.file(part.name, part.xml);
        zip2.file("Preview/PrvText.txt", buildPrvText(blocks2));
        return zip2.generateAsync({ type: "arraybuffer" });
      };
      return await pack(await fillTocPages(res.xml, pack, options?.warnings));
    }
    const measured = !!gongmun && usesReportFonts(gongmun.preset);
    const richAssets = !!gongmun && needsGaejosikAssets(gongmun);
    const blocks = gongmun ? parseMarkdownToBlocks(md).map(polishGongmunBlock) : parseMarkdownToBlocks(md);
    const gongmunList = gongmun ? precomputeGongmunList(blocks, gongmun) : null;
    if (gongmun?.agency?.pressStyle === "para" && gongmunList && [...gongmunList.items.values()].some((it) => it.depth === 0)) {
      options?.warnings?.push(`agency: ${gongmun.agency.name} \uBCF4\uB3C4\uC790\uB8CC \uBCF8\uBB38\uC740 \uBB38\uB2E8\uC2DD(\uAE30\uD638 \uC5C6\uB294 \uAE30\uC0AC\uCCB4 \uBB38\uB2E8)\uC774 \uC8FC\uB41C \uBC29\uC2DD \u2014 \u25A1 \uD56D\uBAA9 \uB300\uC2E0 \uBB38\uB2E8\uC73C\uB85C \uC4F0\uB294 \uAC83\uC744 \uAC80\uD1A0\uD558\uC138\uC694`);
    }
    const fit = gongmun && gongmunList ? computeGongmunFitPlan(blocks, gongmun, gongmunList) : null;
    const staticBfEnd = staticBorderFillNext(gongmun);
    const remap = options?.profile ? buildProfileRemap(options.profile, charVariantBase(richAssets, !!gongmun) + (fit?.variants?.length ?? 0) * 4, staticBfEnd, staticFontNext(gongmun)) : null;
    const bfReg = gongmun ? new TableBfRegistry(staticBfEnd + (remap?.borderFillXmls.length ?? 0)) : null;
    const dfActive = !!gongmun && docframeActive(gongmun);
    const dfBase = charVariantBase(richAssets, !!gongmun) + (fit?.variants?.length ?? 0) * 4 + (remap?.charPrXmls.length ?? 0);
    const dfIds = dfActive ? docframeIds(dfBase) : null;
    const dfXmls = dfActive ? docframeCharPrXmls(dfBase, richAssets) : [];
    const lvBase = dfBase + dfXmls.length;
    const lvIds = gongmun ? levelCharIds(gongmun, lvBase) : null;
    const lvFonts = gongmun ? levelFontFaces(gongmun) : [];
    const lvXmls = gongmun ? levelCharPrXmls(gongmun, lvBase, staticFontNext(gongmun) + (remap?.fontFaces.length ?? 0), richAssets ? 4 : 0) : [];
    const sumPlan = gongmun ? planGaejosikSummary(blocks, gongmun, gaejosikBodyWidth(gongmun.margins)) : null;
    const sumFonts = sumPlan && !lvFonts.includes(GJ_SUMMARY_FONT) ? [GJ_SUMMARY_FONT] : [];
    const sumFontId = staticFontNext(gongmun) + (remap?.fontFaces.length ?? 0) + [...lvFonts, ...sumFonts].indexOf(GJ_SUMMARY_FONT);
    const sumXmls = sumPlan ? [charPr(lvBase + lvXmls.length, sumPlan.height, true, false, sumFontId, void 0, sumPlan.ratio, sumFontId, sumPlan.spacing)] : [];
    const gjSummary = sumPlan ? { plan: sumPlan, charPrId: lvBase + lvXmls.length } : null;
    if (sumPlan) options?.warnings?.push(...sumPlan.warnings);
    const gjExtraBase = lvBase + lvXmls.length + sumXmls.length;
    const gjChars = gongmun?.preset === "gaejosik" && gaejosikNeedsExtraChars(blocks) ? { sectionNum: gjExtraBase, caption: gjExtraBase + 1, unit: gjExtraBase + 2 } : null;
    const gjSz = gongmun ? gaejosikSizes(gongmun.bodyHeight, gongmun.sizes) : null;
    const gjExtraXmls = gjChars && gjSz ? [
      charPr(gjChars.sectionNum, gjSz.dae, false, false, 3, "#FFFFFF"),
      charPr(gjChars.caption, gjSz.table + 100, false, false, 7),
      charPr(gjChars.unit, gjSz.table - 200, false, false, 7)
    ] : [];
    const chartParts = [];
    const supplied = options?.images ? new Map(Object.entries(options.images).map(([k, v]) => [k, v instanceof Uint8Array ? v : new Uint8Array(v)])) : void 0;
    const images = new ImageRegistry(supplied);
    const sectionXml = blocksToSectionXml(blocks, theme, gongmun, gongmunList, fit, chartParts, bfReg, remap, dfIds, images, page, lvIds, gjSummary, gjChars);
    if (remap && remap.tables.length > 0) {
      const unused = remap.tables.filter((t) => !t.used).length;
      if (unused === remap.tables.length) {
        console.warn(`[kordoc] format profile: \uD504\uB85C\uD544 \uD45C ${unused}\uAC1C\uAC00 \uBB38\uC11C \uD45C\uC640 \uB9E4\uCE6D\uB418\uC9C0 \uC54A\uC544 \uBBF8\uC801\uC6A9 (\uD589\xB7\uC5F4/\uCCAB \uC140 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58)`);
      }
    }
    const extraBorderFills = [...remap?.borderFillXmls ?? [], ...bfReg?.emit() ?? []];
    const zip = new JSZip2();
    zip.file("mimetype", "application/hwp+zip", { compression: "STORE" });
    zip.file("version.xml", generateVersionXml(), { compression: "STORE" });
    zip.file("META-INF/container.xml", generateContainerXml());
    zip.file("Contents/content.hpf", generateManifest(chartParts, images.manifestItems(), gongmun ? "gongmun" : "default"));
    for (const part of images.parts) zip.file(part.name, part.data);
    zip.file("Contents/header.xml", generateHeaderXml(
      theme,
      gongmun,
      fit?.variants ?? [],
      extraBorderFills,
      [...remap?.charPrXmls ?? [], ...dfXmls, ...lvXmls, ...sumXmls, ...gjExtraXmls],
      gongmunList?.indentVariants ?? [],
      [...remap?.fontFaces ?? [], ...lvFonts, ...sumFonts]
    ));
    zip.file("Contents/section0.xml", sectionXml);
    for (const part of chartParts) zip.file(part.name, part.xml);
    zip.file("Preview/PrvText.txt", buildPrvText(blocks));
    return await zip.generateAsync({ type: "arraybuffer" });
  } finally {
    endInlineDoc();
  }
}

export {
  isRealStrikeShape,
  extractHwpxStyles,
  detectHwpxHeadings,
  parseSectionXml,
  extractFromBrokenZip,
  readKordocLayout,
  resolveSectionPaths,
  parseSectionPathsFromManifest,
  splitMarkdownUnits,
  alignUnits,
  noScriptTags,
  normForMatch,
  unescapeGfm,
  summarize,
  replicateGfmTable,
  isInlineColumnTable,
  replicateColumnTable,
  parseGfmTable,
  unescapeGfmCell,
  replicateTableToHtml,
  replicateHtmlTable,
  parseHtmlTable,
  AUTONUM_PREFIX_RE,
  stripHeadMarker,
  stripShownHeadMarker,
  htmlCellInnerToLines,
  extractTopLevelTables,
  LAYOUT_MODE_MISMATCH,
  editedFromWideCols,
  editedFromVisual,
  EMPH_BOLD,
  EMPH_ITALIC,
  EMPH_STRIKE,
  EMPH_UNDERLINE,
  EMPH_SUP,
  EMPH_SUB,
  parseEmphasis,
  styledInline,
  alignToRaw,
  commonEnds,
  restyledKept,
  wordHunks,
  alignedTextEdits,
  flagsPerChar,
  minimalTextSplices,
  GAEJOSIK_COLORS,
  AGENCY_COMMON_NAME,
  agencyNames,
  agencyStyle,
  PRESET_ALIAS,
  normalizeGongmunPreset,
  incompatibleGongmunWarnings,
  resolveGongmun,
  parseMarkdownToBlocks,
  normalizeAnchor,
  normalizeRowAnchor,
  TOTAL_LABEL_RE,
  placeTotalRow,
  pickScheme,
  parseLeadingMarker,
  usesV5Engine,
  createBorderVariants,
  appendBorderFills,
  collectMaxNumericId,
  injectCellBorderFill,
  buildTableParagraphXml,
  topLevelParagraphs,
  charStyles,
  createStructureEditor,
  pairTablesInGaps,
  restructureCellLines,
  loadTemplateZip,
  packTemplateZip,
  elementAt,
  removeElements,
  parsePara,
  paraPlain,
  lineRole,
  isMarkerChar,
  pickBodySection,
  markdownToHwpxFromTemplate,
  markdownToHwpx
};
