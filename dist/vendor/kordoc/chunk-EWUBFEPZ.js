import {
  visibleText
} from "./chunk-ZMLZVD3J.js";

// src/script-tags.ts
var LITERAL_TAG = /<(?=\/?(?:u|sup|sub)>)/g;
function escapeLiteralTags(text) {
  return text.includes("<") ? text.replace(LITERAL_TAG, "\\<") : text;
}
function wrapScript(text, kind) {
  if (!kind) return text;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  return m[2] ? `${m[1]}<${kind}>${m[2]}</${kind}>${m[3]}` : text;
}
function tidyScriptTags(text) {
  if (!text.includes("<su")) return text;
  return text.replace(/(?<!\\)<\/(sup|sub)><\1>/g, "").replace(/(?<!\\)<(sup|sub)>(\s+)/g, "$2<$1>").replace(/(\s+)<\/(sup|sub)>/g, "</$2>$1").replace(/(?<!\\)<(sup|sub)><\/\1>/g, "");
}
function plainScripts(md) {
  if (!md.includes("<su")) return md;
  return md.replace(/(?<!\\)<(sup|sub)>([^<\n]*)<\/\1>/g, (_, kind, body) => {
    const mark = kind === "sup" ? "^" : "_";
    return /^(?:[+\-−]?[\p{L}\p{N}]+|[*∗†‡§¶]+)$/u.test(body) ? mark + body : `${mark}(${body})`;
  });
}
var TAG_RE = /(?<!\\)<\/?su[bp]>/g;
function stripScriptTags(r) {
  const s = (t) => t.includes("<su") ? t.replace(TAG_RE, "") : t;
  const walk = (bs) => {
    for (const b of bs ?? []) {
      if (b.text) b.text = s(b.text);
      if (b.footnoteText) b.footnoteText = s(b.footnoteText);
      for (const sp of b.spans ?? []) sp.text = s(sp.text);
      walk(b.children);
      walk(b.footnoteBlocks);
      if (b.table) {
        if (b.table.caption) b.table.caption = s(b.table.caption);
        walk(b.table.captionBlocks);
        for (const row of b.table.cells) for (const c of row) {
          c.text = s(c.text);
          walk(c.blocks);
        }
      }
    }
  };
  walk(r.blocks);
  if (r.markdown) r.markdown = s(r.markdown);
  for (const p of r.pages ?? []) p.markdown = s(p.markdown);
  return r;
}

