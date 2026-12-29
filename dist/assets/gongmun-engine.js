/*
 * GongmunEngine — 한국 대학·연구기관 시행 공문서(연구과제 공모 안내) 구조 분석, 표 자동 병합·유형 정렬 및 공문 원형 HTML 렌더러
 * 브라우저(ES/UMD) 및 Node.js 공용 모듈
 */
(function (root) {
  'use strict';

  const SCHEMA = 'snu-gongmun-notice/v2.3';
  const MAX_TEXT = 600000;

  const STATIONERY_NOISE = /^(?:개교\s*\d+주년|무한한\s*상상.*새로운\s*미래|VERI\s*LUX|TAS\s*MEA|\(?\s*경\s*유\s*\)?|수신|수신자|제목|\(TITLE\))$/i;

  function cleanGongmunTitle(raw) {
    let t = String(raw || '').replace(/\s+/g, ' ').trim();
    t = t
      .replace(/^(?:수신자?\s*[:：]?\s*수신자\s*참조\s*|수신자\s*참조\s*|\(?\s*경\s*유\s*\)?\s*|제목\s*[:：]?\s*)+/i, '')
      .replace(/\s*제목\s*$/, '')
      .replace(/\(TITLE\)/gi, '')
      .trim();
    return normalizeTypeOrderInText(t.replace(/사업신규/g, '사업 ').replace(/\s{2,}/g, ' ').trim());
  }

  function isTrailingAdminFooterLine(line) {
    const t = stripTags(line).replace(/\s+/g, ' ').trim();
    if (!t) return false;
    const noSpace = t.replace(/\s+/g, '');
    // University / college / institute head sign-off line (e.g. "서울대학교자연과학대학장", "서울대학교 산학협력단장")
    if (/^(?:서울대학교)?(?:자연과학대학장|산학협력단장|총장|연구처장|연구부총장|대학원장|학부대학장|[가-힣]{2,12}대학장|[가-힣]{2,12}원장|[가-힣]{2,12}학부\(과\)장|[가-힣]{2,14}연구소장)(?:\[?직인생략\]?)?$/.test(noSpace)) {
      return true;
    }
    // Recipient block at bottom (e.g. "수신자 각 학부(과)장, 연구소, 바이러스연구소장 2026.12.28.")
    if (/^수신자\s+\S+/.test(t) && !/안내하여\s*주시기/.test(t)) {
      return true;
    }
    // Approval / collaborator / execution / address / disclosure footer lines
    if (/^(?:협조자|결재)\b/.test(t)) return true;
    if (/(?:전결\s*\d{2,4}[./-]\s*\d{1,2}|\b전결\b)/.test(t) && /(?:담당|주무관|팀장|과장|실장|학장|행정실장)/.test(t)) return true;
    if (/^시행\s+[가-힣A-Za-z0-9·()]+\s*-\s*\d+/.test(t)) return true;
    if (/^(?:우\s*\d{5}|\(\d{5}\)|08826)\s*서울/.test(t)) return true;
    if (/^(?:전화|전송|\/)\s*0\d{1,2}-\d{3,4}-\d{4}/.test(t)) return true;
    if (/\/\s*(?:공개|비공개|부분공개)\s*$/.test(t)) return true;
    return false;
  }

  function stripTrailingAdminFooter(rawText) {
    const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
    while (lines.length > 0) {
      const last = lines[lines.length - 1].trim();
      if (!last) {
        lines.pop();
        continue;
      }
      if (/<\/table>\s*$/i.test(last)) break;
      if (isTrailingAdminFooterLine(last)) {
        lines.pop();
        continue;
      }
      break;
    }
    return lines.join('\n').trim();
  }

  const ITEM_START_RE = /^(?:[1-9]\d*\.\s|[가-하]\.\s|[1-9]\d*\)\s|[가-하]\)\s|\([1-9]\d*\)\s|\([가-하]\)\s|[①-⑳]|▪|■|□|○|◦|❍|-\s|―\s|※|붙임(?:\s|[1-9]|[:：]|$))/;
  const PHONE_CELL_RE = /^0\d{1,2}-\d{3,4}-\d{4}$/;
  const HAS_PHONE_RE = /\b0\d{1,2}-\d{3,4}-\d{4}\b/;

  const OFFICIAL_NRF_ENGLISH = [
    {
      family: '리더연구',
      title: 'Leader Grants',
      program: 'Individual Research Grants',
      types: ['Type A', 'Type B (Top-Tier)'],
      summary: 'Long-term support for internationally competitive researchers pursuing advanced basic research.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type A | 9 years (5 + 4) | 640 |\n| Type B (Top-Tier) | 9 years (5 + 4) | 1,280 |',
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
      types: ['Type A', 'Type B'],
      summary: 'Support for early-career scientists to establish independent research programs and build research capacity.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type A | 1–3 years | 80 |\n| Type B | 1–5 years | 120 |',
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
      types: ['Type A', 'Type B', 'Type C', 'Merit Research Program'],
      summary: 'Support for creative investigator-led research, including the Merit Research Program for eligible researchers completing earlier grants.',
      officialBodyMarkdown: 'The following program facts are based on the NRF English call. See the official document for eligibility and full conditions.\n\n| Funding type | Research period | Annual direct-cost ceiling (KRW million) |\n| --- | --- | --- |\n| Type A | 1–5 years | 80 |\n| Type B | 1–5 years | 160 |\n| Type C | 1–5 years | 240 |\n| Merit Research Program | 3 years | 200 |',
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

  /**
   * Convert a Korean/English/numeric type token ('A', 'B', '1', '가', etc.) into ascending sort rank
   */
  function tokenToTypeRank(rawToken) {
    const t = String(rawToken || '').trim().toUpperCase();
    if (!t) return null;
    if (/^[A-Z]$/.test(t)) return t.charCodeAt(0) - 64; // A=1, B=2, C=3...
    if (/^[1-9]$/.test(t)) return Number(t);
    const koIdx = '가나다라마바사아자차카타파하'.indexOf(t);
    if (koIdx >= 0) return koIdx + 1;
    return null;
  }

  /**
   * Extract ascending sort rank when a cell represents a single distinct program type
   * (e.g. "유형A" -> 1, "유형B\n(Top-tier)" -> 2, "신진연구(유형A)" -> 1, "도약형" -> 50)
   * Returns null if the cell contains multiple different types (e.g. "유형A\n유형B") or no type.
   */
  function extractSingleTypeRank(cellText) {
    const plain = stripTags(cellText).normalize('NFKC').trim();
    if (!plain) return null;

    const tokens = new Set();
    const re = /(?:유형\s*([A-Za-z1-9가-하])(?![A-Za-z0-9])|([1-9A-Za-z])\s*유형)/g;
    let m;
    while ((m = re.exec(plain)) !== null) {
      const rank = tokenToTypeRank(m[1] || m[2]);
      if (rank !== null) tokens.add(rank);
    }
    if (tokens.size === 1) {
      return [...tokens][0];
    }
    if (tokens.size > 1) {
      return null;
    }

    const c = plain.replace(/\s+/g, '');
    if (/^(?:도약형|후속연구|심화연구|도약)(?:\([^)]*\))?$/.test(c)) {
      return 50;
    }
    return null;
  }

  /**
   * Normalize reversed inline type notations such as:
   * - "유형B, 유형A" -> "유형A, 유형B"
   * - "유형 B,A" -> "유형 A,B"
   * - "유형C~A" -> "유형A~C"
   * - "042-869-6808(유형B) / 6802(유형A)" -> "042-869-6802(유형A) / 6808(유형B)"
   */
  function normalizeTypeOrderInText(text) {
    return String(text || '')
      // Phone number pairs with reversed (유형B) / (유형A)
      .replace(
        /(\d{2,4}-\d{3,4}-)?(\d{4})\(\s*유형\s*([B-Z])\s*\)\s*\/\s*(\d{4})\(\s*유형\s*([A-Y])\s*\)/gi,
        (full, prefix, num1, t1, num2, t2) => {
          if (t1.toUpperCase() > t2.toUpperCase()) {
            return `${prefix || ''}${num2}(유형${t2.toUpperCase()}) / ${num1}(유형${t1.toUpperCase()})`;
          }
          return full;
        }
      )
      // "유형C~A" -> "유형A~C"
      .replace(/유형(\s*)([B-Z])\s*([~∼-])\s*(?:유형\s*)?([A-Y])(?![A-Za-z])/g, (full, sp, hi, sep, lo) => {
        return hi > lo ? `유형${sp}${lo}${sep}${hi}` : full;
      })
      // "유형B, 유형A" -> "유형A, 유형B"
      .replace(/유형(\s*)([B-Z])\s*,\s*유형(\s*)([A-Y])(?![A-Za-z])/g, (full, sp1, hi, sp2, lo) => {
        return hi > lo ? `유형${sp1}${lo}, 유형${sp2}${hi}` : full;
      })
      // "유형 B,A" -> "유형 A,B"
      .replace(/유형(\s*)([B-Z])\s*,\s*([A-Y])(?![A-Za-z])/g, (full, sp, hi, lo) => {
        return hi > lo ? `유형${sp}${lo},${hi}` : full;
      });
  }

  /**
   * Inside multi-line cells (e.g., "유형C\n유형B\n유형A" or "▪유형B: ...\n▪유형A: ..."),
   * sort contiguous type-prefixed lines into ascending order (유형A -> 유형B -> 유형C).
   */
  function reorderMultiTypeLinesInCell(rawText) {
    const normalized = normalizeTypeOrderInText(rawText);
    const lines = normalized.split('\n');
    if (lines.length < 2) return normalized;

    const lineTypeRank = line => {
      const m = stripTags(line).trim().match(/^(?:[▪■□○◦\-·]\s*)?유형\s*([A-Za-z1-9가-하])(?![A-Za-z0-9])/i);
      return m ? tokenToTypeRank(m[1]) : null;
    };

    const out = [];
    let i = 0;
    while (i < lines.length) {
      const r0 = lineTypeRank(lines[i]);
      if (r0 === null) {
        out.push(lines[i]);
        i++;
        continue;
      }
      const run = [{ line: lines[i], rank: r0, idx: 0 }];
      let j = i + 1;
      while (j < lines.length) {
        const rj = lineTypeRank(lines[j]);
        if (rj === null) break;
        run.push({ line: lines[j], rank: rj, idx: j - i });
        j++;
      }
      if (run.length >= 2) {
        run.sort((a, b) => (a.rank - b.rank) || (a.idx - b.idx));
      }
      for (const item of run) out.push(item.line);
      i = j;
    }
    return out.join('\n');
  }

  function normalizeInlineSpacing(text) {
    return normalizeTypeOrderInText(
      String(text || '')
        .replace(/\\([~)\]_*`])/g, '$1')
        .replace(/([1-9])\s+차(\s*신규)/g, '$1차$2')
        .replace(/([1-9])\s+차년도/g, '$1차년도')
        .replace(/\s+\n/g, '\n')
        .trim()
    );
  }

  // Allow ONLY safe inline formatting tags (<u>, <strong>, <b>, <em>, <sup>, <sub>, <del>, <ins>, <br>, and safe <a href>)
  function sanitizeInlineHtml(raw) {
    const str = normalizeInlineSpacing(raw);
    const tokens = [];
    const tagRe = /<(\/?)(u|b|strong|em|i|sup|sub|del|ins|br|a)(\s[^>]*)?>/gi;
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
      // Replace Korean staff name + administrative rank in contact cells (excluding generic '연구원')
      .replace(/(?<![가-힣])[가-힣]{2,4}\s+(?:대리|주임|사원|팀장|선임|행정원|주무관|담당관)(?![가-힣])/g, '담당자')
      .replace(/\(([가-힣]{2,4}\s*(?:대리|주임|사원|팀장|선임|행정원|주무관))\)/g, '(담당)')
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
        const mergedValues = [
          { text: valueCells[0], rowSpan: 1, colSpan: 1 },
          { text: valueCells[1], rowSpan: 1, colSpan: 2 },
          ...valueCells.slice(2).map(t => ({ text: t, rowSpan: 1, colSpan: 1 }))
        ];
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

  /* ==========================================================================
   * Unified Table Grid Normalizer:
   * 1) Expands IRTable / HTML <table> / GFM Pipe Table into a rectangular slot matrix
   * 2) Auto-merges empty right-hand header cells (colspan)
   * 3) Sorts reversed program types into ascending order (유형A -> 유형B -> 유형C -> 도약형)
   *    across row groups, horizontal lookup columns, and multi-line cell bullets
   * 4) Auto-merges repeated category cells vertically (rowspan) within parent group bounds
   * ========================================================================== */

  function irTableToMatrix(table, options = {}) {
    if (!table?.cells?.length) return { matrix: [], row0HadVerticalSpan: false };
    const rows = table.cells.length;
    const cols = Math.max(...table.cells.map(r => r.length));
    const covered = Array.from({ length: rows }, () => Array(cols).fill(false));
    const matrix = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ text: '', cs: 1, coveredLeft: false }))
    );

    let row0HadVerticalSpan = false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (covered[r][c]) continue;
        const cell = table.cells[r]?.[c] || { text: '', rowSpan: 1, colSpan: 1 };
        const rs = Math.max(1, Math.min(cell.rowSpan || 1, rows - r));
        const cs = Math.max(1, Math.min(cell.colSpan || 1, cols - c));
        if (r === 0 && rs > 1) row0HadVerticalSpan = true;

        let text = String(cell.text || '').trim();
        if (options.redactPersonalContacts) text = redactPersonalInfo(text);

        for (let dr = 0; dr < rs; dr++) {
          matrix[r + dr][c] = { text, cs, coveredLeft: false };
          for (let dc = 1; dc < cs; dc++) {
            matrix[r + dr][c + dc] = { text: '', cs: 1, coveredLeft: true };
          }
          for (let dc = 0; dc < cs; dc++) {
            if (dr !== 0 || dc !== 0) covered[r + dr][c + dc] = true;
          }
        }
      }
    }
    return { matrix, row0HadVerticalSpan };
  }

  function htmlTableToMatrix(htmlBlock) {
    const parsedRows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch;
    while ((trMatch = trRe.exec(htmlBlock)) !== null) {
      const cells = [];
      const cellRe = /<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
      let cellMatch;
      while ((cellMatch = cellRe.exec(trMatch[1])) !== null) {
        const tag = cellMatch[1].toLowerCase();
        const attrStr = cellMatch[2] || '';
        const inner = cellMatch[3] || '';
        const rs = Math.max(1, Math.min(Number(attrStr.match(/rowspan\s*=\s*["']?(\d+)/i)?.[1]) || 1, 100));
        const cs = Math.max(1, Math.min(Number(attrStr.match(/colspan\s*=\s*["']?(\d+)/i)?.[1]) || 1, 30));
        const plainInner = inner
          .replace(/<span class="gm-cell-line[^"]*">([\s\S]*?)<\/span>/gi, '$1')
          .replace(/<br\s*\/?>/gi, '\n')
          .trim();
        cells.push({ tag, rs, cs, text: plainInner });
      }
      if (cells.length) parsedRows.push(cells);
    }
    if (!parsedRows.length) return { matrix: [], row0HadVerticalSpan: false, explicitHeaderRow0: null };

    // Determine total columns from row 0 (sum of cs) or max across rows
    let maxCols = 0;
    const occupied = [];
    const ensureRow = r => {
      while (occupied.length <= r) occupied.push([]);
    };

    const placed = [];
    let row0HadVerticalSpan = false;
    const explicitHeaderRow0 = parsedRows[0].every(c => c.tag === 'th');

    for (let r = 0; r < parsedRows.length; r++) {
      ensureRow(r);
      placed.push([]);
      let c = 0;
      for (const cell of parsedRows[r]) {
        while (occupied[r][c]) c++;
        if (r === 0 && cell.rs > 1) row0HadVerticalSpan = true;
        placed[r].push({ c, ...cell });
        for (let dr = 0; dr < cell.rs; dr++) {
          if (r + dr >= parsedRows.length) break;
          ensureRow(r + dr);
          for (let dc = 0; dc < cell.cs; dc++) {
            occupied[r + dr][c + dc] = true;
          }
        }
        c += cell.cs;
        if (c > maxCols) maxCols = c;
      }
    }

    const R = parsedRows.length;
    const C = Math.max(1, maxCols);
    const matrix = Array.from({ length: R }, () =>
      Array.from({ length: C }, () => ({ text: '', cs: 1, coveredLeft: false }))
    );

    for (let r = 0; r < R; r++) {
      for (const cell of placed[r]) {
        const rs = Math.min(cell.rs, R - r);
        const cs = Math.min(cell.cs, C - cell.c);
        for (let dr = 0; dr < rs; dr++) {
          matrix[r + dr][cell.c] = { text: cell.text, cs, coveredLeft: false };
          for (let dc = 1; dc < cs; dc++) {
            matrix[r + dr][cell.c + dc] = { text: '', cs: 1, coveredLeft: true };
          }
        }
      }
    }

    return { matrix, row0HadVerticalSpan, explicitHeaderRow0 };
  }

  function pipeTableToMatrix(lines) {
    const parseRow = line =>
      line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.replace(/<br\s*\/?>/gi, '\n').trim());
    const header = parseRow(lines[0]);
    const bodyLines = /^\s*\|?\s*:?-{2,}/.test(lines[1] || '') ? lines.slice(2) : lines.slice(1);
    const allRows = [header, ...bodyLines.map(parseRow)];
    const C = Math.max(1, ...allRows.map(r => r.length));
    const matrix = allRows.map(r =>
      Array.from({ length: C }, (_, idx) => ({ text: r[idx] || '', cs: 1, coveredLeft: false }))
    );
    return { matrix, row0HadVerticalSpan: false, explicitHeaderRow0: true };
  }

  function normalizeAndSerializeMatrix(inputMatrix, { row0HadVerticalSpan = false, explicitHeaderRow0 = null, asDomHtml = false } = {}) {
    if (!inputMatrix?.length) return '';
    const R = inputMatrix.length;
    let C = Math.max(0, ...inputMatrix.map(r => r.length));
    if (C === 0) return '';

    // Deep-copy and clean cell text + sort multi-type lines inside cells
    const matrix = inputMatrix.map(row =>
      row.map(slot => ({
        text: slot.coveredLeft ? '' : reorderMultiTypeLinesInCell(String(slot.text || '').trim()),
        cs: slot.cs || 1,
        coveredLeft: Boolean(slot.coveredLeft)
      }))
    );

    // Trim completely empty trailing columns
    while (C > 1) {
      const emptyRight = matrix.every(r => !r[C - 1].coveredLeft && !r[C - 1].text.trim());
      if (emptyRight) {
        C--;
        matrix.forEach(r => { r.length = C; });
      } else {
        break;
      }
    }

    // Accurately detect if Row 0 is a genuine column header row
    const row0Text = matrix[0].map(s => s.text).join(' ');
    const row0SameAsRow1Col0 =
      R > 1 &&
      Boolean(compact(matrix[0][0]?.text)) &&
      compact(matrix[0][0]?.text) === compact(matrix[1][0]?.text);

    const hasHeaderRow =
      R > 1 &&
      !row0HadVerticalSpan &&
      !HAS_PHONE_RE.test(row0Text) &&
      !row0SameAsRow1Col0 &&
      (explicitHeaderRow0 !== false);

    // 1. Auto-merge empty header cells to the right (e.g., | 사 업 |  | 세부 내용 |  | -> colspan=2)
    if (hasHeaderRow) {
      for (let c = 0; c < C; c++) {
        if (matrix[0][c].coveredLeft || !matrix[0][c].text.trim()) continue;
        while (c + matrix[0][c].cs < C) {
          const nextIdx = c + matrix[0][c].cs;
          if (!matrix[0][nextIdx].coveredLeft && !matrix[0][nextIdx].text.trim()) {
            matrix[0][nextIdx].coveredLeft = true;
            matrix[0][c].cs += 1;
          } else {
            break;
          }
        }
      }
    }

    // 2. Sort horizontal type columns in 2-row lookup tables (e.g., 핵심연구 | 유형C | 유형B | 유형A | 도약형 | 공통번호)
    if (hasHeaderRow && R === 2 && matrix[0].every(s => !s.coveredLeft && s.cs === 1)) {
      // Expand any colspan in Row 1 first so columns can permute cleanly
      for (let c = 0; c < C; c++) {
        if (!matrix[1][c].coveredLeft && matrix[1][c].cs > 1) {
          const span = matrix[1][c].cs;
          const val = matrix[1][c].text;
          matrix[1][c].cs = 1;
          for (let dc = 1; dc < span && c + dc < C; dc++) {
            matrix[1][c + dc] = { text: val, cs: 1, coveredLeft: false };
          }
        }
      }

      let colIdx = 0;
      while (colIdx < C) {
        const r0 = extractSingleTypeRank(matrix[0][colIdx].text);
        if (r0 === null) {
          colIdx++;
          continue;
        }
        const slice = [];
        let endIdx = colIdx;
        while (endIdx < C) {
          const rk = extractSingleTypeRank(matrix[0][endIdx].text);
          if (rk === null) break;
          slice.push({
            rank: rk,
            orig: endIdx,
            hCell: matrix[0][endIdx],
            vCell: matrix[1][endIdx]
          });
          endIdx++;
        }
        if (slice.length >= 2) {
          slice.sort((a, b) => (a.rank - b.rank) || (a.orig - b.orig));
          for (let k = 0; k < slice.length; k++) {
            matrix[0][colIdx + k] = slice[k].hCell;
            matrix[1][colIdx + k] = slice[k].vCell;
          }
          // Re-merge adjacent identical short codes (e.g., 6809 + 6809 -> colspan=2)
          for (let k = colIdx; k < endIdx; k++) {
            if (matrix[1][k].coveredLeft || !matrix[1][k].text.trim() || matrix[1][k].text.length > 12) continue;
            while (k + matrix[1][k].cs < endIdx) {
              const nxt = k + matrix[1][k].cs;
              if (!matrix[1][nxt].coveredLeft && compact(matrix[1][nxt].text) === compact(matrix[1][k].text)) {
                matrix[1][nxt] = { text: '', cs: 1, coveredLeft: true };
                matrix[1][k].cs += 1;
              } else {
                break;
              }
            }
          }
        }
        colIdx = endIdx;
      }
    }

    // 3. Sort vertical 유형 sub-groups in ascending order (유형A -> 유형B -> 유형C -> 도약형) within each parent program group
    const dataStart = hasHeaderRow ? 1 : 0;
    if (R - dataStart >= 2 && C >= 2) {
      const dataRows = matrix.slice(dataStart);
      const reordered = [];
      let gi = 0;
      while (gi < dataRows.length) {
        const parentKey = `${compact(dataRows[gi][0].text)}::${dataRows[gi][0].cs}`;
        let gj = gi + 1;
        if (compact(dataRows[gi][0].text)) {
          while (gj < dataRows.length && `${compact(dataRows[gj][0].text)}::${dataRows[gj][0].cs}` === parentKey) {
            gj++;
          }
        }
        const groupRows = dataRows.slice(gi, gj);
        const typeCol = groupRows[0][0].cs || 1;

        if (groupRows.length >= 2 && typeCol < C) {
          // Partition groupRows into contiguous sub-blocks by typeCol value
          const subBlocks = [];
          let si = 0;
          while (si < groupRows.length) {
            const subKey = compact(groupRows[si][typeCol]?.text || '');
            let sj = si + 1;
            while (sj < groupRows.length && compact(groupRows[sj][typeCol]?.text || '') === subKey) {
              sj++;
            }
            const rowsSlice = groupRows.slice(si, sj);
            const rank = extractSingleTypeRank(rowsSlice[0][typeCol]?.text || '');
            subBlocks.push({ rank, idx: subBlocks.length, rows: rowsSlice });
            si = sj;
          }

          if (subBlocks.length >= 2 && subBlocks.every(sb => sb.rank !== null)) {
            subBlocks.sort((a, b) => (a.rank - b.rank) || (a.idx - b.idx));
            for (const sb of subBlocks) reordered.push(...sb.rows);
          } else {
            reordered.push(...groupRows);
          }
        } else {
          reordered.push(...groupRows);
        }
        gi = gj;
      }
      matrix.splice(dataStart, dataRows.length, ...reordered);
    }

    // 4. Compute vertical rowspan merges across category columns (and shared phone numbers in the last column)
    const rowSpanGrid = Array.from({ length: R }, () => Array(C).fill(1));
    const coveredAbove = Array.from({ length: R }, () => Array(C).fill(false));

    const canMergeCellVertically = (r, c) => {
      const slot = matrix[r][c];
      if (!slot || slot.coveredLeft) return false;
      const plain = stripTags(slot.text).trim();
      if (!plain) return false;
      if (c === C - 1) {
        return c > 0 && PHONE_CELL_RE.test(plain);
      }
      if (/^[▪■□※①-⑳]/.test(plain)) return false;
      return plain.replace(/\s+/g, '').length <= 36;
    };

    for (let c = 0; c < C; c++) {
      for (let r = dataStart; r < R; r++) {
        if (coveredAbove[r][c] || !canMergeCellVertically(r, c)) continue;
        let span = 1;
        while (r + span < R) {
          const nr = r + span;
          if (!canMergeCellVertically(nr, c)) break;
          if (matrix[nr][c].cs !== matrix[r][c].cs) break;
          if (compact(matrix[nr][c].text) !== compact(matrix[r][c].text)) break;

          // Respect parent column hierarchy: never merge across a parent group boundary on the left
          let sameParent = true;
          if (c === C - 1) {
            sameParent = compact(matrix[nr][0].text) === compact(matrix[r][0].text);
          } else {
            for (let lc = 0; lc < c; lc++) {
              if (matrix[r][lc].coveredLeft !== matrix[nr][lc].coveredLeft) {
                sameParent = false;
                break;
              }
              if (!matrix[r][lc].coveredLeft) {
                if (
                  compact(matrix[nr][lc].text) !== compact(matrix[r][lc].text) ||
                  matrix[nr][lc].cs !== matrix[r][lc].cs
                ) {
                  sameParent = false;
                  break;
                }
              }
            }
          }
          if (!sameParent) break;

          coveredAbove[nr][c] = true;
          span++;
        }
        rowSpanGrid[r][c] = span;
      }
    }

    // 5. Serialize clean semantic HTML (either clean storage/editor markup or styled DOM markup)
    const outRows = [];
    for (let r = 0; r < R; r++) {
      const isHeader = r === 0 && hasHeaderRow;
      const rowCells = [];
      for (let c = 0; c < C; c++) {
        if (matrix[r][c].coveredLeft || coveredAbove[r][c]) continue;
        const rs = rowSpanGrid[r][c];
        const cs = Math.min(matrix[r][c].cs, C - c);
        const rawText = matrix[r][c].text;
        const tag = isHeader ? 'th' : 'td';
        const attrs = [];
        if (rs > 1) attrs.push(`rowspan="${rs}"`);
        if (cs > 1) attrs.push(`colspan="${cs}"`);

        const plainCompactLen = stripTags(rawText).replace(/\s+/g, '').length;
        if (
          !isHeader &&
          ((c < C - 1 && (rs > 1 || (plainCompactLen > 0 && plainCompactLen <= 14 && !rawText.includes('▪') && !rawText.includes('①')))) ||
            (c === C - 1 && rs > 1 && PHONE_CELL_RE.test(stripTags(rawText).trim())))
        ) {
          attrs.push('data-align="center"');
        }

        const innerHtml = asDomHtml
          ? formatCellContent(rawText)
          : rawText.split(/\n/).map(l => sanitizeInlineHtml(l.trim())).join('<br>');
        rowCells.push(`<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>${innerHtml}</${tag}>`);
      }
      if (rowCells.length) {
        outRows.push(asDomHtml ? `<tr>${rowCells.join('')}</tr>` : `  <tr>${rowCells.join('')}</tr>`);
      }
    }

    if (!outRows.length) return '';
    return asDomHtml
      ? `<div class="gm-table-wrap"><table class="gm-table">${outRows.join('')}</table></div>`
      : `<table>\n${outRows.join('\n')}\n</table>`;
  }

  function tableToGongmunHtml(table, options = {}) {
    const { matrix, row0HadVerticalSpan } = irTableToMatrix(table, options);
    return normalizeAndSerializeMatrix(matrix, { row0HadVerticalSpan, asDomHtml: false });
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
        if (b.type === 'image') continue;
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
    const hour = hh !== undefined ? pad(hh) : (isEnd ? '23' : '09');
    const min = mm !== undefined ? pad(mm) : (isEnd && hh === undefined ? '59' : '00');
    const sec = ss !== undefined ? pad(ss) : '00';
    return `${y}-${pad(mo)}-${pad(d)}T${hour}:${min}:${sec}+09:00`;
  }

  function parseDateRange(text) {
    const clean = stripTags(text).replace(/\\~/g, '~');
    const parts = clean.split(/\s*[~∼～]\s*/);
    if (parts.length >= 2) {
      const start = parseKstDateTime(parts[0], false);
      let endRaw = parts[1];
      if (!/20\d{2}/.test(endRaw)) {
        const ym = parts[0].match(/(20\d{2})/);
        if (ym) endRaw = `${ym[1]}. ${endRaw}`;
      }
      const end = parseKstDateTime(endRaw, true);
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
        const plain = stripTags(item.text).trim();
        const c = compact(plain);

        // 1) Inline section header or inline deadline (e.g. "나. 제출기한: 2026. 12. 2.(수)까지")
        if (/^(?:[가-하]\.|[1-9]\d*\)|\([1-9]\)|[□■▪○◦-])?\s*(?:신청|접수|제출)\s*(?:기간|기한|일정)/.test(plain)) {
          inScheduleSection = true;
          const afterColon = plain.includes(':') || plain.includes('：')
            ? plain.split(/[:：]/).slice(1).join(':')
            : plain;
          const inlineRange = parseDateRange(afterColon);
          if (inlineRange && !researcherEnd) {
            researcherStart = inlineRange.start || researcherStart;
            researcherEnd = inlineRange.end || researcherEnd;
          }
          continue;
        }

        if (inScheduleSection && /^[다-하]\./.test(c) && !/(?:신청|접수|제출)(?:기간|기한)/.test(c)) {
          inScheduleSection = false;
        }

        // If inside schedule section and a plain text line carries dates
        if (inScheduleSection && !researcherEnd && /20\d{2}/.test(plain)) {
          const range = parseDateRange(plain);
          if (range) {
            researcherStart = range.start || researcherStart;
            researcherEnd = range.end || researcherEnd;
          }
        }

        // 2) Prior internal official-letter / seal deadline notes in body text
        // (e.g. "※ 계획서 내 첨부3 주관연구개발기관 지원확약서 직인날인은 2027. 3. 2.(화)11:00 까지 공문으로 요청")
        if (!internalDocEnd && /(?:직인\s*날인|확약서.*직인|사전\s*(?:공문|서류)|공문(?:으로)?\s*(?:요청|제출))/.test(plain) && /20\d{2}/.test(plain)) {
          const sealMatch = plain.match(/(20\d{2}\s*[.년/-]\s*\d{1,2}\s*[.월/-]\s*\d{1,2}[\s.일]*(?:\([^)]*\))?\s*(?:\d{1,2}\s*:\s*\d{2})?)\s*까지/);
          const sealEnd = parseKstDateTime(sealMatch ? sealMatch[1] : plain, true);
          if (sealEnd) {
            internalDocEnd = sealEnd;
            internalDocLabel = /직인/.test(plain) ? '주관기관 직인·공문 요청 기한' : '산단·학부 사전 공문 제출 기한';
          }
        }
        continue;
      }

      if (item.type === 'table') {
        const rows = item.table.cells || [];
        let tableHasSchedule = inScheduleSection;

        for (let r = 0; r < rows.length; r++) {
          const row = rows[r] || [];
          const nonEmpty = row.map(c => stripTags(c?.text || '').trim()).filter(Boolean);
          if (!nonEmpty.length) continue;

          const rowJoinedCompact = compact(nonEmpty.join(' '));
          // Detect in-table section banner row like <tr><td colspan="3">나. 신청기간</td></tr>
          if (nonEmpty.length === 1 && /^(?:[가-하]\.)?(?:신청|접수|제출)(?:기간|기한|일정)/.test(rowJoinedCompact)) {
            tableHasSchedule = true;
            continue;
          }
          if (tableHasSchedule && nonEmpty.length === 1 && /^[다-하]\./.test(rowJoinedCompact) && !/(?:신청|접수|제출)(?:기간|기한)/.test(rowJoinedCompact)) {
            tableHasSchedule = false;
            continue;
          }

          if (r === 0 && tableHasSchedule && row[1]?.text) {
            const hdr = normalizeTypeOrderInText(stripTags(row[1].text).replace(/\s+/g, ' ').trim());
            if (hdr && !/^(?:내용|일정|세부내용|비고)$/.test(compact(hdr)) && hdr.length <= 28) {
              label = hdr;
            }
          }

          const keyRaw = stripTags(row[0]?.text || '').replace(/\s+/g, ' ').trim();
          const key = compact(keyRaw);
          const val = row.slice(1).map(c => c?.text || '').join(' ');
          if (!key || !val) continue;

          const explicitResearcherKey = /연구책임자.*(?:신청|접수|기간|기한)|연구자\s*(?:신청|접수)|예비연구계획서.*(?:신청|접수)/.test(key);
          const explicitInstKey = /주관연구(?:개발)?기관.*(?:검토|승인)|주관기관.*(?:검토|승인)|검토\/?승인기간/.test(key);
          const explicitInternalKey = /공문제출|서류.*제출기한|산단.*기한|직인.*기한/.test(key);

          if (!tableHasSchedule && !explicitResearcherKey && !explicitInstKey && !explicitInternalKey) {
            continue;
          }

          const range = parseDateRange(val);
          if (!range) continue;

          if (explicitResearcherKey || (tableHasSchedule && /연구책임자|연구자접수|예비연구계획서|제출기한|신청기간/.test(key))) {
            researcherStart = range.start || researcherStart;
            researcherEnd = range.end || researcherEnd;
          } else if (explicitInstKey || (tableHasSchedule && /주관연구기관|주관기관|검토\/?승인/.test(key))) {
            institutionEnd = range.end || institutionEnd;
          } else if (explicitInternalKey) {
            internalDocEnd = range.end || internalDocEnd;
            internalDocLabel = keyRaw || '서류·공문 제출기한';
          }
        }
      }
    }

    if (!researcherStart && !researcherEnd) {
      // Detect rolling / year-round open programs (e.g. "신청시기: 수시 / 과제접수 전 / 사업접수 마감 최소 2주 전")
      let hasRollingTimingCol = false;
      let hasRollingKeyword = false;
      let minAdvanceNote = '';
      let effectiveDate = '';

      for (const item of items) {
        if (item.type === 'text') {
          const plain = stripTags(item.text).trim();
          const effMatch = plain.match(/시행일\s*[:：]?\s*(20\d{2})\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})/);
          if (effMatch && !effectiveDate) {
            effectiveDate = `${effMatch[1]}-${String(effMatch[2]).padStart(2, '0')}-${String(effMatch[3]).padStart(2, '0')}`;
          }
          if (/(?:신청|접수)\s*(?:기간|시기|기한)\s*[:：]?\s*(?:연중\s*)?(?:상시|수시)|연중\s*(?:상시|수시)\s*(?:신청|접수)/.test(plain)) {
            hasRollingKeyword = true;
          }
        } else if (item.type === 'table') {
          const rows = item.table.cells || [];
          if (!rows.length) continue;
          const headers = (rows[0] || []).map(c => compact(c?.text || ''));
          const timingIdx = headers.findIndex(h => /^(?:신청시기|신청기간|접수시기|접수기간|제출시기|제출기한)$/.test(h));
          if (timingIdx >= 0) {
            hasRollingTimingCol = true;
            for (let r = 1; r < rows.length; r++) {
              const cellTxt = stripTags(rows[r]?.[timingIdx]?.text || '').replace(/\s+/g, ' ').trim();
              if (/^(?:수시|상시|연중\s*상시|연중\s*수시)$/.test(cellTxt) || /(?:과제|사업)\s*접수\s*전/.test(cellTxt)) {
                hasRollingKeyword = true;
              }
              const adv = cellTxt.match(/최소\s*(\d+\s*(?:주|일|개월))\s*전/);
              if (adv && !minAdvanceNote) {
                minAdvanceNote = `확약서는 사업 마감 최소 ${adv[1]} 전`;
              }
            }
          }
        }
      }

      if (hasRollingKeyword || (hasRollingTimingCol && minAdvanceNote)) {
        const rollingEntry = {
          label: label || defaultLabel,
          rolling: true,
          note: minAdvanceNote ? `연중 수시 신청 (${minAdvanceNote})` : '연중 상시·수시 신청'
        };
        if (effectiveDate) rollingEntry.effectiveDate = effectiveDate;
        return [rollingEntry];
      }
      return [];
    }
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

  function shortenFamilyLabel(rawTitle) {
    const cleaned = cleanGongmunTitle(rawTitle)
      .replace(/^\[[^\]]+\]\s*/, '')
      .replace(/^20\d{2}\s*년(?:도)?\s*/, '')
      .replace(/[「」『』《》〈〉]/g, ' ')
      .replace(/\s*(?:제?\d+차\s*)?(?:신규\s*과제|신규)?\s*(?:지원\s*)?(?:변경\s*)?(?:시행|공모|신청|접수|추천|운영)?\s*(?:계획\s*)?안내.*$/, '')
      .replace(/\s*(?:지원\s*)?(?:신청|공모|접수|시행)$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!cleaned) return '기타 연구지원';
    if (/대형\s*연구과제\s*유치\s*지원/.test(cleaned)) return '대형과제 유치지원';
    if (/대학원생.*자율연구/.test(cleaned)) return '대학원생 자율연구';
    if (cleaned.length <= 16) return cleaned;
    const words = cleaned.split(/\s+/);
    let acc = '';
    for (const w of words) {
      if ((acc ? acc.length + 1 + w.length : w.length) > 16) break;
      acc = acc ? `${acc} ${w}` : w;
    }
    return acc || cleaned.slice(0, 16);
  }

  function inferNoticeMetadata(docHeader, items) {
    const fullTitle = cleanGongmunTitle(docHeader.title || '');
    const combinedContext = `${fullTitle} ${docHeader.relatedDoc || ''} ${docHeader.leadOrder || ''}`;
    const yearMatch = fullTitle.match(/(20\d{2})\s*년(?:도)?/) || (docHeader.leadOrder || '').match(/(20\d{2})\s*년(?:도)?/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

    const roundMatch = fullTitle.match(/([1-9])\s*차\s*(?:신규\s*과제|신규|공모)?/) || (docHeader.leadOrder || '').match(/([1-9])\s*차/);
    const callRound = roundMatch ? Number(roundMatch[1]) : 1;

    const hasNrf = /한국연구재단/.test(combinedContext);
    let program = '기초연구사업';
    if (fullTitle.includes('개인기초연구사업')) program = '개인기초연구사업';
    else if (fullTitle.includes('집단연구')) program = '기초연구사업(집단연구)';
    else if (fullTitle.includes('기초연구사업')) program = '기초연구사업';
    else if (/대학원혁신|대학원생/.test(combinedContext)) program = 'BK21 대학원혁신사업';
    else if (!hasNrf && /연구정책과|교내|유치\s*지원\s*사업/.test(combinedContext)) program = '교내 연구지원사업';
    else {
      const pm = fullTitle.match(/년(?:도)?\s+[「『]?([가-힣A-Za-z0-9·\s]+사업)[」』]?/);
      if (pm) program = pm[1].trim();
    }

    let family = '';
    let title = '';
    let types = [];
    const parenMatches = [...fullTitle.matchAll(/\(([^()]+)\)/g)].map(m => m[1].trim());
    const lastParen = fullTitle.match(/\(([^)]+)\)\s*$/)?.[1]?.trim() || parenMatches[parenMatches.length - 1] || '';
    const bracketTitle = fullTitle.match(/[「『]([^」』]+)[」』]/)?.[1]?.replace(/^20\d{2}\s*년(?:도)?\s*/, '').trim() || '';

    if (/리더연구/.test(fullTitle)) {
      family = '리더연구';
      title = '리더연구';
      types = ['유형A', '유형B(Top-tier)'];
    } else if (/신진연구/.test(fullTitle)) {
      family = '신진연구';
      title = '신진연구';
      types = ['유형 A', '유형 B'];
    } else if (/한우물파기/.test(fullTitle)) {
      family = '한우물파기';
      title = '한우물파기 기초연구';
      types = ['한우물파기 기초연구'];
    } else if (/핵심연구/.test(fullTitle)) {
      family = '핵심연구';
      title = '핵심연구';
      types = /도약형/.test(fullTitle) ? ['유형 A~C', '도약형'] : ['유형 A~C'];
    } else if (lastParen && !/집단연구|개인연구/.test(lastParen)) {
      const normParen = normalizeTypeOrderInText(lastParen);
      family = normParen.split(/[,·/]/)[0].trim().slice(0, 24);
      title = normParen;
      types = normParen.split(',').map(s => s.trim()).filter(Boolean);
    } else if (bracketTitle) {
      title = bracketTitle;
      family = shortenFamilyLabel(fullTitle);
      types = [family];
    } else {
      title = fullTitle
        .replace(/^20\d{2}\s*년(?:도)?\s*/, '')
        .replace(/\s*(?:시행|공모|신청)\s*안내.*$/, '')
        .trim() || '신규 연구과제 공모';
      family = shortenFamilyLabel(fullTitle);
      types = [family];
    }

    let agency = '한국연구재단';
    const leadText = docHeader.leadOrder || '';
    if (/한국연구재단/.test(leadText)) agency = '한국연구재단';
    else if (/과학기술정보통신부/.test(leadText + fullTitle)) agency = '과학기술정보통신부 · 한국연구재단';
    else if (/교육부/.test(leadText + fullTitle)) agency = '교육부 · 한국연구재단';
    else if (/연구정책과/.test(combinedContext)) agency = '서울대학교 연구정책과';
    else if (/대학원혁신/.test(combinedContext)) agency = '서울대학교 대학원혁신사업단';
    else if (!hasNrf && /산학협력단/.test(combinedContext)) agency = '서울대학교 산학협력단';

    const viaParts = [/연구정책과/.test(combinedContext) && !hasNrf ? '서울대학교 연구정책과' : '서울대학교 산학협력단'];
    if (docHeader.senderDept && !viaParts.some(v => v.includes(docHeader.senderDept))) {
      viaParts.push(docHeader.senderDept);
    }

    const schedules = extractSchedulesFromItems(items, types.join(' · ') || title);
    const isRolling = schedules.some(s => s.rolling === true);
    const round = isRolling && !roundMatch ? '상시·수시 신청' : `${callRound}차 신규과제`;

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
      rolling: isRolling,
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
      const cleanedMd = options.stripApprovalFooter
        ? stripTrailingAdminFooter(normalizeInlineSpacing(parseResult.markdown))
        : normalizeInlineSpacing(parseResult.markdown);
      return {
        schema: SCHEMA,
        gongmunBody: cleanedMd,
        docHeader: {},
        inferred: inferNoticeMetadata({}, []),
        warnings: ['블록 정보 없이 텍스트 본문을 불러왔습니다.']
      };
    }

    let bodyStartIdx = rawBlocks.findIndex(b => b.type !== 'table' && /^1\.\s*관련/.test(b.text));
    const gaStartIdx = rawBlocks.findIndex(b => b.type !== 'table' && (/^가[.．·)]\s*사업(?:내용|개요)/.test(b.text.replace(/\s+/g, '')) || /^가\.\s*사업/.test(b.text)));
    if (bodyStartIdx < 0) bodyStartIdx = gaStartIdx >= 0 ? gaStartIdx : 0;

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
      if (/^수신자?\s*참조$/i.test(t)) {
        docHeader.receiver = docHeader.receiver || '수신자 참조';
        continue;
      }
      if (/^수신\s*[:：]?\s+/.test(t)) {
        const rest = t.replace(/^수신\s*[:：]?\s+/, '').trim();
        if (/^수신자\s*참조\s*(?=20\d{2}|[「『\[])/.test(rest)) {
          docHeader.receiver = '수신자 참조';
          t = rest.replace(/^수신자\s*참조\s*/, '').trim();
        } else {
          docHeader.receiver = rest;
          continue;
        }
      }
      if (!docHeader.receiver && /^(?:전체학부|학부\(과\)|수리과학부|전\s*대학)/.test(t) && t.length <= 25) {
        docHeader.receiver = t;
        continue;
      }
      t = cleanGongmunTitle(t);
      if (t) titleParts.push(t);
    }
    docHeader.title = cleanGongmunTitle(
      normalizeInlineSpacing(titleParts.join('').replace(/\)\s*\(/g, ') (').replace(/([가-힣])\s*~\s*([A-Za-z가-힣])/g, '$1~$2'))
    );

    const bodyItems = [];
    let pendingAttachFromFooter = [];
    let seenBodyEnd = false;

    for (let i = bodyStartIdx; i < rawBlocks.length; i++) {
      const b = rawBlocks[i];

      if (b.type === 'table') {
        if (options.stripApprovalFooter && isApprovalFooterTable(b.table)) {
          const rescued = extractFromApprovalFooter(b.table);
          if (rescued.execNumber && !docHeader.execNumber) docHeader.execNumber = rescued.execNumber;
          if (rescued.senderTitle && !docHeader.senderTitle) docHeader.senderTitle = rescued.senderTitle;
          for (const cLine of rescued.rescuedContactItems) {
            bodyItems.push({ type: 'text', text: normalizeInlineSpacing(cLine) });
          }
          if (rescued.rescuedAttachItems.length) {
            pendingAttachFromFooter.push(...rescued.rescuedAttachItems);
          }
          continue;
        }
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

      if (options.stripApprovalFooter) {
        const execMatch = line.match(/^시행\s+([가-힣A-Za-z0-9·()]+\s*-\s*\d+\s*\([^)]+\))/);
        if (execMatch && !docHeader.execNumber) {
          docHeader.execNumber = execMatch[1].replace(/\s+/g, ' ').trim();
        }
        if ((seenBodyEnd || i >= rawBlocks.length - 6) && isTrailingAdminFooterLine(line)) {
          if (!docHeader.senderTitle && /대학장|산학협력단장|총장/.test(line.replace(/\s+/g, ''))) {
            docHeader.senderTitle = line.replace(/\s+/g, '').replace(/^서울대학교/, '서울대학교 ');
          }
          continue;
        }
      }

      if (/끝\.\s*$/.test(line)) {
        seenBodyEnd = true;
      }

      if (/^1\.\s*관련\s*[:：]/.test(line) && !docHeader.relatedDoc) {
        docHeader.relatedDoc = line.replace(/^1\.\s*관련\s*[:：]\s*/, '').trim();
      } else if (/^2\.\s+/.test(line) && !docHeader.leadOrder) {
        docHeader.leadOrder = line.replace(/^2\.\s+/, '').trim();
      }

      const prev = bodyItems[bodyItems.length - 1];
      const isContinuation =
        b.type === 'paragraph' &&
        prev?.type === 'text' &&
        !ITEM_START_RE.test(line) &&
        !isTrailingAdminFooterLine(line) &&
        !/^[2-9]\.\s+.+(?:부\.|끝\.)$/.test(line) &&
        !/끝\.\s*$/.test(stripTags(prev.text).trim()) &&
        !/[.:]$/.test(stripTags(prev.text).trim());

      if (isContinuation) {
        prev.text = normalizeTypeOrderInText(`${prev.text} ${line}`.replace(/\s{2,}/g, ' '));
      } else {
        bodyItems.push({ type: 'text', text: line });
      }
    }

    if (pendingAttachFromFooter.length) {
      for (const aLine of pendingAttachFromFooter) {
        bodyItems.push({ type: 'text', text: normalizeInlineSpacing(aLine) });
      }
    }

    const inferred = inferNoticeMetadata(docHeader, bodyItems);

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

      if (/^[가-하]\.\s/.test(text) || /^붙임(?:\s|[1-9]|[:：])/.test(text)) {
        if (outputChunks.length && outputChunks[outputChunks.length - 1] !== '') {
          outputChunks.push('');
        }
      }
      outputChunks.push(text);
    }

    let gongmunBody = outputChunks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    if (options.stripApprovalFooter) {
      gongmunBody = stripTrailingAdminFooter(gongmunBody);
    }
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
    const { matrix, row0HadVerticalSpan, explicitHeaderRow0 } = htmlTableToMatrix(htmlBlock);
    return normalizeAndSerializeMatrix(matrix, { row0HadVerticalSpan, explicitHeaderRow0, asDomHtml: true });
  }

  function renderGfmPipeTable(lines) {
    if (lines.length < 2) return lines.map(l => `<p class="gm-para">${sanitizeInlineHtml(l)}</p>`).join('');
    const { matrix, row0HadVerticalSpan, explicitHeaderRow0 } = pipeTableToMatrix(lines);
    return normalizeAndSerializeMatrix(matrix, { row0HadVerticalSpan, explicitHeaderRow0, asDomHtml: true });
  }

  /**
   * Render Gongmun-styled text + HTML/GFM tables into authentic Korean Official Document DOM HTML
   * Automatically merges repeated cells (rowspan/colspan) and orders program types (유형A -> 유형B -> 유형C).
   */
  function renderGongmunHtml(sourceText) {
    const text = stripTrailingAdminFooter(String(sourceText || '').slice(0, MAX_TEXT).replace(/\r\n/g, '\n'));
    if (!text.trim()) return '<p class="gm-empty">등록된 공문 본문이 없습니다.</p>';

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
    let currentDepth = 0;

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
      '  <tr><td rowspan="6" data-align="center">사업명</td><td rowspan="3" data-align="center">유형A</td><td data-align="center">지원대상</td><td>▪ 국내대학 이공분야 교원(전임·비전임) 및 연구원</td></tr>',
      '  <tr><td data-align="center">연구비</td><td>▪ 연간 직접비 ○억원 이내, 간접비 별도</td></tr>',
      '  <tr><td data-align="center">연구기간</td><td>▪ ○년</td></tr>',
      '  <tr><td rowspan="3" data-align="center">유형B</td><td data-align="center">지원대상</td><td>▪ 국내대학 이공분야 교원(전임·비전임) 및 연구원</td></tr>',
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
      const { matrix } = htmlTableToMatrix(m[0]);
      if (matrix.length) {
        const cells = matrix.map(row =>
          row.filter(slot => !slot.coveredLeft).map(slot => ({
            text: stripTags(String(slot.text || '')).trim(),
            rowSpan: 1,
            colSpan: slot.cs || 1
          }))
        );
        items.push({ type: 'table', table: { cells } });
      }
      last = tableRe.lastIndex;
    }
    if (last < gongmunText.length) {
      gongmunText.slice(last).split('\n').forEach(l => {
        if (l.trim()) items.push({ type: 'text', text: l.trim() });
      });
    }
    return extractSchedulesFromItems(items, defaultLabel);
  }

  /**
   * Extract before/after comparison rows ({ field, before, after }) from an amendment notice's tables
   * Recognizes headers like (구분/항목) | (변경 전/당초/기존/수정 전) | (변경 후/변경/수정/수정 후)
   */
  function extractRevisionFromGongmun(gongmunText) {
    const changes = [];
    const tableRe = /<table\b[\s\S]*?<\/table>/gi;
    let m;
    while ((m = tableRe.exec(String(gongmunText || ''))) !== null) {
      const { matrix } = htmlTableToMatrix(m[0]);
      if (matrix.length < 2) continue;
      const headers = matrix[0].map(c => compact(c.text));
      const beforeIdx = headers.findIndex(h => /^(?:변경전|수정전|당초|기존|종전|기존내용|당초내용)/.test(h));
      const afterIdx = headers.findIndex((h, idx) => idx !== beforeIdx && /^(?:변경후|수정후|변경(?!전)|수정(?!전)|변경내용|수정내용|개정)/.test(h));
      if (beforeIdx < 0 || afterIdx < 0 || beforeIdx === afterIdx) continue;
      const fieldIdx = headers.findIndex((h, idx) => idx !== beforeIdx && idx !== afterIdx && h);
      for (let r = 1; r < matrix.length; r++) {
        const row = matrix[r];
        const beforeText = stripTags(row[beforeIdx]?.text || '').trim();
        const afterText = stripTags(row[afterIdx]?.text || '').trim();
        const fieldText = fieldIdx >= 0 ? stripTags(row[fieldIdx]?.text || '').trim() : `변경사항 ${changes.length + 1}`;
        if (beforeText || afterText) {
          changes.push({
            field: fieldText || `변경사항 ${changes.length + 1}`,
            before: beforeText,
            after: afterText
          });
        }
      }
    }
    return changes;
  }

  const api = {
    SCHEMA,
    MAX_TEXT,
    OFFICIAL_NRF_ENGLISH,
    escapeHtml,
    stripTags,
    sanitizeInlineHtml,
    redactPersonalInfo,
    normalizeTypeOrderInText,
    cleanGongmunTitle,
    stripTrailingAdminFooter,
    shortenFamilyLabel,
    extractGongmunFromKordoc,
    extractSchedulesFromText,
    extractRevisionFromGongmun,
    classifyGongmunLine,
    renderGongmunHtml,
    buildStandardTemplate,
    matchOfficialNrfEnglish
  };

  root.GongmunEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
