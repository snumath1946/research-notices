import {
  mapPuaText,
  pairedNumber
} from "./chunk-RJCXOE4N.js";

// src/form/recognize.ts
var LABEL_KEYWORDS = /* @__PURE__ */ new Set([
  "\uC131\uBA85",
  "\uC774\uB984",
  "\uC8FC\uC18C",
  "\uC804\uD654",
  "\uC804\uD654\uBC88\uD638",
  "\uD734\uB300\uD3F0",
  "\uD578\uB4DC\uD3F0",
  "\uC5F0\uB77D\uCC98",
  "\uC0DD\uB144\uC6D4\uC77C",
  "\uC8FC\uBBFC\uB4F1\uB85D\uBC88\uD638",
  "\uC18C\uC18D",
  "\uC9C1\uC704",
  "\uC9C1\uAE09",
  "\uBD80\uC11C",
  "\uC774\uBA54\uC77C",
  "\uD329\uC2A4",
  "\uD559\uAD50",
  "\uD559\uB144",
  "\uBC18",
  "\uBC88\uD638",
  "\uC2E0\uCCAD\uC778",
  "\uB300\uD45C\uC790",
  "\uB2F4\uB2F9\uC790",
  "\uC791\uC131\uC790",
  "\uD655\uC778\uC790",
  "\uC2B9\uC778\uC790",
  "\uC77C\uC2DC",
  "\uB0A0\uC9DC",
  "\uAE30\uAC04",
  "\uC7A5\uC18C",
  "\uBAA9\uC801",
  "\uC0AC\uC720",
  "\uBE44\uACE0",
  "\uAE08\uC561",
  "\uC218\uB7C9",
  "\uB2E8\uAC00",
  "\uD569\uACC4",
  "\uACC4",
  "\uC18C\uACC4",
  "\uB4F1\uB85D\uAE30\uC900\uC9C0",
  "\uBCF8\uC801",
  "\uC704\uC784\uC778",
  "\uCCAD\uAD6C\uC0AC\uC720",
  "\uC18C\uBA85\uC790\uB8CC"
]);
var ENGLISH_LABEL_WORDS = /* @__PURE__ */ new Set([
  "name",
  "date",
  "address",
  "tel",
  "phone",
  "mobile",
  "fax",
  "email",
  "e-mail",
  "dept",
  "department",
  "division",
  "title",
  "position",
  "grade",
  "rank",
  "birth",
  "nationality",
  "sex",
  "gender",
  "signature",
  "sign",
  "seal",
  "remarks",
  "note",
  "period",
  "place",
  "purpose",
  "reason",
  "amount",
  "total",
  "sum",
  "qty",
  "quantity",
  "unit",
  "no",
  "id",
  "passport"
]);
var ENGLISH_STOPWORDS = /* @__PURE__ */ new Set(["of", "the", "and", "or", "in"]);
var NUMERIC_VALUE_RE = /^제?\d+(?:[.,]\d+)*[십백천만억조]*(?:원|명|건|개|회|부|매|장|점|호|번|년|월|일|시|분|초|개월|주년|차례|퍼센트)?$/;
var SENTENCE_ENDING_RE = /(?:입니다|합니다|습니다|하세요|십시오|시오|바랍니다|바람|할 것|할것|하며|하고|한다|된다|됨|음|임)$/;
function isLabelCell(text) {
  const trimmed = text.trim().replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰*※]+$/g, "").trim();
  if (!trimmed || trimmed.length > 30) return false;
  for (const kw of LABEL_KEYWORDS) {
    if (trimmed.includes(kw)) return true;
  }
  const compact = trimmed.replace(/\s/g, "");
  if (/^[가-힣0-9()（）·:：\-]+$/.test(compact) && compact.length >= 2 && compact.length <= 12 && (compact.match(/[가-힣]/g) ?? []).length >= 2 && (compact.length <= 8 || trimmed.split(/\s+/).length <= 2) && !NUMERIC_VALUE_RE.test(compact) && !SENTENCE_ENDING_RE.test(trimmed) && !/^[(（]주[)）]|^주식회사/.test(compact)) {
    return true;
  }
  if (/^[가-힣A-Za-z\s]+[:：]$/.test(trimmed)) return true;
  if (/^[A-Za-z][A-Za-z\s./&-]*$/.test(trimmed) && trimmed.length <= 20) {
    const words = trimmed.toLowerCase().split(/[\s/&]+/).filter((w) => w && !ENGLISH_STOPWORDS.has(w));
    if (words.length >= 1 && words.length <= 3 && words.every((w) => ENGLISH_LABEL_WORDS.has(w.replace(/\.$/, "")))) {
      return true;
    }
  }
  return false;
}
function isDatePlaceholder(text) {
  const t = text.trim().replace(/부터|까지|입학|졸업|수료|재학|중퇴|편입|입사|퇴사|현재/g, " ").replace(/(^|[-~～∼])\s*(?:19|20)(?=\s)/g, "$1");
  if (!/[년월일시분]/.test(t) || !/^[년월일시분초\s.\-~～∼()（）/]+$/.test(t)) return false;
  return /[-~～∼]/.test(t) || /[년월일시분]\s+[년월일시분]/.test(t);
}
function isBlankValue(text) {
  return /^[\s_()（）\-\u2014\u2013~.·,]*$/.test(text);
}
function isSubLabelBeside(labelRowSpan, text, after) {
  if (after === void 0 || isBlankValue(text) || !isBlankValue(after) || !isLabelCell(text)) return false;
  const compact = text.replace(/\s/g, "");
  return labelRowSpan > 1 || compact.length <= 15 && [...LABEL_KEYWORDS].some((kw) => compact.includes(kw));
}
function isColumnHeaderRow(heads, below) {
  if (heads.length < 2 || below.some((b) => b === void 0)) return false;
  const hs = heads.map((h) => h.trim());
  if (hs.some((h) => !h || h.length > 40 || SENTENCE_ENDING_RE.test(h))) return false;
  const blanks = below.filter((b) => isBlankValue(b) || isDatePlaceholder(b)).length;
  if (blanks === below.length) return true;
  return hs.length >= 3 && blanks >= hs.length - 1 && hs.every((h) => h.length <= 20 && isLabelCell(h));
}
function extractFormFields(blocks) {
  const fields = [];
  let totalTables = 0;
  let formTables = 0;
  for (const table of collectTables(blocks)) {
    totalTables++;
    const tableFields = extractFromTable(table);
    if (tableFields.length > 0) {
      formTables++;
      fields.push(...tableFields);
    }
  }
  for (const block of blocks) {
    if (block.type === "paragraph" && block.text) {
      const inlineFields = extractInlineFields(block.text);
      fields.push(...inlineFields);
    }
  }
  const confidence = totalTables > 0 ? formTables / totalTables : fields.length > 0 ? 0.3 : 0;
  return { fields, confidence: Math.min(confidence, 1) };
}
function collectTables(blocks, out = [], depth = 0) {
  if (depth > 12) return out;
  for (const block of blocks) {
    if (block.type !== "table" || !block.table) continue;
    out.push(block.table);
    for (const row of block.table.cells) {
      for (const cell of row) if (cell?.blocks?.length) collectTables(cell.blocks, out, depth + 1);
    }
  }
  return out;
}
function coveredGrid(table) {
  const covered = Array.from({ length: table.rows }, () => new Array(table.cols).fill(false));
  for (let r = 0; r < table.rows; r++) {
    for (let c = 0; c < table.cols; c++) {
      const cell = table.cells[r]?.[c];
      if (!cell || covered[r][c]) continue;
      for (let rr = r; rr < Math.min(r + cell.rowSpan, table.rows); rr++) {
        for (let cc = c; cc < Math.min(c + cell.colSpan, table.cols); cc++) if (rr !== r || cc !== c) covered[rr][cc] = true;
      }
    }
  }
  return covered;
}
function columnHeaderRows(table) {
  const covered = coveredGrid(table);
  const rows = /* @__PURE__ */ new Set();
  for (let r = 0; r + 1 < table.rows; r++) {
    const heads = [];
    for (let c = 0; c < table.cols; c++) {
      const cell = table.cells[r]?.[c];
      if (cell && !covered[r][c] && cell.rowSpan <= 1) heads.push(c);
    }
    const below = heads.map((c) => covered[r + 1][c] ? void 0 : table.cells[r + 1]?.[c]?.text);
    if (isColumnHeaderRow(heads.map((c) => table.cells[r][c].text), below)) rows.add(r);
  }
  return rows;
}
function columnHeaderMap(table) {
  const heads = /* @__PURE__ */ new Map();
  const tops = /* @__PURE__ */ new Set();
  if (table.cols < 2) return { heads, tops };
  const covered = coveredGrid(table);
  for (const r of [...columnHeaderRows(table)].sort((a, b) => a - b)) {
    const cols = /* @__PURE__ */ new Map();
    for (let c = 0; c < table.cols; c++) {
      const cell = table.cells[r]?.[c];
      if (cell && !covered[r][c] && cell.rowSpan <= 1 && cell.text.trim()) cols.set(c, r);
    }
    const above = [];
    for (let c = 0; r > 0 && c < table.cols; c++) {
      const cell = table.cells[r - 1]?.[c];
      if (cell && !covered[r - 1][c]) above.push([c, cell]);
    }
    if (above.length && above.some(([, a]) => a.rowSpan === 2) && above.every(([, a]) => isLabelCell(a.text) && (a.rowSpan === 2 || a.rowSpan === 1 && a.colSpan > 1))) {
      for (const [c, a] of above) if (a.rowSpan === 2) cols.set(c, r - 1);
      tops.add(r - 1);
    }
    heads.set(r, new Map([...cols].sort((x, y) => x[0] - y[0])));
  }
  return { heads, tops };
}
function extractFromTable(table) {
  const fields = [];
  const { heads, tops } = columnHeaderMap(table);
  if (table.cols >= 2) {
    for (let r = 0; r < table.rows; r++) {
      const head = heads.get(r);
      if (head) {
        for (const [c, hr] of head) {
          fields.push({ label: table.cells[hr][c].text.trim().replace(/[:：]\s*$/, ""), value: (table.cells[r + 1]?.[c]?.text ?? "").trim(), row: r + 1, col: c });
        }
        continue;
      }
      if (tops.has(r)) continue;
      for (let c = 0; c < table.cols - 1; c++) {
        const labelCell = table.cells[r]?.[c];
        const valueCell = table.cells[r]?.[c + 1];
        if (!labelCell || !valueCell) continue;
        if (isSubLabelBeside(labelCell.rowSpan, valueCell.text, table.cells[r]?.[c + 1 + valueCell.colSpan]?.text)) continue;
        if (isLabelCell(labelCell.text)) {
          fields.push({
            label: labelCell.text.trim().replace(/[:：]\s*$/, ""),
            value: valueCell.text.trim(),
            row: r,
            col: c
          });
        }
      }
    }
  }
  if (fields.length === 0 && table.rows >= 2 && table.cols >= 2) {
    const headerRow = table.cells[0];
    const allLabels = headerRow?.every((cell) => {
      const t = cell?.text.trim() ?? "";
      return t.length > 0 && t.length <= 20;
    }) ?? false;
    if (allLabels) {
      for (let r = 1; r < table.rows; r++) {
        for (let c = 0; c < table.cols; c++) {
          const label = headerRow[c]?.text.trim() ?? "";
          const value = table.cells[r]?.[c]?.text.trim() ?? "";
          if (label && value) {
            fields.push({ label, value, row: r, col: c });
          }
        }
      }
    }
  }
  return fields;
}
function extractInlineFields(text) {
  const fields = [];
  for (const seg of scanInlineSegments(text)) {
    if (seg.value) {
      fields.push({ label: seg.label, value: seg.value, row: -1, col: -1 });
    }
  }
  return fields;
}
var LABEL_TYPE_RULES = [
  [/주민등록번호|외국인등록번호/, "idnum"],
  [/생년월일|일시|날짜|일자|기간|연월일|년월일|신청일|작성일|발급일|접수일/, "date"],
  [/전화|연락처|휴대폰|핸드폰|팩스/, "phone"],
  [/이메일|전자우편|email/i, "email"],
  [/금액|단가|수량|합계|소계|예산|비용|인원|급여|연봉/, "amount"]
];
function inferFieldType(label, value) {
  if (/[□☑✓✔]/.test(value) || /[□☑✓✔]/.test(label)) return "checkbox";
  const v = value.trim();
  if (v) {
    if (/^\d{6}[-\s]?[1-4]\d{6}$/.test(v)) return "idnum";
    if (/^\d{4}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}\s*일?\s*\.?$/.test(v)) return "date";
    if (/^0\d{1,2}[-.)\s]?\d{3,4}[-.\s]?\d{4}$/.test(v)) return "phone";
    if (/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(v)) return "email";
    if (/^[\d,.\s]+(?:원|명|건|개|회|부|매|%)$/.test(v) && /\d/.test(v)) return "amount";
    if (/^\d{1,3}(?:,\d{3})+$/.test(v)) return "amount";
  }
  const norm = label.replace(/\s/g, "");
  for (const [re, type] of LABEL_TYPE_RULES) {
    if (re.test(norm)) return type;
  }
  return "text";
}
function isRequiredLabel(label) {
  return /[*※★]|\(\s*필수\s*\)|（\s*필수\s*）/.test(label);
}
function isEmptyValue(value) {
  const v = value.trim();
  if (!v) return true;
  return /^[\s_()（）\-—–~.·,]*$/.test(v);
}
function extractFormSchema(blocks) {
  const { fields, confidence } = extractFormFields(blocks);
  const schemaFields = fields.map((f) => ({
    ...f,
    type: inferFieldType(f.label, f.value),
    required: isRequiredLabel(f.label) || void 0,
    empty: isEmptyValue(f.value)
  }));
  const seen = new Set(schemaFields.map((f) => normalizeLabel(f.label)));
  for (const block of blocks) {
    if (block.type !== "paragraph" || !block.text) continue;
    for (const seg of scanInlineSegments(block.text)) {
      if (seg.value) continue;
      const key = normalizeLabel(seg.label);
      if (seen.has(key)) continue;
      seen.add(key);
      schemaFields.push({
        label: seg.label,
        value: "",
        row: -1,
        col: -1,
        type: inferFieldType(seg.label, ""),
        required: isRequiredLabel(seg.label) || void 0,
        empty: true
      });
    }
  }
  return { confidence, fields: schemaFields };
}