// src/table/layout-frames.ts
var CELL_EDGES = /* @__PURE__ */ new WeakMap();
var CELL_PAGES = /* @__PURE__ */ new WeakMap();
var CONTENT_CELLS = /* @__PURE__ */ new WeakSet();
var CELL_BASELINES = /* @__PURE__ */ new WeakMap();
var FRACTION_MAX_CHARS = 40;
function anchorsOf(t) {
  const out = [];
  const covered = /* @__PURE__ */ new Set();
  for (let r = 0; r < t.rows; r++) for (let c = 0; c < t.cols; c++) {
    if (covered.has(r * t.cols + c)) continue;
    const cell = t.cells[r]?.[c];
    if (!cell) continue;
    const rs = Math.max(1, Math.min(cell.rowSpan, t.rows - r)), cs = Math.max(1, Math.min(cell.colSpan, t.cols - c));
    for (let dr = 0; dr < rs; dr++) for (let dc = 0; dc < cs; dc++) covered.add((r + dr) * t.cols + c + dc);
    out.push({ r, c, rs, cs, cell });
  }
  return out;
}
function ruleGrids(t, anchors) {
  const H = Array.from({ length: t.rows + 1 }, () => new Array(t.cols).fill(false));
  const V = Array.from({ length: t.rows }, () => new Array(t.cols + 1).fill(false));
  for (const a of anchors) {
    const e = CELL_EDGES.get(a.cell) ?? { t: true, b: true, l: true, r: true };
    for (let c = a.c; c < a.c + a.cs; c++) {
      if (e.t) H[a.r][c] = true;
      if (e.b) H[a.r + a.rs][c] = true;
    }
    for (let r = a.r; r < a.r + a.rs; r++) {
      if (e.l) V[r][a.c] = true;
      if (e.r) V[r][a.c + a.cs] = true;
    }
  }
  return { H, V };
}
function toTex(s) {
  return s.replace(/\\\$/g, "$").replace(/\\</g, "").replace(/<\/?u>/g, "").replace(/([\\{}%#&_$])/g, "\\$1").replace(/<sup>(.*?)<\/sup>/g, "^{$1}").replace(/<sub>(.*?)<\/sub>/g, "_{$1}").replace(/\u0001/g, "<").replace(/[가-힣ㄱ-ㅎㅏ-ㅣ][가-힣ㄱ-ㅎㅏ-ㅣ\s·ㆍ]*/g, (m) => `\\text{${m.trim()}}`).trim();
}
function fractionPart(cell) {
  const t = cell.text.trim();
  return !!t && !t.includes("\n") && !cell.blocks?.length && t.replace(/<\/?(?:u|sup|sub)>/g, "").length <= FRACTION_MAX_CHARS && !/(?<!\\)\$/.test(t);
}
function mergeFractions(t, anchors, H, V) {
  const at = /* @__PURE__ */ new Map();
  for (const a of anchors) at.set(a.r * t.cols + a.c, a);
  let merged = false;
  for (const u of anchors) {
    const d = at.get((u.r + u.rs) * t.cols + u.c);
    if (!d || d.cs !== u.cs || u.rs !== 1 || d.rs !== 1 || !fractionPart(u.cell) || !fractionPart(d.cell)) continue;
    const besideText = anchors.some((a) => a !== u && a !== d && a.r <= d.r && a.r + a.rs > u.r && a.cell.text.trim());
    if (!besideText && anchors.filter((a) => a.cell.text.trim()).length !== 2) continue;
    const bar = d.r, c1 = u.c, c2 = u.c + u.cs;
    let ok = true;
    for (let c = c1; c < c2 && ok; c++) if (!H[bar][c]) ok = false;
    if (!ok || c1 > 0 && H[bar][c1 - 1] || c2 < t.cols && H[bar][c2]) continue;
    for (let c = c1; c < c2 && ok; c++) if (H[u.r][c] || H[d.r + d.rs][c]) ok = false;
    for (let r = u.r; r < d.r + d.rs && ok; r++) if (V[r][c1] || V[r][c2]) ok = false;
    if (!ok) continue;
    u.cell.text = `$\\frac{${toTex(u.cell.text)}}{${toTex(d.cell.text)}}$`;
    u.cell.rowSpan = u.rs + d.rs;
    t.cells[d.r][d.c] = { text: "", colSpan: 1, rowSpan: 1 };
    at.delete(d.r * t.cols + d.c);
    merged = true;
  }
  return merged;
}
function ruledRows(t, anchors, H, V) {
  const inRow = new Array(t.rows).fill(0);
  for (const a of anchors) for (let r = a.r; r < a.r + a.rs; r++) inRow[r]++;
  const ruled = Array.from({ length: t.rows }, (_, r) => V[r].some(Boolean) || inRow[r] >= 2 && H[r].every(Boolean) && H[r + 1].every(Boolean));
  const crossed = new Array(t.rows + 1).fill(false);
  for (const a of anchors) for (let r = a.r + 1; r < a.r + a.rs; r++) crossed[r] = true;
  for (let r0 = 0; r0 < t.rows; ) {
    let r1 = r0;
    while (r1 + 1 < t.rows && crossed[r1 + 1]) r1++;
    const n = r1 - r0 + 1;
    if (n > 1 && H[r0].every(Boolean) && H[r1 + 1].every(Boolean) && anchors.filter((a) => a.r === r0 && a.rs === n).length >= 2) {
      for (let r = r0; r <= r1; r++) ruled[r] = true;
    }
    r0 = r1 + 1;
  }
  return ruled;
}
function bandTable(t, anchors, V, H, r0, r1, keepEmptyCols) {
  let list = anchors.filter((a) => a.r >= r0 && a.r <= r1).map((a) => ({ ...a, rs: Math.min(a.rs, r1 - a.r + 1) }));
  const blank = (a) => {
    if (CONTENT_CELLS.has(a.cell)) return false;
    if (!a.cell.blocks?.length) return !a.cell.text.trim();
    return a.cell.blocks.every((b) => (b.type === "paragraph" || b.type === "heading") && !visibleText(b).trim() && !b.footnoteText);
  };
  let lo = Infinity, hi = -Infinity;
  for (let r = r0; r <= r1; r++) {
    for (let c = 0; c <= t.cols; c++) if (V[r][c]) {
      lo = Math.min(lo, c);
      hi = Math.max(hi, c);
    }
    for (const rr of [r, r + 1]) for (let c = 0; c < t.cols; c++) if (H[rr][c]) {
      lo = Math.min(lo, c);
      hi = Math.max(hi, c + 1);
    }
  }
  if (Number.isFinite(lo)) list = list.filter((a) => a.c < hi && a.c + a.cs > lo || !blank(a));
  if (!list.length) return null;
  const drop = [];
  const corners = /* @__PURE__ */ new Set();
  for (let r = r0; r <= r1; r++) {
    const starts = list.filter((a) => a.r === r);
    if (!starts.length || H[r].some(Boolean) && H[r + 1].some(Boolean) || !starts.every(blank)) continue;
    drop.push(r);
    for (const a of starts) {
      const e = CELL_EDGES.get(a.cell);
      const placeholder = a.cell.blocks?.some((b) => b.spans?.some((s) => s.placeholder));
      if (a.rs > 1 && !placeholder && e && (e.t || e.b) && (e.l || e.r)) corners.add(a);
    }
  }
  if (drop.length) {
    const shift = (y) => y - drop.filter((d) => d < y).length;
    const kept = list.filter((a) => !drop.includes(a.r));
    const knownRows = new Set(kept.flatMap((a) => [shift(a.r), shift(a.r + a.rs)]));
    const knownCols = new Set(kept.flatMap((a) => [a.c, a.c + a.cs]));
    list = list.filter((a) => !drop.includes(a.r) || corners.has(a) && a.cs === 1 && shift(a.r + a.rs) - shift(a.r) === 1 && knownRows.has(shift(a.r)) && knownRows.has(shift(a.r + a.rs)) && knownCols.has(a.c) && knownCols.has(a.c + a.cs)).map((a) => ({ ...a, r: shift(a.r), rs: shift(a.r + a.rs) - shift(a.r) })).filter((a) => a.rs > 0);
  }
  const emptyBand = list.every(blank);
  for (let right = keepEmptyCols ? 0 : Math.max(...list.map((a) => a.c + a.cs)); right > 1; ) {
    const starts = list.filter((a) => a.c === right - 1);
    if (!starts.length || !starts.every(blank) || starts.length === list.length) break;
    list = list.filter((a) => a.c !== right - 1).map((a) => a.c + a.cs === right ? { ...a, cs: a.cs - 1 } : a);
    right--;
  }
  const colB = /* @__PURE__ */ new Set(), rowB = /* @__PURE__ */ new Set();
  for (const a of list) {
    colB.add(a.c);
    colB.add(a.c + a.cs);
    rowB.add(a.r);
    rowB.add(a.r + a.rs);
  }
  const cx = [...colB].sort((x, y) => x - y), rx = [...rowB].sort((x, y) => x - y);
  const cols = cx.length - 1, rows = rx.length - 1;
  if (cols < 1 || rows < 1) return null;
  const cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ text: "", colSpan: 1, rowSpan: 1 })));
  for (const a of list) {
    const r = rx.indexOf(a.r), c = cx.indexOf(a.c);
    a.cell.rowSpan = rx.indexOf(a.r + a.rs) - r;
    a.cell.colSpan = cx.indexOf(a.c + a.cs) - c;
    cells[r][c] = a.cell;
  }
  return { rows, cols, cells, hasHeader: t.hasHeader, ...emptyBand ? { renderAsTable: true } : {} };
}
function tocLines(cells) {
  if (cells.length !== 2) return null;
  const [titles, pages] = cells.map((c) => c.text.trim().split("\n").map((l) => l.trim()));
  const [ty, py] = cells.map((c) => CELL_BASELINES.get(c));
  if (!ty || !py || ty.length !== titles.length || py.length !== pages.length || titles.length < 2 || !pages.every((l) => /^\d{1,4}$/.test(l)) || titles.some((l) => !l || /^\d{1,4}$/.test(l))) return null;
  const lines = [...titles], taken = /* @__PURE__ */ new Set();
  for (let j = 0; j < pages.length; j++) {
    const i = ty.findIndex((y) => Math.abs(y - py[j]) <= 3);
    if (i < 0 || taken.has(i)) return null;
    taken.add(i);
    lines[i] += " " + pages[j];
  }
  return lines;
}
function textRow(row, out, pageNumber, keepEmptyCols) {
  const parts = [];
  const cells = [];
  const flush = () => {
    if (!parts.length) return;
    const toc = tocLines(cells);
    if (toc) {
      for (const line of toc) out.push({ type: "paragraph", text: line, pageNumber });
    } else if (parts.length === 1) {
      for (const line of parts[0].split("\n")) if (line.trim()) out.push({ type: "paragraph", text: line.trim(), pageNumber });
    } else {
      const text = parts.map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean).join(" ");
      if (text) out.push({ type: "paragraph", text, pageNumber });
    }
    parts.length = 0;
    cells.length = 0;
  };
  for (const a of row) {
    if (a.cell.blocks?.length) {
      flush();
      out.push(...unframeLayoutTables(a.cell.blocks, keepEmptyCols));
      continue;
    }
    if (a.cell.text.trim()) {
      parts.push(a.cell.text.trim());
      cells.push(a.cell);
    }
  }
  flush();
}
function unframeTable(t, pageNumber, keepEmptyCols) {
  let anchors = anchorsOf(t);
  if (!anchors.some((a) => CELL_EDGES.has(a.cell))) return null;
  let { H, V } = ruleGrids(t, anchors);
  if (mergeFractions(t, anchors, H, V)) {
    anchors = anchorsOf(t);
    ({ H, V } = ruleGrids(t, anchors));
  }
  const ruled = ruledRows(t, anchors, H, V);
  if (ruled.every(Boolean)) {
    const whole = bandTable(t, anchors, V, H, 0, t.rows - 1, keepEmptyCols);
    if (!whole) return null;
    if (whole.rows === t.rows && whole.cols === t.cols) {
      if (whole.renderAsTable) t.renderAsTable = true;
      return null;
    }
    return [{ type: "table", table: {
      ...t,
      rows: whole.rows,
      cols: whole.cols,
      cells: whole.cells,
      ...whole.renderAsTable ? { renderAsTable: true } : {}
    }, pageNumber }];
  }
  const out = [];
  const caption = t.captionBlocks?.length ? t.captionBlocks : t.caption ? [{ type: "paragraph", text: t.caption, pageNumber }] : [];
  if (!t.captionBelow) out.push(...caption);
  const rowPage = (r) => {
    const marks = anchors.filter((a) => a.r === r).map((a) => CELL_PAGES.get(a.cell)).filter((p) => p !== void 0);
    return marks.length ? Math.max(...marks) : pageNumber;
  };
  for (let r = 0; r < t.rows; ) {
    if (ruled[r]) {
      let r1 = r;
      while (r1 + 1 < t.rows && ruled[r1 + 1]) r1++;
      const sub = bandTable(t, anchors, V, H, r, r1, keepEmptyCols);
      if (sub) out.push({ type: "table", table: sub, pageNumber: rowPage(r) });
      r = r1 + 1;
      continue;
    }
    textRow(anchors.filter((a) => a.r === r).sort((x, y) => x.c - y.c), out, rowPage(r), keepEmptyCols);
    r++;
  }
  if (t.captionBelow) out.push(...caption);
  const bands = out.filter((b) => b.type === "table" && b.table && !caption.includes(b));
  const host = t.captionBelow ? bands[bands.length - 1] : bands[0];
  if (host && caption.length) {
    host.table = { ...host.table, ...t.caption ? { caption: t.caption } : {}, ...t.captionBlocks ? { captionBlocks: t.captionBlocks } : {}, ...t.captionBelow ? { captionBelow: true } : {} };
    return out.filter((b) => !caption.includes(b));
  }
  return out;
}
function unframeLayoutTables(blocks, keepEmptyCols = false) {
  const out = [];
  for (const b of blocks) {
    if (b.type !== "table" || !b.table) {
      if (b.footnoteBlocks?.length) b.footnoteBlocks = unframeLayoutTables(b.footnoteBlocks, keepEmptyCols);
      out.push(b);
      continue;
    }
    if (b.table.captionBlocks?.length) b.table.captionBlocks = unframeLayoutTables(b.table.captionBlocks, keepEmptyCols);
    const flat = unframeTable(b.table, b.pageNumber, keepEmptyCols);
    const kept = flat ?? [b];
    for (const k of kept) {
      if (k.type === "table" && k.table) {
        for (const row of k.table.cells) for (const cell of row) if (cell.blocks?.length) cell.blocks = unframeLayoutTables(cell.blocks, keepEmptyCols);
      }
      out.push(k);
    }
  }
  return out;
}

// src/types.ts
var HEADING_RATIO_H1 = 1.5;
var HEADING_RATIO_H2 = 1.3;
var HEADING_RATIO_H3 = 1.15;

export {
  escapeLiteralTags,
  wrapScript,
  tidyScriptTags,
  plainScripts,
  stripScriptTags,
  CELL_EDGES,
  CELL_PAGES,
  CONTENT_CELLS,
  CELL_BASELINES,
  toTex,
  unframeLayoutTables,
  HEADING_RATIO_H1,
  HEADING_RATIO_H2,
  HEADING_RATIO_H3
};
