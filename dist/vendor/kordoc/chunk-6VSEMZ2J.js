import {
  AUTONUM_PREFIX_RE,
  EMPH_BOLD,
  EMPH_ITALIC,
  EMPH_STRIKE,
  EMPH_SUB,
  EMPH_SUP,
  EMPH_UNDERLINE,
  LAYOUT_MODE_MISMATCH,
  alignToRaw,
  alignUnits,
  alignedTextEdits,
  appendBorderFills,
  buildTableParagraphXml,
  charStyles,
  collectMaxNumericId,
  commonEnds,
  createBorderVariants,
  createStructureEditor,
  detectHwpxHeadings,
  editedFromVisual,
  editedFromWideCols,
  extractFromBrokenZip,
  extractHwpxStyles,
  extractTopLevelTables,
  flagsPerChar,
  htmlCellInnerToLines,
  injectCellBorderFill,
  isInlineColumnTable,
  isRealStrikeShape,
  minimalTextSplices,
  noScriptTags,
  normForMatch,
  pairTablesInGaps,
  parseEmphasis,
  parseGfmTable,
  parseHtmlTable,
  parseSectionPathsFromManifest,
  parseSectionXml,
  readKordocLayout,
  replicateColumnTable,
  replicateGfmTable,
  replicateHtmlTable,
  replicateTableToHtml,
  resolveSectionPaths,
  restructureCellLines,
  restyledKept,
  splitMarkdownUnits,
  stripHeadMarker,
  stripShownHeadMarker,
  styledInline,
  summarize,
  unescapeGfm,
  unescapeGfmCell,
  wordHunks
} from "./chunk-A36NOLXN.js";
import {
  decryptHwpxInPlace,
  lockedHwpxError,
  noteFormatFrom,
  noteRefMark
} from "./chunk-OE76DPYB.js";
import {
  patchZipEntries,
  readZipEntries
} from "./chunk-PE2Z234F.js";
import {
  allLinesegRemovalSplices,
  applySplices,
  buildParagraphSplices,
  buildRangeSplices,
  changedLinesegRemovalSplices,
  decodeXmlEntities,
  escapeXmlText,
  findElementEnd,
  isDatePlaceholder,
  markerRunSplices,
  normalizeLabel,
  paraTText,
  scanSectionXml
} from "./chunk-OP4EPPXU.js";
import {
  DOMParser,
  MAX_DECOMPRESS_SIZE,
  MAX_XML_DEPTH,
  MAX_ZIP_ENTRIES,
  ZipBombError,
  applyPageText,
  createSectionShared,
  createXmlParser,
  elementChildren,
  findChildByLocalName,
  localName,
  readZipEntry
} from "./chunk-N4WIRSNW.js";
import {
  comResultToParseResult,
  extractTextViaCom,
  isComFallbackAvailable,
  isEncryptedHwpx
} from "./chunk-HVXDD6QZ.js";
import {
  detectImageMime,
  hasRealStrike,
  hasRealUnderline,
  isClickHereGuideText,
  locateMemoBlocks,
  parseHwp5Document,
  unfilledClickHereGuide
} from "./chunk-AHJOET62.js";
import {
  FLAG_COMPRESSED,
  FLAG_DISTRIBUTION,
  FLAG_DRM,
  FLAG_ENCRYPTED,
  FLAG_TRACK_CHANGES,
  TAG_CHAR_SHAPE,
  TAG_CTRL_HEADER,
  TAG_DOC_CHAR_SHAPE,
  TAG_ID_MAPPINGS,
  TAG_LIST_HEADER,
  TAG_PARA_HEADER,
  TAG_PARA_TEXT,
  TAG_TABLE,
  appendParaText,
  createParaTextState,
  decompressStream,
  isExtendedOnlyCtrlChar,
  parseFileHeader,
  readRecords
} from "./chunk-RCFCHOMY.js";
import {
  parsePageRange
} from "./chunk-W5CMIZUB.js";
import {
  detectFormat
} from "./chunk-YZ3IKQLX.js";
import {
  normalizedSimilarity
} from "./chunk-G5XEBGZD.js";
import {
  unframeLayoutTables
} from "./chunk-EWUBFEPZ.js";
import {
  blocksToMarkdown,
  escapeGfm,
  hasInlineCellBlocks,
  sanitizeText
} from "./chunk-ZMLZVD3J.js";
import {
  KordocError,
  compareSectionPaths,
  isPathTraversal,
  precheckZipSize,
  stripDtd
} from "./chunk-CEYITKNO.js";

// src/hwpx/parser.ts
import JSZip2 from "./jszip.esm.mjs";