// src/form/match.ts
function parseYMD(v) {
  let y, m, day;
  const parts = v.split(/[^0-9]+/).filter(Boolean);
  if (parts.length === 3) {
    const [yp, mp, dp] = parts;
    const yn = +yp;
    y = yp.length >= 3 ? yp : String(yn <= 29 ? 2e3 + yn : 1900 + yn);
    m = mp.padStart(2, "0");
    day = dp.padStart(2, "0");
  } else {
    const d = v.replace(/\D/g, "");
    if (d.length >= 8) {
      y = d.slice(0, 4);
      m = d.slice(4, 6);
      day = d.slice(6, 8);
    } else if (d.length === 6) {
      const yy = +d.slice(0, 2);
      y = String(yy <= 29 ? 2e3 + yy : 1900 + yy);
      m = d.slice(2, 4);
      day = d.slice(4, 6);
    } else return null;
  }
  if (+m < 1 || +m > 12 || +day < 1 || +day > 31) return null;
  return { y, yy: y.slice(2), m, d: day };
}
function fmtDate(v, style) {
  const p = parseYMD(v);
  if (!p) return v;
  return (style || "yyyy-mm-dd").replace(/yyyy/gi, p.y).replace(/yy/gi, p.yy).replace(/mm/gi, p.m).replace(/dd/gi, p.d).replace(/(?<![a-z])m(?![a-z])/gi, String(+p.m)).replace(/(?<![a-z])d(?![a-z])/gi, String(+p.d));
}
function maskDigits(v, pattern) {
  const ds = v.replace(/\D/g, "");
  const need = (pattern.match(/#/g) ?? []).length;
  if (need === 0 || ds.length !== need) return v;
  let i = 0;
  return pattern.replace(/#/g, () => ds[i++]);
}
function fmtPhone(v, style) {
  const d = v.replace(/\D/g, "");
  if (d.length < 9) return v;
  const areaLen = d.startsWith("02") ? 2 : 3;
  const a = d.slice(0, areaLen), b = d.slice(areaLen, -4), c = d.slice(-4);
  switch (style) {
    case "digits":
      return d;
    case "dot":
      return `${a}.${b}.${c}`;
    case "space":
      return `${a} ${b} ${c}`;
    case "intl":
      return `+82-${d.slice(1, areaLen)}-${b}-${c}`;
    case "intl-paren":
      return `82)${d.slice(1, areaLen)}-${b}-${c}`;
    default:
      return `${a}-${b}-${c}`;
  }
}
function fmtRRN(v, style) {
  const d = v.replace(/\D/g, "");
  if (d.length !== 13) return v;
  switch (style) {
    case "digits":
      return d;
    case "front":
      return d.slice(0, 6);
    case "masked":
      return `${d.slice(0, 6)}-${d[6]}******`;
    default:
      return `${d.slice(0, 6)}-${d.slice(6)}`;
  }
}
function formatFillValue(value, format) {
  if (!format) return value;
  const ci = format.indexOf(":");
  const kind = ci >= 0 ? format.slice(0, ci) : format;
  const style = ci >= 0 ? format.slice(ci + 1) : "";
  if (kind === "date") return fmtDate(value, style);
  if (kind === "phone") return fmtPhone(value, style);
  if (kind === "rrn") return fmtRRN(value, style);
  if (kind === "mask") return maskDigits(value, style);
  if (kind === "digits") {
    const only = value.replace(/\D/g, "");
    return only || value;
  }
  if (kind === "upper") return value.toUpperCase();
  if (kind === "lower") return value.toLowerCase();
  if (kind === "nospace") return value.replace(/\s+/g, "");
  if (format.includes("#")) return maskDigits(value, format);
  if (/(yyyy|yy|mm|dd)/.test(format)) return fmtDate(value, format);
  return value;
}
var ValueCursor = class {
  constructor(values) {
    this.values = values;
  }
  values;
  nextIdx = /* @__PURE__ */ new Map();
  keys() {
    return this.values.keys();
  }
  has(key) {
    return this.values.has(key);
  }
  isArray(key) {
    return Array.isArray(this.values.get(key));
  }
  /** 남은 값이 있으면 true (스칼라는 항상 true) */
  available(key) {
    const v = this.values.get(key);
    if (v === void 0) return false;
    return typeof v === "string" || (this.nextIdx.get(key) ?? 0) < v.length;
  }
  /** 현재 값 미리보기 (소진 없음) */
  peek(key) {
    const v = this.values.get(key);
    if (v === void 0) return void 0;
    if (typeof v === "string") return v;
    const i = this.nextIdx.get(key) ?? 0;
    return i < v.length ? v[i] : void 0;
  }
  /** 값 소비 — 배열이면 커서 전진, 소진 시 undefined */
  consume(key) {
    const v = this.values.get(key);
    if (v === void 0) return void 0;
    if (typeof v === "string") return v;
    const i = this.nextIdx.get(key) ?? 0;
    if (i >= v.length) return void 0;
    this.nextIdx.set(key, i + 1);
    return v[i];
  }
  /** 스칼라 키를 처음 쓴 칸의 원래 글: 두 번째 이후 등장은 빈 칸·같은 견본 글에만 쓴다 */
  firstTarget = /* @__PURE__ */ new Map();
  /** 스칼라 키의 두 번째 이후 등장: 빈 칸이거나 첫 등장과 같은 견본 글일 때만 쓴다 (끝의 수신자 명단·서명란 같은 남의 글 보호) */
  laterOk(key, current) {
    return this.isArray(key) || !this.firstTarget.has(key) || isBlankValue(current) || current.trim() === this.firstTarget.get(key);
  }
  markFirst(key, current) {
    if (!this.isArray(key) && !this.firstTarget.has(key)) this.firstTarget.set(key, current.trim());
  }
};
var ANNOTATION_BLANK_RE = /[(（][^)）]*[:：]\s*[)）]/;
function isForeignLabel(text, values) {
  if (isDatePlaceholder(text)) return false;
  if (isKeywordLabel(text)) return true;
  const t = text.trim();
  if (/^[①-⑳]/.test(t) && t.length <= 20) return true;
  if (ANNOTATION_BLANK_RE.test(t)) return false;
  const n = normalizeLabel(t);
  return !!n && values.has(n);
}
function normalizeLabel(label) {
  return label.trim().replace(/<\/?su[bp]>/g, "").replace(/[:：\s()（）·]/g, "");
}
function findMatchingKey(cellLabel, values) {
  if (values.has(cellLabel)) return cellLabel;
  let bestKey;
  let bestLen = 0;
  for (const key of values.keys()) {
    if (cellLabel.startsWith(key)) {
      if (key.length >= cellLabel.length * 0.6 && key.length > bestLen) {
        bestLen = key.length;
        bestKey = key;
      }
    } else if (key.startsWith(cellLabel)) {
      if (cellLabel.length >= key.length * 0.75 && cellLabel.length > bestLen) {
        bestLen = cellLabel.length;
        bestKey = key;
      }
    }
  }
  return bestKey;
}
function isKeywordLabel(text) {
  const trimmed = text.trim().replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰*※]+$/g, "").trim();
  if (!trimmed || trimmed.length > 15) return false;
  for (const kw of LABEL_KEYWORDS) {
    if (trimmed.includes(kw)) return true;
  }
  return false;
}
function fillInCellPatterns(cellText, values, matchedLabels, blockedLabels, annotationSkip) {
  let text = cellText;
  const matches = [];
  text = text.replace(
    /([가-힣A-Za-z]+)\(\s{1,}\)([가-힣A-Za-z]*)/g,
    (match, prefix, suffix) => {
      const label = prefix + suffix;
      const normalizedLabel = normalizeLabel(label);
      if (blockedLabels?.has(normalizedLabel)) return match;
      const matchKey = values.available(normalizedLabel) ? normalizedLabel : values.available(normalizeLabel(prefix)) ? normalizeLabel(prefix) : void 0;
      if (matchKey === void 0) return match;
      const newValue = values.consume(matchKey);
      matchedLabels.add(matchKey);
      matches.push({ key: matchKey, label, value: newValue });
      return `${prefix}(${newValue})${suffix}`;
    }
  );
  text = text.replace(
    /□([가-힣A-Za-z]+)/g,
    (match, keyword) => {
      const normalizedKw = normalizeLabel(keyword);
      const matchKey = values.available(normalizedKw) ? normalizedKw : void 0;
      if (matchKey === void 0) return match;
      const val = values.peek(matchKey);
      const isTruthy = ["\u2611", "\u2713", "\u2714", "v", "V", "true", "1", "yes", "o", "O"].includes(val.trim());
      if (!isTruthy) return match;
      values.consume(matchKey);
      matchedLabels.add(matchKey);
      matches.push({ key: matchKey, label: `\u25A1${keyword}`, value: "\u2611" });
      return `\u2611${keyword}`;
    }
  );
  text = text.replace(
    /\(([가-힣A-Za-z]+)[:：]\s{1,}\)/g,
    (match, keyword) => {
      const normalizedKw = normalizeLabel(keyword);
      const matchKey = values.available(normalizedKw) ? normalizedKw : void 0;
      if (matchKey === void 0 || annotationSkip?.has(matchKey)) return match;
      const newValue = values.consume(matchKey);
      matchedLabels.add(matchKey);
      matches.push({ key: matchKey, label: keyword, value: newValue });
      return `(${keyword}\uFF1A${newValue})`;
    }
  );
  return matches.length > 0 ? { text, matches } : null;
}
var INLINE_LABEL_RE = /((?:[가-힣A-Za-z]{1,10} )?)([가-힣A-Za-z]{2,10})\s*[:：]/g;
var SEAL_TAIL_RE = /[(（]\s*(?:인|서\s*명|날\s*인|서명\s*또는\s*인|인\s*또는\s*서명|서명\s*또는\s*날인)\s*[)）]\s*$/;
var SPACED_INLINE_LABEL_RE = /(?<![가-힣A-Za-z]\s?)([가-힣]( {1,3})[가-힣](?:\2[가-힣]){0,6})\s*[:：]/g;
function scanInlineSegments(text) {
  const labels = [];
  INLINE_LABEL_RE.lastIndex = 0;
  let m;
  while ((m = INLINE_LABEL_RE.exec(text)) !== null) {
    if (text[INLINE_LABEL_RE.lastIndex] === "/") continue;
    labels.push({
      label: m[2],
      ext: m[1] ? m[1] + m[2] : void 0,
      extStart: m[1] ? m.index : void 0,
      start: m.index + m[1].length,
      end: INLINE_LABEL_RE.lastIndex
    });
  }
  SPACED_INLINE_LABEL_RE.lastIndex = 0;
  while ((m = SPACED_INLINE_LABEL_RE.exec(text)) !== null) {
    const start = m.index, end = SPACED_INLINE_LABEL_RE.lastIndex;
    if (labels.some((l) => l.start < end && start < l.end)) continue;
    labels.push({ label: m[1], start, end });
  }
  labels.sort((a, b) => a.start - b.start);
  const segments = [];
  for (let i = 0; i < labels.length; i++) {
    const cur = labels[i];
    let vs = cur.end;
    while (vs < text.length && (text[vs] === " " || text[vs] === "	")) vs++;
    let ve = i + 1 < labels.length ? labels[i + 1].start : text.length;
    if (ve < vs) ve = vs;
    const sep = text.slice(vs, ve).search(/[\n,;]/);
    if (sep !== -1) ve = vs + sep;
    if (ve - vs > 100) ve = vs + 100;
    const seal = text.slice(vs, ve).search(SEAL_TAIL_RE);
    if (seal !== -1) ve = vs + seal;
    const sealAt = ve;
    while (ve > vs && /\s/.test(text[ve - 1])) ve--;
    if (seal !== -1 && ve > vs && sealAt - ve >= 3) {
      const gaps = [...text.slice(cur.end, ve).matchAll(/[ \t]{3,}/g)];
      const gap = gaps[gaps.length - 1];
      if (gap) {
        ve = cur.end + gap.index;
        while (ve > cur.end && /\s/.test(text[ve - 1])) ve--;
        vs = cur.end;
        while (vs < ve && /\s/.test(text[vs])) vs++;
        if (vs >= ve) vs = ve = cur.end + (text[cur.end] === " " || text[cur.end] === "	" ? 1 : 0);
      }
    }
    segments.push({
      label: cur.label,
      labelStart: cur.start,
      valueStart: vs,
      valueEnd: ve,
      value: text.slice(vs, ve),
      ...cur.ext !== void 0 ? { extLabel: cur.ext, extStart: cur.extStart } : {}
    });
  }
  return segments;
}
function matchInlineSegment(seg, values, blockedLabels) {
  const nlabel = normalizeLabel(seg.label);
  if (seg.extLabel !== void 0) {
    const nExt = normalizeLabel(seg.extLabel);
    if (nExt !== nlabel && !blockedLabels?.has(nExt) && values.has(nExt)) {
      return { key: nExt, label: seg.extLabel, viaExt: true };
    }
  }
  if (blockedLabels?.has(nlabel)) return void 0;
  const key = findMatchingKey(nlabel, values);
  return key !== void 0 ? { key, label: seg.label, viaExt: false } : void 0;
}
function clampSegmentEnd(text, seg, next, nextViaExt) {
  let ve = seg.valueEnd;
  if (nextViaExt && next?.extStart !== void 0 && next.extStart < ve) ve = next.extStart;
  while (ve > seg.valueStart && /\s/.test(text[ve - 1])) ve--;
  return ve;
}
function padInsertion(text, pos, value) {
  const lead = pos > 0 && !/\s/.test(text[pos - 1]) ? " " : "";
  const trail = pos < text.length && !/\s/.test(text[pos]) ? " " : "";
  return lead + value + trail;
}
function normalizeValues(values, warnings) {
  const map = /* @__PURE__ */ new Map();
  for (const [label, raw] of Object.entries(values)) {
    const { value, format } = typeof raw === "object" && !Array.isArray(raw) ? raw : { value: raw, format: void 0 };
    const key = normalizeLabel(label);
    if (map.has(key)) {
      warnings?.push(`\uC785\uB825 \uB77C\uBCA8 "${label}"\uC774 \uC815\uADDC\uD654 \uD0A4 "${key}"\uC5D0\uC11C \uB2E4\uB978 \uB77C\uBCA8\uACFC \uCDA9\uB3CC \u2014 \uB4A4 \uAC12\uC73C\uB85C \uB36E\uC5B4\uC500`);
    }
    map.set(key, Array.isArray(value) ? value.map((v) => formatFillValue(v, format)) : formatFillValue(value, format));
  }
  return map;
}
async function fillWithUniqueGuard(values, run) {
  const first = await run(values);
  const counts = /* @__PURE__ */ new Map();
  for (const f of first.filled) {
    if (f.key && f.source !== "clickhere") {
      counts.set(f.key, (counts.get(f.key) ?? 0) + 1);
    }
  }
  const isArrayValue = (normKey) => {
    for (const [label, raw] of Object.entries(values)) {
      if (normalizeLabel(label) !== normKey) continue;
      return Array.isArray(typeof raw === "object" && !Array.isArray(raw) ? raw.value : raw);
    }
    return false;
  };
  const dup = new Set([...counts].filter(([k, n]) => n >= 2 && !isArrayValue(k)).map(([k]) => k));
  if (dup.size === 0) return { ...first, rejected: [] };
  const blockedLabels = /* @__PURE__ */ new Set();
  for (const f of first.filled) {
    if (f.key && dup.has(f.key)) blockedLabels.add(normalizeLabel(f.label));
  }
  const filtered = Object.fromEntries(Object.entries(values).filter(([label]) => !dup.has(normalizeLabel(label))));
  const second = await run(filtered, blockedLabels);
  const rejected = Object.keys(values).filter((label) => dup.has(normalizeLabel(label)));
  return { ...second, rejected };
}
function resolveUnmatched(normalizedValues, matchedLabels, originalValues) {
  return [...normalizedValues.keys()].filter((k) => !matchedLabels.has(k)).map((k) => {
    for (const orig of Object.keys(originalValues)) {
      if (normalizeLabel(orig) === k) return orig;
    }
    return k;
  });
}
function fillPlan(values, filled, unmatched, rejected) {
  const inputKey = new Map(Object.keys(values).map((k) => [normalizeLabel(k), k]));
  const seen = /* @__PURE__ */ new Map();
  const targets = filled.map((f, i) => {
    const key = f.key !== void 0 && inputKey.get(f.key) || f.key || f.label;
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    const t = f.target;
    const later = t && filled.slice(i + 1).find((g) => g.target?.table === t.table && g.target.row === t.row && g.target.col === t.col);
    const overwrittenBy = later ? later.key !== void 0 && inputKey.get(later.key) || later.key || later.label : void 0;
    return { key, index, label: f.label, value: f.value, target: t ?? null, ...overwrittenBy ? { overwrittenBy } : {} };
  });
  return { targets, unmatched, ...rejected.length > 0 ? { rejected } : {} };
}

