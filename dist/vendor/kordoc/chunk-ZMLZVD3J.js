import {
  mapPuaText
} from "./chunk-RJCXOE4N.js";
import {
  BARE_URL,
  escapeHtml,
  isGfmUrl,
  sanitizeHref
} from "./chunk-CEYITKNO.js";

// src/table/builder.ts
var MAX_COLS = 200;
var MAX_ROWS = 1e4;
var MAX_TABLE_CELLS = MAX_ROWS * MAX_COLS;
function buildTable(rows, options) {
  const maxRows = options?.maxRows ?? MAX_ROWS;
  const colCap = options?.maxCols ?? MAX_COLS;
  if (rows.length > maxRows) rows = rows.slice(0, maxRows);
  const numRows = rows.length;
  const hasAddr = rows.some((row) => row.some((c) => c.colAddr !== void 0 && c.rowAddr !== void 0));
  if (hasAddr) return buildTableDirect(rows, numRows, options);
  let maxCols = 0;
  const tempOccupied = Array.from({ length: numRows }, () => []);
  for (let rowIdx = 0; rowIdx < numRows; rowIdx++) {
    let colIdx = 0;
    for (const cell of rows[rowIdx]) {
      while (colIdx < colCap && tempOccupied[rowIdx][colIdx]) colIdx++;
      if (colIdx >= colCap) break;
      for (let r = rowIdx; r < Math.min(rowIdx + cell.rowSpan, numRows); r++) {
        for (let c = colIdx; c < Math.min(colIdx + cell.colSpan, colCap); c++) {
          tempOccupied[r][c] = true;
        }
      }
      colIdx += cell.colSpan;
      if (colIdx > maxCols) maxCols = colIdx;
    }
  }
  if (maxCols === 0) return { rows: 0, cols: 0, cells: [], hasHeader: false };
  const grid = Array.from(
    { length: numRows },
    () => Array.from({ length: maxCols }, () => ({ text: "", colSpan: 1, rowSpan: 1 }))
  );
  const occupied = Array.from({ length: numRows }, () => Array(maxCols).fill(false));
  const anchorCols = /* @__PURE__ */ new Set();
  const tableCols = /* @__PURE__ */ new Set();
  for (let rowIdx = 0; rowIdx < numRows; rowIdx++) {
    let colIdx = 0;
    let cellIdx = 0;
    while (colIdx < maxCols && cellIdx < rows[rowIdx].length) {
      while (colIdx < maxCols && occupied[rowIdx][colIdx]) colIdx++;
      if (colIdx >= maxCols) break;
      const cell = rows[rowIdx][cellIdx];
      anchorCols.add(colIdx);
      if (holdsTable(cell)) tableCols.add(colIdx);
      grid[rowIdx][colIdx] = {
        text: options?.keepEmptyParagraphs ? cell.text : cell.text.trim(),
        colSpan: cell.colSpan,
        rowSpan: cell.rowSpan
      };
      for (let r = rowIdx; r < Math.min(rowIdx + cell.rowSpan, numRows); r++) {
        for (let c = colIdx; c < Math.min(colIdx + cell.colSpan, maxCols); c++) {
          occupied[r][c] = true;
        }
      }
      colIdx += cell.colSpan;
      cellIdx++;
    }
  }
  return trimAndReturn(grid, numRows, maxCols, anchorCols, tableCols, options);
}
function buildTableDirect(rows, numRows, options) {
  let maxCols = 0;
  const rowCap = Math.min(MAX_ROWS, numRows + rows.reduce((n, r) => n + r.length, 0) + 1);
  for (const row of rows) {
    for (const cell of row) {
      const end = (cell.colAddr ?? 0) + cell.colSpan;
      if (end > maxCols) maxCols = end;
      if (cell.rowAddr !== void 0 && cell.rowAddr >= numRows) numRows = Math.min(cell.rowAddr + 1, rowCap);
    }
  }
  if (maxCols > MAX_COLS) maxCols = MAX_COLS;
  if (maxCols === 0 || numRows === 0) return { rows: 0, cols: 0, cells: [], hasHeader: false };
  const grid = Array.from(
    { length: numRows },
    () => Array.from({ length: maxCols }, () => ({ text: "", colSpan: 1, rowSpan: 1 }))
  );
  const owner = Array.from({ length: numRows }, () => new Array(maxCols));
  const anchorCols = /* @__PURE__ */ new Set();
  const tableCols = /* @__PURE__ */ new Set();
  for (let ri = 0; ri < rows.length; ri++) {
    for (const cell of rows[ri]) {
      const text = options?.keepEmptyParagraphs ? cell.text : cell.text.trim();
      const r = Math.min(cell.rowAddr ?? ri, numRows - 1);
      let c = cell.colAddr ?? 0;
      if (r < 0 || c < 0) continue;
      if (cell.colAddr === void 0) while (c < maxCols - 1 && owner[r][c]) c++;
      if (c >= maxCols) c = maxCols - 1;
      const own = owner[r][c];
      if (own) {
        if (text.trim()) own.text = own.text ? `${own.text}
${text}` : text;
        continue;
      }
      let colSpan = Math.max(1, Math.min(cell.colSpan, maxCols - c));
      for (let dc = 1; dc < colSpan; dc++) if (owner[r][c + dc]) {
        colSpan = dc;
        break;
      }
      let rowSpan = Math.max(1, Math.min(cell.rowSpan, numRows - r));
      for (let dr = 1; dr < rowSpan; dr++) {
        if (owner[r + dr].slice(c, c + colSpan).some(Boolean)) {
          rowSpan = dr;
          break;
        }
      }
      const ir = { text, colSpan, rowSpan };
      anchorCols.add(c);
      if (holdsTable(cell)) tableCols.add(c);
      for (let dr = 0; dr < rowSpan; dr++) {
        for (let dc = 0; dc < colSpan; dc++) {
          owner[r + dr][c + dc] = ir;
          grid[r + dr][c + dc] = dr === 0 && dc === 0 ? ir : { text: "", colSpan: 1, rowSpan: 1 };
        }
      }
    }
  }
  return trimAndReturn(grid, numRows, maxCols, anchorCols, tableCols, options);
}
function holdsTable(cell) {
  return cell.blocks?.some((b) => b.type === "table") === true;
}
function trimAndReturn(grid, numRows, maxCols, anchorCols, tableCols, options) {
  let effectiveCols = maxCols;
  while (effectiveCols > 0) {
    const colEmpty = grid.every((row) => !row[effectiveCols - 1]?.text?.trim());
    if (!colEmpty || tableCols.has(effectiveCols - 1)) break;
    if (options?.keepAnchoredEmptyCols && anchorCols.has(effectiveCols - 1)) break;
    effectiveCols--;
  }
  if (effectiveCols < maxCols && effectiveCols > 0) {
    const trimmed = grid.map((row) => row.slice(0, effectiveCols));
    for (const row of trimmed) {
      for (let c = 0; c < row.length; c++) {
        if (c + row[c].colSpan > effectiveCols) row[c].colSpan = effectiveCols - c;
      }
    }
    return { rows: numRows, cols: effectiveCols, cells: trimmed, hasHeader: numRows > 1 };
  }
  return { rows: numRows, cols: maxCols, cells: grid, hasHeader: numRows > 1 };
}
function captionedText(flat, caption, below) {
  return below ? (flat ? flat + "\n" : "") + caption : caption + (flat ? "\n" + flat : "");
}
function convertTableToText(rows) {
  return rows.map(
    (row) => row.map((c) => c.text.trim().replace(/\n/g, " ").replace(/\|/g, "\\|")).filter(Boolean).join(" / ")
  ).filter(Boolean).join("\n");
}
var WORD_CHAR = /[\p{L}\p{N}]/u;
function escapeItemHead(text) {
  return text.replace(/^([-+*])(?=\s|$)/, "\\$1").replace(/^(\d{1,9})([.)])(?=\s|$)/, "$1\\$2").replace(/^>/, "\\>");
}
var CELL_URL = new RegExp(String.raw`(?:(?<![A-Za-z])https?:\/\/|(?<![^\s(])www\.)[^\s<>\\[\]()]+`, "gi");
function gfmCellMarkdown(text) {
  return text.replace(/\r\n|\r|\n/g, "<br>").replace(CELL_URL, (u) => u.replace(/\|/g, "%7C")).replace(/(?<!\\)\|/g, "\\|");
}
var GFM_PROTECTED = new RegExp(/!\[[^\]<>\n]*\]\([^)\s<>"'\x60:]*\)|\]\((?:https?:|mailto:|tel:|#)[^)\s<>"'\x60]*\)|(?<!\\)\$\$(?:\\[\s\S]|[^\\$])*\$\$|(?<!\\)\$(?:\\[^\n]|[^\\$\n])*\$/.source + `|(${BARE_URL})`, "gi");
function escapeGfm(text) {
  const NUL = String.fromCharCode(0);
  const spans = [];
  const masked = text.replace(GFM_PROTECTED, (m, url, at, s) => {
    if (url && !isGfmUrl(url, s, at + url.length)) return m;
    spans.push(m);
    return NUL + (spans.length - 1) + NUL;
  });
  const escaped = masked.replace(/\\(?=[!-#%-\/:-@\[-\x60{}~])(?!<\/?(?:u|sup|sub)>)/g, "\\\\").replace(/([~*`])/g, "\\$1").replace(/_+/g, (m, i, s) => {
    const before = s[i - 1] ?? "", after = s[i + m.length] ?? "";
    if (WORD_CHAR.test(before) && WORD_CHAR.test(after)) return m;
    const line = s.slice(s.lastIndexOf("\n", i - 1) + 1, s.indexOf("\n", i) < 0 ? s.length : s.indexOf("\n", i));
    if (/^\s?$/.test(before) && /^\s?$/.test(after) && !/^[ \t]*(?:_[ \t]*){3,}$/.test(line)) return m;
    return m.replace(/_/g, "\\_");
  }).replace(/(?<!\\)\|/g, "\\|").replace(/^([ \t]*)(?=#{1,6}(?:[ \t]|$))/gm, "$1\\").replace(/<(?!\/?(?:u|sup|sub)>)(?=[A-Za-z/!?])/g, "\\<").replace(/(\\*)\](?=\()/g, (m, bs) => bs.length % 2 ? m : bs + "\\]").replace(/^([ \t]{0,3})\[(?=[^\]\n]*\]:)/gm, "$1\\[");
  return escaped.replace(new RegExp(NUL + "(\\d+)" + NUL, "g"), (_, n) => spans[Number(n)]);
}
function escapeBlockStart(md) {
  return md.replace(
    /^([ \t]*)(?=>|(?:-[ \t]*){3,}$)|(?<=\S[ \t]*\n)([ \t]*)(?=(?:=+|-+)[ \t]*$)/gm,
    (_m, a, b) => (a ?? b ?? "") + "\\"
  );
}
function escapeLiteralDollar(text) {
  return text.includes("$") ? text.replace(/\$/g, "\\$") : text;
}
var HWP_SHAPE_ALT_TEXT_RE = /^(?:모서리가 둥근 |둥근 )?(?:사각형|직사각형|정사각형|원|타원|삼각형|이등변 삼각형|직각 삼각형|선|직선|곡선|화살표|굵은 화살표|이중 화살표|오각형|육각형|팔각형|별|[4-8]점별|십자|십자형|구름|구름형|마름모|도넛|평행사변형|사다리꼴|부채꼴|호|반원|물결|번개|하트|빗금|블록 화살표|수식|표|그림|개체|그리기\s?개체|묶음\s?개체|글상자|수식\s?개체|OLE\s?개체)\s?입니다\.?$/gm;
function sanitizePua(text) {
  return mapPuaText(text).replace(/[\u{F0000}-\u{FFFFD}]/gu, "").replace(new RegExp("(?<!\\p{L})\\u00ad|\\u00ad(?!\\p{L})", "gu"), "-");
}
function sanitizeText(text) {
  let result = sanitizePua(text.replace(/\u0000/g, "")).replace(HWP_SHAPE_ALT_TEXT_RE, "").replace(/  +/g, " ").trim();
  if (result.length <= 30 && result.includes(" ")) {
    const tokens = result.split(" ");
    const koreanSingleCharCount = tokens.filter((t) => t.length === 1 && /[\uAC00-\uD7AF\u3131-\u318E]/.test(t)).length;
    const allDateUnits = tokens.every((t) => t.length !== 1 || !/[\uAC00-\uD7AF\u3131-\u318E]/.test(t) || /[년월일시분초]/.test(t));
    if (tokens.length >= 3 && koreanSingleCharCount / tokens.length >= 0.7 && !allDateUnits) {
      result = tokens.join("");
    }
  }
  return result;
}
var FORM_FRAME_MAX_TEXT = 600;
var NON_LAYOUT_TABLES = /* @__PURE__ */ new WeakSet();
function markNonLayoutTable(table) {
  NON_LAYOUT_TABLES.add(table);
}
function flattenLayoutTables(blocks) {
  const result = [];
  for (const block of blocks) {
    if (block.type !== "table" || !block.table || NON_LAYOUT_TABLES.has(block.table)) {
      result.push(block);
      continue;
    }
    const { rows: numRows, cols: numCols, cells } = block.table;
    if (numRows === 1 && numCols === 1) {
      result.push(block);
      continue;
    }
    if (numRows <= 3) {
      let totalNewlines = 0;
      let totalTextLen = 0;
      for (let r = 0; r < numRows; r++) {
        for (let c = 0; c < numCols; c++) {
          const t = cells[r]?.[c]?.text || "";
          totalNewlines += (t.match(/\n/g) || []).length;
          totalTextLen += t.length;
        }
      }
      const hasNested = cells.some((row) => row.some((c) => c.blocks?.some((b) => b.type === "table" && b.table)));
      const isFormFrame = hasNested && totalTextLen <= FORM_FRAME_MAX_TEXT;
      if (!isFormFrame && numCols < 4 && (totalNewlines > 5 || numRows <= 2 && totalTextLen > 300)) {
        const caption = block.table.captionBlocks?.length ? block.table.captionBlocks : (block.table.caption ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((text) => ({ type: "paragraph", text, pageNumber: block.pageNumber }));
        if (!block.table.captionBelow) result.push(...caption);
        for (let r = 0; r < numRows; r++) {
          for (let c = 0; c < numCols; c++) {
            const cell = cells[r]?.[c];
            if (!cell) continue;
            if (cell.blocks?.length) {
              result.push(...flattenLayoutTables(cell.blocks));
              continue;
            }
            const cellText = cell.text?.trim();
            if (!cellText) continue;
            for (const line of cellText.split("\n")) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              result.push({ type: "paragraph", text: trimmed, pageNumber: block.pageNumber });
            }
          }
        }
        if (block.table.captionBelow) result.push(...caption);
        continue;
      }
    }
    result.push(block);
  }
  return result;
}
var RUNNING_HEADER_MAX_LEN = 40;
var RUNNING_HEADER_MIN_FREQ = 3;
function isRunningHeaderCandidate(block) {
  if (block.type !== "paragraph" && block.type !== "heading") return false;
  const text = block.text?.trim();
  if (!text || text.length > RUNNING_HEADER_MAX_LEN) return false;
  return /^\d+\.\s/.test(text);
}
function dedupeRunningHeaders(blocks) {
  const freq = /* @__PURE__ */ new Map();
  for (const block of blocks) {
    if (!isRunningHeaderCandidate(block)) continue;
    const text = block.text.trim();
    freq.set(text, (freq.get(text) ?? 0) + 1);
  }
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const block of blocks) {
    if (isRunningHeaderCandidate(block)) {
      const text = block.text.trim();
      if ((freq.get(text) ?? 0) >= RUNNING_HEADER_MIN_FREQ) {
        if (seen.has(text)) continue;
        seen.add(text);
      }
    }
    result.push(block);
  }
  return result;
}
function spansToMarkdown(spans) {
  let out = "";
  for (const s of spans) {
    if (s.placeholder) continue;
    const text = sanitizePua(s.text ?? "");
    if (!text) continue;
    let marker = s.code ? "`" : s.bold && s.italic ? "***" : s.bold ? "**" : s.italic ? "*" : "";
    if (s.strike && !s.code) marker = `~~${marker}`;
    const uWrap = !!s.underline && !s.code;
    if (!marker && !uWrap) {
      out += escapeGfm(text);
      continue;
    }
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    const core = m[2];
    if (!core) {
      out += text;
      continue;
    }
    let open = marker;
    let close = [...marker].reverse().join("");
    if (s.code) {
      const run = Math.max(0, ...(core.match(/`+/g) ?? []).map((r) => r.length));
      const pad = /^`|`$/.test(core) ? " " : "";
      open = "`".repeat(run + 1) + pad;
      close = pad + "`".repeat(run + 1);
    }
    if (uWrap) {
      open = "<u>" + open;
      close = close + "</u>";
    }
    out += m[1] + open + (s.code ? core : escapeGfm(core)) + close + m[3];
  }
  return out;
}
function assignTableIds(blocks) {
  const tables = [];
  const walk = (bs) => {
    for (const b of bs ?? []) {
      if (b.type !== "table" || !b.table) continue;
      walk(b.table.captionBlocks);
      tables.push(b.table);
      for (const row of b.table.cells) for (const cell of row) walk(cell.blocks);
    }
  };
  walk(blocks);
  let next = 1;
  for (const t of tables) {
    const n = t.markdownId ? Number(t.markdownId.slice(1)) : 0;
    if (n >= next) next = n + 1;
  }
  for (const t of tables) if (!t.markdownId) t.markdownId = `t${next++}`;
}
function blocksToMarkdown(blocks, options) {
  const gfm = options?.tableFormat === "gfm";
  if (gfm) assignTableIds(blocks);
  const lines = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type === "heading" && block.text) {
      const prefix = "#".repeat(Math.min(block.level || 2, 6));
      const headingText = sanitizeText(block.text);
      const noteTable = noteTableMarkdown(block, gfm);
      const note = block.footnoteText && !noteTable ? ` (\uC8FC: ${block.footnoteText})` : "";
      if (headingText) lines.push("", `${prefix} ${escapeGfm(headingText + note)}${noteTable}`, "");
      continue;
    }
    if (block.type === "image" && block.text) {
      lines.push("", `![image](${block.text})`, ...(block.qr ?? []).flatMap(qrLines), "");
      continue;
    }
    if (block.type === "separator") {
      lines.push("", "---", "");
      continue;
    }
    if (block.type === "list" && block.text) {
      let listText = sanitizeText(block.text);
      if (!listText) continue;
      const num = /^(\d{1,3}[.)])\s/.exec(block.text.trim())?.[1];
      if (num && listText.startsWith(num) && !/^\s/.test(listText.slice(num.length))) listText = `${num} ${listText.slice(num.length)}`;
      const alreadyNumbered = block.listType === "ordered" && /^\d+\.\s/.test(listText);
      const alreadyBulleted = block.listType !== "ordered" && /^-\s/.test(listText);
      const prefix = alreadyNumbered || alreadyBulleted ? "" : block.listType === "ordered" ? "1. " : "- ";
      const noteTable = noteTableMarkdown(block, gfm);
      const own = prefix ? "" : /^(?:\d+\.|-)\s+/.exec(listText)?.[0] ?? "";
      lines.push(`${prefix}${own}${escapeItemHead(escapeGfm(listText.slice(own.length) + (block.footnoteText && !noteTable ? ` (\uC8FC: ${block.footnoteText})` : "")))}${noteTable}`);
      if (block.children) {
        for (const child of block.children) {
          const childPrefix = child.listType === "ordered" ? "1." : "-";
          const ct = child.text || "", own2 = /^(\d{1,3}\.|-)\s+/.exec(ct);
          const mine = own2 && child.listType === "ordered" === (own2[1] !== "-");
          lines.push(mine ? `  ${own2[0]}${escapeItemHead(escapeGfm(ct.slice(own2[0].length)))}` : `  ${childPrefix} ${escapeItemHead(escapeGfm(ct))}`);
        }
      }
      continue;
    }
    if (block.type === "paragraph" && (block.text || block.footnoteText)) {
      let text = sanitizeText(block.text ?? "");
      if (!text && !block.footnoteText) continue;
      if (lines.length && lines[lines.length - 1] !== "") lines.push("");
      if (/^\[별표\s*\d+/.test(text)) {
        const nextBlock = blocks[i + 1];
        if (nextBlock?.type === "paragraph" && nextBlock.text && /관련\)?$/.test(nextBlock.text)) {
          lines.push("", `## ${escapeGfm(text)} ${escapeGfm(nextBlock.text)}`, "");
          i++;
        } else {
          lines.push("", `## ${escapeGfm(text)}`, "");
        }
        continue;
      }
      if (/^\([^)]*조[^)]*관련\)$/.test(text)) {
        lines.push(`*${escapeGfm(text)}*`, "");
        continue;
      }
      const listHead = (md) => block.listDepth ? escapeItemHead(md) : md;
      const noteTable = noteTableMarkdown(block, gfm);
      if (block.spans?.length) {
        let rendered = spansToMarkdown(block.spans);
        if (block.href) {
          const href = sanitizeHref(block.href);
          if (href) rendered = `[${rendered}](${href})`;
        }
        if (block.footnoteText) rendered += noteTable || escapeGfm(` (\uC8FC: ${block.footnoteText})`);
        lines.push(block.quote ? "> " + escapeBlockStart(rendered) : listHead(escapeBlockStart(rendered)), "");
        continue;
      }
      if (block.href) {
        const href = sanitizeHref(block.href);
        if (href) text = `[${text}](${href})`;
      }
      if (block.footnoteText && !noteTable) {
        text += ` (\uC8FC: ${block.footnoteText})`;
      }
      lines.push((block.quote ? escapeBlockStart(escapeGfm(text)).split("\n").map((l) => "> " + l).join("\n") : listHead(escapeBlockStart(escapeGfm(text)))) + noteTable, "");
    } else if (block.type === "table" && block.table) {
      if (lines.length > 0 && lines[lines.length - 1] !== "") {
        lines.push("");
      }
      const caption = captionToMarkdown(block.table, gfm);
      if (!block.table.captionBelow) lines.push(...caption);
      const tableMd = tableToMarkdown(block.table, gfm);
      if (tableMd) {
        lines.push(tableMd);
        lines.push("");
      }
      if (block.table.captionBelow) lines.push(...caption);
    }
  }
  return lines.join("\n").trim();
}
function captionToMarkdown(table, gfm = false) {
  if (table.captionBlocks?.length) {
    return table.captionBlocks.flatMap((b) => {
      if (b.type === "table" && b.table) {
        const md = tableToMarkdown(b.table, gfm);
        return [...captionToMarkdown(b.table, gfm), ...md ? [md, ""] : []];
      }
      if (b.type === "image" && b.text) return [blocksToMarkdown([b]), ""];
      const t = (sanitizeText(visibleText(b)) + noteSuffix(b)).trim();
      return t ? [`**${escapeGfm(t)}**`, ""] : [];
    });
  }
  const caption = table.caption ? sanitizeText(table.caption) : "";
  return caption ? [`**${escapeGfm(caption)}**`, ""] : [];
}
function captionToHtml(table) {
  if (table.captionBlocks?.length) return cellInnerHtml({ text: "", colSpan: 1, rowSpan: 1, blocks: table.captionBlocks });
  const cap = table.caption ? sanitizeText(table.caption) : "";
  return cap ? escapeHtmlCellText(cap).replace(/\n/g, "<br>") : "";
}
function hasMergedCells(table) {
  for (const row of table.cells) {
    for (const cell of row) {
      if (cell.colSpan > 1 || cell.rowSpan > 1) return true;
    }
  }
  return false;
}
function hasNestedTables(table) {
  for (const row of table.cells) {
    for (const cell of row) {
      if (cell.blocks?.some((b) => b.type === "table" && b.table)) return true;
    }
  }
  return false;
}
function hasStructuredCellContent(table) {
  for (const row of table.cells) {
    for (const cell of row) {
      if (cell.blocks?.some((b) => b.type === "table" && b.table || b.type === "separator" || hasNoteTable(b))) return true;
    }
  }
  return false;
}
function noteSuffix(b) {
  return b.footnoteText ? ` (\uC8FC: ${b.footnoteText})` : "";
}
var hasNoteTable = (b) => !!b.footnoteText && !!b.footnoteBlocks?.some((x) => x.type === "table" && x.table);
function noteTableHtml(b) {
  if (!hasNoteTable(b)) return "";
  const inner = cellInnerHtml({ text: "", colSpan: 1, rowSpan: 1, blocks: b.footnoteBlocks });
  return ` (\uC8FC: ${inner.replace(/\n/g, "")})`;
}
function noteTableMarkdown(b, gfm) {
  if (gfm || !hasNoteTable(b)) return "";
  const parts = b.footnoteBlocks.map((x) => {
    if (x.type !== "table" || !x.table) return escapeGfm(sanitizeText(visibleText(x)));
    const cap = captionToHtml(x.table);
    return (cap ? cap + "<br>" : "") + tableToHtml(x.table).replace(/\n/g, "");
  });
  return ` (\uC8FC: ${parts.filter(Boolean).join(" ")})`;
}
function visibleText(b) {
  return b.spans?.some((s) => s.placeholder) ? b.spans.filter((s) => !s.placeholder).map((s) => s.text).join("") : b.text ?? "";
}
function escapeHtmlCellText(text) {
  return escapeHtml(text).replace(/(\\)?&lt;(\/?)(u|sup|sub)&gt;/g, (_, esc, sl, tag) => esc ? `&lt;${sl}${tag}&gt;` : `<${sl}${tag}>`);
}
function cellInnerHtml(cell) {
  if (cell.blocks?.length) {
    return cell.blocks.map((b) => {
      if (b.type === "table" && b.table) {
        const cap = captionToHtml(b.table);
        return (cap ? cap + "<br>" : "") + tableToHtml(b.table);
      }
      if (b.type === "image" && b.text) return `<img src="${escapeHtml(b.text, true)}" alt="image">` + (b.qr ?? []).map((v) => "<br>" + escapeHtmlCellText(v).replace(/\r?\n/g, "<br>")).join("");
      const note = noteTableHtml(b);
      const t = (sanitizeText(visibleText(b)) + (note ? "" : noteSuffix(b))).trim();
      return ((t ? escapeHtmlCellText(t).replace(/\n/g, "<br>") : "") + note).trim();
    }).filter(Boolean).join("<br>");
  }
  return escapeHtmlCellText(sanitizeText(cell.text)).replace(/\n/g, "<br>");
}
function tableToHtml(table) {
  const { cells, rows: numRows, cols: numCols } = table;
  const skip = /* @__PURE__ */ new Set();
  const lines = ["<table>"];
  for (let r = 0; r < numRows; r++) {
    const tag = r === 0 ? "th" : "td";
    const rowHtml = [];
    for (let c = 0; c < numCols; c++) {
      if (skip.has(`${r},${c}`)) continue;
      const cell = cells[r]?.[c];
      if (!cell) continue;
      for (let dr = 0; dr < cell.rowSpan; dr++) {
        for (let dc = 0; dc < cell.colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (r + dr < numRows && c + dc < numCols) skip.add(`${r + dr},${c + dc}`);
        }
      }
      const text = cellInnerHtml(cell);
      const attrs = [];
      if (cell.colSpan > 1) attrs.push(`colspan="${cell.colSpan}"`);
      if (cell.rowSpan > 1) attrs.push(`rowspan="${cell.rowSpan}"`);
      const attrStr = attrs.length ? " " + attrs.join(" ") : "";
      rowHtml.push(`<${tag}${attrStr}>${text}</${tag}>`);
    }
    lines.push(`<tr>${rowHtml.join("")}</tr>`);
  }
  lines.push("</table>");
  return lines.join("\n");
}
function hasInlineCellBlocks(cell) {
  return !!cell.blocks?.some((b) => b.spans?.length || b.footnoteText || b.type === "image" && b.text);
}
function qrUrl(value) {
  const v = value.trim();
  return /^https?:\/\/[^\s<>\x00-\x1f\x7f]+$/i.test(v) ? v : null;
}
function qrLines(value) {
  const url = qrUrl(value);
  if (url) return [`<${url}>`];
  return value.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/).map((l) => l.trim()).filter(Boolean).map((l) => escapeGfm(l).replace(/^(?:[-+](?=[ \t]|$)|>|(?=(?:=+|-+)[ \t]*$))/, (m) => "\\" + m).replace(/^(0{0,8}1)([.)])(?=[ \t]|$)/, "$1\\$2"));
}
function cellBlockToMarkdown(b) {
  if (b.type === "image" && b.text) return `![image](${b.text})` + (b.qr ?? []).map((v) => {
    const url = qrUrl(v);
    return "<br>" + (url ? `<${url}>` : escapeGfm(v).replace(/\r?\n/g, "<br>"));
  }).join("");
  return b.spans?.length ? spansToMarkdown(b.spans) + escapeGfm(noteSuffix(b)) : escapeGfm(sanitizeText(b.text ?? "") + noteSuffix(b));
}
function cellToMarkdown(cell, separator) {
  if (!hasInlineCellBlocks(cell)) return escapeGfm(sanitizeText(cell.text));
  return cell.blocks.map(cellBlockToMarkdown).filter(Boolean).join(separator);
}
function tableToGfm(table) {
  if (table.rows === 0 || table.cols === 0) return "";
  const nested = [];
  const markerless = /* @__PURE__ */ new Map();
  const md = pipeTable(table, (cell) => gfmCellText(cell, table.markdownId, nested, markerless), (cell, text) => markerless.get(cell) ?? text);
  if (!md) return "";
  const out = [md];
  for (const child of nested) {
    out.push("", ...captionToMarkdown(child.table, true), `<!-- <table id="${child.table.markdownId}" parent_id="${table.markdownId}" /> -->`, child.md);
  }
  return out.join("\n");
}
function gfmCellText(cell, parentId, nested, markerless) {
  if (!cell.blocks?.some((b) => b.type === "table" && b.table || b.type === "separator")) return cellToMarkdown(cell, "<br>");
  let out = "";
  let text = "";
  let hasMarker = false;
  let prevMarker = false;
  for (const b of cell.blocks) {
    if (b.type === "separator") continue;
    let part;
    const marker = b.type === "table" && !!b.table;
    if (marker) {
      const md = tableToGfm(b.table);
      if (!md) continue;
      nested.push({ table: b.table, md });
      part = `<!-- <table parent_id="${parentId}" child_id="${b.table.markdownId}" /> -->`;
    } else {
      part = cellBlockToMarkdown(b);
      if (!part) continue;
      text += text ? "<br>" + part : part;
    }
    out += out ? (marker || prevMarker ? " " : "<br>") + part : part;
    prevMarker = marker;
    hasMarker ||= marker;
  }
  if (hasMarker) markerless.set(cell, text);
  return out;
}
function tableToMarkdown(table, gfm = false) {
  if (table.rows === 0 || table.cols === 0) return "";
  const { cells, rows: numRows, cols: numCols } = table;
  if (gfm && (hasStructuredCellContent(table) || table.renderAsTable || hasMergedCells(table))) {
    const md = tableToGfm(table);
    return md && hasNestedTables(table) ? `<!-- <table id="${table.markdownId}" /> -->
${md}` : md;
  }
  if (hasStructuredCellContent(table)) return tableToHtml(table);
  if (table.renderAsTable) return tableToHtml(table);
  if (hasMergedCells(table)) return tableToHtml(table);
  if (numCols === 1 && cells.some((row) => row[0] && hasInlineCellBlocks(row[0]))) {
    return cells.map((row) => cellToMarkdown(row[0], "\n")).filter(Boolean).join("\n");
  }
  if (numRows === 1 && numCols === 1) {
    const content = sanitizeText(cells[0][0].text);
    if (!content) return "";
    return content.split(/\n/).map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      if (/^\d+\.\s/.test(trimmed)) return `**${escapeGfm(trimmed)}**`;
      if (/^[가-힣]\.\s/.test(trimmed)) return `  ${escapeGfm(trimmed)}`;
      return escapeGfm(trimmed);
    }).filter(Boolean).join("\n");
  }
  if (numCols === 1 && numRows >= 2) {
    return cells.map((row) => escapeGfm(sanitizeText(row[0].text)).split("\n").map((l) => l.trim()).filter(Boolean).join("\n")).filter(Boolean).join("\n");
  }
  return pipeTable(table, (cell) => cellToMarkdown(cell, "<br>"));
}
function pipeTable(table, cellText, rowSpanFill) {
  const { cells, rows: numRows, cols: numCols } = table;
  const display = Array.from({ length: numRows }, () => Array(numCols).fill(""));
  const skip = /* @__PURE__ */ new Set();
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      if (skip.has(`${r},${c}`)) continue;
      const cell = cells[r]?.[c];
      if (!cell) continue;
      const text = cellText(cell);
      display[r][c] = gfmCellMarkdown(text);
      const fill = rowSpanFill ? gfmCellMarkdown(rowSpanFill(cell, text)) : "";
      for (let dr = 0; dr < cell.rowSpan; dr++) {
        for (let dc = 0; dc < cell.colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (r + dr < numRows && c + dc < numCols) {
            skip.add(`${r + dr},${c + dc}`);
            if (dc === 0) display[r + dr][c] = fill;
          }
        }
      }
      c += cell.colSpan - 1;
    }
  }
  const uniqueRows = [];
  for (let r = 0; r < display.length; r++) {
    const row = display[r];
    if (row.every((cell) => cell === "") && row.some((_, c) => skip.has(`${r},${c}`))) continue;
    uniqueRows.push(row);
  }
  if (uniqueRows.length === 0) return "";
  const md = [];
  md.push("| " + uniqueRows[0].join(" | ") + " |");
  md.push("| " + uniqueRows[0].map(() => "---").join(" | ") + " |");
  for (let i = 1; i < uniqueRows.length; i++) {
    md.push("| " + uniqueRows[i].join(" | ") + " |");
  }
  return md.join("\n");
}

export {
  MAX_COLS,
  MAX_ROWS,
  MAX_TABLE_CELLS,
  buildTable,
  captionedText,
  convertTableToText,
  gfmCellMarkdown,
  escapeGfm,
  escapeLiteralDollar,
  sanitizeText,
  markNonLayoutTable,
  flattenLayoutTables,
  dedupeRunningHeaders,
  assignTableIds,
  blocksToMarkdown,
  hasStructuredCellContent,
  noteSuffix,
  noteTableHtml,
  visibleText,
  escapeHtmlCellText,
  hasInlineCellBlocks,
  cellToMarkdown
};