// src/hwpx/images.ts
function imageExtToMime(ext) {
  switch (ext.toLowerCase()) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    case "tif":
    case "tiff":
      return "image/tiff";
    case "wmf":
      return "image/wmf";
    case "emf":
      return "image/emf";
    case "svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}
function mimeToExt(mime) {
  if (mime.includes("jpeg")) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("bmp")) return "bmp";
  if (mime.includes("tiff")) return "tif";
  if (mime.includes("wmf")) return "wmf";
  if (mime.includes("emf")) return "emf";
  if (mime.includes("svg")) return "svg";
  return "bin";
}
function collectImageBlocks(blocks, out, ownerCell, depth = 0) {
  if (depth > MAX_XML_DEPTH) return;
  for (const block of blocks) {
    if (block.type === "image") {
      out.push({ block, ownerCell });
    } else if (block.type === "table" && block.table) {
      for (const row of block.table.cells) {
        for (const cell of row) {
          if (cell.blocks?.length) collectImageBlocks(cell.blocks, out, cell, depth + 1);
        }
      }
    }
    if (block.children?.length) collectImageBlocks(block.children, out, ownerCell, depth + 1);
  }
}
async function extractImagesFromZip(zip, blocks, decompressed, warnings, sweepUnreferenced, deletedRefs) {
  const images = [];
  let imageIndex = 0;
  const usedPaths = /* @__PURE__ */ new Set();
  const imageBlocks = [];
  collectImageBlocks(blocks, imageBlocks);
  const resolved = /* @__PURE__ */ new Map();
  for (const { block, ownerCell } of imageBlocks) {
    if (block.type !== "image" || !block.text) continue;
    const ref = block.text;
    let img = resolved.get(ref);
    if (img === void 0) {
      img = null;
      const candidates = [
        `BinData/${ref}`,
        `Contents/BinData/${ref}`,
        ref
        // 절대 경로일 수도 있음
      ];
      let resolvedPath = null;
      if (!ref.includes(".")) {
        const prefixes = [`BinData/${ref}`, `Contents/BinData/${ref}`];
        for (const prefix of prefixes) {
          const match = zip.file(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.[a-zA-Z0-9]+$`));
          if (match.length > 0) {
            resolvedPath = match[0].name;
            break;
          }
        }
      }
      const allCandidates = resolvedPath ? [resolvedPath, ...candidates] : candidates;
      for (const path of allCandidates) {
        if (isPathTraversal(path)) continue;
        const file = zip.file(path);
        if (!file) continue;
        try {
          const data = await readZipEntry(file, "uint8array", decompressed.total);
          decompressed.total += data.length;
          if (decompressed.total > MAX_DECOMPRESS_SIZE) throw new KordocError("ZIP \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
          const ext = path.includes(".") ? path.split(".").pop() || "png" : "png";
          const extMime = imageExtToMime(ext);
          const mimeType = extMime === "image/svg+xml" && /<script|\son[a-z]+\s*=|javascript:|<foreignObject/i.test(Buffer.from(data).toString("utf8")) ? "application/octet-stream" : extMime;
          imageIndex++;
          const filename2 = `image_${String(imageIndex).padStart(3, "0")}.${mimeToExt(mimeType)}`;
          img = { filename: filename2, data, mimeType, source: path };
          images.push(img);
          usedPaths.add(path);
          break;
        } catch (err) {
          if (err instanceof KordocError) throw err;
        }
      }
      if (!img) warnings?.push({ page: block.pageNumber, message: `\uC774\uBBF8\uC9C0 \uD30C\uC77C \uC5C6\uC74C: ${ref}`, code: "SKIPPED_IMAGE" });
      resolved.set(ref, img);
    }
    if (!img) {
      block.type = "paragraph";
      block.text = `[\uC774\uBBF8\uC9C0: ${ref}]`;
      if (ownerCell) ownerCell.text = ownerCell.text.replace(`![image](${ref})`, () => `[\uC774\uBBF8\uC9C0: ${ref}]`);
      continue;
    }
    const filename = img.filename;
    block.text = filename;
    block.imageData = { data: img.data, mimeType: img.mimeType, filename: ref };
    if (ownerCell) ownerCell.text = ownerCell.text.replace(`![image](${ref})`, () => `![image](${filename})`);
  }
  if (sweepUnreferenced) {
    const binEntries = zip.file(/(?:^|\/)BinData\//i);
    for (const file of binEntries) {
      if (file.dir || usedPaths.has(file.name) || isPathTraversal(file.name)) continue;
      const basename = file.name.slice(file.name.lastIndexOf("/") + 1);
      if (deletedRefs?.has(file.name) || deletedRefs?.has(basename) || deletedRefs?.has(file.name.replace(/\.[^/.]+$/, "")) || deletedRefs?.has(basename.replace(/\.[^.]+$/, ""))) continue;
      try {
        const data = await readZipEntry(file, "uint8array", decompressed.total);
        decompressed.total += data.length;
        if (decompressed.total > MAX_DECOMPRESS_SIZE) throw new KordocError("ZIP \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
        const ext = file.name.includes(".") ? file.name.split(".").pop() || "" : "";
        let mimeType = imageExtToMime(ext);
        if (mimeType === "application/octet-stream") {
          const sniffed = detectImageMime(data);
          if (!sniffed) continue;
          mimeType = sniffed;
        }
        imageIndex++;
        const filename = `image_${String(imageIndex).padStart(3, "0")}.${mimeToExt(mimeType)}`;
        const img = { filename, data, mimeType, source: file.name };
        images.push(img);
        blocks.push({ type: "image", text: filename, imageData: { data, mimeType, filename: file.name } });
      } catch (err) {
        if (err instanceof KordocError) throw err;
        warnings?.push({ message: `\uC774\uBBF8\uC9C0 \uCD94\uCD9C \uC2E4\uD328: ${file.name}`, code: "SKIPPED_IMAGE" });
      }
    }
  }
  return images;
}

// src/hwpx/metadata.ts
import JSZip from "./jszip.esm.mjs";
async function extractHwpxMetadata(zip, metadata, decompressed) {
  try {
    const read = async (path) => {
      const file = zip.file(path) || Object.values(zip.files).find((f) => f.name.toLowerCase() === path.toLowerCase()) || null;
      if (!file) return null;
      const xml = await readZipEntry(file, "text", decompressed?.total);
      if (decompressed) {
        decompressed.total += xml.length * 2;
        if (decompressed.total > MAX_DECOMPRESS_SIZE) throw new KordocError("ZIP \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
      }
      return xml;
    };
    for (const hp of ["Contents/content.hpf", "content.hpf"]) {
      const xml = await read(hp);
      if (!xml) continue;
      parseOpfMetadata(xml, metadata);
      break;
    }
    if (metadata.title || metadata.author) return;
    const metaPaths = ["meta.xml", "META-INF/meta.xml", "docProps/core.xml"];
    for (const mp of metaPaths) {
      const xml = await read(mp);
      if (!xml) continue;
      parseDublinCoreMetadata(xml, metadata);
      if (metadata.title || metadata.author) return;
    }
  } catch {
  }
}
function parseOpfMetadata(xml, metadata) {
  const root = createXmlParser().parseFromString(stripDtd(xml), "text/xml").documentElement;
  const md = root ? findChildByLocalName(root, "metadata") : null;
  if (!md) return;
  let title;
  const meta = /* @__PURE__ */ new Map();
  for (const el of elementChildren(md)) {
    const text = el.textContent?.trim();
    if (!text) continue;
    const tag = localName(el);
    if (tag === "title") title ??= text;
    else if (tag === "meta") {
      const name = el.getAttribute("name");
      if (name && !meta.has(name)) meta.set(name, text);
    }
  }
  const put = (k, v) => {
    if (v !== void 0 && !metadata[k]) metadata[k] = v;
  };
  const keywords = meta.get("keyword")?.split(/[,;]/).map((k) => k.trim()).filter(Boolean);
  put("title", title);
  put("author", meta.get("creator"));
  put("description", meta.get("description") || meta.get("subject"));
  put("keywords", keywords?.length ? keywords : void 0);
  put("createdAt", isoDate(meta.get("CreatedDate")));
  put("modifiedAt", isoDate(meta.get("ModifiedDate")));
}
function isoDate(s) {
  if (!s || s.startsWith("1601-01-01")) return void 0;
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(s);
  return m ? `${m[1]}T${m[2]}` : s;
}
function parseDublinCoreMetadata(xml, metadata) {
  const parser = createXmlParser();
  const doc = parser.parseFromString(stripDtd(xml), "text/xml");
  if (!doc.documentElement) return;
  const getText = (tagNames) => {
    for (const tag of tagNames) {
      const els = doc.getElementsByTagName(tag);
      if (els.length > 0) {
        const text = els[0].textContent?.trim();
        if (text) return text;
      }
    }
    return void 0;
  };
  metadata.title = metadata.title || getText(["dc:title", "title"]);
  metadata.author = metadata.author || getText(["dc:creator", "creator", "cp:lastModifiedBy"]);
  metadata.description = metadata.description || getText(["dc:description", "description", "dc:subject", "subject"]);
  metadata.createdAt = metadata.createdAt || getText(["dcterms:created", "meta:creation-date"]);
  metadata.modifiedAt = metadata.modifiedAt || getText(["dcterms:modified", "meta:date"]);
  const keywords = getText(["dc:keyword", "cp:keywords", "meta:keyword"]);
  if (keywords && !metadata.keywords) {
    metadata.keywords = keywords.split(/[,;]/).map((k) => k.trim()).filter(Boolean);
  }
}
async function extractHwpxMetadataOnly(buffer) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new KordocError("HWPX ZIP\uC744 \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  }
  const metadata = {};
  await extractHwpxMetadata(zip, metadata);
  const sectionPaths = await resolveSectionPaths(zip);
  metadata.pageCount = sectionPaths.length;
  return metadata;
}

// src/hwpx/parser.ts
function assignSectionPage(block, sectionNum) {
  const pending = [block];
  while (pending.length > 0) {
    const current = pending.pop();
    current.pageNumber = sectionNum;
    for (const child of current.children ?? []) pending.push(child);
    for (const caption of current.table?.captionBlocks ?? []) pending.push(caption);
    for (const row of current.table?.cells ?? []) {
      for (const cell of row) {
        for (const child of cell.blocks ?? []) pending.push(child);
      }
    }
  }
}
async function parseHwpxDocument(buffer, options) {
  precheckZipSize(buffer, MAX_DECOMPRESS_SIZE, MAX_ZIP_ENTRIES);
  let zip;
  try {
    zip = await JSZip2.loadAsync(buffer);
  } catch {
    return extractFromBrokenZip(buffer, options);
  }
  const actualEntryCount = Object.keys(zip.files).length;
  if (actualEntryCount > MAX_ZIP_ENTRIES) {
    throw new KordocError("ZIP \uC5D4\uD2B8\uB9AC \uC218 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
  }
  const manifestFile = zip.file("META-INF/manifest.xml");
  if (manifestFile) {
    const manifestXml = await readZipEntry(manifestFile, "text");
    if (isEncryptedHwpx(manifestXml)) {
      if (options?.password) {
        await decryptHwpxInPlace(zip, manifestXml, options.password);
      } else {
        if (isComFallbackAvailable(options) && options?.filePath) {
          try {
            const { pages, pageCount, warnings: warnings2 } = await extractTextViaCom(options.filePath);
            if (pages.some((p) => p && p.trim().length > 0)) {
              return comResultToParseResult(pages, pageCount, warnings2);
            }
          } catch {
          }
        }
        throw await lockedHwpxError(zip);
      }
    }
  }
  const decompressed = { total: 0 };
  const metadata = {};
  await extractHwpxMetadata(zip, metadata, decompressed);
  const styleMap = await extractHwpxStyles(zip, decompressed);
  const warnings = [];
  const sectionPaths = await resolveSectionPaths(zip);
  if (sectionPaths.length === 0) throw new KordocError("HWPX\uC5D0\uC11C \uC139\uC158 \uD30C\uC77C\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  let allBlocks = [];
  const shared = createSectionShared();
  shared.kordocLayout = await readKordocLayout(zip);
  shared.keepTrailingEmptyCols = options?.keepTrailingEmptyCols;
  shared.keepEmptyParagraphs = options?.keepEmptyParagraphs;
  shared.includeFieldPlaceholders = options?.includeFieldPlaceholders;
  const sectionRanges = [];
  let parsedSections = 0;
  for (let si = 0; si < sectionPaths.length; si++) {
    const file = zip.file(sectionPaths[si]);
    if (!file) continue;
    try {
      const xml = await readZipEntry(file, "text", decompressed.total);
      decompressed.total += xml.length * 2;
      if (decompressed.total > MAX_DECOMPRESS_SIZE) throw new ZipBombError("ZIP \uC555\uCD95 \uD574\uC81C \uD06C\uAE30 \uCD08\uACFC (ZIP bomb \uC758\uC2EC)");
      const start = allBlocks.length;
      allBlocks.push(...parseSectionXml(xml, styleMap, warnings, si + 1, shared));
      sectionRanges.push({ sectionNum: si + 1, start, end: allBlocks.length });
      parsedSections++;
      options?.onProgress?.(parsedSections, sectionPaths.length);
    } catch (secErr) {
      if (secErr instanceof ZipBombError) throw secErr;
      warnings.push({ page: si + 1, message: `\uC139\uC158 ${si + 1} \uD30C\uC2F1 \uC2E4\uD328: ${secErr instanceof Error ? secErr.message : "\uC54C \uC218 \uC5C6\uB294 \uC624\uB958"}`, code: "PARTIAL_PARSE" });
    }
  }
  const layoutPages = shared.pageState.allUsable && parsedSections > 0;
  metadata.pageMode = layoutPages ? "layout" : "section";
  metadata.pageCount = layoutPages ? Math.max(shared.pageState.base, 1) : sectionPaths.length;
  if (!layoutPages) {
    for (const r of sectionRanges) {
      for (let b = r.start; b < r.end; b++) assignSectionPage(allBlocks[b], r.sectionNum);
    }
  }
  if (options?.pages) {
    const pageFilter = parsePageRange(options.pages, metadata.pageCount);
    allBlocks = allBlocks.filter((b) => b.pageNumber != null && pageFilter.has(b.pageNumber));
    if (!layoutPages) {
      warnings.push({ code: "PAGE_BOUNDARY_APPROXIMATE", message: "\uC870\uD310 \uCE90\uC2DC\uAC00 \uC5C6\uC5B4 pages \uD544\uD130\uB97C \uC139\uC158 \uB2E8\uC704 \uADFC\uC0AC\uB85C \uC801\uC6A9\uD588\uC2B5\uB2C8\uB2E4" });
    }
  }
  const blocks = allBlocks;
  applyPageText(blocks, shared);
  const images = await extractImagesFromZip(zip, blocks, decompressed, warnings, !options?.pages, shared.track.deletedImageRefs);
  const shown = options?.layoutTables === "keep" ? blocks : unframeLayoutTables(blocks, !!options?.keepTrailingEmptyCols);
  detectHwpxHeadings(shown, styleMap, shared.tocTexts);
  const outline = shown.filter((b) => b.type === "heading" && b.level && b.text).map((b) => ({ level: b.level, text: b.text, pageNumber: b.pageNumber }));
  const markdown = blocksToMarkdown(shown, { tableFormat: options?.tableFormat });
  const memos = shared.memos.list.length ? locateMemoBlocks(shown, shared.memos.list) : void 0;
  return { markdown, blocks: shown, metadata, outline: outline.length > 0 ? outline : void 0, warnings: warnings.length > 0 ? warnings : void 0, images: images.length > 0 ? images : void 0, memos };
}

// src/form/click-here.ts
import JSZip3 from "./jszip.esm.mjs";
var FIELD_BEGIN_RE = /<([A-Za-z0-9_]+:)?fieldBegin\b([^>]*?)(\/?)>/g;
function attrOf(attrs, name) {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`));
  return m ? m[1] : void 0;
}
function extractPlaceholder(fieldBeginXml) {
  const d = fieldBeginXml.match(/<(?:[A-Za-z0-9_]+:)?stringParam\b[^>]*\bname="Direction"[^>]*>([^<]*)</);
  if (d) return decodeXmlEntities(d[1]) || void 0;
  const m = fieldBeginXml.match(/Direction:wstring:(\d+):/);
  if (!m) return void 0;
  const start = (m.index ?? 0) + m[0].length;
  const n = parseInt(m[1], 10);
  if (!Number.isFinite(n) || n < 0 || n > 1e3) return void 0;
  return decodeXmlEntities(fieldBeginXml.slice(start, start + n));
}
function regionText(inner) {
  return decodeXmlEntities(
    inner.replace(/<(?:[A-Za-z0-9_]+:)?(?:lineBreak|br)\b[^>]*\/?>/g, "\n").replace(/<(?:[A-Za-z0-9_]+:)?tab\b[^>]*\/?>/g, "	").replace(/<[^>]+>/g, "")
  );
}
function scanClickHereRegions(xml) {
  const regions = [];
  FIELD_BEGIN_RE.lastIndex = 0;
  let m;
  let lastEnd = -1;
  while ((m = FIELD_BEGIN_RE.exec(xml)) !== null) {
    const prefix = m[1] ?? "";
    const attrs = m[2];
    const selfClosed = m[3] === "/";
    if ((attrOf(attrs, "type") ?? "").toUpperCase() !== "CLICK_HERE") continue;
    const name = attrOf(attrs, "name");
    if (name === void 0) continue;
    const id = attrOf(attrs, "id");
    let beginElemEnd;
    if (selfClosed) {
      beginElemEnd = FIELD_BEGIN_RE.lastIndex;
    } else {
      const closeTag = `</${prefix}fieldBegin>`;
      const ci = xml.indexOf(closeTag, FIELD_BEGIN_RE.lastIndex);
      if (ci < 0) continue;
      beginElemEnd = ci + closeTag.length;
    }
    const fieldBeginXml = xml.slice(m.index, beginElemEnd);
    const ctrlClose = `</${prefix}ctrl>`;
    let start = beginElemEnd;
    let wrapped = false;
    if (xml.startsWith(ctrlClose, beginElemEnd)) {
      start = beginElemEnd + ctrlClose.length;
      wrapped = true;
    }
    const feRe = new RegExp(`<${prefix}fieldEnd\\b[^>]*>`, "g");
    feRe.lastIndex = start;
    let end = -1;
    let fe;
    while ((fe = feRe.exec(xml)) !== null) {
      const ref = attrOf(fe[0], "beginIDRef");
      if (id !== void 0 && ref !== void 0 && ref !== id) continue;
      end = fe.index;
      break;
    }
    if (end < 0) continue;
    const ctrlOpen = `<${prefix}ctrl>`;
    if (wrapped && xml.slice(end - ctrlOpen.length, end) === ctrlOpen) {
      end -= ctrlOpen.length;
    }
    if (start > end) continue;
    if (start < lastEnd) continue;
    lastEnd = end;
    regions.push({
      name: decodeXmlEntities(name),
      placeholder: extractPlaceholder(fieldBeginXml),
      start,
      end,
      prefix,
      beginTagStart: m.index,
      beginTagEnd: m.index + m[0].length
    });
  }
  return regions;
}
function valueXml(value, prefix) {
  if (value === "") return "";
  const lines = value.split("\n").map(escapeXmlText);
  return `<${prefix}t>${lines.join(`<${prefix}lineBreak/>`)}</${prefix}t>`;
}
function regionFillSplices(xml, region, value) {
  const out = [];
  if (value !== "") {
    const tag = xml.slice(region.beginTagStart, region.beginTagEnd);
    if (attrOf(tag, "dirty") !== "1") {
      const dirtyTag = /\sdirty="[^"]*"/.test(tag) ? tag.replace(/(\sdirty=")[^"]*"/, (_, head) => head + '1"') : tag.replace(/(\/?>)$/, ' dirty="1"$1');
      out.push({ start: region.beginTagStart, end: region.beginTagEnd, replacement: dirtyTag });
    }
  }
  const replacement = valueXml(value, region.prefix);
  if (xml.slice(region.start, region.end) !== replacement) out.push({ start: region.start, end: region.end, replacement });
  return out;
}
function clickHereEditSplices(para, xml, origPlain, newPlain) {
  const paraEnd = findElementEnd(xml, para.start);
  if (paraEnd < 0) return null;
  const isGuide = (r) => {
    if (r.placeholder === void 0 || attrOf(xml.slice(r.beginTagStart, r.beginTagEnd), "dirty") === "1") return false;
    const v = regionText(xml.slice(r.start, r.end));
    return v === r.placeholder || v.trimEnd() === r.placeholder;
  };
  const guides = scanClickHereRegions(xml.slice(para.start, paraEnd)).map((r) => ({ ...r, start: r.start + para.start, end: r.end + para.start, beginTagStart: r.beginTagStart + para.start, beginTagEnd: r.beginTagEnd + para.start })).filter(isGuide);
  if (!guides.length) return null;
  let visible = "";
  const visAt = /* @__PURE__ */ new Map();
  for (const t of para.tRanges) {
    if (t.selfClosing) continue;
    const g = guides.find((r) => t.contentStart >= r.start && t.contentEnd <= r.end);
    if (g) {
      if (!visAt.has(g)) visAt.set(g, visible.length);
      continue;
    }
    const raw = xml.slice(t.contentStart, t.contentEnd);
    if (/[<&]/.test(raw)) return null;
    visible += raw;
  }
  const pos = alignToRaw(visible, origPlain);
  const { p, s } = commonEnds(origPlain, newPlain);
  const inserted = newPlain.slice(p, newPlain.length - s);
  if (!pos || origPlain.length - s !== p || !inserted.trim()) return null;
  const at = p < pos.length ? pos[p] : pos.length ? pos[pos.length - 1] + 1 : 0;
  for (const [g, vis] of visAt) {
    if (visible.slice(Math.min(at, vis), Math.max(at, vis)).trim()) continue;
    return regionFillSplices(xml, g, /\s$/.test(visible.slice(0, vis)) ? inserted.trimStart() : inserted);
  }
  return null;
}
function fillClickHereInXml(xml, cursor, blockedLabels) {
  const filled = [];
  const matchedKeys = /* @__PURE__ */ new Set();
  const splices = [];
  for (const region of scanClickHereRegions(xml)) {
    const key2 = normalizeLabel(region.name);
    if (!key2 || blockedLabels?.has(key2)) continue;
    if (!cursor.has(key2)) continue;
    const value = cursor.consume(key2);
    if (value === void 0) continue;
    matchedKeys.add(key2);
    filled.push({ label: region.name, value, row: -1, col: -1, key: key2, source: "clickhere" });
    splices.push(...regionFillSplices(xml, region, value));
  }
  const changedAt = [];
  let delta = 0;
  for (const s of [...splices].sort((a, b) => a.start - b.start)) {
    changedAt.push(s.start + delta);
    delta += s.replacement.length - (s.end - s.start);
  }
  return {
    xml: splices.length > 0 ? applySplices(xml, splices) : null,
    filled,
    matchedKeys,
    changedAt
  };
}
async function extractClickHereFields(hwpxBuffer) {
  precheckZipSize(hwpxBuffer);
  const zip = await JSZip3.loadAsync(hwpxBuffer);
  const sectionPaths = Object.keys(zip.files).filter((name) => /[Ss]ection\d+\.xml$/i.test(name)).sort();
  const fields = [];
  for (let si = 0; si < sectionPaths.length; si++) {
    const xml = await readZipEntry(zip.file(sectionPaths[si]), "text");
    for (const r of scanClickHereRegions(xml)) {
      fields.push({
        name: r.name,
        ...r.placeholder !== void 0 ? { placeholder: r.placeholder } : {},
        value: regionText(xml.slice(r.start, r.end)),
        section: si
      });
    }
  }
  return fields;
}

// src/roundtrip/hwp5-patch.ts
import { deflateRawSync } from "./node-shims.js";
import { createRequire } from "./node-shims.js";

// src/roundtrip/patcher.ts
import JSZip4 from "./jszip.esm.mjs";

// src/roundtrip/integrity.ts
import { inflateRawSync } from "./node-shims.js";
var LINESEG_RE = /<(\w+:)?linesegarray\b[^>]*?(?:\/>|>[\s\S]*?<\/\1linesegarray>)/g;
var TAG_RE = /<[^>]+>/g;
var sameBytes = (a, b) => Buffer.compare(a, b) === 0;
function xmlError(xml) {
  let error = null;
  try {
    new DOMParser({ onError: (level, msg2) => {
      if (level !== "warning" && !error) error = String(msg2);
    } }).parseFromString(xml, "text/xml");
  } catch (e) {
    error ??= e instanceof Error ? e.message : String(e);
  }
  return error;
}
var textOnly = (xml, s) => !s.replacement.includes("<") && !xml.slice(s.start, s.end).includes("<");
function checkPatchIntegrity(original, patched, replacements, sections) {
  const issues = [];
  const a = readZipEntries(original), b = readZipEntries(patched);
  const names = (m) => [...m.keys()].join("\n");
  if (names(a) !== names(b)) issues.push("ZIP \uC5D4\uD2B8\uB9AC \uBAA9\uB85D\xB7\uC21C\uC11C\uAC00 \uC6D0\uBCF8\uACFC \uB2E4\uB984");
  for (const [name, entry] of a) {
    if (replacements.has(name)) continue;
    const out = b.get(name);
    if (!out || out.method !== entry.method || !sameBytes(out.compData, entry.compData)) issues.push(`\uAD50\uCCB4\uD558\uC9C0 \uC54A\uC740 \uC5D4\uD2B8\uB9AC\uC758 \uBC14\uC774\uD2B8\uAC00 \uBC14\uB01C: ${name}`);
  }
  const decoder = new TextDecoder();
  const originalText = (name) => {
    const e = a.get(name);
    if (!e) return null;
    try {
      return decoder.decode(e.method === 8 ? inflateRawSync(e.compData, { maxOutputLength: 256 * 1024 * 1024 }) : e.compData);
    } catch {
      return null;
    }
  };
  for (const [name, data] of replacements) {
    if (!/\.xml$/i.test(name)) continue;
    const err = xmlError(decoder.decode(data));
    const before = originalText(name);
    if (err && before !== null && !xmlError(before)) issues.push(`\uAD50\uCCB4\uD55C XML \uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC74C: ${name} \u2014 ${err.split("\n")[0]}`);
  }
  for (const { name, xml, splices } of sections) {
    if (!splices.every((s) => textOnly(xml, s))) continue;
    const data = replacements.get(name);
    if (!data) continue;
    const tags = (x) => (x.replace(LINESEG_RE, "").match(TAG_RE) ?? []).join("");
    if (tags(xml) !== tags(decoder.decode(data))) issues.push(`\uAE00\uB9CC \uACE0\uCE5C \uC139\uC158\uC758 \uD0DC\uADF8\xB7\uC18D\uC131\uC774 \uBC14\uB01C: ${name}`);
  }
  return issues;
}

// src/roundtrip/table-rows.ts
var ROW_OBJECT_RE = /<(?:[A-Za-z0-9_]+:)?(?:tbl|pic|equation|ole|container|shape|drawingObject|drawText|video|chart|fieldBegin|fieldEnd|ctrl)\b/;
var TAG_AT_RE = /<[A-Za-z0-9_:]+(?:"[^"]*"|'[^']*'|[^>"'])*>/y;
function patchTableRows(input) {
  const { table, scanTable, ctx, skip, origKeys, editedKeys } = input;
  const xml = ctx.scans[scanTable.sectionIndex]?.xml;
  if (!xml) return skip("\uC139\uC158 XML \uB9E4\uD551 \uC2E4\uD328");
  const numRows = table.rows;
  if (origKeys.length !== numRows) return skip("\uD45C \uD589 \uC88C\uD45C \uBD88\uC77C\uCE58 \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  if (scanTable.rows.length !== numRows || scanTable.rowRanges.length !== numRows) {
    return skip("\uD45C \uD589 \uAD6C\uC870 \uC88C\uD45C \uBD88\uC77C\uCE58 (\uBE48 \uD589/\uBCD1\uD569 \uC18C\uC2E4) \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  for (let r = 0; r < numRows; r++) {
    if (scanTable.rows[r].some((c) => c.rowAddr !== r)) {
      return skip("\uD589 \uC8FC\uC18C \uBE44\uC5F0\uC18D \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
    }
  }
  const allCells = scanTable.rows.flat();
  const explicitAddr = (c) => !!c.addrTagRange && /\browAddr\s*=\s*"/.test(xml.slice(c.addrTagRange.start, c.addrTagRange.end));
  const explicitCount = allCells.filter(explicitAddr).length;
  if (explicitCount !== 0 && explicitCount !== allCells.length) {
    return skip("\uC140 \uC8FC\uC18C(cellAddr) \uD45C\uAE30 \uD63C\uC7AC \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  const hasExplicitAddr = explicitCount > 0;
  const pairs = pairChangedRuns(alignUnits(origKeys, editedKeys));
  const seq = [];
  let lastOrig = -1;
  for (const [oi, ei] of pairs) {
    if (oi !== null && ei !== null) {
      seq.push({ kind: "keep", oi, ei });
      lastOrig = oi;
    } else if (oi !== null) {
      seq.push({ kind: "del", oi });
      lastOrig = oi;
    } else if (ei !== null) seq.push({ kind: "ins", ei, insertAt: lastOrig + 1 });
  }
  const dels = seq.filter((e) => e.kind === "del");
  const inss = seq.filter((e) => e.kind === "ins");
  const keeps = seq.filter((e) => e.kind === "keep");
  if (dels.length === 0 && inss.length === 0) {
    return skip("\uD45C \uD589 \uC815\uB82C \uC2E4\uD328 \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  if (keeps.length + inss.length === 0) return skip("\uBAA8\uB4E0 \uD589 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0");
  if (keeps.length === 0) return skip("\uD589 \uC804\uBA74 \uAD50\uCCB4 \u2014 \uC11C\uC2DD \uAE30\uC900 \uD589\uC774 \uC5C6\uC5B4 \uBBF8\uC9C0\uC6D0");
  const spans = allCells.filter((c) => (c.rowSpan ?? 1) > 1);
  for (const d of dels) {
    if (spans.some((s) => s.rowAddr <= d.oi && s.rowAddr + s.rowSpan > d.oi)) {
      return skip(`\uD45C ${d.oi + 1}\uD589 \uC0AD\uC81C\uAC00 \uC138\uB85C \uBCD1\uD569\uACFC \uACB9\uCE68 \u2014 \uBBF8\uC9C0\uC6D0`);
    }
  }
  for (const ins of inss) {
    const p = ins.insertAt;
    if (spans.some((s) => s.rowAddr < p && s.rowAddr + s.rowSpan > p)) {
      return skip("\uD589 \uC0BD\uC785 \uC704\uCE58\uAC00 \uC138\uB85C \uBCD1\uD569 \uB0B4\uBD80 \u2014 \uBBF8\uC9C0\uC6D0");
    }
  }
  for (const d of dels) {
    const rr = scanTable.rowRanges[d.oi];
    if (ROW_OBJECT_RE.test(xml.slice(rr.start, rr.end))) {
      return skip(`\uD45C ${d.oi + 1}\uD589\uC5D0 \uAC1C\uCCB4(\uC911\uCCA9\uD45C/\uC774\uBBF8\uC9C0/\uD544\uB4DC) \uD3EC\uD568 \u2014 \uD589 \uC0AD\uC81C \uBBF8\uC9C0\uC6D0`);
    }
  }
  const keptSet = new Set(keeps.map((k) => k.oi));
  const insertPlans = [];
  for (const ins of inss) {
    const p = ins.insertAt;
    const kept = [...keptSet].sort((a, b) => a - b);
    let template = -1;
    for (const k of kept) {
      if (k < p) template = k;
    }
    if (template <= 0 && p >= 1) {
      const following = kept.find((k) => k >= 1);
      if (following !== void 0) template = following;
    }
    if (template < 0) template = kept[0];
    const cells = input.editedCells(ins.ei);
    if (!cells) return skip("\uC0BD\uC785 \uD589\uC5D0 \uC774\uBBF8\uC9C0/\uC911\uCCA9\uD45C \uD3EC\uD568 \u2014 \uD589 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0");
    for (const cell of cells) {
      const unstable = cell.lines.find((l) => sanitizeText(l) !== l);
      if (unstable !== void 0) return skip("\uC0BD\uC785 \uD589\uC5D0 \uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uBBF8\uC9C0\uC6D0");
    }
    const tmplCells = scanTable.rows[template];
    const rr = scanTable.rowRanges[template];
    if (ROW_OBJECT_RE.test(xml.slice(rr.start, rr.end))) {
      return skip("\uC11C\uC2DD \uAE30\uC900 \uD589\uC5D0 \uAC1C\uCCB4(\uC911\uCCA9\uD45C/\uC774\uBBF8\uC9C0/\uD544\uB4DC) \uD3EC\uD568 \u2014 \uD589 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0");
    }
    if (tmplCells.some((c) => c.rowSpan > 1)) return skip("\uC11C\uC2DD \uAE30\uC900 \uD589\uC5D0 \uC138\uB85C \uBCD1\uD569 \u2014 \uD589 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0");
    const tmplWidth = tmplCells.reduce((s, c) => s + c.colSpan, 0);
    if (tmplWidth !== table.cols) return skip("\uC11C\uC2DD \uAE30\uC900 \uD589\uC774 \uACA9\uC790 \uC804\uCCB4\uB97C \uB36E\uC9C0 \uC54A\uC74C \u2014 \uD589 \uCD94\uAC00 \uBBF8\uC9C0\uC6D0");
    if (cells.length !== tmplCells.length) {
      return skip(`\uC0BD\uC785 \uD589 \uC140 \uC218(${cells.length}) \u2260 \uAE30\uC900 \uD589 \uC140 \uC218(${tmplCells.length}) \u2014 \uBBF8\uC9C0\uC6D0`);
    }
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].rowSpan !== 1 || cells[i].colSpan !== tmplCells[i].colSpan) {
        return skip("\uC0BD\uC785 \uD589 \uBCD1\uD569 \uAD6C\uC870\uAC00 \uAE30\uC900 \uD589\uACFC \uB2E4\uB984 \u2014 \uBBF8\uC9C0\uC6D0");
      }
    }
    insertPlans.push({ entry: ins, template, cells });
  }
  const net = inss.length - dels.length;
  TAG_AT_RE.lastIndex = scanTable.start;
  const tblOpen = TAG_AT_RE.exec(xml);
  if (!tblOpen || tblOpen.index !== scanTable.start) return skip("\uD45C \uC5EC\uB294 \uD0DC\uADF8 \uD574\uC11D \uC2E4\uD328");
  const rowCntM = tblOpen[0].match(/\browCnt\s*=\s*"(\d+)"/);
  if (!rowCntM || rowCntM.index === void 0) return skip("\uD45C rowCnt \uC18D\uC131 \uC5C6\uC74C \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  if (parseInt(rowCntM[1], 10) !== numRows) return skip("rowCnt\uC640 \uC2E4\uC81C \uD589 \uC218 \uBD88\uC77C\uCE58 \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  const finalIndex = /* @__PURE__ */ new Map();
  {
    let fi = 0;
    for (const e of seq) {
      if (e.kind !== "del") finalIndex.set(e, fi++);
    }
  }
  const splices = [];
  let applied = 0;
  for (const d of dels) {
    const rr = scanTable.rowRanges[d.oi];
    splices.push({ start: rr.start, end: rr.end, replacement: "" });
    applied++;
  }
  const fragmentsByAnchor = /* @__PURE__ */ new Map();
  let heightDelta = 0;
  const lastFinal = numRows + net - 1;
  const borders = ctx.borders ? rowBorders(xml, scanTable, ctx.borders) : null;
  for (const plan of insertPlans) {
    const finalRow = finalIndex.get(plan.entry);
    let fragment = buildRowFragment(xml, scanTable, plan.template, plan.cells, finalRow, hasExplicitAddr, ctx);
    if (fragment === null) return skip("\uD589 \uBCF5\uC81C \uC2E4\uD328 (\uC140 \uBB38\uB2E8 \uAD6C\uC870 \uBBF8\uC9C0\uC6D0)");
    if (borders) fragment = borders.inserted(fragment, plan.template, finalRow === lastFinal);
    const p = plan.entry.insertAt;
    const anchor = p === 0 ? scanTable.rowRanges[0].start : scanTable.rowRanges[p - 1].end;
    let list = fragmentsByAnchor.get(anchor);
    if (!list) fragmentsByAnchor.set(anchor, list = []);
    list.push(fragment);
    heightDelta += rowHeightOf(fragment);
    applied++;
  }
  for (const [anchor, fragments] of fragmentsByAnchor) {
    splices.push({ start: anchor, end: anchor, replacement: fragments.join("") });
  }
  for (const d of dels) {
    const rr = scanTable.rowRanges[d.oi];
    heightDelta -= rowHeightOf(xml.slice(rr.start, rr.end));
  }
  const origLast = keeps.find((k) => k.oi === numRows - 1);
  if (borders && origLast && finalIndex.get(origLast) !== lastFinal) splices.push(...borders.unlast(numRows - 1));
  if (hasExplicitAddr) {
    for (const k of keeps) {
      const fi = finalIndex.get(k);
      if (fi === k.oi) continue;
      for (const cell of scanTable.rows[k.oi]) {
        const sp = rowAddrRewrite(xml, cell, fi);
        if (sp) splices.push(sp);
      }
    }
  }
  {
    const valStart = scanTable.start + rowCntM.index + rowCntM[0].indexOf('"') + 1;
    splices.push({ start: valStart, end: valStart + rowCntM[1].length, replacement: String(numRows + net) });
  }
  if (heightDelta !== 0) {
    const sp = tableSzHeightSplice(xml, scanTable, tblOpen[0].length, heightDelta);
    if (sp) splices.push(sp);
  }
  ctx.sectionSplices[scanTable.sectionIndex].push(...splices);
  for (const k of keeps) {
    if (origKeys[k.oi] !== editedKeys[k.ei]) applied += input.patchMatched(k.oi, k.ei);
  }
  return applied;
}
function pairChangedRuns(pairs) {
  const out = [];
  let dels = [], inss = [];
  const flush = () => {
    const n = Math.min(dels.length, inss.length);
    for (let i = 0; i < n; i++) out.push([dels[i], inss[i]]);
    for (const oi of dels.slice(n)) out.push([oi, null]);
    for (const ei of inss.slice(n)) out.push([null, ei]);
    dels = [];
    inss = [];
  };
  for (const [oi, ei] of pairs) {
    if (oi !== null && ei !== null) {
      flush();
      out.push([oi, ei]);
    } else if (oi !== null) dels.push(oi);
    else if (ei !== null) inss.push(ei);
  }
  flush();
  return out;
}
var FRAG_OPEN = "<hp:tbl>";
var FRAG_CLOSE = "</hp:tbl>";
function buildRowFragment(xml, scanTable, template, cells, finalRow, hasExplicitAddr, ctx) {
  const rr = scanTable.rowRanges[template];
  const wrapped = FRAG_OPEN + xml.slice(rr.start, rr.end) + FRAG_CLOSE;
  const scan = scanSectionXml(wrapped, 0);
  const row = scan.tables[0]?.rows[0];
  if (!row || row.length !== cells.length) return null;
  const splices = allLinesegRemovalSplices(wrapped);
  for (let i = 0; i < cells.length; i++) {
    const paras = row[i].paragraphs;
    let lines = cells[i].lines;
    if (lines.length > 0 && paras.length === 0) return null;
    if (lines.length > paras.length) {
      lines = [...lines.slice(0, paras.length - 1), lines.slice(paras.length - 1).join(" ")];
      ctx.skipped.push({ reason: "\uC0BD\uC785 \uD589 \uC140\uC758 \uC904 \uC218\uAC00 \uBB38\uB2E8 \uC218 \uCD08\uACFC \u2014 \uB9C8\uC9C0\uB9C9 \uBB38\uB2E8\uC5D0 \uBCD1\uD569 \uC801\uC6A9", after: summarize(cells[i].lines.join(" ")), partial: true });
    }
    for (let p = 0; p < paras.length; p++) {
      const sp = buildParagraphSplices(paras[p], lines[p] ?? "", wrapped);
      if (sp === null) return null;
      splices.push(...sp);
    }
    if (hasExplicitAddr) {
      const sp = rowAddrRewrite(wrapped, row[i], finalRow);
      if (sp) splices.push(sp);
    }
  }
  const patched = applySplices(wrapped, splices);
  return patched.slice(FRAG_OPEN.length, patched.length - FRAG_CLOSE.length);
}
function rowAddrRewrite(xml, cell, newRow) {
  if (!cell.addrTagRange) return null;
  const tag = xml.slice(cell.addrTagRange.start, cell.addrTagRange.end);
  const m = tag.match(/\browAddr\s*=\s*"(\d+)"/);
  if (!m || m.index === void 0) return null;
  if (parseInt(m[1], 10) === newRow) return null;
  const valStart = cell.addrTagRange.start + m.index + m[0].indexOf('"') + 1;
  return { start: valStart, end: valStart + m[1].length, replacement: String(newRow) };
}
function rowHeightOf(fragment) {
  let max = 0;
  for (const m of fragment.matchAll(/<(?:[A-Za-z0-9_]+:)?cellSz\b(?:"[^"]*"|'[^']*'|[^>"'])*>/g)) {
    const h = m[0].match(/\bheight\s*=\s*"(\d+)"/);
    if (h) max = Math.max(max, parseInt(h[1], 10));
  }
  return max;
}
function tableSzHeightSplice(xml, scanTable, tblOpenLen, delta) {
  const from = scanTable.start + tblOpenLen;
  const to = scanTable.rowRanges[0]?.start ?? from;
  const slice = xml.slice(from, to);
  const szM = slice.match(/<(?:[A-Za-z0-9_]+:)?sz\b(?:"[^"]*"|'[^']*'|[^>"'])*>/);
  if (!szM || szM.index === void 0) return null;
  const hM = szM[0].match(/\bheight\s*=\s*"(\d+)"/);
  if (!hM || hM.index === void 0) return null;
  const oldH = parseInt(hM[1], 10);
  const newH = Math.max(0, oldH + delta);
  const valStart = from + szM.index + hM.index + hM[0].indexOf('"') + 1;
  return { start: valStart, end: valStart + hM[1].length, replacement: String(newH) };
}
var TC_BF_RE = /<hp:tc\b[^>]*?\bborderFillIDRef="(\d+)"/g;
function cellBorderRefs(rowXml) {
  const out = [];
  for (const m of rowXml.matchAll(TC_BF_RE)) out.push({ id: +m[1], at: m.index + m[0].length - m[1].length - 1, len: m[1].length });
  return out;
}
function rowBorders(xml, scanTable, borders) {
  const rows = scanTable.rowRanges.map((rr) => xml.slice(rr.start, rr.end));
  const refs = rows.map((r) => ROW_OBJECT_RE.test(r) ? null : cellBorderRefs(r));
  const last = rows.length - 1;
  const inner = (template, ci) => {
    const n = refs[template]?.length ?? 0;
    for (let r = 2; r < rows.length; r++) {
      const id = refs[r]?.length === n ? refs[r][ci].id : void 0;
      const top = id !== void 0 ? borders.sides(id)?.top : void 0;
      if (top) return top;
    }
    const own = borders.sides(refs[template][ci].id);
    if (!own) return void 0;
    if (template < last) return own.bottom;
    return n < 2 ? void 0 : ci < n - 1 ? own.right : own.left;
  };
  return {
    inserted(fragment, template, isLast) {
      const tmpl = refs[template];
      const cells = cellBorderRefs(fragment);
      if (!tmpl || cells.length !== tmpl.length) return fragment;
      let out = fragment;
      for (let ci = cells.length - 1; ci >= 0; ci--) {
        const h = inner(template, ci);
        if (!h) continue;
        const outer = isLast ? (refs[last]?.length === cells.length ? borders.sides(refs[last][ci].id)?.bottom : void 0) ?? h : h;
        const id = borders.variant(cells[ci].id, { top: h, bottom: outer });
        out = out.slice(0, cells[ci].at) + id + out.slice(cells[ci].at + cells[ci].len);
      }
      return out;
    },
    unlast(row) {
      const own = refs[row];
      if (!own) return [];
      const base = scanTable.rowRanges[row].start;
      return own.flatMap((c, ci) => {
        const h = inner(row, ci);
        const id = h ? borders.variant(c.id, { bottom: h }) : c.id;
        return id === c.id ? [] : [{ start: base + c.at, end: base + c.at + c.len, replacement: String(id) }];
      });
    }
  };
}

// src/roundtrip/embedded-line-patch.ts
function buildEmbeddedLineSplices(para, xml, newLines) {
  const tokens = [];
  let text = "";
  for (const range of para.tRanges) {
    if (range.selfClosing) continue;
    const raw = xml.slice(range.contentStart, range.contentEnd);
    if (raw.includes("<")) return null;
    const base = text.length;
    let cursor = 0;
    for (const match of raw.matchAll(/&(?:lt|gt|amp|quot|apos|#(?:[0-9]+|x[0-9a-fA-F]+));|[^&]/gu)) {
      const decoded = decodeXmlEntities(match[0]);
      if (match.index !== cursor || decoded === match[0] && match[0].startsWith("&")) return null;
      cursor += match[0].length;
      tokens.push({
        from: text.length,
        to: text.length + decoded.length,
        start: range.contentStart + match.index,
        end: range.contentStart + match.index + match[0].length
      });
      text += decoded;
    }
    if (cursor !== raw.length || decodeXmlEntities(raw) !== text.slice(base)) return null;
  }
  if (text !== para.text || !/[\r\n]/.test(text) || /<br\s*\/?\s*>/i.test(text)) return null;
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length !== newLines.length || lines.some((line) => !line.trim() || sanitizeText(line) !== line.trim())) return null;
  const splices = [];
  let offset = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const orig = line.trim();
    const next = newLines[i];
    if (sanitizeText(next) !== next || /[\r\n]/.test(next) || /[\uD800-\uDFFF]/u.test(next) || decodeXmlEntities(escapeXmlText(next)) !== next) return null;
    let prefix = 0;
    while (prefix < orig.length && prefix < next.length && orig[prefix] === next[prefix]) prefix++;
    if (prefix > 0 && /[\uD800-\uDBFF]/.test(orig[prefix - 1]) && /[\uDC00-\uDFFF]/.test(orig[prefix] ?? "")) prefix--;
    let suffix = 0;
    while (suffix < orig.length - prefix && suffix < next.length - prefix && orig[orig.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++;
    if (suffix > 0 && /[\uDC00-\uDFFF]/.test(orig[orig.length - suffix]) && /[\uD800-\uDBFF]/.test(orig[orig.length - suffix - 1] ?? "")) suffix--;
    if (orig !== next) {
      const start = offset + line.length - line.trimStart().length + prefix;
      const end = offset + line.length - line.trimStart().length + orig.length - suffix;
      const replacement = escapeXmlText(next.slice(prefix, next.length - suffix));
      if (tokens.some((t) => t.from < start && start < t.to || t.from < end && end < t.to)) return null;
      if (start === end) {
        const token = tokens.find((t) => t.from === start) ?? tokens.find((t) => t.to === start);
        if (!token) return null;
        const at = token.from === start ? token.start : token.end;
        splices.push({ start: at, end: at, replacement });
      } else {
        let placed = false;
        for (const token of tokens) {
          if (token.to <= start || token.from >= end) continue;
          const previous = splices[splices.length - 1];
          if (placed && previous.end === token.start) previous.end = token.end;
          else splices.push({ start: token.start, end: token.end, replacement: placed ? "" : replacement });
          placed = true;
        }
        if (!placed) return null;
      }
    }
    offset += line.length;
    offset += text.slice(offset).match(/^(?:\r\n|\r|\n)/)?.[0].length ?? 0;
  }
  return splices;
}

// src/roundtrip/table-patch.ts
function patchGfmTable(table, scanTable, orig, edited, ctx, skip) {
  const replica = replicateGfmTable(table);
  if (!replica) return skip("\uD45C \uB80C\uB354 \uACBD\uB85C \uC2DD\uBCC4 \uC2E4\uD328");
  const origRows = parseGfmTable(orig.lines);
  const editedRows = parseGfmTable(edited.lines);
  if (replica.length !== origRows.length || replica.some((row, r) => row.length !== origRows[r].length || row.some((c, j) => c.text !== origRows[r][j]))) {
    return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
  }
  if (editedRows.length !== origRows.length) {
    return patchGfmTableRows(table, scanTable, origRows, editedRows, replica, ctx, skip);
  }
  let applied = 0;
  for (let r = 0; r < origRows.length; r++) {
    applied += patchGfmRowPair(table, scanTable, origRows, editedRows, replica, r, r, ctx, skip);
  }
  return applied;
}
function patchGfmRowPair(table, scanTable, origRows, editedRows, replica, r, er, ctx, skip) {
  if (editedRows[er].length !== origRows[r].length) {
    skip(`\uD45C ${r + 1}\uD589 \uC5F4 \uC218 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0`);
    return 0;
  }
  let applied = 0;
  for (let c = 0; c < origRows[r].length; c++) {
    if (origRows[r][c] === editedRows[er][c]) continue;
    const { gridR, gridC } = replica[r][c];
    const origTokens = extractCellTokens(origRows[r][c]);
    const editedTokens = extractCellTokens(editedRows[er][c]);
    if (origTokens !== editedTokens) {
      skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
      continue;
    }
    const newLines = gfmCellLines(editedRows[er][c]);
    const origLines = gfmCellLines(origRows[r][c]);
    const n = applyCellEdit(table, scanTable, gridR, gridC, newLines, ctx, origRows[r][c], editedRows[er][c], origLines.length);
    if (n > 0 && origTokens) {
      ctx.skipped.push({
        reason: "\uC140 \uB0B4 \uC774\uBBF8\uC9C0\xB7\uD14D\uC2A4\uD2B8 \uD63C\uC7AC \u2014 \uD14D\uC2A4\uD2B8\uB9CC \uC801\uC6A9 (\uC774\uBBF8\uC9C0 \uC778\uC811 \uBC30\uCE58\uB294 <br> \uBD84\uB9AC\uB85C \uC7AC\uD604\uB428)",
        before: summarize(origRows[r][c]),
        after: summarize(editedRows[er][c]),
        partial: true
      });
    }
    applied += n;
  }
  return applied;
}
function gfmCellLines(md) {
  return stripCellTokens(md).split(/(?<!\\)<br\s*\/?>/i).map((l) => styledInline(l).plain.trim()).filter(Boolean);
}
function cellStyledLines(md) {
  return md.split(/\n|(?<!\\)<br\s*\/?>/i).map((l) => styledInline(stripCellTokens(l))).filter((l) => l.plain.trim());
}
function cellEmphasisMissed(b, a, style, applied) {
  if (!b || !a || b.segs.length === a.segs.length && b.flags.every((f, k) => f === a.flags[k])) return false;
  return !applied || !style || !!style.missed || restyledKept(b, a, b.plain, a.plain);
}
var EMPHASIS_NOTE = "\uAC15\uC870(\uAD75\uAC8C\xB7\uBC11\uC904 \uB4F1) \uCD94\uAC00\xB7\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0: \uAE00\uB9CC \uC801\uC6A9, \uC6D0\uBB38 \uAE00\uC790 \uBAA8\uC591 \uC720\uC9C0";
function patchGfmTableRows(table, scanTable, origRows, editedRows, replica, ctx, skip) {
  if (replica.length !== table.rows || replica.some((row, r) => row.some((c) => c.gridR !== r))) {
    return skip("\uD45C \uB80C\uB354 \uD589\uACFC \uACA9\uC790 \uD589 \uBD88\uC77C\uCE58 (\uBE48 \uD589/\uBCD1\uD569) \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  if (table.cells.some((row) => row.some((c) => c && (c.colSpan > 1 || c.rowSpan > 1)))) {
    return skip("\uBCD1\uD569 \uC140 \uD45C \u2014 GFM \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  if (!gfmRenderStable(editedRows, table.cols)) {
    return skip("\uD589 \uBCC0\uACBD \uACB0\uACFC\uAC00 \uD45C \uB80C\uB354\uC5D0\uC11C \uBCC0\uD615\uB428 (\uBE48 \uD589/\uCCAB \uC5F4 \uC804\uD30C/\uC5F4 \uC218 \uBD88\uC77C\uCE58) \u2014 \uBBF8\uC9C0\uC6D0");
  }
  const key2 = (row) => row.join("\0");
  return patchTableRows({
    table,
    scanTable,
    ctx,
    skip,
    origKeys: origRows.map(key2),
    editedKeys: editedRows.map(key2),
    editedCells: (ei) => {
      const cells = [];
      for (const cellMd of editedRows[ei]) {
        if (extractCellTokens(cellMd)) return null;
        const lines = gfmCellLines(cellMd);
        cells.push({ lines, colSpan: 1, rowSpan: 1 });
      }
      return cells;
    },
    patchMatched: (oi, ei) => patchGfmRowPair(table, scanTable, origRows, editedRows, replica, oi, ei, ctx, skip)
  });
}
function gfmRenderStable(editedRows, cols) {
  const sim = {
    rows: editedRows.length,
    cols,
    hasHeader: editedRows.length > 1,
    cells: editedRows.map((row) => {
      const padded = row.length < cols ? [...row, ...Array(cols - row.length).fill("")] : row;
      return padded.map((md) => ({ text: unescapeGfmCell(md), colSpan: 1, rowSpan: 1 }));
    })
  };
  const replica = replicateGfmTable(sim);
  if (!replica || replica.length !== editedRows.length) return false;
  return replica.every((row, r) => row.length === editedRows[r].length && row.every((c, j) => c.text === editedRows[r][j]));
}
function patchHtmlTable(table, scanTable, orig, edited, ctx, skip) {
  return patchHtmlTableRaw(table, scanTable, orig.raw, edited.raw, ctx, skip, 0);
}
function patchHtmlTableRaw(table, scanTable, origRaw, editedRaw, ctx, skip, depth) {
  if (depth > 8) return skip("\uC911\uCCA9\uD45C \uAE4A\uC774 \uCD08\uACFC");
  if (replicateTableToHtml(table) !== origRaw) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
  const replica = replicateHtmlTable(table);
  const origRows = parseHtmlTable(origRaw);
  if (!origRows || origRows.length !== replica.length || origRows.some((r, i) => r.cells.length !== replica[i].cells.length || r.cells.some((c, j) => c.inner !== replica[i].cells[j].inner))) {
    return skip("\uC140 \uACBD\uACC4 \uBAA8\uD638 (\uB9AC\uD130\uB7F4 \uD0DC\uADF8 \uC758\uC2EC) \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
  }
  const editedRows = parseHtmlTable(editedRaw);
  if (!editedRows) return skip("\uD3B8\uC9D1\uB41C HTML \uD45C \uD30C\uC2F1 \uC2E4\uD328");
  if (editedRows.length !== replica.length) {
    return patchHtmlTableRows(table, scanTable, replica, editedRows, ctx, skip, depth);
  }
  let applied = 0;
  for (let r = 0; r < replica.length; r++) {
    applied += patchHtmlRowPair(table, scanTable, replica, editedRows, r, r, ctx, skip, depth);
  }
  return applied;
}
function patchHtmlRowPair(table, scanTable, replica, editedRows, r, er, ctx, skip, depth) {
  if (editedRows[er].cells.length !== replica[r].cells.length) {
    skip(`\uD45C ${r + 1}\uD589 \uC140 \uC218 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0`);
    return 0;
  }
  let applied = 0;
  for (let c = 0; c < replica[r].cells.length; c++) {
    const oc = replica[r].cells[c];
    const ec = editedRows[er].cells[c];
    if (oc.colSpan !== ec.colSpan || oc.rowSpan !== ec.rowSpan) {
      skip(`\uC140 \uBCD1\uD569(colspan/rowspan) \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0`);
      continue;
    }
    if (oc.inner === ec.inner) continue;
    const origContent = htmlCellInnerToLines(oc.inner);
    const editedContent = htmlCellInnerToLines(ec.inner);
    if (origContent.hadNonText || editedContent.hadNonText) {
      if (extractImgTags(oc.inner) !== extractImgTags(ec.inner)) {
        skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
        continue;
      }
      const origTables = extractTopLevelTables(oc.inner);
      const editedTables = extractTopLevelTables(ec.inner);
      if (origTables.length !== editedTables.length) {
        skip("\uC140 \uB0B4 \uC911\uCCA9\uD45C \uCD94\uAC00/\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0");
        continue;
      }
      if (origTables.join("\n") !== editedTables.join("\n")) {
        applied += patchNestedTables(table, scanTable, oc, origTables, editedTables, ctx, skip, depth);
      }
    }
    if (origContent.lines.join("\n") !== editedContent.lines.join("\n")) {
      const newLines = editedContent.lines.map((l) => styledInline(l).plain);
      applied += applyCellEdit(table, scanTable, oc.gridR, oc.gridC, newLines, ctx, oc.inner, ec.inner, origContent.lines.length);
    }
  }
  return applied;
}
function patchHtmlTableRows(table, scanTable, replica, editedRows, ctx, skip, depth) {
  if (replica.length !== table.rows || replica.some((row, r) => row.cells.some((c) => c.gridR !== r))) {
    return skip("\uD45C \uB80C\uB354 \uD589\uACFC \uACA9\uC790 \uD589 \uBD88\uC77C\uCE58 (\uBCD1\uD569 \uC18C\uC2E4 \uD589) \u2014 \uD589 \uCD94\uAC00/\uC0AD\uC81C \uBBF8\uC9C0\uC6D0");
  }
  const key2 = (row) => row.cells.map((c) => `${c.colSpan}x${c.rowSpan}:${c.inner}`).join("\0");
  return patchTableRows({
    table,
    scanTable,
    ctx,
    skip,
    origKeys: replica.map(key2),
    editedKeys: editedRows.map(key2),
    editedCells: (ei) => {
      const cells = [];
      for (const cell of editedRows[ei].cells) {
        const content = htmlCellInnerToLines(cell.inner);
        if (content.hadNonText) return null;
        cells.push({ lines: content.lines.map((l) => unescapeGfm(l)), colSpan: cell.colSpan, rowSpan: cell.rowSpan });
      }
      return cells;
    },
    patchMatched: (oi, ei) => patchHtmlRowPair(table, scanTable, replica, editedRows, oi, ei, ctx, skip, depth)
  });
}
function patchNestedTables(table, scanTable, oc, origTables, editedTables, ctx, skip, depth) {
  const irCell = table.cells[oc.gridR]?.[oc.gridC];
  const scanCell = scanTable.cellByAnchor.get(`${oc.gridR},${oc.gridC}`);
  const nestedIRs = (irCell?.blocks ?? []).filter((b) => b.type === "table" && b.table).map((b) => b.table);
  if (!scanCell || nestedIRs.length !== origTables.length || scanCell.tables.length !== origTables.length) {
    return skip("\uC911\uCCA9\uD45C \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328");
  }
  let applied = 0;
  for (let k = 0; k < origTables.length; k++) {
    if (origTables[k] === editedTables[k]) continue;
    applied += patchHtmlTableRaw(nestedIRs[k], scanCell.tables[k], origTables[k], editedTables[k], ctx, skip, depth + 1);
  }
  return applied;
}
function extractImgTags(inner) {
  return sameImageNames((inner.match(/<img\s(?:"[^"]*"|'[^']*'|[^>"'])*?>/gi) || []).join(" "));
}
var CELL_TOKEN_RE = /!\[image\]\([^)]*\)|\[이미지: [^\]]*\]/g;
function extractCellTokens(text) {
  return sameImageNames((text.match(CELL_TOKEN_RE) || []).join(" "));
}
function sameImageNames(tokens) {
  return tokens.replace(/(\.[A-Za-z0-9]{2,5})(?=\)|["'\s>])/g, "");
}
function stripCellTokens(text) {
  return text.replace(CELL_TOKEN_RE, "");
}
function patchTextChunkTable(table, scanTable, orig, edited, ctx, skip) {
  if (table.rows === 1 && table.cols === 1 && !isInlineColumnTable(table)) {
    const content = sanitizeText(table.cells[0][0].text);
    const replicaLines = content.split(/\n/).map((line) => {
      const t = line.trim();
      if (!t) return "";
      if (/^\d+\.\s/.test(t)) return `**${escapeGfm(t)}**`;
      return escapeGfm(t);
    }).filter(Boolean);
    if (replicaLines.join("\n") !== orig.lines.join("\n")) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
    if (extractCellTokens(orig.raw) !== extractCellTokens(edited.raw)) return skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
    const newLines = edited.lines.map((l) => {
      const m = l.match(/^\*\*([\s\S]*)\*\*$/);
      const unwrap = m && /^\d+\.\s/.test(unescapeGfm(m[1]));
      return stripCellTokens(unescapeGfm(unwrap ? m[1] : l)).trim();
    }).filter(Boolean);
    return applyCellEdit(table, scanTable, 0, 0, newLines, ctx, orig.raw, edited.raw, orig.lines.length);
  }
  if (table.cols === 1) {
    const replica = replicateColumnTable(table);
    if (replica.map((x) => x.line).join("\n") !== orig.lines.join("\n")) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
    if (edited.lines.length !== replica.length) return skip("\uD45C \uD589 \uCD94\uAC00/\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 (\uD45C \uAD6C\uC870 \uBCC0\uACBD)");
    let applied = 0;
    for (let r = 0; r < table.rows; r++) {
      const idx = replica.flatMap((x, i) => x.gridR === r ? [i] : []);
      if (idx.every((i) => replica[i].line === edited.lines[i])) continue;
      const before = idx.map((i) => replica[i].line), after = idx.map((i) => edited.lines[i]);
      if (extractCellTokens(before.join(" ")) !== extractCellTokens(after.join(" "))) {
        skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
        continue;
      }
      const newLines = after.map((l) => styledInline(stripCellTokens(l)).plain.trim()).filter(Boolean);
      applied += applyCellEdit(table, scanTable, r, 0, newLines, ctx, before.join("<br>"), after.join("<br>"), before.length);
    }
    return applied;
  }
  return skip("\uD45C \uB80C\uB354 \uACBD\uB85C \uC2DD\uBCC4 \uC2E4\uD328");
}
function applyCellEdit(table, scanTable, gridR, gridC, newLines, ctx, before, after, origLineCount) {
  const skip = (reason) => {
    ctx.skipped.push({ reason, before: summarize(before), after: summarize(after) });
    return 0;
  };
  const cell = scanTable.cellByAnchor.get(`${gridR},${gridC}`);
  if (!cell) return skip("\uC140 \uC88C\uD45C \uB9E4\uD551 \uC2E4\uD328 (\uBCD1\uD569 \uC601\uC5ED\uC758 \uBE48 \uCE78\uC774\uAC70\uB098 \uC88C\uD45C \uBD88\uC77C\uCE58)");
  const irCell = table.cells[gridR]?.[gridC];
  const scanJoined = cell.paragraphs.map((p) => p.text).filter((t) => normForMatch(t)).join("\n");
  if (irCell && normForMatch(scanJoined) !== normForMatch(noScriptTags(stripCellTokens(irCell.text)))) {
    if (normForMatch(irCell.text) !== "" || normForMatch(scanJoined) !== "") {
      const flatBlocks = (irCell.blocks ?? []).filter((b) => b.type === "paragraph" || b.type === "heading");
      const flatJoined = noScriptTags(flatBlocks.map((b) => b.text ?? "").join("\n"));
      if (normForMatch(scanJoined) !== normForMatch(flatJoined)) {
        return skip("\uC140 \uCF58\uD150\uCE20 \uAD6C\uC870 \uBCF5\uC7A1 (\uC911\uCCA9\uD45C/\uAE00\uC0C1\uC790) \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
      }
    }
  }
  if (newLines.length === 1) {
    const origPlain = gfmCellLines(before).join(" ").replace(/\s+/g, " ");
    for (const p of cell.paragraphs) {
      const xml = ctx.scans[p.sectionIndex]?.xml;
      const sp = xml === void 0 ? null : clickHereEditSplices(p, xml, origPlain, newLines[0]);
      if (sp?.length) {
        ctx.sectionSplices[p.sectionIndex].push(...sp);
        return 1;
      }
    }
  }
  const nonEmpty = cell.paragraphs.filter((p) => normForMatch(p.text) !== "");
  if (origLineCount !== void 0 && nonEmpty.length > 0 && origLineCount !== nonEmpty.length) {
    const target = nonEmpty.length === 1 ? nonEmpty[0] : void 0;
    const sourceLines = target?.text.split(/\r\n|\r|\n/).map((line) => line.trim());
    const renderedLines = unescapeGfmCell(stripCellTokens(before)).split("\n").map((line) => line.trim());
    if (target && sourceLines?.length === origLineCount && sourceLines.every((line, i) => line === renderedLines[i]) && !extractCellTokens(before)) {
      const xml = ctx.scans[target.sectionIndex]?.xml;
      const precise = xml === void 0 ? null : buildEmbeddedLineSplices(target, xml, newLines);
      if (precise?.length) {
        ctx.sectionSplices[target.sectionIndex].push(...precise);
        return 1;
      }
    }
    return skip("\uC140 \uC904 \uACBD\uACC4 \uB9E4\uD551 \uBAA8\uD638 (\uB9AC\uD130\uB7F4 <br>/\uBB38\uB2E8 \uB0B4 \uC904\uBC14\uAFC8) \u2014 \uBBF8\uC9C0\uC6D0");
  }
  const splices = [];
  let sectionIndex = -1;
  const whole = newLines.join("\n");
  const unstable = irCell && !hasInlineCellBlocks(irCell) ? sanitizeText(whole) !== whole : newLines.some((l) => sanitizeText(l) !== l);
  if (unstable) return skip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uD328\uCE58 \uC2DC \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  if (ctx.structure && newLines.length > Math.max(nonEmpty.length, 1) || ctx.structure && nonEmpty.length > 1 && newLines.length < nonEmpty.length) {
    const done = restructureCellLines(cell.paragraphs, newLines, ctx.scans, ctx.sectionSplices, normForMatch);
    if (done !== null) return done;
  }
  let emphMissed = false;
  if (nonEmpty.length === 0) {
    if (newLines.length === 0) return 0;
    emphMissed = cellStyledLines(after).some((l) => l.flags.some(Boolean));
    const target = cell.paragraphs[0];
    if (!target) return skip("\uBE48 \uC140\uC5D0 \uBB38\uB2E8\uC774 \uC5C6\uC5B4 \uD14D\uC2A4\uD2B8 \uC0BD\uC785 \uBD88\uAC00");
    const value = newLines.join(" ");
    const xml = ctx.scans[target.sectionIndex]?.xml;
    const rawT = xml ? paraTText(target, xml) : null;
    let sp;
    if (xml && rawT === null) {
      return skip("\uBE48 \uC140 \uBB38\uB2E8\uC5D0 \uC5D4\uD2F0\uD2F0\xB7\uD0DC\uADF8\uAC00 \uC788\uC5B4 \uC0BD\uC785 \uACBD\uACC4\uB97C \uD2B9\uC815\uD560 \uC218 \uC5C6\uC74C \u2014 \uC6D0\uBB38 \uC190\uC2E4 \uBC29\uC9C0\uB85C \uBBF8\uC801\uC6A9");
    }
    if (xml && rawT !== null && rawT.length > 0 && rawT.trim() === "") {
      sp = buildRangeSplices(target, xml, 0, 0, value);
      if (sp === null) return skip("\uBE48 \uC140 \uACF5\uBC31 \uBCF4\uC874 \uC0BD\uC785 \uACBD\uACC4 \uBAA8\uD638 \u2014 \uC6D0\uBB38 \uC190\uC2E4 \uBC29\uC9C0\uB85C \uBBF8\uC801\uC6A9");
    } else {
      sp = buildParagraphSplices(target, value, xml);
      if (sp === null) return skip("\uC140 \uBB38\uB2E8\uC5D0 \uD14D\uC2A4\uD2B8 \uB178\uB4DC\uB97C \uB9CC\uB4E4 \uC218 \uC5C6\uC74C");
    }
    splices.push(...sp);
    sectionIndex = target.sectionIndex;
    if (newLines.length > 1) {
      ctx.skipped.push({ reason: "\uC140 \uB0B4 \uC904 \uCD94\uAC00\uB294 \uBB38\uB2E8 \uC0DD\uC131 \uBBF8\uC9C0\uC6D0 \u2014 \uD55C \uBB38\uB2E8\uC73C\uB85C \uBCD1\uD569 \uC801\uC6A9", after: summarize(after), partial: true });
    }
  } else {
    const book = ctx.charBook;
    const afterStyled = cellStyledLines(after);
    const beforeStyled = cellStyledLines(before);
    const styleFor = (i, text) => {
      const st = afterStyled[i];
      if (!book || !st || st.plain.trim() !== text || !beforeStyled[i]) return void 0;
      const lead = st.plain.length - st.plain.trimStart().length;
      const known = beforeStyled[i].flags.reduce((a, b) => a | b, 0);
      return { flags: flagsPerChar(st.segs, st.flags).slice(lead), known, flagsOf: (id) => book.flagsOf(id), variant: (id, f) => book.variant(id, f) };
    };
    const assigned = [];
    for (let i = 0; i < nonEmpty.length; i++) {
      if (i < newLines.length) {
        assigned.push(i === nonEmpty.length - 1 && newLines.length > nonEmpty.length ? newLines.slice(i).join(" ") : newLines[i]);
      } else {
        assigned.push("");
      }
    }
    if (newLines.length > nonEmpty.length) {
      ctx.skipped.push({ reason: "\uC140 \uB0B4 \uC904 \uCD94\uAC00\uB294 \uBB38\uB2E8 \uC0DD\uC131 \uBBF8\uC9C0\uC6D0 \u2014 \uB9C8\uC9C0\uB9C9 \uBB38\uB2E8\uC5D0 \uBCD1\uD569 \uC801\uC6A9", after: summarize(after), partial: true });
    } else if (newLines.length < nonEmpty.length && nonEmpty.length > 1) {
      ctx.skipped.push({ reason: "\uC140 \uB0B4 \uC904 \uC0AD\uC81C\uB294 \uBB38\uB2E8 \uC81C\uAC70 \uBBF8\uC9C0\uC6D0 \u2014 \uBE48 \uBB38\uB2E8 \uC794\uC874(\uBDF0\uC5B4\uC5D0 \uBE48 \uC904 \uD45C\uC2DC \uAC00\uB2A5)", before: summarize(before), after: summarize(after), partial: true });
    }
    for (let i = 0; i < nonEmpty.length; i++) {
      if (assigned[i] === nonEmpty[i].text || normForMatch(assigned[i]) === normForMatch(nonEmpty[i].text)) continue;
      const xml = ctx.scans[nonEmpty[i].sectionIndex]?.xml;
      const placeholderRaw = xml && isDatePlaceholder(nonEmpty[i].text) ? paraTText(nonEmpty[i], xml) : null;
      const style = styleFor(i, assigned[i]);
      const minimal = placeholderRaw === null && xml ? minimalTextSplices(nonEmpty[i], xml, normForMatch(nonEmpty[i].text), assigned[i], void 0, void 0, style) : null;
      const sp = (placeholderRaw !== null ? buildRangeSplices(nonEmpty[i], xml, 0, placeholderRaw.length, assigned[i]) : null) ?? minimal ?? buildParagraphSplices(nonEmpty[i], assigned[i], xml);
      if (sp === null) return skip("\uC140 \uBB38\uB2E8\uC5D0 \uD14D\uC2A4\uD2B8 \uB178\uB4DC\uB97C \uB9CC\uB4E4 \uC218 \uC5C6\uC74C");
      if (cellEmphasisMissed(beforeStyled[i], afterStyled[i], style, !!minimal)) emphMissed = true;
      splices.push(...sp);
      sectionIndex = nonEmpty[i].sectionIndex;
    }
  }
  if (splices.length === 0) return 0;
  ctx.sectionSplices[sectionIndex].push(...splices);
  if (emphMissed) ctx.skipped.push({ reason: EMPHASIS_NOTE, before: summarize(before), after: summarize(after), partial: true });
  return 1;
}

// src/roundtrip/hwpx-entries.ts
async function resolveSectionEntryNames(zip) {
  for (const mp of ["Contents/content.hpf", "content.hpf"]) {
    const f = zip.file(mp);
    if (!f) continue;
    const xml = await readZipEntry(f, "text");
    const paths = parseSectionPathsFromManifest(xml).filter((p) => zip.file(p) !== null);
    if (paths.length > 0) return paths;
  }
  return Object.keys(zip.files).filter((n) => /[Ss]ection\d+\.xml$/.test(n)).sort(compareSectionPaths);
}

// src/roundtrip/char-pr.ts
var CHAR_PR_RE = /<hh:charPr\b[^>]{0,4096}?(?:\/>|>[\s\S]{0,16384}?<\/hh:charPr>)/g;
var ELEM = (tag) => new RegExp(`<hh:${tag}\\b[^>]{0,512}?(?:\\/>|>\\s*<\\/hh:${tag}>)`, "g");
function charPrFlags(xml) {
  const open = /^<hh:charPr\b[^>]*>/.exec(xml)?.[0] ?? xml;
  let f = 0;
  if (/<hh:bold\b/.test(xml) || /\sbold="(?:1|true)"/.test(open)) f |= EMPH_BOLD;
  if (/<hh:italic\b/.test(xml) || /\sitalic="(?:1|true)"/.test(open)) f |= EMPH_ITALIC;
  const strike = /<hh:strikeout\b[^>]{0,512}?\bshape="([^"]{0,40})"/.exec(xml)?.[1];
  if (strike !== void 0 && isRealStrikeShape(strike)) f |= EMPH_STRIKE;
  if (/<hh:underline\b[^>]{0,512}?\btype="BOTTOM"/.test(xml)) f |= EMPH_UNDERLINE;
  if (/<hh:supscript\b/.test(xml)) f |= EMPH_SUP;
  if (/<hh:subscript\b/.test(xml)) f |= EMPH_SUB;
  return f;
}
function keyOf(xml) {
  return xml.replace(/\sid="\d{1,10}"/, "").replace(/\s(?:bold|italic)="[^"]{0,16}"/g, "").replace(ELEM("bold"), "").replace(ELEM("italic"), "").replace(ELEM("supscript"), "").replace(ELEM("subscript"), "").replace(/<hh:underline\b[^>]{0,512}?\/>/g, "").replace(/<hh:strikeout\b[^>]{0,512}?\/>/g, "");
}
function withoutBits(xml, bits) {
  let x = xml;
  if (bits & EMPH_BOLD) x = x.replace(ELEM("bold"), "").replace(/(<hh:charPr\b[^>]*?)\sbold="(?:1|true)"/, "$1");
  if (bits & EMPH_ITALIC) x = x.replace(ELEM("italic"), "").replace(/(<hh:charPr\b[^>]*?)\sitalic="(?:1|true)"/, "$1");
  if (bits & EMPH_SUP) x = x.replace(ELEM("supscript"), "");
  if (bits & EMPH_SUB) x = x.replace(ELEM("subscript"), "");
  if (bits & EMPH_UNDERLINE) x = x.replace(/(<hh:underline\b[^>]{0,512}?\btype=")BOTTOM"/, '$1NONE"');
  if (bits & EMPH_STRIKE) x = x.replace(/(<hh:strikeout\b[^>]{0,512}?\bshape=")[^"]{0,40}"/, '$1NONE"');
  return x;
}
function withBits(xml, bits) {
  let x = xml;
  const put = (after, el) => {
    let at = -1;
    for (const t of after) {
      const m = new RegExp(`<hh:${t}\\b[^>]{0,1024}?(?:/>|>[\\s\\S]{0,4096}?</hh:${t}>)`).exec(x);
      if (m) at = Math.max(at, m.index + m[0].length);
    }
    if (at < 0) at = x.lastIndexOf("</hh:charPr>");
    if (at >= 0) x = x.slice(0, at) + el + x.slice(at);
  };
  const head = ["fontRef", "ratio", "spacing", "relSz", "offset"];
  if (bits & EMPH_ITALIC && !/<hh:italic\b/.test(x)) put(head, "<hh:italic/>");
  if (bits & EMPH_BOLD && !/<hh:bold\b/.test(x)) put([...head, "italic"], "<hh:bold/>");
  if (bits & EMPH_UNDERLINE) {
    if (/<hh:underline\b/.test(x)) x = x.replace(/(<hh:underline\b[^>]{0,512}?\btype=")[^"]{0,16}"/, '$1BOTTOM"');
    else put([...head, "italic", "bold"], `<hh:underline type="BOTTOM" shape="SOLID" color="#000000"/>`);
  }
  if (bits & EMPH_STRIKE) {
    if (/<hh:strikeout\b/.test(x)) x = x.replace(/(<hh:strikeout\b[^>]{0,512}?\bshape=")[^"]{0,40}"/, '$1SOLID"');
    else put([...head, "italic", "bold", "underline"], `<hh:strikeout shape="SOLID" color="#000000"/>`);
  }
  const tail = [...head, "italic", "bold", "underline", "strikeout", "outline", "shadow", "emboss", "engrave"];
  if (bits & EMPH_SUP && !/<hh:supscript\b/.test(x)) put(tail, "<hh:supscript/>");
  if (bits & EMPH_SUB && !/<hh:subscript\b/.test(x)) put(tail, "<hh:subscript/>");
  return x;
}
function charPrBook(headerXml) {
  const entries = /* @__PURE__ */ new Map();
  const byKey = /* @__PURE__ */ new Map();
  const register = (id, xml) => {
    const e = { xml, flags: charPrFlags(xml), key: keyOf(xml) };
    entries.set(id, e);
    const m = byKey.get(e.key) ?? /* @__PURE__ */ new Map();
    if (!m.has(e.flags)) m.set(e.flags, id);
    byKey.set(e.key, m);
  };
  for (const m of headerXml.matchAll(CHAR_PR_RE)) {
    const id = /\bid="(\d{1,10})"/.exec(m[0])?.[1];
    if (id !== void 0 && !entries.has(id)) register(id, m[0]);
  }
  let next = 1 + Math.max(-1, ...[...entries.keys()].map(Number));
  const added = [];
  return {
    flagsOf: (id) => entries.get(id)?.flags,
    variant(id, flags) {
      const e = entries.get(id);
      if (!e) return void 0;
      if (e.flags === flags) return id;
      const hit = byKey.get(e.key)?.get(flags);
      if (hit !== void 0) return hit;
      const xml = withBits(withoutBits(e.xml, e.flags & ~flags), flags & ~e.flags).replace(/\bid="\d{1,10}"/, `id="${next}"`);
      if (charPrFlags(xml) !== flags) return void 0;
      const nid = String(next++);
      register(nid, xml);
      added.push(xml);
      return nid;
    },
    added: () => added.length,
    apply(header) {
      if (!added.length) return header;
      const end = header.indexOf("</hh:charProperties>");
      if (end < 0) return header;
      return (header.slice(0, end) + added.join("") + header.slice(end)).replace(/(<hh:charProperties\b[^>]{0,1024}?\bitemCnt=")(\d+)"/, (_, a, n) => `${a}${Number(n) + added.length}"`);
    }
  };
}

// src/roundtrip/line-break-edit.ts
function paraTokens(para, xml, base = 0) {
  const toks = [];
  let text = "";
  let br = "";
  for (const t of para.tRanges) {
    if (t.selfClosing) continue;
    const raw = xml.slice(t.contentStart, t.contentEnd);
    if (!br) {
      const ns = xml.slice(xml.lastIndexOf("<", t.contentStart - 1), t.contentStart).match(/^<([A-Za-z0-9_]+):/)?.[1];
      br = ns ? `<${ns}:lineBreak/>` : "<lineBreak/>";
    }
    for (const m of raw.matchAll(/<(?:[A-Za-z0-9_]+:)?(lineBreak|br|tab|fwSpace|hwSpace|nbSpace)\b[^>]*\/>|&[^;&<]*;|[\s\S]/gu)) {
      let ch = m[0];
      if (m[1]) ch = m[1] === "lineBreak" || m[1] === "br" ? "\n" : " ";
      else if (ch === "<" || ch === "&") return null;
      else if (ch.startsWith("&")) {
        ch = decodeXmlEntities(ch);
        if (ch === m[0]) return null;
      }
      const s = t.contentStart + m.index;
      toks.push({ from: base + text.length, to: base + text.length + ch.length, start: s, end: s + m[0].length });
      text += ch;
    }
  }
  return { text, toks, br };
}
function tokenSplices(toks, edits, br) {
  const out = [];
  for (const e of edits) {
    const rep = escapeXmlText(e.text).replace(/\r?\n/g, br);
    if (e.start === e.end) {
      const tk = toks.find((k) => k.from === e.start) ?? toks.find((k) => k.to === e.start);
      if (!tk) return null;
      const at = tk.from === e.start ? tk.start : tk.end;
      out.push({ start: at, end: at, replacement: rep });
      continue;
    }
    let placed = false;
    for (const tk of toks) {
      if (tk.to <= e.start || tk.from >= e.end) continue;
      if (tk.from < e.start || tk.to > e.end) return null;
      const prev = out[out.length - 1];
      if (placed && prev.end === tk.start) prev.end = tk.end;
      else out.push({ start: tk.start, end: tk.end, replacement: placed ? "" : rep });
      placed = true;
    }
    if (!placed) return null;
  }
  return out;
}
function lineBreakTextSplices(para, xml, origNorm, newNorm) {
  const pt = paraTokens(para, xml);
  if (!pt || !pt.br) return null;
  const edits = alignedTextEdits(pt.text, origNorm, newNorm);
  if (!edits || edits.length === 0) return null;
  return tokenSplices(pt.toks, edits, pt.br);
}

// src/roundtrip/text-fallback.ts
var isWs = (c) => c !== void 0 && /\s/.test(c);
var key = (s) => s.replace(/\s+/g, "");
function tableParagraphs(table, out) {
  for (const row of table.rows) for (const cell of row) {
    out.push(...cell.paragraphs);
    for (const t of cell.tables) tableParagraphs(t, out);
  }
}
function sectionParagraphs(scan) {
  const out = [...scan.bodyParagraphs, ...scan.excludedParagraphs];
  for (const t of scan.tables) tableParagraphs(t, out);
  for (const t of scan.orphanTables) tableParagraphs(t, out);
  return [...new Set(out)].sort((a, b) => a.start - b.start);
}
function scanTableParagraphs(table) {
  const out = [];
  tableParagraphs(table, out);
  return out.sort((a, b) => a.start - b.start);
}
var LEAD_RE = /^[-•·◦○□■▪▶►※*ㅇ❍➊-➓①-⑳]$/u;
function withOptionalLeads(plain) {
  const opt = new Array(plain.length).fill(false);
  let at = 0;
  for (const line of plain.split("\n")) {
    const w = line.match(/^(\S+)\s/)?.[1];
    if (w && (LEAD_RE.test(w) || AUTONUM_PREFIX_RE.test(w))) for (let k = 0; k < w.length; k++) opt[at + k] = true;
    at += line.length + 1;
  }
  return { text: plain.replace(/\n/g, " "), opt };
}
function findRuns(texts, target, opt) {
  const tch = [], topt = [];
  for (let k = 0; k < target.length; k++) if (!isWs(target[k])) {
    tch.push(target[k]);
    topt.push(opt[k]);
  }
  const keys = texts.map(key);
  const eat = (k, t) => {
    for (const c of k) {
      while (t < tch.length && tch[t] !== c && topt[t]) t++;
      if (tch[t] !== c) return -1;
      t++;
    }
    return t;
  };
  const done = (t) => {
    while (t < tch.length && topt[t]) t++;
    return t === tch.length;
  };
  const out = [];
  for (let i = 0; i < texts.length; i++) {
    if (!keys[i]) continue;
    let t = eat(keys[i], 0);
    let j = i;
    while (t >= 0 && !done(t) && j + 1 < texts.length && j - i < 60) t = eat(keys[++j], t);
    if (t >= 0 && done(t)) out.push([i, j]);
  }
  return out;
}
function align(raw, norm, opt) {
  const pos = new Array(norm.length);
  const zw = new Array(norm.length).fill(false);
  let j = 0;
  for (let i = 0; i < norm.length; i++) {
    const a = norm[i];
    for (; ; ) {
      const b = raw[j];
      if (b !== void 0 && (a === b || isWs(a) && isWs(b))) {
        pos[i] = j++;
        break;
      }
      if (isWs(b)) {
        j++;
        continue;
      }
      if (isWs(a) || opt?.[i]) {
        pos[i] = j;
        zw[i] = true;
        break;
      }
      return null;
    }
  }
  if (raw.slice(j).trim() !== "") return null;
  return { pos, zw };
}
function mapHunks(T, origPlain, newPlain, opt) {
  const al = align(T, origPlain, opt);
  if (!al) return null;
  const { pos, zw } = al;
  const n = origPlain.length;
  const endOf = (k) => pos[k] + (zw[k] ? 0 : 1);
  const tail = n > 0 ? endOf(n - 1) : 0;
  return wordHunks(origPlain, newPlain).map((h) => {
    const start = h.s < n ? pos[h.s] : tail;
    return { start, end: h.e > h.s ? Math.max(start, endOf(h.e - 1)) : start, text: h.text };
  });
}
function prepareFallback(origLines, newLines) {
  const { text, opt } = withOptionalLeads(origLines);
  return { origPlain: text, newPlain: newLines.replace(/\n/g, " "), opt };
}
function planRunEdits(texts, origPlain, newPlain, opt) {
  const edits = mapHunks(texts.join("\n"), origPlain, newPlain, opt);
  if (!edits || edits.length === 0) return null;
  const offs = [];
  let o = 0;
  for (const t of texts) {
    offs.push(o);
    o += t.length + 1;
  }
  const out = texts.map(() => []);
  for (const e of edits) {
    let placed = false;
    for (let k2 = 0; k2 < texts.length && e.end > e.start; k2++) {
      const a = Math.max(e.start, offs[k2]), b = Math.min(e.end, offs[k2] + texts[k2].length);
      if (a >= b) continue;
      out[k2].push({ start: a - offs[k2], end: b - offs[k2], text: placed ? "" : e.text });
      placed = true;
    }
    if (placed) continue;
    const k = offs.findIndex((off, i) => e.start >= off && e.start <= off + texts[i].length);
    if (k < 0) return null;
    out[k].push({ start: e.start - offs[k], end: e.start - offs[k], text: e.text });
  }
  return out;
}
function overlaps(a, b) {
  if (a.start < b.end && b.start < a.end) return true;
  return a.start === a.end && a.start > b.start && a.start < b.end || b.start === b.end && b.start > a.start && b.start < a.end;
}
function pushSplices(ctx, section, splices) {
  const cur = ctx.sectionSplices[section];
  if (splices.some((s) => cur.some((c) => overlaps(s, c)))) return false;
  cur.push(...splices);
  return true;
}
function editRun(ctx, paras, origPlain, newPlain, opt) {
  const section = paras[0].sectionIndex;
  const xml = ctx.scans[section]?.xml;
  if (!xml) return false;
  let T = "";
  let br = "";
  const toks = [];
  for (const p of paras) {
    if (T) T += "\n";
    const pt = paraTokens(p, xml, T.length);
    if (!pt) return false;
    T += pt.text;
    toks.push(...pt.toks);
    br ||= pt.br;
  }
  const edits = mapHunks(T, origPlain, newPlain, opt);
  if (!edits || edits.length === 0) return false;
  const splices = tokenSplices(toks, edits, br || "<hp:lineBreak/>");
  return !!splices && pushSplices(ctx, section, splices);
}
function fallbackTextEdit(ctx, origLines, newLines, occ = 0, total = 1, scope) {
  const { origPlain, newPlain, opt } = prepareFallback(origLines, newLines);
  if (!key(origPlain) || origPlain === newPlain) return false;
  const runsIn = (paras) => findRuns(paras.map((p) => p.text), origPlain, opt).map(([i, j]) => paras.slice(i, j + 1));
  const runs = scope ? runsIn(scope) : ctx.scans.flatMap((s) => runsIn(sectionParagraphs(s)));
  const run = runs.length === 1 ? runs[0] : runs.length === total && key(origPlain).length >= 4 ? runs[occ] : void 0;
  return !!run && editRun(ctx, run, origPlain, newPlain, opt);
}
var cellKey = (c) => key(c.paragraphs.map((p) => p.text).join(""));
function fillEmptyCell(ctx, cell, text) {
  const para = cell.paragraphs[0];
  const xml = para && ctx.scans[para.sectionIndex]?.xml;
  if (!xml) return false;
  const sp = buildParagraphSplices(para, text, xml);
  if (!sp) return false;
  const prefix = para.runPrefix ?? para.tRanges[0]?.prefix ?? "hp";
  const br = prefix ? `<${prefix}:lineBreak/>` : "<lineBreak/>";
  return pushSplices(ctx, para.sectionIndex, sp.map((s) => ({ ...s, replacement: s.replacement.replace(/\n/g, br) })));
}
function fallbackTableEdits(ctx, table, origRows, newRows) {
  let applied = 0;
  const failed = [];
  const scope = table ? scanTableParagraphs(table) : void 0;
  const allOrig = origRows.flat().map(key);
  const seen = /* @__PURE__ */ new Map();
  const occOf = allOrig.map((k) => {
    const c = seen.get(k) ?? 0;
    seen.set(k, c + 1);
    return c;
  });
  const scanRowKeys = table?.rows.map((r) => r.map(cellKey).join("|")) ?? [];
  const rowSeen = /* @__PURE__ */ new Map();
  let flat = 0;
  for (let r = 0; r < origRows.length; r++) {
    const o = origRows[r], e = newRows[r];
    const rk = o.map(key).join("|");
    const ro = rowSeen.get(rk) ?? 0;
    rowSeen.set(rk, ro + 1);
    const hits = scanRowKeys.flatMap((k, i) => k === rk ? [i] : []);
    const irHits = origRows.filter((x) => x.map(key).join("|") === rk).length;
    const scanRow = table && (hits.length === 1 ? table.rows[hits[0]] : hits.length === irHits ? table.rows[hits[ro]] : void 0);
    for (let c = 0; c < o.length; c++, flat++) {
      if (o[c] === e[c] || key(o[c]) === key(e[c])) continue;
      const cell = scanRow && scanRow.length === o.length ? scanRow[c] : void 0;
      let ok = false;
      if (cell) {
        if (!key(o[c])) ok = fillEmptyCell(ctx, cell, e[c]);
        else ok = editRun(ctx, cell.paragraphs, o[c], e[c]);
      }
      if (!ok && key(o[c])) {
        const k = allOrig[flat];
        ok = fallbackTextEdit(ctx, o[c], e[c], occOf[flat], allOrig.filter((x) => x === k).length, scope);
      }
      if (ok) applied++;
      else failed.push({ before: o[c], after: e[c] });
    }
  }
  return { applied, failed };
}

// src/roundtrip/patcher.ts
async function patchHwpx(original, editedMarkdown, options) {
  const skipped = [];
  let applied = 0;
  const format = detectFormat(new Uint8Array(original.subarray(0, 512)).buffer);
  if (format === "hwp") return patchHwp(original, editedMarkdown, options);
  if (format !== "hwpx") {
    return { success: false, applied: 0, skipped, error: `\uC11C\uC2DD \uBCF4\uC874 \uD328\uCE58\uB294 HWPX\xB7HWP 5.x \uBB38\uC11C\uB9CC \uC9C0\uC6D0\uD569\uB2C8\uB2E4 (\uAC10\uC9C0\uB41C \uD3EC\uB9F7: ${format})` };
  }
  let origBlocks;
  let keepTrailingEmptyCols = false;
  try {
    const trimmed = await parseHwpxDocument(u8ToArrayBuffer(original), { layoutTables: "keep" });
    const wide = await parseHwpxDocument(u8ToArrayBuffer(original), { layoutTables: "keep", keepTrailingEmptyCols: true });
    keepTrailingEmptyCols = editedFromWideCols(trimmed.markdown, wide.markdown, editedMarkdown);
    const parsed = keepTrailingEmptyCols ? wide : trimmed;
    origBlocks = parsed.blocks;
    const visual = await parseHwpxDocument(u8ToArrayBuffer(original), { keepTrailingEmptyCols });
    if (parsed.markdown !== visual.markdown && editedMarkdown === visual.markdown) {
      const verification2 = options?.verify === false ? void 0 : diffUnitLists(splitMarkdownUnits(visual.markdown), splitMarkdownUnits(editedMarkdown));
      return { success: true, data: new Uint8Array(original), applied: 0, skipped, verification: verification2 };
    }
    if (editedFromVisual(parsed.markdown, visual.markdown, editedMarkdown)) return { success: false, applied: 0, skipped, error: LAYOUT_MODE_MISMATCH };
  } catch (err) {
    return { success: false, applied: 0, skipped, error: `\uC6D0\uBCF8 HWPX \uD30C\uC2F1 \uC2E4\uD328: ${err instanceof Error ? err.message : String(err)}` };
  }
  let zip;
  try {
    zip = await JSZip4.loadAsync(original);
  } catch {
    return { success: false, applied: 0, skipped, error: "ZIP \uB85C\uB4DC \uC2E4\uD328" };
  }
  const sectionPaths = await resolveSectionEntryNames(zip);
  if (sectionPaths.length === 0) {
    return { success: false, applied: 0, skipped, error: "HWPX \uC139\uC158 \uD30C\uC77C\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" };
  }
  const scans = [];
  for (let i = 0; i < sectionPaths.length; i++) {
    const xml = await readZipEntry(zip.file(sectionPaths[i]), "text");
    scans.push(scanSectionXml(xml, i));
  }
  let tableInsert;
  let borders;
  const headerEntryName = await resolveHeaderEntryName(zip);
  if (headerEntryName) {
    const headerXml = await readZipEntry(zip.file(headerEntryName), "text");
    const maxId = collectMaxNumericId([...scans.map((s) => s.xml), headerXml]);
    tableInsert = { headerEntryName, headerXml, headerSplices: [], borderFillId: null, nextId: maxId + 1 };
    const ti = tableInsert;
    borders = createBorderVariants(headerXml, () => ti.nextId++);
  }
  const origUnits = buildOrigUnits(origBlocks);
  const editedUnits = splitMarkdownUnits(editedMarkdown);
  const pairs = alignUnits(origUnits.map((u) => looseRaw(u.raw)), editedUnits.map((u) => looseRaw(u.raw)));
  const paraMap = resolveParagraphMappings(origBlocks, scans);
  const scanTables = scans.flatMap((s) => s.tables.filter((t) => t.rows.length > 0 && !t.channel));
  const obTableOrdinals = buildTableOrdinals(origBlocks);
  const sectionSplices = scans.map(() => []);
  const structural = options?.structure !== false && origUnits.length * editedUnits.length <= 4e6;
  const charBook = tableInsert && charPrBook(tableInsert.headerXml);
  const ctx = {
    origBlocks,
    paraMap,
    scans,
    scanTables,
    obTableOrdinals,
    sectionSplices,
    skipped,
    tableInsert,
    structure: structural,
    borders,
    charBook,
    unitKeys: origUnits.map((u) => u.kind === "text" ? fallbackPlain(u.raw, origBlocks[u.blockIdx]).replace(/\s+/g, "") : "")
  };
  const struct = structural ? createStructureEditor({
    origUnits,
    origBlocks,
    paraMap,
    scans,
    scanTables,
    obTableOrdinals,
    sectionSplices,
    skipped,
    inlineOf: (oi) => textUnitInline(origUnits[oi].raw, origBlocks[origUnits[oi].blockIdx]),
    tableXml: (edited2, outerParaPrId) => newTableParagraph(edited2, outerParaPrId, tableInsert),
    chars: tableInsert && charStyles(tableInsert.headerXml, scans.map((s) => s.xml))
  }) : null;
  let lastOi = null;
  for (const [oi, ei] of struct ? pairTablesInGaps(pairs, origUnits, editedUnits) : pairs) {
    if (oi !== null && ei !== null) {
      lastOi = oi;
      const orig = origUnits[oi];
      const edited2 = editedUnits[ei];
      if (looseRaw(orig.raw) === looseRaw(edited2.raw)) continue;
      const restyled = struct?.restyle(oi, edited2) ?? null;
      applied += restyled ?? modifyUnit(oi, orig, edited2, ctx);
    } else if (oi !== null) {
      lastOi = oi;
      if (struct) applied += struct.remove(oi);
      else skipped.push({ reason: "\uBE14\uB85D \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 (structure: false) \u2014 \uC6D0\uBCF8 \uC720\uC9C0", before: summarize(origUnits[oi].raw) });
    } else if (ei !== null) {
      if (struct) applied += struct.insert(editedUnits[ei], lastOi);
      else skipped.push({ reason: "\uBE14\uB85D \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0 (structure: false)", after: summarize(editedUnits[ei].raw) });
    }
  }
  if (struct) scans.forEach((_, i) => sectionSplices[i].push(...struct.staleCacheSplices(i)));
  const replacements = /* @__PURE__ */ new Map();
  const edited = [];
  const encoder = new TextEncoder();
  try {
    for (let i = 0; i < scans.length; i++) {
      if (sectionSplices[i].length === 0) continue;
      edited.push({ name: sectionPaths[i], xml: scans[i].xml, splices: [...sectionSplices[i]] });
      sectionSplices[i].push(...changedLinesegRemovalSplices(scans[i].xml, sectionSplices[i]));
      const newXml = applySplices(scans[i].xml, sectionSplices[i]);
      replacements.set(sectionPaths[i], encoder.encode(newXml));
    }
    if (tableInsert && (tableInsert.headerSplices.length > 0 || borders?.added().length || charBook?.added())) {
      const newHeader = charBook.apply(appendBorderFills(applySplices(tableInsert.headerXml, tableInsert.headerSplices), borders?.added() ?? []));
      replacements.set(tableInsert.headerEntryName, encoder.encode(newHeader));
    }
  } catch (err) {
    return { success: false, applied: 0, skipped, error: `\uC18C\uC2A4\uB9F5 splice \uC2E4\uD328: ${err instanceof Error ? err.message : String(err)}` };
  }
  let data;
  if (replacements.size === 0) {
    data = new Uint8Array(original);
  } else {
    try {
      data = patchZipEntries(original, replacements);
    } catch (err) {
      return { success: false, applied: 0, skipped, error: `ZIP \uC7AC\uC870\uB9BD \uC2E4\uD328: ${err instanceof Error ? err.message : String(err)}` };
    }
  }
  let verification;
  if (options?.verify !== false) {
    const issues = replacements.size > 0 ? checkPatchIntegrity(original, data, replacements, edited) : [];
    if (issues.length) return { success: false, applied, skipped, error: `\uD328\uCE58\uBCF8 \uBB34\uACB0\uC131 \uAC80\uC0AC \uC2E4\uD328 \u2014 \uD328\uCE58 \uC911\uB2E8: ${issues.join("; ")}` };
    try {
      const reparsed = await parseHwpxDocument(u8ToArrayBuffer(data), { layoutTables: "keep", keepTrailingEmptyCols });
      verification = diffUnitLists(splitMarkdownUnits(reparsed.markdown), editedUnits);
    } catch (err) {
      return { success: false, applied, skipped, error: `\uD328\uCE58\uBCF8 \uC7AC\uD30C\uC2F1 \uC2E4\uD328 \u2014 \uD328\uCE58 \uC911\uB2E8: ${err instanceof Error ? err.message : String(err)}` };
    }
  }
  return { success: true, data, applied, skipped, verification };
}
function buildOrigUnits(blocks) {
  const units = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    let consume = 1;
    let chunk;
    if (block.type === "paragraph" && block.text && /^\[별표\s*\d+/.test(sanitizeText(block.text))) {
      const next = blocks[i + 1];
      if (next?.type === "paragraph" && next.text && /관련\)?$/.test(next.text)) consume = 2;
      chunk = blocksToMarkdown(blocks.slice(i, i + consume));
    } else {
      chunk = blocksToMarkdown([block]);
    }
    if (chunk) {
      const subUnits = splitMarkdownUnits(chunk);
      const isFragment = consume === 2 || (block.type === "paragraph" || block.type === "heading") && subUnits.length > 1;
      for (let s = 0; s < subUnits.length; s++) {
        const u = { ...subUnits[s], blockIdx: i, fragment: isFragment || void 0 };
        if (isFragment && consume === 1 && block.text?.includes("\n")) u.part = s;
        if (block.type === "table" && block.table?.caption && s === 0 && subUnits.length > 1 && u.kind === "text" && u.raw.startsWith("**")) {
          u.role = "caption";
        }
        units.push(u);
      }
    }
    i += consume - 1;
  }
  return units;
}
function buildTableOrdinals(blocks) {
  const map = /* @__PURE__ */ new Map();
  let ordinal = 0;
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].type === "table" && blocks[i].table) map.set(i, ordinal++);
  }
  return map;
}
function resolveParagraphMappings(blocks, scans) {
  const buckets = /* @__PURE__ */ new Map();
  for (const scan of scans) {
    const channel = scan.tables.flatMap((t) => t.channelCell?.paragraphs ?? []);
    const paras = channel.length ? [...scan.bodyParagraphs, ...channel].sort((a, b) => a.start - b.start) : scan.bodyParagraphs;
    for (const para of paras) {
      const key2 = normForMatch(para.text);
      if (!key2) continue;
      let list = buckets.get(key2);
      if (!list) buckets.set(key2, list = []);
      list.push(para);
    }
  }
  const headerNorms = new Set(scans.flatMap((s) => s.headerTexts.map(normForMatch)).filter(Boolean));
  const footerNorms = new Set(scans.flatMap((s) => s.footerTexts.map(normForMatch)).filter(Boolean));
  const pageText = /* @__PURE__ */ new Set();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "paragraph" && b.type !== "heading" || !b.text || !headerNorms.has(normForMatch(b.text))) break;
    pageText.add(i);
  }
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i];
    if (b.type !== "paragraph" && b.type !== "heading" || !b.text || !footerNorms.has(normForMatch(b.text))) break;
    pageText.add(i);
  }
  const noted = scans.flatMap((scan) => {
    if (!/<(?:\w+:)?(?:footNote|endNote)\b/.test(scan.xml)) return [];
    const fmts = sectionNoteFormats(scan.xml);
    return scan.bodyParagraphs.map((p) => ({ key: normForMatch(p.text), marks: paraNoteMarks(scan.xml, p, fmts) })).filter((x) => x.key && x.marks.length > 0);
  });
  const counters = /* @__PURE__ */ new Map();
  const result = /* @__PURE__ */ new Map();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "paragraph" && b.type !== "heading" || !b.text) continue;
    if (pageText.has(i)) {
      result.set(i, {});
      continue;
    }
    const text = noScriptTags(b.text);
    let key2 = normForMatch(text);
    let prefixStripped = false;
    let noteMarks;
    if (!buckets.has(key2)) {
      const sp = text.indexOf(" ");
      const alt = sp > 0 ? normForMatch(text.slice(sp + 1)) : "";
      if (alt && buckets.has(alt)) {
        key2 = alt;
        prefixStripped = true;
      } else {
        for (const n of noted) {
          if (textWithoutMarks(key2, n.key, n.marks)) {
            key2 = n.key;
            noteMarks = n.marks;
            break;
          }
          if (alt && textWithoutMarks(alt, n.key, n.marks)) {
            key2 = n.key;
            noteMarks = n.marks;
            prefixStripped = true;
            break;
          }
        }
      }
    }
    const list = buckets.get(key2);
    if (!list) {
      result.set(i, {});
      continue;
    }
    const occ = counters.get(key2) ?? 0;
    counters.set(key2, occ + 1);
    result.set(i, occ < list.length ? { para: list[occ], prefixStripped, noteMarks } : {});
  }
  return result;
}
function sectionNoteFormats(xml) {
  const pick = (tag) => {
    const m = new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>\\s*<(?:\\w+:)?autoNumFormat\\b([^>]*?)/?>`).exec(xml);
    return m ? noteFormatFrom((n) => xmlAttr(m[1], n)) : void 0;
  };
  return { footnote: pick("footNotePr"), endnote: pick("endNotePr") };
}
function xmlAttr(attrs, name) {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`).exec(attrs);
  return m ? decodeXmlEntities(m[1]) : void 0;
}
function paraNoteMarks(xml, para, fmts) {
  const end = findElementEnd(xml, para.start);
  if (end < 0) return [];
  const seg = xml.slice(para.start, end);
  if (!/<(?:\w+:)?(?:footNote|endNote)\b/.test(seg)) return [];
  const marks = [];
  let depth = 0;
  for (const m of seg.matchAll(/<(\/?)(?:\w+:)?(tbl|drawText|caption|footNote|endNote|header|footer|memo|hiddenComment)\b([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, selfClose] = m;
    if (selfClose) continue;
    if (close) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0 && (tag === "footNote" || tag === "endNote")) {
      const get = (n) => xmlAttr(attrs, n);
      marks.push(noteRefMark(
        { number: get("number"), prefixChar: get("prefixChar"), suffixChar: get("suffixChar"), userChar: get("userChar") },
        tag === "endNote" ? fmts.endnote : fmts.footnote
      ));
    }
    depth++;
  }
  return marks;
}
function textWithoutMarks(irKey, scanKey, marks) {
  let i = 0, j = 0, k = 0;
  while (i < irKey.length) {
    if (j < scanKey.length && irKey[i] === scanKey[j]) {
      i++;
      j++;
      continue;
    }
    if (k < marks.length && marks[k] && irKey.startsWith(marks[k], i)) {
      i += marks[k].length;
      k++;
      continue;
    }
    if (irKey[i] === " " && (j === 0 || scanKey[j - 1] === " ")) {
      i++;
      continue;
    }
    return false;
  }
  return j === scanKey.length && k === marks.length;
}
function removeNoteMarks(text, marks) {
  let out = text;
  let cursor = 0;
  const missing = [];
  for (const mark of marks) {
    if (!mark) continue;
    let at = -1;
    for (let p = out.indexOf(mark, cursor); p !== -1; p = out.indexOf(mark, p + 1)) {
      if (p === 0 || !/\s/.test(out[p - 1])) {
        at = p;
        break;
      }
      if (at === -1) at = p;
    }
    if (at === -1) {
      missing.push(mark);
      continue;
    }
    out = out.slice(0, at) + out.slice(at + mark.length);
    cursor = at;
  }
  return { text: out, missing };
}
function fallbackPlain(raw, block) {
  const inline = block ? textUnitInline(raw, block, "\n") : raw.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  return parseEmphasis(inline.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/<br\s*\/?>/gi, "\n")).plain.replace(/<\/?(?:sup|sub)>/g, "");
}
function tableUnitCells(u) {
  const cell = (t) => parseEmphasis(t).plain.replace(/<\/?(?:sup|sub)>/g, "").trim();
  if (u.kind === "gfm-table") {
    return parseGfmTable(u.raw.split("\n")).map((r) => r.map((c) => cell(c.replace(/(?<!\\)<br\s*\/?>/gi, "\n").replace(/\\\|/g, "|"))));
  }
  if (u.kind === "html-table") {
    const rows = parseHtmlTable(u.raw);
    if (!rows) return null;
    return rows.map((r) => r.cells.map((c) => {
      const { lines, hadNonText } = htmlCellInnerToLines(c.inner);
      return hadNonText ? "\0" + lines.join("\n") : cell(lines.join("\n"));
    }));
  }
  return null;
}
function modifyUnit(oi, orig, edited, ctx) {
  const snap = ctx.sectionSplices.map((s) => s.length);
  const skipSnap = ctx.skipped.length;
  const n = handleModifiedUnit(orig, edited, ctx);
  const fresh = ctx.skipped.slice(skipSnap);
  if (n > 0 || fresh.length === 0 || fresh.every((s) => s.partial)) return n;
  if (orig.kind === "separator" || orig.kind === "image" || orig.kind !== edited.kind) return n;
  const removed = ctx.sectionSplices.map((s, i) => s.splice(snap[i]));
  const block = ctx.origBlocks[orig.blockIdx];
  let applied = 0;
  let failed = [];
  if (orig.kind === "text") {
    const origPlain = fallbackPlain(orig.raw, block);
    const keys = ctx.unitKeys ?? [];
    const k = keys[oi] ?? "";
    let occ = 0, total = 0;
    keys.forEach((x, i) => {
      if (x === k) {
        total++;
        if (i < oi) occ++;
      }
    });
    if (fallbackTextEdit(ctx, origPlain, fallbackPlain(edited.raw, block), occ, Math.max(total, 1))) applied = 1;
  } else {
    const o = tableUnitCells(orig), e = tableUnitCells(edited);
    if (o && e && o.length === e.length && o.every((r, i) => r.length === e[i].length) && o.every((r, i) => r.every((c, j) => !c.startsWith("\0") || c === e[i][j]))) {
      const ordinal = ctx.obTableOrdinals.size === ctx.scanTables.length ? ctx.obTableOrdinals.get(orig.blockIdx) : void 0;
      const r = fallbackTableEdits(ctx, ordinal !== void 0 ? ctx.scanTables[ordinal] : void 0, o, e);
      applied = r.applied;
      failed = r.failed;
    }
  }
  if (applied === 0) {
    removed.forEach((r, i) => ctx.sectionSplices[i].push(...r));
    return n;
  }
  ctx.skipped.length = skipSnap;
  for (const f of failed) ctx.skipped.push({ reason: "\uD45C \uCE78 \uC704\uCE58\uB97C \uCC3E\uC9C0 \uBABB\uD568 \u2014 \uC774 \uCE78\uB9CC \uBBF8\uC801\uC6A9", before: summarize(f.before), after: summarize(f.after) });
  return applied;
}
function handleModifiedUnit(orig, edited, ctx) {
  const block = ctx.origBlocks[orig.blockIdx];
  const skip = (reason) => {
    ctx.skipped.push({ reason, before: summarize(orig.raw), after: summarize(edited.raw) });
    return 0;
  };
  if (orig.role === "caption") return skip("\uD45C \uCEA1\uC158 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
  if (orig.kind === "separator" || orig.kind === "image") return skip("\uC774\uBBF8\uC9C0/\uAD6C\uBD84\uC120 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
  if (!block) return skip("\uBE14\uB85D \uB9E4\uD551 \uC2E4\uD328");
  if (orig.fragment && orig.part === void 0) return skip("\uBB38\uB2E8 \uBD84\uC808(\uAC15\uC81C \uC904\uBC14\uAFC8/\uBCD1\uD569 \uC720\uB2DB) \u2014 \uBD80\uBD84 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
  if (block.type === "table" && block.table) {
    if (orig.kind !== edited.kind) return skip("\uD45C \u2194 \uBE44\uD45C \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0 (\uD45C \uAD6C\uC870 \uBCC0\uACBD)");
    if (ctx.obTableOrdinals.size !== ctx.scanTables.length) return skip("\uD45C \uAC1C\uC218 \uBD88\uC77C\uCE58 \u2014 \uC18C\uC2A4\uB9F5 \uC2E0\uB8B0 \uBD88\uAC00");
    const ordinal = ctx.obTableOrdinals.get(orig.blockIdx);
    const scanTable = ordinal !== void 0 ? ctx.scanTables[ordinal] : void 0;
    if (!scanTable) return skip("\uD45C \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328");
    if (orig.kind === "gfm-table") return patchGfmTable(block.table, scanTable, orig, edited, ctx, skip);
    if (orig.kind === "html-table") return patchHtmlTable(block.table, scanTable, orig, edited, ctx, skip);
    return patchTextChunkTable(block.table, scanTable, orig, edited, ctx, skip);
  }
  if ((block.type === "paragraph" || block.type === "heading") && orig.kind === "text") {
    if (edited.kind === "text") return patchParagraphUnit(block, orig, edited, ctx, skip);
    if (edited.kind === "gfm-table") return convertParagraphToTable(block, orig, edited, ctx, skip);
    if (edited.kind === "html-table") return skip("\uBB38\uB2E8\u2192\uBCD1\uD569\uD45C(HTML) \uBCC0\uD658\uC740 \uBBF8\uC9C0\uC6D0 \u2014 GFM \uD45C(| \uD5E4\uB354 | \u2026 |)\uB85C \uC791\uC131\uD558\uC138\uC694");
  }
  return skip("\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uBE14\uB85D \uC720\uD615 \uBCC0\uACBD");
}
function extractParaPrIdRef(xml, start) {
  const gt = xml.indexOf(">", start);
  if (gt < 0) return null;
  const m = xml.slice(start, gt + 1).match(/paraPrIDRef="(\d+)"/);
  return m ? parseInt(m[1], 10) : null;
}
function convertParagraphToTable(block, orig, edited, ctx, skip) {
  const ti = ctx.tableInsert;
  if (!ti) return skip("\uBB38\uB2E8\u2192\uD45C \uBCC0\uD658 \uBD88\uAC00 \u2014 header \uC5D4\uD2B8\uB9AC(borderFills) \uD574\uC11D \uC2E4\uD328");
  const mapping = ctx.paraMap.get(orig.blockIdx);
  if (!mapping?.para) return skip("\uBB38\uB2E8 \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328 (\uBA38\uB9AC\uB9D0/\uAE00\uC0C1\uC790/\uCEA1\uC158 \uC601\uC5ED) \u2014 \uD45C \uBCC0\uD658 \uBD88\uAC00");
  const para = mapping.para;
  if (para.kind !== "body") return skip("\uBCF8\uBB38 \uC678 \uC601\uC5ED(\uD45C \uC140/\uAE00\uC0C1\uC790) \uBB38\uB2E8\uC758 \uD45C \uBCC0\uD658\uC740 \uBBF8\uC9C0\uC6D0");
  const scan = ctx.scans[para.sectionIndex];
  if (!scan) return skip("\uC139\uC158 \uB9E4\uD551 \uC2E4\uD328");
  const pEnd = findElementEnd(scan.xml, para.start);
  if (pEnd < 0) return skip("\uBB38\uB2E8 \uB05D \uC704\uCE58 \uD0D0\uC0C9 \uC2E4\uD328");
  const rows = parseGfmTable(edited.lines);
  if (rows.length === 0 || rows.every((r) => r.length === 0)) return skip("\uD45C \uB0B4\uC6A9\uC774 \uBE44\uC5B4 \uC788\uC74C");
  if (ti.borderFillId === null) {
    const inj = injectCellBorderFill(ti.headerXml, ti.nextId++);
    if (!inj) return skip("header <hh:borderFills> \uAD6C\uC870\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC5B4 \uD45C \uD14C\uB450\uB9AC \uC0DD\uC131 \uBD88\uAC00");
    ti.borderFillId = inj.borderFillId;
    ti.headerSplices.push(...inj.headerSplices);
  }
  const outerParaPrId = extractParaPrIdRef(scan.xml, para.start) ?? 0;
  const tableXml = buildTableParagraphXml(rows, {
    borderFillId: ti.borderFillId,
    outerParaPrId,
    cellParaPrId: 0,
    cellCharPrId: 0,
    tableId: ti.nextId++
  });
  ctx.sectionSplices[para.sectionIndex].push({ start: para.start, end: pEnd, replacement: tableXml });
  return 1;
}
function newTableParagraph(edited, outerParaPrId, ti) {
  if (!ti) return { reason: "\uD45C \uCD94\uAC00 \uBD88\uAC00 \u2014 header \uC5D4\uD2B8\uB9AC(borderFills) \uD574\uC11D \uC2E4\uD328" };
  const rows = parseGfmTable(edited.lines);
  if (rows.length === 0 || rows.every((r) => r.length === 0)) return { reason: "\uD45C \uB0B4\uC6A9\uC774 \uBE44\uC5B4 \uC788\uC74C" };
  if (ti.borderFillId === null) {
    const inj = injectCellBorderFill(ti.headerXml, ti.nextId++);
    if (!inj) return { reason: "header <hh:borderFills> \uAD6C\uC870\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC5B4 \uD45C \uD14C\uB450\uB9AC \uC0DD\uC131 \uBD88\uAC00" };
    ti.borderFillId = inj.borderFillId;
    ti.headerSplices.push(...inj.headerSplices);
  }
  return buildTableParagraphXml(rows, { borderFillId: ti.borderFillId, outerParaPrId, cellParaPrId: 0, cellCharPrId: 0, tableId: ti.nextId++ });
}
function patchParagraphUnit(block, orig, edited, ctx, skip) {
  const mapping = ctx.paraMap.get(orig.blockIdx);
  if (!mapping?.para) return skip("\uBB38\uB2E8 \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328 (\uBA38\uB9AC\uB9D0/\uAE00\uC0C1\uC790/\uCEA1\uC158 \uC601\uC5ED\uC774\uAC70\uB098 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58)");
  if (block.text && block.text.includes("\n")) return patchLineBreakParagraph(block, orig, edited, mapping, ctx, skip);
  const origInline = styledInline(textUnitInline(orig.raw, block));
  const newInline = styledInline(textUnitInline(edited.raw, block));
  let origPlain = origInline.plain;
  let newPlain = newInline.plain;
  const segsUsable = !block.footnoteText && !mapping.noteMarks?.length && !mapping.prefixStripped;
  if (block.footnoteText) {
    const origNote = block.footnoteBlocks ? origPlain.match(/\s*\(주: ([\s\S]*)\)$/)?.[1] : void 0;
    origPlain = origPlain.replace(/\s*\(주: [\s\S]*\)$/, "");
    const noteMatch = newPlain.match(/\s*\(주: ([\s\S]*)\)$/);
    if (noteMatch) {
      newPlain = newPlain.slice(0, noteMatch.index).trimEnd();
      if (normForMatch(noteMatch[1]) !== normForMatch(origNote ?? block.footnoteText)) {
        ctx.skipped.push({ reason: "\uAC01\uC8FC \uD14D\uC2A4\uD2B8 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 \u2014 \uBCF8\uBB38\uB9CC \uC801\uC6A9", before: block.footnoteText, after: noteMatch[1] });
      }
    } else {
      ctx.skipped.push({ reason: "\uAC01\uC8FC \uD45C\uAE30 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uAC01\uC8FC \uC720\uC9C0, \uBCF8\uBB38\uB9CC \uC801\uC6A9", before: `(\uC8FC: ${block.footnoteText})` });
    }
  }
  if (mapping.noteMarks?.length) {
    origPlain = removeNoteMarks(origPlain, mapping.noteMarks).text;
    const r = removeNoteMarks(newPlain, mapping.noteMarks);
    newPlain = r.text;
    if (r.missing.length) ctx.skipped.push({ reason: "\uAC01\uC8FC \uCC38\uC870 \uBD80\uD638 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uAC01\uC8FC \uC720\uC9C0, \uBCF8\uBB38\uB9CC \uC801\uC6A9", before: r.missing.join(" ") });
  }
  if (mapping.prefixStripped) {
    origPlain = stripShownHeadMarker(block.text, origPlain);
    const head = stripHeadMarker(block.text, newPlain);
    newPlain = head.text;
    if (head.note) ctx.skipped.push({ reason: head.note, after: summarize(newPlain), partial: true });
  }
  if (newPlain === origPlain) return skip("\uD14D\uC2A4\uD2B8 \uC678 \uBCC0\uACBD(\uD5E4\uB529 \uB808\uBCA8/\uC11C\uC2DD)\uB9CC \uAC10\uC9C0 \u2014 \uC2A4\uD0C0\uC77C \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
  if (sanitizeText(newPlain) !== newPlain && sanitizeText(origPlain) === origPlain) {
    return skip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uD328\uCE58 \uC2DC \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  }
  const xml = ctx.scans[mapping.para.sectionIndex]?.xml;
  const book = ctx.charBook;
  const off = newInline.plain.endsWith(newPlain) && origInline.plain.endsWith(origPlain) ? newInline.plain.length - newPlain.length : newInline.plain.startsWith(newPlain) && origInline.plain.startsWith(origPlain) ? 0 : -1;
  const style = book && off >= 0 && !mapping.noteMarks?.length ? {
    flags: flagsPerChar(newInline.segs, newInline.flags).slice(off),
    known: origInline.flags.reduce((a, b) => a | b, 0),
    flagsOf: (id) => book.flagsOf(id),
    variant: (id, f) => book.variant(id, f)
  } : void 0;
  const minimal = xml ? minimalTextSplices(mapping.para, xml, origPlain, newPlain, segsUsable ? origInline.segs : void 0, segsUsable ? newInline.segs : void 0, style) : null;
  const splices = (xml ? clickHereEditSplices(mapping.para, xml, origPlain, newPlain) : null) ?? minimal ?? (xml ? markerRunSplices(mapping.para, xml, newPlain) : null) ?? buildParagraphSplices(mapping.para, newPlain, xml);
  if (splices === null) return skip("\uBB38\uB2E8\uC5D0 \uD14D\uC2A4\uD2B8 \uB178\uB4DC\uB97C \uB9CC\uB4E4 \uC218 \uC5C6\uC74C");
  ctx.sectionSplices[mapping.para.sectionIndex].push(...splices);
  if (origInline.segs.length !== newInline.segs.length && (!minimal || !style || style.missed || restyledKept(origInline, newInline, origInline.plain, newInline.plain))) {
    ctx.skipped.push({ reason: EMPHASIS_NOTE, before: summarize(orig.raw), after: summarize(edited.raw), partial: true });
  }
  return 1;
}
function patchLineBreakParagraph(block, orig, edited, mapping, ctx, skip) {
  if (block.footnoteText || mapping.noteMarks?.length || mapping.prefixStripped) {
    return skip("\uAC15\uC81C \uC904\uBC14\uAFC8 \uBB38\uB2E8\uC758 \uAC01\uC8FC\xB7\uC790\uB3D9\uBC88\uD638 \u2014 \uC218\uC815 \uBBF8\uC9C0\uC6D0");
  }
  const plain = (raw) => parseEmphasis(textUnitInline(raw, block, "\n")).plain;
  let origNorm = plain(orig.raw);
  let newNorm = plain(edited.raw);
  if (newNorm === origNorm) return skip("\uD14D\uC2A4\uD2B8 \uC678 \uBCC0\uACBD(\uD5E4\uB529 \uB808\uBCA8/\uC11C\uC2DD)\uB9CC \uAC10\uC9C0 \u2014 \uC2A4\uD0C0\uC77C \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
  if (newNorm.split("\n").some((l) => sanitizeText(l) !== l) && origNorm.split("\n").every((l) => sanitizeText(l) === l)) {
    return skip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uD328\uCE58 \uC2DC \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  }
  if (orig.part !== void 0) {
    const parts = splitMarkdownUnits(blocksToMarkdown([block])).map((u) => plain(u.raw));
    if (parts[orig.part] !== origNorm) return skip("\uBB38\uB2E8 \uBD84\uC808(\uAC15\uC81C \uC904\uBC14\uAFC8) \uC870\uAC01 \uB9E4\uD551 \uC2E4\uD328 \u2014 \uBBF8\uC9C0\uC6D0");
    origNorm = parts.join("\n\n");
    parts[orig.part] = newNorm;
    newNorm = parts.join("\n\n");
  }
  const xml = ctx.scans[mapping.para.sectionIndex]?.xml;
  const splices = xml ? lineBreakTextSplices(mapping.para, xml, origNorm, newNorm) : null;
  if (!splices) return skip("\uAC15\uC81C \uC904\uBC14\uAFC8 \uBB38\uB2E8\uC744 \uC6D0\uBB38\uACFC \uB9DE\uB300\uC9C0 \uBABB\uD568 \u2014 \uBBF8\uC9C0\uC6D0");
  ctx.sectionSplices[mapping.para.sectionIndex].push(...splices);
  return 1;
}
function textUnitStyled(raw, block, sep = " ") {
  return styledInline(textUnitInline(raw, block, sep));
}
function textUnitInline(raw, block, sep = " ") {
  let text = raw.split("\n").map((l) => l.trim()).filter(Boolean).join(sep);
  if (block.type === "heading" || block.text && /^\[별표\s*\d+/.test(sanitizeText(block.text))) {
    text = text.replace(/^#{1,6}\s+/, "");
  }
  if (block.href) {
    const linkMatch = text.match(/^\[([\s\S]*)\]\([^)]*\)$/);
    if (linkMatch) text = linkMatch[1];
  }
  if (/^\*[^*][\s\S]*\*$/.test(text) && block.text && /^\([^)]*조[^)]*관련\)$/.test(sanitizeText(block.text))) {
    text = text.slice(1, -1);
  }
  return text;
}
function diffUnitLists(a, b) {
  const pairs = alignUnits(a.map((u) => looseRaw(u.raw)), b.map((u) => looseRaw(u.raw)));
  const stats = { added: 0, removed: 0, modified: 0, unchanged: 0 };
  const diffs = [];
  for (const [ai, bi] of pairs) {
    if (ai !== null && bi !== null) {
      if (looseRaw(a[ai].raw) === looseRaw(b[bi].raw)) {
        stats.unchanged++;
        continue;
      }
      stats.modified++;
      diffs.push({ type: "modified", before: unitToBlock(a[ai]), after: unitToBlock(b[bi]), similarity: normalizedSimilarity(a[ai].raw, b[bi].raw) });
    } else if (ai !== null) {
      stats.removed++;
      diffs.push({ type: "removed", before: unitToBlock(a[ai]) });
    } else if (bi !== null) {
      stats.added++;
      diffs.push({ type: "added", after: unitToBlock(b[bi]) });
    }
  }
  return { stats, diffs };
}
function looseRaw(raw) {
  return raw.replace(/\\~/g, "~");
}
function unitToBlock(u) {
  return { type: "paragraph", text: u.raw };
}
function u8ToArrayBuffer(u8) {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
}
async function resolveHeaderEntryName(zip) {
  for (const p of ["Contents/header.xml", "header.xml"]) {
    if (zip.file(p)) return p;
  }
  for (const mp of ["Contents/content.hpf", "content.hpf"]) {
    const f = zip.file(mp);
    if (!f) continue;
    const xml = await readZipEntry(f, "text");
    const m = xml.match(/<opf:item\b[^>]*\bid="header"[^>]*\bhref="([^"]+)"/i) || xml.match(/<opf:item\b[^>]*\bhref="([^"]*header[^"]*\.xml)"/i);
    if (m) {
      let href = m[1];
      if (!href.startsWith("/") && !href.startsWith("Contents/")) href = "Contents/" + href;
      if (zip.file(href)) return href;
    }
  }
  const found = Object.keys(zip.files).find((n) => /header\.xml$/i.test(n));
  return found ?? null;
}

// src/roundtrip/hwp5-char-shape.ts
var ATTR = 46;
var MASK = 1 | 2 | 3 << 2 | 1 << 15 | 1 << 16 | 7 << 18 | 15 << 26;
function hwpEmphasisFlags(attr) {
  return (attr & 2 ? EMPH_BOLD : 0) | (attr & 1 ? EMPH_ITALIC : 0) | (hasRealStrike(attr) ? EMPH_STRIKE : 0) | (hasRealUnderline(attr) ? EMPH_UNDERLINE : 0) | (attr & 1 << 15 ? EMPH_SUP : 0) | (attr & 1 << 16 ? EMPH_SUB : 0);
}
function withBitsAttr(attr, bits) {
  let a = attr;
  if (bits & EMPH_BOLD) a |= 2;
  if (bits & EMPH_ITALIC) a |= 1;
  if (bits & EMPH_UNDERLINE) a = a & ~(3 << 2) | 1 << 2;
  if (bits & EMPH_STRIKE) a = a & ~(7 << 18) & ~(15 << 26) | 1 << 18;
  if (bits & EMPH_SUP) a = a & ~(1 << 16) | 1 << 15;
  if (bits & EMPH_SUB) a = a & ~(1 << 15) | 1 << 16;
  return a >>> 0;
}
function withoutBits2(attr, bits) {
  let a = attr;
  if (bits & EMPH_BOLD) a &= ~2;
  if (bits & EMPH_ITALIC) a &= ~1;
  if (bits & EMPH_UNDERLINE) a &= ~(3 << 2);
  if (bits & EMPH_STRIKE) a &= ~(7 << 18);
  if (bits & EMPH_SUP) a &= ~(1 << 15);
  if (bits & EMPH_SUB) a &= ~(1 << 16);
  return a >>> 0;
}
function hwpCharBook(docInfo, creatable = false) {
  const datas = docInfo.filter((r) => r.tagId === TAG_DOC_CHAR_SHAPE).map((r) => r.data);
  const flags = [], keys = [];
  const register = (d) => {
    if (d.length < ATTR + 4) {
      flags.push(void 0);
      keys.push(void 0);
      return;
    }
    flags.push(hwpEmphasisFlags(d.readUInt32LE(ATTR)));
    const b = Buffer.from(d);
    b.writeUInt32LE((b.readUInt32LE(ATTR) & ~MASK) >>> 0, ATTR);
    keys.push(b.toString("hex"));
  };
  datas.forEach(register);
  const base = datas.length;
  const added = [];
  return {
    flagsOf: (id) => flags[id],
    variant(id, f) {
      if (flags[id] === f) return id;
      if (keys[id] === void 0) return void 0;
      for (let j = 0; j < flags.length; j++) if (keys[j] === keys[id] && flags[j] === f) return j;
      if (!creatable) return void 0;
      const src = id < base ? datas[id] : added[id - base];
      const d = Buffer.from(src);
      d.writeUInt32LE(withBitsAttr(withoutBits2(d.readUInt32LE(ATTR), flags[id] & ~f), f & ~flags[id]), ATTR);
      if (hwpEmphasisFlags(d.readUInt32LE(ATTR)) !== f) return void 0;
      added.push(d);
      register(d);
      return base + added.length - 1;
    },
    added: () => added
  };
}
function restyleInserted(csData, at, text, newAt, style, landing = at, toEnd = false) {
  let pairs = [];
  for (let o = 0; o + 8 <= csData.length; o += 8) pairs.push([csData.readUInt32LE(o), csData.readUInt32LE(o + 4)]);
  if (!pairs.length) return null;
  const idAt = (p) => pairs.reduce((id, [q, v]) => q <= p ? v : id, pairs[0][1]);
  const runId = idAt(landing);
  const runFlags = style?.book.flagsOf(runId);
  let changed = false;
  for (let k = 0; k < text.length; ) {
    const f = style?.flags[newAt + k] ?? 0;
    let e = k + 1;
    while (e < text.length && (style?.flags[newAt + e] ?? 0) === f) e++;
    const want = runFlags === void 0 || !style ? void 0 : runFlags & ~style.known | f;
    let id = want === void 0 || want === runFlags ? runId : style.book.variant(runId, want);
    if (id === void 0) {
      style.missed = (style.missed ?? 0) + 1;
      id = runId;
    }
    if (id !== idAt(at + k)) {
      const a = at + k, b = at + e, after = idAt(b);
      pairs = pairs.filter(([p]) => p < a || p > b);
      pairs.push([a, id]);
      if (!(toEnd && e === text.length && after === runId)) pairs.push([b, after]);
      pairs.sort((x, y) => x[0] - y[0]);
      changed = true;
    }
    k = e;
  }
  if (!changed) return null;
  const kept = pairs.filter((r, k) => k === 0 || r[1] !== pairs[k - 1][1]);
  const buf = Buffer.alloc(kept.length * 8);
  kept.forEach(([p, id], k) => {
    buf.writeUInt32LE(p >>> 0, k * 8);
    buf.writeUInt32LE(id >>> 0, k * 8 + 4);
  });
  return { buf, count: kept.length };
}
function cellLineStyles(before, after, book) {
  if (!book) return () => void 0;
  const a = cellStyledLines(after), b = cellStyledLines(before);
  return (i, text) => {
    const st = a[i];
    if (!st || !b[i] || st.plain.trim() !== text) return void 0;
    const lead = st.plain.length - st.plain.trimStart().length;
    return { flags: flagsPerChar(st.segs, st.flags).slice(lead), known: b[i].flags.reduce((x, y) => x | y, 0), book };
  };
}

// src/roundtrip/ole-surgeon.ts
var SECTOR = 512;
var MINI_SECTOR = 64;
var MINI_CUTOFF = 4096;
var FREESECT = 4294967295;
var ENDOFCHAIN = 4294967294;
var FATSECT = 4294967293;
var OleSurgeonError = class extends Error {
};
function replaceOleStream(file, path, newData) {
  const surgeon = new Surgeon(file);
  surgeon.replace(path, newData);
  return surgeon.finish();
}
function wipeFreeSectors(file) {
  const surgeon = new Surgeon(file);
  surgeon.wipeUnallocated();
  return surgeon.finish();
}
var Surgeon = class {
  buf;
  /** 논리 파일 길이 — buf는 성장 시 기하급수 capacity로 재할당되므로 buf.length와 다를 수 있음 */
  len;
  fat = [];
  /** FAT 배열을 구성하는 섹터 번호들 (DIFAT 순서) */
  fatSectors = [];
  miniFat = [];
  miniFatSectors = [];
  dirSectors = [];
  entries = [];
  /** replace()가 FREESECT로 해제한 섹터 — finish()에서 재할당 안 된 것만 0으로 지움 (데이터 잔존 방지) */
  freedSectors = [];
  freedMiniSectors = [];
  constructor(file) {
    if (file.length < SECTOR || file.readUInt32LE(0) !== 3759263696) {
      throw new OleSurgeonError("OLE \uC2DC\uADF8\uB2C8\uCC98\uAC00 \uC544\uB2D9\uB2C8\uB2E4");
    }
    if (file.readUInt16LE(26) !== 3 || file.readUInt16LE(30) !== 9) {
      throw new OleSurgeonError("CFB v3(512B \uC139\uD130)\uB9CC \uC9C0\uC6D0\uD569\uB2C8\uB2E4");
    }
    const padded = Math.ceil((file.length - SECTOR) / SECTOR) * SECTOR + SECTOR;
    this.buf = Buffer.alloc(padded);
    this.len = padded;
    file.copy(this.buf);
    this.loadFat();
    this.loadMiniFat();
    this.loadDirectory();
  }
  // ── 로드 ──
  loadFat() {
    const difat = [];
    for (let i = 0; i < 109; i++) difat.push(this.buf.readUInt32LE(76 + i * 4));
    let difatSector = this.buf.readUInt32LE(68);
    let guard = 0;
    while (difatSector !== ENDOFCHAIN && difatSector !== FREESECT && guard++ < 1e6) {
      const off = this.sectorOffset(difatSector);
      for (let i = 0; i < 127; i++) difat.push(this.buf.readUInt32LE(off + i * 4));
      difatSector = this.buf.readUInt32LE(off + 127 * 4);
    }
    this.fatSectors = difat.filter((s) => s !== FREESECT);
    for (const s of this.fatSectors) {
      const off = this.sectorOffset(s);
      for (let i = 0; i < 128; i++) this.fat.push(this.buf.readUInt32LE(off + i * 4));
    }
  }
  loadMiniFat() {
    const start = this.buf.readUInt32LE(60);
    this.miniFatSectors = start === ENDOFCHAIN || start === FREESECT ? [] : this.chain(start);
    for (const s of this.miniFatSectors) {
      const off = this.sectorOffset(s);
      for (let i = 0; i < 128; i++) this.miniFat.push(this.buf.readUInt32LE(off + i * 4));
    }
  }
  loadDirectory() {
    this.dirSectors = this.chain(this.buf.readUInt32LE(48));
    for (let si = 0; si < this.dirSectors.length; si++) {
      const off = this.sectorOffset(this.dirSectors[si]);
      for (let i = 0; i < 4; i++) {
        const e = off + i * 128;
        const nameLen = this.buf.readUInt16LE(e + 64);
        const name = nameLen >= 2 ? this.buf.subarray(e, e + nameLen - 2).toString("utf16le") : "";
        this.entries.push({
          index: si * 4 + i,
          name,
          type: this.buf[e + 66],
          left: this.buf.readInt32LE(e + 68),
          right: this.buf.readInt32LE(e + 72),
          child: this.buf.readInt32LE(e + 76),
          start: this.buf.readUInt32LE(e + 116),
          size: this.buf.readUInt32LE(e + 120)
        });
      }
    }
  }
  // ── 헬퍼 ──
  sectorOffset(n) {
    const off = SECTOR + n * SECTOR;
    if (n >= 4294967290 || off + SECTOR > this.len) throw new OleSurgeonError(`\uC139\uD130 \uBC94\uC704 \uCD08\uACFC: ${n}`);
    return off;
  }
  chain(start) {
    const out = [];
    let s = start;
    while (s !== ENDOFCHAIN) {
      if (s === FREESECT || s >= this.fat.length || out.length > this.fat.length) {
        throw new OleSurgeonError("FAT \uCCB4\uC778 \uC190\uC0C1");
      }
      out.push(s);
      s = this.fat[s];
    }
    return out;
  }
  miniChain(start) {
    const out = [];
    let s = start;
    while (s !== ENDOFCHAIN) {
      if (s === FREESECT || s >= this.miniFat.length || out.length > this.miniFat.length) {
        throw new OleSurgeonError("miniFAT \uCCB4\uC778 \uC190\uC0C1");
      }
      out.push(s);
      s = this.miniFat[s];
    }
    return out;
  }
  /** 디렉토리 트리에서 경로 해석 (형제 = L/R 이진 트리, 자식 = child) */
  findEntry(path) {
    const parts = path.replace(/^\//, "").split("/");
    let scope = this.entries[0]?.child ?? -1;
    let current;
    for (const part of parts) {
      const search = (idx) => {
        if (idx < 0 || idx >= this.entries.length) return void 0;
        const e = this.entries[idx];
        return search(e.left) ?? (e.name === part ? e : void 0) ?? search(e.right);
      };
      current = search(scope);
      if (!current) throw new OleSurgeonError(`\uC2A4\uD2B8\uB9BC \uC5C6\uC74C: ${path}`);
      scope = current.child;
    }
    if (!current || current.type !== 2) throw new OleSurgeonError(`\uC2A4\uD2B8\uB9BC\uC774 \uC544\uB2D8: ${path}`);
    return current;
  }
  rootEntry() {
    return this.entries[0];
  }
  // ── 할당 ──
  /**
   * FAT에서 빈 섹터 n개 확보 (부족하면 파일 끝에 추가) — 섹터 번호 목록 반환.
   * 확보 즉시 ENDOFCHAIN으로 마킹해 같은 수술 내 중복 할당을 방지한다 (체인 링크는
   * 호출자가 덮어씀).
   */
  allocSectors(n) {
    const out = [];
    for (let i = 0; i < this.fat.length && out.length < n; i++) {
      if (this.fat[i] !== FREESECT) continue;
      if (SECTOR + (i + 1) * SECTOR > this.len) continue;
      this.fat[i] = ENDOFCHAIN;
      const off = this.sectorOffset(i);
      this.buf.fill(0, off, off + SECTOR);
      out.push(i);
    }
    while (out.length < n) {
      this.ensureFatCapacity((this.len - SECTOR) / SECTOR + 2);
      const idx = this.appendSector();
      this.fat[idx] = ENDOFCHAIN;
      out.push(idx);
    }
    return out;
  }
  /**
   * 파일 끝에 빈 섹터 1개 추가 — 새 섹터 번호 반환.
   * 섹터마다 Buffer.concat(전체 복사)하면 대형 스트림 삽입이 O(n²)이라,
   * capacity를 기하급수(×2)로 재할당하고 논리 길이(len)만 늘린다 (amortized O(n)).
   * Buffer.alloc은 0으로 채워지고 len 너머엔 아무도 쓰지 않으므로 새 섹터는 항상 0.
   */
  appendSector() {
    const idx = (this.len - SECTOR) / SECTOR;
    if (this.len + SECTOR > this.buf.length) {
      const grown = Buffer.alloc(Math.max(this.buf.length * 2, this.len + SECTOR));
      this.buf.copy(grown, 0, 0, this.len);
      this.buf = grown;
    }
    this.len += SECTOR;
    return idx;
  }
  /** FAT 배열이 sectorCount개 엔트리를 담도록 확장 (FAT 섹터 추가 + DIFAT 갱신) */
  ensureFatCapacity(sectorCount) {
    while (this.fat.length < sectorCount) {
      const idx = this.appendSector();
      for (let i = 0; i < 128; i++) this.fat.push(FREESECT);
      this.fat[idx] = FATSECT;
      this.fatSectors.push(idx);
      const slot = this.fatSectors.length - 1;
      if (slot >= 109) throw new OleSurgeonError("DIFAT \uCCB4\uC778 \uD655\uC7A5\uC740 \uBBF8\uC9C0\uC6D0 (7MB \uCD08\uACFC \uCEE8\uD14C\uC774\uB108 \uC131\uC7A5)");
      this.buf.writeUInt32LE(idx, 76 + slot * 4);
      this.buf.writeUInt32LE(this.fatSectors.length, 44);
    }
  }
  /** miniFAT에서 빈 미니섹터 n개 확보 (mini stream 용량/miniFAT 확장 포함) */
  allocMiniSectors(n) {
    const root = this.rootEntry();
    const rootChain = root.start === ENDOFCHAIN || root.size === 0 ? [] : this.chain(root.start);
    let capacity = rootChain.length * (SECTOR / MINI_SECTOR);
    const out = [];
    for (let i = 0; i < Math.min(this.miniFat.length, capacity) && out.length < n; i++) {
      if (this.miniFat[i] === FREESECT) {
        this.miniFat[i] = ENDOFCHAIN;
        out.push(i);
      }
    }
    let nextIdx = capacity;
    while (out.length < n) {
      if (nextIdx >= this.miniFat.length) {
        const [s] = this.allocSectors(1);
        if (this.miniFatSectors.length > 0) this.fat[this.miniFatSectors[this.miniFatSectors.length - 1]] = s;
        else this.buf.writeUInt32LE(s, 60);
        this.miniFatSectors.push(s);
        this.buf.writeUInt32LE(this.miniFatSectors.length, 64);
        for (let i = 0; i < 128; i++) this.miniFat.push(FREESECT);
      }
      if (nextIdx >= capacity) {
        const [s] = this.allocSectors(1);
        if (rootChain.length > 0) this.fat[rootChain[rootChain.length - 1]] = s;
        else {
          root.start = s;
        }
        rootChain.push(s);
        capacity = rootChain.length * (SECTOR / MINI_SECTOR);
        root.size = Math.max(root.size, rootChain.length * SECTOR);
        this.writeDirEntry(root);
      }
      this.miniFat[nextIdx] = ENDOFCHAIN;
      out.push(nextIdx);
      nextIdx++;
    }
    return out;
  }
  // ── 기록 ──
  writeDirEntry(e) {
    const sector = this.dirSectors[Math.floor(e.index / 4)];
    const off = this.sectorOffset(sector) + e.index % 4 * 128;
    this.buf.writeUInt32LE(e.start, off + 116);
    this.buf.writeUInt32LE(e.size, off + 120);
  }
  flushFat() {
    for (let i = 0; i < this.fatSectors.length; i++) {
      const off = this.sectorOffset(this.fatSectors[i]);
      for (let j = 0; j < 128; j++) {
        const idx = i * 128 + j;
        this.buf.writeUInt32LE(idx < this.fat.length ? this.fat[idx] : FREESECT, off + j * 4);
      }
    }
    for (let i = 0; i < this.miniFatSectors.length; i++) {
      const off = this.sectorOffset(this.miniFatSectors[i]);
      for (let j = 0; j < 128; j++) {
        const idx = i * 128 + j;
        this.buf.writeUInt32LE(idx < this.miniFat.length ? this.miniFat[idx] : FREESECT, off + j * 4);
      }
    }
  }
  /** 미니섹터 k의 파일 내 바이트 오프셋 (root 체인 경유) */
  miniOffset(k, rootChain) {
    const within = k * MINI_SECTOR;
    const sec = rootChain[Math.floor(within / SECTOR)];
    if (sec === void 0) throw new OleSurgeonError("mini stream \uBC94\uC704 \uCD08\uACFC");
    return this.sectorOffset(sec) + within % SECTOR;
  }
  // ── 메인 ──
  replace(path, newData) {
    const entry = this.findEntry(path);
    if (entry.size > 0 && entry.start !== ENDOFCHAIN) {
      if (entry.size < MINI_CUTOFF) {
        for (const s of this.miniChain(entry.start)) {
          this.miniFat[s] = FREESECT;
          this.freedMiniSectors.push(s);
        }
      } else {
        for (const s of this.chain(entry.start)) {
          this.fat[s] = FREESECT;
          this.freedSectors.push(s);
        }
      }
    }
    if (newData.length < MINI_CUTOFF) {
      const count = Math.ceil(newData.length / MINI_SECTOR) || 1;
      const sectors = this.allocMiniSectors(count);
      const rootChain = this.chain(this.rootEntry().start);
      for (let i = 0; i < sectors.length; i++) {
        this.miniFat[sectors[i]] = i + 1 < sectors.length ? sectors[i + 1] : ENDOFCHAIN;
        const off = this.miniOffset(sectors[i], rootChain);
        this.buf.fill(0, off, off + MINI_SECTOR);
        newData.copy(this.buf, off, i * MINI_SECTOR, Math.min((i + 1) * MINI_SECTOR, newData.length));
      }
      entry.start = sectors[0];
    } else {
      const count = Math.ceil(newData.length / SECTOR);
      const sectors = this.allocSectors(count);
      for (let i = 0; i < sectors.length; i++) {
        this.fat[sectors[i]] = i + 1 < sectors.length ? sectors[i + 1] : ENDOFCHAIN;
        const off = this.sectorOffset(sectors[i]);
        this.buf.fill(0, off, off + SECTOR);
        newData.copy(this.buf, off, i * SECTOR, Math.min((i + 1) * SECTOR, newData.length));
      }
      entry.start = sectors[0];
    }
    entry.size = newData.length;
    this.writeDirEntry(entry);
  }
  /**
   * wipeFreeSectors 본체 — 어느 체인에도 닿지 않는 섹터·미니섹터와 스트림 꼬리 슬랙을 0으로.
   * FREESECT 표시를 믿지 않고 도달성으로 판정한다(쓰는 쪽에 따라 빈 FAT 칸을 ENDOFCHAIN 으로 채우기도 한다).
   */
  wipeUnallocated() {
    const used = /* @__PURE__ */ new Set([...this.fatSectors, ...this.miniFatSectors, ...this.dirSectors]);
    let d = this.buf.readUInt32LE(68);
    for (let guard = 0; d !== ENDOFCHAIN && d !== FREESECT && guard < 1e6; guard++) {
      used.add(d);
      d = this.buf.readUInt32LE(this.sectorOffset(d) + 127 * 4);
    }
    const root = this.rootEntry();
    const rootChain = root.start === ENDOFCHAIN || root.size === 0 ? [] : this.chain(root.start);
    for (const s of rootChain) used.add(s);
    const usedMini = /* @__PURE__ */ new Set();
    for (const e of this.entries) {
      if (e.type !== 2 || e.size === 0 || e.start === ENDOFCHAIN) continue;
      if (e.size < MINI_CUTOFF) {
        const chain = this.miniChain(e.start);
        for (const s of chain) usedMini.add(s);
        const tail = e.size - (chain.length - 1) * MINI_SECTOR;
        const off = this.miniOffset(chain[chain.length - 1], rootChain);
        if (tail > 0 && tail < MINI_SECTOR) this.buf.fill(0, off + tail, off + MINI_SECTOR);
      } else {
        const chain = this.chain(e.start);
        for (const s of chain) used.add(s);
        const tail = e.size - (chain.length - 1) * SECTOR;
        const off = this.sectorOffset(chain[chain.length - 1]);
        if (tail > 0 && tail < SECTOR) this.buf.fill(0, off + tail, off + SECTOR);
      }
    }
    for (let i = 0; SECTOR + (i + 1) * SECTOR <= this.len; i++) {
      if (!used.has(i)) this.buf.fill(0, SECTOR + i * SECTOR, SECTOR + (i + 1) * SECTOR);
    }
    const capacity = rootChain.length * (SECTOR / MINI_SECTOR);
    for (let i = 0; i < capacity; i++) {
      if (usedMini.has(i)) continue;
      const off = this.miniOffset(i, rootChain);
      this.buf.fill(0, off, off + MINI_SECTOR);
    }
  }
  finish() {
    this.wipeFreedSectors();
    this.flushFat();
    return this.len === this.buf.length ? this.buf : this.buf.subarray(0, this.len);
  }
  /** 해제 후 재할당되지 않고 남은 FREESECT 섹터의 바이트를 0으로 채움 (데이터 remanence 제거) */
  wipeFreedSectors() {
    for (const s of this.freedSectors) {
      if (this.fat[s] !== FREESECT) continue;
      const off = this.sectorOffset(s);
      this.buf.fill(0, off, off + SECTOR);
    }
    if (this.freedMiniSectors.length > 0) {
      const root = this.rootEntry();
      const rootChain = root.start === ENDOFCHAIN || root.size === 0 ? [] : this.chain(root.start);
      for (const s of this.freedMiniSectors) {
        if (this.miniFat[s] !== FREESECT) continue;
        const off = this.miniOffset(s, rootChain);
        this.buf.fill(0, off, off + MINI_SECTOR);
      }
    }
  }
};

// src/roundtrip/hwp5-para-stage.ts
function tokenizeParaText(data) {
  const toks = [];
  let i = 0;
  while (i + 1 < data.length) {
    const ch = data.readUInt16LE(i);
    const start = i;
    i += 2;
    if (ch >= 32) {
      let units = 1;
      if (ch >= 55296 && ch <= 56319 && i + 1 < data.length) {
        const lo = data.readUInt16LE(i);
        if (lo >= 56320 && lo <= 57343) {
          i += 2;
          units = 2;
        }
      }
      toks.push({ start, end: i, units, plain: true, visible: true });
      continue;
    }
    switch (ch) {
      case 0:
      case 24:
      case 25:
      case 30:
      case 31:
        toks.push({ start, end: i, units: 1, plain: false, visible: true });
        break;
      case 9:
        if (i + 14 <= data.length) i += 14;
        toks.push({ start, end: i, units: 1, plain: false, visible: true });
        break;
      case 13:
        toks.push({ start, end: i, units: 1, plain: false, visible: false });
        break;
      case 10:
        if (i + 16 <= data.length && data.readUInt16LE(i) === 11) {
          i += 16;
          toks.push({ start, end: i, units: 1, plain: false, visible: false });
        } else {
          toks.push({ start, end: i, units: 1, plain: true, visible: true });
        }
        break;
      default: {
        const ext = isExtendedOnlyCtrlChar(ch);
        const inl = ch >= 4 && ch <= 9 || ch >= 19 && ch <= 20;
        if ((ext || inl) && i + 14 <= data.length) i += 14;
        toks.push({ start, end: i, units: 1, plain: false, visible: false });
        break;
      }
    }
  }
  if (i !== data.length) return null;
  return toks;
}
function splitParaText(data) {
  const toks = tokenizeParaText(data);
  if (!toks) return null;
  let firstP = -1, lastP = -1;
  for (let k = 0; k < toks.length; k++) if (toks[k].plain) {
    if (firstP < 0) firstP = k;
    lastP = k;
  }
  if (firstP < 0) {
    if (toks.some((t) => t.visible)) return null;
    let cut = data.length;
    for (const t of toks) if (data.readUInt16LE(t.start) === 13) {
      cut = t.start;
      break;
    }
    return {
      prefix: data.subarray(0, cut),
      prefixUnits: cut / 2,
      core: "",
      suffix: data.subarray(cut),
      suffixUnits: (data.length - cut) / 2
    };
  }
  for (let k = firstP; k <= lastP; k++) if (!toks[k].plain) return null;
  for (let k = 0; k < firstP; k++) if (toks[k].visible) return null;
  for (let k = lastP + 1; k < toks.length; k++) if (toks[k].visible) return null;
  const prefixEnd = toks[firstP].start;
  const coreEnd = toks[lastP].end;
  const prefixUnits = prefixEnd / 2;
  const suffixUnits = (data.length - coreEnd) / 2;
  return {
    prefix: data.subarray(0, prefixEnd),
    prefixUnits,
    core: data.subarray(prefixEnd, coreEnd).toString("utf16le"),
    suffix: data.subarray(coreEnd),
    suffixUnits
  };
}
function rebuildCharShape(csData, coreStartUnit) {
  const pairs = [];
  for (let o = 0; o + 8 <= csData.length; o += 8) pairs.push([csData.readUInt32LE(o), csData.readUInt32LE(o + 4)]);
  if (pairs.length === 0) return { buf: Buffer.from(csData.subarray(0, 8)), count: 1 };
  let coreId = pairs[0][1];
  for (const [p, id] of pairs) if (p <= coreStartUnit) coreId = id;
  const kept = pairs.filter(([p]) => p < coreStartUnit);
  if (kept.length === 0 || kept[kept.length - 1][1] !== coreId) kept.push([coreStartUnit, coreId]);
  const buf = Buffer.alloc(kept.length * 8);
  kept.forEach(([p, id], k) => {
    buf.writeUInt32LE(p >>> 0, k * 8);
    buf.writeUInt32LE(id >>> 0, k * 8 + 4);
  });
  return { buf, count: kept.length };
}
function restyleSpan(csData, at, end) {
  const pairs = [];
  for (let o = 0; o + 8 <= csData.length; o += 8) pairs.push([csData.readUInt32LE(o), csData.readUInt32LE(o + 4)]);
  const idAt = (p) => pairs.reduce((id, [q, v]) => q <= p ? v : id, pairs[0][1]);
  const out = pairs.filter(([p]) => p < at || p > end);
  out.push([at, idAt(at - 1)], [end, idAt(end)]);
  out.sort((a, b) => a[0] - b[0]);
  const kept = out.filter((r, k) => k === 0 || r[1] !== out[k - 1][1]);
  const buf = Buffer.alloc(kept.length * 8);
  kept.forEach(([p, id], k) => {
    buf.writeUInt32LE(p >>> 0, k * 8);
    buf.writeUInt32LE(id >>> 0, k * 8 + 4);
  });
  return { buf, count: kept.length };
}
function shiftCharShape(csData, start, end, newLen) {
  const pairs = [];
  for (let o = 0; o + 8 <= csData.length; o += 8) pairs.push([csData.readUInt32LE(o), csData.readUInt32LE(o + 4)]);
  if (pairs.length === 0) return { buf: Buffer.from(csData.subarray(0, 8)), count: 1 };
  const delta = newLen - (end - start);
  const out = [];
  let inRange;
  for (const [p, id] of pairs) {
    if (p <= start) out.push([p, id]);
    else if (p <= end) inRange = id;
    else {
      if (inRange !== void 0) {
        out.push([start + newLen, inRange]);
        inRange = void 0;
      }
      out.push([p + delta, id]);
    }
  }
  if (inRange !== void 0) out.push([start + newLen, inRange]);
  const kept = [];
  for (const [p, id] of out) {
    const last = kept[kept.length - 1];
    if (last && last[0] === p) last[1] = id;
    else if (last && last[1] === id) continue;
    else kept.push([p, id]);
  }
  const buf = Buffer.alloc(kept.length * 8);
  kept.forEach(([p, id], k) => {
    buf.writeUInt32LE(p >>> 0, k * 8);
    buf.writeUInt32LE(id >>> 0, k * 8 + 4);
  });
  return { buf, count: kept.length };
}
function synthesizeLineSegs(lineSegData, newRaw, startUnits) {
  if (lineSegData.length < 36) return null;
  const seg0 = lineSegData.subarray(0, 36);
  const vPos0 = seg0.readInt32LE(4);
  const pitch = seg0.readInt32LE(8) + seg0.readInt32LE(20);
  if (pitch <= 0) return null;
  const lines = newRaw.split("\n");
  const segs = [];
  let pos = startUnits;
  for (let k = 0; k < lines.length; k++) {
    const s = Buffer.from(seg0);
    s.writeUInt32LE((k === 0 ? 0 : pos) >>> 0, 0);
    s.writeInt32LE(vPos0 + k * pitch, 4);
    segs.push(s);
    pos += lines[k].length + 1;
  }
  return { buf: Buffer.concat(segs), count: lines.length };
}
function stageParaPatch(scan, para, newPlain, skip, keepLineseg, origPlain, style) {
  if (!scan.safe) return skip("\uC139\uC158 \uB808\uCF54\uB4DC \uC7AC\uC9C1\uB82C\uD654 \uBD88\uC77C\uCE58 \u2014 \uC548\uC804\uC744 \uC704\uD574 \uC774 \uC139\uC158\uC740 \uBBF8\uC9C0\uC6D0");
  if (para.textIdx === -2) return skip("\uBCF5\uC218 PARA_TEXT \uB808\uCF54\uB4DC \uBB38\uB2E8 \u2014 \uBBF8\uC9C0\uC6D0 (v1)");
  if (para.rangeTagCount > 0) return skip("\uBC94\uC704 \uD0DC\uADF8(\uD615\uAD11\uD39C/\uAD50\uC815\uBD80\uD638) \uBB38\uB2E8 \u2014 \uBBF8\uC9C0\uC6D0 (v1)");
  if (para.charShapeIdx < 0) return skip("\uBB38\uB2E8 \uB808\uCF54\uB4DC \uAD6C\uC131 \uBE44\uC815\uD615 \u2014 \uBBF8\uC9C0\uC6D0");
  if (scan.repl.has(para.headerIdx)) return skip("\uB3D9\uC77C \uBB38\uB2E8 \uC911\uBCF5 \uC218\uC815 \u2014 \uCCAB \uC218\uC815\uB9CC \uC801\uC6A9");
  if (/[\u0000-\u0009\u000b-\u001f]/.test(newPlain)) return skip("\uC0C8 \uD14D\uC2A4\uD2B8\uC5D0 \uC81C\uC5B4\uBB38\uC790 \uD3EC\uD568 \u2014 \uBBF8\uC9C0\uC6D0");
  const records = scan.records;
  const headerRec = records[para.headerIdx];
  const charShapeRec = records[para.charShapeIdx];
  if (charShapeRec.data.length < 8) {
    return skip("CHAR_SHAPE \uB808\uCF54\uB4DC \uBE44\uC815\uD615 \u2014 \uBBF8\uC9C0\uC6D0");
  }
  if (para.textIdx === -1) {
    const nCharsLow = para.nCharsRaw & 2147483647;
    if (nCharsLow > 1) return skip("PARA_TEXT \uC5C6\uB294 \uBB38\uB2E8\uC758 nChars \uBE44\uC815\uD615 \u2014 \uBBF8\uC9C0\uC6D0");
    const paraEnd = nCharsLow === 1 ? Buffer.from([13, 0]) : Buffer.alloc(0);
    const at = para.headerIdx + 1;
    const list = scan.inserts.get(at) ?? [];
    list.push({ tagId: TAG_PARA_TEXT, level: headerRec.level + 1, data: Buffer.concat([Buffer.from(newPlain, "utf16le"), paraEnd]) });
    scan.inserts.set(at, list);
    const newHeader2 = Buffer.from(headerRec.data);
    newHeader2.writeUInt32LE((para.nCharsRaw & 2147483648 | newPlain.length + nCharsLow) >>> 0, 0);
    const cs2 = rebuildCharShape(charShapeRec.data, 0);
    scan.repl.set(para.charShapeIdx, cs2.buf);
    newHeader2.writeUInt16LE(cs2.count, 12);
    stageLineSegs(scan, para, newHeader2, newPlain, 0, newPlain.length + nCharsLow, keepLineseg);
    scan.repl.set(para.headerIdx, newHeader2);
    return 1;
  }
  if (para.guides.length) {
    return stageInlineEdit(scan, para, newPlain, origPlain ?? para.rawText.trim(), keepLineseg, style) ? 1 : skip("\uBBF8\uAE30\uC785 \uB204\uB984\uD2C0 \uBB38\uB2E8 \u2014 \uD3B8\uC9D1\uC774 \uB204\uB984\uD2C0\xB7\uC81C\uC5B4 \uBB38\uC790\uC5D0 \uAC78\uCCD0 \uBBF8\uC9C0\uC6D0");
  }
  const textRec = records[para.textIdx];
  const seg = splitParaText(textRec.data);
  if (!seg) {
    if (origPlain !== void 0 && stageInlineEdit(scan, para, newPlain, origPlain, keepLineseg, style)) return 1;
    return skip(para.ctrlMask !== 0 ? "\uCEE8\uD2B8\uB864 \uBB38\uC790(\uD0ED/\uD544\uB4DC/\uD2B9\uC218\uACF5\uBC31 \uB4F1 \uD14D\uC2A4\uD2B8 \uC911\uAC04) \uD3EC\uD568 \uBB38\uB2E8 \u2014 \uBBF8\uC9C0\uC6D0 (v1)" : "PARA_TEXT \uC7AC\uAD6C\uC131 \uBD88\uC77C\uCE58 \u2014 \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  }
  if (seg.core !== para.rawText) return skip("PARA_TEXT \uC7AC\uAD6C\uC131 \uBD88\uC77C\uCE58 \u2014 \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  const edits = origPlain !== void 0 ? alignedTextEdits(para.rawText, origPlain, newPlain) : null;
  const desc = edits?.length ? [...edits].sort((x, y) => y.start - x.start) : void 0;
  const lead = para.rawText.match(/^\s*/)[0];
  const trail = para.rawText.match(/\s*$/)[0];
  const newRaw = desc ? desc.reduce((t, e) => t.slice(0, e.start) + e.text + t.slice(e.end), para.rawText) : para.rawText.trim() === para.rawText ? newPlain : lead + newPlain + trail;
  const newText = Buffer.concat([seg.prefix, Buffer.from(newRaw, "utf16le"), seg.suffix]);
  scan.repl.set(para.textIdx, newText);
  const newHeader = Buffer.from(headerRec.data);
  const nChars = seg.prefixUnits + newRaw.length + seg.suffixUnits;
  newHeader.writeUInt32LE((para.nCharsRaw & 2147483648 | nChars) >>> 0, 0);
  let cs = desc ? desc.reduce((c, e) => shiftCharShape(c.buf, seg.prefixUnits + e.start, seg.prefixUnits + e.end, e.text.length), { buf: charShapeRec.data, count: 0 }) : rebuildCharShape(charShapeRec.data, seg.prefixUnits);
  let delta = 0;
  for (const e of desc ? [...desc].reverse() : []) {
    const at = e.start + delta;
    if (e.text) {
      const landing = e.start === e.end && e.start === para.rawText.length && at > 0 ? at - 1 : at;
      const toEnd = e.end === para.rawText.length && seg.suffix.length === 2 && seg.suffix.readUInt16LE(0) === 13;
      cs = restyleInserted(cs.buf, seg.prefixUnits + at, e.text, e.at ?? 0, style, seg.prefixUnits + landing, toEnd) ?? cs;
    }
    delta += e.text.length - (e.end - e.start);
  }
  scan.repl.set(para.charShapeIdx, cs.buf);
  newHeader.writeUInt16LE(cs.count, 12);
  stageLineSegs(scan, para, newHeader, newRaw, seg.prefixUnits, nChars, keepLineseg);
  scan.repl.set(para.headerIdx, newHeader);
  return 1;
}
function stageInlineEdit(scan, para, newPlain, origPlain, keepLineseg, style) {
  if (origPlain.includes("\n") || newPlain.includes("\n")) return false;
  const data = scan.records[para.textIdx].data;
  const toks = tokenizeParaText(data);
  if (!toks) return false;
  const spans = [];
  const guideAt = /* @__PURE__ */ new Map();
  let text = "", full = 0;
  for (const tok of toks) {
    const st = createParaTextState();
    appendParaText(st, data.subarray(tok.start, tok.end));
    const g = st.text.length > 0 ? para.guides.findIndex((x) => full >= x.start && full + st.text.length <= x.end) : -1;
    const hidden = g >= 0;
    if (hidden) {
      const at = guideAt.get(g);
      if (at) at.byteEnd = tok.end;
      else guideAt.set(g, { vis: text.length, byteStart: tok.start, byteEnd: tok.end });
    }
    const part = hidden ? "" : st.text;
    spans.push({ from: text.length, to: text.length + part.length, tok, hidden });
    text += part;
    full += st.text.length;
  }
  if (text !== para.rawText) return false;
  const found = !origPlain && !text.trim() ? [{ start: 0, end: 0, text: newPlain, at: 0 }] : alignedTextEdits(text, origPlain, newPlain);
  if (!found?.length) return false;
  const byteRange = (e2) => {
    if (e2.start === e2.end) {
      const at = spans.find((x) => x.from === e2.start && x.to > x.from) ?? spans.find((x) => x.to === e2.start && x.to > x.from);
      if (!at) return null;
      const b = at.from === e2.start ? at.tok.start : at.tok.end;
      return { byteStart: b, byteEnd: b, landing: at.from !== e2.start ? b / 2 - 1 : void 0 };
    }
    const hit = spans.filter((x) => x.from < e2.end && x.to > e2.start);
    if (!hit.length || hit.some((x) => !x.tok.plain || x.from < e2.start || x.to > e2.end)) return null;
    const byteStart = hit[0].tok.start, byteEnd = hit[hit.length - 1].tok.end;
    if (toks.some((t) => t.start >= byteStart && t.end <= byteEnd && !t.plain)) return null;
    if (spans.some((x) => x.hidden && x.tok.start >= byteStart && x.tok.end <= byteEnd)) return null;
    return { byteStart, byteEnd };
  };
  const visibleAfter = (list) => [...list].sort((x, y) => y.start - x.start).reduce((t, e2) => t.slice(0, e2.start) + e2.text + t.slice(e2.end), text);
  if (found.length > 1) {
    const ranges = found.map(byteRange);
    if (ranges.every((r) => r)) {
      return stageTextBytes(scan, para, found.map((h, k) => ({ ...ranges[k], text: h.text, at: h.at ?? 0 })), visibleAfter(found), keepLineseg, false, style);
    }
  }
  const last = found[found.length - 1];
  const e = found.length === 1 ? found[0] : { start: found[0].start, end: last.end, text: newPlain.slice(found[0].at ?? 0, (last.at ?? 0) + last.text.length), at: found[0].at };
  const fillGuide = e.start === e.end && e.text.trim() ? [...guideAt].find(([, at]) => !text.slice(Math.min(e.start, at.vis), Math.max(e.start, at.vis)).trim()) : void 0;
  if (fillGuide) {
    const [g, at] = fillGuide;
    const value = /\s$/.test(text.slice(0, at.vis)) ? e.text.trimStart() : e.text;
    const ctrl = Buffer.from(scan.records[para.guides[g].ctrl].data);
    ctrl.writeUInt32LE((ctrl.readUInt32LE(4) | 1 << 15) >>> 0, 4);
    scan.repl.set(para.guides[g].ctrl, ctrl);
    return stageTextBytes(
      scan,
      para,
      [{ byteStart: at.byteStart, byteEnd: at.byteEnd, text: value, at: 0 }],
      text.slice(0, at.vis) + value + text.slice(at.vis),
      keepLineseg,
      true
    );
  }
  const range = byteRange(e);
  if (!range) return false;
  return stageTextBytes(scan, para, [{ ...range, text: e.text, at: e.at ?? 0 }], visibleAfter([e]), keepLineseg, false, style);
}
function stageTextBytes(scan, para, edits, newVisible, keepLineseg, restyle = false, style) {
  const data = scan.records[para.textIdx].data;
  const records = scan.records;
  const newHeader = Buffer.from(records[para.headerIdx].data);
  const desc = [...edits].sort((x, y) => y.byteStart - x.byteStart);
  let out = data;
  let cs = { buf: records[para.charShapeIdx].data, count: 0 };
  for (const e of desc) {
    const rep = Buffer.from(e.text, "utf16le");
    out = Buffer.concat([out.subarray(0, e.byteStart), rep, out.subarray(e.byteEnd)]);
    cs = shiftCharShape(cs.buf, e.byteStart / 2, e.byteEnd / 2, rep.length / 2);
  }
  const nChars = out.length / 2;
  newHeader.writeUInt32LE((para.nCharsRaw & 2147483648 | nChars) >>> 0, 0);
  let delta = 0;
  for (const e of [...desc].reverse()) {
    const at = e.byteStart / 2 + delta;
    if (restyle) cs = restyleSpan(cs.buf, at, at + e.text.length);
    else if (e.text) {
      const toEnd = data.length - e.byteEnd === 2 && data.readUInt16LE(e.byteEnd) === 13;
      cs = restyleInserted(cs.buf, at, e.text, e.at, style, e.landing !== void 0 ? e.landing + delta : at, toEnd) ?? cs;
    }
    delta += e.text.length - (e.byteEnd - e.byteStart) / 2;
  }
  scan.repl.set(para.textIdx, out);
  scan.repl.set(para.charShapeIdx, cs.buf);
  newHeader.writeUInt16LE(cs.count, 12);
  stageLineSegs(scan, para, newHeader, newVisible, 0, nChars, keepLineseg);
  scan.repl.set(para.headerIdx, newHeader);
  return true;
}
function stageLineSegs(scan, para, newHeader, newRaw, startUnits, nChars, keepLineseg) {
  if (para.lineSegIdx < 0) return;
  const lineSegData = scan.records[para.lineSegIdx].data;
  if (!keepLineseg) {
    scan.repl.set(para.lineSegIdx, null);
    newHeader.writeUInt16LE(0, 16);
  } else if (newRaw.includes("\n")) {
    const synth = synthesizeLineSegs(lineSegData, newRaw, startUnits);
    if (synth) {
      scan.repl.set(para.lineSegIdx, synth.buf);
      newHeader.writeUInt16LE(synth.count, 16);
    }
  } else {
    const segCount = Math.floor(lineSegData.length / 36);
    let keep = 1;
    while (keep < segCount && lineSegData.readUInt32LE(keep * 36) < nChars) keep++;
    if (keep < segCount) {
      scan.repl.set(para.lineSegIdx, Buffer.from(lineSegData.subarray(0, keep * 36)));
      newHeader.writeUInt16LE(keep, 16);
    }
  }
}

// src/roundtrip/hwp5-patch.ts
var require2 = createRequire(import.meta.url);
var CFB = require2("cfb");
var TAG_PARA_LINE_SEG = 69;
function cid(s) {
  return (s.charCodeAt(0) << 24 | s.charCodeAt(1) << 16 | s.charCodeAt(2) << 8 | s.charCodeAt(3)) >>> 0;
}
var CTRL_TBL = cid("tbl ");
var CTRL_GSO = cid("gso ");
function swap32(id) {
  return ((id & 255) << 24 | (id >>> 8 & 255) << 16 | (id >>> 16 & 255) << 8 | id >>> 24 & 255) >>> 0;
}
function isCtrl(rec, id) {
  if (rec.tagId !== TAG_CTRL_HEADER || rec.data.length < 4) return false;
  const raw = rec.data.readUInt32LE(0);
  return raw === id || swap32(raw) === id;
}
function readRecordsStrict(stream) {
  const recs = [];
  let off = 0;
  while (off < stream.length) {
    if (off + 4 > stream.length) return null;
    const h = stream.readUInt32LE(off);
    off += 4;
    const tagId = h & 1023;
    const level = h >>> 10 & 1023;
    let size = h >>> 20 & 4095;
    if (size === 4095) {
      if (off + 4 > stream.length) return null;
      size = stream.readUInt32LE(off);
      off += 4;
    }
    if (off + size > stream.length) return null;
    recs.push({ tagId, level, data: stream.subarray(off, off + size) });
    off += size;
  }
  return recs;
}
function serializeRecords(recs, repl, inserts) {
  const parts = [];
  const push = (tagId, level, data) => {
    const ext = data.length >= 4095;
    const header = Buffer.alloc(ext ? 8 : 4);
    header.writeUInt32LE((tagId & 1023 | (level & 1023) << 10 | (ext ? 4095 : data.length) << 20) >>> 0, 0);
    if (ext) header.writeUInt32LE(data.length, 4);
    parts.push(header, data);
  };
  for (let i = 0; i < recs.length; i++) {
    for (const ins of inserts?.get(i) ?? []) push(ins.tagId, ins.level, ins.data);
    const data = repl?.get(i);
    if (data !== null) push(recs[i].tagId, recs[i].level, data ?? recs[i].data);
  }
  return Buffer.concat(parts);
}
function scanSection(stream, sectionIndex, compressed) {
  const records = readRecordsStrict(stream);
  if (!records) return { records: [], safe: false, paras: [], tables: [], compressed, repl: /* @__PURE__ */ new Map(), inserts: /* @__PURE__ */ new Map() };
  const safe = serializeRecords(records).equals(stream);
  const parent = new Int32Array(records.length).fill(-1);
  const stack = [];
  for (let i = 0; i < records.length; i++) {
    while (stack.length > 0 && records[stack[stack.length - 1]].level >= records[i].level) stack.pop();
    parent[i] = stack.length > 0 ? stack[stack.length - 1] : -1;
    stack.push(i);
  }
  const ancestorCtrl = (i, id) => {
    for (let p = parent[i]; p >= 0; p = parent[p]) if (isCtrl(records[p], id)) return true;
    return false;
  };
  const paras = [];
  const parasByHeader = /* @__PURE__ */ new Map();
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    if (rec.tagId !== TAG_PARA_HEADER || rec.data.length < 18) continue;
    let textIdx = -1;
    let charShapeIdx = -1;
    let lineSegIdx = -1;
    const state = createParaTextState();
    const ctrlRecs = [];
    for (let j = i + 1; j < records.length && records[j].level > rec.level; j++) {
      if (records[j].level !== rec.level + 1) continue;
      const t = records[j].tagId;
      if (t === TAG_PARA_TEXT) {
        textIdx = textIdx === -1 ? j : -2;
        appendParaText(state, records[j].data);
      } else if (t === TAG_CHAR_SHAPE && charShapeIdx === -1) charShapeIdx = j;
      else if (t === TAG_PARA_LINE_SEG && lineSegIdx === -1) lineSegIdx = j;
      else if (t === TAG_CTRL_HEADER) ctrlRecs.push(j);
    }
    const guides = [];
    for (const r of [...state.fieldRanges].sort((a, b) => a.start - b.start)) {
      const ctrl = ctrlRecs[r.ctrlIdx] ?? -1;
      const guide = ctrl >= 0 ? unfilledClickHereGuide(records[ctrl].data) : void 0;
      if (guide === void 0 || !isClickHereGuideText(state.text.slice(r.start, r.end), guide)) continue;
      if (guides.length && r.start < guides[guides.length - 1].end) continue;
      guides.push({ start: r.start, end: r.end, ctrl });
    }
    let rawText = state.text;
    for (const g of [...guides].reverse()) rawText = rawText.slice(0, g.start) + rawText.slice(g.end);
    let ctrlSeen = false, nonGso = false;
    for (let a = parent[i]; a >= 0; a = parent[a]) {
      if (records[a].tagId === TAG_CTRL_HEADER) {
        ctrlSeen = true;
        if (!isCtrl(records[a], CTRL_GSO)) nonGso = true;
      }
    }
    const kind = !ctrlSeen || !nonGso ? "body" : "other";
    const para = {
      sectionIndex,
      headerIdx: i,
      kind,
      textIdx,
      charShapeIdx,
      lineSegIdx,
      rangeTagCount: rec.data.readUInt16LE(14),
      ctrlMask: rec.data.readUInt32LE(4),
      nCharsRaw: rec.data.readUInt32LE(0),
      rawText,
      guides
    };
    paras.push(para);
    parasByHeader.set(i, para);
  }
  const scanTable = (i, depth) => {
    const ctrlLevel = records[i].level;
    let rows = 0, cols = 0, tableIdx = -1;
    for (let j2 = i + 1; j2 < records.length && records[j2].level > ctrlLevel; j2++) {
      if (records[j2].level === ctrlLevel + 1 && records[j2].tagId === TAG_TABLE && records[j2].data.length >= 8) {
        rows = records[j2].data.readUInt16LE(4);
        cols = records[j2].data.readUInt16LE(6);
        tableIdx = j2;
        break;
      }
    }
    if (tableIdx < 0 || rows === 0 || cols === 0) return null;
    const cells = /* @__PURE__ */ new Map();
    let j = tableIdx + 1;
    while (j < records.length && records[j].level > ctrlLevel) {
      if (records[j].tagId !== TAG_LIST_HEADER) {
        j++;
        continue;
      }
      const lh = records[j];
      const cellLevel = lh.level;
      const cellParas = [];
      const cellTables = [];
      let k = j + 1;
      while (k < records.length) {
        const r = records[k];
        if (r.level < cellLevel) break;
        if (r.level === cellLevel && (r.tagId === TAG_LIST_HEADER || r.tagId === TAG_TABLE)) break;
        if (r.level === cellLevel && r.tagId === TAG_PARA_HEADER) {
          const cp = parasByHeader.get(k);
          if (cp) {
            cp.kind = "cell";
            cellParas.push(cp);
          }
        }
        if (r.level === cellLevel + 1 && depth < 8 && isCtrl(r, CTRL_TBL) && records[parent[k]]?.tagId === TAG_PARA_HEADER) {
          const nested = scanTable(k, depth + 1);
          if (nested) cellTables.push(nested);
        }
        k++;
      }
      if (lh.data.length >= 16) {
        cells.set(`${lh.data.readUInt16LE(10)},${lh.data.readUInt16LE(8)}`, { paras: cellParas, tables: cellTables });
      }
      j = k;
    }
    return { sectionIndex, rows, cols, cells };
  };
  const tables = [];
  for (let i = 0; i < records.length; i++) {
    if (!isCtrl(records[i], CTRL_TBL) || ancestorCtrl(i, CTRL_TBL)) continue;
    const t = scanTable(i, 0);
    if (t) tables.push(t);
  }
  return { records, safe, paras, tables, compressed, repl: /* @__PURE__ */ new Map(), inserts: /* @__PURE__ */ new Map() };
}
async function patchHwp(original, editedMarkdown, options) {
  if (detectFormat(new Uint8Array(original.subarray(0, 512)).buffer) !== "hwp") return patchHwpx(original, editedMarkdown, options);
  const skipped = [];
  let applied = 0;
  const originalBuf = Buffer.from(original.buffer, original.byteOffset, original.byteLength);
  let cfb;
  try {
    cfb = CFB.parse(originalBuf);
  } catch (err) {
    return fail(`CFB \uCEE8\uD14C\uC774\uB108 \uD30C\uC2F1 \uC2E4\uD328: ${msg(err)}`);
  }
  const fhEntry = CFB.find(cfb, "/FileHeader");
  if (!fhEntry?.content) return fail("FileHeader \uC2A4\uD2B8\uB9BC\uC774 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 HWP 5.x \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4");
  let flags;
  try {
    flags = parseFileHeader(Buffer.from(fhEntry.content)).flags;
  } catch (err) {
    return fail(`FileHeader \uD30C\uC2F1 \uC2E4\uD328: ${msg(err)}`);
  }
  if (flags & (FLAG_ENCRYPTED | FLAG_DISTRIBUTION | FLAG_DRM)) {
    return fail("\uC554\uD638\uD654/\uBC30\uD3EC\uC6A9/DRM \uBB38\uC11C\uB294 \uD328\uCE58\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  const compressed = (flags & FLAG_COMPRESSED) !== 0;
  let charBook;
  let docInfoRecs;
  try {
    const di = CFB.find(cfb, "/DocInfo")?.content;
    if (di) {
      const stream = compressed ? decompressStream(Buffer.from(di)) : Buffer.from(di);
      const recs = readRecordsStrict(stream);
      const idm = recs?.find((r) => r.tagId === TAG_ID_MAPPINGS);
      const writable = !!recs && !!idm && idm.data.length >= 40 && serializeRecords(recs).equals(stream) && idm.data.readInt32LE(36) === recs.filter((r) => r.tagId === TAG_DOC_CHAR_SHAPE).length && recs.map((r) => r.tagId).lastIndexOf(TAG_DOC_CHAR_SHAPE) < recs.length - 1;
      charBook = hwpCharBook(recs ?? readRecords(stream), writable);
      if (writable) docInfoRecs = recs;
    }
  } catch {
  }
  let origBlocks;
  let keepTrailingEmptyCols = false;
  try {
    const trimmed = parseHwp5Document(originalBuf, { layoutTables: "keep" });
    const wide = parseHwp5Document(originalBuf, { layoutTables: "keep", keepTrailingEmptyCols: true });
    keepTrailingEmptyCols = editedFromWideCols(trimmed.markdown, wide.markdown, editedMarkdown);
    const kept = keepTrailingEmptyCols ? wide : trimmed;
    origBlocks = kept.blocks;
    const visual = parseHwp5Document(originalBuf, { keepTrailingEmptyCols }).markdown;
    if (kept.markdown !== visual && editedMarkdown === visual) {
      const verification2 = options?.verify === false ? void 0 : diffUnitLists(splitMarkdownUnits(visual), splitMarkdownUnits(editedMarkdown));
      return { success: true, data: new Uint8Array(original), applied: 0, skipped, verification: verification2 };
    }
    if (editedFromVisual(kept.markdown, visual, editedMarkdown)) return fail(LAYOUT_MODE_MISMATCH);
  } catch (err) {
    return fail(`\uC6D0\uBCF8 HWP \uD30C\uC2F1 \uC2E4\uD328: ${msg(err)}`);
  }
  const sectionPaths = cfb.FullPaths.map((p) => p.replace(/^Root Entry/, "")).filter((p) => /^\/BodyText\/Section\d+$/.test(p)).sort((a, b) => Number(a.match(/\d+$/)[0]) - Number(b.match(/\d+$/)[0]));
  if (sectionPaths.length === 0) return fail("BodyText \uC139\uC158 \uC2A4\uD2B8\uB9BC\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  const scans = [];
  for (let i = 0; i < sectionPaths.length; i++) {
    const entry = CFB.find(cfb, sectionPaths[i]);
    if (!entry?.content) return fail(`\uC139\uC158 \uC2A4\uD2B8\uB9BC \uC77D\uAE30 \uC2E4\uD328: ${sectionPaths[i]}`);
    let stream;
    try {
      stream = compressed ? decompressStream(Buffer.from(entry.content)) : Buffer.from(entry.content);
    } catch (err) {
      return fail(`\uC139\uC158 \uC555\uCD95 \uD574\uC81C \uC2E4\uD328: ${msg(err)}`);
    }
    scans.push(scanSection(stream, i, compressed));
  }
  const origUnits = buildOrigUnits(origBlocks);
  const editedUnits = splitMarkdownUnits(editedMarkdown);
  const pairs = alignUnits(origUnits.map((u) => u.raw), editedUnits.map((u) => u.raw));
  const paraMap = resolveParaMappings(origBlocks, scans);
  const tableMap = resolveTableMappings(origBlocks, scans.flatMap((s) => s.tables));
  const ctx = { origBlocks, paraMap, scans, tableMap, skipped, keepLineseg: options?.keepLineseg === true, charBook };
  const unitKeys = origUnits.map((u) => u.kind === "text" ? fallbackPlain(u.raw, origBlocks[u.blockIdx]).replace(/\s+/g, "") : "");
  for (const [oi, ei] of pairs) {
    if (oi !== null && ei !== null) {
      const orig = origUnits[oi];
      const edited = editedUnits[ei];
      if (orig.raw === edited.raw) continue;
      applied += modifyUnit5(oi, orig, edited, ctx, unitKeys);
    } else if (oi !== null) {
      skipped.push({ reason: "\uBE14\uB85D \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 (v1) \u2014 \uC6D0\uBCF8 \uC720\uC9C0", before: summarize(origUnits[oi].raw) });
    } else if (ei !== null) {
      skipped.push({ reason: "\uBE14\uB85D \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0 (v1)", after: summarize(editedUnits[ei].raw) });
    }
  }
  let data;
  const warnings = [];
  const dirty = scans.some((s) => s.repl.size > 0 || s.inserts.size > 0);
  if (!dirty) {
    data = new Uint8Array(original);
  } else {
    try {
      let out = originalBuf;
      for (let i = 0; i < scans.length; i++) {
        if (scans[i].repl.size === 0 && scans[i].inserts.size === 0) continue;
        const newStream = serializeRecords(scans[i].records, scans[i].repl, scans[i].inserts);
        const content = compressed ? compressWithTail(newStream) : newStream;
        out = replaceOleStream(out, sectionPaths[i], content);
      }
      const added = charBook?.added() ?? [];
      if (added.length && docInfoRecs) {
        const last = docInfoRecs.map((r) => r.tagId).lastIndexOf(TAG_DOC_CHAR_SHAPE);
        const idm = docInfoRecs.findIndex((r) => r.tagId === TAG_ID_MAPPINGS);
        const counts = Buffer.from(docInfoRecs[idm].data);
        counts.writeInt32LE(counts.readInt32LE(36) + added.length, 36);
        const stream = serializeRecords(
          docInfoRecs,
          /* @__PURE__ */ new Map([[idm, counts]]),
          /* @__PURE__ */ new Map([[last + 1, added.map((data2) => ({ tagId: TAG_DOC_CHAR_SHAPE, level: docInfoRecs[last].level, data: data2 }))]])
        );
        out = replaceOleStream(out, "/DocInfo", compressed ? compressWithTail(stream) : stream);
      }
      if (flags & FLAG_TRACK_CHANGES) {
        const header = Buffer.from(fhEntry.content);
        header.writeUInt32LE((flags & ~FLAG_TRACK_CHANGES) >>> 0, 36);
        out = replaceOleStream(out, "/FileHeader", header);
        warnings.push("\uBCC0\uACBD \uB0B4\uC6A9 \uCD94\uC801 \uBB38\uC11C\uB77C \uD55C\uAE00\uC774 \uACE0\uCE5C \uBCF8\uBB38\uC744 \uADF8\uB9AC\uB3C4\uB85D \uCD94\uC801 \uD45C\uC2DC\uB97C \uAED0\uC2B5\uB2C8\uB2E4. \uD55C\uAE00\uC5D0\uC11C\uB294 \uC9C0\uAE08 \uB0B4\uC6A9\uB9CC \uBCF4\uC774\uACE0 \uB204\uAC00 \uBB34\uC5C7\uC744 \uBC14\uAFE8\uB294\uC9C0\uC758 \uAE30\uB85D\uC740 \uBCF4\uC774\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4(\uC6D0\uBCF8 \uD30C\uC77C\uC5D0\uB294 \uB0A8\uC544 \uC788\uC74C).");
      }
      data = new Uint8Array(out);
    } catch (err) {
      return { success: false, applied: 0, skipped, error: `HWP \uC139\uD130 \uC218\uC220 \uC2E4\uD328: ${msg(err)}` };
    }
  }
  let verification;
  if (options?.verify !== false) {
    try {
      const reparsed = parseHwp5Document(Buffer.from(data), { layoutTables: "keep", keepTrailingEmptyCols });
      const normBr = (u) => ({ ...u, raw: u.raw.replace(/<br\s*\/?\s*>/gi, "\n") });
      verification = diffUnitLists(splitMarkdownUnits(reparsed.markdown).map(normBr), editedUnits.map(normBr));
    } catch (err) {
      return { success: false, applied, skipped, error: `\uD328\uCE58\uBCF8 \uC7AC\uD30C\uC2F1 \uC2E4\uD328 \u2014 \uD328\uCE58 \uC911\uB2E8: ${msg(err)}` };
    }
  }
  return { success: true, data, applied, skipped, verification, ...warnings.length ? { warnings } : {} };
  function fail(error) {
    return { success: false, applied: 0, skipped, error };
  }
}
function msg(err) {
  return err instanceof Error ? err.message : String(err);
}
function resolveParaMappings(blocks, scans) {
  const buckets = /* @__PURE__ */ new Map();
  for (const scan of scans) {
    for (const para of scan.paras) {
      if (para.kind === "other") continue;
      const key2 = normForMatch(para.rawText);
      if (!key2) continue;
      let list = buckets.get(key2);
      if (!list) buckets.set(key2, list = []);
      list.push(para);
    }
  }
  const irParas = /* @__PURE__ */ new Map(), inTables = /* @__PURE__ */ new Map();
  const bump = (m, k) => {
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  };
  for (const b of blocks) {
    if ((b.type === "paragraph" || b.type === "heading") && b.text) bump(irParas, normForMatch(b.text));
    if (b.type !== "table" || !b.table) continue;
    for (const cell of new Set(b.table.cells.flat())) if (cell) for (const line of cell.text.split("\n")) bump(inTables, normForMatch(line));
  }
  const pairable = (key2, list) => {
    if (list.length === 1 || list.every((p) => p.kind === "body")) return list;
    const body = list.filter((p) => p.kind === "body");
    return body.length && body.length === (irParas.get(key2) ?? 0) && list.length - body.length === (inTables.get(key2) ?? 0) ? body : null;
  };
  const counters = /* @__PURE__ */ new Map();
  const result = /* @__PURE__ */ new Map();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "paragraph" && b.type !== "heading" || !b.text) continue;
    const text = noScriptTags(b.text);
    let key2 = normForMatch(text);
    let prefixStripped = false;
    if (!buckets.has(key2)) {
      const sp = text.indexOf(" ");
      if (sp > 0) {
        const alt = normForMatch(text.slice(sp + 1));
        if (alt && buckets.has(alt)) {
          key2 = alt;
          prefixStripped = true;
        }
      }
    }
    const found = buckets.get(key2);
    const list = found ? pairable(key2, found) : null;
    if (!list) {
      result.set(i, {});
      continue;
    }
    const occ = counters.get(key2) ?? 0;
    counters.set(key2, occ + 1);
    result.set(i, occ < list.length ? { para: list[occ], prefixStripped } : {});
  }
  return result;
}
function resolveTableMappings(blocks, scanTables) {
  const result = /* @__PURE__ */ new Map();
  let si = 0;
  for (let i = 0; i < blocks.length; i++) {
    const table = blocks[i].table;
    if (blocks[i].type !== "table" || !table) continue;
    const cands = [];
    for (let k = si; k < scanTables.length; k++) {
      if (scanTables[k].rows === table.rows && scanTables[k].cols === table.cols) cands.push(k);
    }
    if (cands.length === 0) {
      for (let k = si; k < scanTables.length; k++) {
        if (scanTables[k].rows === table.rows && scanTables[k].cols > table.cols) cands.push(k);
      }
    }
    if (cands.length === 0) continue;
    let pick = cands[0];
    if (cands.length > 1) {
      let best = tableContentScore(table, scanTables[cands[0]]);
      for (let ci = 1; ci < cands.length; ci++) {
        const sc = tableContentScore(table, scanTables[cands[ci]]);
        if (sc > best) {
          best = sc;
          pick = cands[ci];
        }
      }
    }
    result.set(i, scanTables[pick]);
    si = pick + 1;
  }
  return result;
}
function tableContentScore(irTable, scanTable) {
  let matched = 0;
  for (const [key2, scanCell] of scanTable.cells) {
    const comma = key2.indexOf(",");
    const r = Number(key2.slice(0, comma)), c = Number(key2.slice(comma + 1));
    const irCell = irTable.cells[r]?.[c];
    if (!irCell) continue;
    const a = normForMatch(scanCell.paras.map((p) => p.rawText).join(" "));
    const b = normForMatch(stripCellTokens(irCell.text));
    if (a && a === b) matched++;
  }
  return matched;
}
function handleModified(orig, edited, ctx) {
  const block = ctx.origBlocks[orig.blockIdx];
  const skip = (reason) => {
    ctx.skipped.push({ reason, before: summarize(orig.raw), after: summarize(edited.raw) });
    return 0;
  };
  if (orig.role === "caption") return skip("\uD45C \uCEA1\uC158 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
  if (orig.kind === "separator" || orig.kind === "image") return skip("\uC774\uBBF8\uC9C0/\uAD6C\uBD84\uC120 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
  if (!block) return skip("\uBE14\uB85D \uB9E4\uD551 \uC2E4\uD328");
  if (orig.fragment) return skip("\uBB38\uB2E8 \uBD84\uC808(\uAC15\uC81C \uC904\uBC14\uAFC8/\uBCD1\uD569 \uC720\uB2DB) \u2014 \uBD80\uBD84 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
  if (block.type === "table" && block.table) {
    if (orig.kind !== edited.kind) return skip("\uD45C \u2194 \uBE44\uD45C \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0 (\uD45C \uAD6C\uC870 \uBCC0\uACBD)");
    const scanTable = ctx.tableMap.get(orig.blockIdx);
    if (!scanTable) return skip("\uD45C \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328 \u2014 \uD45C \uAC1C\uC218/\uAD6C\uC870 \uBD88\uC77C\uCE58\uB85C \uC2E0\uB8B0 \uBD88\uAC00");
    if (orig.kind === "gfm-table") return patchGfmCells(scanTable, orig, edited, ctx, skip);
    if (orig.kind === "html-table") return patchHtmlCells5(block.table, scanTable, orig, edited, ctx, skip);
    return patchTextChunk5(block.table, scanTable, orig, edited, ctx, skip);
  }
  if ((block.type === "paragraph" || block.type === "heading") && orig.kind === "text") {
    if (edited.kind === "text") return patchParagraph(block, orig, edited, ctx, skip);
    if (edited.kind === "gfm-table" || edited.kind === "html-table") {
      return skip("HWP5(.hwp) \uBC14\uC774\uB108\uB9AC\uB294 \uBB38\uB2E8\u2192\uD45C \uC778\uD50C\uB808\uC774\uC2A4 \uBCC0\uD658 \uBBF8\uC9C0\uC6D0 \u2014 generate\uB85C \uC0C8 \uBB38\uC11C\uB97C \uB9CC\uB4E4\uAC70\uB098, HWPX(.hwpx)\uB85C \uC800\uC7A5 \uD6C4 patch\uD558\uC138\uC694");
    }
  }
  return skip("\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uBE14\uB85D \uC720\uD615 \uBCC0\uACBD");
}
function modifyUnit5(oi, orig, edited, ctx, unitKeys) {
  const snapshot = () => ctx.scans.map((s) => ({ repl: new Map(s.repl), inserts: new Map([...s.inserts].map(([k, v]) => [k, [...v]])) }));
  const restore = (snap) => ctx.scans.forEach((s, i) => {
    s.repl = snap[i].repl;
    s.inserts = snap[i].inserts;
  });
  const before = snapshot();
  const skipSnap = ctx.skipped.length;
  const n = handleModified(orig, edited, ctx);
  const fresh = ctx.skipped.slice(skipSnap);
  if (n > 0 || fresh.length === 0 || fresh.every((s) => s.partial)) return n;
  if (orig.kind !== edited.kind || orig.kind === "separator" || orig.kind === "image") return n;
  const after = snapshot();
  restore(before);
  const edit = (origLines, newLines, occ, total, scope) => {
    const { origPlain, newPlain, opt } = prepareFallback(origLines, newLines);
    if (!origPlain.trim() || origPlain === newPlain) return false;
    const groups = scope ? [scope] : ctx.scans.map((s) => s.paras);
    const runs = groups.flatMap((ps) => findRuns(ps.map((p) => p.rawText), origPlain, opt).map(([i, j]) => ps.slice(i, j + 1)));
    const run = runs.length === 1 ? runs[0] : runs.length === total && origPlain.replace(/\s+/g, "").length >= 4 ? runs[occ] : void 0;
    const plan = run && planRunEdits(run.map((p) => p.rawText), origPlain, newPlain, opt);
    if (!run || !plan) return false;
    const mark = snapshot();
    for (let k = 0; k < run.length; k++) {
      if (!plan[k].length) continue;
      const raw = run[k].rawText;
      let next = raw;
      for (const e of [...plan[k]].sort((a, b) => b.start - a.start)) next = next.slice(0, e.start) + e.text + next.slice(e.end);
      if (!stageParaPatch(ctx.scans[run[k].sectionIndex], run[k], next.includes("\n") ? next.trim() : next, () => 0, ctx.keepLineseg, raw)) {
        restore(mark);
        return false;
      }
    }
    return true;
  };
  let applied = 0;
  const failed = [];
  const block = ctx.origBlocks[orig.blockIdx];
  if (orig.kind === "text") {
    const k = unitKeys[oi] ?? "";
    let occ = 0, total = 0;
    unitKeys.forEach((x, i) => {
      if (x === k) {
        total++;
        if (i < oi) occ++;
      }
    });
    if (edit(fallbackPlain(orig.raw, block), fallbackPlain(edited.raw, block), occ, Math.max(total, 1))) applied = 1;
  } else {
    const o = tableUnitCells(orig), e = tableUnitCells(edited);
    if (o && e && o.length === e.length && o.every((r, i) => r.length === e[i].length)) {
      const table = ctx.tableMap.get(orig.blockIdx);
      const scope = table ? [...table.cells.values()].flatMap((c) => c.paras).sort((a, b) => a.headerIdx - b.headerIdx) : void 0;
      const keys = o.flat().map((c) => c.replace(/\s+/g, ""));
      o.flat().forEach((oc, f) => {
        const ec = e.flat()[f];
        if (oc === ec || keys[f] === ec.replace(/\s+/g, "")) return;
        const occ = keys.slice(0, f).filter((x) => x === keys[f]).length;
        if (!oc.startsWith("\0") && keys[f] && edit(oc, ec, occ, keys.filter((x) => x === keys[f]).length, scope)) applied++;
        else failed.push({ before: oc.replace("\0", ""), after: ec.replace("\0", "") });
      });
    }
  }
  if (applied === 0) {
    restore(after);
    return n;
  }
  ctx.skipped.length = skipSnap;
  for (const f of failed) ctx.skipped.push({ reason: "\uD45C \uCE78 \uC704\uCE58\uB97C \uCC3E\uC9C0 \uBABB\uD568 \u2014 \uC774 \uCE78\uB9CC \uBBF8\uC801\uC6A9", before: summarize(f.before), after: summarize(f.after) });
  return applied;
}
function patchParagraph(block, orig, edited, ctx, skip) {
  const mapping = ctx.paraMap.get(orig.blockIdx);
  if (!mapping?.para) return skip("\uBB38\uB2E8 \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328 (\uBA38\uB9AC\uB9D0/\uAE00\uC0C1\uC790/\uCEA1\uC158 \uC601\uC5ED\uC774\uAC70\uB098 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58)");
  const restoreBr = (s) => s.replace(/(?:\s*<br\s*\/?\s*>\s*)+/gi, "\n");
  const sep = block.text?.includes("\n") ? "\n" : " ";
  const editedStyled = textUnitStyled(edited.raw, block, sep);
  const origStyled = textUnitStyled(orig.raw, block, sep);
  let newPlain = restoreBr(editedStyled.plain);
  if (block.text && block.text.includes("\n") && !newPlain.includes("\n")) {
    return skip("\uB2E4\uC911\uC904 \uBB38\uB2E8 \uC218\uC815\uC5D0 <br> \uC5C6\uC74C \u2014 \uC904\uBC14\uAFC8 \uC704\uCE58 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0 (\uC904\uBC14\uAFC8\uC740 <br>\uB85C \uD45C\uAE30)");
  }
  if (block.footnoteText) {
    const noteMatch = newPlain.match(/\s*\(주: ([\s\S]*)\)$/);
    if (noteMatch) {
      newPlain = newPlain.slice(0, noteMatch.index).trimEnd();
      if (normForMatch(noteMatch[1]) !== normForMatch(block.footnoteText)) {
        ctx.skipped.push({ reason: "\uAC01\uC8FC \uD14D\uC2A4\uD2B8 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 \u2014 \uBCF8\uBB38\uB9CC \uC801\uC6A9", before: block.footnoteText, after: noteMatch[1] });
      }
    } else {
      ctx.skipped.push({ reason: "\uAC01\uC8FC \uD45C\uAE30 \uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 \u2014 \uAC01\uC8FC \uC720\uC9C0, \uBCF8\uBB38\uB9CC \uC801\uC6A9", before: `(\uC8FC: ${block.footnoteText})` });
    }
  }
  if (mapping.prefixStripped) {
    const head = stripHeadMarker(block.text, newPlain);
    newPlain = head.text;
    if (head.note) ctx.skipped.push({ reason: head.note, after: summarize(newPlain), partial: true });
  }
  const origPlain = block.text != null ? noScriptTags(block.text) : restoreBr(origStyled.plain);
  if (newPlain === origPlain) return skip("\uD14D\uC2A4\uD2B8 \uC678 \uBCC0\uACBD(\uD5E4\uB529 \uB808\uBCA8/\uC11C\uC2DD)\uB9CC \uAC10\uC9C0 \u2014 \uC2A4\uD0C0\uC77C \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
  if (sanitizeText(newPlain) !== newPlain && sanitizeText(origPlain) === origPlain) {
    return skip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uD328\uCE58 \uC2DC \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  }
  let origMd = restoreBr(origStyled.plain);
  if (block.footnoteText) origMd = origMd.replace(/\s*\(주: [\s\S]*\)$/, "");
  if (mapping.prefixStripped) origMd = stripShownHeadMarker(block.text, origMd);
  const off = editedStyled.plain.length - newPlain.length;
  const style = ctx.charBook && off >= 0 && editedStyled.plain.endsWith(newPlain) && origStyled.plain.endsWith(origMd) ? { flags: flagsPerChar(editedStyled.segs, editedStyled.flags).slice(off), known: origStyled.flags.reduce((a, b) => a | b, 0), book: ctx.charBook } : void 0;
  const n = stageParaPatch(ctx.scans[mapping.para.sectionIndex], mapping.para, newPlain, skip, ctx.keepLineseg, origMd, style);
  if (n && (style?.missed || style && restyledKept(origStyled, editedStyled, origStyled.plain, editedStyled.plain))) {
    ctx.skipped.push({ reason: EMPHASIS_NOTE, before: summarize(orig.raw), after: summarize(edited.raw), partial: true });
  }
  return n;
}
function patchGfmCells(scanTable, orig, edited, ctx, skip) {
  const origRows = parseGfmTable(orig.lines);
  const editedRows = parseGfmTable(edited.lines);
  if (origRows.length !== editedRows.length || origRows.some((r, i) => r.length !== editedRows[i].length)) {
    return skip("\uD45C \uAD6C\uC870 \uBCC0\uACBD(\uD589/\uC5F4 \uC218)\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
  }
  let applied = 0;
  for (let r = 0; r < origRows.length; r++) {
    for (let c = 0; c < origRows[r].length; c++) {
      if (origRows[r][c] === editedRows[r][c]) continue;
      const cellSkip = (reason) => {
        ctx.skipped.push({ reason, before: summarize(origRows[r][c]), after: summarize(editedRows[r][c]) });
        return 0;
      };
      const cell = scanTable.cells.get(`${r},${c}`);
      if (!cell) {
        cellSkip("\uBCD1\uD569 \uC601\uC5ED \uC140 \u2014 \uC575\uCEE4 \uC140\uC774 \uC544\uB2C8\uBBC0\uB85C \uBBF8\uC9C0\uC6D0");
        continue;
      }
      const beforeParts = origRows[r][c].split(/<br\s*\/?>/i);
      const afterParts = editedRows[r][c].split(/<br\s*\/?>/i);
      if (cell.paras.length === 1) {
        const beforeEach = beforeParts.map(gfmCellToPlain);
        const afterEach = afterParts.map(gfmCellToPlain);
        if (beforeEach.some((p) => p === null) || afterEach.some((p) => p === null)) {
          cellSkip("\uC11C\uC2DD/\uB9C1\uD06C/\uC774\uBBF8\uC9C0 \uD3EC\uD568 \uC140 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
          continue;
        }
        const before = beforeEach.join("\n");
        const after = afterEach.join("\n");
        if (before === after) continue;
        const para = cell.paras[0];
        if (normForMatch(para.rawText) !== normForMatch(before)) {
          cellSkip("\uC140 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58 \u2014 \uC18C\uC2A4\uB9F5 \uC2E0\uB8B0 \uBD88\uAC00");
          continue;
        }
        if (afterEach.some((l) => sanitizeText(l) !== l)) {
          cellSkip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uBBF8\uC9C0\uC6D0");
          continue;
        }
        applied += stageParaPatch(
          ctx.scans[para.sectionIndex],
          para,
          after,
          cellSkip,
          ctx.keepLineseg,
          before,
          // 바뀐 자리만 — 굵은 조각 등 run 유지
          cellLineStyles(origRows[r][c], editedRows[r][c], ctx.charBook)(0, after)
        );
        continue;
      }
      if (beforeParts.length !== cell.paras.length || afterParts.length !== cell.paras.length) {
        cellSkip("\uC140 \uBB38\uB2E8 \uC218 \uBCC0\uACBD \u2014 \uBBF8\uC9C0\uC6D0 (\uBB38\uB2E8 \uCD94\uAC00/\uC0AD\uC81C)");
        continue;
      }
      for (let k = 0; k < cell.paras.length; k++) {
        const before = gfmCellToPlain(beforeParts[k]);
        const after = gfmCellToPlain(afterParts[k]);
        if (before === null || after === null) {
          cellSkip("\uC11C\uC2DD/\uB9C1\uD06C/\uC774\uBBF8\uC9C0 \uD3EC\uD568 \uC140 \uC218\uC815\uC740 \uBBF8\uC9C0\uC6D0 (v1)");
          break;
        }
        if (before === after) continue;
        if (after.includes("\n")) {
          cellSkip("\uC140 \uB0B4 \uC904\uBC14\uAFC8 \uCD94\uAC00\uB294 \uBBF8\uC9C0\uC6D0 (v1)");
          break;
        }
        const para = cell.paras[k];
        if (normForMatch(para.rawText) !== normForMatch(before)) {
          cellSkip("\uC140 \uD14D\uC2A4\uD2B8 \uBD88\uC77C\uCE58 \u2014 \uC18C\uC2A4\uB9F5 \uC2E0\uB8B0 \uBD88\uAC00");
          break;
        }
        if (sanitizeText(after) !== after) {
          cellSkip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uBBF8\uC9C0\uC6D0");
          break;
        }
        applied += stageParaPatch(
          ctx.scans[para.sectionIndex],
          para,
          after,
          cellSkip,
          ctx.keepLineseg,
          before,
          // 바뀐 자리만 — 굵은 조각 등 run 유지
          cellLineStyles(origRows[r][c], editedRows[r][c], ctx.charBook)(k, after)
        );
      }
    }
  }
  return applied;
}
function patchHtmlCells5(table, scanTable, orig, edited, ctx, skip) {
  return patchHtmlCells5Raw(table, scanTable, orig.raw, edited.raw, ctx, skip, 0);
}
function patchHtmlCells5Raw(table, scanTable, origRaw, editedRaw, ctx, skip, depth) {
  if (depth > 8) return skip("\uC911\uCCA9\uD45C \uAE4A\uC774 \uCD08\uACFC");
  if (replicateTableToHtml(table) !== origRaw) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
  const replica = replicateHtmlTable(table);
  const origRows = parseHtmlTable(origRaw);
  if (!origRows || origRows.length !== replica.length || origRows.some((r, i) => r.cells.length !== replica[i].cells.length || r.cells.some((c, j) => c.inner !== replica[i].cells[j].inner))) {
    return skip("\uC140 \uACBD\uACC4 \uBAA8\uD638 (\uB9AC\uD130\uB7F4 \uD0DC\uADF8 \uC758\uC2EC) \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
  }
  const editedRows = parseHtmlTable(editedRaw);
  if (!editedRows) return skip("\uD3B8\uC9D1\uB41C HTML \uD45C \uD30C\uC2F1 \uC2E4\uD328");
  if (editedRows.length !== replica.length) return skip("\uD45C \uD589 \uCD94\uAC00/\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 (\uD45C \uAD6C\uC870 \uBCC0\uACBD)");
  let applied = 0;
  for (let r = 0; r < replica.length; r++) {
    if (editedRows[r].cells.length !== replica[r].cells.length) {
      skip(`\uD45C ${r + 1}\uD589 \uC140 \uC218 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0`);
      continue;
    }
    for (let c = 0; c < replica[r].cells.length; c++) {
      const oc = replica[r].cells[c];
      const ec = editedRows[r].cells[c];
      if (oc.colSpan !== ec.colSpan || oc.rowSpan !== ec.rowSpan) {
        skip("\uC140 \uBCD1\uD569(colspan/rowspan) \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
        continue;
      }
      if (oc.inner === ec.inner) continue;
      const origContent = htmlCellInnerToLines(oc.inner);
      const editedContent = htmlCellInnerToLines(ec.inner);
      if (origContent.hadNonText || editedContent.hadNonText) {
        if (extractImgTags(oc.inner) !== extractImgTags(ec.inner)) {
          skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
          continue;
        }
        const origTables = extractTopLevelTables(oc.inner);
        const editedTables = extractTopLevelTables(ec.inner);
        if (origTables.length !== editedTables.length) {
          skip("\uC140 \uB0B4 \uC911\uCCA9\uD45C \uCD94\uAC00/\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0");
          continue;
        }
        if (origTables.join("\n") !== editedTables.join("\n")) {
          const nestedIRs = (table.cells[oc.gridR]?.[oc.gridC]?.blocks ?? []).filter((b) => b.type === "table" && b.table).map((b) => b.table);
          const scanCell = scanTable.cells.get(`${oc.gridR},${oc.gridC}`);
          if (!scanCell || nestedIRs.length !== origTables.length || scanCell.tables.length !== origTables.length) {
            skip("\uC911\uCCA9\uD45C \uC18C\uC2A4\uB9F5 \uB9E4\uD551 \uC2E4\uD328");
          } else {
            for (let k = 0; k < origTables.length; k++) {
              if (origTables[k] === editedTables[k]) continue;
              applied += patchHtmlCells5Raw(nestedIRs[k], scanCell.tables[k], origTables[k], editedTables[k], ctx, skip, depth + 1);
            }
          }
        }
      }
      if (origContent.lines.join("\n") !== editedContent.lines.join("\n")) {
        const newLines = editedContent.lines.map((l) => styledInline(l).plain);
        applied += applyCellEdit5(table, scanTable, oc.gridR, oc.gridC, newLines, ctx, oc.inner, ec.inner, origContent.lines.length);
      }
    }
  }
  return applied;
}
function patchTextChunk5(table, scanTable, orig, edited, ctx, skip) {
  if (table.rows === 1 && table.cols === 1 && !isInlineColumnTable(table)) {
    const content = sanitizeText(table.cells[0][0].text);
    const replicaLines = content.split(/\n/).map((line) => {
      const t = line.trim();
      if (!t) return "";
      if (/^\d+\.\s/.test(t)) return `**${escapeGfm(t)}**`;
      return escapeGfm(t);
    }).filter(Boolean);
    if (replicaLines.join("\n") !== orig.lines.join("\n")) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
    if (extractCellTokens(orig.raw) !== extractCellTokens(edited.raw)) return skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
    const newLines = edited.lines.map((l) => {
      const m = l.match(/^\*\*([\s\S]*)\*\*$/);
      const unwrap = m && /^\d+\.\s/.test(unescapeGfm(m[1]));
      return stripCellTokens(unescapeGfm(unwrap ? m[1] : l)).trim();
    }).filter(Boolean);
    return applyCellEdit5(table, scanTable, 0, 0, newLines, ctx, orig.raw, edited.raw, orig.lines.length);
  }
  if (table.cols === 1) {
    const replica = replicateColumnTable(table);
    if (replica.map((x) => x.line).join("\n") !== orig.lines.join("\n")) return skip("\uD45C \uC88C\uD45C \uC7AC\uD604 \uBD88\uC77C\uCE58 \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
    if (edited.lines.length !== replica.length) return skip("\uD45C \uD589 \uCD94\uAC00/\uC0AD\uC81C\uB294 \uBBF8\uC9C0\uC6D0 (\uD45C \uAD6C\uC870 \uBCC0\uACBD)");
    let applied = 0;
    for (let r = 0; r < table.rows; r++) {
      const idx = replica.flatMap((x, i) => x.gridR === r ? [i] : []);
      if (idx.every((i) => replica[i].line === edited.lines[i])) continue;
      const before = idx.map((i) => replica[i].line), after = idx.map((i) => edited.lines[i]);
      if (extractCellTokens(before.join(" ")) !== extractCellTokens(after.join(" "))) {
        skip("\uC140 \uB0B4 \uC774\uBBF8\uC9C0 \uBCC0\uACBD\uC740 \uBBF8\uC9C0\uC6D0");
        continue;
      }
      const newLines = after.map((l) => styledInline(stripCellTokens(l)).plain.trim()).filter(Boolean);
      applied += applyCellEdit5(table, scanTable, r, 0, newLines, ctx, before.join("<br>"), after.join("<br>"), before.length);
    }
    return applied;
  }
  return skip("\uD45C \uB80C\uB354 \uACBD\uB85C \uC2DD\uBCC4 \uC2E4\uD328");
}
function applyCellEdit5(table, scanTable, gridR, gridC, newLines, ctx, before, after, origLineCount) {
  const skip = (reason) => {
    ctx.skipped.push({ reason, before: summarize(before), after: summarize(after) });
    return 0;
  };
  const cell = scanTable.cells.get(`${gridR},${gridC}`);
  if (!cell) return skip("\uC140 \uC88C\uD45C \uB9E4\uD551 \uC2E4\uD328 (\uBCD1\uD569 \uC601\uC5ED\uC758 \uBE48 \uCE78\uC774\uAC70\uB098 \uC88C\uD45C \uBD88\uC77C\uCE58)");
  const irCell = table.cells[gridR]?.[gridC];
  const scanJoined = cell.paras.map((p) => p.rawText).filter((t) => normForMatch(t)).join("\n");
  if (irCell && normForMatch(scanJoined) !== normForMatch(noScriptTags(stripCellTokens(irCell.text)))) {
    if (normForMatch(irCell.text) !== "" || normForMatch(scanJoined) !== "") {
      const flatBlocks = (irCell.blocks ?? []).filter((b) => b.type === "paragraph" || b.type === "heading");
      const flatJoined = noScriptTags(flatBlocks.map((b) => b.text ?? "").join("\n"));
      if (normForMatch(scanJoined) !== normForMatch(flatJoined)) {
        return skip("\uC140 \uCF58\uD150\uCE20 \uAD6C\uC870 \uBCF5\uC7A1 (\uC911\uCCA9\uD45C/\uAE00\uC0C1\uC790) \u2014 \uB9E4\uD551 \uC2E0\uB8B0 \uBD88\uAC00");
      }
    }
  }
  const nonEmpty = cell.paras.filter((p) => normForMatch(p.rawText) !== "");
  if (origLineCount !== void 0 && nonEmpty.length > 0 && origLineCount !== nonEmpty.length) {
    return skip("\uC140 \uC904 \uACBD\uACC4 \uB9E4\uD551 \uBAA8\uD638 (\uBB38\uB2E8 \uB0B4 \uC904\uBC14\uAFC8) \u2014 \uBBF8\uC9C0\uC6D0");
  }
  const unstable = newLines.find((l) => sanitizeText(l) !== l);
  if (unstable !== void 0) return skip("\uACF5\uBC31 \uC815\uADDC\uD654 \uBD88\uC548\uC815 \uD14D\uC2A4\uD2B8 \u2014 \uD328\uCE58 \uC2DC \uC6D0\uBB38 \uBCF4\uC874 \uBD88\uAC00\uB85C \uBBF8\uC9C0\uC6D0");
  const targets = nonEmpty.length > 0 ? nonEmpty : cell.paras;
  if (targets.length === 0) return skip("\uC140\uC5D0 \uBB38\uB2E8\uC774 \uC5C6\uC74C \u2014 \uBBF8\uC9C0\uC6D0");
  const assigned = [];
  for (let i = 0; i < targets.length; i++) {
    if (i < newLines.length) {
      assigned.push(i === targets.length - 1 && newLines.length > targets.length ? newLines.slice(i).join("\n") : newLines[i]);
    } else {
      assigned.push("");
    }
  }
  if (newLines.length > targets.length) {
    ctx.skipped.push({ reason: "\uC140 \uB0B4 \uCD94\uAC00 \uC904\uC744 \uB9C8\uC9C0\uB9C9 \uBB38\uB2E8\uC5D0 \uAC15\uC81C \uC904\uBC14\uAFC8\uC73C\uB85C \uBCD1\uD569(\uBB38\uB2E8 \uC0DD\uC131 \uB300\uC2E0)", after: summarize(after), partial: true });
  } else if (newLines.length < nonEmpty.length && nonEmpty.length > 1) {
    ctx.skipped.push({ reason: "\uC140 \uB0B4 \uC904 \uC0AD\uC81C\uB294 \uBB38\uB2E8 \uC81C\uAC70 \uBBF8\uC9C0\uC6D0 \u2014 \uBE48 \uBB38\uB2E8 \uC794\uC874(\uBDF0\uC5B4\uC5D0 \uBE48 \uC904 \uD45C\uC2DC \uAC00\uB2A5)", before: summarize(before), after: summarize(after), partial: true });
  }
  const styleFor = cellLineStyles(before, after, ctx.charBook);
  const beforeStyled = cellStyledLines(before), afterStyled = cellStyledLines(after);
  let staged = 0, emphMissed = false;
  for (let i = 0; i < targets.length; i++) {
    if (assigned[i] === targets[i].rawText || normForMatch(assigned[i]) === normForMatch(targets[i].rawText)) continue;
    const style = styleFor(i, assigned[i]);
    const n = stageParaPatch(
      ctx.scans[targets[i].sectionIndex],
      targets[i],
      assigned[i],
      skip,
      ctx.keepLineseg,
      normForMatch(targets[i].rawText),
      style
    );
    staged += n;
    if (n && cellEmphasisMissed(beforeStyled[i], afterStyled[i], style, true)) emphMissed = true;
  }
  if (staged && emphMissed) ctx.skipped.push({ reason: EMPHASIS_NOTE, before: summarize(before), after: summarize(after), partial: true });
  return staged > 0 ? 1 : 0;
}
function gfmCellToPlain(md) {
  const t = md.trim();
  if (/!\[|\]\(/.test(t)) return null;
  if (/<(?!br\s*\/?>|\/?u>)[a-zA-Z/]/i.test(t)) return null;
  return t.split(/(?<!\\)<br\s*\/?>/i).map((l) => styledInline(l).plain).join("\n");
}
var CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 4294967295;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
}
function compressWithTail(raw) {
  const tail = Buffer.alloc(8);
  tail.writeUInt32LE(crc32(raw), 0);
  tail.writeUInt32LE(raw.length >>> 0, 4);
  return Buffer.concat([deflateRawSync(raw), tail]);
}

export {
  extractHwpxMetadataOnly,
  parseHwpxDocument,
  fillClickHereInXml,
  extractClickHereFields,
  extractCellTokens,
  stripCellTokens,
  applyCellEdit,
  resolveSectionEntryNames,
  replaceOleStream,
  wipeFreeSectors,
  patchHwp,
  compressWithTail,
  patchHwpx,
  buildOrigUnits,
  buildTableOrdinals,
  resolveParagraphMappings,
  removeNoteMarks,
  diffUnitLists
};
