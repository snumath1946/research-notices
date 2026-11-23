/*
 * GongmunEngine — 한국 대학·연구기관 시행 공문서(연구과제 공모 안내) 구조 분석, 정제 및 공문 원형 HTML 렌더러
 * 브라우저(ES/UMD) 및 Node.js 공용 모듈
 */
(function (root) {
  'use strict';

  const SCHEMA = 'snu-gongmun-notice/v2';
  const MAX_TEXT = 600000;

  const STATIONERY_NOISE = /^(?:개교\s*\d+주년|무한한\s*상상.*새로운\s*미래|VERI\s*LUX|TAS\s*MEA|\(경유\)|수신|제목|\(TITLE\))$/i;
  const FOOTER_KEYWORDS = ['전결', '협조자', '우 08826', '자연과학대학장', '산학협력단장', '서울대학교총장', '전송 02-', '/ 공개', '/ 비공개'];

  const ITEM_START_RE = /^(?:[1-9]\d*\.\s|[가-하]\.\s|[1-9]\d*\)\s|[가-하]\)\s|\([1-9]\d*\)\s|\([가-하]\)\s|[①-⑳]|▪|■|□|○|◦|❍|-\s|―\s|※|붙임(?:\s|[1-9]|[:：]|$))/;

  const OFFICIAL_NRF_ENGLISH = [
    {
      family: '리더연구',
      title: 'Leader Grants',
      program: 'Individual Research Grants',
      types: ['Type B (Top-Tier)', 'Type A'],
      summary: 'Long-term support for internationally competitive researchers pursuing advanced basic research.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type B (Top-Tier) | 9 years (5 + 4) | 1,280 |\n| Type A | 9 years (5 + 4) | 640 |',
      source: {
        kind: 'nrf-official',
        year: 2027,
        callRound: 1,
        checkedAt: '2026-11-20',
        title: '2027 first-round individual basic research call (MSIT)',
        url: 'https://eng.nrf.re.kr/page/62a7fecb-959a-4dcb-80ff-11dcd9913d1e?ac=view&postKey=bb73e9d3-24a2-4837-86e5-7697ba64e06b&boardKey=e0e1b6d7-f66f-4e5b-a69a-8a6e42ea8fb0',
        documentUrl: 'https://eng.nrf.re.kr/download/post/loading/3c28676b-a042-4fd0-a8bc-0e9809e89e2f',
        reviewed: true
      }
    },
    {
      family: '신진연구',
      title: 'Young Scientist Grants',
      program: 'Individual Research Grants',
      types: ['Type B', 'Type A'],
      summary: 'Support for early-career scientists to establish independent research programs and build research capacity.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type B | 1–5 years | 120 |\n| Type A | 1–3 years | 80 |',
      source: {
        kind: 'nrf-official',
        year: 2027,
        callRound: 1,
        checkedAt: '2026-11-20',
        title: '2027 first-round individual basic research call (MSIT)',
        url: 'https://eng.nrf.re.kr/page/62a7fecb-959a-4dcb-80ff-11dcd9913d1e?ac=view&postKey=bb73e9d3-24a2-4837-86e5-7697ba64e06b&boardKey=e0e1b6d7-f66f-4e5b-a69a-8a6e42ea8fb0',
        documentUrl: 'https://eng.nrf.re.kr/download/post/loading/3c28676b-a042-4fd0-a8bc-0e9809e89e2f',
        reviewed: true
      }
    },
    {
      family: '한우물파기',
      title: 'Hanwoomul-Phagi Basic Research',
      program: 'Core Research Grants',
      types: ['Hanwoomul-Phagi Basic Research'],
      summary: 'Long-term support for sustained, challenging work in one research area by eligible early-career researchers.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Hanwoomul-Phagi Basic Research | 10 years (5 + 5) | 160 |',
      source: {
        kind: 'nrf-official',
        year: 2027,
        callRound: 1,
        checkedAt: '2026-11-20',
        title: '2027 first-round individual basic research call (MSIT)',
        url: 'https://eng.nrf.re.kr/page/62a7fecb-959a-4dcb-80ff-11dcd9913d1e?ac=view&postKey=bb73e9d3-24a2-4837-86e5-7697ba64e06b&boardKey=e0e1b6d7-f66f-4e5b-a69a-8a6e42ea8fb0',
        documentUrl: 'https://eng.nrf.re.kr/download/post/loading/3c28676b-a042-4fd0-a8bc-0e9809e89e2f',
        reviewed: true
      }
    },
    {
      family: '핵심연구',
      title: 'Core Research Grants',
      program: 'Individual Research Grants',
      types: ['Type C', 'Type B', 'Type A', 'Merit Research Program'],
      summary: 'Support for creative investigator-led research, including the Merit Research Program for eligible researchers completing earlier grants.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type C | 1–5 years | 240 |\n| Type B | 1–5 years | 160 |\n| Type A | 1–5 years | 80 |\n| Merit Research Program | 3 years | 200 |',
      source: {
        kind: 'nrf-official',
        year: 2027,
        callRound: 1,
        checkedAt: '2026-11-20',
        title: '2027 first-round individual basic research call (MSIT)',
        url: 'https://eng.nrf.re.kr/page/62a7fecb-959a-4dcb-80ff-11dcd9913d1e?ac=view&postKey=bb73e9d3-24a2-4837-86e5-7697ba64e06b&boardKey=e0e1b6d7-f66f-4e5b-a69a-8a6e42ea8fb0',
        documentUrl: 'https://eng.nrf.re.kr/download/post/loading/3c28676b-a042-4fd0-a8bc-0e9809e89e2f',
        reviewed: true
      }
    }
  ];

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function stripTags(value) {
    return String(value ?? '').replace(/<[^>]+>/g, '');
  }

  function compact(value) {
    return stripTags(value).normalize('NFKC').replace(/\s+/g, '');
  }

  function normalizeInlineSpacing(text) {
    return String(text || '')
      .replace(/\\([~)\]_*`])/g, '$1')
      .replace(/([1-9])\s+차(\s*신규)/g, '$1차$2')
      .replace(/\s+\n/g, '\n')
      .trim();
  }

  // Allow ONLY safe inline formatting tags (<u>, <strong>, <b>, <em>, <sup>, <sub>, <br>, and safe <a href>)
  function sanitizeInlineHtml(raw) {
    const str = normalizeInlineSpacing(raw);
    const tokens = [];
    const tagRe = /<(\/?)(u|b|strong|em|i|sup|sub|br|a)(\s[^>]*)?>/gi;
    let lastIndex = 0;
    let match;
    while ((match = tagRe.exec(str)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(escapeHtml(str.slice(lastIndex, match.index)));
      }
      const closing = match[1] === '/';
      const tag = match[2].toLowerCase();
      const attrs = match[3] || '';
      if (tag === 'br') {
        tokens.push('<br>');
      } else if (tag === 'a') {
        if (closing) {
          tokens.push('</a>');
        } else {
          const hrefMatch = attrs.match(/href\s*=\s*["']([^"']+)["']/i);
          const safeHref = safeUrl(hrefMatch ? hrefMatch[1] : '');
          tokens.push(safeHref ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">` : '<span>');
        }
      } else {
        tokens.push(`<${closing ? '/' : ''}${tag}>`);
      }
      lastIndex = tagRe.lastIndex;
    }
    if (lastIndex < str.length) {
      tokens.push(escapeHtml(str.slice(lastIndex)));
    }
    // Auto-link bare https:// URLs outside existing <a> tags
    return tokens.join('').replace(/(^|[^"'>])(https:\/\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]+)/g, (m, pre, url) => {
      const trimmed = url.replace(/[),.;]+$/, '');
      const trail = url.slice(trimmed.length);
      const valid = safeUrl(trimmed);
      return valid ? `${pre}<a href="${escapeHtml(valid)}" target="_blank" rel="noopener noreferrer">${escapeHtml(trimmed)}</a>${trail}` : m;
    });
  }

  function safeUrl(value) {
    try {
      const u = new URL(String(value || '').trim());
      if (['https:', 'http:', 'mailto:'].includes(u.protocol) && !u.username && !u.password) return u.href;
      return null;
    } catch {
      return null;
    }
  }

  function redactPersonalInfo(text) {
    return String(text || '')
      // Remove personal name next to SNU IACF business reg number: (119-82-03684, 김주한) -> (119-82-03684)
      .replace(/(\d{3}-\d{2}-\d{5})\s*,\s*[가-힣]{2,4}/g, '$1')
      // Replace Korean staff name + rank in contact cells: 안예린 대리 / 전혜진 주임 / 허유선 사원 -> 담당자
      .replace(/(?<![가-힣])[가-힣]{2,4}\s+(?:대리|주임|사원|팀장|선임|행정원|연구원|담당관)(?![가-힣])/g, '담당자')
      .replace(/\(([가-힣]{2,4}\s*(?:대리|주임|사원|팀장|선임|행정원))\)/g, '(담당)')
      // Personal emails except official shared contact songh2@snu.ac.kr
      .replace(/\b(?!songh2@snu\.ac\.kr\b)[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/gi, '[원문 공문 참조]');
  }

  function isApprovalFooterTable(table) {
    if (!table?.cells?.length) return false;
    const allText = table.cells.flat().map(c => c?.text || '').join(' ');
    if (/연구책임자\s*접수기간|주관연구기관\s*검토|지원대상|연구기간/.test(allText)) return false;
    let score = 0;
    if (/시행\s*[가-힣A-Za-z0-9·()]+\s*-\s*\d+/.test(allText)) score += 2;
    if (/(?:^|\s)전결(?:\s|$)|연구팀장\s*전결|협조자/.test(allText)) score += 2;
    if (/우\s*\d{5}\s*서울/.test(allText)) score += 1;
    if (/전송\s*02-/.test(allText)) score += 1;
    if (/\/\s*(?:공개|비공개|부분공개)/.test(allText)) score += 1;
    return score >= 3;
  }

  function extractFromApprovalFooter(table) {
    const flatCells = table.cells.flat().map(c => String(c?.text || '').trim()).filter(Boolean);
    let execNumber = '';
    let senderTitle = '';
    const rescuedContactItems = [];
    const rescuedAttachItems = [];

    for (const cellText of flatCells) {
      const execMatch = cellText.match(/시행\s*([가-힣A-Za-z0-9·()]+\s*-\s*\d+\s*\([^)]+\))/);
      if (execMatch && !execNumber) execNumber = execMatch[1].replace(/\s+/g, ' ').trim();

      if (cellText.length <= 40 && /대\s*학\s*장|산\s*학\s*협\s*력\s*단\s*장|총\s*장/.test(cellText) && !senderTitle) {
        senderTitle = cellText.replace(/\s+/g, '');
        if (senderTitle.startsWith('서울대학교')) senderTitle = '서울대학교 ' + senderTitle.slice(5);
      }

      // Check for rescued contact lines like "1) 시스템 관련 문의..." or "3) 산학협력단 협약 담당자 붙임 1. ..."
      const lines = cellText.split(/\n+/).map(s => s.trim()).filter(Boolean);
      for (const line of lines) {
        const attachMatch = line.match(/^(.*?)\s*(붙임\s*[1-9.].*)$/);
        if (attachMatch && attachMatch[1].trim()) {
          const before = attachMatch[1].trim();
          const after = attachMatch[2].trim();
          if (/^[1-9]\)/.test(before)) rescuedContactItems.push(before);
          rescuedAttachItems.push(after);
          continue;
        }
        if (/^[1-9]\)\s*(?:시스템|사업|산학협력단|문의|협약)/.test(line)) {
          rescuedContactItems.push(line);
        } else if (/^붙임\s*[1-9.]/.test(line) || (/^[1-9]\.\s+.+(?:부\.|끝\.)$/.test(line))) {
          rescuedAttachItems.push(line);
        }
      }
    }

    rescuedContactItems.sort((a, b) => (parseInt(a, 10) || 99) - (parseInt(b, 10) || 99));
    rescuedAttachItems.sort((a, b) => {
      const na = a.startsWith('붙임') ? 1 : (parseInt(a, 10) || 99);
      const nb = b.startsWith('붙임') ? 1 : (parseInt(b, 10) || 99);
      return na - nb;
    });
    return { execNumber, senderTitle, rescuedContactItems, rescuedAttachItems };
  }

  // Merge split mini-tables like 2027-core-r1's [empty header row + phone row] followed by [1-row header table]
  function tryMergeSplitHeaderTable(tableA, tableB) {
    if (!tableA || !tableB) return null;
    if (tableA.rows === 2 && tableB.rows === 1 && tableA.cells[0].every(c => !String(c?.text || '').trim())) {
      const headerCells = tableB.cells[0].map(c => String(c?.text || '').trim());
      const valueCells = tableA.cells[1].map(c => String(c?.text || '').trim());
      if (headerCells.length === valueCells.length) {
        return {
          rows: 2,
          cols: headerCells.length,
          hasHeader: true,
          cells: [
            headerCells.map(t => ({ text: t, rowSpan: 1, colSpan: 1, isHeader: true })),
            valueCells.map(t => ({ text: t, rowSpan: 1, colSpan: 1 }))
          ]
        };
      }
      if (headerCells.length === valueCells.length + 1 && valueCells.length >= 3) {
        // e.g., [핵심연구, 유형C, 유형B, 유형A, 도약형, 공통번호] over [042-869~, 6809, 6805, 6814, 6392...]
        const mergedValues = [
          { text: valueCells[0], rowSpan: 1, colSpan: 1 },
          { text: valueCells[1], rowSpan: 1, colSpan: 2 },
          ...valueCells.slice(2).map(t => ({ text: t, rowSpan: 1, colSpan: 1 }))
        ];
        // Pad covered cell for colSpan=2 at index 2
        const fullValueRow = [
          mergedValues[0],
          mergedValues[1],
          { text: '', rowSpan: 1, colSpan: 1 },
          ...mergedValues.slice(2)
        ];
        return {
          rows: 2,
          cols: headerCells.length,
          hasHeader: true,
          cells: [
            headerCells.map(t => ({ text: t, rowSpan: 1, colSpan: 1, isHeader: true })),
            fullValueRow
          ]
        };
      }
    }
    return null;
  }

  // Serialize an IRTable to clean semantic HTML preserving rowspan & colspan
  function tableToGongmunHtml(table, options = {}) {
    if (!table?.cells?.length) return '';
    const rows = table.cells.length;
    const cols = Math.max(...table.cells.map(r => r.length));
    const covered = Array.from({ length: rows }, () => Array(cols).fill(false));

    // Check if trailing columns are completely empty across all rows
    let effectiveCols = cols;
    while (effectiveCols > 1) {
      const colEmpty = table.cells.every((r, ri) => {
        const cell = r[effectiveCols - 1];
        const spannedFromLeft = r.slice(0, effectiveCols - 1).some((leftCell, ci) => leftCell && (ci + (leftCell.colSpan || 1)) >= effectiveCols && String(leftCell.text || '').trim());
        return (!cell || !String(cell.text || '').trim()) && !spannedFromLeft;
      });
      if (colEmpty) effectiveCols--;
      else break;
    }

    const outRows = [];
    for (let r = 0; r < rows; r++) {
      const rowCells = [];
      const isHeaderRow = r === 0 && (table.hasHeader !== false && rows > 1);
      for (let c = 0; c < effectiveCols; c++) {
        if (covered[r][c]) continue;
        const cell = table.cells[r]?.[c] || { text: '', rowSpan: 1, colSpan: 1 };
        const rs = Math.max(1, Math.min(cell.rowSpan || 1, rows - r));
        const cs = Math.max(1, Math.min(cell.colSpan || 1, effectiveCols - c));
        for (let dr = 0; dr < rs; dr++) {
          for (let dc = 0; dc < cs; dc++) {
            if (dr !== 0 || dc !== 0) covered[r + dr][c + dc] = true;
          }
        }
        let rawText = String(cell.text || '').trim();
        if (options.redactPersonalContacts) rawText = redactPersonalInfo(rawText);
        const tag = (isHeaderRow || cell.isHeader) ? 'th' : 'td';
        const attrs = [];
        if (rs > 1) attrs.push(`rowspan="${rs}"`);
        if (cs > 1) attrs.push(`colspan="${cs}"`);
        // Center short category cells in left columns (like 리더연구, 유형B, 지원대상, 관악)
        const plainLen = stripTags(rawText).replace(/\s+/g, '').length;
        if (!isHeaderRow && c < effectiveCols - 1 && (rs > 1 || (plainLen > 0 && plainLen <= 14 && !rawText.includes('▪') && !rawText.includes('①')))) {
          attrs.push('data-align="center"');
        }
        const formattedCell = formatCellContent(rawText);
        rowCells.push(`<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>${formattedCell}</${tag}>`);
      }
      if (rowCells.length) outRows.push(`  <tr>${rowCells.join('')}</tr>`);
    }
    return `<table>\n${outRows.join('\n')}\n</table>`;
  }

  function formatCellContent(rawText) {
    if (!rawText) return '';
    return rawText
      .split(/\n|<br\s*\/?>/i)
      .map(line => line.trim())
      .filter((line, idx, arr) => line || (idx > 0 && idx < arr.length - 1))
      .map(line => {
        const safe = sanitizeInlineHtml(line);
        if (/^▪|^■|^□/.test(line)) return `<span class="gm-cell-line gm-cell-bullet">${safe}</span>`;
        if (/^※/.test(line)) return `<span class="gm-cell-line gm-cell-note">${safe}</span>`;
        if (/^[①-⑳]/.test(line)) return `<span class="gm-cell-line gm-cell-sub">${safe}</span>`;
        return `<span class="gm-cell-line">${safe}</span>`;
      })
      .join('<br>');
  }

  // Flatten blocks + children in document reading order
  function flattenBlocks(blocks) {
    const flat = [];
    function walk(list) {
      if (!Array.isArray(list)) return;
      for (const b of list) {
        if (!b) continue;
        if (b.type === 'image') continue; // Skip stationery/seal images
        if (b.type === 'table' && b.table) {
          flat.push({ type: 'table', table: b.table, pageNumber: b.pageNumber });
        } else if (typeof b.text === 'string' && b.text.trim()) {
          flat.push({ type: b.type, level: b.level, text: b.text.trim(), pageNumber: b.pageNumber });
        }
        if (b.children?.length) walk(b.children);
      }
    }
    walk(blocks);
    return flat;
  }

  function parseKstDateTime(raw, isEnd = false) {
    const m = String(raw || '').match(/(20\d{2})\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})[\s.일]*(?:\([^)]*\))?\s*(?:(\d{1,2})\s*:\s*(\d{2})(?:\s*:\s*(\d{2}))?)?/);
    if (!m) return null;
    const [, y, mo, d, hh, mm, ss] = m;
    const pad = v => String(v).padStart(2, '0');
    const hour = hh !== undefined ? pad(hh) : (isEnd ? '18' : '09');
    const min = mm !== undefined ? pad(mm) : '00';
    const sec = ss !== undefined ? pad(ss) : '00';
    return `${y}-${pad(mo)}-${pad(d)}T${hour}:${min}:${sec}+09:00`;
  }

  function parseDateRange(text) {
    const clean = stripTags(text).replace(/\\~/g, '~');
    const parts = clean.split(/\s*[~∼～]\s*/);
    if (parts.length >= 2) {
      let start = parseKstDateTime(parts[0], false);
      let endRaw = parts[1];
      // Handle cases where year is omitted on the right side: "2026. 11. 25.(수) 14:00 ~ 12. 8.(화) 13:00"
      if (!/20\d{2}/.test(endRaw)) {
        const ym = parts[0].match(/(20\d{2})/);
        if (ym) endRaw = `${ym[1]}. ${endRaw}`;
      }
      let end = parseKstDateTime(endRaw, true);
      if (start && end) return { start, end };
    }
    const single = parseKstDateTime(clean, true);
    return single ? { start: null, end: single } : null;
  }

  function extractSchedulesFromItems(items, defaultLabel = '신규과제') {
    let inScheduleSection = false;
    let researcherStart = null, researcherEnd = null;
    let institutionEnd = null;
    let internalDocEnd = null, internalDocLabel = '';
    let label = defaultLabel;

    for (const item of items) {
      if (item.type === 'text') {
        const c = compact(item.text);
        if (/^[가-하]\.신청기간/.test(c)) { inScheduleSection = true; continue; }
        if (inScheduleSection && /^[다-하]\./.test(c)) { inScheduleSection = false; }
      }
      if (item.type === 'table' && inScheduleSection) {
        const rows = item.table.cells || [];
        if (rows[0]?.[1]?.text) {
          const hdr = stripTags(rows[0][1].text).replace(/\s+/g, ' ').trim();
          if (hdr && hdr !== '내용' && hdr !== '일정') label = hdr;
        }
        for (const row of rows.slice(1)) {
          const key = compact(row[0]?.text || '');
          const val = row.slice(1).map(c => c?.text || '').join(' ');
          if (!key || !val) continue;
          const range = parseDateRange(val);
          if (!range) continue;
          if (/연구책임자|연구자접수|예비연구계획서/.test(key)) {
            researcherStart = range.start || researcherStart;
            researcherEnd = range.end || researcherEnd;
          } else if (/주관연구기관|주관기관|검토\/?승인/.test(key)) {
            institutionEnd = range.end || institutionEnd;
          } else if (/공문제출|서류.*제출|산단.*기한/.test(key)) {
            internalDocEnd = range.end || internalDocEnd;
            internalDocLabel = stripTags(row[0]?.text || '서류·공문 제출기한').replace(/\s+/g, ' ').trim();
          }
        }
      }
    }

    if (!researcherStart && !researcherEnd) return [];
    const entry = {
      label: label || defaultLabel,
      researcherStart,
      researcherEnd,
      institutionEnd: institutionEnd || researcherEnd
    };
    if (internalDocEnd) {
      entry.internalDocEnd = internalDocEnd;
      entry.internalDocLabel = internalDocLabel || '산단·학부 공문 제출 기한';
    }
    return [entry];
  }

  function inferNoticeMetadata(docHeader, items) {
    const fullTitle = docHeader.title || '';
    const yearMatch = fullTitle.match(/(20\d{2})\s*년도/) || (docHeader.leadOrder || '').match(/(20\d{2})\s*년도/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

    const roundMatch = fullTitle.match(/([1-9])\s*차\s*(?:신규\s*과제|신규|공모)?/) || (docHeader.leadOrder || '').match(/([1-9])\s*차/);
    const callRound = roundMatch ? Number(roundMatch[1]) : 1;
    const round = `${callRound}차 신규과제`;

    let program = '기초연구사업';
    if (fullTitle.includes('개인기초연구사업')) program = '개인기초연구사업';
    else if (fullTitle.includes('집단연구사업')) program = '집단연구사업';
    else if (fullTitle.includes('기초연구사업')) program = '기초연구사업';
    else {
      const pm = fullTitle.match(/년도\s+([가-힣A-Za-z0-9·]+사업)/);
      if (pm) program = pm[1];
    }

    let family = '';
    let title = '';
    let types = [];
    const parenMatches = [...fullTitle.matchAll(/\(([^()]+)\)/g)].map(m => m[1].trim());
    const lastParen = fullTitle.match(/\(([^)]+)\)\s*$/)?.[1]?.trim() || parenMatches[parenMatches.length - 1] || '';

    if (/리더연구/.test(fullTitle)) {
      family = '리더연구';
      title = '리더연구';
      types = ['유형B(Top-tier)', '유형A'];
    } else if (/신진연구/.test(fullTitle)) {
      family = '신진연구';
      title = '신진연구';
      types = ['유형 B', '유형 A'];
    } else if (/한우물파기/.test(fullTitle)) {
      family = '한우물파기';
      title = '한우물파기 기초연구';
      types = ['한우물파기 기초연구'];
    } else if (/핵심연구/.test(fullTitle)) {
      family = '핵심연구';
      title = '핵심연구';
      types = /도약형/.test(fullTitle) ? ['유형 C~A', '도약형'] : ['유형 C~A'];
    } else if (lastParen) {
      family = lastParen.split(/[,·/]/)[0].trim().slice(0, 40);
      title = lastParen;
      types = lastParen.split(',').map(s => s.trim()).filter(Boolean);
    } else {
      title = fullTitle.replace(/^20\d{2}\s*년도\s*/, '').replace(/\s*공모\s*안내.*$/, '').trim() || '신규 연구과제 공모';
      family = title.slice(0, 24);
      types = [family];
    }

    let agency = '한국연구재단';
    const leadText = docHeader.leadOrder || '';
    if (/한국연구재단/.test(leadText)) agency = '한국연구재단';
    else if (/과학기술정보통신부/.test(leadText + fullTitle)) agency = '과학기술정보통신부 · 한국연구재단';
    else if (/교육부/.test(leadText + fullTitle)) agency = '교육부 · 한국연구재단';

    const viaParts = ['서울대학교 산학협력단'];
    if (docHeader.senderDept && !viaParts.some(v => v.includes(docHeader.senderDept))) {
      viaParts.push(docHeader.senderDept);
    }

    const schedules = extractSchedulesFromItems(items, types.join(' · ') || title);

    return {
      year,
      callRound,
      round,
      program,
      family,
      title,
      fullTitle: fullTitle || `${year}년도 ${program} ${round} 공모 안내(${title})`,
      types,
      agency,
      via: viaParts.join(' · '),
      schedules
    };
  }

  /**
   * Convert kordoc ParseResult ({ blocks, markdown }) into structured Gongmun data + Gongmun-styled markup
   */
  function extractGongmunFromKordoc(parseResult, userOptions = {}) {
    const options = {
      includeLeadOrder: true,
      includeAttachmentsList: true,
      stripApprovalFooter: true,
      redactPersonalContacts: true,
      ...userOptions
    };

    const rawBlocks = Array.isArray(parseResult?.blocks) ? flattenBlocks(parseResult.blocks) : [];
    if (!rawBlocks.length && typeof parseResult?.markdown === 'string') {
      return {
        schema: SCHEMA,
        gongmunBody: normalizeInlineSpacing(parseResult.markdown),
        docHeader: {},
        inferred: inferNoticeMetadata({}, []),
        warnings: ['블록 정보 없이 텍스트 본문을 불러왔습니다.']
      };
    }

    // Locate where main body begins ("1. 관련" or "가. 사업내용")
    let bodyStartIdx = rawBlocks.findIndex(b => b.type !== 'table' && /^1\.\s*관련/.test(b.text));
    const gaStartIdx = rawBlocks.findIndex(b => b.type !== 'table' && /^가[.．·)]\s*사업(?:내용|개요)/.test(b.text.replace(/\s+/g, '')) || /^가\.\s*사업/.test(b.text));
    if (bodyStartIdx < 0) bodyStartIdx = gaStartIdx >= 0 ? gaStartIdx : 0;

    // Extract header metadata from blocks [0 .. bodyStartIdx - 1]
    const docHeader = {
      senderDept: '',
      receiver: '',
      title: '',
      relatedDoc: '',
      leadOrder: '',
      execNumber: '',
      senderTitle: ''
    };

    const titleParts = [];
    for (let i = 0; i < bodyStartIdx; i++) {
      const b = rawBlocks[i];
      if (b.type === 'table') continue;
      let t = b.text.replace(/\s+/g, ' ').trim();
      if (!t || STATIONERY_NOISE.test(t)) continue;
      if (b.level === 1 && !docHeader.senderDept && t.length <= 20) {
        docHeader.senderDept = t;
        continue;
      }
      if (/^수신\s+/.test(t)) {
        docHeader.receiver = t.replace(/^수신\s+/, '').trim();
        continue;
      }
      if (!docHeader.receiver && /^(?:전체학부|학부\(과\)|수리과학부|전\s*대학)/.test(t) && t.length <= 25) {
        docHeader.receiver = t;
        continue;
      }
      // Clean interleaved "제목" or "(TITLE)" from wrapped title lines
      t = t.replace(/\s*제목\s*$/, '').replace(/^제목\s*/, '').replace(/\(TITLE\)/gi, '').trim();
      if (t) titleParts.push(t);
    }
    docHeader.title = normalizeInlineSpacing(titleParts.join('').replace(/\)\s*\(/g, ') (').replace(/([가-힣])\s*~\s*([A-Za-z가-힣])/g, '$1~$2'));
    // Restore space if join merged two words around line wrap (e.g., "신진연구" or "유형C~A")
    docHeader.title = docHeader.title.replace(/사업신규/g, '사업 ').replace(/\s{2,}/g, ' ').trim();

    // Process body blocks from bodyStartIdx onward
    const bodyItems = [];
    let pendingAttachFromFooter = [];

    for (let i = bodyStartIdx; i < rawBlocks.length; i++) {
      const b = rawBlocks[i];

      if (b.type === 'table') {
        if (options.stripApprovalFooter && isApprovalFooterTable(b.table)) {
          const rescued = extractFromApprovalFooter(b.table);
          if (rescued.execNumber && !docHeader.execNumber) docHeader.execNumber = rescued.execNumber;
          if (rescued.senderTitle && !docHeader.senderTitle) docHeader.senderTitle = rescued.senderTitle;
          for (const cLine of rescued.rescuedContactItems) {
            bodyItems.push({ type: 'text', text: cLine });
          }
          if (rescued.rescuedAttachItems.length) {
            pendingAttachFromFooter.push(...rescued.rescuedAttachItems);
          }
          continue;
        }
        // Check if split mini-table with next block
        const nextBlock = rawBlocks[i + 1];
        if (nextBlock?.type === 'table' && !isApprovalFooterTable(nextBlock.table)) {
          const merged = tryMergeSplitHeaderTable(b.table, nextBlock.table);
          if (merged) {
            bodyItems.push({ type: 'table', table: merged });
            i++;
            continue;
          }
        }
        bodyItems.push({ type: 'table', table: b.table });
        continue;
      }

      let line = normalizeInlineSpacing(b.text);
      if (!line) continue;

      if (/^1\.\s*관련\s*[:：]/.test(line) && !docHeader.relatedDoc) {
        docHeader.relatedDoc = line.replace(/^1\.\s*관련\s*[:：]\s*/, '').trim();
      } else if (/^2\.\s+/.test(line) && !docHeader.leadOrder) {
        docHeader.leadOrder = line.replace(/^2\.\s+/, '').trim();
      }

      // Join page-break continuation paragraphs onto the preceding text item!
      const prev = bodyItems[bodyItems.length - 1];
      const isContinuation =
        b.type === 'paragraph' &&
        prev?.type === 'text' &&
        !ITEM_START_RE.test(line) &&
        !/^[2-9]\.\s+.+(?:부\.|끝\.)$/.test(line) &&
        !/[.:]$/.test(stripTags(prev.text).trim());

      if (isContinuation) {
        // Fix broken underline tags across page break if any
        prev.text = `${prev.text} ${line}`.replace(/\s{2,}/g, ' ');
      } else {
        bodyItems.push({ type: 'text', text: line });
      }
    }

    if (pendingAttachFromFooter.length) {
      for (const aLine of pendingAttachFromFooter) {
        bodyItems.push({ type: 'text', text: aLine });
      }
    }

    const inferred = inferNoticeMetadata(docHeader, bodyItems);

    // Build Gongmun-styled markup according to options
    const outputChunks = [];
    let inAttachSection = false;

    for (const item of bodyItems) {
      if (item.type === 'table') {
        outputChunks.push('');
        outputChunks.push(tableToGongmunHtml(item.table, options));
        outputChunks.push('');
        continue;
      }

      let text = item.text;
      if (options.redactPersonalContacts) {
        text = redactPersonalInfo(text);
      }

      const isLead12 = /^[12]\.\s/.test(text) && !inAttachSection;
      if (isLead12 && !options.includeLeadOrder) continue;

      if (/^붙임(?:\s|[1-9]|[:：])/.test(text)) {
        inAttachSection = true;
      }
      if (inAttachSection && !options.includeAttachmentsList) {
        continue;
      }

      // Add blank line before major Korean 공문 sections (가. ~ 하. or 붙임) for readability in source editor
      if (/^[가-하]\.\s/.test(text) || /^붙임(?:\s|[1-9]|[:：])/.test(text)) {
        if (outputChunks.length && outputChunks[outputChunks.length - 1] !== '') {
          outputChunks.push('');
        }
      }
      outputChunks.push(text);
    }

    const gongmunBody = outputChunks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    const warnings = [];
    if (!inferred.schedules.length) {
      warnings.push('신청기간 표에서 자동 일정을 찾지 못했습니다. 신청기간 항목을 확인해 주세요.');
    }

    return {
      schema: SCHEMA,
      gongmunBody,
      docHeader,
      inferred,
      warnings
    };
  }

  // Classify a single line of Gongmun text into Korean official document hierarchy
  function classifyGongmunLine(rawLine) {
    const trimmed = String(rawLine || '').replace(/^\s*(?:#{1,6}\s+|[-+*]\s+(?=[가-하]\.|[1-9]\)|※|붙임))/, '').trim();
    if (!trimmed) return { kind: 'blank', marker: '', content: '' };

    let m;
    if ((m = trimmed.match(/^([1-9]\d*\.)\s*(.+)$/))) {
      return { kind: 'num', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([가-하]\.)\s*(.+)$/))) {
      return { kind: 'ga', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([1-9]\d*\))\s*(.+)$/))) {
      return { kind: 'paren', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([가-하]\)|\([1-9]\d*\)|\([가-하]\))\s*(.+)$/))) {
      return { kind: 'subparen', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([①-⑳])\s*(.+)$/))) {
      return { kind: 'circle', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([□■▪])\s*(.+)$/))) {
      return { kind: 'square', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^([○◦❍\-―·])\s+(.+)$/))) {
      return { kind: 'bullet', marker: m[1], content: m[2] };
    }
    if ((m = trimmed.match(/^(※)\s*(.+)$/))) {
      return { kind: 'note', marker: '※', content: m[2] };
    }
    if ((m = trimmed.match(/^붙임\s*[:：]?\s*(.+)$/))) {
      return { kind: 'attach-first', marker: '붙임', content: m[1] };
    }
    if (trimmed === '붙임') {
      return { kind: 'attach-first', marker: '붙임', content: '' };
    }
    return { kind: 'para', marker: '', content: trimmed };
  }

  function sanitizeHtmlTableBlock(htmlBlock) {
    // Parse <table>...</table> safely into clean .gm-table HTML preserving rowspan, colspan, data-align, and sanitized cell HTML
    const rows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch;
    while ((trMatch = trRe.exec(htmlBlock)) !== null) {
      const rowHtml = trMatch[1];
      const cells = [];
      const cellRe = /<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
      let cellMatch;
      while ((cellMatch = cellRe.exec(rowHtml)) !== null) {
        const tag = cellMatch[1].toLowerCase();
        const attrStr = cellMatch[2] || '';
        const inner = cellMatch[3] || '';
        const rs = attrStr.match(/rowspan\s*=\s*["']?(\d+)/i)?.[1];
        const cs = attrStr.match(/colspan\s*=\s*["']?(\d+)/i)?.[1];
        const align = attrStr.match(/data-align\s*=\s*["']?(center|right|left)/i)?.[1];
        const safeAttrs = [];
        if (rs && Number(rs) > 1 && Number(rs) <= 100) safeAttrs.push(`rowspan="${Number(rs)}"`);
        if (cs && Number(cs) > 1 && Number(cs) <= 30) safeAttrs.push(`colspan="${Number(cs)}"`);
        if (align) safeAttrs.push(`data-align="${align}"`);
        // Preserve .gm-cell-line spans or format raw cell content
        const plainInner = inner
          .replace(/<span class="gm-cell-line[^"]*">([\s\S]*?)<\/span>/gi, '$1')
          .replace(/<br\s*\/?>/gi, '\n');
        const safeCell = formatCellContent(plainInner);
        cells.push(`<${tag}${safeAttrs.length ? ' ' + safeAttrs.join(' ') : ''}>${safeCell}</${tag}>`);
      }
      if (cells.length) rows.push(`<tr>${cells.join('')}</tr>`);
    }
    if (!rows.length) return '';
    return `<div class="gm-table-wrap"><table class="gm-table">${rows.join('')}</table></div>`;
  }

  function renderGfmPipeTable(lines) {
    const parseRow = line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    if (lines.length < 2) return lines.map(l => `<p class="gm-para">${sanitizeInlineHtml(l)}</p>`).join('');
    const header = parseRow(lines[0]);
    const bodyLines = /^\s*\|?\s*:?-{2,}/.test(lines[1]) ? lines.slice(2) : lines.slice(1);
    const ths = header.map(h => `<th>${formatCellContent(h)}</th>`).join('');
    const trs = bodyLines.map(r => {
      const cols = parseRow(r);
      return `<tr>${header.map((_, idx) => `<td${idx === 0 && cols[idx]?.length <= 16 ? ' data-align="center"' : ''}>${formatCellContent(cols[idx] || '')}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="gm-table-wrap"><table class="gm-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
  }

  /**
   * Render Gongmun-styled text + HTML/GFM tables into authentic Korean Official Document DOM HTML
   */
  function renderGongmunHtml(sourceText) {
    const text = String(sourceText || '').slice(0, MAX_TEXT).replace(/\r\n/g, '\n');
    if (!text.trim()) return '<p class="gm-empty">등록된 공문 본문이 없습니다.</p>';

    // Split out <table>...</table> blocks first
    const segments = [];
    const tableBlockRe = /<table\b[\s\S]*?<\/table>/gi;
    let last = 0;
    let m;
    while ((m = tableBlockRe.exec(text)) !== null) {
      if (m.index > last) segments.push({ type: 'lines', value: text.slice(last, m.index) });
      segments.push({ type: 'html-table', value: m[0] });
      last = tableBlockRe.lastIndex;
    }
    if (last < text.length) segments.push({ type: 'lines', value: text.slice(last) });

    const htmlOut = [];
    let currentDepth = 0; // Tracks indentation context for ※ notes

    for (const seg of segments) {
      if (seg.type === 'html-table') {
        const rendered = sanitizeHtmlTableBlock(seg.value);
        if (rendered) htmlOut.push(rendered);
        continue;
      }

      const lines = seg.value.split('\n');
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];

        // Detect GFM pipe table block
        if (/^\s*\|.+\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
          const pipeLines = [line, lines[i + 1]];
          i += 2;
          while (i < lines.length && /^\s*\|.+\|\s*$/.test(lines[i])) {
            pipeLines.push(lines[i]);
            i++;
          }
          htmlOut.push(renderGfmPipeTable(pipeLines));
          continue;
        }

        const info = classifyGongmunLine(line);
        if (info.kind === 'blank') {
          i++;
          continue;
        }

        // Group 붙임 block (붙임 1. ... 2. ... 끝.)
        if (info.kind === 'attach-first') {
          const attachItems = [];
          if (info.content) attachItems.push(info.content);
          i++;
          while (i < lines.length) {
            const nextTrim = lines[i].trim();
            if (!nextTrim) { i++; continue; }
            if (/^[1-9]\d*\.\s+/.test(nextTrim) || /끝\.\s*$/.test(nextTrim)) {
              attachItems.push(nextTrim);
              i++;
              if (/끝\.\s*$/.test(nextTrim)) break;
            } else {
              break;
            }
          }
          htmlOut.push(
            `<div class="gm-attach" role="group" aria-label="붙임 목록">` +
            `<span class="gm-attach-label">붙임</span>` +
            `<div class="gm-attach-list">${attachItems.map(item => `<div class="gm-attach-item">${sanitizeInlineHtml(item)}</div>`).join('')}</div>` +
            `</div>`
          );
          continue;
        }

        if (info.kind === 'num') currentDepth = 0;
        else if (info.kind === 'ga') currentDepth = 1;
        else if (info.kind === 'paren' || info.kind === 'square') currentDepth = 2;
        else if (info.kind === 'subparen' || info.kind === 'circle' || info.kind === 'bullet') currentDepth = 3;

        if (info.kind === 'para') {
          htmlOut.push(`<p class="gm-para" data-depth="${currentDepth}">${sanitizeInlineHtml(info.content)}</p>`);
        } else if (info.kind === 'note') {
          htmlOut.push(
            `<div class="gm-line gm-note" data-depth="${Math.max(1, currentDepth)}">` +
            `<span class="gm-marker">※</span><span class="gm-body">${sanitizeInlineHtml(info.content)}</span>` +
            `</div>`
          );
        } else {
          htmlOut.push(
            `<div class="gm-line gm-${info.kind}">` +
            `<span class="gm-marker">${escapeHtml(info.marker)}</span><span class="gm-body">${sanitizeInlineHtml(info.content)}</span>` +
            `</div>`
          );
        }
        i++;
      }
    }

    return `<div class="gongmun-content">${htmlOut.join('\n')}</div>`;
  }

  function buildStandardTemplate(year = new Date().getFullYear() + 1) {
    return [
      `1. 관련: 산학협력단 연구중앙지원실-00000(${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}.)`,
      `2. 한국연구재단에서 시행하는 「${year}년도 신규과제 공모」 지원 계획이 붙임과 같이 공고되었으니, 신청요강 등을 확인하시어 연구자가 신청할 수 있도록 안내하여 주시기 바랍니다.`,
      '',
      '가. 사업내용',
      '<table>',
      '  <tr><th colspan="2">사 업</th><th colspan="2">세부 내용</th></tr>',
      '  <tr><td rowspan="3" data-align="center">사업명</td><td rowspan="3" data-align="center">세부유형</td><td data-align="center">지원대상</td><td>▪ 국내대학 이공분야 교원(전임·비전임) 및 연구원</td></tr>',
      '  <tr><td data-align="center">연구비</td><td>▪ 연간 직접비 ○억원 이내, 간접비 별도</td></tr>',
      '  <tr><td data-align="center">연구기간</td><td>▪ ○년</td></tr>',
      '</table>',
      '※ 간접비 분리지급 시행에 따라 <u>연구비는 직접비만 신청</u>하며 간접비는 선정 이후 재단이 산정하여 별도 지급',
      '',
      '나. 신청기간',
      '<table>',
      '  <tr><th>구 분</th><th>일 정 (한국시간)</th></tr>',
      `  <tr><td data-align="center">연구책임자 접수기간 (IRIS)</td><td>${year - 1}. 11. 25.(수) 14:00 ~ <u>${year - 1}. 12. 08.(화) 13:00</u></td></tr>`,
      `  <tr><td data-align="center">산단·학부 서류 공문 제출 기한</td><td>${year - 1}. 11. 25.(수) 09:00 ~ <u>${year - 1}. 12. 07.(월) 13:00</u></td></tr>`,
      `  <tr><td data-align="center">주관연구기관 검토/승인기간</td><td>${year - 1}. 11. 25.(수) 14:00 ~ <u>${year - 1}. 12. 10.(목) 13:00</u></td></tr>`,
      '  <tr><td data-align="center">신청절차</td><td>연구자 접수 ▷ 주관연구기관 승인 ▷ 신청완료</td></tr>',
      '</table>',
      '',
      '다. 신청 확인 사항: <u>붙임의 신청요강 참조</u>',
      '',
      '라. 제출서류(IRIS 업로드)',
      '1) 연구계획서 및 대표적 연구실적(1개의 파일로 제출)',
      '2) 개인정보 및 과제정보 제공활용 동의서',
      '',
      '마. 신청방법: 범부처통합연구지원시스템(<u>IRIS, https://www.iris.go.kr</u>)을 통한 온라인 제출',
      '※ 과제신청시 주관연구기관은 서울대학교 산학협력단으로 선택하여 신청 요망',
      '',
      '바. 아이리스 신청시 유의사항',
      '1) 연구개발비 편성 시 연구과제에서 인건비를 지급받는 경우 [현금]으로, 지급받지 않는 경우 [미지급인건비 계상기준 금액]으로 기재',
      '- 학생인건비 계상금액은 <u>통합학생인건비(학생인건비 특례)</u>로 기재',
      '2) 연구수당은 인건비(지급/미지급인건비+학생인건비)의 20% 범위 내에서 계상가능',
      '',
      '사. 문의처',
      '1) 시스템 관련 문의: IRIS운영단(1877-2041)',
      '2) 사업 관련 문의처: 한국연구재단 담당 부서',
      '3) 산학협력단 협약 담당자: 관악캠퍼스(02-880-2025)',
      '',
      '붙임 1. 공고문 및 과제 신청 요강 각 1부.',
      '2. 신청 서식 각 1부.',
      '3. 온라인 신청 매뉴얼 1부. 끝.'
    ].join('\n');
  }

  function matchOfficialNrfEnglish(notice) {
    const fam = compact(notice?.family || notice?.title || '');
    const roundNum = Number(notice?.callRound) || Number(String(notice?.round || '').match(/([1-9])\s*차/)?.[1]) || null;
    const found = OFFICIAL_NRF_ENGLISH.find(item =>
      item.source.year === Number(notice?.year) &&
      item.source.callRound === roundNum &&
      (compact(item.family) === fam || fam.includes(compact(item.family)))
    );
    return found ? JSON.parse(JSON.stringify(found)) : null;
  }

  // Extract schedules directly from edited Gongmun markup text as well
  function extractSchedulesFromText(gongmunText, defaultLabel = '신규과제') {
    const items = [];
    const tableRe = /<table\b[\s\S]*?<\/table>/gi;
    let last = 0;
    let m;
    while ((m = tableRe.exec(gongmunText)) !== null) {
      if (m.index > last) {
        gongmunText.slice(last, m.index).split('\n').forEach(l => {
          if (l.trim()) items.push({ type: 'text', text: l.trim() });
        });
      }
      const cells = [];
      for (const tr of m[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const row = [];
        for (const td of tr[1].matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)) {
          row.push({ text: stripTags(td[1].replace(/<br\s*\/?>/gi, '\n')).trim(), rowSpan: 1, colSpan: 1 });
        }
        if (row.length) cells.push(row);
      }
      if (cells.length) items.push({ type: 'table', table: { cells } });
      last = tableRe.lastIndex;
    }
    if (last < gongmunText.length) {
      gongmunText.slice(last).split('\n').forEach(l => {
        if (l.trim()) items.push({ type: 'text', text: l.trim() });
      });
    }
    return extractSchedulesFromItems(items, defaultLabel);
  }

  const api = {
    SCHEMA,
    MAX_TEXT,
    OFFICIAL_NRF_ENGLISH,
    escapeHtml,
    stripTags,
    sanitizeInlineHtml,
    redactPersonalInfo,
    extractGongmunFromKordoc,
    extractSchedulesFromText,
    classifyGongmunLine,
    renderGongmunHtml,
    buildStandardTemplate,
    matchOfficialNrfEnglish
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GongmunEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