// src/roundtrip/source-map.ts
function escapeXmlText(text) {
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function decodeXmlEntities(text) {
  return text.replace(/&(lt|gt|amp|quot|apos|#x?[0-9a-fA-F]+);/g, (m, ent) => {
    switch (ent) {
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "amp":
        return "&";
      case "quot":
        return '"';
      case "apos":
        return "'";
    }
    try {
      const code = ent[1] === "x" || ent[1] === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      if (!isNaN(code) && code >= 0 && code <= 1114111) return String.fromCodePoint(code);
    } catch {
    }
    return m;
  });
}
function tContentToText(raw) {
  return decodeXmlEntities(
    raw.replace(/<\/?(?:[A-Za-z0-9_]+:)?(?:tab|fwSpace|hwSpace|nbSpace|br|lineBreak)(?:\s[^>]*)?\/?>/g, " ").replace(/<[^>]*>/g, "")
  );
}
var TAG_RE = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!(?:"[^"]*"|'[^']*'|[^>"'])*>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
var T_BARRIER = /* @__PURE__ */ new Set([
  "tbl",
  "ctrl",
  "caption",
  "pic",
  "shape",
  "drawingObject",
  "drawText",
  "shapeComment",
  "memogroup",
  "memo",
  "hiddenComment",
  "equation",
  "parameters",
  "subList",
  "p"
]);
var PARA_CONTAINER = /* @__PURE__ */ new Set([
  "tc",
  "ctrl",
  "caption",
  "drawText",
  "pic",
  "shape",
  "drawingObject",
  "memogroup",
  "memo",
  "hiddenComment",
  "footNote",
  "endNote",
  "fn",
  "en"
  // 각주/미주 — 파서는 호스트 블록 footnoteText로만 흡수
]);
var TABLE_BARRIER = /* @__PURE__ */ new Set([
  "tbl",
  "ctrl",
  "caption",
  "memogroup",
  "memo",
  "hiddenComment"
]);
function localOf(qname) {
  const i = qname.indexOf(":");
  return i >= 0 ? qname.slice(i + 1) : qname;
}
function prefixOf(qname) {
  const i = qname.indexOf(":");
  return i >= 0 ? qname.slice(0, i) : "";
}
function scanSectionXml(xml, sectionIndex) {
  const stack = [];
  const bodyParagraphs = [];
  const tables = [];
  const headerTexts = [];
  const footerTexts = [];
  const excludedParagraphs = [];
  const orphanTables = [];
  const paraStack = [];
  const tableStack = [];
  const rowStack = [];
  const trStartStack = [];
  const cellStack = [];
  let pendingT = null;
  const ctrlSubStack = [];
  const classifyPara = () => {
    let sawDrawText = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      const l = stack[i].local;
      if (l === "tc") return { kind: "cell", inTextbox: sawDrawText };
      if (l === "drawText") {
        sawDrawText = true;
        continue;
      }
      if (PARA_CONTAINER.has(l)) return { kind: "excluded", inTextbox: sawDrawText };
    }
    return sawDrawText ? { kind: "draw", inTextbox: true } : { kind: "body", inTextbox: false };
  };
  const owningPara = () => {
    if (paraStack.length === 0) return null;
    for (let i = stack.length - 1; i >= 0; i--) {
      const l = stack[i].local;
      if (l === "p") return paraStack[paraStack.length - 1];
      if (T_BARRIER.has(l)) return null;
    }
    return null;
  };
  const isTableTopLevel = () => {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (TABLE_BARRIER.has(stack[i].local)) return false;
    }
    return true;
  };
  const currentCtrlSub = () => ctrlSubStack.length > 0 ? ctrlSubStack[ctrlSubStack.length - 1] : null;
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(xml)) !== null) {
    const [full, closeName, openName, , selfClose] = m;
    if (closeName === void 0 && openName === void 0) continue;
    if (closeName !== void 0) {
      const local2 = localOf(closeName);
      if (local2 === "t" && pendingT) {
        const { para, contentStart: contentStart2 } = pendingT;
        para.tRanges.push({ contentStart: contentStart2, contentEnd: m.index });
        para.text += tContentToText(xml.slice(contentStart2, m.index));
        pendingT = null;
      }
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].local === local2) {
          stack.length = i;
          break;
        }
      }
      if (local2 === "p") {
        const para = paraStack.pop();
        if (para && para.kind === "excluded") {
          const sub = currentCtrlSub();
          if (sub && para.text.trim()) sub.texts.push(para.text);
        }
      } else if (local2 === "tc") {
        const cell = cellStack.pop();
        const row = rowStack[rowStack.length - 1];
        if (cell && row) row.push(cell);
      } else if (local2 === "tr") {
        const row = rowStack[rowStack.length - 1];
        const table = tableStack[tableStack.length - 1];
        if (row && table && row.length > 0) {
          table.rows.push(row);
          const trStart = trStartStack[trStartStack.length - 1];
          if (trStart >= 0) table.rowRanges.push({ start: trStart, end: m.index + full.length });
        }
        if (rowStack.length > 0) rowStack[rowStack.length - 1] = [];
        if (trStartStack.length > 0) trStartStack[trStartStack.length - 1] = -1;
      } else if (local2 === "tbl") {
        const table = tableStack.pop();
        rowStack.pop();
        trStartStack.pop();
        if (table) {
          finalizeTable(table);
          if (table.topLevel) markKordocChannel(table);
          if (!table.topLevel) {
            const cell = cellStack[cellStack.length - 1];
            if (cell) cell.tables.push(table);
            else orphanTables.push(table);
          }
        }
      } else if (local2 === "header" || local2 === "footer") {
        const sub = ctrlSubStack[ctrlSubStack.length - 1];
        if (sub) {
          ctrlSubStack.pop();
          const joined = sub.texts.join("\n").trim();
          if (joined) (sub.kind === "header" ? headerTexts : footerTexts).push(joined);
        }
      }
      continue;
    }
    const qname = openName;
    const local = localOf(qname);
    const attrsRaw = m[3] || "";
    const isSelfClose = selfClose === "/";
    const contentStart = m.index + full.length;
    if (isSelfClose) {
      if (local === "t") {
        const para = owningPara();
        if (para) para.tRanges.push({ contentStart: m.index, contentEnd: m.index + full.length, selfClosing: true, prefix: prefixOf(qname) });
      } else if (local === "tab" || local === "fwSpace" || local === "hwSpace" || local === "nbSpace" || local === "br" || local === "lineBreak") {
        if (!pendingT) {
          const para = owningPara();
          if (para) para.text += " ";
        }
      } else if (local === "run" || local === "r") {
        const para = owningPara();
        if (para && !para.selfCloseRun) para.selfCloseRun = { start: m.index, end: m.index + full.length };
      } else if (local === "cellAddr") {
        const cell = cellStack[cellStack.length - 1];
        if (cell && insideCurrentTable(stack, tableStack)) {
          const ca = parseInt(getAttr(attrsRaw, "colAddr") || "", 10);
          const ra = parseInt(getAttr(attrsRaw, "rowAddr") || "", 10);
          if (!isNaN(ca)) cell.colAddr = ca;
          if (!isNaN(ra)) cell.rowAddr = ra;
          cell.addrTagRange = { start: m.index, end: m.index + full.length };
        }
      } else if (local === "cellSpan") {
        const cell = cellStack[cellStack.length - 1];
        if (cell && insideCurrentTable(stack, tableStack)) {
          const cs = parseInt(getAttr(attrsRaw, "colSpan") || "1", 10);
          const rs = parseInt(getAttr(attrsRaw, "rowSpan") || "1", 10);
          cell.colSpan = isNaN(cs) || cs < 1 ? 1 : cs;
          cell.rowSpan = isNaN(rs) || rs < 1 ? 1 : rs;
        }
      }
      continue;
    }
    if (local === "t") {
      const para = owningPara();
      if (para) pendingT = { para, contentStart };
      stack.push({ local, qname, contentStart });
      continue;
    }
    stack.push({ local, qname, contentStart });
    if (local === "p") {
      const para = {
        sectionIndex,
        kind: "excluded",
        // 분류는 push 직후 스택 기준 (자기 자신 제외)
        start: m.index,
        tRanges: [],
        text: ""
      };
      stack.pop();
      const cls = classifyPara();
      para.kind = cls.kind;
      if (cls.inTextbox) para.inTextbox = true;
      stack.push({ local, qname, contentStart });
      paraStack.push(para);
      if (para.kind === "body" || para.kind === "draw") bodyParagraphs.push(para);
      else if (para.kind === "cell") {
        const cell = cellStack[cellStack.length - 1];
        if (cell) cell.paragraphs.push(para);
      } else if (para.kind === "excluded") {
        excludedParagraphs.push(para);
      }
    } else if (local === "run" || local === "r") {
      const para = owningPara();
      if (para && para.runPrefix === void 0) para.runPrefix = prefixOf(qname);
    } else if (local === "tbl") {
      const table = {
        sectionIndex,
        start: m.index,
        topLevel: false,
        rows: [],
        rowRanges: [],
        cellByAnchor: /* @__PURE__ */ new Map()
      };
      stack.pop();
      table.topLevel = isTableTopLevel();
      stack.push({ local, qname, contentStart });
      tableStack.push(table);
      rowStack.push([]);
      trStartStack.push(-1);
      if (table.topLevel) tables.push(table);
    } else if (local === "tr") {
      if (rowStack.length > 0) rowStack[rowStack.length - 1] = [];
      if (trStartStack.length > 0) trStartStack[trStartStack.length - 1] = m.index;
    } else if (local === "tc") {
      const name = getAttr(attrsRaw, "name");
      cellStack.push({ colSpan: 1, rowSpan: 1, paragraphs: [], tables: [], ...name ? { name } : {} });
    } else if (local === "cellAddr" || local === "cellSpan") {
      const cell = cellStack[cellStack.length - 1];
      if (cell && insideCurrentTable(stack, tableStack)) {
        if (local === "cellAddr") {
          const ca = parseInt(getAttr(attrsRaw, "colAddr") || "", 10);
          const ra = parseInt(getAttr(attrsRaw, "rowAddr") || "", 10);
          if (!isNaN(ca)) cell.colAddr = ca;
          if (!isNaN(ra)) cell.rowAddr = ra;
          cell.addrTagRange = { start: m.index, end: contentStart };
        } else {
          const cs = parseInt(getAttr(attrsRaw, "colSpan") || "1", 10);
          const rs = parseInt(getAttr(attrsRaw, "rowSpan") || "1", 10);
          cell.colSpan = isNaN(cs) || cs < 1 ? 1 : cs;
          cell.rowSpan = isNaN(rs) || rs < 1 ? 1 : rs;
        }
      }
    } else if (local === "header" || local === "footer") {
      if (stack.some((f) => f.local === "ctrl")) {
        ctrlSubStack.push({ kind: local, texts: [] });
      }
    } else if (local === "tab" || local === "fwSpace" || local === "hwSpace" || local === "nbSpace" || local === "br" || local === "lineBreak") {
      const para = owningPara();
      if (para) para.text += " ";
    }
  }
  for (const para of bodyParagraphs) fillRunInsertPos(para, xml);
  for (const para of excludedParagraphs) fillRunInsertPos(para, xml);
  const fillTableInsertPos = (table, depth = 0) => {
    if (depth > 16) return;
    for (const row of table.rows) {
      for (const cell of row) {
        for (const para of cell.paragraphs) fillRunInsertPos(para, xml);
        for (const nested of cell.tables) fillTableInsertPos(nested, depth + 1);
      }
    }
  };
  for (const table of tables) fillTableInsertPos(table);
  for (const table of orphanTables) fillTableInsertPos(table);
  return { sectionIndex, xml, bodyParagraphs, tables, headerTexts, footerTexts, excludedParagraphs, orphanTables };
}
function getAttr(attrsRaw, name) {
  const re = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);
  const m = attrsRaw.match(re);
  return m ? m[1] ?? m[2] : void 0;
}
function insideCurrentTable(stack, tableStack) {
  if (tableStack.length === 0) return false;
  for (let i = stack.length - 1; i >= 0; i--) {
    const l = stack[i].local;
    if (l === "tc") return true;
    if (l === "tbl") return false;
  }
  return false;
}
function fillRunInsertPos(para, xml) {
  if (para.tRanges.length > 0) return;
  const pEnd = findElementEnd(xml, para.start);
  if (pEnd < 0) return;
  const slice = xml.slice(para.start, pEnd);
  const runOpen = slice.match(/<((?:[A-Za-z0-9_]+:)?run)(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*?)?(\/?)>/);
  if (!runOpen || runOpen.index === void 0) return;
  if (runOpen[2] === "/") return;
  const qname = runOpen[1];
  const closeIdx = slice.indexOf(`</${qname}>`, runOpen.index);
  if (closeIdx < 0) return;
  para.runInsertPos = para.start + closeIdx;
  para.runPrefix = prefixOf(qname);
}
function findElementEnd(xml, start) {
  const head = /<([\w.-]+(?::[\w.-]+)?)(?=[\s/>])/y;
  head.lastIndex = start;
  const open = head.exec(xml);
  if (!open) return -1;
  const qname = open[1].replace(/\./g, "\\.");
  const re = new RegExp(`<${qname}(?=[\\s/>])(?:"[^"]*"|'[^']*'|[^>"'/]|/(?!>))*(/?)>|</${qname}\\s*>`, "g");
  re.lastIndex = start;
  let depth = 0;
  let mm;
  while ((mm = re.exec(xml)) !== null) {
    if (mm[0].startsWith("</")) {
      depth--;
      if (depth === 0) return mm.index + mm[0].length;
    } else if (mm[1] !== "/") {
      depth++;
    }
  }
  return -1;
}
function finalizeTable(table) {
  const hasAddr = table.rows.some((row) => row.some((c) => c.colAddr !== void 0 && c.rowAddr !== void 0));
  if (hasAddr) {
    for (const row of table.rows) {
      for (const cell of row) {
        if (cell.rowAddr !== void 0 && cell.colAddr !== void 0) {
          table.cellByAnchor.set(`${cell.rowAddr},${cell.colAddr}`, cell);
        }
      }
    }
    return;
  }
  const numRows = table.rows.length;
  const occupied = Array.from({ length: numRows }, () => []);
  for (let rowIdx = 0; rowIdx < numRows; rowIdx++) {
    let colIdx = 0;
    for (const cell of table.rows[rowIdx]) {
      while (occupied[rowIdx][colIdx]) colIdx++;
      cell.rowAddr = rowIdx;
      cell.colAddr = colIdx;
      table.cellByAnchor.set(`${rowIdx},${colIdx}`, cell);
      for (let r = rowIdx; r < Math.min(rowIdx + cell.rowSpan, numRows); r++) {
        for (let c = colIdx; c < colIdx + cell.colSpan; c++) {
          occupied[r][c] = true;
        }
      }
      colIdx += cell.colSpan;
    }
  }
}
function markKordocChannel(table) {
  let cell;
  for (const row of table.rows) {
    cell = row.find((c) => c.name?.startsWith("__kordoc_"));
    if (cell) break;
  }
  const m = cell?.name?.match(/^__kordoc_(?:(h[1-6])|(toc|skip)|(summary))$/);
  if (!cell || !m) return;
  table.channel = m[1] ? "heading" : m[3] ? "quote" : "skip";
  if (table.channel !== "skip") table.channelCell = cell;
}
function buildParagraphSplices(para, newText, xml) {
  if (newText && xml) {
    const orig = paraTText(para, xml);
    if (orig && orig.trim() !== "" && !isDatePlaceholder(orig.trim())) {
      const lead = orig.match(/^\s*/)[0];
      const trail = orig.match(/\s*$/)[0];
      if ((lead || trail) && newText.trim() !== "") {
        newText = lead + newText.replace(/^\s+|\s+$/g, "") + trail;
      }
    }
  }
  const escaped = escapeXmlText(newText);
  if (para.tRanges.length > 0) {
    const splices = [];
    const first = para.tRanges[0];
    if (first.selfClosing) {
      const prefix = first.prefix ? first.prefix + ":" : "";
      splices.push({ start: first.contentStart, end: first.contentEnd, replacement: `<${prefix}t>${escaped}</${prefix}t>` });
    } else {
      splices.push({ start: first.contentStart, end: first.contentEnd, replacement: escaped });
    }
    for (let i = 1; i < para.tRanges.length; i++) {
      const r = para.tRanges[i];
      if (!r.selfClosing && r.contentStart < r.contentEnd) {
        splices.push({ start: r.contentStart, end: r.contentEnd, replacement: "" });
      }
    }
    return splices;
  }
  if (para.runInsertPos !== void 0) {
    if (!newText) return [];
    const prefix = para.runPrefix ? para.runPrefix + ":" : "";
    return [{ start: para.runInsertPos, end: para.runInsertPos, replacement: `<${prefix}t>${escaped}</${prefix}t>` }];
  }
  if (para.selfCloseRun && xml) {
    if (!newText) return [];
    const { start, end } = para.selfCloseRun;
    const tag = xml.slice(start, end);
    const qm = tag.match(/^<([^\s/>]+)/);
    if (!qm || !tag.endsWith("/>")) return null;
    const qname = qm[1];
    const colon = qname.indexOf(":");
    const prefix = colon >= 0 ? qname.slice(0, colon) + ":" : "";
    const opened = tag.slice(0, tag.length - 2).trimEnd() + ">";
    return [{ start, end, replacement: `${opened}<${prefix}t>${escaped}</${prefix}t></${qname}>` }];
  }
  return newText ? null : [];
}
function markerRunSplices(para, xml, newText) {
  const first = para.tRanges[0];
  if (!first || first.selfClosing || para.tRanges.length < 2) return null;
  const m = /^([^<&\s]{1,6})<(?:\w+:)?tab\b[^>]*\/>$/.exec(xml.slice(first.contentStart, first.contentEnd));
  if (!m || !newText.startsWith(m[1] + " ")) return null;
  return buildParagraphSplices({ ...para, tRanges: para.tRanges.slice(1) }, newText.slice(m[1].length + 1), xml);
}
function paraTText(para, xml) {
  let text = "";
  for (const t of para.tRanges) {
    if (t.selfClosing) continue;
    const raw = xml.slice(t.contentStart, t.contentEnd);
    if (/[<&]/.test(raw)) return null;
    text += raw;
  }
  return text;
}
function paraTextPureT(para, xml) {
  let len = 0;
  for (const t of para.tRanges) {
    if (t.selfClosing) continue;
    len += tContentToText(xml.slice(t.contentStart, t.contentEnd)).length;
  }
  return len === para.text.length;
}
function buildRangeSplices(para, xml, start, end, replacement) {
  if (start < 0 || end < start) return null;
  const segs = [];
  let offset = 0;
  for (const t of para.tRanges) {
    if (t.selfClosing) continue;
    const raw = xml.slice(t.contentStart, t.contentEnd);
    if (/[<&]/.test(raw)) return null;
    segs.push({ contentStart: t.contentStart, from: offset, to: offset + raw.length });
    offset += raw.length;
  }
  if (segs.length === 0 || end > offset) return null;
  const escaped = escapeXmlText(replacement);
  if (start === end) {
    for (const seg of segs) {
      if (start >= seg.from && start <= seg.to) {
        const at = seg.contentStart + (start - seg.from);
        return [{ start: at, end: at, replacement: escaped }];
      }
    }
    return null;
  }
  const splices = [];
  let placed = false;
  for (const seg of segs) {
    if (seg.to <= start || seg.from >= end) continue;
    const localStart = Math.max(seg.from, start) - seg.from;
    const localEnd = Math.min(seg.to, end) - seg.from;
    splices.push({
      start: seg.contentStart + localStart,
      end: seg.contentStart + localEnd,
      replacement: placed ? "" : escaped
    });
    placed = true;
  }
  return placed ? splices : null;
}
var T_CHAR_TAG_RE = /^<\/?(?:[A-Za-z0-9_]+:)?(?:tab|fwSpace|hwSpace|nbSpace|br|lineBreak)(?:\s[^>]*)?\/?>$/;
var PUA_RE = /[\uE000-\uF8FF]|[\u{F0000}-\u{10FFFF}]/u;
function hasPua(text) {
  return PUA_RE.test(text);
}
function paraTCharMap(para, xml) {
  const m = { text: "", seg: [], from: [], to: [] };
  const add = (c, k, a, b) => {
    m.text += c;
    m.seg.push(k);
    m.from.push(a);
    m.to.push(b);
  };
  para.tRanges.forEach((t, k) => {
    if (t.selfClosing) return;
    const raw = xml.slice(t.contentStart, t.contentEnd);
    const re = /<[^>]*>|&(?:lt|gt|amp|quot|apos|#x?[0-9a-fA-F]+);/g;
    let last = 0;
    for (let mm = re.exec(raw); mm; mm = re.exec(raw)) {
      for (let i = last; i < mm.index; i++) add(raw[i], k, t.contentStart + i, t.contentStart + i + 1);
      const a = t.contentStart + mm.index, b = a + mm[0].length;
      if (mm[0][0] !== "<") for (const c of decodeXmlEntities(mm[0]).split("")) add(c, k, a, b);
      else if (T_CHAR_TAG_RE.test(mm[0])) add(" ", k, a, b);
      last = mm.index + mm[0].length;
    }
    for (let i = last; i < raw.length; i++) add(raw[i], k, t.contentStart + i, t.contentStart + i + 1);
  });
  if (!PUA_RE.test(m.text)) return m;
  const p = puaShownMap(m.text, (i, j) => m.seg[i] === m.seg[j]);
  return { text: p.text, seg: p.from.map((i) => m.seg[i]), from: p.from.map((i) => m.from[i]), to: p.to.map((j) => m.to[j - 1]) };
}
function puaShownMap(text, pairable = () => true) {
  const d = { text: "", from: [], to: [] };
  const cps = [];
  for (let i = 0; i < text.length; ) {
    const n = text.codePointAt(i) > 65535 ? 2 : 1;
    cps.push({ s: text.slice(i, i + n), i });
    i += n;
  }
  for (let k = 0; k < cps.length; k++) {
    const a = cps[k];
    const b = k + 1 < cps.length && pairable(a.i, cps[k + 1].i) ? cps[k + 1] : void 0;
    const pair = b ? pairedNumber(a.s, b.s) : void 0;
    const last = pair !== void 0 ? cps[++k] : a;
    const out = (pair ?? mapPuaText(a.s)).replace(/[\u{F0000}-\u{FFFFD}]/gu, "");
    for (const c of out.split("")) {
      d.text += c;
      d.from.push(a.i);
      d.to.push(last.i + last.s.length);
    }
  }
  return d;
}
function buildMappedRangeSplices(map, start, end, replacement) {
  const n = map.text.length;
  if (n === 0 || start < 0 || end < start || end > n) return null;
  const inEntity = (i) => i > 0 && i < n && map.from[i] === map.from[i - 1];
  if (inEntity(start) || inEntity(end)) return null;
  const escaped = escapeXmlText(replacement);
  if (start === end) {
    const at = start === 0 ? map.from[0] : map.to[start - 1];
    return [{ start: at, end: at, replacement: escaped }];
  }
  const splices = [];
  for (let i = start; i < end; ) {
    let j = i;
    for (; j + 1 < end && map.seg[j + 1] === map.seg[i]; j++) {
      if (map.to[j] !== map.from[j + 1] && map.from[j] !== map.from[j + 1]) return null;
    }
    splices.push({ start: map.from[i], end: map.to[j], replacement: splices.length ? "" : escaped });
    i = j + 1;
  }
  return splices;
}
function allLinesegRemovalSplices(xml) {
  const segRe = /<(\w+:)?linesegarray\b[^>]*?(?:\/>|>[\s\S]*?<\/\1linesegarray>)/g;
  const splices = [];
  let m;
  while ((m = segRe.exec(xml)) !== null) {
    splices.push({ start: m.index, end: m.index + m[0].length, replacement: "" });
  }
  return splices;
}
function changedLinesegRemovalSplices(xml, edits) {
  if (edits.length === 0) return [];
  const points = edits.map((e) => e.start).sort((a, b) => a - b);
  const tagRe = /<(\/?)((?:[A-Za-z0-9_]+:)?(?:p|linesegarray))(?=[\s/>])(?:"[^"]*"|'[^']*'|[^>"'])*?(\/?)>/g;
  const stack = [];
  const out = [];
  let pi = 0;
  let m;
  while ((m = tagRe.exec(xml)) !== null) {
    while (pi < points.length && points[pi] <= m.index) {
      if (stack.length) stack[stack.length - 1].dirty = true;
      pi++;
    }
    const [full, close, qname, selfClose] = m;
    const isSeg = qname.endsWith("linesegarray");
    if (isSeg) {
      if (close) continue;
      let end = m.index + full.length;
      if (!selfClose) {
        const ci = xml.indexOf(`</${qname}>`, end);
        if (ci < 0) continue;
        end = ci + qname.length + 3;
        tagRe.lastIndex = end;
      }
      const top = stack[stack.length - 1];
      if (top && !top.seg) top.seg = { start: m.index, end };
      continue;
    }
    if (close) {
      const p = stack.pop();
      if (p?.dirty && p.seg) out.push({ start: p.seg.start, end: p.seg.end, replacement: "" });
    } else if (!selfClose) {
      stack.push({ dirty: false });
    }
  }
  const claimed = edits.filter((e) => e.end > e.start);
  return out.filter((ls) => !claimed.some((c) => ls.start >= c.start && ls.end <= c.end));
}
function applySplices(xml, splices) {
  const sorted = [...splices].sort((a, b) => a.start - b.start);
  const parts = [];
  let cursor = 0;
  for (const s of sorted) {
    if (s.start < cursor) throw new Error("\uC18C\uC2A4\uB9F5 splice \uBC94\uC704 \uACB9\uCE68 \u2014 \uB0B4\uBD80 \uC624\uB958");
    parts.push(xml.slice(cursor, s.start), s.replacement);
    cursor = s.end;
  }
  parts.push(xml.slice(cursor));
  return parts.join("");
}

export {
  formatFillValue,
  ValueCursor,
  ANNOTATION_BLANK_RE,
  isForeignLabel,
  normalizeLabel,
  findMatchingKey,
  fillInCellPatterns,
  scanInlineSegments,
  matchInlineSegment,
  clampSegmentEnd,
  padInsertion,
  normalizeValues,
  fillWithUniqueGuard,
  resolveUnmatched,
  fillPlan,
  isLabelCell,
  isDatePlaceholder,
  isSubLabelBeside,
  isColumnHeaderRow,
  extractFormFields,
  columnHeaderMap,
  inferFieldType,
  extractFormSchema,
  escapeXmlText,
  decodeXmlEntities,
  scanSectionXml,
  findElementEnd,
  buildParagraphSplices,
  markerRunSplices,
  paraTText,
  paraTextPureT,
  buildRangeSplices,
  hasPua,
  paraTCharMap,
  puaShownMap,
  buildMappedRangeSplices,
  allLinesegRemovalSplices,
  changedLinesegRemovalSplices,
  applySplices
};
